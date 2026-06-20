# ChatGPT Context MCP

[English](./README.md)

一个本地 stdio MCP 服务器，用于把 ChatGPT 私有会话链接中的上下文导入 Codex、Claude Code 和其他 MCP 客户端。

## 免责声明

本项目是非官方项目，不由 OpenAI 维护、背书或提供支持。

本工具使用 ChatGPT 网页端的私有、非公开 backend API。相关行为来自对网页流量的技术分析，接口可能随时变化、失效或返回不完整数据。本项目仅用于技术研究、个人上下文迁移和本地 MCP 实验。

本项目不保证正确性、可靠性、稳定性、完整性、合法性、合规性，也不保证适用于任何特定目的。使用者需要自行承担使用风险，包括 token 管理、数据隐私、所在地法律、组织政策和相关服务条款风险。Bearer token 是敏感的临时凭证，应像密码一样保管。使用风险由你自行承担。

## 功能

- 将 ChatGPT 私有会话 URL 导入 MCP 客户端。
- 默认先刷新远端会话内容，再返回上下文。
- 在本地缓存 JSON、Markdown、消息列表和 metadata。
- 支持对已导入会话进行 cache-only 读取。
- 提供 MCP tools 和基于缓存的 resources。
- 提供 Codex 和 Claude Code 配置示例。

## 支持范围

支持：

```text
https://chatgpt.com/c/{conversation_id}
https://chat.openai.com/c/{conversation_id}
```

不支持：

- `https://chatgpt.com/share/{share_id}` 这类分享链接
- ChatGPT Projects
- 批量导出全部历史
- 附件、图片或 Canvas 文件下载
- 浏览器自动化或 cookie 抓取

## 工作方式

`import_chatgpt_url` 会解析 ChatGPT 私有会话 URL，通过 ChatGPT 网页端 backend API 拉取完整远端会话，对稳定内容计算 hash，与本地 metadata 比较；如果内容变化，则更新缓存，然后向 MCP 客户端返回有限长度的 Markdown、messages 或 JSON。

`get_chatgpt_context` 只读取本地缓存，不检查远端会话是否更新。

## 从源码安装

要求：

- Node.js 20+
- npm

```bash
git clone https://github.com/OWNER/chatgpt-context-mcp.git
cd chatgpt-context-mcp
npm install
npm run build
```

运行检查：

```bash
npm run check
```

## Token 配置

从浏览器 DevTools 中获取新的 ChatGPT web bearer token。不要把 token 粘贴到 agent 对话里，也不要提交到配置文件或仓库中。

可以通过当前进程环境变量提供：

```bash
export CHATGPT_BEARER_TOKEN="<chatgpt-bearer-token>"
export CHATGPT_ACCOUNT_ID=""
```

对于桌面应用，推荐使用 wrapper 脚本和私有 fallback env 文件：

```bash
mkdir -p "$HOME/.config/chatgpt-context-mcp"
chmod 700 "$HOME/.config/chatgpt-context-mcp"

cat > "$HOME/.config/chatgpt-context-mcp/env" <<'EOF'
export CHATGPT_BEARER_TOKEN="<chatgpt-bearer-token>"
export CHATGPT_ACCOUNT_ID=""
EOF

chmod 600 "$HOME/.config/chatgpt-context-mcp/env"
```

wrapper 的优先级：

1. 当前进程中已经存在的环境变量。
2. `$HOME/.config/chatgpt-context-mcp/env` 中的值。

可以通过 `CHATGPT_CODEX_MCP_ENV_FILE` 指定其他 env 文件。

## Codex 配置

构建后运行：

```toml
[mcp_servers.chatgpt_context]
command = "<repo-path>/scripts/start-mcp.sh"
args = []
env_vars = ["CHATGPT_BEARER_TOKEN", "CHATGPT_ACCOUNT_ID", "CHATGPT_CODEX_MCP_CACHE_DIR", "CHATGPT_CODEX_MCP_ENV_FILE"]
startup_timeout_sec = 10
tool_timeout_sec = 120
default_tools_approval_mode = "auto"
```

开发模式：

```toml
[mcp_servers.chatgpt_context]
command = "npm"
args = ["run", "start:mcp", "--prefix", "<repo-path>"]
env_vars = ["CHATGPT_BEARER_TOKEN", "CHATGPT_ACCOUNT_ID", "CHATGPT_CODEX_MCP_CACHE_DIR"]
startup_timeout_sec = 10
tool_timeout_sec = 120
default_tools_approval_mode = "auto"
```

修改 MCP 配置后，重启 Codex 或打开新会话。

## Claude Code 配置

将本项目配置为 stdio MCP server：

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

不同客户端的界面和配置路径可能不同。本项目本身是标准 stdio MCP server。

## MCP Tools

- `import_chatgpt_url`：默认从远端刷新 ChatGPT 私有会话，内容变化时更新缓存，并返回有限长度上下文。
- `get_chatgpt_context`：读取已缓存会话，不访问网络。
- `list_chatgpt_imports`：列出本地缓存的导入记录。
- `verify_chatgpt_auth`：检查 token 是否存在、是否过期、account id 是否可检测，以及轻量 API 访问是否可用。

## MCP Resources

基于缓存的 resources：

```text
chatgpt://conversation/{conversation_id}/metadata
chatgpt://conversation/{conversation_id}/markdown
chatgpt://conversation/{conversation_id}/messages
chatgpt://conversation/{conversation_id}/json
```

resource 读取只访问缓存，不刷新远端内容。

## 缓存和隐私

导入后的会话以明文形式缓存在：

```text
$HOME/.cache/chatgpt-context-mcp/
```

覆盖缓存位置：

```bash
export CHATGPT_CODEX_MCP_CACHE_DIR="/path/to/cache"
```

缓存文件可能包含私有 prompt、assistant 回复、代码和其他敏感内容。服务器不会把 bearer token 写入磁盘。

## 排障

如果 `verify_chatgpt_auth` 失败：

- 确认 MCP server 能读取到 `CHATGPT_BEARER_TOKEN`。
- 如果 token 过期，重新获取新的 bearer token。
- Team 或 Enterprise 账号如果自动检测失败，设置 `CHATGPT_ACCOUNT_ID`。
- 修改配置或环境变量后，重启 MCP 客户端。

如果 `import_chatgpt_url` 返回 `UNSUPPORTED_URL`，请使用私有 `/c/{conversation_id}` 链接，而不是 `/share/{share_id}` 链接。

如果远端访问失败但本地存在缓存，错误中会包含 `cache_available: true`。只有当你接受旧缓存上下文时，才使用 `get_chatgpt_context`。

## 开发

```bash
npm install
npm test
npm run typecheck
npm run build
npm run check
```

本地运行 server：

```bash
npm run start:mcp
```

## 许可证

MIT
