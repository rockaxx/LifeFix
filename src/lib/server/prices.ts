import { z } from "zod";
import { validBarcode } from "../domain";
import { markets, offerSchema, type Market, type Offer, type Pricing } from "../pricing";
import { sanitizeOfferUrl } from "../validation";

export interface PricingProvider {
  search(query: string, market: Market, location: string): Promise<Offer[]>;
}

const shoppingSchema = z.object({
  shopping_results: z.array(z.object({
    title: z.string().optional(), source: z.string().optional(), price: z.string().optional(),
    extracted_price: z.number().optional(), product_link: z.string().optional(),
    link: z.string().optional(), tag: z.string().optional(), old_price: z.string().optional(),
  })).optional(),
  error: z.string().optional(),
});

export function pricingProvider(): PricingProvider | null {
  const key = process.env.SERPAPI_API_KEY;
  if (!key) return null;
  return {
    async search(query, market, location) {
      const region = markets[market];
      const params = new URLSearchParams({ engine: "google_shopping", api_key: key, q: query, gl: market, hl: region.language });
      if (location) params.set("location", location);
      const response = await fetch(`https://serpapi.com/search.json?${params}`, {
        signal: AbortSignal.timeout(10_000), cache: "no-store",
      });
      if (!response.ok) throw new Error("Retail provider unavailable");
      const data = shoppingSchema.parse(await response.json());
      if (data.error) throw new Error("Retail provider unavailable");
      const fetchedAt = new Date().toISOString();
      return (data.shopping_results ?? []).flatMap((item) => {
        const url = sanitizeOfferUrl(item.product_link) ?? sanitizeOfferUrl(item.link);
        if (!url) return [];
        const parsed = offerSchema.safeParse({
          title: item.title?.slice(0, 240), store: item.source?.slice(0, 140), price: item.extracted_price,
          currency: region.currency, label: item.price?.slice(0, 90) ?? "", url, fetchedAt,
          discount: (item.tag ?? item.old_price)?.slice(0, 90), provider: "Google Shopping via SerpApi",
        });
        return parsed.success ? [parsed.data] : [];
      }).sort((a, b) => a.price - b.price).slice(0, 20);
    },
  };
}

const productSchema = z.object({
  product: z.object({ product_name: z.string().optional(), brands: z.string().optional() }).optional(),
});

export async function productLookup(code: string): Promise<Pricing["product"]> {
  if (!validBarcode(code)) return null;
  const response = await fetch(`https://world.openfoodfacts.org/api/v3/product/${code}.json?fields=product_name,brands`, {
    headers: { "User-Agent": process.env.OPEN_FOOD_FACTS_USER_AGENT || "LifeFix/0.1 (LifeFix web app)" },
    signal: AbortSignal.timeout(6500), next: { revalidate: 86400 },
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("Product catalog unavailable");
  const { product } = productSchema.parse(await response.json());
  if (!product?.product_name) return null;
  return { title: product.product_name.slice(0, 240), brand: product.brands?.slice(0, 140) ?? "", barcode: code, url: `https://world.openfoodfacts.org/product/${code}` };
}
