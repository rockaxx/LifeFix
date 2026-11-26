import { expect, test } from "@playwright/test";

test("dashboard reaches scanner, tool catalog, and calculators", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "How can we help you today?" })).toBeVisible();
  await page.getByRole("link", { name: "AI Assistant", exact: true }).click();
  await expect(page.getByRole("heading", { name: "AI Assistant", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Home", exact: true }).click();
  await page.getByRole("link", { name: "View all tools" }).click();
  await expect(page.getByRole("heading", { name: "All tools" })).toBeVisible();
  await page.getByRole("link", { name: /Everyday Calculators/ }).click();
  await page.getByLabel("Amount", { exact: true }).fill("100");
  await page.getByLabel("Percentage (%)", { exact: true }).fill("25");
  await expect(page.getByRole("status")).toContainText("25");
});

test("guest reminders persist and appear on the dashboard", async ({ page }) => {
  await page.goto("/tools/reminders");
  await page.getByLabel("Reminder name").fill("Vehicle inspection");
  await page.getByLabel("Due date", { exact: true }).fill("2030-02-10");
  await page.getByRole("button", { name: "Add reminder" }).click();
  await expect(page.getByText("Vehicle inspection")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Vehicle inspection")).toBeVisible();
  await page.goto("/");
  await expect(page.getByText("Vehicle inspection")).toBeVisible();
});

test("mobile navigation, local shopping list, and scanner category selection", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("navigation", { name: "Mobile navigation" }).getByRole("link", { name: "Scan" }).click();
  await page.getByLabel("Choose a tool").selectOption("translate");
  await expect(page.getByLabel("Translate to")).toBeVisible();
  await page.goto("/tools/shopping");
  await page.getByLabel("Shopping item").fill("Coffee");
  await page.getByRole("button", { name: "Add item" }).click();
  await expect(page.getByText("Coffee", { exact: true })).toBeVisible();
  await expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test("PWA manifest is installable and offline fallback responds", async ({ request }) => {
  const manifest = await request.get("/manifest.webmanifest");
  expect(manifest.ok()).toBeTruthy();
  const data = await manifest.json();
  expect(data.display).toEqual("standalone");
  expect(data.icons.map((icon: { sizes: string }) => icon.sizes)).toEqual(expect.arrayContaining(["192x192", "512x512"]));
  expect((await request.get("/offline.html")).ok()).toBeTruthy();
  expect((await request.get("/sw.js")).ok()).toBeTruthy();
});

test("analyzer validates uploads before checking its provider", async ({ request }) => {
  const response = await request.post("/api/analyze", { multipart: {
    text: "Read this file",
    file: { name: "bad.png", mimeType: "image/png", buffer: Buffer.from("not an image") },
  } });
  expect(response.status()).toBe(415);
});

test("preferences persist after theme and language changes", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Use light theme" }).click();
  await page.getByLabel("Language", { exact: true }).selectOption("sk");
  await expect(page.getByRole("heading", { name: "S čím ti dnes pomôžeme?" })).toBeVisible();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.locator("html")).toHaveAttribute("lang", "sk");
});

test("a full browser quota preserves the unsaved reminder and shows an error", async ({ page }) => {
  await page.addInitScript(() => {
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === "lifefix:guest:v1") throw new DOMException("full", "QuotaExceededError");
      return set.call(this, key, value);
    };
  });
  await page.goto("/tools/reminders");
  await page.getByLabel("Reminder name").fill("Keep this draft");
  await page.getByLabel("Due date", { exact: true }).fill("2030-02-10");
  await page.getByRole("button", { name: "Add reminder" }).click();
  await expect(page.getByLabel("Reminder name")).toHaveValue("Keep this draft");
  await expect(page.getByText("The reminder could not be saved.", { exact: true })).toBeVisible();
});

test("service worker renders the offline fallback and returns online", async ({ page, context }) => {
  await page.goto("/");
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBeTruthy();
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("heading", { name: "You’re offline" })).toBeVisible();
  await context.setOffline(false);
  await page.getByRole("link", { name: "Try again" }).click();
  await expect(page.getByRole("heading", { name: "How can we help you today?" })).toBeVisible();
});

test("the scanner captures a photo and lets the guest remove it", async ({ page, context }) => {
  await context.grantPermissions(["camera"]);
  await page.goto("/scan");
  await page.getByRole("button", { name: "Camera", exact: true }).click();
  await page.getByRole("button", { name: "Take photo" }).click();
  await expect(page.getByText("camera.jpg")).toBeVisible();
  await page.getByRole("button", { name: "Remove attachment" }).click();
  await expect(page.getByText("camera.jpg")).toHaveCount(0);
});

test("expenses persist with a budget and export a monthly CSV", async ({ page }) => {
  await page.goto("/tools/expenses");
  await page.getByLabel("Merchant or expense").fill("Weekly groceries");
  await page.getByLabel("Amount", { exact: true }).fill("25.50");
  await page.getByRole("combobox", { name: "Category", exact: true }).selectOption("Groceries");
  await page.getByRole("button", { name: "Add expense" }).click();
  await expect(page.getByText("Weekly groceries", { exact: true })).toBeVisible();
  await page.getByLabel("Budget", { exact: true }).fill("100");
  await page.getByRole("button", { name: "Save budget" }).click();
  await expect(page.getByRole("progressbar", { name: "Monthly budget used" })).toHaveAttribute("value", "25.5");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "CSV" }).click();
  expect((await download).suggestedFilename()).toMatch(/^lifefix-expenses-\d{4}-\d{2}\.csv$/);
  await page.reload();
  await expect(page.getByText("Weekly groceries", { exact: true })).toBeVisible();
});
