import type { ChatgptConversation, NormalizedMessage } from "../chatgpt/types.js";
import { conversationToMessages, formatDate } from "./messages.js";

export function conversationToMarkdown(conversation: ChatgptConversation): string {
  const lines: string[] = [];
  const id = conversation.id || conversation.conversation_id || "unknown";
  const title = conversation.title || "Untitled";

  lines.push("---");
  lines.push(`title: "${escapeYaml(title)}"`);
  lines.push(`id: ${id}`);
  lines.push(`create_time: ${formatDate(conversation.create_time) || "unknown"}`);
  lines.push(`update_time: ${formatDate(conversation.update_time) || "unknown"}`);
  if (conversation.model) lines.push(`model: ${conversation.model}`);
  if (conversation.gizmo_id) lines.push(`project_id: ${conversation.gizmo_id}`);
  lines.push("---");
  lines.push("");
  lines.push(`# ${title}`);
  lines.push("");

  for (const message of conversationToMessages(conversation)) {
    appendMessage(lines, message);
  }

  return lines.join("\n").trimEnd() + "\n";
}

function appendMessage(lines: string[], message: NormalizedMessage): void {
  const label = roleLabel(message);
  lines.push(`## ${label}`);
  lines.push("");
  lines.push(message.content);
  lines.push("");
}

function roleLabel(message: NormalizedMessage): string {
  if (message.role === "tool") return message.name ? `Tool (${message.name})` : "Tool";
  return message.role.charAt(0).toUpperCase() + message.role.slice(1);
}

function escapeYaml(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, " ");
}

