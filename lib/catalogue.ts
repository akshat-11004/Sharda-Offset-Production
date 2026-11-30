import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { services } from "@/lib-data";

export const previewImageSelection = {
  orderBy: { sortOrder: "asc" as const },
  take: 1,
  select: { url: true, altText: true },
};

export const sampleCardSelection = {
  id: true,
  title: true,
  slug: true,
  description: true,
  tags: true,
  category: { select: { name: true } },
  service: { select: { name: true } },
  images: previewImageSelection,
};

export const getPublicSample = cache((slug: string) => prisma.sample.findFirst({
  where: { slug, isActive: true },
  include: {
    category: { select: { name: true } },
    service: { select: { name: true } },
    images: { orderBy: { sortOrder: "asc" }, select: { id: true, url: true, altText: true } },
  },
}));

export const getPublicService = cache(async (slug: string) => {
  const canonicalService = services.find((item) => item.slug === slug);
  const legacyService = canonicalService ?? services.find((item) => item.slug === `${slug}s`);
  const records = await prisma.service.findMany({
    where: { slug: { in: legacyService ? [slug, legacyService.slug] : [slug] } },
    select: { id: true, slug: true, name: true, description: true, shortText: true, image: true, isActive: true },
  });
  const exact = records.find((item) => item.slug === slug);
  const databaseService = exact ?? records.find((item) => item.slug === legacyService?.slug);
  const fallback = exact ? canonicalService : legacyService;
  const name = databaseService?.name ?? fallback?.name;
  if (!name || databaseService?.isActive === false) return null;
  return {
    path: `/services/${encodeURIComponent(databaseService?.slug ?? fallback?.slug ?? slug)}`,
    databaseService, fallback, name,
    description: databaseService?.description || fallback?.blurb || name,
  };
});
