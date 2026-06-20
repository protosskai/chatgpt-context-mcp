import { describe, expect, it } from "vitest";
import { SERVER_INSTRUCTIONS } from "../src/instructions.js";
import { createServer } from "../src/server.js";

describe("MCP server", () => {
  it("has self-contained instructions", () => {
    expect(SERVER_INSTRUCTIONS.slice(0, 512)).toContain("import_chatgpt_url");
    expect(SERVER_INSTRUCTIONS).toContain("resources are cache-only");
  });

  it("creates a server with registered tools and resources", () => {
    const server = createServer();
    expect(server).toBeTruthy();
    expect(server.server).toBeTruthy();
  });
});

