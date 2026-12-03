import { Dashboard } from "@/components/dashboard/dashboard";
import { PHASES, moduleMeta } from "@/content/curriculum";

export default function HomePage() {
  return <Dashboard metas={moduleMeta()} phases={PHASES} />;
}
