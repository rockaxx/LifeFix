import Link from "next/link";
import { ArrowLeft, SearchX } from "lucide-react";
import { ToolPanel } from "@/components/tool-layout";

export default function NotFound() {
  return <div className="work-page">
    <div className="page-heading page-title-row">
      <span className="feature-glyph heading-glyph color-violet"><SearchX size={27} /></span>
      <div><h1>Page unavailable</h1><p>Check the address or choose a tool from the catalog.</p></div>
    </div>
    <ToolPanel><Link href="/tools" className="button button-primary"><ArrowLeft size={16} /> Browse tools</Link></ToolPanel>
  </div>;
}
