import { redirect } from "next/navigation";
import { Dashboard } from "../../../components/Dashboard";
import { isAdmin } from "../../../lib/auth";
import { loadEnvironment } from "../../../lib/api";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  if (!(await isAdmin())) redirect("/admin");
  const environment = await loadEnvironment();
  return <Dashboard initial={environment} />;
}
