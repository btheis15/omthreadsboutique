import { bad, chatApi, str, UUID } from "@/lib/chat-proxy";

export async function GET(req: Request) {
  const u = new URL(req.url).searchParams;
  const visitorId = str(u.get("visitorId"), 64);
  const conversationId = str(u.get("conversationId"), 64);
  const after = str(u.get("after"), 12) || "0";
  if (!UUID.test(visitorId) || !conversationId || (!UUID.test(conversationId) && !/^\d+$/.test(conversationId)) || !/^\d+$/.test(after)) return bad("Bad request.");
  const q = new URLSearchParams({ visitorId, conversationId, after });
  // The shopper's current path (no query or hash), so the owner sees which page they are on.
  const page = str(u.get("page"), 200).split(/[?#]/)[0];
  if (page.startsWith("/") && !page.startsWith("//")) q.set("page", page);
  return chatApi(`/api/chat/poll?${q}`, req);
}
