import type { Metadata } from "next";
import { moduleMeta } from "@/content/curriculum";
import { ProgressView } from "@/components/dashboard/progress-view";

export const metadata: Metadata = { title: "Progress" };

export default function ProgressPage() {
  return <ProgressView metas={moduleMeta()} />;
}
