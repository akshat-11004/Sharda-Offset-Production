import type { MetadataRoute } from "next";
import { isPreview, siteOrigin } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  if (isPreview) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/"] },
    sitemap: `${siteOrigin}/sitemap.xml`,
  };
}
