import type { Metadata } from "next";
import { normalizeImageSource } from "./image-source";

const fallbackOrigin = "https://sharda-offset-production.vercel.app";

function productionOrigin() {
  try {
    const url = new URL(process.env.SITE_URL || fallbackOrigin);
    if (url.protocol === "https:" && !url.username && !url.password) return url.origin;
  } catch {
    // Use the known production address when configuration is invalid.
  }
  return fallbackOrigin;
}

export const siteOrigin = productionOrigin();
export const siteName = "Sharda Offset";
export const isPreview = Boolean(process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production");

export function publicImageUrl(source?: string | null) {
  const normalized = normalizeImageSource(source);
  if (!normalized || normalized.startsWith("http:")) return undefined;
  return new URL(normalized, siteOrigin).href;
}

export function pageMetadata(path: string, title: string, description: string, image?: string | null, alt = siteName): Metadata {
  const summary = description.replace(/\s+/g, " ").trim();
  const excerpt = summary.length > 160 ? `${summary.slice(0, 157).trimEnd()}…` : summary;
  const canonical = new URL(path, siteOrigin).href;
  const previewImage = publicImageUrl(image) ?? publicImageUrl("/images/logo1.png")!;
  return {
    title,
    description: excerpt,
    alternates: { canonical },
    openGraph: {
      type: "website",
      locale: "en_IN",
      siteName,
      url: canonical,
      title,
      description: excerpt,
      images: [{ url: previewImage, alt: image && publicImageUrl(image) ? alt : siteName }],
    },
    twitter: { card: "summary_large_image", title, description: excerpt, images: [previewImage] },
  };
}

export function breadcrumbs(name: string, path: string, parent?: { name: string; path: string }) {
  const pages = [{ name: "Home", path: "/" }, ...(parent ? [parent] : []), { name, path }];
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: pages.map((page, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: page.name,
      item: new URL(page.path, siteOrigin).href,
    })),
  };
}
