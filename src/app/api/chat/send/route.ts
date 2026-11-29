import { bad, chatApi, str, UUID } from "@/lib/chat-proxy";

export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const visitorId = str(b?.visitorId, 64);
  const conversationId = str(b?.conversationId, 64);
  const text = str(b?.text, 2000);
  if (!UUID.test(visitorId) || (conversationId && !UUID.test(conversationId) && !/^\d+$/.test(conversationId))) return bad("Bad request.");
  if (!text) return bad("Please type a message.");
  const name = str(b?.name, 80);
  const email = str(b?.email, 120);
  const page = str(b?.page, 200);
  // Bot trap: a hidden field no person fills in. Passed on untouched; the server answers normally and stores nothing.
  const website = str(b?.website, 200);
  return chatApi("/api/chat/send", req, {
    method: "POST",
    body: { visitorId, text, ...(conversationId && { conversationId }), ...(name && { name }), ...(email && { email }), ...(page && { page }), ...(website && { website }) },
  });
}
