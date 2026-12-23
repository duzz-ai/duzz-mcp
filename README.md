<p align="center">
  <img src="assets/duzz-mcp-hero-architecture.svg" alt="Duzz Remote MCP Architecture — One Remote OAuth MCP for Real iPhones, Android, Windows GPU, and Chrome with Time-Synced Signals" width="100%" />
</p>

# Duzz MCP Server

**Remote Devices MCP Server for Claude Code, Cursor, Codex, Antigravity, Gemini CLI & VS Code Copilot — Real iPhones (iOS 26/27, No Mac/Xcode), Real Android (Zero ADB), Cloud Windows GPU Desktops (Tesla T4) & Chrome over OAuth 2.1.**

[![MCP Registry](https://img.shields.io/badge/MCP%20Registry-ai.duzz%2Fdevices-0A66C2)](https://registry.modelcontextprotocol.io/v0.1/servers?search=ai.duzz/devices)
[![Glama MCP connector](https://glama.ai/mcp/connectors/ai.duzz/devices/badges/score.svg)](https://glama.ai/mcp/connectors/ai.duzz/devices)
[![Auth](https://img.shields.io/badge/Auth-OAuth%202.1%20%2B%20PKCE%20S256-16A34A)](docs/oauth-security.md)
[![Local Install](https://img.shields.io/badge/Local%20Install-Zero-111827)](#quick-start)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

**Endpoint:** `https://mcp.duzz.ai/mcp` · **Devices Hub:** [duzz.ai/devices-mcp](https://duzz.ai/devices-mcp) · **Verify Coding Agents:** [duzz.ai/verify-ai-coding-agents](https://duzz.ai/verify-ai-coding-agents) · **Benchmarks:** [duzz.ai/benchmarks](https://duzz.ai/benchmarks) · **Interactive Explorer:** [duzz-ai.github.io/ddp-bench](https://duzz-ai.github.io/ddp-bench/) · **Benchmark Repo:** [duzz-ai/ddp-bench](https://github.com/duzz-ai/ddp-bench)

---

## Quick Start (1 Command, Zero Local Dependencies)

### Option A — Claude Code (1 line)

```bash
claude mcp add duzz --transport http https://mcp.duzz.ai/mcp
```

Then run `/mcp` inside Claude Code → pick `duzz` → **Authenticate**, and run `whoami` (or `set_up_workspace`) once in chat to provision your workspace.

### Option B — Multi-Harness Auto-Installer & Live OAuth Doctor

Auto-detects and configures **Claude Code, Cursor, OpenAI Codex CLI, Antigravity, Gemini CLI, VS Code Copilot, and Claude Desktop** (pure Node.js `>=18`, zero npm dependencies, automatic timestamped `.bak` backups):

```bash
# Preview exact changes without touching any files
curl -fsSL https://raw.githubusercontent.com/duzz-ai/duzz-mcp/main/install.sh | sh -s -- --dry-run

# Configure all detected MCP clients
curl -fsSL https://raw.githubusercontent.com/duzz-ai/duzz-mcp/main/install.sh | sh

# Configure specific client(s) only
curl -fsSL https://raw.githubusercontent.com/duzz-ai/duzz-mcp/main/install.sh | sh -s -- --client cursor,codex

# Probe live OAuth 2.1, /mcp 401 challenge, CORS & RFC 8414 metadata in <1s
curl -fsSL https://raw.githubusercontent.com/duzz-ai/duzz-mcp/main/install.sh | sh -s -- --doctor
```

Or from a local clone of this repo:

```bash
node bin/duzz-mcp-setup.mjs --doctor
node bin/duzz-mcp-setup.mjs --dry-run
node bin/duzz-mcp-setup.mjs --client cursor
```

> **Unified time-synced timeline (never vision-only):** Every target streams >60 FPS H.264/WebRTC video, structured `@eN` UI trees, audio schema/lane where device audio is available, device/app logs (logcat, syslog, browser console), captured HTTP network traffic, and crash/ANR vitals onto one monotonic clock — across development, CI regressions, and live production verification.

---

## State of Mobile & Device MCPs (2026)

An objective field guide comparing the leading mobile, browser, and desktop device MCP servers so you can pick the right tool for your workflow:

| MCP Server | Transport & Auth | Hardware / OS Surfaces | Tool Footprint | Telemetry & Live Share | Best For |
|---|---|---|---|---|---|
| **Duzz MCP** (`mcp.duzz.ai/mcp`) | **Remote OAuth 2.1 + PKCE** (zero local install, zero API keys) | Real iPhone (`iOS 26/27`, no Mac/Xcode), Real Android, **Cloud Windows GPU (`Tesla T4` live; `L4` IaC template)**, Chrome, Emulators/Simulators & BYO `duzzd` | **2 packed Console tools** (`console_fleet` + `console_drive`, ~1.1k tokens) + `get_duzz_guide` inside the 324-tool unified registry | Video + `@eN` UI tree + logs + HTTP network + audio schema + vitals + **zero-login Ed25519 `/links` embed** + Bezier cursor | Full-stack dev, CI & live prod verification across mobile, web & Windows GPU (Starter `$49/mo`) |
| **Revyl** ([vs Revyl](https://duzz.ai/vs/revyl)) | Hosted MCP + local CLI (`revyl mcp serve`) | Cloud iOS Simulators, Android Emulators, browsers & Mac runners (no real phones, Windows GPUs, BYO hardware, or live prod) | Hosted/CLI session & verification tools (Free tier; paid Starter ~$250/mo, Team ~$750/mo) | Cloud simulator screenshots, UI mapping & pre-merge PR/CI runs | Pre-merge CI/PR testing on cloud simulators & emulators |
| **Autosana** ([vs Autosana](https://duzz.ai/vs/autosana)) | Remote MCP + QA workspace | Cloud iOS/Android & web browsers (no Windows GPUs, BYO fleet, or virtual services) | Natural-language QA flow authoring, debugging & PR flow-commit tools (usage/credits; Team ~$500/mo) | Autonomous E2E QA flows, run history & coverage reports | Autonomous natural-language mobile & web QA suites |
| **Callstack `agent-device`** ([vs `agent-device`](https://duzz.ai/vs/agent-device)) | Local `stdio` MCP (`npx agent-device mcp`) & open-source CLI | Local simulators, emulators, USB devices, TV & desktop (no hosted cloud fleet) | Open-source CLI + MCP accessibility snapshot & navigation tools | Accessibility snapshots (`testID`), logs & local profiling (local only) | Open-source local simulator/emulator automation & CLI workflows |
| **Mobilerun** (`cloud.mobilerun.ai/api/mcp`) | **Remote OAuth 2.1** + local CLI (`mobilerun mcp install`) | Cloud Android, Cloud iOS (real iPhones), BYO USB | Dozens of dynamic tools (`list_devices`, `apps_*`, `proxies_*`, `manage_esim_*`, etc.) | Hosted phones + SMS/email/eSIM/residential proxy APIs | Phone-agent hosting (SMS, proxies, persistent mobile accounts) |
| **Mobile MCP** (`mobile-next/mobile-mcp`) | Local `stdio` (`npx`; needs local ADB / Xcode / WDA) | Local Android & iOS emulators/simulators & USB devices | **36 tools** (`mobile_*`) | Accessibility tree + coordinate fallback (local only) | Free local laptop mobile prototyping when you already have Xcode/ADB |
| **`mirroir-mcp`** (`jfarcand/mirroir-mcp`) | Local Unix socket / `stdio` (macOS 15+ iPhone Mirroring) | Single personal physical iPhone paired to your Mac | **~47 tools** + `SKILL.md` replay | Mirroring window + OCR/vision (fail-closed read-only default; no logcat/network) | Automating your own personal iPhone without Xcode or Developer Mode |
| **Appium MCP** (`appium/appium-mcp`) | Local `stdio` (`npx`; needs Appium server, `ANDROID_HOME` / Xcode) | Android & iOS behind local Appium / WDA | **13 core tools** (experimental agent mode) | Appium/WDA XML dumps & locator inspection | Teams with existing Appium test suites & Page Object generators |
| **BrowserStack MCP** (`mcp.browserstack.com/mcp`) | **Remote OAuth** + local `npx` bridge for localhost | Cloud mobile + desktop CPU browsers (no cloud GPU workstation streaming) | **~44 tools** (20–44 depending on enabled modules) | Connects to BrowserStack Live, App Automate, Percy & Test Management | Enterprise QA orgs already standardized on BrowserStack |
| **Windows-MCP** (`CursorTouch/Windows-MCP`) | Local `stdio` / SSE / HTTP (`uvx`; runs on local Windows 10/11) | Local Windows 10/11 desktop only | **21 tools** (`PowerShell`, `Snapshot`, `Click`, a11y) | Local Windows UI Automation + PowerShell | Automating apps on your own local Windows PC |

> **Fairness note:** **Mobilerun**, **BrowserStack**, **Revyl**, and **Autosana** also ship remote/hosted MCP servers — Duzz does not claim to be the only remote device MCP. Duzz differentiates on unifying **real physical iPhones (`iOS 26/27`), real Androids, serverless Windows Tesla T4 GPU desktops, Chrome, emulators/simulators, and BYO `duzzd` hardware** in one Remote OAuth MCP (starting at `$49/mo`), packing the Console workflow into **2 core tools**, zero-login Ed25519 presigned embeds (`/links`), unified multi-signal telemetry across dev, CI & live production, and open, fairly audited benchmarks.

---

## Verified Benchmarks & Honest Caveats

Full reproducible datasets, charts, and an interactive zero-dependency explorer live in **[duzz-ai/ddp-bench](https://github.com/duzz-ai/ddp-bench)** and **[duzz-ai.github.io/ddp-bench](https://duzz-ai.github.io/ddp-bench/)** (also summarized at [duzz.ai/benchmarks](https://duzz.ai/benchmarks)).

| Benchmark Scope | Baseline | `duzz-device/2` (DDP2) | Verified Delta |
|---|---|---|---|
| **`v2.1-fair` 10-Arena Android Speedrun** (`N=4` paired trials, Pixel 8a + Galaxy A36, Android 17, `seed=20260412`) | Loopback Appium `3.8.0` (`127.0.0.1:4723`): **`9.0/10`** (`60.08 s` p50), `441.0 KB` UI trees (`110.3k` est. tok) | **`10.0/10`** (`29.78 s` p50, mean `9.75 ± 0.50`), `209.7 KB` UI trees (`52.4k` est. tok) | **`2.02×` faster**, **`5.4×` lower variance**, **`-52.5%` UI tokens**, `1.37×` fewer RPCs |
| **10-Phone Real Android Fleet** (`v0.2.0`, Android 13/16/17 parallel) | Loopback Appium `3.8.0`: attach **`2,199.98 ms`** p50 · zero-hold tap **`66.36 ms`** p50 | Hot attach **`218.53 ms`** / cold **`522.67 ms`** p50 · zero-hold tap **`4.21 ms`** p50 | **`10.07×` hot / `4.21×` cold attach** · **`15.76×` faster tap** |
| **Single Pixel 6a Hillclimb** (`v0.3.0`, Android 16 — *single device, not 10-phone fleet*) | Loopback Appium on exact same Pixel 6a: **`2,144.0 ms`** | Cold `hello` attach **`3.82 ms`** p50 (`ui.tree` `5.52 ms`, `ping` `0.67 ms`) | **`561×` faster attach** on single Pixel 6a |
| **Real USB iPhone 16 Pro** (`iOS 26.6`, native zero-WDA Swift daemon `v0.6.0`) | `v0.5.0` WDA path (`hello` `119.41 ms`, `ui.tree` `272.48 ms`) | **`0` WDA calls**: `hello` **`7.54 ms`**, `ping` **`0.28 ms`**, `ui.tree` **`114.68 ms`** | **`15.9×` faster attach** · **`2.38×` faster UI tree** |
| **Chrome `156` / `159`** (headless macOS/Linux) | Sequential WebDriver/CDP: **`4/10`** arenas, tap `16.60 ms` | **`10/10`** arenas, tap **`0.95 ms`** (`156`); `ui.tree` **`1.86 ms`** (`159`) | **`17.5×` faster tap** · **`6.45 s`** live edge ready |
| **Cloud Windows Server 2022 + GPU** (`Tesla T4`, scale-to-zero) | Manual/on-prem Windows GPU workstation | Live E2E **`PASSED` (`3/3` checkpoints, `2m 45s`)** · **`$0.00/hr`** idle (`17/17` GPU VMs `TERMINATED`) | Hardware VK/scancode chords + DXGI/`h264_nvenc` |

**Mandatory honest caveats:**
- **Loopback Appium (`127.0.0.1:4723`):** All Android Appium comparisons ran against local loopback Appium with zero WAN/TLS overhead — conservatively favorable to Appium.
- **`v2.1-fair` per-arena nuances:** Appium `3.8.0` scored **`100%` (`4/4`)** on `tap_accuracy` while DDP2 scored **`75%` (`3/4`, 1 Galaxy A36 miss)**; Appium WS `mobile: startLogsBroadcast` captures **`100%` (`15k/15k`)** in `log_storm` (only single post-storm `/se/log` drops at the 10k cap; DDP2's edge is built-in push + `8.6×` lower storm tap delta); Appium passes split-`/actions` `slingshot` (`100%`) and static 6-pointer `chord_multitouch` (`100%`, failing HTTP `400` on cross-request holds / 2-finger sequential re-tap), while `canvas_charge` fails `0%` on Appium (`~700 ms` `GET /screenshot` RTT) vs DDP2 `100%` (`12/12` rounds).
- **Platform scopes:** `3.82 ms` is single Pixel 6a `v0.3.0` (never conflate with the 10-phone `v0.2.0` fleet `218.53 ms` hot / `522.67 ms` cold). iOS `27.0.1` Linux CoreDevice slots are verified online with zero regressions without separate published `27.0.1` latency microbenchmarks. Windows GPU live E2E is verified on **Tesla T4**; **NVIDIA L4** is IaC template only (no live L4 E2E run yet).

---

## Examples Cookbook (`examples/`)

Copy-paste workflows and CI templates ready to run with your coding agent:

| Workflow | File | What You Get |
|---|---|---|
| **Real iPhone Bug Repro in Claude Code** | [`examples/claude-code-real-iphone-repro.md`](examples/claude-code-real-iphone-repro.md) | Boot a physical USB iPhone (iOS 26/27, zero Mac/Xcode), upload `.ipa`, drive with `@eN` refs, capture syslog + network + vitals, share a zero-login PR embed link |
| **Localhost Next.js / Expo on a Real Phone** | [`examples/localhost-nextjs-expo-on-real-phone.md`](examples/localhost-nextjs-expo-on-real-phone.md) | Use `console_drive(op="tunnel_open")` with a local WS-to-TCP relay client (or HTTPS preview URL) to test uncommitted local apps on real hardware |
| **GitHub Actions Mobile PR Gate** | [`examples/github-actions-mobile-pr-gate.yml`](examples/github-actions-mobile-pr-gate.yml) | Live `--doctor` OAuth preflight + APK build + secret-safe agent smoke gate template |
| **Full-Stack Crash & Network 5xx Triage** | [`examples/crash-network-triage-prompt.md`](examples/crash-network-triage-prompt.md) | Correlate frames, pipe-OR filtered UI trees, incremental `next_since_ms` logs/network, `vitals`, and `contact_sheet` filmstrips |
| **Cloud Windows GPU Desktop Automation** | [`examples/windows-gpu-desktop-automation.md`](examples/windows-gpu-desktop-automation.md) | Scale-to-zero Windows Server 2022 + Tesla T4 GPU: `.exe`/`.msi` installs, `key_combo` hardware chords (`Ctrl+Alt+G`), DirectX/CEF overlays |
| **Multi-Device Parallel Matrix & Forking** | [`examples/multi-device-matrix-prompt.md`](examples/multi-device-matrix-prompt.md) | Parallel `batch_start` across iOS + Android + Chrome under one `group_id`, plus `checkpoint_create` + `fork` branching |

---

## Manual Client Setup (All Harnesses)

If you prefer manual configuration instead of `install.sh` / `duzz-mcp-setup`:

### 1. Claude Code

```bash
claude mcp add duzz --transport http https://mcp.duzz.ai/mcp
```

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

### 5. VS Code Copilot, ChatGPT & Claude Desktop

- **VS Code Copilot** (`.vscode/mcp.json`) — see [`configs/vscode-copilot-mcp.json`](configs/vscode-copilot-mcp.json)
- **ChatGPT** — **Settings → Connectors** → custom MCP URL `https://mcp.duzz.ai/mcp` (OAuth auto-discovered via RFC 9728)
- **Claude Desktop** — **Settings → Connectors** (or `mcp-remote` stdio bridge in [`configs/claude-desktop.json`](configs/claude-desktop.json))

---

## Why Duzz MCP

- **Zero local install, zero API keys in chat:** Self-serve Remote OAuth 2.1 + PKCE S256 (CIMD + DCR). Run `whoami` or `set_up_workspace` once after signing in to provision your workspace.
- **Transparent free tier:** `$0`, no card — `2,000` signup + `3,000/mo` credits (emulators, simulators, Chrome; MCP session TTL `1–120 min`, default `60`). Starter (`$49/mo`) unlocks real Android/iOS with credits. At `0` credits, free manual mode still opens 1 live session across device classes (queued behind paying workspaces, `10` idle min, no Duzz AI agents).
- **Packed 2-tool Console workflow (`~1.1k` tokens for the pair inside the 324-tool unified registry):**
  - `console_fleet` — `list_devices`, `start`, `status`, `install` (`.apk`/`.aab`/`.ipa`/`.opk`/`.exe`/`.msi`/`.zip`/URL), `end`, `fork`, `batch_start`, `link`.
  - `console_drive` — validated multi-step UI batches (`tap`, `type`, `swipe`, `key_combo`, `wait_for_change`, `act_many`) + full telemetry/dev lanes (`vitals`, `audio`, `files_*`, `tunnel_*`, `checkpoint_*`, `script`, `contact_sheet`, `reset_app`, `takeover`/`release`) + 5-state `effect` metadata.
  - `get_duzz_guide` — read-only SHA-256-versioned operational recipes (`duzz://guides/index`). Granular single-purpose tools remain available via `find_tools` / `call_tool`.
- **Live `duzz/device_view` MCP App card & zero-login `/links`:** Ed25519-signed read-only view embed (`console.duzz.ai/embed/sessions/{id}`, WebRTC/WebCodecs H.264 with adaptive JPEG fallback) + animated Bezier cursor + human/agent `409 control_paused_by_human` co-driving safety.
- **Normalized `0–1000` coordinate grid:** `(500, 500)` is always screen center from small phones to 4K Windows GPU desktops.

---

## First Prompt to Try

```text
List my ready Duzz devices, run whoami if this is my first time,
start an Android emulator or Chrome session, open https://example.com,
inspect the UI tree, logs, and network traffic, and return a live view link.
End the session when you're done.
```

---

## Repository Map

| Path | Description |
|---|---|
| [`bin/duzz-mcp-setup.mjs`](bin/duzz-mcp-setup.mjs) | Zero-dependency Node.js `>=18` multi-client installer + live `<1s` OAuth 2.1 doctor (MIT) |
| [`install.sh`](install.sh) | Clean POSIX `sh` wrapper with automatic manual-command fallback if Node.js is absent |
| [`test/setup.test.mjs`](test/setup.test.mjs) | `node --test` unit test suite for JSON/TOML merging, `.bak` backups, dry-run & doctor |
| [`examples/`](examples/) | 6 copy-paste developer workflows & GitHub Actions PR gate template |
| [`configs/`](configs/) | Ready-to-copy configs for Claude Code, Cursor, Codex, Antigravity, Gemini CLI, VS Code Copilot & Claude Desktop |
| [`assets/duzz-mcp-hero-architecture.svg`](assets/duzz-mcp-hero-architecture.svg) | Hero architecture diagram (Agents → Remote OAuth → Live Targets → Time-Synced Timeline) |
| [`docs/tools.md`](docs/tools.md) | Packed `console_fleet` + `console_drive` + `get_duzz_guide` & granular tool reference |
| [`docs/oauth-security.md`](docs/oauth-security.md) | Remote OAuth 2.1 + PKCE S256, CIMD/DCR, presigned `/links` & co-driving safety |
| [`docs/troubleshooting.md`](docs/troubleshooting.md) | Auth, tool discovery, session lifecycle & device troubleshooting |
| [`server.json`](server.json) / [`glama.json`](glama.json) / [`smithery.yaml`](smithery.yaml) | Official MCP Registry (`ai.duzz/devices`), Glama & Smithery manifests |

---

## Related Links

- **Devices MCP Hub:** [duzz.ai/devices-mcp](https://duzz.ai/devices-mcp) · **Verify AI Coding Agents:** [duzz.ai/verify-ai-coding-agents](https://duzz.ai/verify-ai-coding-agents) · **Audited Benchmarks (`v2.1-fair`):** [duzz.ai/benchmarks](https://duzz.ai/benchmarks) · **Interactive Explorer:** [duzz-ai.github.io/ddp-bench](https://duzz-ai.github.io/ddp-bench/) · **Benchmark Repo:** [github.com/duzz-ai/ddp-bench](https://github.com/duzz-ai/ddp-bench)
- **Surface Guides:** [Real iPhone for Claude](https://duzz.ai/real-iphone-for-claude) · [Android MCP for Claude](https://duzz.ai/android-mcp-claude) · [Cloud Windows GPU Desktop MCP](https://duzz.ai/windows-gpu-mcp)
- **Client Guides:** [Cursor](https://duzz.ai/mcp-for-cursor) · [OpenAI Codex](https://duzz.ai/mcp-for-codex) · [Antigravity](https://duzz.ai/mcp-for-antigravity)
- **Comparisons:** [vs Revyl](https://duzz.ai/vs/revyl) · [vs Autosana](https://duzz.ai/vs/autosana) · [vs Callstack `agent-device`](https://duzz.ai/vs/agent-device) · [vs Appium](https://duzz.ai/vs/appium) · [vs Mobilerun](https://duzz.ai/vs/mobilerun) · [vs Mobile MCP](https://duzz.ai/vs/mobile-mcp) · [vs BrowserStack](https://duzz.ai/vs/browserstack)
- **Legal & Security:** [Security](https://duzz.ai/security) · [Privacy Policy](https://duzz.ai/privacy-policy) · [Terms of Use](https://duzz.ai/terms-of-use) · [SECURITY.md](SECURITY.md) · [CONTRIBUTING.md](CONTRIBUTING.md) · [MIT License](LICENSE)
