import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireOwnerApi } from "@/lib/auth/require-owner-api";
import { ingestAnalytics } from "@/lib/analytics-ingest";

// Preserve the existing public POST while new clients use /api/analytics.
export const POST = ingestAnalytics;

const days = { "7d": 7, "30d": 30, "90d": 90, all: 0 } as const;
type Range = keyof typeof days;
type DailyActivity = { date: string; events: number; pageViews: number; sampleViews: number; enquiries: number };
type PopularItem = { id: string | null; title: string; views: number };

function popularItems(start: Date, event: "sample_view" | "service_view") {
  const sample = event === "sample_view";
  const idKey = sample ? "sampleId" : "serviceId";
  const titleKey = sample ? "sampleTitle" : "serviceTitle";
  const unknownTitle = sample ? "Unknown sample" : "Unknown service";

  return prisma.$queryRaw<PopularItem[]>`
    WITH views AS (
      SELECT "metadata"->>${idKey}::text AS id,
        COALESCE("metadata"->>'title', "metadata"->>${titleKey}::text, ${unknownTitle}) AS title
      FROM "AnalyticsEvent"
      WHERE "createdAt" >= ${start} AND event = ${event}
    )
    SELECT min(id) AS id, min(title) AS title, count(*)::int AS views
    FROM views GROUP BY COALESCE(id, title)
    ORDER BY views DESC, title ASC LIMIT 10
  `;
}

export async function GET(request: Request) {
  try {
    if (!(await requireOwnerApi())) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const requestedRange = new URL(request.url).searchParams.get("range");
    const range: Range = requestedRange && Object.hasOwn(days, requestedRange) ? requestedRange as Range : "30d";
    const start = range === "all" ? new Date(0) : new Date(Date.now() - days[range] * 86400000);
    const where = { createdAt: { gte: start } };

    const [counts, daily, pages, topSamples, topServices, sessions, recentEvents] = await Promise.all([
      prisma.analyticsEvent.groupBy({ by: ["event"], where, _count: { _all: true } }),
      prisma.$queryRaw<DailyActivity[]>`
        SELECT to_char("createdAt", 'YYYY-MM-DD') AS date,
          count(*)::int AS events,
          count(*) FILTER (WHERE event = 'page_view')::int AS "pageViews",
          count(*) FILTER (WHERE event = 'sample_view')::int AS "sampleViews",
          count(*) FILTER (WHERE event = 'enquiry_submitted')::int AS enquiries
        FROM "AnalyticsEvent" WHERE "createdAt" >= ${start}
        GROUP BY 1 ORDER BY 1
      `,
      prisma.analyticsEvent.groupBy({
        by: ["path"], where: { ...where, event: "page_view", path: { not: null } },
        _count: { path: true }, orderBy: [{ _count: { path: "desc" } }, { path: "asc" }], take: 10,
      }),
      popularItems(start, "sample_view"),
      popularItems(start, "service_view"),
      prisma.$queryRaw<{ count: number }[]>`
        SELECT count(DISTINCT NULLIF("sessionId", ''))::int AS count
        FROM "AnalyticsEvent" WHERE "createdAt" >= ${start}
      `,
      prisma.analyticsEvent.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 50 }),
    ]);
    const eventBreakdown = counts.map(({ event, _count }) => ({ event, count: _count._all }))
      .sort((a, b) => b.count - a.count);
    const totals = new Map(eventBreakdown.map(({ event, count }) => [event, count]));
    const count = (event: string) => totals.get(event) ?? 0;
    const pageViews = count("page_view");
    const enquiries = count("enquiry_submitted");

    return NextResponse.json({
      success: true, range,
      summary: {
        totalEvents: eventBreakdown.reduce((sum, item) => sum + item.count, 0),
        pageViews, enquiries,
        sampleViews: count("sample_view"),
        serviceViews: count("service_view"),
        whatsappClicks: count("whatsapp_click"),
        phoneClicks: count("phone_click"),
        requestSimilar: count("request_similar"),
        enquiryStarted: count("enquiry_started"),
        chatbotOpens: count("chatbot_open"),
        sampleSearches: count("sample_search"),
        contactForms: count("contact_form_submit"),
        uniqueSessions: sessions[0]?.count ?? 0,
        enquiryRate: pageViews ? Number((100 * enquiries / pageViews).toFixed(2)) : 0,
      },
      daily, eventBreakdown, topSamples, topServices, recentEvents,
      topPages: pages.map(({ path, _count }) => ({ path, views: _count.path })),
    });
  } catch {
    console.error("Admin analytics query failed");
    return NextResponse.json({ success: false, error: "Unable to load analytics." }, { status: 500 });
  }
}
