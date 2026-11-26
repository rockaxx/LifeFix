"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { toolDescription, toolTitle } from "@/lib/i18n";
import { findTool, type ToolId } from "@/lib/tools";
import { ToolIcon } from "./tool-icon";
import { useCopy } from "./workspace-provider";

export function ToolHeading({ id }: { id: ToolId }) {
  const { locale, t } = useCopy();
  const tool = findTool(id);
  if (!tool) return null;
  return <div className="page-heading">
    <Link href="/tools" className="text-link back-link"><ArrowLeft size={15} /> {t.allTools}</Link>
    <div className="page-title-row">
      <span className={`feature-glyph heading-glyph color-${tool.color}`}><ToolIcon id={id} size={28} /></span>
      <div><h1>{toolTitle(id, locale)}</h1><p>{toolDescription(id, locale)}</p></div>
    </div>
  </div>;
}

export function ToolPanel({ children, className = "", id }: { children: ReactNode; className?: string; id?: string }) {
  return <section className={`tool-panel ${className}`} id={id}>{children}</section>;
}
