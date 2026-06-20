import { ChatgptMcpError } from "../context/errors.js";

export interface ParsedChatgptUrl {
  conversationId: string;
  sourceUrl: string;
}

const SUPPORTED_HOSTS = new Set(["chatgpt.com", "chat.openai.com"]);

export function parseChatgptConversationUrl(input: string): ParsedChatgptUrl {
  let parsed: URL;
  try {
    parsed = new URL(input);
  } catch {
    throw new ChatgptMcpError("UNSUPPORTED_URL", "URL must be a valid ChatGPT private conversation URL.");
  }

  if (!SUPPORTED_HOSTS.has(parsed.hostname)) {
    throw new ChatgptMcpError("UNSUPPORTED_URL", "Only chatgpt.com and chat.openai.com private conversation URLs are supported.");
  }

  const segments = parsed.pathname.split("/").filter(Boolean);
  if (segments.length < 2 || segments[0] !== "c") {
    throw new ChatgptMcpError("UNSUPPORTED_URL", "Only private ChatGPT /c/{conversation_id} URLs are supported.");
  }

  const conversationId = segments[1];
  if (!conversationId) {
    throw new ChatgptMcpError("UNSUPPORTED_URL", "ChatGPT conversation URL is missing a conversation id.");
  }

  return {
    conversationId,
    sourceUrl: `${parsed.origin}/c/${conversationId}`
  };
}

