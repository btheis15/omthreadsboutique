import { chatApi } from "@/lib/chat-proxy";

export async function GET(req: Request) {
  return chatApi("/api/chat/status", req);
}
