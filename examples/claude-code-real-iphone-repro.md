# Reproducing an iOS Bug on a Real USB iPhone from Claude Code (Zero Mac / Zero Xcode)

Give Claude Code a real physical iPhone (iOS 26/27) over Remote OAuth — no local Mac, Xcode, WebDriverAgent build, or USB cable required — reproduce a bug with full-stack signals (video, UI tree, syslog, HTTP network, vitals), and attach a zero-login live embed link to your issue or PR.

## Prerequisites

1. Add Duzz MCP to Claude Code (one command, zero local install):
   ```bash
   claude mcp add duzz --transport http https://mcp.duzz.ai/mcp
   ```
2. Run `/mcp` in Claude Code → select `duzz` → **Authenticate** (OAuth 2.1 + PKCE S256 in your browser).
3. On your first session, ask Claude Code to run `whoami` (or `set_up_workspace`) once to provision your workspace.

> **Tier note:** Free accounts (`$0`, no card) include `2,000` signup + `3,000/mo` credits for emulators, simulators, and Chrome; Starter (`$49/mo`) unlocks real physical Android/iOS devices with credits (at `0` credits, free manual mode still opens 1 live session across device classes, queued behind paying workspaces).

---

## Copy-Paste Prompt for Claude Code

```text
Using Duzz MCP (console_fleet + console_drive), reproduce the checkout crash on a real physical iPhone:

1. Call console_fleet(op="list_devices", search="iPhone") and pick a ready real iPhone (iOS 26/27).
2. Start a session with console_fleet(op="start", device="<device-slug>", wait_seconds=45, label="ios-checkout-repro").
3. Install our staging build with console_fleet(op="install", session_id="<id>", app_url="<https-ipa-url>", launch=true, wait_seconds=45).
   - If the .ipa is only on my local disk, use start_build_upload -> curl -X PUT -> finalize_build_upload -> console_fleet(op="install", build_id=...).
4. Mint a read-only view link with console_fleet(op="link", session_id="<id>", right="view", ttl_s=1800, embed=true) so I can watch live.
5. Drive the flow in batched calls via console_drive:
   - Use @eN element refs from ui_tree (or normalized 0–1000 coordinates, never raw pixels).
   - Pass query="Cart|Checkout|Pay|Error" to keep the UI tree compact.
   - Always request observe=["screenshot", "ui_tree", "logs", "network", "vitals"] so we capture syslog, HTTP 4xx/5xx responses, and crash/ANR signals on the same monotonic timeline.
6. Report:
   - Exact reproduction steps + observed 5-state `effect` per step
   - Any non-2xx HTTP requests, syslog errors, or vitals crash markers
   - The read-only live view/replay link for my PR description
7. Release hardware cleanly with console_fleet(op="end", session_id="<id>") when finished.
```

---

## Uploading a Local `.ipa` Without a Public URL

Because `https://mcp.duzz.ai/mcp` is a remote server, it cannot read files directly off your laptop. Use the built-in presigned upload flow:

1. Ask Claude Code to call `start_build_upload` (found via `find_tools` if not in the default list) to get a presigned `upload_url` and `build_id`.
2. Claude Code uploads your local build using `curl -X PUT --upload-file ./build/MyApp.ipa "<upload_url>"`.
3. Claude Code calls `finalize_build_upload(build_id=...)` and then `console_fleet(op="install", session_id=..., build_id=..., launch=true)`.

## Why This Beats Local Mirroring or Appium

- **No Mac or Xcode needed:** Works identically from Linux, Windows, Codespaces, or macOS.
- **Never vision-only:** Every tap, frame, UI tree `@eN` node, syslog line, HTTP response, and crash/ANR marker is aligned on one clock.
- **Zero-login shareable proof:** The Ed25519 presigned `view` link opens directly in any browser (`HTTP 200` for frames, `HTTP 403` for actions) — safe to drop straight into GitHub or Linear.
