"use client";

import { ArrowRight, Calculator, LoaderCircle } from "lucide-react";
import { useState, type FormEvent } from "react";
import { compute, daysBetween, type Calculation } from "@/lib/domain";
import { currencies } from "@/lib/workspace";
import { ToolPanel } from "./tool-layout";
import { useCopy } from "./workspace-provider";

const calculators: Record<Calculation, { name: string; fields: string[]; result: string; note?: string }> = {
  percentage: { name: "Percentage", fields: ["Amount", "Percentage (%)"], result: "Percentage amount" },
  discount: { name: "Discount", fields: ["Original price", "Discount (%)"], result: "Discounted price" },
  vat: { name: "VAT", fields: ["Net price", "VAT rate (%)"], result: "Price including VAT" },
  fuel: { name: "Fuel cost", fields: ["Distance (km)", "Fuel use (L/100 km)", "Price per liter"], result: "Estimated fuel cost" },
  loan: { name: "Loan payment", fields: ["Principal", "Annual interest (%)", "Term (months)"], result: "Estimated monthly payment", note: "Fixed-rate amortization. Excludes fees, insurance and variable rates." },
  split: { name: "Split a bill", fields: ["Bill total", "Number of people"], result: "Amount per person" },
  salary: { name: "Salary estimate", fields: ["Gross salary", "Combined deductions (%)"], result: "Estimated net salary", note: "Enter the deductions that apply to you. This estimate uses the supplied rate." },
  tax: { name: "Tax amount", fields: ["Taxable amount", "Tax rate (%)"], result: "Estimated tax", note: "Single-rate calculation. Enter your applicable rate." },
  unit: { name: "Unit conversion", fields: ["Value", "Conversion factor"], result: "Converted value", note: "Multiply by the conversion factor. Example: 1 kilometer = 0.621371 miles." },
  total: { name: "Shopping total", fields: ["Unit price", "Quantity"], result: "Total cost" },
};

function Exchange() {
  const [amount, setAmount] = useState("");
  const [base, setBase] = useState("EUR");
  const [quote, setQuote] = useState("USD");
  const [result, setResult] = useState<{ value: number; date: string | null; quote: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { locale } = useCopy();

  async function convert(event: FormEvent) {
    event.preventDefault();
    setError(""); setBusy(true); setResult(null);
    try {
      const response = await fetch(`/api/exchange?base=${base}&quote=${quote}`);
      const value = await response.json();
      if (!response.ok) throw new Error(value.error);
      const converted = value.rate * Number(amount);
      if (!Number.isFinite(converted)) throw new Error("Enter a valid amount.");
      setResult({ value: converted, date: value.date, quote });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Exchange rates are unavailable.");
    } finally {
      setBusy(false);
    }
  }

  return <form className="form-stack panel-form" onSubmit={convert}>
    <label className="field"><span>Amount to convert</span><input type="number" required min={0} step="any" value={amount} onChange={(event) => setAmount(event.target.value)} /></label>
    <div className="form-grid">
      <label className="field"><span>From currency</span><select value={base} onChange={(event) => setBase(event.target.value)}>{currencies.map((item) => <option key={item}>{item}</option>)}</select></label>
      <label className="field"><span>To currency</span><select value={quote} onChange={(event) => setQuote(event.target.value)}>{currencies.map((item) => <option key={item}>{item}</option>)}</select></label>
    </div>
    <button className="button button-primary form-button" disabled={busy}>{busy ? <LoaderCircle size={16} className="spin" /> : <ArrowRight size={16} />} Convert</button>
    {error && <p className="notice notice-error" role="alert">{error}</p>}
    {result && <div className="calc-output" role="status">
      <small>{result.date ? `Reference rate · ${result.date} · Frankfurter` : "Same currency"}</small>
      <strong>{new Intl.NumberFormat(locale, { style: "currency", currency: result.quote }).format(result.value)}</strong>
    </div>}
  </form>;
}

function DateDiff() {
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const result = daysBetween(start, end);
  return <div className="form-stack panel-form">
    <div className="form-grid">
      <label className="field"><span>Start date</span><input type="date" value={start} onChange={(event) => setStart(event.target.value)} /></label>
      <label className="field"><span>End date</span><input type="date" value={end} onChange={(event) => setEnd(event.target.value)} /></label>
    </div>
    <div className="calc-output" role="status"><small>Elapsed days</small><strong>{result === null ? "—" : result}</strong></div>
  </div>;
}

export function Calculators() {
  const { locale } = useCopy();
  const [kind, setKind] = useState<Calculation | "currency" | "dates">("percentage");
  const [values, setValues] = useState<string[]>([]);
  const current = kind === "currency" || kind === "dates" ? null : calculators[kind];
  const numbers = current?.fields.map((_, index) => values[index]?.trim() ? Number(values[index]) : NaN) ?? [];
  const result = current ? compute(kind as Calculation, numbers) : null;

  return <ToolPanel className="calculator-panel">
    <label className="field"><span>Calculator</span><select value={kind} onChange={(event) => { setKind(event.target.value as typeof kind); setValues([]); }}>
      {Object.entries(calculators).map(([id, item]) => <option value={id} key={id}>{item.name}</option>)}
      <option value="currency">Currency conversion</option><option value="dates">Days between dates</option>
    </select></label>
    {current && <div className="form-stack panel-form">
      <div className="form-grid">{current.fields.map((title, index) => <label key={title} className="field"><span>{title}</span><input type="number" min={0} step="any" value={values[index] ?? ""} onChange={(event) => {
        const next = [...values]; next[index] = event.target.value; setValues(next);
      }} /></label>)}</div>
      <div className="calc-output" role="status"><small><Calculator size={15} /> {current.result}</small>
        <strong>{result === null ? "—" : new Intl.NumberFormat(locale, { maximumFractionDigits: 4 }).format(result)}</strong>
      </div>
      {current.note && <p className="field-hint">{current.note}</p>}
    </div>}
    {kind === "currency" && <Exchange />}
    {kind === "dates" && <DateDiff />}
  </ToolPanel>;
}
