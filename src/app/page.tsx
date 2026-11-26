import type { Metadata } from "next";
import { HomeDashboard } from "@/components/home-dashboard";
import { AdSlot } from "@/components/ad-slot";
import { siteUrl } from "@/lib/site";
import { sanitizeOfferUrl } from "@/lib/validation";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  const structured = {
    "@context": "https://schema.org", "@type": "WebApplication", name: "LifeFix",
    url: siteUrl(), applicationCategory: "UtilitiesApplication", operatingSystem: "Web",
    offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
  };
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structured).replace(/</g, "\\u003c") }} />
    <HomeDashboard />
    <AdSlot url={sanitizeOfferUrl(process.env.LIFEFIX_AD_FRAME_URL)} />
  </>;
}
