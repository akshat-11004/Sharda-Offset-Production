'use client';

import { useEffect, useRef } from 'react';
import { trackEvent } from '@/lib/analytics';

export function ServiceViewTracker({ serviceId, slug, title }: { serviceId: string; slug: string; title: string }) {
  const tracked = useRef<string>(null);
  useEffect(() => {
    if (tracked.current === slug) return;
    tracked.current = slug;
    trackEvent({ event: 'service_view', metadata: { serviceId, slug, title } });
  }, [serviceId, slug, title]);
  return null;
}
