"use client";

import Link from "next/link";
import { Bell, Download, Globe2, LogIn, LogOut, Moon, ShieldCheck, Sun, UserRound } from "lucide-react";
import { useState, type FormEvent } from "react";
import { downloadText } from "@/lib/download";
import { languages, type Locale } from "@/lib/i18n";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { ToolPanel } from "./tool-layout";
import { useCopy, useWorkspace } from "./workspace-provider";

async function updateSubscription(subject: string, subscription: PushSubscription, action: "save" | "remove") {
  const response = await fetch("/api/push", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ subject, action, subscription: subscription.toJSON() }),
  });
  if (!response.ok) {
    const value = await response.json().catch(() => ({}));
    throw new Error(value.error ?? "Push settings could not be saved.");
  }
}

function vapidBytes(key: string) {
  const padded = key.replaceAll("-", "+").replaceAll("_", "/").padEnd(Math.ceil(key.length / 4) * 4, "=");
  return Uint8Array.from(atob(padded), (value) => value.charCodeAt(0));
}

export function Profile({ authFailed }: { authFailed: boolean }) {
  const { configured, loading, email, subject, data, preferences, pushKey, clearGuest } = useWorkspace();
  const { t, locale } = useCopy();
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState(authFailed ? "Sign-in could not be completed. Please try again." : "");
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [pushBusy, setPushBusy] = useState(false);

  async function authenticate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const input = { email: String(form.get("email")).trim(), password: String(form.get("password")) };
    setError(""); setStatus(""); setBusy(true);
    try {
      const auth = supabaseBrowser().auth;
      const result = creating
        ? await auth.signUp({ ...input, options: { emailRedirectTo: `${window.location.origin}/auth/callback` } })
        : await auth.signInWithPassword(input);
      if (result.error) throw result.error;
      if (!result.data.session) setStatus("Check your email for the confirmation link.");
      else window.location.replace("/profile");
    } catch (failure) { setError(failure instanceof Error ? failure.message : "Authentication failed."); }
    finally { setBusy(false); }
  }

  async function google() {
    setError(""); setBusy(true);
    try {
      const { error: failure } = await supabaseBrowser().auth.signInWithOAuth({
        provider: "google", options: { redirectTo: `${window.location.origin}/auth/callback` },
      });
      if (failure) throw failure;
    } catch (failure) { setError(failure instanceof Error ? failure.message : "Google sign-in failed."); }
    finally { setBusy(false); }
  }

  async function signOut() {
    setError(""); setBusy(true);
    try {
      if (subject && "serviceWorker" in navigator && "PushManager" in window) {
        try {
          const registration = await navigator.serviceWorker.getRegistration("/");
          const subscription = await registration?.pushManager.getSubscription();
          if (subscription) {
            await updateSubscription(subject, subscription, "remove").catch(() => undefined);
            await subscription.unsubscribe();
          }
        } catch { /* Signing out remains available when push is unavailable. */ }
      }
      const { error: failure } = await supabaseBrowser().auth.signOut({ scope: "local" });
      if (failure) throw failure;
      window.location.replace("/profile");
    } catch (failure) { setError(failure instanceof Error ? failure.message : "Could not sign out."); }
    finally { setBusy(false); }
  }

  async function setPush(active: boolean) {
    setError(""); setStatus(""); setPushBusy(true);
    try {
      if (!subject) throw new Error("Sign in to manage notifications.");
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        throw new Error("Push is unavailable in this browser. Try an installed PWA on a supported device.");
      }
      const registration = await navigator.serviceWorker.getRegistration("/");
      if (!registration?.active) throw new Error("Push requires the installed production service worker. Reload LifeFix and try again.");
      const existing = await registration.pushManager.getSubscription();
      if (active) {
        if (await Notification.requestPermission() !== "granted") throw new Error("Allow notifications in your browser settings to continue.");
        if (existing) {
          await updateSubscription(subject, existing, "remove");
          await existing.unsubscribe();
        }
        const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: vapidBytes(pushKey) });
        try { await updateSubscription(subject, subscription, "save"); }
        catch (failure) { await subscription.unsubscribe(); throw failure; }
      } else if (existing) {
        await updateSubscription(subject, existing, "remove");
        await existing.unsubscribe();
      }
      setStatus(active ? "Push notifications enabled on this device." : "Push notifications disabled on this device.");
    } catch (failure) { setError(failure instanceof Error ? failure.message : "Push settings could not be updated."); }
    finally { setPushBusy(false); }
  }

  async function deleteData(event: FormEvent) {
    event.preventDefault();
    if (confirmation !== "DELETE") return;
    setError(""); setBusy(true);
    try {
      if (email) {
        const response = await fetch("/api/workspace", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ subject, confirmation }) });
        const value = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(value.error ?? "The account could not be deleted.");
        window.location.replace("/profile");
      } else {
        if (!clearGuest()) throw new Error("Browser storage could not be cleared.");
        setStatus("Guest data deleted from this browser.");
      }
      setConfirmation("");
    } catch (failure) { setError(failure instanceof Error ? failure.message : "Data could not be deleted."); }
    finally { setBusy(false); }
  }

  return <div className="work-page">
    <div className="page-heading page-title-row"><span className="feature-glyph heading-glyph color-blue"><UserRound size={27} /></span>
      <div><h1>{t.profile}</h1><p>Manage your account, preferences, and data.</p></div>
    </div>
    <div className="profile-stack">
      {status && <p className="notice" role="status">{status}</p>}
      {error && <p className="notice notice-error" role="alert">{error}</p>}
      <ToolPanel>
        <h2>Account</h2>
        {loading ? <p>Checking your session…</p> : email ? <>
          <p>Signed in as <strong>{email}</strong>. Saved items sync to your account.</p>
          <button type="button" className="button button-muted panel-form" onClick={() => void signOut()} disabled={busy}><LogOut size={17} /> Sign out</button>
        </> : <>
          <p>Guest mode saves your items in this browser. Sign in to sync items you save to an account.</p>
          {configured ? <form className="form-stack panel-form" onSubmit={authenticate}>
            <label className="field"><span>Email</span><input name="email" type="email" required autoComplete="email" /></label>
            <label className="field"><span>Password</span><input name="password" type="password" required autoComplete={creating ? "new-password" : "current-password"} minLength={creating ? 8 : 1} /></label>
            <div className="button-row">
              <button className="button button-primary" disabled={busy}><LogIn size={17} /> {creating ? "Create account" : "Sign in"}</button>
              <button type="button" className="button button-muted" disabled={busy} onClick={() => void google()}>Continue with Google</button>
              <button type="button" className="button button-muted" disabled={busy} onClick={() => setCreating(!creating)}>{creating ? "I have an account" : "Create an account"}</button>
            </div>
          </form> : <p className="notice panel-form">Account sync is unavailable on this deployment.</p>}
        </>}
      </ToolPanel>
      <ToolPanel id="settings">
        <h2>{t.settings}</h2>
        <div className="form-grid panel-form">
          <label className="field"><span><Globe2 size={15} /> Interface language</span><select value={locale} onChange={(event) => void preferences({ locale: event.target.value as Locale })}>
            {Object.entries(languages).map(([id, title]) => <option key={id} value={id}>{title}</option>)}
          </select></label>
          <label className="field"><span>{data.prefs.theme === "dark" ? <Moon size={15} /> : <Sun size={15} />} Color theme</span><select value={data.prefs.theme} onChange={(event) => void preferences({ theme: event.target.value === "light" ? "light" : "dark" })}>
            <option value="dark">Dark</option><option value="light">Light</option>
          </select></label>
        </div>
      </ToolPanel>
      <ToolPanel>
        <h2><Bell size={17} /> Reminder notifications</h2>
        <p>{!email ? "Sign in to receive reminder notifications on this device." : !pushKey ? "Push notifications are unavailable on this deployment." : "Choose whether this device receives upcoming reminders."}</p>
        {email && pushKey && <div className="button-row panel-form">
          <button type="button" className="button button-primary" onClick={() => void setPush(true)} disabled={pushBusy}>Enable on this device</button>
          <button type="button" className="button button-muted" onClick={() => void setPush(false)} disabled={pushBusy}>Disable on this device</button>
        </div>}
      </ToolPanel>
      <ToolPanel>
        <h2><ShieldCheck size={17} /> Data & privacy</h2>
        <p>Export saved data, manage advertising consent, or delete your {email ? "account" : "guest data"}.</p>
        <label className="field spaced-field"><span>Advertising consent</span><select value={data.prefs.adConsent} onChange={(event) => void preferences({ adConsent: event.target.value === "allow" ? "allow" : event.target.value === "deny" ? "deny" : "unset" })}>
          <option value="unset">No choice yet</option><option value="deny">Do not allow</option><option value="allow">Allow advertising</option>
        </select></label>
        <div className="button-row panel-form">
          <button type="button" className="button button-muted" disabled={loading} onClick={() => downloadText("lifefix-data.json", JSON.stringify({ email, ...data }, null, 2), "application/json")}><Download size={17} /> Export data</button>
          <Link href="/privacy" className="text-link">{t.privacy}</Link>
        </div>
        <details className="panel-form"><summary>{email ? "Delete account" : "Clear guest data"}</summary>
          <form className="form-stack panel-form" onSubmit={deleteData}>
            <p className="field-hint">This permanently removes your {email ? "account and synced items" : "saved items in this browser"}. Type DELETE to confirm.</p>
            <label className="field"><span>Deletion confirmation</span><input autoComplete="off" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} /></label>
            <button className="button button-danger form-button" disabled={busy || loading || confirmation !== "DELETE"}>Delete permanently</button>
          </form>
        </details>
      </ToolPanel>
    </div>
  </div>;
}
