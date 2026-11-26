import { z } from "zod";
import { sanitizeOfferUrl } from "../validation";

function validEndpoint(value: string) {
  if (!sanitizeOfferUrl(value)) return false;
  const { hostname, port } = new URL(value);
  return !port && (
    hostname === "fcm.googleapis.com" ||
    hostname === "web.push.apple.com" ||
    hostname === "updates.push.services.mozilla.com" ||
    hostname.endsWith(".notify.windows.com")
  );
}

export const subscriptionSchema = z.object({
  endpoint: z.string().max(2048).refine(validEndpoint),
  keys: z.object({
    p256dh: z.string().regex(/^[a-zA-Z0-9_-]{87}$/),
    auth: z.string().regex(/^[a-zA-Z0-9_-]{22}$/),
  }),
});

export function pushConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_VAPID_KEY && process.env.VAPID_PRIVATE_KEY && process.env.VAPID_SUBJECT && process.env.SUPABASE_SECRET_KEY);
}
