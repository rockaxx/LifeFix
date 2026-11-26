import { NextResponse } from "next/server";
import { z } from "zod";
import { aiProvider } from "@/lib/server/ai";
import { boundedBody, enforceSameOrigin, errorResponse, RequestError } from "@/lib/server/http";
import { dailyLimit, rateLimit } from "@/lib/server/rate-limit";
import { languages, locales } from "@/lib/i18n";
import { isAiTool } from "@/lib/tools";
import { allowedFileTypes, hasFileSignature, maxFileBytes, maxQueryLength } from "@/lib/validation";

export const maxDuration = 300;

const fields = z.object({
  tool: z.string(), text: z.string().trim().max(maxQueryLength), locale: z.enum(locales),
  target: z.enum(locales), tone: z.enum(["friendly", "professional", "formal", "casual"]),
});

export async function POST(request: Request) {
  try {
    enforceSameOrigin(request);
    if (!request.headers.get("content-type")?.startsWith("multipart/form-data")) {
      throw new RequestError(415, "Send the text and file as form data.");
    }
    const body = await boundedBody(request, maxFileBytes + 32_768);
    const form = await body.formData().catch(() => null);
    if (!form) throw new RequestError(400, "This form could not be read.");
    const parsed = fields.safeParse({
      tool: form.get("tool") ?? "auto", text: form.get("text") ?? "", locale: form.get("locale") ?? "en",
      target: form.get("target") ?? "en", tone: form.get("tone") ?? "friendly",
    });
    if (!parsed.success) throw new RequestError(400, "Check the text and tool settings.");
    const { text, tool, locale, target, tone } = parsed.data;
    if (tool !== "auto" && !isAiTool(tool)) throw new RequestError(400, "Choose a supported analysis tool.");
    const file = form.get("file");
    if (file !== null) {
      if (!(file instanceof File) || !file.size) throw new RequestError(400, "Choose a non-empty file.");
      if (file.size > maxFileBytes) throw new RequestError(413, "Files must be 4 MB or smaller.");
      if (!allowedFileTypes.some((type) => type === file.type) ||
        !hasFileSignature(file.type, new Uint8Array(await file.slice(0, 16).arrayBuffer()))) {
        throw new RequestError(415, "Use a valid JPG, PNG, WebP or PDF file.");
      }
    }
    if (!text && !file) throw new RequestError(400, "Add text or a file to analyze.");
    const provider = aiProvider();
    await rateLimit(request, "ai", 8, dailyLimit("LIFEFIX_AI_DAILY_LIMIT", 100));
    const result = await provider.analyze({ tool, text, file, locale, target: languages[target], tone, signal: request.signal });
    return NextResponse.json({ result }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return errorResponse(error);
  }
}
