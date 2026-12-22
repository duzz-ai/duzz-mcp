# Duzz MCP Server

**Remote Devices MCP Server for Claude Code, Cursor, Codex & Antigravity — Real iPhones (iOS 26/27, No Mac/Xcode), Real Android (Zero ADB), Cloud Windows GPU Desktop MCP & Chrome (OAuth 2.1, Zero Install).**

[![MCP](https://img.shields.io/badge/MCP-Streamable%20HTTP-0A66C2)](https://modelcontextprotocol.io)
[![Auth](https://img.shields.io/badge/Auth-OAuth%202.1%20%2B%20PKCE%20S256-16A34A)](docs/oauth-security.md)
[![Install](https://img.shields.io/badge/Local%20Install-Zero-111827)](#quick-start)
[![Glama MCP connector](https://glama.ai/mcp/connectors/ai.duzz/devices/badges/score.svg)](https://glama.ai/mcp/connectors/ai.duzz/devices)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

**Endpoint: `https://mcp.duzz.ai/mcp`** · **Devices MCP Hub: [duzz.ai/devices-mcp](https://duzz.ai/devices-mcp)** · **Benchmarks: [duzz.ai/benchmarks](https://duzz.ai/benchmarks)** · **Overview: [duzz.ai/mcp](https://duzz.ai/mcp)**

> **How Duzz differs:** Rather than wrapping a single local OS with 36–47 upfront tools, Duzz unifies **4 surfaces in 1 Remote OAuth MCP Server** (real iOS 26/27, real Android, Cloud Windows GPU Desktop MCP, Chrome), packs the full live-device workflow into **2 tools (`console_fleet` + `console_drive`, `~1.1k` tokens)** inside the 324-tool registry, ships **zero-login Ed25519 presigned live embeds (`/links`) + animated Bezier cursor + multi-signal timeline**, and publishes fair audited `v2.1-fair` benchmarks.

> Every signal streams onto **one time-synced timeline** — >60 FPS H.264/WebRTC video, structured UI trees (`@eN` refs), audio lane/schema where device audio is available, device/app logs (logcat, syslog, browser console), captured HTTP network traffic, and crash/ANR/vitals (pushed cell-side onto `WS /v1/control`, polled via `console_drive(op="vitals")` over stateless HTTP MCP). Never vision-only. Built for development, regressions, and live production verification.

---

## Why Duzz MCP

- **Zero local install, zero API keys in chat:** Self-serve Remote OAuth 2.1 + PKCE S256 (zero waitlist for cold emails; uninvited emails on an existing verified company domain route to approval). After signing in, run `whoami` or `set_up_workspace` once in chat to provision your workspace (no re-login).
- **Transparent free tier:** `$0`, no card — `2,000` signup + `3,000/mo` credits (emulators, simulators, Chrome; MCP session TTL `1–120 min`, default `60`). Starter (`$49/mo`) unlocks real Android/iOS with credits. At `0` credits, free manual mode still unlocks all device classes including real phones (`1` live session, `10` idle min, queues behind paying workspaces, no Duzz AI agents).
- **Real hardware + virtual devices in one endpoint:** Physical USB iPhones (iOS 26/27), physical Android phones, Windows GPU desktops (on-demand scale-to-zero, `$0/hr` idle; Tesla T4 live verified, L4 IaC template only (no live L4 E2E run yet)), Android emulators, iOS simulators, and Chrome browsers.
- **Packed 2-tool workflow (`~1.1k` tokens for the pair inside the unified 324-tool registry):**
  - `console_fleet` — discover devices, start/batch-start/fork sessions, install APK/AAB/IPA/OPK/EXE/MSI/ZIP or URLs, mint presigned view/drive embed links, and release hardware.
  - `console_drive` — execute validated multi-step UI batches (`tap`, `type`, `swipe`, `key_combo`, `wait_for_change`, `act_many`) and full telemetry/dev lanes (`vitals`, `audio`, `files_*`, `tunnel_*`, `checkpoint_*`, `script`, `contact_sheet`, `reset_app`, `takeover`/`release`) in **one call**. Both `console_fleet` and `console_drive` (plus `get_duzz_guide`) are exposed directly in the `/mcp` core toolset; additional granular tools remain available via `find_tools` / `call_tool`.
- **Live `duzz/device_view` MCP App card:** Embeds `console.duzz.ai/embed/sessions/{id}` (WebRTC/WebCodecs H.264 stream with adaptive JPEG polling fallback) with animated Bezier agent cursor, tap ripples, UI tree, logs, network, and vitals tabs — zero login redirect via presigned scoped link. *(Clients like Cursor render standard image blocks rather than MCP App iframe cards.)*
- **Stateful & agent-safe:** Checkpoints & parallel session fork, bidirectional file transfer, reverse localhost tunnels (cell-side TCP proxy + WebSocket relay `ws_url`, paired with a local relay client), sandboxed QuickJS scripting (`81 µs` local / `298 µs` cloud sandbox startup — not end-to-end MCP call RTT), and human/agent co-driving (`takeover` → HTTP `409 control_paused_by_human` → `release`).
- **Normalized `0–1000` coordinate grid:** `(500, 500)` is always screen center across phones, tablets, browsers, and 4K desktops.
- **Zero-hallucination embedded guides:** Call `get_duzz_guide(topic="e2e_recipes")` or read `duzz://guides/index` for SHA-256-versioned operational recipes.

---

## Quick Start

Connect **`https://mcp.duzz.ai/mcp`** from any MCP client. Your browser opens once to complete OAuth sign-in.

### 1. Claude Code (Recommended)

```bash
claude mcp add duzz --transport http https://mcp.duzz.ai/mcp
```

Then run `/mcp` in Claude Code to complete OAuth sign-in, and call `whoami` (or `set_up_workspace`) once in chat to provision your workspace.

### 2. Cursor

Add to `.cursor/mcp.json` (project) or `~/.cursor/mcp.json` (global) — see [`configs/cursor-mcp.json`](configs/cursor-mcp.json):

```json
{
  "mcpServers": {
    "duzz": {
      "url": "https://mcp.duzz.ai/mcp"
    }
  }
}
```

### 3. OpenAI Codex CLI

```bash
codex mcp add duzz --url https://mcp.duzz.ai/mcp
```

Or add to `~/.codex/config.toml` — see [`configs/codex-config.toml`](configs/codex-config.toml):

```toml
[mcp_servers.duzz]
url = "https://mcp.duzz.ai/mcp"
```

### 4. Antigravity & Gemini CLI

**Antigravity** (`~/.gemini/antigravity/mcp_config.json`) — see [`configs/antigravity-mcp_config.json`](configs/antigravity-mcp_config.json):

```json
{
  "mcpServers": {
    "duzz": {
      "serverUrl": "https://mcp.duzz.ai/mcp"
    }
  }
}
```

**Gemini CLI** (`~/.gemini/settings.json`) — see [`configs/gemini-cli-settings.json`](configs/gemini-cli-settings.json):

```json
{
  "mcpServers": {
    "duzz": {
      "httpUrl": "https://mcp.duzz.ai/mcp"
    }
  }
}
```

### 5. ChatGPT (Remote MCP Connector)

1. Open **Settings → Connectors** (or **Apps & Connectors**) in ChatGPT.
2. Add a custom MCP connector with URL:
   ```text
   https://mcp.duzz.ai/mcp
   ```
3. Leave authentication set to **OAuth** (auto-discovered via RFC 9728 metadata).
4. Complete the browser sign-in prompt and start a conversation.

### 6. VS Code Copilot, Claude Desktop & Generic MCP Clients

- **VS Code Copilot** (`.vscode/mcp.json`) — see [`configs/vscode-copilot-mcp.json`](configs/vscode-copilot-mcp.json)
- **Claude Desktop** (Connectors UI or `mcp-remote` fallback) — see [`configs/claude-desktop.json`](configs/claude-desktop.json)
- **Official MCP Registry manifest** — see [`server.json`](server.json) (`name`: `ai.duzz/devices`, transport: `streamable-http`)
- **Glama / Smithery metadata** — see [`glama.json`](glama.json) and [`smithery.yaml`](smithery.yaml)

---

## First Prompt to Try

```text
List my ready Duzz devices, run whoami if this is my first time,
start an Android emulator or Chrome session, open https://example.com,
inspect the UI tree, logs, and network traffic, and return a live view link.
End the session when you're done.
```

---

## What's Inside

| Path | Description |
|---|---|
| [`server.json`](server.json) | Official MCP Registry (`2025-12-11`) schema manifest for `ai.duzz/devices` |
| [`glama.json`](glama.json) | Glama registry maintainer metadata |
| [`smithery.yaml`](smithery.yaml) | Smithery remote HTTP configuration |
| [`configs/`](configs/) | Ready-to-copy configs for Claude Code, Cursor, Codex, Gemini CLI, Antigravity, VS Code Copilot & Claude Desktop |
| [`docs/tools.md`](docs/tools.md) | Packed `console_fleet` + `console_drive` + `get_duzz_guide` & granular tool reference |
| [`docs/oauth-security.md`](docs/oauth-security.md) | Remote OAuth 2.1 + PKCE S256, CIMD/DCR, presigned `/links` & co-driving safety |
| [`docs/troubleshooting.md`](docs/troubleshooting.md) | Auth, tool discovery, session lifecycle & device troubleshooting |

---

## Related Links

- **Devices MCP Hub:** [duzz.ai/devices-mcp](https://duzz.ai/devices-mcp) · **MCP Overview:** [duzz.ai/mcp](https://duzz.ai/mcp) · **Audited Benchmarks (`v2.1-fair`):** [duzz.ai/benchmarks](https://duzz.ai/benchmarks)
- **Surface Guides:** [Real iPhone for Claude](https://duzz.ai/real-iphone-for-claude) · [Android MCP for Claude](https://duzz.ai/android-mcp-claude) · [Cloud Windows GPU Desktop MCP](https://duzz.ai/windows-gpu-mcp)
- **Client Guides:** [Cursor](https://duzz.ai/mcp-for-cursor) · [OpenAI Codex](https://duzz.ai/mcp-for-codex) · [Antigravity](https://duzz.ai/mcp-for-antigravity)
- **Comparisons:** [vs Appium](https://duzz.ai/vs/appium) · [vs Mobilerun](https://duzz.ai/vs/mobilerun) · [vs Mobile MCP](https://duzz.ai/vs/mobile-mcp) · [vs BrowserStack](https://duzz.ai/vs/browserstack)
- **Legal & Security:** [Security](https://duzz.ai/security) · [Privacy Policy](https://duzz.ai/privacy-policy) · [Terms of Use](https://duzz.ai/terms-of-use) · [SECURITY.md](SECURITY.md)
- Contributing guidelines: [CONTRIBUTING.md](CONTRIBUTING.md)
- License: [MIT](LICENSE)
