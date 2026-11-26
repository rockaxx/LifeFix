import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { RequestError } from "./http";

export async function supabaseServer() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new RequestError(503, "Accounts are not configured on this deployment.");
  const jar = await cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (items) => items.forEach(({ name, value, options }) => jar.set(name, value, options)),
    },
  });
}

export function supabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export async function authContext() {
  const db = await supabaseServer();
  const { data, error } = await db.auth.getUser();
  if (error || !data.user) throw new RequestError(401, "Sign in to continue.");
  return { db, user: data.user };
}

export function requireAccount(expected: unknown, current: string) {
  if (expected !== current) throw new RequestError(409, "Your account changed in another tab. Reload and try again.");
}
