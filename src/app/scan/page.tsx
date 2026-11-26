import type { Metadata } from "next";
import { ScanLine } from "lucide-react";
import { Scanner } from "@/components/scanner";

export const metadata: Metadata = {
  title: "Smart Scanner", description: "Analyze a photo, document, message, or barcode with the LifeFix Smart Scanner.",
  alternates: { canonical: "/scan" },
};

export default function ScanPage() {
  return <div className="work-page">
    <div className="page-heading page-title-row">
      <span className="feature-glyph heading-glyph color-violet"><ScanLine size={29} /></span>
      <div><h1>Smart Scanner</h1><p>Start with text, a photo, a document or a barcode.</p></div>
    </div>
    <Scanner />
  </div>;
}
