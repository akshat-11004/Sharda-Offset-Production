import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, MessageCircle, Phone } from "lucide-react";
import { SampleCard } from "@/components/customer/SampleCard";
import { prisma } from "@/lib/prisma";
import { SampleViewTracker } from "@/components/customer/SampleViewTracker";
import { TrackedAnchor } from "@/components/customer/TrackedAnchor";
import { getSiteSettings } from "@/lib/site-settings";
import { SampleImageGallery } from "@/components/customer/SampleImageGallery";
import { MagneticButton } from "@/components/customer/interactions/MagneticButton";
import { getPublicSample, sampleCardSelection } from "@/lib/catalogue";
import { breadcrumbs, pageMetadata, publicImageUrl } from "@/lib/seo";
import { JsonLd } from "@/components/customer/JsonLd";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const sample = await getPublicSample(slug);
  if (!sample) notFound();
  return pageMetadata(`/samples/${encodeURIComponent(sample.slug)}`, sample.title,
    sample.description || `Browse this ${sample.category.name} printing sample from Sharda Offset in Nadiad.`,
    sample.images.find(({ url }) => publicImageUrl(url))?.url, sample.title);
}

export default async function SampleDetail({
  params,
}: Props) {
  const { slug } = await params;
  const sample = await getPublicSample(slug);
  if (!sample) notFound();
  const [settings, related] = await Promise.all([getSiteSettings(), prisma.sample.findMany({
    where: {
      isActive: true,
      categoryId: sample.categoryId,
      id: { not: sample.id },
    },
    select: sampleCardSelection,
    take: 3,
    orderBy: { createdAt: "desc" },
  })]);
  const msg = `Hello, I am interested in a design similar to: ${sample.title}. Please share details and pricing.`;

  return (
    <>
      <JsonLd data={breadcrumbs(sample.title, `/samples/${encodeURIComponent(sample.slug)}`, { name: "Samples", path: "/samples" })} />
      <SampleViewTracker
        sampleId={sample.id}
        slug={sample.slug}
        title={sample.title}
        categoryId={sample.categoryId}
        serviceId={sample.serviceId}
      />
      <main>
        <section className="py-12 md:py-16">
          <div className="container-shell">
            <Link
              href="/samples"
              className="focus-ring inline-flex items-center gap-2 rounded-full px-1 py-2 text-sm font-semibold text-[var(--muted)]"
            >
              <ArrowLeft size={16} /> Back to samples
            </Link>
            <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,.95fr)] lg:items-center">
              <SampleImageGallery images={sample.images} title={sample.title} sampleId={sample.id} />
              <div>
                <p className="eyebrow">
                  {sample.category.name}
                  {sample.isFeatured ? " · Featured" : ""}
                </p>
                <h1 data-reveal className="display mt-3 text-5xl md:text-6xl">
                  {sample.title}
                </h1>
                <p className="mt-5 text-lg leading-8 text-[var(--muted)]">
                  {sample.description}
                </p>
                <dl className="mt-7 grid gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 text-sm">
                  <Detail label="Category" value={sample.category.name} />
                  <Detail label="Service" value={sample.service.name} />
                  <Detail label="Material" value={sample.material} />
                  <Detail label="Size" value={sample.size} />
                  {sample.tags.length > 0 && (
                    <div>
                      <dt className="font-semibold">Tags</dt>
                      <dd className="mt-2 flex flex-wrap gap-2">
                        {sample.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full bg-black/5 px-2.5 py-1 text-xs"
                          >
                            #{tag}
                          </span>
                        ))}
                      </dd>
                    </div>
                  )}
                </dl>
                <div className="mt-7 flex flex-wrap gap-3">
                  <TrackedAnchor
                    event="request_similar"
                    secondaryEvent="whatsapp_click"
                    metadata={{ sampleId: sample.id, slug: sample.slug }}
                    href={`https://wa.me/${settings.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(msg)}`}
                    className="focus-ring inline-flex items-center gap-2 rounded-full bg-[var(--maroon)] px-5 py-3 font-semibold text-white"
                  >
                    <MagneticButton><MessageCircle size={17} /> Request similar design</MagneticButton>
                  </TrackedAnchor>
                  <Link href={`/contact?sample=${encodeURIComponent(sample.id)}`} className="focus-ring inline-flex items-center rounded-full border border-[var(--border)] px-5 py-3 font-semibold">Send enquiry</Link>
                  <TrackedAnchor
                    event="phone_click"
                    metadata={{
                      location: "sample_detail",
                      sampleId: sample.id,
                    }}
                    href={`tel:${settings.phonePrimary?.replace(/\s/g, "")}`}
                    className="focus-ring inline-flex items-center gap-2 rounded-full border border-[var(--border)] px-5 py-3 font-semibold"
                  >
                    <Phone size={17} /> Call us
                  </TrackedAnchor>
                </div>
              </div>
            </div>
          </div>
        </section>
        {related.length > 0 && (
          <section className="border-t border-[var(--border)] bg-[var(--surface)] py-20">
            <div className="container-shell">
              <p data-reveal className="eyebrow">More like this</p>
              <h2 className="display mt-3 text-4xl">Related samples.</h2>
              <div className="mt-8 grid gap-5 md:grid-cols-3">
                {related.map((item) => (
                  <SampleCard key={item.slug} sample={item} />
                ))}
              </div>
            </div>
          </section>
        )}
      </main>
    </>
  );
}

function Detail({ label, value }: { label: string; value: string | null }) {
  if (!value) return null;
  return (
    <div>
      <dt className="font-semibold">{label}</dt>
      <dd className="mt-1 text-[var(--muted)]">{value}</dd>
    </div>
  );
}
