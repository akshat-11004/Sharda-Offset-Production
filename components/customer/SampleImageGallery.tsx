"use client";

import { useState, ViewTransition } from "react";
import { ResponsiveImage } from "@/components/ResponsiveImage";
import { normalizeImageSource } from "@/lib/image-source";

type Image = { id: string; url: string; altText?: string | null };

export function SampleImageGallery({ images, title, sampleId }: { images: Image[]; title: string; sampleId: string }) {
  const [active, setActive] = useState(0);
  const available = images.flatMap((image) => {
    const source = normalizeImageSource(image.url);
    return source ? [{ ...image, url: source }] : [];
  });
  if (!available.length) return <div className="sample-art min-h-[280px] rounded-[2rem] sm:min-h-[420px]"><div className="sample-paper"><span>Sample</span><strong>{title}</strong><small>Sharda Offset</small></div><span className="sample-mark">SO</span></div>;
  const image = available[active] ?? available[0];

  return (
    <div className="grid min-w-0 gap-3">
      <a href={image.url} target="_blank" rel="noreferrer" data-cursor="full-image" className="focus-ring block overflow-hidden rounded-[2rem] bg-[#eee7df]" aria-label={`Open full-size image for ${title}`}>
        <ViewTransition name={image === available[0] ? `print-sample-${sampleId}` : undefined} share="sample-morph" default="none">
          <div className="paper-image relative aspect-[4/5] w-full sm:aspect-[5/4]">
            <ResponsiveImage key={image.id} src={image.url} alt={image.altText || title} className="object-contain"
              sizes="(max-width: 1023px) 92vw, (max-width: 1279px) 48vw, 620px" eager highPriority={active === 0}
              fallback={<p className="grid h-full place-items-center text-sm text-[var(--muted)]">Image unavailable</p>} />
          </div>
        </ViewTransition>
      </a>
      {available.length > 1 && (
        <div className="flex snap-x gap-2 overflow-x-auto px-1 pt-1 pb-2" data-native-scroll>
          {available.map((item, index) => (
            <button
              type="button"
              key={item.id}
              onClick={() => setActive(index)}
              aria-label={`View image ${index + 1}`}
              aria-pressed={image.id === item.id}
              className={`sample-thumbnail focus-ring relative h-16 w-16 shrink-0 snap-start overflow-hidden rounded-xl border-2 bg-[#eee7df] ${image.id === item.id ? "border-[var(--maroon)]" : "border-transparent"}`}
            >
              <ResponsiveImage src={item.url} alt="" sizes="64px" className="object-cover" fallback={null} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
