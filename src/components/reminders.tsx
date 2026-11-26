"use client";

import Link from "next/link";
import { CalendarDays, Check, ChevronLeft, ChevronRight, Clock3, Pencil, Plus, ScanLine, Trash2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { daysBetween, localDate, nextOccurrence, validDate, type Repeat } from "@/lib/domain";
import type { RecordFor } from "@/lib/workspace";
import { ToolPanel } from "./tool-layout";
import { useCopy, useWorkspace } from "./workspace-provider";

type Reminder = RecordFor<"reminders">;

function deliveryDate(date: string, days: number) {
  const time = new Date(`${date}T09:00:00`);
  time.setDate(time.getDate() - days);
  return time.toISOString();
}

function Calendar({ reminders }: { reminders: Reminder[] }) {
  const { locale } = useCopy();
  const [month, setMonth] = useState(() => `${localDate().slice(0, 7)}-01`);
  const first = new Date(`${month}T12:00:00`);
  const offset = (first.getDay() + 6) % 7;
  const length = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const title = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(first);
  const weekdays = Array.from({ length: 7 }, (_, index) => new Intl.DateTimeFormat(locale, { weekday: "short" }).format(new Date(2024, 0, index + 1)));
  function move(step: number) {
    setMonth(localDate(new Date(first.getFullYear(), first.getMonth() + step, 1)));
  }
  return <ToolPanel className="calendar-panel">
    <div className="calendar-heading"><h2>{title}</h2><div className="button-row">
      <button type="button" className="icon-button" aria-label="Previous month" onClick={() => move(-1)}><ChevronLeft size={18} /></button>
      <button type="button" className="icon-button" aria-label="Next month" onClick={() => move(1)}><ChevronRight size={18} /></button>
    </div></div>
    <div className="calendar-grid">
      {weekdays.map((name, index) => <span className="calendar-label" key={index}>{name}</span>)}
      {Array.from({ length: offset }, (_, index) => <span key={`empty-${index}`} />)}
      {Array.from({ length }, (_, index) => {
        const day = index + 1;
        const date = `${month.slice(0, 8)}${String(day).padStart(2, "0")}`;
        const items = reminders.filter((item) => item.date === date && !item.completed);
        return <span key={date} className={`calendar-day ${items.length ? "has-event" : ""}`} aria-current={date === localDate() ? "date" : undefined}
          title={items.map((item) => item.title).join(", ")} aria-label={items.length ? `${day}: ${items.map((item) => item.title).join(", ")}` : undefined}>
          {day}{items.length > 0 && <i />}
        </span>;
      })}
    </div>
  </ToolPanel>;
}

export function Reminders() {
  const { data, save, remove, draft, setDraft, loading, addActivity } = useWorkspace();
  const { locale, t } = useCopy();
  const [title, setTitle] = useState(() => (draft.extracted?.title ?? draft.extracted?.issuer ?? "").slice(0, 140));
  const [date, setDate] = useState(() => validDate(draft.extracted?.due_date ?? "") ? draft.extracted!.due_date : "");
  const [repeat, setRepeat] = useState<Repeat>("none");
  const [leadDays, setLeadDays] = useState(1);
  const [editing, setEditing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { setDraft({}); }, [setDraft]);
  const items = [...data.reminders].sort((a, b) => Number(a.completed) - Number(b.completed) || a.date.localeCompare(b.date));

  function reset() {
    setTitle(""); setDate(""); setRepeat("none"); setLeadDays(1); setEditing(null);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!title.trim() || !validDate(date) || !Number.isInteger(leadDays) || leadDays < 0 || leadDays > 365) {
      setError("Enter a name, valid date and reminder interval.");
      return;
    }
    setError(""); setBusy(true);
    const previous = items.find((item) => item.id === editing);
    const ok = await save("reminders", {
      id: editing ?? crypto.randomUUID(), title: title.trim(), date, repeat, leadDays,
      anchor: previous?.date === date ? previous.anchor : Number(date.slice(-2)), completed: previous?.completed ?? false,
      notifyAt: deliveryDate(date, leadDays),
    });
    setBusy(false);
    if (ok) { reset(); void addActivity({ tool: "reminders" }); }
    else setError("The reminder could not be saved.");
  }

  async function complete(item: Reminder) {
    const date = item.completed ? null : nextOccurrence(item.date, item.repeat, item.anchor);
    const next = date ? { ...item, date, notifyAt: deliveryDate(date, item.leadDays) } : { ...item, completed: !item.completed };
    if (!await save("reminders", next)) setError("The reminder could not be updated.");
  }

  function edit(item: Reminder) {
    setEditing(item.id); setTitle(item.title); setDate(item.date); setRepeat(item.repeat); setLeadDays(item.leadDays);
    document.getElementById("reminder-name")?.focus();
  }

  return <div className="tool-columns">
    <div className="form-stack">
      <ToolPanel id="add-reminder">
        <div className="inline-heading"><h2>{editing ? "Edit reminder" : t.addReminder}</h2><Link href="/tools/reminders/scan" className="text-link"><ScanLine size={16} /> Find a deadline</Link></div>
        <form className="form-stack panel-form" onSubmit={submit}>
          <label className="field"><span>Reminder name</span><input id="reminder-name" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Vehicle inspection" required maxLength={140} /></label>
          <div className="form-grid">
            <label className="field"><span>Due date</span><input type="date" value={date} onChange={(event) => setDate(event.target.value)} required /></label>
            <label className="field"><span>Repeat</span><select value={repeat} onChange={(event) => setRepeat(event.target.value as Repeat)}>
              <option value="none">Does not repeat</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option><option value="yearly">Yearly</option>
            </select></label>
          </div>
          <label className="field"><span>Notify this many days before</span><input type="number" min={0} max={365} step={1} value={leadDays} onChange={(event) => setLeadDays(Number(event.target.value))} /></label>
          {error && <p role="alert" className="notice notice-error">{error}</p>}
          <div className="button-row"><button className="button button-primary" disabled={busy || loading}>{editing ? <Check size={16} /> : <Plus size={16} />} {editing ? "Save changes" : t.addReminder}</button>
            {editing && <button type="button" onClick={reset} className="button button-muted">Cancel</button>}
          </div>
        </form>
      </ToolPanel>
      <ToolPanel>
        <h2>Your reminders</h2>
        {items.length ? <ul className="record-list">{items.map((item) => {
          const days = daysBetween(localDate(), item.date);
          const formatted = new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(`${item.date}T12:00:00`));
          return <li key={item.id} className={item.completed ? "record-completed" : ""}>
            <span className="panel-icon color-pink"><CalendarDays size={16} /></span>
            <div className="record-content"><strong>{item.title}</strong><small>{formatted}{item.repeat !== "none" ? ` · ${item.repeat}` : ""}{!item.completed && days !== null && days < 0 ? " · Overdue" : ""}</small></div>
            <button type="button" className="icon-button" aria-label={item.completed ? `Reopen ${item.title}` : `Complete ${item.title}`} onClick={() => void complete(item)}>{item.completed ? <Clock3 size={17} /> : <Check size={17} />}</button>
            <button type="button" className="icon-button" aria-label={`Edit ${item.title}`} onClick={() => edit(item)}><Pencil size={16} /></button>
            <button type="button" className="icon-button" aria-label={`Delete ${item.title}`} onClick={() => void remove("reminders", item.id)}><Trash2 size={16} /></button>
          </li>;
        })}</ul> : <p className="empty-text">No reminders yet. Add a bill, renewal, or another date above.</p>}
      </ToolPanel>
    </div>
    <Calendar reminders={items} />
  </div>;
}
