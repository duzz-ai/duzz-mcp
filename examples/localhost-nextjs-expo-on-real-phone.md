# Testing Localhost Next.js or Expo / Metro on a Real Cloud Phone

Test an uncommitted local dev server — such as Next.js (`localhost:3000`), Vite (`localhost:5173`), or Expo/Metro (`localhost:8081`) — on a real physical Android or iOS device without deploying to staging first.

## How Duzz Reverse Localhost Tunnels Work (Read First)

`console_drive(op="tunnel_open")` provisions a **cell-side TCP proxy** on the remote device host and returns a **WebSocket relay URL (`ws_url`)**.

> **Important honesty note:** `tunnel_open` does **not** magically reach `127.0.0.1` on your laptop by itself — the remote MCP server has no inbound network path to your machine. You must pair the returned `ws_url` with a **local WebSocket-to-TCP relay client** running on your workstation that bridges `ws_url` ↔ `127.0.0.1:<local_port>`.
>
> *(If you prefer zero local relay setup, expose your dev server via a staging/preview URL or Cloudflare Tunnel / Tailscale Funnel and navigate the device directly to that HTTPS URL.)*

---

## Workflow 1: Reverse Tunnel via `console_drive(op="tunnel_open")`

### 1. Start your local dev server

```bash
# Next.js
npm run dev -- --port 3000

# Or Expo / Metro
npx expo start --port 8081
```

### 2. Copy-paste prompt for your AI coding agent

```text
Using Duzz MCP (console_fleet + console_drive):

1. Start a real Android phone (or Android emulator / Chrome) session via console_fleet(op="start", platform="android", wait_seconds=45, label="local-nextjs-check").
2. Open a reverse tunnel from device port 3000 to my workstation target port 3000:
   console_drive(
     session_id="<id>",
     op="tunnel_open",
     params={
       "device_port": 3000,
       "target_host": "127.0.0.1",
       "target_port": 3000,
       "protocol": "tcp"
     }
   )
   (Allowed device ports: 1024–65535.)
3. Print the returned `ws_url` and wait for me to confirm my local WS-to-TCP relay client is connected to localhost:3000.
4. Once I confirm, open http://127.0.0.1:3000 on the device, walk through the responsive mobile nav and signup form, and inspect:
   - Screenshot + UI tree (query="Menu|Sign up|Error")
   - Browser/device console logs
   - HTTP network failures (4xx/5xx or CORS errors)
5. When verification is done, close the tunnel with console_drive(session_id="<id>", op="tunnel_close", ...) and release the device with console_fleet(op="end", session_id="<id>").
```

### 3. Manage active tunnels

- List open tunnels: `console_drive(session_id="<id>", op="tunnel_list")`
- Close a tunnel: `console_drive(session_id="<id>", op="tunnel_close", params={"tunnel_id": "<tunnel_id>"})`

---

## Workflow 2: Zero-Relay Alternative (HTTPS Preview URL)

When testing quick UI changes where you don't want to run a local WS relay client:

1. Start a temporary public HTTPS tunnel to your local server (for example `cloudflared tunnel --url http://localhost:3000`) or use your Vercel/Netlify PR preview URL.
2. Prompt your agent:

```text
Start a real iPhone or Android session on Duzz, navigate to https://<preview-url>, verify mobile viewport layout, touch targets, console logs, and network requests, return a read-only embed link, and end the session.
```

---

## Safety Reminders

- Use **staging / test data only** when pointing cloud devices at local dev backends.
- Always close tunnels and call `console_fleet(op="end", session_id=...)` when finished so ports and hardware are released cleanly.
