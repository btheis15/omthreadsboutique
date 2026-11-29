import { bad, chatApi, str, UUID } from "@/lib/chat-proxy";

export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const visitorId = str(b?.visitorId, 64);
  const conversationId = str(b?.conversationId, 64);
  const email = str(b?.email, 120);
  const name = str(b?.name, 80);
  if (!UUID.test(visitorId) || !conversationId || (!UUID.test(conversationId) && !/^\d+$/.test(conversationId))) return bad("Bad request.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad("Please check your email address.");
  return chatApi("/api/chat/email", req, { method: "POST", body: { visitorId, conversationId, email, ...(name && { name }) } });
}
