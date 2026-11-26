"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { catalog } from "@/lib/tools";
import { toolDescription, toolTitle } from "@/lib/i18n";
import { ToolCard } from "./home-dashboard";
import { useCopy } from "./workspace-provider";

export function ToolCatalog() {
  const [filter, setFilter] = useState("");
  const [category, setCategory] = useState("all");
  const { t, locale } = useCopy();
  const term = filter.trim().toLocaleLowerCase(locale);
  const results = catalog.filter((item) => (category === "all" || category === item.category) &&
    [toolTitle(item.id, locale), toolDescription(item.id, locale), item.title, item.description].some((text) => text.toLocaleLowerCase(locale).includes(term)));
  return <div className="work-page">
    <div className="page-heading"><h1>{t.allTools}</h1><p>{t.toolTip}</p></div>
    <div className="catalog-controls">
      <label className="catalog-search"><Search size={18} /><input value={filter} onChange={(event) => setFilter(event.target.value)} aria-label="Search tools" placeholder="Search tools…" /></label>
      <div className="button-row" aria-label="Tool categories">{Object.entries({ all: "All", everyday: "Everyday", documents: "Documents", money: "Money" }).map(([id, title]) =>
        <button key={id} type="button" className={`button ${id === category ? "button-selected" : "button-muted"}`} aria-pressed={id === category} onClick={() => setCategory(id)}>{title}</button>
      )}</div>
    </div>
    {results.length ? <div className="tool-grid catalog-grid">{results.map((item) => <ToolCard id={item.id} key={item.id} />)}</div> :
      <p className="notice" role="status">No tools match that search.</p>}
  </div>;
}
