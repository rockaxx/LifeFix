import assert from "node:assert/strict";
import test from "node:test";
import { catalog, isAiTool } from "../src/lib/tools";
import { compute, nextOccurrence, validBarcode } from "../src/lib/domain";
import { hasFileSignature, sanitizeOfferUrl } from "../src/lib/validation";
import { productLookup } from "../src/lib/server/prices";

test("catalog has a dedicated route for each tool and excludes local tools from AI mode", () => {
  assert.equal(new Set(catalog.map((tool) => tool.id)).size, 13);
  assert.ok(catalog.every((tool) => tool.path === `/tools/${tool.id}`));
  assert.equal(isAiTool("bills"), true);
  assert.equal(isAiTool("calculators"), false);
  assert.equal(isAiTool("unknown"), false);
});

test("calculators handle zero-interest loans, amounts and invalid divisors", () => {
  assert.equal(compute("discount", [120, 25]), 90);
  assert.equal(compute("loan", [1200, 0, 12]), 100);
  assert.equal(compute("split", [20, 0]), null);
  assert.equal(compute("vat", [100, 23]), 123);
});

test("recurrence handles month ends and local calendar dates", () => {
  assert.equal(nextOccurrence("2026-01-31", "monthly"), "2026-02-28");
  assert.equal(nextOccurrence("2024-02-29", "yearly"), "2025-02-28");
  assert.equal(nextOccurrence("2026-10-25", "weekly"), "2026-11-01");
});

test("validates GTIN check digits and rejects unsupported lengths", () => {
  assert.equal(validBarcode("3017620422003"), true);
  assert.equal(validBarcode("3017620422002"), false);
  assert.equal(validBarcode("123"), false);
});

test("upload signature and retailer URL checks reject mislabeled or unsafe inputs", () => {
  assert.equal(hasFileSignature("application/pdf", Buffer.from("%PDF-1.7")), true);
  assert.equal(hasFileSignature("image/png", Buffer.from("%PDF-1.7")), false);
  assert.equal(sanitizeOfferUrl("javascript:alert(1)"), null);
  assert.equal(sanitizeOfferUrl("https://user:pass@example.com"), null);
  assert.equal(sanitizeOfferUrl("https://example.com/product"), "https://example.com/product");
});

test("barcode lookups read the Open Food Facts v3 response", async (context) => {
  context.mock.method(globalThis, "fetch", async () => Response.json({
    code: "3017620422003", status: "success",
    product: { product_name: "Nutella", brands: "Ferrero, Nutella" },
  }));
  const product = await productLookup("3017620422003");
  assert.equal(product?.title, "Nutella");
  assert.equal(product?.barcode, "3017620422003");
});
