"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { trackEvent } from "@/lib/analytics";

export function PageViewTracker() {
  const path = usePathname();
  const lastPath = useRef("");

  useEffect(() => {
    if (path === lastPath.current) return;
    lastPath.current = path;
    trackEvent({ event: "page_view", path });
  }, [path]);

  return null;
}
