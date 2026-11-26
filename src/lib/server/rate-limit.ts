import { createHash } from "node:crypto";
import { RequestError } from "./http";
import { supabaseAdmin } from "./supabase";

const callCounts = new Map<string, number>();
let currentMinute = 0;
let currentDay = 0;
const dailyCounts = new Map<string, number>();

export async function rateLimit(request: Request, feature: string, minuteLimit: number, dailyLimit: number) {
  const ipHeader = process.env.LIFEFIX_TRUSTED_IP_HEADER;
  const client = ipHeader ? request.headers.get(ipHeader)?.split(",")[0]?.trim().slice(0, 128) : "";
  const bucket = createHash("sha256").update(client || "shared").digest("hex").slice(0, 20);
  const admin = supabaseAdmin();
  if (admin) {
    const { data, error } = await admin.rpc("reserve_request", { feature, client_key: bucket, minute_limit: minuteLimit, daily_limit: dailyLimit });
    if (error) throw new RequestError(503, "Usage limits are temporarily unavailable.");
    if (!data) throw new RequestError(429, "Usage limit reached. Try again later.");
    return;
  }
  const now = Date.now();
  const minute = Math.floor(now / 60_000);
  const day = Math.floor(now / 86_400_000);
  if (currentMinute !== minute) { callCounts.clear(); currentMinute = minute; }
  if (currentDay !== day) { dailyCounts.clear(); currentDay = day; }
  const key = `${feature}:${bucket}`;
  const recent = callCounts.get(key) ?? 0;
  const today = dailyCounts.get(feature) ?? 0;
  if (recent >= minuteLimit || today >= dailyLimit) throw new RequestError(429, "Usage limit reached. Try again later.");
  callCounts.set(key, recent + 1);
  dailyCounts.set(feature, today + 1);
}

export function dailyLimit(variable: string, fallback: number) {
  const configured = Number(process.env[variable]);
  return Number.isSafeInteger(configured) && configured > 0 ? configured : fallback;
}
