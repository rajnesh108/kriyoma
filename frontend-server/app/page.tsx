import { Dashboard } from "../components/Dashboard";
import { loadEnvironment } from "../lib/api";

export const dynamic = "force-dynamic";

export default async function Page() {
  const environment = await loadEnvironment();
  return <Dashboard initial={environment} />;
}
