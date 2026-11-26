import { NextResponse } from "next/server";
import { z } from "zod";
import { currencies } from "@/lib/workspace";
import { errorResponse, RequestError } from "@/lib/server/http";
import { rateLimit } from "@/lib/server/rate-limit";

const code = z.enum(currencies);
const rate = z.array(z.object({ date: z.string(), base: code, quote: code, rate: z.number().positive() }));

export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const input = z.object({ base: code, quote: code }).safeParse({ base: params.get("base"), quote: params.get("quote") });
    if (!input.success) throw new RequestError(400, "Select two supported currencies.");
    const { base, quote } = input.data;
    if (base === quote) return NextResponse.json({ rate: 1, date: null });
    await rateLimit(request, "exchange", 30, 1500);
    let latest;
    try {
      const response = await fetch(`https://api.frankfurter.dev/v2/rates?base=${base}&quotes=${quote}`, {
        signal: AbortSignal.timeout(6500), next: { revalidate: 3600 },
      });
      if (!response.ok) throw new Error("Exchange provider unavailable");
      latest = rate.parse(await response.json()).find((item) => item.base === base && item.quote === quote);
    } catch {
      throw new RequestError(502, "Exchange rates are temporarily unavailable.");
    }
    if (!latest) throw new RequestError(404, "No reference rate was found.");
    return NextResponse.json({ rate: latest.rate, date: latest.date });
  } catch (error) {
    return errorResponse(error);
  }
}
