"use client";

import Link from "next/link";
import { Download, Plus, ReceiptText, ScanLine, Trash2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { currencies, expenseCategories, type RecordFor } from "@/lib/workspace";
import { csvRow, downloadText } from "@/lib/download";
import { localDate, validDate } from "@/lib/domain";
import { ToolPanel } from "./tool-layout";
import { useCopy, useWorkspace } from "./workspace-provider";

type Expense = RecordFor<"expenses">;

export function Expenses() {
  const { data, save, remove, draft, setDraft, preferences, loading, addActivity } = useWorkspace();
  const { locale } = useCopy();
  const [title, setTitle] = useState(() => (draft.extracted?.merchant ?? "").slice(0, 140));
  const [amount, setAmount] = useState(() => draft.extracted?.amount ?? "");
  const [date, setDate] = useState(() => validDate(draft.extracted?.date ?? "") ? draft.extracted!.date : localDate());
  const [currency, setCurrency] = useState<Expense["currency"]>(() => currencies.find((item) => item === draft.extracted?.currency) ?? "EUR");
  const [category, setCategory] = useState<Expense["category"]>(() => expenseCategories.find((item) => item.toLowerCase() === draft.extracted?.category?.toLowerCase()) ?? "Other");
  const [month, setMonth] = useState(() => localDate().slice(0, 7));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { setDraft({}); }, [setDraft]);
  const visible = data.expenses.filter((item) => item.date.startsWith(month)).sort((a, b) => b.date.localeCompare(a.date));
  const totals = new Map<Expense["currency"], number>();
  for (const item of visible) totals.set(item.currency, (totals.get(item.currency) ?? 0) + item.amount);
  const budgetCurrency = data.prefs.budgetCurrency;
  const budgetTotal = totals.get(budgetCurrency) ?? 0;
  const budget = data.prefs.budget;
  const categoryTotals = expenseCategories.map((key) => ({
    key, amount: visible.filter((item) => item.category === key && item.currency === budgetCurrency).reduce((sum, item) => sum + item.amount, 0),
  })).filter((item) => item.amount > 0);

  const money = (value: number, currency: string) => new Intl.NumberFormat(locale, { style: "currency", currency }).format(value);
  async function submit(event: FormEvent) {
    event.preventDefault();
    const value = Number(amount);
    if (!title.trim() || !Number.isFinite(value) || value <= 0 || value > 100_000_000 || !validDate(date)) {
      setError("Enter a name, positive amount, and valid date.");
      return;
    }
    setBusy(true); setError("");
    const ok = await save("expenses", { id: crypto.randomUUID(), title: title.trim(), amount: value, date, currency, category });
    setBusy(false);
    if (ok) { setTitle(""); setAmount(""); setMonth(date.slice(0, 7)); void addActivity({ tool: "expenses" }); }
    else setError("The expense could not be saved.");
  }

  return <div className="tool-columns">
    <div className="form-stack">
      <ToolPanel>
        <div className="inline-heading"><h2>Add expense</h2><Link href="/tools/expenses/scan" className="text-link"><ScanLine size={16} /> Scan receipt</Link></div>
        <form className="form-stack panel-form" onSubmit={submit}>
          <label className="field"><span>Merchant or expense</span><input required maxLength={140} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Weekly groceries" /></label>
          <div className="form-grid">
            <label className="field"><span>Amount</span><input type="number" required min={.01} max={100_000_000} step=".01" value={amount} onChange={(event) => setAmount(event.target.value)} /></label>
            <label className="field"><span>Currency</span><select value={currency} onChange={(event) => setCurrency(event.target.value as Expense["currency"])}>{currencies.map((item) => <option key={item}>{item}</option>)}</select></label>
            <label className="field"><span>Category</span><select value={category} onChange={(event) => setCategory(event.target.value as Expense["category"])}>{expenseCategories.map((item) => <option key={item}>{item}</option>)}</select></label>
            <label className="field"><span>Date</span><input type="date" required value={date} onChange={(event) => setDate(event.target.value)} /></label>
          </div>
          {error && <p role="alert" className="notice notice-error">{error}</p>}
          <button className="button button-primary form-button" disabled={busy || loading}><Plus size={17} /> Add expense</button>
        </form>
      </ToolPanel>
      <ToolPanel>
        <div className="inline-heading"><h2>Transactions</h2><button type="button" className="button button-muted" disabled={!visible.length} onClick={() => {
          const rows = [["Date", "Merchant", "Category", "Amount", "Currency"], ...visible.map((item) => [item.date, item.title, item.category, item.amount, item.currency])];
          downloadText(`lifefix-expenses-${month}.csv`, rows.map(csvRow).join("\r\n"), "text/csv;charset=utf-8");
        }}><Download size={16} /> CSV</button></div>
        {visible.length ? <ul className="record-list">{visible.map((item) => <li key={item.id}>
          <span className="panel-icon color-yellow"><ReceiptText size={16} /></span>
          <div className="record-content"><strong>{item.title}</strong><small>{item.date} · {item.category}</small></div>
          <strong>{money(item.amount, item.currency)}</strong>
          <button className="icon-button" type="button" aria-label={`Delete ${item.title}`} onClick={() => void remove("expenses", item.id)}><Trash2 size={16} /></button>
        </li>)}</ul> : <p className="empty-text">No expenses for this month.</p>}
      </ToolPanel>
    </div>
    <ToolPanel>
      <h2>Monthly spending</h2>
      <label className="field spaced-field"><span>Month</span><input type="month" value={month} onChange={(event) => { if (event.target.value) setMonth(event.target.value); }} /></label>
      <div className="metric-grid">{totals.size ? [...totals].map(([code, total]) => <div key={code}><small>{code}</small><strong>{money(total, code)}</strong></div>) : <div><small>{budgetCurrency}</small><strong>{money(0, budgetCurrency)}</strong></div>}</div>
      <h3 className="minor-heading">Monthly budget</h3>
      <form className="form-stack panel-form" onSubmit={async (event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        await preferences({ budget: Number(form.get("budget")), budgetCurrency: form.get("budgetCurrency") as Expense["currency"] });
      }}>
        <div className="form-grid">
          <label className="field"><span>Budget</span><input name="budget" type="number" min={0} step=".01" max={100_000_000} defaultValue={budget} key={budget} /></label>
          <label className="field"><span>Budget currency</span><select name="budgetCurrency" defaultValue={budgetCurrency} key={budgetCurrency}>{currencies.map((item) => <option key={item}>{item}</option>)}</select></label>
        </div>
        <button className="button button-muted form-button">Save budget</button>
      </form>
      {budget > 0 && <div className="budget-summary"><progress max={budget} value={Math.min(budget, budgetTotal)} aria-label="Monthly budget used" /><p>{money(budgetTotal, budgetCurrency)} of {money(budget, budgetCurrency)}</p></div>}
      {categoryTotals.length > 0 && <ul className="expense-chart">{categoryTotals.map((item) => <li key={item.key}><div><span>{item.key}</span><strong>{money(item.amount, budgetCurrency)}</strong></div><progress max={budgetTotal} value={item.amount} aria-label={item.key} /></li>)}</ul>}
    </ToolPanel>
  </div>;
}
