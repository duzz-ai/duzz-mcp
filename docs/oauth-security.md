# OAuth & Security Architecture

Duzz MCP is designed so **credentials, API keys, and raw JWTs never enter chat transcripts or static config files**.

---

## 1. Remote OAuth 2.1 + PKCE S256

- **Protected Resource Endpoint:** `https://mcp.duzz.ai/mcp`
- **Protected Resource Metadata (RFC 9728):** `https://mcp.duzz.ai/.well-known/oauth-protected-resource/mcp` (and root fallback `https://mcp.duzz.ai/.well-known/oauth-protected-resource`)
- **Authorization Server:** `https://signin.duzz.ai/`
- **Authorization Server Metadata (RFC 8414):** `https://signin.duzz.ai/.well-known/oauth-authorization-server`

Verified live capabilities:
- **PKCE:** `S256` (`code_challenge_methods_supported: ["S256"]`)
- **Client Registration:** Both **Client ID Metadata Documents (CIMD)** (`client_id_metadata_document_supported: true`) and **Dynamic Client Registration (DCR)** (`/oauth2/register`)
- **Grants:** `authorization_code`, `refresh_token`, `device_code`, `token-exchange`
- **Transport:** Stateless Streamable HTTP — every request validates the caller's current Bearer token rather than pinning a connect-time token inside a long-lived session.

When connecting for the first time, unauthenticated requests to `https://mcp.duzz.ai/mcp` return `HTTP 401` with the RFC 9728 challenge, triggering your client's standard browser sign-in flow.

---

## 2. Zero Raw Tokens in Chat

- Bearer tokens stay strictly server-side and inside your MCP client's OS keychain / token store.
- When you need to share a live view or embed a session in another tool, call:
  ```text
  console_fleet(op="link", session_id="<uuid>", right="view", ttl_s=900, embed=true)
  ```
- This mints a **scoped, short-lived, Ed25519-signed presigned URL** (`view` or `drive`). A `view` link grants read-only frame/video viewing (`HTTP 200`) and strictly denies driving actions (`HTTP 403`).
- App secrets (passwords, API keys, staging tokens) never pass through chat prompts or tool arguments.

---

## 3. Human/Agent Co-Driving & Takeover Arbitration

Any human watching a live device session can click **Take Over** (or an agent can call `console_drive(session_id=..., op="takeover", params={"reason": "..."})`):

- While a human owns control, agent actions immediately receive **`HTTP 409 control_paused_by_human`** rather than fighting the user's cursor or touch input.
- Once the human releases control (`release`), subsequent agent actions resume cleanly with monotonic `before_frame_id` / `after_frame_id` frame tracking.

---

## 4. Sandboxed Scripting

`console_drive(..., op="script")` executes short deterministic automation loops inside an embedded QuickJS sandbox with strict bounds:
- Memory cap (`32 MiB` heap, `512 KiB` stack) and script size cap (`64 KiB`)
- Hard execution deadline (max `30 s`)
- Zero filesystem, network, environment variable, or dynamic `eval()` access

---

## 5. Recommended Safety Rails

- **Prefer staging builds and test accounts** when giving agents autonomous drive access.
- **Confirm irreversible in-app actions** (real payments, account deletions, sending messages to real users) before executing.
- **Release hardware promptly** with `console_fleet(op="end", session_id="<uuid>")` when done. Sessions also enforce automatic idle timeouts (default 10 min without actions) and max TTLs (default 60 min, max 120 min).

To report a security issue, see [SECURITY.md](../SECURITY.md). Legal & trust docs: [Security](https://duzz.ai/security) · [Privacy Policy](https://duzz.ai/privacy-policy) · [Terms of Use](https://duzz.ai/terms-of-use).
