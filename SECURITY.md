# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability in Duzz MCP (`https://mcp.duzz.ai/mcp`), OAuth flows, presigned session links, or any configuration in this repository, **do not open a public GitHub issue**.

Instead, report it privately to **security@duzz.ai** with:
- A clear description of the issue and affected endpoint or config
- Minimal reproduction steps (never include real user tokens or production customer data)
- Suggested impact assessment

We aim to acknowledge reports within **24 hours** and provide a remediation timeline promptly after triage.

## Security Model Summary

- Remote OAuth 2.1 + PKCE S256 (`https://signin.duzz.ai/`) — zero static API keys in chat
- Stateless Streamable HTTP validating tokens per request
- Scoped short-lived Ed25519 presigned URLs for embed/share links (`view` strictly denies `drive`)
- Human/agent co-driving lock (`HTTP 409 control_paused_by_human`)
- Memory-, size-, and time-bounded QuickJS scripting sandbox (no fs/net/env/`eval`)
