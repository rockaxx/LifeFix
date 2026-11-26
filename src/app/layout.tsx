import type { Metadata, Viewport } from "next";
import { AppShell } from "@/components/app-shell";
import { WorkspaceProvider } from "@/components/workspace-provider";
import { siteUrl } from "@/lib/site";
import "@fontsource-variable/inter";
import "@fontsource-variable/manrope";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "LifeFix – Your Everyday Life Assistant", template: "%s · LifeFix" },
  description: "Solve everyday problems, understand documents, compare prices, and stay on top of deadlines with LifeFix.",
  applicationName: "LifeFix",
  icons: { icon: "/icon-192.png", apple: "/apple-touch-icon.png" },
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "LifeFix" },
  openGraph: { type: "website", siteName: "LifeFix", images: ["/icon-512.png"] },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0b1020", viewportFit: "cover" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
  return <html lang="en" data-theme="dark" suppressHydrationWarning>
    <body>
      <WorkspaceProvider configured={configured} pushKey={process.env.NEXT_PUBLIC_VAPID_KEY ?? ""}>
        <AppShell>{children}</AppShell>
      </WorkspaceProvider>
    </body>
  </html>;
}
