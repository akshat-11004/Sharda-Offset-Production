import type { Metadata } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import { isPreview, siteOrigin } from "@/lib/seo";
import "./globals.css";

const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope" });
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  variable: "--font-cormorant",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  title: { default: "Sharda Offset", template: "%s | Sharda Offset" },
  icons: { icon: "/images/logo1.png" },
  robots: isPreview ? { index: false, follow: false } : undefined,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body className={`${manrope.variable} ${cormorant.variable}`}>{children}</body></html>;
}
