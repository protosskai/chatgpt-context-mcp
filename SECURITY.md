# Security Policy

## Reporting a Vulnerability

Please report security issues privately to the repository maintainer. Do not include bearer tokens, private conversation URLs, cached conversation data, or other secrets in public issues.

If a private reporting channel has not yet been configured for the public repository, open a minimal public issue stating that you have a security report and ask for a private contact path.

## Credential Handling

`CHATGPT_BEARER_TOKEN` is a sensitive temporary credential. Treat it like a password.

This project:

- Reads bearer tokens from environment variables or a local fallback env file.
- Does not intentionally write bearer tokens to disk.
- Does not require tokens in CI.
- Does not need tokens for tests.

Do not commit:

- `.env` files
- `~/.config/chatgpt-context-mcp/env`
- Real bearer tokens
- Real private conversation URLs
- Cached conversation content

## Cache Risk

Imported conversations are cached as plaintext by default under:

```text
$HOME/.cache/chatgpt-context-mcp/
```

Cache files may contain private prompts, assistant replies, code, attachments references, and other sensitive content. Protect or delete this cache according to your own security requirements.

## Unofficial API Caveat

This project uses private, non-public ChatGPT web backend APIs. Those APIs may change, break, or behave unexpectedly. Users are responsible for understanding the privacy, compliance, and policy implications of using this tool.
