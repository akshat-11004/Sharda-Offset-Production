
"use client";

import { ImageOff } from "lucide-react";
import { ResponsiveImage } from "@/components/ResponsiveImage";

export default function AdminImage({ src, alt, className = "" }: { src?: string | null; alt: string; className?: string }) {
  return (
    <div className={`ad-image relative ${className}`}>
      <ResponsiveImage src={src} alt={alt} sizes="(max-width: 639px) 90vw, 400px" fallback={
        <span><ImageOff aria-hidden="true" />{src?.trim() ? "Preview unavailable" : "No image"}</span>
      } />
    </div>
  );
}
