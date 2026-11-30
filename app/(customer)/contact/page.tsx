import EnquiryForm from "@/components/customer/EnquiryForm";
import { prisma } from "@/lib/prisma";
import { Mail, MapPin, Phone, Clock3 } from "lucide-react";
import { getSiteSettings } from "@/lib/site-settings";
import { pageMetadata } from "@/lib/seo";
import { TrackedAnchor } from "@/components/customer/TrackedAnchor";

export const metadata = pageMetadata("/contact", "Contact Our Nadiad Printing Shop", "Contact Sharda Offset on Santram Road, Nadiad, for printing and graphic design enquiries. Find the shop address, phone number and business hours.");

export default async function Contact({ searchParams }: { searchParams: Promise<{ service?: string; sample?: string }> }) {
  const [settings, defaults, services, samples] = await Promise.all([
    getSiteSettings(),
    searchParams,
    prisma.service.findMany({
      where: { isActive: true },
      orderBy: { displayOrder: "asc" },
      select: {
        id: true,
        name: true,
      },
    }),
    prisma.sample.findMany({
      where: { isActive: true },
      orderBy: { title: "asc" },
      select: {
        id: true,
        title: true,
      },
    }),
  ]);

  return (
    <main>
      <section className="py-16 md:py-24">
        <div className="container-shell">
          <p className="eyebrow">Contact</p>

          <h1 className="display mt-3 max-w-3xl text-5xl md:text-6xl">
            Tell us what you want to print.
          </h1>

          <p className="mt-5 max-w-2xl text-lg leading-8 text-[var(--muted)]">
            Share the basics and the shop can follow up with the right
            questions.
          </p>

          <div className="mt-12 grid gap-5 lg:grid-cols-[.8fr_1.2fr]">
            <div className="space-y-3">
              <div data-reveal className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
                <div className="flex gap-4">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[var(--background)]">
                    <MapPin size={18} />
                  </span>

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[.15em] text-[var(--muted)]">
                      Address
                    </p>

                    <p className="mt-2 text-sm leading-6">{settings.address}</p>
                  </div>
                </div>
              </div>

              <div data-reveal className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
                <div className="flex gap-4">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[var(--background)]">
                    <Phone size={18} />
                  </span>

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[.15em] text-[var(--muted)]">
                      Phone
                    </p>

                    <div className="mt-1 flex flex-wrap gap-x-3 text-sm">
                      {[...new Set([settings.phonePrimary, settings.phoneSecondary])].map((phone) => phone && (
                        <TrackedAnchor key={phone} event="phone_click" metadata={{ location: "contact" }} href={`tel:${phone.replace(/[^+\d]/g, "")}`} className="focus-ring inline-flex min-h-8 items-center underline">{phone}</TrackedAnchor>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div data-reveal className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
                <div className="flex gap-4">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[var(--background)]">
                    <Mail size={18} />
                  </span>

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[.15em] text-[var(--muted)]">
                      Email
                    </p>

                    <a href={`mailto:${settings.email}`} className="focus-ring mt-2 block break-all text-sm leading-6 underline">{settings.email}</a>
                  </div>
                </div>
              </div>

              <div data-reveal className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
                <div className="flex gap-4">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[var(--background)]">
                    <Clock3 size={18} />
                  </span>

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[.15em] text-[var(--muted)]">
                      Hours
                    </p>

                    <p className="mt-2 text-sm leading-6">{settings.hours}</p>
                  </div>
                </div>
              </div>
            </div>

            <EnquiryForm services={services} samples={samples}
              defaultServiceId={services.find(({ id }) => id === defaults.service)?.id}
              defaultSampleId={samples.find(({ id }) => id === defaults.sample)?.id}
            />
          </div>
        </div>
      </section>
    </main>
  );
}
