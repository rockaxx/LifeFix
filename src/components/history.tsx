"use client";

import Link from "next/link";
import { ChevronRight, Clock3, ScanLine, Trash2 } from "lucide-react";
import { toolTitle } from "@/lib/i18n";
import { findTool } from "@/lib/tools";
import { ResultContent } from "./scanner";
import { ToolIcon } from "./tool-icon";
import { ToolPanel } from "./tool-layout";
import { useCopy, useWorkspace } from "./workspace-provider";

export function History() {
  const { data, remove, loading } = useWorkspace();
  const { t, locale } = useCopy();
  const items = [...data.activity].sort((a, b) => b.created.localeCompare(a.created));
  const formatter = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" });
  return <div className="work-page">
    <div className="page-heading page-title-row"><span className="feature-glyph heading-glyph color-blue"><Clock3 size={27} /></span>
      <div><h1>{t.history}</h1><p>Reopen your saved results and recent tools.</p></div>
    </div>
    <ToolPanel className="profile-stack">
      {loading ? <p>Loading history…</p> : items.length ? <ul className="record-list">
        {items.map((item) => <li key={item.id}>
          <span className={`panel-icon color-${findTool(item.tool)?.color}`}><ToolIcon id={item.tool} size={16} /></span>
          <div className="record-content"><strong>{item.result?.title ?? toolTitle(item.tool, locale)}</strong>
            <small><time dateTime={item.created}>{formatter.format(new Date(item.created))}</time></small>
            {item.result ? <details className="record-details"><summary>Read saved result</summary><div className="activity-result"><ResultContent result={item.result} /></div></details> :
              <Link href={`/tools/${item.tool}`} className="text-link">Open tool <ChevronRight size={13} /></Link>}
          </div>
          <button className="icon-button" type="button" aria-label={`Delete ${item.result?.title ?? toolTitle(item.tool, locale)} from history`} onClick={() => void remove("activity", item.id)}><Trash2 size={16} /></button>
        </li>)}
      </ul> : <div className="form-stack">
        <h2>{t.noActivity}</h2><p className="field-hint">{t.activityTip}</p>
        <Link className="button button-primary form-button" href="/scan"><ScanLine size={16} /> Open scanner</Link>
      </div>}
    </ToolPanel>
  </div>;
}
