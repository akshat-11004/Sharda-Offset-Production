import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { readRequestJson } from "@/lib/request-json";

const events = z.enum([
  "page_view", "sample_view", "sample_search", "service_view", "whatsapp_click", "phone_click",
  "enquiry_started", "chatbot_open", "chatbot_message", "chatbot_intent", "chatbot_redirect",
  "request_similar", "contact_form_submit",
]);

const slug = z.string().max(180).regex(/^[a-z0-9-]+$/i);
const optionalSlug = slug.nullish();
const publicPath = /^(?:\/|\/(?:about|contact|samples)|\/(?:samples|services)\/[a-z0-9-]+)\/?$/i;
const schema = z.object({
  event: events,
  path: z.string().max(500).transform((value) => value.split(/[?#]/, 1)[0]).refine((value) => publicPath.test(value)).optional(),
  metadata: z.object({
    sampleId: optionalSlug,
    serviceId: optionalSlug,
    categoryId: optionalSlug,
    slug: optionalSlug,
    title: z.string().max(160).nullish(),
    category: z.string().max(100).nullish(),
    location: z.string().max(64).regex(/^[a-z0-9_-]+$/i).optional(),
  }).optional(),
});

export async function ingestAnalytics(request: Request) {
  const result = schema.safeParse(await readRequestJson(request, 4 * 1024));
  if (!result.success) return NextResponse.json({ success: false, error: "Invalid analytics event." }, { status: 400 });

  try {
    await prisma.analyticsEvent.create({ data: result.data, select: { id: true } });
    return NextResponse.json({ success: true });
  } catch {
    console.error("Analytics event write failed");
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
