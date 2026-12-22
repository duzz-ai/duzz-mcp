# Multi-Device Parallel Matrix Verification (Real Android + Real iPhone + Chrome)

Verify the same release candidate across multiple OSes simultaneously — real Android, real iOS, and Chrome — using a single `group_id` via `console_fleet(op="batch_start")`, or branch from a saved state using `checkpoint_create` + `console_fleet(op="fork")`.

---

## Pattern 1: Parallel Cross-Surface Smoke Matrix (`batch_start`)

Copy-paste this prompt to run one unified verification pass across Android, iOS, and Chrome in parallel:

```text
Run a cross-platform smoke test using Duzz MCP (console_fleet + console_drive) under group_id="release-rc1":

1. Call console_fleet(op="list_devices") to check which real iPhone, real Android (or emulator), and Chrome targets are `ready`.
2. Start all three targets in one call:
   console_fleet(
     op="batch_start",
     group_id="release-rc1",
     tags=["release-rc1", "matrix"],
     sessions=[
       {"platform": "ios", "label": "rc1-ios"},
       {"platform": "android", "label": "rc1-android"},
       {"platform": "browser", "label": "rc1-chrome"}
     ]
   )
3. Poll readiness with console_fleet(op="status", group_id="release-rc1", wait_seconds=45).
4. On each ready session:
   - Install the platform build (or navigate Chrome to https://staging.example.com).
   - Mint a read-only embed link: console_fleet(op="link", session_id="<id>", right="view", ttl_s=1800, embed=true).
   - Run the login + checkout flow via batched console_drive calls with observe=["screenshot", "ui_tree", "logs", "network", "vitals"] and query="Login|Checkout|Pay|Error".
5. Return a single Markdown comparison matrix:
   | Surface | Device | Pass/Fail | HTTP 5xx / Errors | Crashes / ANRs | Live View Link |
6. Release EVERY session in the group with console_fleet(op="end", session_id="<id>") so no hardware stays reserved.
```

---

## Pattern 2: Checkpoint & Parallel Branch Exploration (`checkpoint_create` + `fork`)

When you want to authenticate once and test multiple checkout paths (e.g., valid card, declined card, promo code) from the same starting point:

```text
1. Start a Chrome session, log into our staging account, and navigate to /cart.
2. Save a checkpoint:
   console_drive(session_id="<id>", op="checkpoint_create", params={"name": "logged-in-cart"})
3. Fork parallel sessions from that checkpoint:
   console_fleet(op="fork", session_id="<id>", checkpoint_id="<checkpoint_id>", count=2, group_id="checkout-branches")
4. Run Branch A (valid test card) and Branch B (expired test card) independently, comparing UI state, network responses, and console errors.
5. End all forked and parent sessions when done.
```

> **Scope note:** Checkpoint creation and fast restore (`~17 ms` create / `~4 ms` reported restore in live smoke tests) are measured for lightweight `browser_state` checkpoints; do not assume millisecond restore times for full Android/iOS OS disk snapshots. `console_fleet(op="fork")` is wired as a shipped capability; live fork timing varies by target surface.
