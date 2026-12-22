# Serverless Cloud Windows GPU Desktop Automation (Tesla T4, Scale-to-Zero)

Drive a real cloud **Windows Server 2022 Desktop with an NVIDIA Tesla T4 GPU** (DXGI `ddagrab` capture + `h264_nvenc` streaming + hardware VK/scancode input) directly from Claude Code, Cursor, Codex, or Antigravity over Remote OAuth — with zero local Windows hardware and `$0.00/hr` idle GPU compute.

> **Hardware scope note:** Live end-to-end Windows GPU verification (`3/3` checkpoints, `2m 45s` recorded run, hardware `Ctrl+Alt+G` chords, DirectX/CEF overlay interaction) is verified on **NVIDIA Tesla T4**. NVIDIA L4 is supported in scale-to-zero IaC templates only (no live L4 E2E benchmark run yet). Because cloud GPU VMs scale to zero when idle, cold boot takes longer than warm CPU/browser targets (`~35–59 s` cold GPU start vs `~6.5 s` ready for edge Chrome).

---

## Copy-Paste Prompt for Windows GPU Desktop Verification

```text
Using Duzz MCP (console_fleet + console_drive), test our Windows desktop / DirectX app on a cloud Windows GPU desktop:

1. Discover available Windows targets:
   console_fleet(op="list_devices", search="windows")
2. Boot a Windows GPU session (allow warm-up wait since idle GPU VMs scale to zero):
   console_fleet(op="start", platform="windows", wait_seconds=60, label="win-gpu-verify")
   - If status is still `starting`, poll console_fleet(op="status", session_id="<id>", wait_seconds=45) until `ready`.
3. Install our build (supports .exe, .msi, or .zip via app_url or presigned build_id):
   console_fleet(op="install", session_id="<id>", app_url="<https-installer-or-zip-url>", launch=true, wait_seconds=60)
4. Mint a read-only live view embed link so I can watch the H.264/WebRTC GPU stream:
   console_fleet(op="link", session_id="<id>", right="view", ttl_s=1800, embed=true)
5. Drive native Windows UI + DirectX/CEF overlays using batched console_drive actions:
   - Use hardware hotkey chords via `key_combo`, e.g.:
     {"op": "key_combo", "keys": ["Ctrl", "Alt", "G"]}
   - Click inside DirectX or WebGL/CEF overlays using normalized 0–1000 coordinates (never raw screen pixels — `(500, 500)` is always screen center even on 4K displays).
   - Type into focused fields with `{"op": "type", "text": "..."}` and confirm with `{"op": "press_key", "key": "Enter"}`.
   - Observe with `observe=["screenshot", "ui_tree", "logs", "network", "vitals"]` (for opaque DirectX canvases where accessibility nodes are absent, use screenshot + `contact_sheet` + logs/vitals).
6. If you need to push a test fixture or pull a crash dump, use `files_push` / `files_list` / `files_pull`.
7. Always release the GPU desktop immediately when finished:
   console_fleet(op="end", session_id="<id>")
```

---

## When to Use `key_combo` vs `press_key`

- **`key_combo`** dispatches hardware virtual-key + scancode chords (for example `["Ctrl", "Alt", "G"]`, `["Alt", "Tab"]`, `["Ctrl", "Shift", "I"]`), which work reliably inside fullscreen DirectX, Electron/CEF overlays, and native Win32 apps.
- **`press_key`** dispatches single keys (`Enter`, `Tab`, `Escape`, `Backspace`, etc.).
- **Normalized `0–1000` grid:** Works across 1080p, 1440p, and 4K displays without DPI scaling math.
