import { createHash } from "node:crypto";
import type { ChatgptConversation } from "./types.js";
import { createApiHeaders, getTokenInfo } from "./auth.js";
import { ChatgptMcpError } from "../context/errors.js";

const API_BASE = "https://chatgpt.com/backend-api";

export interface ChatgptClientOptions {
  env?: NodeJS.ProcessEnv;
  fetchImpl?: typeof fetch;
}

export async function fetchConversation(conversationId: string, options: ChatgptClientOptions = {}): Promise<ChatgptConversation> {
  const env = options.env ?? process.env;
  const fetchImpl = options.fetchImpl ?? fetch;
  const tokenInfo = getTokenInfo(env);
  const response = await fetchImpl(`${API_BASE}/conversation/${encodeURIComponent(conversationId)}`, {
    headers: createApiHeaders(tokenInfo.token, tokenInfo.account_id)
  });

  if (response.status === 401 || response.status === 403) {
    throw new ChatgptMcpError("AUTH_FAILED", `ChatGPT authentication failed (${response.status}). Refresh CHATGPT_BEARER_TOKEN.`);
  }
  if (response.status === 404) {
    throw new ChatgptMcpError(
      "CONVERSATION_NOT_FOUND_OR_FORBIDDEN",
      `Conversation ${conversationId} was not found or is not accessible with the current token.`
    );
  }
  if (!response.ok) {
    throw new ChatgptMcpError("REMOTE_REQUEST_FAILED", `ChatGPT request failed (${response.status} ${response.statusText}).`);
  }

  return response.json() as Promise<ChatgptConversation>;
}

export async function verifyBackendAccess(options: ChatgptClientOptions = {}): Promise<boolean> {
  const env = options.env ?? process.env;
  const fetchImpl = options.fetchImpl ?? fetch;
  const tokenInfo = getTokenInfo(env);
  const response = await fetchImpl(`${API_BASE}/conversations?limit=1&offset=0&order=updated`, {
    headers: createApiHeaders(tokenInfo.token, tokenInfo.account_id)
  });
  if (response.status === 401 || response.status === 403) {
    throw new ChatgptMcpError("AUTH_FAILED", `ChatGPT authentication failed (${response.status}). Refresh CHATGPT_BEARER_TOKEN.`);
  }
  return response.ok;
}

export function contentHash(value: unknown): string {
  return `sha256:${createHash("sha256").update(stableStringify(value)).digest("hex")}`;
}

export function conversationContentHash(conversation: ChatgptConversation): string {
  return contentHash({
    id: conversation.id,
    conversation_id: conversation.conversation_id,
    title: conversation.title,
    create_time: conversation.create_time,
    update_time: conversation.update_time,
    model: conversation.model,
    gizmo_id: conversation.gizmo_id,
    mapping: conversation.mapping
  });
}

export function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  const object = value as Record<string, unknown>;
  return `{${Object.keys(object)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${stableStringify(object[key])}`)
    .join(",")}}`;
}
