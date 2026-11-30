import { PageViewTracker } from "@/components/customer/PageViewTracker";
import Navbar from "@/components/customer/Navbar";
import { WhatsAppFab } from "@/components/customer/WhatsAppFab";
import { getSiteSettings } from "@/lib/site-settings";
import { CustomerMotion } from "@/components/customer/motion/CustomerMotion";
import Link from "next/link";
import { JsonLd } from "@/components/customer/JsonLd";
import { publicImageUrl, siteOrigin } from "@/lib/seo";
import "./interactions.css";

export default async function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const settings = await getSiteSettings();

  return (
    <CustomerMotion>
      <a href="#customer-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] rounded-lg bg-white p-3">Skip to content</a>
      <JsonLd data={{
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "LocalBusiness", "@id": `${siteOrigin}/#business`,
            name: settings.businessName, url: siteOrigin,
            logo: publicImageUrl(settings.logoUrl) ?? publicImageUrl("/images/logo1.png"),
            address: settings.address, telephone: settings.phonePrimary, email: settings.email,
          },
          {
            "@type": "WebSite", "@id": `${siteOrigin}/#website`, url: siteOrigin,
            name: settings.businessName, publisher: { "@id": `${siteOrigin}/#business` },
          },
        ],
      }} />
      <PageViewTracker />
      <Navbar
        businessName={settings.businessName}
        logoUrl={settings.logoUrl}
        whatsapp={settings.whatsapp}
        whatsappMessage={
          settings.whatsappMessage ||
          "Hello, I would like to enquire about printing."
        }
        phonePrimary={settings.phonePrimary}
        quickChat={
          <WhatsAppFab
            businessName={settings.businessName}
            whatsapp={settings.whatsapp}
            whatsappMessage={settings.whatsappMessage || "Hello, I would like to enquire about printing."}
          />
        }
      />
      <div className="customer-page" id="customer-content" tabIndex={-1}>{children}</div>
      <footer className="catalogue-footer border-t border-[var(--border)] py-10">
        <div className="container-shell flex flex-wrap items-center justify-between gap-4 text-sm text-[var(--muted)]">
          <p className="font-bold text-[var(--foreground)]">{settings.businessName}</p>
          <nav aria-label="Footer" className="flex flex-wrap gap-2">
            <Link className="focus-ring rounded px-2 py-3" href="/samples">Samples</Link>
            <Link className="focus-ring rounded px-2 py-3" href="/about">About</Link>
            <Link className="focus-ring rounded px-2 py-3" href="/contact">Contact</Link>
          </nav>
          <p>© {new Date().getFullYear()} {settings.businessName}</p>
        </div>
      </footer>
    </CustomerMotion>
  );
}
