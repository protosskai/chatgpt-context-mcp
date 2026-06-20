# Agent Guide

This file is for Codex, Claude Code, and other coding agents working in this repository.

## Project Summary

`chatgpt-context-mcp` is a local stdio MCP server that imports private ChatGPT conversation context into MCP clients.

Supported URLs:

```text
https://chatgpt.com/c/{conversation_id}
https://chat.openai.com/c/{conversation_id}
```

Do not add support for shared links, ChatGPT Projects, bulk export, attachment downloads, or browser automation unless the user explicitly asks for a new design and approves it.

## Required Commands

Before finishing changes, run:

```bash
npm test
npm run typecheck
npm run build
```

For release-readiness checks, run:

```bash
npm run check
```

## Local MCP Setup

Build first:

```bash
npm install
npm run build
```

The built server entrypoint is:

```text
<repo-path>/dist/src/server.js
```

The recommended startup command for desktop MCP clients is:

```text
<repo-path>/scripts/start-mcp.sh
```

The wrapper uses this precedence:

1. Existing process environment variables.
2. Fallback values from `$HOME/.config/chatgpt-context-mcp/env`.

Create the fallback file:

```bash
mkdir -p "$HOME/.config/chatgpt-context-mcp"
chmod 700 "$HOME/.config/chatgpt-context-mcp"
cat > "$HOME/.config/chatgpt-context-mcp/env" <<'EOF'
export CHATGPT_BEARER_TOKEN="<chatgpt-bearer-token>"
export CHATGPT_ACCOUNT_ID=""
EOF
chmod 600 "$HOME/.config/chatgpt-context-mcp/env"
```

Do not commit token files or real bearer tokens.

## Codex Config Example

```toml
[mcp_servers.chatgpt_context]
command = "<repo-path>/scripts/start-mcp.sh"
args = []
env_vars = ["CHATGPT_BEARER_TOKEN", "CHATGPT_ACCOUNT_ID", "CHATGPT_CODEX_MCP_CACHE_DIR", "CHATGPT_CODEX_MCP_ENV_FILE"]
startup_timeout_sec = 10
tool_timeout_sec = 120
default_tools_approval_mode = "auto"
```

## Claude Code Config Example

```json
{
  "mcpServers": {
    "chatgpt_context": {
      "command": "<repo-path>/scripts/start-mcp.sh",
      "args": [],
      "env": {
        "CHATGPT_CODEX_MCP_ENV_FILE": "$HOME/.config/chatgpt-context-mcp/env"
      }
    }
  }
}
```

## MCP Tools

- `import_chatgpt_url`: Use this first when a user gives a private ChatGPT conversation URL. It refreshes remote content by default.
- `get_chatgpt_context`: Cache-only read. It may be stale.
- `list_chatgpt_imports`: Lists cached imports.
- `verify_chatgpt_auth`: Checks token and lightweight backend access.

## Security Rules

- Never print, log, commit, or echo bearer tokens.
- Do not include real private conversation IDs in examples or tests.
- Cache is plaintext and may contain sensitive content.
- Keep examples generic.
- This project uses unofficial private ChatGPT web backend APIs; preserve the disclaimer in public docs.

## Repository Conventions

- Keep implementation small and focused.
- Prefer tests with mocked `fetch`; CI must not require real ChatGPT credentials.
- If changing cache paths or env variable behavior, update README, README.zh-CN.md, and tests.
- If adding a new MCP tool, document it in both READMEs and add protocol-level tests.
