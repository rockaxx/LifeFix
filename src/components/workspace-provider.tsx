"use client";

import { createContext, Fragment, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { copy } from "@/lib/i18n";
import { supabaseBrowser } from "@/lib/supabase-browser";
import {
  emptyWorkspace, updateCollection, workspaceSchema, type Collection, type Preferences, type RecordFor, type Workspace,
} from "@/lib/workspace";

const storageKey = "lifefix:guest:v1";
let lastRead: string | null | undefined;
let guest = emptyWorkspace;
const listeners = new Set<() => void>();

function readGuest() {
  try {
    const value = localStorage.getItem(storageKey);
    if (value !== lastRead) {
      const parsed = workspaceSchema.safeParse(value ? JSON.parse(value) : null);
      guest = parsed.success ? parsed.data : emptyWorkspace;
      lastRead = value;
    }
  } catch {
    // Browser storage may be unavailable or contain older, malformed values.
  }
  return guest;
}

function writeGuest(value: Workspace) {
  const serialized = JSON.stringify(value);
  try { localStorage.setItem(storageKey, serialized); } catch { return false; }
  guest = value; lastRead = serialized;
  listeners.forEach((listener) => listener());
  return true;
}

function subscribeGuest(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

type Draft = { text?: string; file?: File; mode?: "camera" | "upload" | "barcode"; extracted?: Record<string, string> };

type WorkspaceContext = {
  data: Workspace;
  email: string | null;
  subject: string | null;
  configured: boolean;
  pushKey: string;
  loading: boolean;
  syncError: string;
  draft: Draft;
  setDraft: (draft: Draft) => void;
  save: <C extends Collection>(collection: C, item: RecordFor<C>) => Promise<boolean>;
  remove: (collection: Collection, id: string) => Promise<boolean>;
  preferences: (patch: Partial<Preferences>) => Promise<boolean>;
  addActivity: (activity: Omit<RecordFor<"activity">, "id" | "created">) => Promise<boolean>;
  clearGuest: () => boolean;
};

const Context = createContext<WorkspaceContext | null>(null);

type Account = { subject: string; email: string; data: Workspace };

export function WorkspaceProvider({ children, configured, pushKey }: { children: ReactNode; configured: boolean; pushKey: string }) {
  const local = useSyncExternalStore(subscribeGuest, readGuest, () => emptyWorkspace);
  const [account, setAccount] = useState<Account | null>(null);
  const [draft, setDraft] = useState<Draft>({});
  const [loading, setLoading] = useState(configured);
  const [loadFailed, setLoadFailed] = useState(false);
  const [syncError, setSyncError] = useState("");
  const identity = useRef<string | null>(null);
  const mutationVersion = useRef(0);
  const data = account?.data ?? (loading || loadFailed ? emptyWorkspace : local);

  useEffect(() => {
    if (!configured) return;
    let pending: AbortController | undefined;
    const applyAccount = (next: Account | null) => {
      const nextId = next?.subject ?? null;
      if (identity.current !== nextId) setDraft({});
      identity.current = nextId;
      setAccount(next);
      setLoadFailed(false);
      setSyncError("");
    };
    const refresh = () => {
      pending?.abort();
      const controller = new AbortController();
      const revision = mutationVersion.current;
      pending = controller;
      fetch("/api/workspace", { cache: "no-store", signal: controller.signal })
        .then(async (response) => {
          if (controller.signal.aborted) return;
          if (response.status === 401) { applyAccount(null); return; }
          if (!response.ok) throw new Error("Workspace could not sync.");
          const value = await response.json();
          if (controller.signal.aborted) return;
          if (typeof value.subject !== "string" || typeof value.email !== "string") throw new Error("Invalid account.");
          if (identity.current !== value.subject || revision === mutationVersion.current) {
            applyAccount({ subject: value.subject, email: value.email, data: workspaceSchema.parse(value.data) });
          }
        })
        .catch(() => {
          if (!controller.signal.aborted) {
            setLoadFailed(true);
            setSyncError("Workspace could not sync. Reload to try again.");
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    };
    refresh();
    let unsubscribe: (() => void) | undefined;
    try {
      const { data: { subscription } } = supabaseBrowser().auth.onAuthStateChange((event, session) => {
        if (event === "INITIAL_SESSION" || event === "TOKEN_REFRESHED") return;
        const subject = session?.user.id ?? null;
        if (subject === identity.current && event !== "SIGNED_OUT") return;
        applyAccount(null);
        if (subject) { setLoading(true); refresh(); }
        else { pending?.abort(); setLoading(false); }
      });
      unsubscribe = () => subscription.unsubscribe();
    } catch { /* The server response provides the configuration status. */ }
    window.addEventListener("focus", refresh);
    return () => {
      pending?.abort();
      unsubscribe?.();
      window.removeEventListener("focus", refresh);
    };
  }, [configured]);

  useEffect(() => {
    document.documentElement.dataset.theme = data.prefs.theme;
    document.documentElement.lang = data.prefs.locale;
  }, [data.prefs.theme, data.prefs.locale]);

  const commit = useCallback(async (request: object, apply: (state: Workspace) => Workspace) => {
    if (!account) {
      if (loading || loadFailed) return false;
      const saved = writeGuest(apply(readGuest()));
      setSyncError(saved ? "" : "This browser could not save your change. Check available storage and try again.");
      return saved;
    }
    try {
      const response = await fetch("/api/workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...request, subject: account.subject }),
      });
      if (!response.ok) throw new Error("Could not save");
      mutationVersion.current++;
      setAccount((previous) => previous?.subject === account.subject ? { ...previous, data: apply(previous.data) } : previous);
      if (identity.current === account.subject) setSyncError("");
      return true;
    } catch {
      if (identity.current === account.subject) setSyncError("Your change could not sync. Try again.");
      return false;
    }
  }, [account, loading, loadFailed]);

  const save = <C extends Collection>(collection: C, item: RecordFor<C>) =>
    commit({ action: "save", collection, item }, (state) => updateCollection(state, collection, item.id, item));

  const remove = (collection: Collection, id: string) =>
    commit({ action: "remove", collection, id }, (state) => updateCollection(state, collection, id, null));

  const preferences = (patch: Partial<Preferences>) =>
    commit({ action: "prefs", prefs: patch }, (state) => ({ ...state, prefs: { ...state.prefs, ...patch } }));

  const addActivity: WorkspaceContext["addActivity"] = (activity) =>
    save("activity", { ...activity, id: crypto.randomUUID(), created: new Date().toISOString() });

  return (
    <Context.Provider value={{
      data, email: account?.email ?? null, subject: account?.subject ?? null, configured, pushKey, loading, syncError,
      draft, setDraft, save, remove, preferences, addActivity, clearGuest: () => writeGuest(emptyWorkspace),
    }}>
      <Fragment key={account?.subject ?? "guest"}>{children}</Fragment>
    </Context.Provider>
  );
}

export function useWorkspace() {
  const context = useContext(Context);
  if (!context) throw new Error("WorkspaceProvider is required.");
  return context;
}

export function useCopy() {
  const locale = useWorkspace().data.prefs.locale;
  return { locale, t: copy[locale] };
}
