import assert from "node:assert/strict";

const base = new URL(process.env.SMOKE_BASE_URL || "http://127.0.0.1:3406");
assert(["127.0.0.1", "localhost", "[::1]"].includes(base.hostname), "Use an isolated loopback server.");
assert.equal(process.env.SMOKE_ISOLATED, "1", "Set SMOKE_ISOLATED=1 after pointing the server at an isolated database.");
const email = process.env.SMOKE_OWNER_EMAIL;
const password = process.env.SMOKE_OWNER_PASSWORD;
assert(email && password, "Supply the isolated owner credentials.");
let cookie = "";
let checks = 0;
const key = `qa-${Date.now()}`;

async function request(path, status, { method = "GET", body, raw, owner = false } = {}) {
  const headers = new Headers();
  if (owner) headers.set("Cookie", cookie);
  if (body !== undefined || raw !== undefined) {
    headers.set("Content-Type", "application/json");
    headers.set("Origin", base.origin);
  }
  const response = await fetch(new URL(path, base), {
    method, headers, body: raw ?? (body === undefined ? undefined : JSON.stringify(body)), redirect: "manual",
  });
  assert.equal(response.status, status, `${method} ${path} returned ${response.status}`);
  checks++;
  return response;
}

const admin = await request("/admin", 307);
assert.match(admin.headers.get("location"), /\/admin\/login/);
assert.match(admin.headers.get("x-robots-tag"), /noindex/);
for (const path of ["/api/admin/samples", "/api/admin/categories", "/api/admin/services", "/api/admin/settings", "/api/admin/analytics"]) {
  await request(path, 401);
}
for (const [path, method] of [
  ["/api/admin/samples", "POST"], ["/api/admin/samples/test", "PATCH"],
  ["/api/admin/samples/test", "DELETE"], ["/api/admin/categories", "POST"],
  ["/api/admin/services", "POST"], ["/api/admin/enquiries/test", "PATCH"],
  ["/api/admin/settings", "PUT"],
]) {
  await request(path, 401, { method });
}
await request("/api/enquiries", 400, { method: "POST", raw: "{" });
await request("/api/analytics", 400, { method: "POST", body: { event: "enquiry_submitted" } });
await request("/api/auth/login", 400, { method: "POST", raw: "{" });
const session = await request("/api/auth/login", 200, { method: "POST", body: { email, password } });
cookie = session.headers.get("set-cookie")?.split(";", 1)[0];
assert(cookie, "Login must return an owner session cookie.");
assert.match(session.headers.get("set-cookie"), /HttpOnly/i);
const dashboard = await request("/admin", 200, { owner: true });
assert.match(await dashboard.text(), /Owner dashboard/);
const settings = (await (await request("/api/admin/settings", 200, { owner: true })).json()).settings;
assert.match(settings.address, /Local QA fixture/, "The smoke test requires the isolated settings fixture.");

const category = (await (await request("/api/admin/categories", 201, {
  method: "POST", owner: true, body: { name: "QA category", slug: key },
})).json()).category;
const service = (await (await request("/api/admin/services", 201, {
  method: "POST", owner: true, body: {
    name: "QA service", slug: key, description: "Isolated printing fixture.", isActive: true, displayOrder: 100,
  },
})).json()).service;
const sampleInput = {
  title: "QA sample", slug: key, description: "Isolated sample for regression testing.",
  categoryId: category.id, serviceId: service.id, imageUrls: ["/images/logo.jpeg"],
};
const sample = (await (await request("/api/admin/samples", 201, {
  method: "POST", owner: true, body: sampleInput,
})).json()).sample;
await request(`/api/admin/samples/${sample.id}`, 400, { method: "PATCH", owner: true, raw: "{" });
await request(`/api/admin/samples/${sample.id}`, 200, { method: "PATCH", owner: true, body: { ...sampleInput, title: "Edited QA sample" } });
assert.match(await (await request(`/samples/${key}`, 200)).text(), /Edited QA sample/);
const missing = await request("/samples/phase4-fixture-missing", 404);
assert.match(await missing.text(), /Page unavailable|This page could not be found/);
assert.match(await (await request("/sitemap.xml", 200)).text(), new RegExp(`/samples/${key}`));
await request("/robots.txt", 200);
const enquiryInput = { name: "QA Customer", phone: "+91 9000000000", sampleId: sample.id, message: "Isolated sample enquiry." };
await request("/api/enquiries", 400, { method: "POST", body: { ...enquiryInput, website: "filled" } });
const enquiry = await (await request("/api/enquiries", 201, { method: "POST", body: enquiryInput })).json();
const updated = await (await request(`/api/admin/enquiries/${enquiry.enquiryId}`, 200, {
  method: "PATCH", owner: true, body: { status: "CONTACTED" },
})).json();
assert.equal(updated.enquiry.serviceId, service.id);
assert.equal(updated.enquiry.status, "CONTACTED");
await request("/api/analytics", 200, {
  method: "POST", body: { event: "sample_view", path: `/samples/${key}?test=private`, metadata: { title: "Edited QA sample", sampleId: sample.id } },
});
const analytics = await (await request("/api/admin/analytics", 200, { owner: true })).json();
assert(analytics.topSamples.some(({ id }) => id === sample.id));
assert(analytics.recentEvents.every(({ path }) => !path?.includes("test=private")));
await request("/api/admin/settings", 200, { method: "PUT", owner: true, body: { ...settings, hours: "9:00 AM – 7:15 PM" } });
assert.match(await (await request("/contact", 200)).text(), /7:15 PM/);
await request("/api/admin/settings", 200, { method: "PUT", owner: true, body: settings });
const logout = await request("/api/admin/logout", 200, { method: "POST", owner: true });
assert.match(logout.headers.get("set-cookie"), /Max-Age=0/i);
console.log(`Passed ${checks} isolated HTTP smoke checks.`);
