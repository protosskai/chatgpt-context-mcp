import type { NormalizedMessage } from "../chatgpt/types.js";

export interface CachePathInfo {
  json_path?: string;
  markdown_path?: string;
  messages_path?: string;
  metadata_path?: string;
}

export interface PackResult<T = string | NormalizedMessage[] | object> {
  content: T;
  truncated: boolean;
  char_count: number;
}

export function packMarkdown(markdown: string, maxChars = 30000, cache?: CachePathInfo): PackResult<string> {
  if (markdown.length <= maxChars) {
    return { content: markdown, truncated: false, char_count: markdown.length };
  }

  const header = [
    "[Content truncated. Full cached artifacts are available locally.]",
    cache?.markdown_path ? `Markdown: ${cache.markdown_path}` : undefined,
    cache?.json_path ? `JSON: ${cache.json_path}` : undefined,
    ""
  ].filter(Boolean).join("\n");

  const budget = Math.max(0, maxChars - header.length - 20);
  const tail = markdown.slice(-budget);
  const content = `${header}\n...\n${tail}`;
  return { content, truncated: true, char_count: markdown.length };
}

export function packMessages(messages: NormalizedMessage[], maxChars = 30000): PackResult<NormalizedMessage[]> {
  const serializedLength = JSON.stringify(messages).length;
  if (serializedLength <= maxChars) {
    return { content: messages, truncated: false, char_count: serializedLength };
  }

  const selected: NormalizedMessage[] = [];
  let used = 2;
  for (let i = messages.length - 1; i >= 0; i--) {
    const next = messages[i];
    const cost = JSON.stringify(next).length + 1;
    if (selected.length > 0 && used + cost > maxChars) break;
    if (selected.length === 0 || used + cost <= maxChars) {
      selected.unshift(next);
      used += cost;
    }
  }

  return { content: selected, truncated: true, char_count: serializedLength };
}

export function packJson(value: object, maxChars = 30000, cache?: CachePathInfo): PackResult<string> {
  const json = JSON.stringify(value, null, 2);
  if (json.length <= maxChars) {
    return { content: json, truncated: false, char_count: json.length };
  }
  const header = cache?.json_path ? `[JSON truncated. Full JSON: ${cache.json_path}]\n` : "[JSON truncated.]\n";
  const budget = Math.max(0, maxChars - header.length);
  return { content: header + json.slice(0, budget), truncated: true, char_count: json.length };
}

