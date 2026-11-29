import { bad, chatApi, str, UUID } from "@/lib/chat-proxy";

export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const visitorId = str(b?.visitorId, 64);
  const conversationId = str(b?.conversationId, 64);
  if (!UUID.test(visitorId) || !conversationId || (!UUID.test(conversationId) && !/^\d+$/.test(conversationId))) return bad("Bad request.");
  return chatApi("/api/chat/typing", req, { method: "POST", body: { visitorId, conversationId } });
}
