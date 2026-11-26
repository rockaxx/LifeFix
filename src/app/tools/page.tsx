import type { Metadata } from "next";
import { ToolCatalog } from "@/components/tool-catalog";

export const metadata: Metadata = {
  title: "All tools", description: "Explore LifeFix tools for cooking, repairs, reminders, documents, shopping and more.",
  alternates: { canonical: "/tools" },
};

export default function ToolsPage() {
  return <ToolCatalog />;
}
