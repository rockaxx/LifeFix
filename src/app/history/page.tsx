import type { Metadata } from "next";
import { History } from "@/components/history";

export const metadata: Metadata = { title: "History", robots: { index: false } };

export default function HistoryPage() {
  return <History />;
}
