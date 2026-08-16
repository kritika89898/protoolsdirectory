import resourceData from "@/data/resources.json";
import { chatGPTSignOutPath, requireChatGPTUser } from "@/app/chatgpt-auth";
import { isAdminUser } from "./auth";
import AdminDashboard from "./AdminDashboard";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await requireChatGPTUser("/admin");
  if (!isAdminUser(user)) return <main className="admin-page"><section className="access-denied"><p className="eyebrow">Restricted area</p><h1>Administrator access required.</h1><p>You are signed in as {user.email}, but this account is not on the administrator allowlist.</p><a className="outline-button" href={chatGPTSignOutPath("/admin")}>Use another account</a><a className="back-link" href="/">← Return to directory</a></section></main>;
  const categories = [...new Set(resourceData.flatMap((resource) => resource.categories))].sort();
  return <AdminDashboard user={{ name: user.displayName, email: user.email }} categories={categories} signOutPath={chatGPTSignOutPath("/")} />;
}
