import {
  Calculator, CalendarDays, CookingPot, FileText, HandCoins, Languages, Landmark,
  MessageCircle, ReceiptText, ScanLine, ShieldCheck, ShoppingCart, Sparkles, Wrench,
} from "lucide-react";
import type { ToolId } from "@/lib/tools";

const icons = {
  assistant: Sparkles,
  cooking: CookingPot,
  repairs: Wrench,
  shopping: ShoppingCart,
  reminders: CalendarDays,
  bills: FileText,
  scam: ShieldCheck,
  contracts: FileText,
  expenses: HandCoins,
  documents: Landmark,
  communication: MessageCircle,
  translate: Languages,
  calculators: Calculator,
  receipt: ReceiptText,
  scan: ScanLine,
};

export function ToolIcon({ id, size = 22, className }: { id: ToolId | "scan" | "receipt"; size?: number; className?: string }) {
  const Icon = icons[id];
  return <Icon size={size} strokeWidth={1.8} className={className} aria-hidden="true" />;
}
