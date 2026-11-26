import { NextResponse } from "next/server";
import { z } from "zod";
import { validBarcode } from "@/lib/domain";
import { markets, type Market, type Pricing } from "@/lib/pricing";
import { errorResponse, RequestError } from "@/lib/server/http";
import { pricingProvider, productLookup } from "@/lib/server/prices";
import { dailyLimit, rateLimit } from "@/lib/server/rate-limit";

const params = z.object({
  query: z.string().trim().min(2).max(180),
  market: z.enum(Object.keys(markets) as [Market, ...Market[]]),
  location: z.string().trim().max(90),
});

export async function GET(request: Request) {
  try {
    const input = new URL(request.url).searchParams;
    const parsed = params.safeParse({ query: input.get("q"), market: input.get("market") ?? "sk", location: input.get("location") ?? "" });
    if (!parsed.success) throw new RequestError(400, "Enter a product name or barcode and select a market.");
    const { query, market, location } = parsed.data;
    const isBarcode = validBarcode(query);
    const provider = pricingProvider();
    if (isBarcode || provider) await rateLimit(request, "prices", 10, dailyLimit("LIFEFIX_PRICE_DAILY_LIMIT", 100));
    const result: Pricing = { configured: Boolean(provider), offers: [], product: null, warnings: [] };
    const [product, offers] = await Promise.allSettled([
      isBarcode ? productLookup(query) : Promise.resolve(null),
      provider ? provider.search(query, market, location) : Promise.resolve([]),
    ]);
    if (product.status === "fulfilled") result.product = product.value;
    else result.warnings.push("The barcode catalog could not be reached.");
    if (offers.status === "fulfilled") result.offers = offers.value;
    else result.warnings.push("The retail provider could not load offers. Try again later.");
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return errorResponse(error);
  }
}
