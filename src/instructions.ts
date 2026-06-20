export const SERVER_INSTRUCTIONS =
  "Use this server when the user provides a private ChatGPT conversation URL like https://chatgpt.com/c/{id}. Call import_chatgpt_url first so remote content is refreshed by default. Do not ask the user to paste bearer tokens into the chat, and never expose tokens in tool output. If content is truncated, call get_chatgpt_context with a higher max_chars or read the cache path when local filesystem access is available. get_chatgpt_context and resources are cache-only and may not reflect new remote messages.";

