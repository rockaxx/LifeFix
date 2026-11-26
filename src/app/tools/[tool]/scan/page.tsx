import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ScanLine } from "lucide-react";
import { Scanner } from "@/components/scanner";
import { findTool } from "@/lib/tools";

const allowed = ["expenses", "reminders", "shopping"] as const;

export const metadata: Metadata = { title: "Analyze a file", robots: { index: false } };

export function generateStaticParams() {
  return allowed.map((tool) => ({ tool }));
}

export default async function ToolScan({ params }: { params: Promise<{ tool: string }> }) {
  const tool = (await params).tool;
  const entry = findTool(tool);
  if (!entry || !allowed.some((id) => id === tool)) notFound();
  return <div className="work-page">
    <div className="page-heading">
      <Link href={entry.path} className="text-link back-link"><ArrowLeft size={15} /> {entry.title}</Link>
      <div className="page-title-row">
        <span className={`feature-glyph heading-glyph color-${entry.color}`}><ScanLine size={28} /></span>
        <div><h1>{tool === "expenses" ? "Scan a receipt" : tool === "reminders" ? "Find a deadline" : "Identify a product"}</h1><p>Add a photo or document to extract the details.</p></div>
      </div>
    </div>
    <Scanner initialTool={entry.id} embedded />
  </div>;
}
