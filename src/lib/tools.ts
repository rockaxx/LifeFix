export const toolIds = [
  "assistant", "cooking", "repairs", "shopping", "reminders", "bills", "scam",
  "contracts", "expenses", "documents", "communication", "translate", "calculators",
] as const;

export type ToolId = typeof toolIds[number];

type ToolDefinition = {
  id: ToolId;
  path: `/tools/${ToolId}`;
  title: string;
  description: string;
  color: string;
  category: "everyday" | "documents" | "money";
  prompt?: string;
  placeholder?: string;
};

function tool(id: ToolId, definition: Omit<ToolDefinition, "id" | "path">): ToolDefinition {
  return { id, path: `/tools/${id}`, ...definition };
}

export const catalog = [
  tool("assistant", { title: "AI Assistant", description: "Get answers and practical next steps.", color: "violet", category: "everyday", placeholder: "Describe what you need help with…", prompt: "Give a clear, practical answer with ordered next steps. Ask for missing details when necessary." }),
  tool("cooking", { title: "Smart Cooking", description: "Find recipes with what you have.", color: "green", category: "everyday", placeholder: "List your ingredients or add a photo…", prompt: "Identify visible ingredients with uncertainty, suggest two recipes with preparation time, missing ingredients, quantities and safe cooking steps. Account for stated allergies." }),
  tool("repairs", { title: "Repair Assistant", description: "Troubleshoot things around the home.", color: "orange", category: "everyday", placeholder: "What is broken? Include the model if you know it…", prompt: "Identify likely faults and low-risk visual checks. For electricity, gas, pressure, structural damage or hazardous equipment, advise isolation where safe and professional service. Avoid dangerous procedures." }),
  tool("shopping", { title: "PriceRadar", description: "Look up products and compare prices.", color: "blue", category: "money" }),
  tool("reminders", { title: "NeverForget", description: "Stay ahead of important deadlines.", color: "pink", category: "everyday" }),
  tool("bills", { title: "Bill Scanner", description: "Understand amounts and due dates.", color: "blue", category: "documents", placeholder: "Add a bill or paste the relevant text…", prompt: "Extract the issuer, amount, currency, due date, and what the charges mean. Use data keys issuer, amount, currency, due_date. Use YYYY-MM-DD only when the date is clear. Never infer payment details." }),
  tool("scam", { title: "Scam Protection", description: "Spot red flags in messages and links.", color: "violet", category: "documents", placeholder: "Paste a suspicious message or link…", prompt: "Assess possible scam indicators and recommend defensive next steps. Never visit or resolve links or claim a link is safe. Never request credentials. Give a risk estimate and explain uncertainty." }),
  tool("contracts", { title: "Contract Analyzer", description: "See important clauses in plain language.", color: "cyan", category: "documents", placeholder: "Paste a clause or attach your contract…", prompt: "Summarize obligations, fees, cancellation and important terms. Distinguish quoted facts from interpretation. Give informational questions to ask a qualified adviser and avoid legal conclusions." }),
  tool("expenses", { title: "Expense Tracker", description: "Record receipts and see your spending.", color: "yellow", category: "money" }),
  tool("documents", { title: "Document Assistant", description: "Make sense of formal letters.", color: "blue", category: "documents", placeholder: "Attach the document or paste its text…", prompt: "Summarize official correspondence, actions and explicit deadlines. Use the data key due_date in YYYY-MM-DD when clear. Avoid legal conclusions and mention uncertainties." }),
  tool("communication", { title: "Communication Assistant", description: "Find the right words for a reply.", color: "pink", category: "everyday", placeholder: "Paste the conversation and describe your desired reply…", prompt: "Draft a concise response in the requested tone, with one alternative. Keep personal details minimal." }),
  tool("translate", { title: "Smart Translator", description: "Translate text, images and documents.", color: "cyan", category: "everyday", placeholder: "Paste text or add a photo to translate…", prompt: "Select this category when the user wants text, a photo or a document translated." }),
  tool("calculators", { title: "Everyday Calculators", description: "Work out discounts, costs and more.", color: "slate", category: "money" }),
] satisfies ToolDefinition[];

export const quickTools: ToolId[] = ["documents", "repairs", "expenses", "cooking", "scam", "reminders", "shopping", "translate", "calculators"];

export function findTool(id: string): ToolDefinition | undefined {
  return catalog.find((entry) => entry.id === id);
}

export function isAiTool(id: string): id is ToolId {
  return Boolean(findTool(id)?.prompt) || id === "expenses" || id === "reminders" || id === "shopping";
}
