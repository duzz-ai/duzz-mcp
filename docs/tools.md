# Duzz MCP Tools Reference

Duzz MCP connects over **stateless Streamable HTTP** at `https://mcp.duzz.ai/mcp`. To keep agent context windows lean, `/mcp` lists a compact core set plus `find_tools` and `call_tool` to discover and invoke additional capabilities on demand.

For live device sessions, **packed 2-tool mode** (`~1.1k` tokens for the pair) puts the entire device loop into two compact schemas inside the unified `324`-tool registry: `console_fleet` and `console_drive` (plus read-only `get_duzz_guide`). Reach them directly or via `find_tools` / `call_tool`.

---

## 1. Packed 2-Tool Workflow

### `console_fleet`

Manage devices, session lifecycles, installs, parallel forks, and presigned share/embed links.

| `op` | Purpose | Key arguments |
|---|---|---|
| `list_devices` | Discover ready, busy, requestable, and self-hosted devices | `search` |
| `start` | Start a session (pass **one** of `device`, `platform`, or `device_id`) | `device` / `platform` (`android`, `ios`, `browser`, `windows`) / `device_id`, `ttl_minutes` (default 60, max 120), `wait_seconds`, `queue_minutes`, `label`, `tags`, `group_id` |
| `status` | Poll session readiness or list recent sessions (omit `session_id`) | `session_id`, `wait_seconds`, `group_id` |
| `install` | Install `.apk`, `.aab`, `.ipa`, `.opk`, `.exe`, `.msi`, `.zip`, or open a browser URL | `session_id`, one of `build_id` / `app_url` / `intent_id`, plus `package`, `launch`, `clear_data`, `keep_installed_app`, `wait_seconds` |
| `end` | Release the device cleanly back to the pool | `session_id` |
| `fork` | Fork a checkpoint into parallel sessions across a matrix | `session_id`, `checkpoint_id`, `count`, `tags`, `group_id` |
| `batch_start` | Start multiple sessions in one call | `sessions` (list of selectors), `group_id`, `tags` |
| `link` | Mint a scoped presigned view/drive link (zero raw JWTs in chat) | `session_id`, `right` (`view` / `drive`), `ttl_s`, `embed` (`true` for live H.264/WebRTC embed card), `controls` |

**Example — Boot + Install:**

```text
console_fleet(op="start", device="android-emulator-pixel-8", wait_seconds=45, label="checkout")
console_fleet(op="install", session_id="<uuid>", app_url="https://cdn.example.com/app.apk", wait_seconds=30)
```

---

### `console_drive`

Drive a live device and inspect full-stack telemetry in **one turn**. Every step in `actions` is validated before step 1 dispatches, so malformed later steps never leave half-applied UI state.

**Top-level parameters:**
- `session_id` (required UUID)
- `actions` — ordered list of up to 20 action dicts (see below)
- `op` + `params` — shorthand for running a single `/v1` lane operation
- `observe` — subset of `["screenshot", "ui_tree", "logs", "network", "vitals"]` (defaults to screenshot, UI tree, error-level logs, and failed HTTP requests)
- `query` — pipe-OR filter for the UI tree (e.g. `"Pay|Checkout"`), preserving ancestor context and original `@eN` ref indices
- `settle_ms` — trailing frame settle wait (0–5000 ms, default 350 ms)

**Compact UI actions (`actions`):**

| `op` | Arguments | Notes |
|---|---|---|
| `tap` / `click` | `ref: "@eN"` or `x`, `y` (`0–1000`) | Normalized grid: `(500, 500)` is always screen center |
| `type` | `text` | Types text into the focused field |
| `swipe` | `direction` (`up`/`down`/`left`/`right`) or `from_x`/`from_y`/`to_x`/`to_y` + `duration_ms` | All coords on `0–1000` grid |
| `press_key` | `key` (`Enter`, `Backspace`, `Tab`, `Escape`, `Back`, `Home`, …) | Single key press |
| `key_combo` | `keys: ["Ctrl", "Alt", "G"]` or `key: "Ctrl+Alt+G"` | Hardware hotkey chords (ideal for desktop/Windows) |
| `scroll`, `drag`, `long_press`, `back`, `home`, `launch_app`, `navigate` | Standard device action params | Dispatched directly to the session cell |
| `wait` | `ms` (0–5000) | Local pause without extra device RTT |
| `wait_for_change` | `timeout_ms` (up to 30000) | Waits until the rendered frame changes |
| `act_many` | Nested action list | Multi-step burst inside one call |

**Full-stack `/v1` lanes (via `op` + `params`, or inside `actions`):**

| Category | `op` values |
|---|---|
| Vitals & Audio | `vitals` (foreground app, crashes, ANRs, FPS, CPU, RAM — pushed cell-side on `WS /v1/control`, polled here over stateless HTTP MCP), `audio` (audio/level/codec schema where device audio is available) |
| Bidirectional Files | `files_push`, `files_pull`, `files_list` |
| Reverse Localhost Tunnels | `tunnel_open` (`device_port`, `target_host`, `target_port`, `protocol`), `tunnel_list`, `tunnel_close` — returns a cell-side TCP proxy + WebSocket relay `ws_url` (requires a local relay client on your workstation) |
| Checkpoints | `checkpoint_create`, `checkpoint_list`, `checkpoint_restore` |
| Sandboxed Scripting | `script` (`source`, `timeout_ms`) — runs inside a memory- and time-bounded QuickJS sandbox (`81 µs` local / `298 µs` cloud sandbox startup; not end-to-end MCP call RTT; no fs/net/env/`eval`) |
| Visual & App Lifecycle | `contact_sheet` (`count`, `width`), `reset_app` |
| Human/Agent Co-Driving | `takeover` (`reason`), `release`, `control_state` |

**Honest 5-state `effect` metadata:**

Every `console_drive` response reports an explicit outcome state plus an optional `recovery_hint`:
- `confirmed` — action succeeded and visible state progressed
- `partial` — multi-step sequence completed only part of its intent
- `unverifiable` — action ran but no confirming signal was available
- `suspected_noop` — action returned OK yet frame pixels stayed identical; inspect the UI tree before retrying
- `refused` — validator or cell rejected the step (including `409 control_paused_by_human` during human takeover)

---

## 2. Embedded Guides (`get_duzz_guide` & `duzz://guides/...`)

Read SHA-256-versioned procedural guides on demand directly from the server:

- **Tool:** `get_duzz_guide(topic="overview")` (read-only)
- **Resources:** `duzz://guides/index` (JSON manifest with SHA-256 hashes) and `duzz://guides/{topic}` (Markdown)

Available topics:
- `overview` — mental model, packed vs granular mode, `0–1000` grid
- `e2e_recipes` — copy-paste boot+install, vitals, files, checkpoints+fork, tunnels, sandboxed scripting, live embed
- `console_devices` — catalog, queueing, self-hosted devices, TTLs
- `apk_install` — HTTPS URLs, presigned uploads, browser URLs, launch flags
- `batch_actions` — validated multi-step actions, 5-state `effect`, `recovery_hint`
- `ui_tree_query` — `@eN` refs, pipe-OR `query="a|b"`, `elements_complete`, opaque canvases
- `live_telemetry` — incremental `next_since_ms` logs & HTTP network filtering
- `ddp2_protocol` — `duzz-device/2` unified protocol & coordinate/clock invariants

---

## 3. Granular Tools

For agents or scripts preferring single-purpose tool calls, granular tools are also available via `find_tools` / `call_tool`:

- **Lifecycle:** `list_session_devices`, `request_session_device`, `start_device_session`, `get_device_session`, `get_device_session_link`, `list_device_sessions`, `end_device_session`
- **Installs & Apps:** `install_on_device_session`, `list_device_session_installs`, `reset_device_session_app`, `list_device_session_apps`
- **Drive & Telemetry:** `device_session_action`, `device_session_screenshot`, `device_session_ui_tree`, `device_session_logs`, `device_session_network`, `ask_device_session`, `replay_device_session`

---

## 4. Interactive MCP App Cards

Supporting clients render live interactive cards returned alongside tool outputs:

- **`duzz/device_view`** — Embeds `console.duzz.ai/embed/sessions/{id}` (WebRTC/WebCodecs H.264 stream with adaptive JPEG polling fallback), animated Bezier agent cursor, tap ripples, swipe arcs, and tabs for UI tree, logs, network, and vitals. *(Clients without MCP App iframe support, such as Cursor, receive standard image blocks.)*
- **`duzz/device_grid`** — Multi-device status overview across your active pool.

---

## 5. Coordinate & Clock Invariants

- **Coordinates:** Always integer `0–1000` relative to the displayed frame (`(0, 0)` top-left, `(500, 500)` center, `(1000, 1000)` bottom-right). Never pass raw pixel coordinates.
- **Unified monotonic clock:** Video frames, actions, UI trees, audio, device logs, and HTTP network captures share one frame clock (`ts_ms` / `frame_id`) for exact cross-signal correlation.
- **Full-stack telemetry:** Never treat screenshots as the sole source of truth. Combine visual frames with UI trees, logs, HTTP network status, vitals, and crash/ANR signals.
