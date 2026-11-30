import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowRight, MessageCircle } from "lucide-react";
import { SampleCard } from "@/components/customer/SampleCard";
import { EnquiryCta } from "@/components/customer/EnquiryCta";
import { GlowingEffect } from "@/components/customer/interactions/GlowingEffect";
import { MagneticButton } from "@/components/customer/interactions/MagneticButton";
import { prisma } from "@/lib/prisma";
import { ServiceViewTracker } from "@/components/customer/ServiceViewTracker";
import { TrackedAnchor } from "@/components/customer/TrackedAnchor";
import { getSiteSettings } from "@/lib/site-settings";
import { getPublicService, sampleCardSelection } from "@/lib/catalogue";
import { breadcrumbs, pageMetadata, publicImageUrl, siteOrigin } from "@/lib/seo";
import { JsonLd } from "@/components/customer/JsonLd";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const service = await getPublicService(slug);
  if (!service) notFound();
  return pageMetadata(service.path, `${service.name} in Nadiad`,
    service.databaseService?.shortText || service.description, service.databaseService?.image, service.name);
}

export default async function ServicePage({ params }: Props) {
  const { slug } = await params;
  const service = await getPublicService(slug);
  if (!service) notFound();
  const { databaseService, fallback, name, description, path } = service;
  const [settings, matches] = await Promise.all([
    getSiteSettings(),
    databaseService ? prisma.sample.findMany({
      where: { isActive: true, serviceId: databaseService.id },
      select: sampleCardSelection,
      orderBy: { createdAt: "desc" },
    }) : [],
  ]);
  const msg = `Hello, I am interested in ${name}. Please share details and pricing.`;
  return (
    <>
      <JsonLd data={breadcrumbs(name, path)} />
      <JsonLd data={{
        "@context": "https://schema.org", "@type": "Service", name, description,
        url: new URL(path, siteOrigin).href, image: publicImageUrl(databaseService?.image),
        provider: { "@id": `${siteOrigin}/#business` },
      }} />
      {databaseService && (
        <ServiceViewTracker
          serviceId={databaseService.id}
          slug={slug}
          title={databaseService.name}
        />
      )}
      <main>
        <section className="py-16 md:py-24">
          <div className="container-shell grid gap-12 lg:grid-cols-[1fr_.8fr] lg:items-center">
            <div>
              <p className="eyebrow">Printing service</p>
              <h1 className="display mt-3 text-5xl md:text-6xl">
                {name}
              </h1>
              <p className="mt-5 max-w-2xl whitespace-pre-line text-lg leading-8 text-[var(--muted)]">
                {description}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <TrackedAnchor
                  event="whatsapp_click"
                  metadata={{
                    location: "service_detail",
                    serviceId: databaseService?.id || null,
                  }}
                  href={`https://wa.me/${settings.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(msg)}`}
                  className="focus-ring inline-flex items-center gap-2 rounded-full bg-[var(--maroon)] px-5 py-3 font-semibold text-white"
                >
                  <MagneticButton><MessageCircle size={17} /> Enquire on WhatsApp</MagneticButton>
                </TrackedAnchor>
                <Link
                  href={databaseService ? `/contact?service=${encodeURIComponent(databaseService.id)}` : "/contact"}
                  className="focus-ring inline-flex items-center gap-2 rounded-full border border-[var(--border)] px-5 py-3 font-semibold"
                >
                  <MagneticButton>Send enquiry <ArrowRight size={16} /></MagneticButton>
                </Link>
              </div>
            </div>
            <div data-reveal className={`service-feature service-hero service-${fallback?.accent ?? "paper"}`}>
              <GlowingEffect />
              <span>{settings.businessName.toUpperCase()}</span>
              <strong>{name}</strong>
              <small>Design • Printing • Process</small>
            </div>
          </div>
        </section>
        <section className="bg-[var(--surface)] py-20">
          <div className="container-shell">
            <div data-reveal className="flex items-end justify-between gap-5">
              <div>
                <p className="eyebrow">Samples</p>
                <h2 className="display mt-3 text-4xl">See related work.</h2>
              </div>
              <Link
                href="/samples"
                className="text-sm font-semibold text-[var(--maroon)]"
              >
                Browse all →
              </Link>
            </div>
            {matches.length ? (
              <div className="mt-8 grid gap-5 md:grid-cols-3">
                {matches.map((sample) => (
                  <SampleCard key={sample.slug} sample={sample} />
                ))}
              </div>
            ) : (
              <div className="mt-8 rounded-2xl border border-dashed border-[var(--border)] p-10 text-center">
                <p className="font-semibold">
                  More samples are coming to this category.
                </p>
                <p className="mt-2 text-sm text-[var(--muted)]">
                  Tell the shop what you need and they can guide you directly.
                </p>
              </div>
            )}
          </div>
        </section>
        <EnquiryCta whatsapp={settings.whatsapp} />
      </main>
    </>
  );
}
