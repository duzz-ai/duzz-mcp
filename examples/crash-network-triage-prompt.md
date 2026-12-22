# Full-Stack Crash & Network 5xx Triage Prompt (Never Vision-Only)

Screenshots alone rarely tell you *why* a checkout spinner hung or why a screen flashed blank. Duzz streams video frames, structured `@eN` UI trees, device/app logs (logcat, syslog, browser console), captured HTTP traffic, and crash/ANR vitals onto **one monotonic clock (`ts_ms` / `frame_id`)**.

Use this prompt in Claude Code, Cursor, Codex, or Antigravity to get a root-cause report backed by correlated signals — not guesswork from a single PNG.

---

## Copy-Paste Triage Prompt

```text
Triage the intermittent failure in our staging app using Duzz MCP (console_fleet + console_drive).
Do NOT rely on screenshots alone — correlate visual frames, UI tree, logs, HTTP network, and vitals on the shared timeline:

1. Start a session on the target device (e.g. console_fleet(op="start", platform="android", wait_seconds=45, label="crash-triage")) and install/launch our staging build (or open our staging URL in Chrome).
2. Before reproducing, capture a baseline:
   - console_drive(session_id="<id>", observe=["ui_tree", "logs", "network", "vitals"], query="Login|Submit|Error|Retry")
   - Record `next_since_ms` from logs/network so subsequent checks only fetch incremental deltas.
3. Reproduce the failing user journey in batched console_drive calls:
   - Check the 5-state `effect` field (`confirmed` / `partial` / `unverifiable` / `suspected_noop` / `refused`) on every batch.
   - If `effect == "suspected_noop"`, inspect the filtered UI tree (`elements_complete`) and `recovery_hint` before retrying.
4. Immediately after the failure occurs:
   - Pull `console_drive(session_id="<id>", op="vitals")` to check foreground app, crashes, ANRs, FPS, CPU, and RAM.
   - Pull incremental logs and network entries (`observe=["logs", "network", "ui_tree", "screenshot"]`) and filter failed requests (HTTP 4xx/5xx, timeouts, TLS/CORS failures).
   - Generate a visual filmstrip around the failure with `console_drive(session_id="<id>", op="contact_sheet", params={"count": 6, "width": 320})`.
   - Mint a read-only presigned link (`console_fleet(op="link", session_id="<id>", right="view", ttl_s=3600, embed=true)`) so engineers can inspect the exact timeline.
5. Produce a structured root-cause summary:
   - Failing step & `frame_id` / `ts_ms`
   - Exact HTTP endpoint, status code, and timing
   - Matching logcat / syslog / console stack trace lines
   - Vitals crash/ANR summary
   - Read-only Duzz session link
   - Suggested code fix in this repo
6. End the session with `console_fleet(op="end", session_id="<id>")`.
```

---

## Tips for Lean Token Usage

- **Filter UI trees with pipe-OR `query`:** Passing `query="Pay|Error|Retry|Dialog"` preserves ancestor context and original `@eN` refs while cutting payload size dramatically (live verified `-92.7%` payload / `-95.3%` nodes on a 64-node tree; `-99.7%` on a 1,000-node local benchmark).
- **Use incremental `next_since_ms`:** Avoid re-reading hundreds of earlier boot logs on every turn.
- **Let humans jump in safely:** If a teammate clicks **Take Over** in the live view link to inspect the state manually, `console_drive` cleanly returns `HTTP 409 control_paused_by_human` instead of fighting their cursor.
