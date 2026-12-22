#!/usr/bin/env sh
# Duzz Remote MCP multi-harness installer wrapper (POSIX sh, MIT license)
# Usage:
#   curl -fsSL https://raw.githubusercontent.com/duzz-ai/duzz-mcp/main/install.sh | sh
#   curl -fsSL https://raw.githubusercontent.com/duzz-ai/duzz-mcp/main/install.sh | sh -s -- --dry-run
#   curl -fsSL https://raw.githubusercontent.com/duzz-ai/duzz-mcp/main/install.sh | sh -s -- --doctor

set -eu

MCP_URL="https://mcp.duzz.ai/mcp"
RAW_SCRIPT_URL="https://raw.githubusercontent.com/duzz-ai/duzz-mcp/main/bin/duzz-mcp-setup.mjs"

print_manual_setup() {
  cat <<EOF

Duzz Remote Devices MCP — Manual Setup (Zero Local Install, OAuth 2.1)
Endpoint: ${MCP_URL}

1. Claude Code:
   claude mcp add duzz --transport http ${MCP_URL}

2. OpenAI Codex CLI:
   codex mcp add duzz --url ${MCP_URL}
   # Or add to ~/.codex/config.toml:
   #   [mcp_servers.duzz]
   #   url = "${MCP_URL}"

3. Cursor (~/.cursor/mcp.json):
   { "mcpServers": { "duzz": { "url": "${MCP_URL}" } } }

4. Antigravity (~/.gemini/antigravity/mcp_config.json):
   { "mcpServers": { "duzz": { "serverUrl": "${MCP_URL}" } } }

5. Gemini CLI (~/.gemini/settings.json):
   { "mcpServers": { "duzz": { "httpUrl": "${MCP_URL}" } } }

6. VS Code Copilot (.vscode/mcp.json):
   { "servers": { "duzz": { "type": "http", "url": "${MCP_URL}" } } }

7. Claude Desktop (Settings -> Connectors -> Add custom connector):
   URL: ${MCP_URL} (OAuth auto-discovered)

Docs & guides: https://github.com/duzz-ai/duzz-mcp
EOF
}

node_major() {
  node -p "parseInt(process.versions.node.split('.')[0], 10)" 2>/dev/null || echo 0
}

if ! command -v node >/dev/null 2>&1; then
  printf "Note: Node.js (>=18) was not found on PATH. Skipping auto-installer.\n" >&2
  print_manual_setup
  exit 0
fi

MAJOR="$(node_major)"
if [ "$MAJOR" -lt 18 ]; then
  printf "Note: Node.js >=18 is required for duzz-mcp-setup (found v%s).\n" "$(node -v 2>/dev/null || echo unknown)" >&2
  print_manual_setup
  exit 0
fi

# Prefer local repo copy when invoked from a checkout
if [ -f "./bin/duzz-mcp-setup.mjs" ]; then
  exec node "./bin/duzz-mcp-setup.mjs" "$@"
fi

TMP_SCRIPT="$(mktemp "${TMPDIR:-/tmp}/duzz-mcp-setup.XXXXXX.mjs")"
cleanup() {
  rm -f "$TMP_SCRIPT"
}
trap cleanup EXIT INT TERM

if command -v curl >/dev/null 2>&1; then
  curl -fsSL "$RAW_SCRIPT_URL" -o "$TMP_SCRIPT"
elif command -v wget >/dev/null 2>&1; then
  wget -qO "$TMP_SCRIPT" "$RAW_SCRIPT_URL"
else
  printf "Error: neither curl nor wget is available to fetch duzz-mcp-setup.mjs.\n" >&2
  print_manual_setup
  exit 1
fi

node "$TMP_SCRIPT" "$@"
