import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { sendNotification, type RequestOptions } from "web-push";
import { errorResponse, RequestError } from "@/lib/server/http";
import { pushConfigured, subscriptionSchema } from "@/lib/server/push";
import { supabaseAdmin } from "@/lib/server/supabase";

export const maxDuration = 30;

function authorized(request: Request) {
  const secret = process.env.LIFEFIX_JOB_SECRET;
  const supplied = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return Boolean(secret) && supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

export async function POST(request: Request) {
  try {
    if (!authorized(request)) throw new RequestError(401, "Unauthorized.");
    const admin = supabaseAdmin();
    if (!admin || !pushConfigured()) throw new RequestError(503, "Reminder delivery is not configured.");
    const { data, error } = await admin.rpc("claim_reminder_pushes", { batch_length: 40 });
    if (error) throw new RequestError(502, "Reminder jobs could not be claimed.");
    const options: RequestOptions = {
      TTL: 86_400, timeout: 8000,
      vapidDetails: {
        subject: process.env.VAPID_SUBJECT!,
        publicKey: process.env.NEXT_PUBLIC_VAPID_KEY!,
        privateKey: process.env.VAPID_PRIVATE_KEY!,
      },
    };
    let sent = 0;
    let rejected = 0;
    async function deliver(job: { job_id: string; subscription_id: string; subscription: unknown }) {
      const parsed = subscriptionSchema.safeParse(job.subscription);
      if (!parsed.success) {
        await admin!.from("push_subscriptions").delete().eq("id", job.subscription_id);
        rejected++;
        return;
      }
      try {
        await sendNotification(parsed.data, "", options);
        const updated = await admin!.from("push_deliveries").update({ sent_at: new Date().toISOString() }).eq("id", job.job_id);
        if (updated.error) rejected++;
        else sent++;
      } catch (failure) {
        const status = (failure as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) await admin!.from("push_subscriptions").delete().eq("id", job.subscription_id);
        rejected++;
      }
    }
    for (let index = 0; index < (data?.length ?? 0); index += 14) {
      await Promise.all(data.slice(index, index + 14).map(deliver));
    }
    return NextResponse.json({ sent, rejected, claimed: data?.length ?? 0 }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return errorResponse(error);
  }
}
