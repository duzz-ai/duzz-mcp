# Troubleshooting

## 1. `HTTP 401` on `https://mcp.duzz.ai/mcp`

This is **expected** for unauthenticated probes. Duzz MCP uses Remote OAuth 2.1 + PKCE S256 (RFC 9728).

- **Claude Code:** Run `/mcp`, select `duzz`, and choose **Authenticate** to open your browser.
- **Cursor:** Open Settings → MCP, click **Login / Authenticate** next to `duzz`.
- **Codex CLI:** Re-run `codex mcp login duzz` (or remove and re-add `duzz`).
- **Gemini CLI / Antigravity:** Trigger auth from the MCP panel or restart the client after adding the URL.
- **Verify metadata:** `curl -s https://mcp.duzz.ai/.well-known/oauth-protected-resource/mcp` should return JSON naming `"resource": "https://mcp.duzz.ai/mcp"` and `"authorization_servers": ["https://signin.duzz.ai/"]`.

## 2. "I don't see `console_fleet` or `console_drive` in my tool list"

To save context tokens, `/mcp` lists a compact core toolset plus `find_tools` and `call_tool`. Call `find_tools` with a keyword like `"console_fleet"`, `"device_session"`, or `"tunnel"` and invoke it via `call_tool`, or check whether your workspace has live device sessions enabled.

## 3. Session Stuck in `starting` or `queued`

- Real physical hardware and cloud GPU desktops may briefly warm up or queue if currently busy.
- Poll with `console_fleet(op="status", session_id="<uuid>", wait_seconds=45)`.
- To avoid blocking when a specific device is busy, pass `queue_minutes=5` on `start`, or choose a `ready` device from `console_fleet(op="list_devices")`.

## 4. `HTTP 409 control_paused_by_human`

A human collaborator currently holds manual control of the device session (co-driving safety lock). Wait until they release control, or inspect status with `console_drive(session_id="<uuid>", op="control_state")`. Do not retry actions in a tight loop while paused.

## 5. `effect=suspected_noop` After a Tap or Type

The transport delivered the action, but the visible frame did not change:
- Check the returned `recovery_hint`.
- Fetch the filtered UI tree (`observe=["ui_tree"]`, `query="ButtonLabel"`) and confirm `elements_complete`.
- For games, WebGL, or custom canvases (`coverage: opaque`), rely on the screenshot and use normalized `0–1000` coordinates.

## 6. Installing a Local `.apk` / `.ipa` / `.exe`

A remote MCP server cannot read paths on your local filesystem directly. Use either:
- **Option A:** Pass a public or presigned `https://` `app_url` to `console_fleet(op="install", ...)`.
- **Option B:** Call `start_build_upload` → `curl -X PUT` the binary to the presigned `upload_url` → `finalize_build_upload` → `console_fleet(op="install", build_id=...)`.

## 7. Older Clients That Only Support `stdio`

Use `mcp-remote` as shown in [`configs/claude-desktop.json`](../configs/claude-desktop.json):

```json
{
  "mcpServers": {
    "duzz": {
      "command": "npx",
      "args": ["-y", "mcp-remote", "https://mcp.duzz.ai/mcp"]
    }
  }
}
```
