import Link from "next/link";
import type { CSSProperties } from "react";
import { ArrowUpRight } from "lucide-react";
import { services as fallbackServices } from "@/lib-data";
import { GlowingEffect } from "./interactions/GlowingEffect";
import { MagneticButton } from "./interactions/MagneticButton";
import { ResponsiveImage } from "@/components/ResponsiveImage";

export type ProductCategory = { name: string; slug: string; image?: { url: string; altText?: string | null } | null };

export function ServiceGrid({ categories = [] }: { categories?: ProductCategory[] }) {
  const items = categories.length ? categories : fallbackServices.map((service) => ({ name: service.name, slug: service.slug, image: null }));

  return (
    <section id="products" data-spotlight className="relative py-16 sm:py-20 lg:py-28">
      <div className="container-shell">
        <div data-reveal className="mb-8 flex items-end justify-between gap-5 sm:mb-10">
          <div className="max-w-xl">
            <p className="eyebrow">Explore our products</p>
            <h2 className="display mt-3 text-4xl sm:text-5xl">Made to be picked up, kept, and remembered.</h2>
          </div>
          <Link href="/samples" className="focus-ring hidden shrink-0 items-center gap-2 rounded-full border border-[var(--border)] bg-white px-4 py-3 text-sm font-semibold sm:inline-flex">
            <MagneticButton>All samples <ArrowUpRight size={16} /></MagneticButton>
          </Link>
        </div>
        <div className="product-grid">
          {items.slice(0, 8).map((item, index) => (
            <Link
              href={`/services/${item.slug}`}
              prefetch={false}
              key={item.slug}
              data-cursor="category"
              data-reveal
              style={{ "--reveal-delay": `${(index % 3) * 55}ms` } as CSSProperties}
              className={`product-card product-card-${(index % 5) + 1} focus-ring`}
            >
              <ResponsiveImage src={item.image?.url} alt={item.image?.altText || item.name}
                sizes={index === 0 || index === 2 ? "(max-width: 639px) 48vw, (max-width: 1279px) 48vw, 590px" : "(max-width: 639px) 48vw, (max-width: 1279px) 24vw, 295px"}
                className="card-image" fallback={
                <>
                  <ResponsiveImage src="/images/product-placeholder.webp" alt="" sizes="(max-width: 639px) 48vw, 590px" className="card-image product-placeholder" fallback={null} />
                  <span className="product-placeholder-label">Illustrative mockup</span>
                </>
              } />
              <div className="product-card-caption">
                <h3>{item.name}</h3>
                <span className="card-arrow" aria-hidden="true"><ArrowUpRight size={17} /></span>
              </div>
              <GlowingEffect />
            </Link>
          ))}
        </div>
        <Link href="/samples" className="focus-ring mt-6 inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-white px-4 py-3 text-sm font-semibold sm:hidden">
          <MagneticButton>Browse all samples <ArrowUpRight size={16} /></MagneticButton>
        </Link>
      </div>
    </section>
  );
}
