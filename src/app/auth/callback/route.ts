import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/server/supabase";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const destination = new URL("/profile", process.env.NEXT_PUBLIC_SITE_URL || url.origin);
  const code = url.searchParams.get("code");
  if (code) {
    try {
      const db = await supabaseServer();
      const { error } = await db.auth.exchangeCodeForSession(code);
      if (!error) return NextResponse.redirect(destination);
    } catch { /* Continue with a user-readable failure. */ }
  }
  destination.searchParams.set("auth", "failed");
  return NextResponse.redirect(destination);
}
