"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowRight, Barcode, Camera, Check, Copy, FileText, LoaderCircle, Paperclip, Save, ScanLine, Sparkles, X,
} from "lucide-react";
import { CameraView } from "./camera-view";
import { CookingContent, cookingClipboardText } from "./cooking-result";
import { ToolPanel } from "./tool-layout";
import { useCopy, useWorkspace } from "./workspace-provider";
import { validBarcode } from "@/lib/domain";
import { languages, toolTitle, type Locale } from "@/lib/i18n";
import { catalog, findTool, isAiTool, type ToolId } from "@/lib/tools";
import { allowedFileTypes, maxFileBytes, maxQueryLength } from "@/lib/validation";
import { aiResultSchema, type AiResult, type RecordFor } from "@/lib/workspace";

export function ResultContent({ result }: { result: AiResult }) {
  const { locale } = useCopy();
  return <div className="result-content">
    <h2>{result.title}</h2>
    {!result.cooking?.recipes.length && <p>{result.summary}</p>}
    {result.cooking && <CookingContent cooking={result.cooking} locale={locale} />}
    {result.category !== "cooking" && result.data.length > 0 && <dl className="result-data">{result.data.map(({ label, value }, index) => <div key={`${label}-${index}`}><dt>{label.replaceAll("_", " ")}</dt><dd>{value}</dd></div>)}</dl>}
    {result.steps.length > 0 && <><h3>Next steps</h3><ol>{result.steps.map((step, index) => <li key={index}>{step}</li>)}</ol></>}
    {result.notes.length > 0 && <><h3>Notes</h3><ul>{result.notes.map((note, index) => <li key={index}>{note}</li>)}</ul></>}
  </div>;
}

export function Scanner({ initialTool = "auto", embedded = false }: {
  initialTool?: ToolId | "auto"; embedded?: boolean;
}) {
  const { draft, setDraft, save } = useWorkspace();
  const { locale } = useCopy();
  const router = useRouter();
  const [tool, setTool] = useState<ToolId | "auto">(initialTool);
  const [text, setText] = useState(embedded ? "" : draft.text ?? "");
  const [file, setFile] = useState<File | null>(embedded ? null : draft.file ?? null);
  const [mode, setMode] = useState<"camera" | "barcode" | null>(!embedded && (draft.mode === "camera" || draft.mode === "barcode") ? draft.mode : null);
  const [barcodeOpen, setBarcodeOpen] = useState(!embedded && draft.mode === "barcode");
  const [barcode, setBarcode] = useState("");
  const [tone, setTone] = useState("friendly");
  const [selectedTarget, setTarget] = useState<Locale | null>(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [stored, setStored] = useState(false);
  const [entry, setEntry] = useState<RecordFor<"activity"> | null>(null);
  const upload = useRef<HTMLInputElement>(null);
  const request = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!embedded) setDraft({});
    return () => request.current?.abort();
  }, [embedded, setDraft]);

  const result = entry?.result;
  const target = selectedTarget ?? locale;
  const definition = tool === "auto" ? undefined : findTool(tool);
  const showTool = initialTool === "auto";

  function selectFile(next: File | null) {
    setError("");
    if (!next) return;
    if (!allowedFileTypes.some((type) => type === next.type) || next.size > maxFileBytes || next.size === 0) {
      setError("Choose a JPG, PNG, WebP or PDF file up to 4 MB.");
      return;
    }
    setFile(next);
    setMode(null);
  }

  function openShopping(code: string) {
    if (!validBarcode(code.trim())) {
      setError("Enter a valid 8, 12, 13 or 14-digit product barcode.");
      return;
    }
    router.push(`/tools/shopping?barcode=${code.trim()}`);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setStatus("");
    setError("");
    if (!text.trim() && !file) {
      setError("Add text or a file to analyze.");
      return;
    }
    setBusy(true);
    setStored(false);
    setEntry(null);
    const controller = new AbortController();
    request.current = controller;
    const form = new FormData();
    for (const [key, value] of Object.entries({ tool, text, locale, tone, target })) form.set(key, value);
    if (file) form.set("file", file);
    try {
      const response = await fetch("/api/analyze", { method: "POST", body: form, signal: controller.signal });
      const value = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(value.error || "Analysis unavailable. Try again.");
      const parsed = aiResultSchema.parse(value.result);
      const activity = { id: crypto.randomUUID(), tool: parsed.category, created: new Date().toISOString() };
      await save("activity", activity);
      setEntry({ ...activity, result: parsed });
    } catch (failure) {
      if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : "Analysis unavailable. Try again.");
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  const extracted = Object.fromEntries(result?.data.map(({ label, value }) => [label.toLowerCase(), value]) ?? []);
  const action = result && (["bills", "documents", "reminders"].includes(result.category) ? "reminders" :
    result.category === "expenses" ? "expenses" : result.category === "shopping" ? "shopping" : null);
  const badFile = file && (!allowedFileTypes.some((type) => type === file.type) || file.size > maxFileBytes || file.size === 0);

  return <div className="scanner-layout">
    <ToolPanel className="scanner-panel">
      <form className="form-stack" onSubmit={submit}>
        {showTool && <label className="field"><span>Choose a tool</span><select value={tool} onChange={(event) => setTool(event.target.value as ToolId | "auto")}>
          <option value="auto">Detect automatically</option>
          {catalog.filter((item) => isAiTool(item.id)).map((item) => <option key={item.id} value={item.id}>{toolTitle(item.id, locale)}</option>)}
        </select></label>}
        <label className="field"><span>{embedded ? "Text or details" : "What would you like to analyze?"}</span>
          <textarea rows={5} value={text} onChange={(event) => setText(event.target.value)} maxLength={maxQueryLength} placeholder={definition?.placeholder ?? "Describe the issue or add a file below…"} />
        </label>
        {tool === "translate" && <label className="field"><span>Translate to</span><select value={target} onChange={(event) => setTarget(event.target.value as Locale)}>
          {Object.entries(languages).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select></label>}
        {tool === "communication" && <label className="field"><span>Tone</span><select value={tone} onChange={(event) => setTone(event.target.value)}>
          <option value="friendly">Friendly</option><option value="professional">Professional</option><option value="formal">Formal</option><option value="casual">Casual</option>
        </select></label>}
        <div className="button-row">
          <button type="button" className="button button-muted" onClick={() => upload.current?.click()}><Paperclip size={16} /> Upload file</button>
          <button type="button" className="button button-muted" onClick={() => setMode("camera")}><Camera size={16} /> Camera</button>
          {!embedded && <button type="button" className="button button-muted" onClick={() => { setBarcodeOpen(true); setMode("barcode"); }}><Barcode size={17} /> Barcode</button>}
          <input type="file" hidden ref={upload} accept={allowedFileTypes.join(",")} onChange={(event) => { selectFile(event.target.files?.[0] ?? null); event.target.value = ""; }} />
        </div>
        {file && <div className="attachment"><FileText size={17} /><span>{file.name}</span><button type="button" className="icon-button" aria-label="Remove attachment" onClick={() => setFile(null)}><X size={16} /></button></div>}
        {mode && <CameraView key={mode} mode={mode} close={() => setMode(null)} onPhoto={selectFile} onCode={(code) => { setMode(null); setBarcode(code); openShopping(code); }} />}
        {badFile && <p role="alert" className="notice notice-error">Choose a JPG, PNG, WebP or PDF file up to 4 MB.</p>}
        {error && <p role="alert" className="notice notice-error">{error}</p>}
        <div className="form-actions">
          <button className="button button-primary" disabled={busy || Boolean(badFile)}>{busy ? <LoaderCircle size={18} className="spin" /> : <Sparkles size={18} />} {tool === "translate" ? (busy ? "Translating…" : "Translate") : (busy ? "Analyzing…" : "Analyze")}</button>
          <span className="field-hint">JPG, PNG, WebP or PDF · Up to 4 MB</span>
        </div>
      </form>
      {barcodeOpen && <form className="barcode-form" onSubmit={(event) => { event.preventDefault(); openShopping(barcode); }}>
        <label className="field"><span>Product barcode</span><input inputMode="numeric" value={barcode} onChange={(event) => setBarcode(event.target.value)} placeholder="Enter the digits under the barcode" maxLength={14} /></label>
        <button className="button button-muted">Look up <ArrowRight size={17} /></button>
      </form>}
      <p className="scanner-privacy"><Link href="/privacy">How LifeFix handles uploads</Link></p>
    </ToolPanel>
    {result && <ToolPanel className="result-panel">
      <div className="result-category"><ScanLine size={16} /> {toolTitle(result.category, locale)}</div>
      <ResultContent result={result} />
      <div className="button-row result-actions">
        {action && <button type="button" className="button button-primary" onClick={() => { setDraft({ extracted }); router.push(`/tools/${action}`); }}>
          {action === "reminders" ? "Create reminder" : action === "expenses" ? "Use for expense" : "Find product"} <ArrowRight size={16} />
        </button>}
        <button type="button" className="button button-muted" disabled={stored} onClick={async () => {
          const ok = entry && await save("activity", entry);
          setStored(Boolean(ok));
          setStatus(ok ? "Result saved to history." : "The result could not be saved.");
        }}>{stored ? <Check size={16} /> : <Save size={16} />} {stored ? "Saved" : "Save result"}</button>
        <button type="button" className="button button-muted" onClick={async () => {
          try { await navigator.clipboard.writeText(result.category === "translate" ? result.summary : cookingClipboardText(result, locale)); setStatus("Copied."); }
          catch { setStatus("Clipboard unavailable."); }
        }}><Copy size={16} /> Copy</button>
      </div>
      {status && <p role="status" className="field-hint">{status}</p>}
    </ToolPanel>}
  </div>;
}
