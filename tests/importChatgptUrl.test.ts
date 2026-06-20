import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { importChatgptUrl } from "../src/tools/importChatgptUrl.js";
import type { ChatgptConversation } from "../src/chatgpt/types.js";

let tmp: string;

beforeEach(async () => {
  tmp = await fs.mkdtemp(path.join(os.tmpdir(), "chatgpt-import-"));
});

afterEach(async () => {
  await fs.rm(tmp, { recursive: true, force: true });
});

function makeJwt(): string {
  const header = Buffer.from(JSON.stringify({ alg: "none" })).toString("base64url");
  const body = Buffer.from(JSON.stringify({ exp: 1893456000 })).toString("base64url");
  return `${header}.${body}.sig`;
}

function conversation(title = "Title", answer = "Answer"): ChatgptConversation {
  return {
    id: "conv-1",
    title,
    create_time: 1893456000,
    update_time: 1893456060,
    mapping: {
      root: { parent: null, children: ["u"] },
      u: {
        parent: "root",
        children: ["a"],
        message: { id: "u", author: { role: "user" }, content: { content_type: "text", parts: ["Question"] } }
      },
      a: {
        parent: "u",
        children: [],
        message: { id: "a", author: { role: "assistant" }, content: { content_type: "text", parts: [answer] } }
      }
    }
  };
}

function mockFetch(body: unknown, status = 200) {
  return vi.fn(async () => ({
    ok: status >= 200 && status < 300,
    status,
    statusText: status === 200 ? "OK" : "Error",
    json: async () => body
  })) as unknown as typeof fetch;
}

describe("importChatgptUrl", () => {
  it("fetches remote conversation, writes cache, and returns markdown", async () => {
    const result = await importChatgptUrl({
      url: "https://chatgpt.com/c/conv-1",
      cacheRoot: tmp,
      clientOptions: { env: { CHATGPT_BEARER_TOKEN: makeJwt() }, fetchImpl: mockFetch(conversation()) }
    });

    expect(result.refreshed).toBe(true);
    expect(result.freshness.changed).toBe(true);
    expect(String(result.content)).toContain("Answer");
    await expect(fs.stat(result.cache.markdown_path)).resolves.toBeTruthy();
  });

  it("returns changed false when remote hash is unchanged", async () => {
    const fetchImpl = mockFetch(conversation());
    await importChatgptUrl({
      url: "https://chatgpt.com/c/conv-1",
      cacheRoot: tmp,
      clientOptions: { env: { CHATGPT_BEARER_TOKEN: makeJwt() }, fetchImpl }
    });
    const second = await importChatgptUrl({
      url: "https://chatgpt.com/c/conv-1",
      cacheRoot: tmp,
      clientOptions: { env: { CHATGPT_BEARER_TOKEN: makeJwt() }, fetchImpl }
    });
    expect(second.freshness.changed).toBe(false);
  });

  it("ignores unstable top-level safe_urls when comparing content", async () => {
    await importChatgptUrl({
      url: "https://chatgpt.com/c/conv-1",
      cacheRoot: tmp,
      clientOptions: {
        env: { CHATGPT_BEARER_TOKEN: makeJwt() },
        fetchImpl: mockFetch({ ...conversation(), safe_urls: ["a"] })
      }
    });
    const second = await importChatgptUrl({
      url: "https://chatgpt.com/c/conv-1",
      cacheRoot: tmp,
      clientOptions: {
        env: { CHATGPT_BEARER_TOKEN: makeJwt() },
        fetchImpl: mockFetch({ ...conversation(), safe_urls: ["b"] })
      }
    });
    expect(second.freshness.changed).toBe(false);
  });

  it("updates cache when remote content changes", async () => {
    await importChatgptUrl({
      url: "https://chatgpt.com/c/conv-1",
      cacheRoot: tmp,
      clientOptions: { env: { CHATGPT_BEARER_TOKEN: makeJwt() }, fetchImpl: mockFetch(conversation("Title", "Old")) }
    });
    const second = await importChatgptUrl({
      url: "https://chatgpt.com/c/conv-1",
      cacheRoot: tmp,
      clientOptions: { env: { CHATGPT_BEARER_TOKEN: makeJwt() }, fetchImpl: mockFetch(conversation("Title", "New")) }
    });
    expect(second.freshness.changed).toBe(true);
    expect(second.content).toContain("New");
  });

  it("cache_only reads cache and does not call fetch", async () => {
    await importChatgptUrl({
      url: "https://chatgpt.com/c/conv-1",
      cacheRoot: tmp,
      clientOptions: { env: { CHATGPT_BEARER_TOKEN: makeJwt() }, fetchImpl: mockFetch(conversation()) }
    });
    const fetchImpl = mockFetch(conversation(), 500);
    const cached = await importChatgptUrl({
      url: "https://chatgpt.com/c/conv-1",
      cacheRoot: tmp,
      cache_policy: "cache_only",
      clientOptions: { env: {}, fetchImpl }
    });
    expect(cached.freshness.checked_remote).toBe(false);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("auth failure with cache reports cache_available", async () => {
    await importChatgptUrl({
      url: "https://chatgpt.com/c/conv-1",
      cacheRoot: tmp,
      clientOptions: { env: { CHATGPT_BEARER_TOKEN: makeJwt() }, fetchImpl: mockFetch(conversation()) }
    });
    await expect(
      importChatgptUrl({
        url: "https://chatgpt.com/c/conv-1",
        cacheRoot: tmp,
        clientOptions: { env: {}, fetchImpl: mockFetch(conversation()) }
      })
    ).rejects.toMatchObject({ error_code: "AUTH_TOKEN_MISSING", cache_available: true });
  });
});
