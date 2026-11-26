"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  ArrowRight, ArrowUpRight, Barcode, CalendarDays, Camera, ChevronRight, Clock3, FileText,
  Image as ImageIcon, Paperclip, Plus, ScanLine, Search, Sparkle, Sparkles,
} from "lucide-react";
import { findTool, quickTools, type ToolId } from "@/lib/tools";
import { toolDescription, toolTitle } from "@/lib/i18n";
import { allowedFileTypes } from "@/lib/validation";
import { ToolIcon } from "./tool-icon";
import { useCopy, useWorkspace } from "./workspace-provider";

export function ToolCard({ id, compact = false }: { id: ToolId; compact?: boolean }) {
  const { locale } = useCopy();
  const tool = findTool(id);
  if (!tool) return null;
  const short = { documents: "Documents", repairs: "Repairs", expenses: "Money", cooking: "Cooking", reminders: "Reminders", shopping: "Shopping", translate: "Translation", calculators: "Calculators" };
  const title = compact && locale === "en" ? short[id as keyof typeof short] ?? tool.title : toolTitle(id, locale);
  return <Link href={tool.path} className={`tool-card color-${tool.color} ${compact ? "tool-card-compact" : ""}`}>
    <span className="feature-glyph"><ToolIcon id={id} size={21} /></span>
    <ArrowUpRight size={16} className="tool-arrow" />
    <span className="tool-card-copy">
      <strong>{title}</strong>
      <span>{toolDescription(id, locale)}</span>
    </span>
  </Link>;
}

function ScannerArt() {
  return <div className="scanner-art" aria-hidden="true">
    <div className="art-grid" />
    <span className="orbit orbit-outer" /><span className="orbit orbit-middle" /><span className="orbit orbit-inner" />
    <span className="art-tile art-camera"><Camera size={21} /></span>
    <span className="art-tile art-document"><FileText size={21} /></span>
    <span className="art-tile art-image"><ImageIcon size={21} /></span>
    <span className="art-tile art-scan"><ScanLine size={49} strokeWidth={1.35} /><Sparkle size={17} fill="currentColor" /></span>
    <Sparkle size={13} className="art-spark art-spark-one" /><Sparkle size={10} className="art-spark art-spark-two" />
    <span className="art-dot art-dot-one" /><span className="art-dot art-dot-two" /><span className="art-dot art-dot-three" />
  </div>;
}

function HomeHero() {
  const [question, setQuestion] = useState("");
  const upload = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const { setDraft } = useWorkspace();
  const { t, locale } = useCopy();
  return <section className="hero">
    <ScannerArt />
    <div className="hero-content">
      <p className="hero-eyebrow"><Sparkles size={14} /> {t.welcome}</p>
      <h1>{locale === "en" ? <>How can we help<br className="hero-break" /> you <span>today?</span></> : t.question}</h1>
      <p className="hero-tagline">{t.tagline}</p>
      <form className="hero-form" onSubmit={(event) => {
        event.preventDefault();
        setDraft({ text: question });
        router.push("/scan");
      }}>
        <Search size={20} strokeWidth={1.8} />
        <input aria-label={t.input} placeholder={t.input} value={question} maxLength={6000} onChange={(event) => setQuestion(event.target.value)} />
        <button type="submit" className="hero-submit" aria-label={t.ask}><span>{t.ask}</span> <ArrowRight size={17} /></button>
      </form>
      <div className="hero-actions">
        <button type="button" onClick={() => { setDraft({ mode: "camera" }); router.push("/scan"); }}><Camera size={15} /> {t.camera}</button>
        <button type="button" onClick={() => upload.current?.click()}><Paperclip size={15} /> {t.upload}</button>
        <button type="button" onClick={() => { setDraft({ mode: "barcode" }); router.push("/scan"); }}><Barcode size={16} /> {t.barcode}</button>
        <input ref={upload} type="file" hidden accept={allowedFileTypes.join(",")} onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) { setDraft({ file }); router.push("/scan"); }
        }} />
      </div>
    </div>
  </section>;
}

function DashboardSide() {
  const { data } = useWorkspace();
  const { t, locale } = useCopy();
  const reminders = data.reminders.filter((item) => !item.completed).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3);
  const activity = [...data.activity].sort((a, b) => b.created.localeCompare(a.created)).slice(0, 3);
  const related: Partial<Record<ToolId, ToolId>> = { cooking: "shopping", repairs: "shopping", shopping: "calculators", reminders: "bills", bills: "reminders", expenses: "calculators", documents: "reminders", contracts: "reminders", communication: "translate" };
  const suggestion = activity[0] ? findTool(related[activity[0].tool] ?? "assistant") : null;
  const formatDate = (date: string) => new Intl.DateTimeFormat(locale, { month: "short", day: "numeric" }).format(new Date(`${date}T12:00:00`));
  return <aside className="dashboard-side">
    <section className="dashboard-panel reminders-panel">
      <div className="panel-heading">
        <span className="panel-icon color-pink"><CalendarDays size={17} /></span>
        <h2>{t.upcoming}</h2>
        {reminders.length > 0 && <Link href="/tools/reminders" aria-label={t.viewAll}><ChevronRight size={19} /></Link>}
      </div>
      {reminders.length ? <ul className="dashboard-list">
        {reminders.map((item) => <li key={item.id}><Link href="/tools/reminders"><strong>{item.title}</strong><time dateTime={item.date}>{formatDate(item.date)}</time></Link></li>)}
      </ul> : <div className="dashboard-empty">
        <span className="empty-glyph color-pink"><CalendarDays size={26} strokeWidth={1.4} /></span>
        <strong>{t.noReminders}</strong><p>{t.reminderTip}</p>
      </div>}
      <Link className="panel-action" href="/tools/reminders#add-reminder"><Plus size={16} /> {t.addReminder}</Link>
    </section>
    <section className="dashboard-panel activity-panel">
      <div className="panel-heading">
        <span className="panel-icon color-blue"><Clock3 size={17} /></span>
        <h2>{t.recent}</h2>
        <Link href="/history" aria-label={t.history}><ChevronRight size={19} /></Link>
      </div>
      {activity.length ? <ul className="dashboard-list">
        {activity.map((item) => <li key={item.id}><Link href={item.result ? "/history" : `/tools/${item.tool}`}><strong>{toolTitle(item.tool, locale)}</strong><time dateTime={item.created}>{new Intl.DateTimeFormat(locale, { month: "short", day: "numeric" }).format(new Date(item.created))}</time></Link></li>)}
      </ul> : <div className="activity-empty"><span><Clock3 size={19} strokeWidth={1.6} /></span><div><strong>{t.noActivity}</strong><p>{t.activityTip}</p></div></div>}
    </section>
    {suggestion && <section className="dashboard-panel">
      <div className="panel-heading"><span className="panel-icon color-violet"><Sparkles size={17} /></span><h2>{t.tryNext}</h2></div>
      <ul className="dashboard-list"><li><Link href={suggestion.path}>
        <strong>{toolTitle(suggestion.id, locale)}</strong><ArrowUpRight size={16} />
      </Link></li></ul>
    </section>}
  </aside>;
}

export function HomeDashboard() {
  const { t } = useCopy();
  return <div className="dashboard">
    <HomeHero />
    <div className="dashboard-body">
      <section className="quick-tools">
        <div className="section-heading">
          <div><h2>{t.quickTools}</h2><p>{t.toolTip}</p></div>
          <Link href="/tools" className="text-link">{t.viewAllTools} <ArrowRight size={15} /></Link>
        </div>
        <div className="tool-grid">{quickTools.map((id) => <ToolCard id={id} compact key={id} />)}</div>
      </section>
      <DashboardSide />
    </div>
  </div>;
}
