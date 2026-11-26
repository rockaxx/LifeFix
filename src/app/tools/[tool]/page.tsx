import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Calculators } from "@/components/calculators";
import { Expenses } from "@/components/expenses";
import { Reminders } from "@/components/reminders";
import { Scanner } from "@/components/scanner";
import { Shopping } from "@/components/shopping";
import { ToolHeading } from "@/components/tool-layout";
import { catalog, findTool } from "@/lib/tools";

type Props = { params: Promise<{ tool: string }> };

export function generateStaticParams() {
  return catalog.map(({ id }) => ({ tool: id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const entry = findTool((await params).tool);
  if (!entry) return {};
  return { title: entry.title, description: entry.description, alternates: { canonical: entry.path }, openGraph: { title: `${entry.title} · LifeFix`, description: entry.description } };
}

export default async function ToolPage({ params }: Props) {
  const entry = findTool((await params).tool);
  if (!entry) notFound();
  const { id } = entry;
  const content = id === "reminders" ? <Reminders /> :
    id === "expenses" ? <Expenses /> :
    id === "shopping" ? <Suspense fallback={<p className="notice">Loading PriceRadar…</p>}><Shopping /></Suspense> :
    id === "calculators" ? <Calculators /> :
    <Scanner initialTool={id} embedded />;
  return <div className="work-page"><ToolHeading id={id} />{content}</div>;
}
