import { fetchConversation, conversationContentHash, type ChatgptClientOptions } from "../chatgpt/client.js";
import type { ChatgptConversation } from "../chatgpt/types.js";
import { parseChatgptConversationUrl } from "../chatgpt/url.js";
import { conversationToMarkdown } from "../format/markdown.js";
import { conversationToMessages } from "../format/messages.js";
import { formatDate } from "../format/messages.js";
import { packJson, packMarkdown, packMessages } from "../context/pack.js";
import { ChatgptMcpError } from "../context/errors.js";
import { getConversationCachePaths } from "../cache/paths.js";
import { readConversationArtifacts, readMetadata, writeConversationArtifacts, type ConversationMetadata } from "../cache/store.js";
import { updateCacheIndex } from "../cache/index.js";

export type ContextFormat = "markdown" | "messages" | "json";
export type CachePolicy = "refresh" | "cache_only";

export interface ImportChatgptUrlInput {
  url: string;
  format?: ContextFormat;
  max_chars?: number;
  cache_policy?: CachePolicy;
  cacheRoot?: string;
  clientOptions?: ChatgptClientOptions;
}

export interface Freshness {
  source: "remote" | "cache";
  checked_remote: boolean;
  changed: boolean | null;
  fetched_at?: string;
  remote_update_time?: string;
  warning?: string;
}

export interface ToolResult {
  conversation_id: string;
  title: string;
  source_url: string;
  cached: boolean;
  refreshed: boolean;
  format: ContextFormat;
  truncated: boolean;
  char_count: number;
  cache: {
    json_path: string;
    markdown_path: string;
    messages_path: string;
    metadata_path: string;
  };
  freshness: Freshness;
  content: string | object;
}

export async function importChatgptUrl(input: ImportChatgptUrlInput): Promise<ToolResult> {
  const parsed = parseChatgptConversationUrl(input.url);
  const format = input.format ?? "markdown";
  const maxChars = input.max_chars ?? 30000;
  const cachePolicy = input.cache_policy ?? "refresh";

  if (cachePolicy === "cache_only") {
    return readCachedResult(parsed.conversationId, parsed.sourceUrl, format, maxChars, input.cacheRoot);
  }

  try {
    const conversation = await fetchConversation(parsed.conversationId, input.clientOptions);
    return writeAndPackRemoteConversation({
      conversation,
      conversationId: parsed.conversationId,
      sourceUrl: parsed.sourceUrl,
      format,
      maxChars,
      cacheRoot: input.cacheRoot
    });
  } catch (error) {
    const metadata = await readMetadata(parsed.conversationId, input.cacheRoot);
    if (metadata && error instanceof ChatgptMcpError) {
      const paths = getConversationCachePaths(parsed.conversationId, input.cacheRoot);
      throw new ChatgptMcpError(error.error_code, error.message, {
        recoverable: error.recoverable,
        cache_available: true,
        cache: paths
      });
    }
    throw error;
  }
}

async function writeAndPackRemoteConversation(input: {
  conversation: ChatgptConversation;
  conversationId: string;
  sourceUrl: string;
  format: ContextFormat;
  maxChars: number;
  cacheRoot?: string;
}): Promise<ToolResult> {
  const fetchedAt = new Date().toISOString();
  const hash = conversationContentHash(input.conversation);
  const oldMetadata = await readMetadata(input.conversationId, input.cacheRoot);
  const changed = !oldMetadata || oldMetadata.content_hash !== hash;
  const paths = getConversationCachePaths(input.conversationId, input.cacheRoot);
  const title = input.conversation.title || "Untitled";
  const metadata: ConversationMetadata = {
    conversation_id: input.conversationId,
    source_url: input.sourceUrl,
    title,
    created_at: formatDate(input.conversation.create_time),
    remote_update_time: formatDate(input.conversation.update_time),
    fetched_at: fetchedAt,
    content_hash: hash,
    format_version: 1
  };

  let markdown: string;
  let messages;
  if (changed) {
    markdown = conversationToMarkdown(input.conversation);
    messages = conversationToMessages(input.conversation);
    await writeConversationArtifacts({ conversation: input.conversation, markdown, messages, metadata }, input.cacheRoot);
    await updateCacheIndex(metadata, input.cacheRoot);
  } else {
    try {
      const cached = await readConversationArtifacts(input.conversationId, input.cacheRoot);
      markdown = cached.markdown;
      messages = cached.messages;
    } catch {
      markdown = conversationToMarkdown(input.conversation);
      messages = conversationToMessages(input.conversation);
      await writeConversationArtifacts({ conversation: input.conversation, markdown, messages, metadata }, input.cacheRoot);
      await updateCacheIndex(metadata, input.cacheRoot);
    }
  }

  return packToolResult({
    conversationId: input.conversationId,
    sourceUrl: input.sourceUrl,
    title,
    format: input.format,
    maxChars: input.maxChars,
    paths,
    conversation: input.conversation,
    markdown,
    messages,
    cached: Boolean(oldMetadata),
    refreshed: true,
    freshness: {
      source: "remote",
      checked_remote: true,
      changed,
      fetched_at: fetchedAt,
      remote_update_time: metadata.remote_update_time
    }
  });
}

function readCachedResult(
  conversationId: string,
  sourceUrl: string,
  format: ContextFormat,
  maxChars: number,
  cacheRoot?: string
): Promise<ToolResult> {
  return readConversationArtifacts(conversationId, cacheRoot).then((cached) => {
    const paths = getConversationCachePaths(conversationId, cacheRoot);
    return packToolResult({
      conversationId,
      sourceUrl: cached.metadata.source_url || sourceUrl,
      title: cached.metadata.title,
      format,
      maxChars,
      paths,
      conversation: cached.conversation,
      markdown: cached.markdown,
      messages: cached.messages,
      cached: true,
      refreshed: false,
      freshness: {
        source: "cache",
        checked_remote: false,
        changed: null,
        fetched_at: cached.metadata.fetched_at,
        remote_update_time: cached.metadata.remote_update_time
      }
    });
  });
}

function packToolResult(input: {
  conversationId: string;
  sourceUrl: string;
  title: string;
  format: ContextFormat;
  maxChars: number;
  paths: ReturnType<typeof getConversationCachePaths>;
  conversation: ChatgptConversation;
  markdown: string;
  messages: ReturnType<typeof conversationToMessages>;
  cached: boolean;
  refreshed: boolean;
  freshness: Freshness;
}): ToolResult {
  const cache = {
    json_path: input.paths.json_path,
    markdown_path: input.paths.markdown_path,
    messages_path: input.paths.messages_path,
    metadata_path: input.paths.metadata_path
  };

  const packed =
    input.format === "messages"
      ? packMessages(input.messages, input.maxChars)
      : input.format === "json"
        ? packJson(input.conversation, input.maxChars, cache)
        : packMarkdown(input.markdown, input.maxChars, cache);

  return {
    conversation_id: input.conversationId,
    title: input.title,
    source_url: input.sourceUrl,
    cached: input.cached,
    refreshed: input.refreshed,
    format: input.format,
    truncated: packed.truncated,
    char_count: packed.char_count,
    cache,
    freshness: input.freshness,
    content: packed.content
  };
}
