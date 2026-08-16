import type { ChatGPTUser } from "@/app/chatgpt-auth";
import { getChatGPTUser } from "@/app/chatgpt-auth";

export function isAdminUser(user: ChatGPTUser) {
  const emails = (process.env.ADMIN_EMAILS || "").split(",").map((value) => value.trim().toLowerCase()).filter(Boolean);
  const ids = (process.env.ADMIN_USER_IDS || "").split(",").map((value) => value.trim()).filter(Boolean);
  return emails.includes(user.email.toLowerCase()) || ids.includes(user.userId);
}

export async function getAdminUser() {
  const user = await getChatGPTUser();
  return user && isAdminUser(user) ? user : null;
}
