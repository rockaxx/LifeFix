"use client";

import { useWorkspace } from "./workspace-provider";

export function AdSlot({ url }: { url: string | null }) {
  const { data } = useWorkspace();
  if (data.prefs.adConsent !== "allow" || !url) return null;
  return <aside className="ad-panel" aria-label="Advertisement">
    <p>Advertisement</p>
    <iframe src={url} title="Advertisement" loading="lazy" referrerPolicy="no-referrer" sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox" />
  </aside>;
}
