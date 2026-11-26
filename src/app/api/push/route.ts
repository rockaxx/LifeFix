import { NextResponse } from "next/server";
import { boundedBody, enforceSameOrigin, errorResponse, RequestError } from "@/lib/server/http";
import { pushConfigured, subscriptionSchema } from "@/lib/server/push";
import { authContext, requireAccount } from "@/lib/server/supabase";

export async function POST(request: Request) {
  try {
    enforceSameOrigin(request);
    if (!pushConfigured()) throw new RequestError(503, "Push notifications are not configured.");
    const { db, user } = await authContext();
    const body = await boundedBody(request, 4096);
    const raw = await body.json().catch(() => null);
    requireAccount(raw?.subject, user.id);
    if (raw.action !== "save" && raw.action !== "remove") throw new RequestError(400, "Choose a valid subscription action.");
    const parsed = subscriptionSchema.safeParse(raw?.subscription);
    if (!parsed.success) throw new RequestError(400, "This browser’s push subscription is unsupported.");
    const subscription = parsed.data;
    const { error } = raw.action === "remove"
      ? await db.from("push_subscriptions").delete().eq("user_id", user.id).eq("endpoint", subscription.endpoint)
      : await db.from("push_subscriptions").upsert({ user_id: user.id, endpoint: subscription.endpoint, subscription }, { onConflict: "user_id,endpoint" });
    if (error) throw new RequestError(502, "The push subscription could not be updated.");
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return errorResponse(error);
  }
}
