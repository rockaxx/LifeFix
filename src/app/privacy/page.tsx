import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { ToolPanel } from "@/components/tool-layout";

export const metadata: Metadata = {
  title: "Privacy", description: "How LifeFix handles uploads, saved items, advertising and your choices.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return <div className="work-page">
    <div className="page-heading page-title-row"><span className="feature-glyph heading-glyph color-violet"><ShieldCheck size={27} /></span>
      <div><h1>Privacy</h1><p>Where your information goes when you use LifeFix.</p></div>
    </div>
    <ToolPanel className="privacy-content profile-stack">
      <section><h2>Saved items</h2><p>Guest items are stored in this browser. Signed-in items are stored in the configured Supabase project. You can export or delete saved items in <Link href="/profile">Profile</Link>.</p></section>
      <section><h2>Camera and uploads</h2><p>Camera previews and barcode decoding run in your browser. Product lookup sends the barcode or search query to the configured product providers. When you analyze or translate content, LifeFix sends it to its server for processing by a self-hosted model. On an installation that runs entirely on your computer, analysis stays on that computer.</p></section>
      <section><h2>History and notifications</h2><p>Successful analysis and changes to your lists add a tool name and timestamp to history. Choose Save result to keep the analysis output. Push notifications include a generic reminder message. Open LifeFix to see the details.</p></section>
      <section><h2>Advertising</h2><p>Advertising is optional. A configured ad frame can load after you allow advertising in <Link href="/profile#settings">Profile</Link>. LifeFix does not pass your saved items, uploads, or analysis to the frame.</p></section>
    </ToolPanel>
  </div>;
}
