import { NextResponse } from "next/server";
import { z } from "zod";
import { boundedBody, enforceSameOrigin, errorResponse, RequestError } from "@/lib/server/http";
import { authContext, requireAccount, supabaseAdmin } from "@/lib/server/supabase";
import { emptyWorkspace, prefsSchema, schemas, type Collection, type RecordFor, type Workspace } from "@/lib/workspace";

const collection = z.enum(["reminders", "expenses", "shopping", "activity"]);
const operations = z.discriminatedUnion("action", [
  z.object({ action: z.literal("save"), collection, item: z.unknown() }),
  z.object({ action: z.literal("remove"), collection, id: z.uuid() }),
  z.object({ action: z.literal("prefs"), prefs: prefsSchema.partial() }),
]);
const privateHeaders = { "Cache-Control": "private, no-store" };

export async function GET() {
  try {
    const { db, user } = await authContext();
    const prefs = await db.from("workspace_preferences").select("payload").eq("user_id", user.id).maybeSingle();
    if (prefs.error) throw new RequestError(502, "Workspace data could not be loaded.");
    const parsedPrefs = prefsSchema.safeParse({ ...emptyWorkspace.prefs, ...prefs.data?.payload });
    const data: Workspace = { reminders: [], expenses: [], shopping: [], activity: [], prefs: parsedPrefs.success ? parsedPrefs.data : emptyWorkspace.prefs };
    async function readCollection<C extends Collection>(name: C) {
      const target = data[name] as RecordFor<C>[];
      const size = 200;
      let cursor: string | undefined;
      for (;;) {
        const query = db.from("workspace_records").select("id, payload").eq("user_id", user.id)
          .eq("collection", name).order("id").limit(size);
        const { data: rows, error } = await (cursor ? query.gt("id", cursor) : query);
        if (error) throw new RequestError(502, "Workspace data could not be loaded.");
        for (const row of rows) {
          const record = schemas[name].safeParse(row.payload);
          if (record.success && row.id === record.data.id) target.push(record.data as RecordFor<C>);
        }
        if (rows.length < size) break;
        cursor = rows[rows.length - 1].id;
      }
    }
    await Promise.all(collection.options.map(readCollection));
    return NextResponse.json({ subject: user.id, email: user.email ?? "LifeFix account", data }, { headers: privateHeaders });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    enforceSameOrigin(request);
    const { db, user } = await authContext();
    const body = await boundedBody(request, 65_536);
    const value = await body.json().catch(() => null);
    requireAccount(value?.subject, user.id);
    const parsed = operations.safeParse(value);
    if (!parsed.success) throw new RequestError(400, "This workspace change is invalid.");
    const input = parsed.data;
    if (input.action === "prefs") {
      const { error } = await db.rpc("update_my_preferences", { patch: input.prefs });
      if (error) throw new RequestError(502, "Preferences could not be saved.");
    } else if (input.action === "remove") {
      const { error } = await db.from("workspace_records").delete()
        .eq("user_id", user.id).eq("collection", input.collection).eq("id", input.id);
      if (error) throw new RequestError(502, "This item could not be deleted.");
    } else {
      const record = schemas[input.collection].safeParse(input.item);
      if (!record.success) throw new RequestError(400, "This item is invalid.");
      const { error } = await db.from("workspace_records").upsert({
        user_id: user.id, collection: input.collection, id: record.data.id,
        payload: record.data, updated_at: new Date().toISOString(),
      });
      if (error) throw new RequestError(502, "This item could not be saved.");
    }
    return NextResponse.json({ ok: true }, { headers: privateHeaders });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: Request) {
  try {
    enforceSameOrigin(request);
    const { db, user } = await authContext();
    const body = await boundedBody(request, 1024);
    const input = await body.json().catch(() => null);
    requireAccount(input?.subject, user.id);
    if (input?.confirmation !== "DELETE") throw new RequestError(400, "Confirm permanent account deletion.");
    const signedIn = Date.parse(user.last_sign_in_at ?? "");
    if (!Number.isFinite(signedIn) || Date.now() - signedIn > 10 * 60 * 1000) {
      throw new RequestError(403, "Sign out and sign in again before deleting your account.");
    }
    const admin = supabaseAdmin();
    if (!admin) throw new RequestError(503, "Account deletion is unavailable on this deployment.");
    const { error } = await admin.auth.admin.deleteUser(user.id);
    if (error) throw new RequestError(502, "The account could not be deleted.");
    await db.auth.signOut({ scope: "local" }).catch(() => undefined);
    return NextResponse.json({ ok: true }, { headers: privateHeaders });
  } catch (error) {
    return errorResponse(error);
  }
}
