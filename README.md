# Transition Companion

An English-language XJTLU student transition assistant built with React, Vite, DeepSeek and Cloudflare Pages Functions.

## AI architecture

- The browser calls the same-origin `/api/deepseek` endpoint and never receives the API key.
- DeepSeek creates clarifying questions, three-step action plans and guided-learning content.
- DeepSeek function calling can select only three allow-listed tools: internal navigation, official service lookup and guided support conversation.
- `/api/mcp` exposes the same read-only capabilities through MCP Streamable HTTP JSON-RPC.
- Local rules remain available when DeepSeek is not configured or temporarily unavailable.
- Personal university session links are rejected before any model request is sent.

The current integration does not read grades, transcripts, file contents or live university records. It sends only the text the student enters and non-sensitive session flags.

## Local setup

1. Copy `.env.local.example` to `.env.local`.
2. Add a DeepSeek API key as `DEEPSEEK_API_KEY`.
3. Run `npm install` and `npm run dev`.

The local app is normally available at `http://127.0.0.1:5173/`.

## Cloudflare Pages

Build command: `npm run build`

Output directory: `dist`

Add `DEEPSEEK_API_KEY` as an encrypted Pages secret. The Pages Functions in `functions/api` provide the production AI and MCP endpoints.

## Checks

```bash
npm run lint
npm run test:server
npm run build
```

## MCP endpoint

Endpoint: `/api/mcp`

Supported methods:

- `initialize`
- `tools/list`
- `tools/call`

The MCP tools are intentionally read-only. Opening an external university service remains a user-confirmed browser action.
