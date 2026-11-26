import type { Metadata } from "next";
import { Profile } from "@/components/profile";

export const metadata: Metadata = { title: "Profile", robots: { index: false } };

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ auth?: string }> }) {
  return <Profile authFailed={(await searchParams).auth === "failed"} />;
}
