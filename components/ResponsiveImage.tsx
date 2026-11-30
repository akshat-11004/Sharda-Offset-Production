"use client";

import Image from "next/image";
import { useCallback, useState, type ReactNode } from "react";
import { canOptimizeImage, normalizeImageSource } from "@/lib/image-source";

export function ResponsiveImage({
  src, alt, sizes, className, eager = false, highPriority = false, fallback,
}: {
  src?: string | null;
  alt: string;
  sizes: string;
  className?: string;
  eager?: boolean;
  highPriority?: boolean;
  fallback: ReactNode;
}) {
  const source = normalizeImageSource(src);
  const [failedSource, setFailedSource] = useState<string>();
  const [failedOriginal, setFailedOriginal] = useState<string>();
  const optimize = Boolean(source && canOptimizeImage(source) && failedSource !== source);
  const fail = useCallback(() => {
    if (optimize) setFailedSource(source);
    else setFailedOriginal(source);
  }, [optimize, source, setFailedSource, setFailedOriginal]);
  const checkImage = useCallback((image: HTMLImageElement | null) => {
    if (image?.complete && image.naturalWidth === 0) fail();
  }, [fail]);

  if (!source || failedOriginal === source) return fallback;

  return (
    <Image
      key={optimize ? "optimized" : "original"}
      ref={checkImage}
      src={source}
      alt={alt}
      fill
      sizes={sizes}
      className={className}
      unoptimized={!optimize}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={highPriority ? "high" : undefined}
      onError={fail}
    />
  );
}
