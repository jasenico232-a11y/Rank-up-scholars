import type { Metadata } from "next";
import { Ranks } from "@/features/ranks/Ranks";

export const metadata: Metadata = { title: "Ranks" };

export default function RanksPage() {
  return <Ranks />;
}
