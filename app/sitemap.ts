import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { isPreview, siteOrigin } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (isPreview) return [];
  const [samples, services] = await Promise.all([
    prisma.sample.findMany({ where: { isActive: true }, select: { slug: true, updatedAt: true } }),
    prisma.service.findMany({ where: { isActive: true }, select: { slug: true, updatedAt: true } }),
  ]);

  return [
    ...["/", "/samples", "/about", "/contact"].map((path) => ({ url: new URL(path, siteOrigin).href })),
    ...samples.map(({ slug, updatedAt }) => ({ url: `${siteOrigin}/samples/${encodeURIComponent(slug)}`, lastModified: updatedAt })),
    ...services.map(({ slug, updatedAt }) => ({ url: `${siteOrigin}/services/${encodeURIComponent(slug)}`, lastModified: updatedAt })),
  ];
}
