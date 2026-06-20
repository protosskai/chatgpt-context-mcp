import { describe, expect, it } from "vitest";
import { packJson, packMarkdown, packMessages } from "../src/context/pack.js";

describe("context packing", () => {
  it("leaves small markdown unchanged", () => {
    expect(packMarkdown("hello", 10)).toEqual({ content: "hello", truncated: false, char_count: 5 });
  });

  it("truncates markdown and includes cache hints", () => {
    const result = packMarkdown("a".repeat(100), 60, { markdown_path: "/tmp/conversation.md" });
    expect(result.truncated).toBe(true);
    expect(result.char_count).toBe(100);
    expect(result.content).toContain("/tmp/conversation.md");
  });

  it("packs newest messages within budget", () => {
    const result = packMessages([
      { role: "user", content: "old".repeat(20) },
      { role: "assistant", content: "new" }
    ], 80);
    expect(result.truncated).toBe(true);
    expect(result.content).toEqual([{ role: "assistant", content: "new" }]);
  });

  it("truncates json strings", () => {
    const result = packJson({ value: "a".repeat(100) }, 50, { json_path: "/tmp/conversation.json" });
    expect(result.truncated).toBe(true);
    expect(result.content).toContain("/tmp/conversation.json");
  });
});

