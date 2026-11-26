import { z } from "zod";
import { sanitizeOfferUrl } from "./validation";

export const markets = {
  sk: { label: "Slovakia", language: "sk", currency: "EUR" },
  cz: { label: "Czechia", language: "cs", currency: "CZK" },
  de: { label: "Germany", language: "de", currency: "EUR" },
  at: { label: "Austria", language: "de", currency: "EUR" },
  gb: { label: "United Kingdom", language: "en", currency: "GBP" },
  us: { label: "United States", language: "en", currency: "USD" },
  es: { label: "Spain", language: "es", currency: "EUR" },
  fr: { label: "France", language: "fr", currency: "EUR" },
} as const;

export type Market = keyof typeof markets;

export const offerSchema = z.object({
  title: z.string().min(1).max(240), store: z.string().min(1).max(140),
  price: z.number().positive().max(100_000_000), currency: z.enum(["EUR", "CZK", "GBP", "USD"]),
  label: z.string().max(90), url: z.url().refine((value) => sanitizeOfferUrl(value) !== null),
  discount: z.string().max(90).optional(), fetchedAt: z.iso.datetime(),
  provider: z.literal("Google Shopping via SerpApi"),
});

export const pricingSchema = z.object({
  configured: z.boolean(), offers: z.array(offerSchema),
  product: z.object({ title: z.string(), brand: z.string(), barcode: z.string(), url: z.url() }).nullable(),
  warnings: z.array(z.string()),
});

export type Offer = z.infer<typeof offerSchema>;
export type Pricing = z.infer<typeof pricingSchema>;
