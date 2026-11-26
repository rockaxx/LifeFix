"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowDownToLine, Bell, ChevronRight, CircleHelp, Clock3, Globe2, Grid2X2, House,
  Moon, ScanLine, Settings, Sparkles, Sun, UserRound, X,
} from "lucide-react";
import { findTool, type ToolId } from "@/lib/tools";
import { languages, toolTitle, type Locale } from "@/lib/i18n";
import { ToolIcon } from "./tool-icon";
import { useCopy, useWorkspace } from "./workspace-provider";

type InstallEvent = Event & {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export function Brand({ compact = false }: { compact?: boolean }) {
  return <Link href="/" className={`brand ${compact ? "brand-compact" : ""}`} aria-label="LifeFix home">
    <Image src="/logo.png" alt="" width={38} height={38} priority />
    <span>Life<span>Fix</span></span>
  </Link>;
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { t, locale } = useCopy();
  const { data, email, preferences, syncError } = useWorkspace();
  const installPrompt = useRef<InstallEvent | null>(null);
  const [standalone, setStandalone] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const media = window.matchMedia("(display-mode: standalone)");
    const check = () => setStandalone(media.matches);
    check();
    const capture = (event: Event) => {
      event.preventDefault();
      installPrompt.current = event as InstallEvent;
    };
    const installed = () => setStandalone(true);
    media.addEventListener("change", check);
    window.addEventListener("beforeinstallprompt", capture);
    window.addEventListener("appinstalled", installed);
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
    return () => {
      media.removeEventListener("change", check);
      window.removeEventListener("beforeinstallprompt", capture);
      window.removeEventListener("appinstalled", installed);
    };
  }, []);

  async function install() {
    const event = installPrompt.current;
    if (!event) {
      dialog.current?.showModal();
      return;
    }
    await event.prompt();
    await event.userChoice;
    installPrompt.current = null;
  }

  const navigation = [
    { path: "/", label: t.home, Icon: House },
    { path: "/scan", label: t.scan, Icon: ScanLine },
    { path: "/tools", label: t.allTools, Icon: Grid2X2 },
    { path: "/history", label: t.history, Icon: Clock3 },
    { path: "/profile", label: t.profile, Icon: UserRound },
  ];
  const shortcuts: ToolId[] = ["assistant", "reminders", "shopping"];
  const currentTool = pathname.startsWith("/tools/") ? findTool(pathname.split("/")[2]) : undefined;
  const current = currentTool ? toolTitle(currentTool.id, locale) : navigation.find((item) => item.path === pathname)?.label ?? t.privacy;
  const unread = data.reminders.some((reminder) => !reminder.completed);
  const dark = data.prefs.theme === "dark";

  return <div className="app-shell">
    <a className="skip-link" href="#main-content">Skip to content</a>
    <aside className="sidebar">
      <Brand />
      <nav className="side-nav" aria-label="Desktop navigation">
        <p className="nav-label">{t.workspace}</p>
        {navigation.map(({ path, label, Icon }) =>
          <Link className="nav-item" href={path} key={path} aria-current={pathname === path ? "page" : undefined}>
            <Icon size={18} strokeWidth={1.8} /> <span>{label}</span>
          </Link>
        )}
        <p className="nav-label nav-label-secondary">{t.favorites}</p>
        {shortcuts.map((id) => <Link href={`/tools/${id}`} key={id} className={`nav-item shortcut color-${findTool(id)?.color}`} aria-current={currentTool?.id === id ? "page" : undefined}>
          <ToolIcon id={id} size={18} /> <span>{toolTitle(id, locale)}</span>
        </Link>)}
      </nav>
      <div className="sidebar-bottom">
        {!standalone && <button type="button" className="install-tile" onClick={install}>
          <span className="install-icon"><ArrowDownToLine size={17} /></span>
          <span><strong>{t.install}</strong><small>{t.installTip}</small></span>
          <ChevronRight size={14} className="install-arrow" />
        </button>}
        <div className="side-footer">
          <Link href="/profile#settings"><Settings size={15} /> {t.settings}</Link>
          <Link href="/privacy"><CircleHelp size={15} /> {t.privacy}</Link>
        </div>
      </div>
    </aside>
    <div className="main-shell">
      <header className="topbar">
        <div className="desktop-crumb"><span>{t.workspace}</span><ChevronRight size={14} /><strong>{current}</strong></div>
        <div className="mobile-brand"><Brand compact /></div>
        <div className="topbar-actions">
          <label className="language-control" title="Language">
            <Globe2 size={17} />
            <select aria-label="Language" value={locale} onChange={(event) => void preferences({ locale: event.target.value as Locale })}>
              {Object.entries(languages).map(([id, name]) => <option value={id} key={id}>{id.toUpperCase()} · {name}</option>)}
            </select>
            <span aria-hidden="true">{locale.toUpperCase()}</span>
          </label>
          <button type="button" className="icon-button theme-button" aria-label={dark ? "Use light theme" : "Use dark theme"} onClick={() => void preferences({ theme: dark ? "light" : "dark" })}>
            {dark ? <Sun size={19} /> : <Moon size={19} />}
          </button>
          {!standalone && <button type="button" className="icon-button mobile-install" aria-label={t.install} onClick={install}><ArrowDownToLine size={18} /></button>}
          <Link href="/tools/reminders" className="icon-button bell-button" aria-label={t.upcoming}>
            <Bell size={19} />{unread && <span />}
          </Link>
          <span className="topbar-divider" />
          <Link href="/profile" className="avatar-button" aria-label={t.profile}>
            {email ? email.slice(0, 1).toUpperCase() : <UserRound size={17} />}
          </Link>
        </div>
      </header>
      <main id="main-content" className="main-content" tabIndex={-1}>
        {syncError && <p role="alert" className="notice notice-error">{syncError}</p>}
        {children}
      </main>
    </div>
    <nav className="mobile-nav" aria-label="Mobile navigation">
      {navigation.filter(({ path }) => path !== "/tools").map(({ path, label, Icon }) =>
        <Link href={path} key={path} aria-current={pathname === path ? "page" : undefined}>
          <Icon size={22} strokeWidth={1.8} /> <span>{label}</span>
        </Link>
      )}
    </nav>
    <dialog className="install-dialog" ref={dialog} aria-labelledby="install-title">
      <div className="dialog-top">
        <div className="feature-glyph color-blue"><Sparkles size={24} /></div>
        <form method="dialog"><button className="icon-button" aria-label="Close"><X size={19} /></button></form>
      </div>
      <h2 id="install-title">{t.install}</h2>
      <p>Open your browser menu and choose Install app or Add to Home Screen. In Safari on iPhone, use the Share menu.</p>
    </dialog>
  </div>;
}
