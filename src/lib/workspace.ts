import { z } from "zod";
import { validDate } from "./domain";
import { locales } from "./i18n";
import { toolIds } from "./tools";
import { offerSchema } from "./pricing";
import { cookingResultSchema } from "./cooking";

const date = z.string().refine(validDate);
const timestamp = z.iso.datetime();
const id = z.uuid();
export const currencies = ["EUR", "USD", "GBP", "CZK", "HUF", "PLN", "CHF", "CAD", "JPY"] as const;
export const expenseCategories = ["Groceries", "Transport", "Home", "Health", "Leisure", "Other"] as const;

export const aiResultSchema = z.object({
  category: z.enum(toolIds),
  title: z.string().min(1).max(200),
  summary: z.string().min(1).max(10_000),
  steps: z.array(z.string().max(2200)).max(16),
  notes: z.array(z.string().max(2200)).max(12),
  data: z.array(z.object({ label: z.string().max(120), value: z.string().max(1200) })).max(32),
  cooking: cookingResultSchema.optional(),
});

export const schemas = {
  reminders: z.object({
    id, title: z.string().min(1).max(140), date, repeat: z.enum(["none", "weekly", "monthly", "yearly"]),
    anchor: z.number().int().min(1).max(31), leadDays: z.number().int().min(0).max(365), completed: z.boolean(),
    notifyAt: timestamp.optional(),
  }),
  expenses: z.object({
    id, title: z.string().min(1).max(140), date, amount: z.number().positive().max(100_000_000),
    currency: z.enum(currencies), category: z.enum(expenseCategories),
  }),
  shopping: z.object({
    id, title: z.string().min(1).max(180), checked: z.boolean(),
    quantity: z.number().int().min(1).max(999),
    barcode: z.string().max(14).optional(),
    offers: z.array(offerSchema).max(16).optional(),
    target: z.object({ price: z.number().positive().max(100_000_000), currency: z.enum(currencies) }).optional(),
  }),
  activity: z.object({
    id, tool: z.enum(toolIds), created: timestamp,
    result: aiResultSchema.optional(),
  }),
} satisfies Record<string, z.ZodType>;

export const prefsSchema = z.object({
  theme: z.enum(["dark", "light"]), locale: z.enum(locales),
  adConsent: z.enum(["unset", "allow", "deny"]),
  budget: z.number().min(0).max(100_000_000),
  budgetCurrency: z.enum(currencies),
});

export type AiResult = z.infer<typeof aiResultSchema>;
export type Collection = keyof typeof schemas;
export type RecordFor<C extends Collection> = z.infer<(typeof schemas)[C]>;
export type Preferences = z.infer<typeof prefsSchema>;
export type Workspace = { [C in Collection]: RecordFor<C>[] } & { prefs: Preferences };

export const workspaceSchema = z.object({
  reminders: z.array(schemas.reminders),
  expenses: z.array(schemas.expenses),
  shopping: z.array(schemas.shopping),
  activity: z.array(schemas.activity),
  prefs: prefsSchema,
});

export const emptyWorkspace: Workspace = {
  reminders: [], expenses: [], shopping: [], activity: [],
  prefs: { theme: "dark", locale: "en", adConsent: "unset", budget: 0, budgetCurrency: "EUR" },
};

export function updateCollection<C extends Collection>(workspace: Workspace, collection: C, id: string, item: RecordFor<C> | null): Workspace {
  const records = workspace[collection] as RecordFor<C>[];
  const remaining = records.filter((record) => record.id !== id);
  return { ...workspace, [collection]: item ? [item, ...remaining] : remaining };
}
