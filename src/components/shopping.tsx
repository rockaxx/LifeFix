"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowUpRight, Barcode, Check, LoaderCircle, Plus, Search, ShoppingCart, Trash2 } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { markets, pricingSchema, type Market, type Offer, type Pricing } from "@/lib/pricing";
import { validBarcode } from "@/lib/domain";
import { CameraView } from "./camera-view";
import { ToolPanel } from "./tool-layout";
import { useCopy, useWorkspace } from "./workspace-provider";

async function searchOffers(query: string, market: Market, location: string, signal: AbortSignal) {
  const params = new URLSearchParams({ q: query, market, location });
  const response = await fetch(`/api/prices?${params}`, { signal });
  const value = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(value.error ?? "Prices could not be loaded.");
  return pricingSchema.parse(value);
}

export function Shopping() {
  const { draft, setDraft, data, save, remove, loading, addActivity } = useWorkspace();
  const { locale } = useCopy();
  const params = useSearchParams();
  const fromUrl = params.get("barcode") ?? "";
  const defaultMarket: Market = ({ en: "sk", sk: "sk", cs: "cz", de: "de", es: "es", fr: "fr" } as const)[locale];
  const [query, setQuery] = useState(() => fromUrl || (draft.extracted?.barcode && validBarcode(draft.extracted.barcode) ? draft.extracted.barcode : draft.extracted?.product ?? ""));
  const [market, setMarket] = useState<Market>(defaultMarket);
  const [location, setLocation] = useState("");
  const [result, setResult] = useState<Pricing | null>(null);
  const [searched, setSearched] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [camera, setCamera] = useState(false);
  const [newItem, setNewItem] = useState("");
  const [quantity, setQuantity] = useState("1");
  const request = useRef<AbortController | null>(null);
  const items = data.shopping;

  useEffect(() => { setDraft({}); }, [setDraft]);
  useEffect(() => {
    if (!validBarcode(fromUrl)) return;
    const controller = new AbortController();
    request.current = controller;
    searchOffers(fromUrl, defaultMarket, "", controller.signal)
      .then((value) => { setResult(value); setSearched(fromUrl); })
      .catch((failure: Error) => { if (!controller.signal.aborted) setError(failure.message); });
    return () => controller.abort();
  }, [fromUrl, defaultMarket]);
  useEffect(() => () => request.current?.abort(), []);

  async function run(value: string) {
    const term = value.trim();
    if (term.length < 2) { setError("Enter a product name or barcode."); return; }
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setStatus(""); setError(""); setBusy(true); setResult(null);
    try {
      setResult(await searchOffers(term, market, location, controller.signal));
      setSearched(term);
    } catch (failure) {
      if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : "Prices could not be loaded.");
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  const money = (amount: number, currency: string) => new Intl.NumberFormat(locale, { style: "currency", currency }).format(amount);
  async function addItem(title: string, count = 1, offer?: Offer, barcode?: string) {
    const name = title.trim().slice(0, 180);
    if (!name || !Number.isInteger(count) || count < 1 || count > 999) {
      setStatus("Enter an item name and a whole quantity from 1 to 999.");
      return false;
    }
    const previous = items.find((item) => item.title.toLowerCase() === name.toLowerCase() && item.barcode === barcode);
    const history = previous?.offers ?? [];
    const offers = offer ? [offer, ...history.filter((item) => item.url !== offer.url || item.fetchedAt !== offer.fetchedAt)].slice(0, 16) : history;
    const saved = await save("shopping", {
      id: previous?.id ?? crypto.randomUUID(), title: name, quantity: previous && offer ? previous.quantity : count,
      checked: previous?.checked ?? false, barcode, offers, target: previous?.target,
    });
    setStatus(saved ? `${name} saved.` : "The item could not be saved.");
    if (saved) void addActivity({ tool: "shopping" });
    return saved;
  }

  async function addManual(event: FormEvent) {
    event.preventDefault();
    if (await addItem(newItem, Number(quantity))) { setNewItem(""); setQuantity("1"); }
  }

  const totals = new Map<string, { total: number; count: number }>();
  const openItems = items.filter((item) => !item.checked);
  for (const item of openItems) {
    const latestByStore = new Map<string, Offer>();
    for (const offer of item.offers ?? []) {
      const key = `${offer.currency}:${offer.store}`;
      const existing = latestByStore.get(key);
      if (!existing || offer.fetchedAt > existing.fetchedAt) latestByStore.set(key, offer);
    }
    const cheapest = new Map<string, number>();
    for (const offer of latestByStore.values()) cheapest.set(offer.currency, Math.min(cheapest.get(offer.currency) ?? Infinity, offer.price));
    for (const [currency, price] of cheapest) {
      const current = totals.get(currency) ?? { total: 0, count: 0 };
      totals.set(currency, { total: current.total + price * item.quantity, count: current.count + 1 });
    }
  }

  return <div className="tool-columns">
    <div className="form-stack">
      <ToolPanel>
        <div className="inline-heading"><h2>Find a product</h2><Link href="/tools/shopping/scan" className="text-link">Identify from a photo <ArrowUpRight size={15} /></Link></div>
        <form className="form-stack panel-form" onSubmit={(event) => { event.preventDefault(); void run(query); }}>
          <label className="field"><span>Product name or barcode</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="e.g. ground coffee or 3017620422003" maxLength={180} required /></label>
          <div className="form-grid">
            <label className="field"><span>Market</span><select value={market} onChange={(event) => setMarket(event.target.value as Market)}>{Object.entries(markets).map(([key, info]) => <option key={key} value={key}>{info.label}</option>)}</select></label>
            <label className="field"><span>City or region (optional)</span><input value={location} onChange={(event) => setLocation(event.target.value)} placeholder="e.g. Bratislava" maxLength={90} /></label>
          </div>
          {error && <p role="alert" className="notice notice-error">{error}</p>}
          <div className="button-row">
            <button className="button button-primary" disabled={busy}>{busy ? <LoaderCircle className="spin" size={17} /> : <Search size={17} />} {busy ? "Searching…" : "Search offers"}</button>
            <button type="button" className="button button-muted" onClick={() => setCamera(true)}><Barcode size={18} /> Scan barcode</button>
          </div>
        </form>
        {camera && <CameraView mode="barcode" close={() => setCamera(false)} onPhoto={() => undefined} onCode={(code) => {
          setCamera(false); setQuery(code); void run(code);
        }} />}
      </ToolPanel>
      <ToolPanel>
        <h2>Offers</h2>
        {!result ? <p className="empty-text">Search for a product to see current offers.</p> : <>
          {result.product && <div className="notice product-result"><div><strong>{result.product.title}</strong><small>{result.product.brand} · {result.product.barcode}</small></div>
            <a href={result.product.url} target="_blank" rel="noopener noreferrer" className="text-link">Open Food Facts <ArrowUpRight size={15} /></a></div>}
          {result.warnings.map((warning) => <p key={warning} className="notice notice-error">{warning}</p>)}
          {!result.configured ? <p className="empty-text">Live prices are unavailable on this deployment. Your shopping list and barcode lookup are available.</p> :
            !result.offers.length && !result.warnings.length ? <p className="empty-text">No offers found for this search and market.</p> : null}
          {validBarcode(searched) && !result.product && <p className="field-hint">No product details found in the food catalog for {searched}.</p>}
          {result.offers.length > 0 && <p className="empty-text">Check variants, stock, and shipping at the store before buying.</p>}
          <ul className="record-list offers-list">{result.offers.map((offer, index) => <li key={`${offer.url}-${index}`}>
            <div className="record-content"><a href={offer.url} target="_blank" rel="noopener noreferrer"><strong>{offer.title} <ArrowUpRight size={13} /></strong></a><small>{offer.store} · {offer.provider}</small><small>{new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(new Date(offer.fetchedAt))}{offer.discount ? ` · ${offer.discount}` : ""}</small></div>
            <strong>{offer.label || money(offer.price, offer.currency)}</strong>
            <button type="button" className="icon-button" aria-label={`Save price for ${offer.title}`} disabled={loading} onClick={() => void addItem(result.product?.title ?? offer.title, 1, offer, validBarcode(searched) ? searched : undefined)}><Plus size={18} /></button>
          </li>)}</ul>
        </>}
      </ToolPanel>
    </div>
    <ToolPanel>
      <h2>Shopping list</h2>
      <form className="form-stack panel-form" onSubmit={addManual}>
        <label className="field"><span>Shopping item</span><input required maxLength={180} value={newItem} onChange={(event) => setNewItem(event.target.value)} placeholder="e.g. Coffee" /></label>
        <div className="form-actions">
          <label className="field quantity-field"><span>Quantity</span><input required type="number" min={1} max={999} step={1} value={quantity} onChange={(event) => setQuantity(event.target.value)} /></label>
          <button className="button button-primary" disabled={loading}><Plus size={17} /> Add item</button>
        </div>
      </form>
      {status && <p role="status" className="field-hint status-text">{status}</p>}
      {items.length ? <ul className="record-list shopping-records">{items.map((item) => {
        const latest = item.offers?.[0];
        const target = item.target;
        const reached = Boolean(target && latest && latest.currency === target.currency && latest.price <= target.price);
        return <li key={item.id} className={item.checked ? "record-completed" : ""}>
          <button type="button" className="icon-button" aria-label={item.checked ? `Uncheck ${item.title}` : `Check ${item.title}`} aria-pressed={item.checked} onClick={() => void save("shopping", { ...item, checked: !item.checked })}>
            {item.checked ? <Check size={17} /> : <ShoppingCart size={17} />}
          </button>
          <div className="record-content"><strong>{item.title}</strong><small>Qty {item.quantity}{latest ? ` · ${money(latest.price, latest.currency)}` : ""}</small>
            {latest && <details className="record-details"><summary>Saved prices</summary>
              {item.offers?.map((offer, index) => <p key={index}>{money(offer.price, offer.currency)} · {offer.store} · {offer.fetchedAt.slice(0, 10)}</p>)}
              <form className="button-row" onSubmit={(event) => {
                event.preventDefault();
                const amount = Number(new FormData(event.currentTarget).get("target"));
                if (amount > 0) void save("shopping", { ...item, target: { price: amount, currency: latest.currency } });
              }}>
                <label className="field"><span>Target price ({latest.currency})</span><input name="target" type="number" step=".01" min=".01" max={100_000_000} defaultValue={target?.price} required /></label>
                <button className="button button-muted">Set</button>
              </form>
            </details>}
            {reached && <small className="positive-text">Saved price meets your target.</small>}
          </div>
          <button type="button" className="icon-button" aria-label={`Find offers for ${item.title}`} onClick={() => { const value = item.barcode ?? item.title; setQuery(value); void run(value); }}><Search size={16} /></button>
          <button type="button" className="icon-button" aria-label={`Delete ${item.title}`} onClick={() => void remove("shopping", item.id)}><Trash2 size={16} /></button>
        </li>;
      })}</ul> : <p className="empty-text">Add items manually or save an offer.</p>}
      {totals.size > 0 && <div className="basket-summary"><h3>Best saved prices</h3>{[...totals].map(([currency, value]) => <p key={currency}>{money(value.total, currency)} · {value.count} of {openItems.length} items</p>)}<small>Saved offers only. Shipping and stock may vary.</small></div>}
    </ToolPanel>
  </div>;
}
