import { describe, expect, it } from "vitest";
import { conversationToMessages, extractMessagesInOrder } from "../src/format/messages.js";
import type { ChatgptConversation } from "../src/chatgpt/types.js";

function fixture(): ChatgptConversation {
  return {
    id: "conv-1",
    mapping: {
      root: { parent: null, children: ["user"] },
      user: {
        parent: "root",
        children: ["assistant"],
        message: {
          id: "m1",
          author: { role: "user" },
          create_time: 1893456000,
          content: { content_type: "text", parts: ["Hello"] }
        }
      },
      assistant: {
        parent: "user",
        children: ["hidden"],
        message: {
          id: "m2",
          author: { role: "assistant" },
          content: { content_type: "code", text: "console.log('hi')" }
        }
      },
      hidden: {
        parent: "assistant",
        children: ["tool"],
        message: {
          id: "m3",
          author: { role: "assistant" },
          metadata: { is_visually_hidden_from_conversation: true },
          content: { content_type: "text", parts: ["hidden"] }
        }
      },
      tool: {
        parent: "hidden",
        children: [],
        message: {
          id: "m4",
          author: { role: "tool", name: "browser" },
          content: { content_type: "text", parts: ["result"] }
        }
      }
    }
  };
}

describe("conversationToMessages", () => {
  it("traverses the mapping in visible order", () => {
    expect(extractMessagesInOrder(fixture()).map((message) => message.id)).toEqual(["m1", "m2", "m3", "m4"]);
    expect(conversationToMessages(fixture()).map((message) => message.id)).toEqual(["m1", "m2", "m4"]);
  });

  it("normalizes roles and content", () => {
    const messages = conversationToMessages(fixture());
    expect(messages[0]).toMatchObject({ role: "user", content: "Hello", create_time: "2030-01-01T00:00:00.000Z" });
    expect(messages[1].content).toContain("```");
    expect(messages[2].content).toContain("Tool (browser)");
  });
});

