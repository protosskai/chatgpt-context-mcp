# Contributing

Thanks for helping improve ChatGPT Context MCP.

## Scope

The current scope is a local stdio MCP server for private ChatGPT conversation URLs:

```text
https://chatgpt.com/c/{conversation_id}
https://chat.openai.com/c/{conversation_id}
```

Before adding larger features such as shared link support, ChatGPT Projects, attachment downloads, or new credential providers, open an issue to discuss the design.

## Local Setup

```bash
npm install
npm run build
```

## Required Checks

Run before opening a PR:

```bash
npm test
npm run typecheck
npm run build
npm run check
```

Tests must not require a real ChatGPT token or real network access to ChatGPT.

## Development Notes

- Use mocked `fetch` for API behavior tests.
- Keep examples free of real tokens, personal emails, and private conversation IDs.
- Update both `README.md` and `README.zh-CN.md` for user-facing behavior changes.
- Update `AGENTS.md` when agent setup or workflow changes.
- Preserve the unofficial API disclaimer.

## Pull Requests

PRs should include:

- A short summary.
- Test results.
- Documentation updates when behavior changes.
- Security/privacy notes for credential, cache, or API changes.
