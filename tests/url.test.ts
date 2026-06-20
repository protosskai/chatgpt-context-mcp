import { describe, expect, it } from "vitest";
import { ChatgptMcpError } from "../src/context/errors.js";
import { parseChatgptConversationUrl } from "../src/chatgpt/url.js";

describe("parseChatgptConversationUrl", () => {
  it("accepts chatgpt.com private conversation URLs", () => {
    expect(parseChatgptConversationUrl("https://chatgpt.com/c/abc123")).toEqual({
      conversationId: "abc123",
      sourceUrl: "https://chatgpt.com/c/abc123"
    });
  });

  it("accepts legacy chat.openai.com private conversation URLs", () => {
    expect(parseChatgptConversationUrl("https://chat.openai.com/c/abc123?model=gpt")).toEqual({
      conversationId: "abc123",
      sourceUrl: "https://chat.openai.com/c/abc123"
    });
  });

  it("rejects shared links", () => {
    expect(() => parseChatgptConversationUrl("https://chatgpt.com/share/abc123")).toThrow(ChatgptMcpError);
    expect(() => parseChatgptConversationUrl("https://chatgpt.com/share/abc123")).toThrow(/\/c\/\{conversation_id\}/);
  });

  it("rejects non-ChatGPT domains", () => {
    expect(() => parseChatgptConversationUrl("https://example.com/c/abc123")).toThrow(ChatgptMcpError);
  });
});

