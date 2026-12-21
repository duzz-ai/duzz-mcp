#!/usr/bin/env bash
set -euo pipefail

claude mcp add duzz --transport http https://mcp.duzz.ai/mcp
echo "Added 'duzz'. Run /mcp inside Claude Code to complete OAuth sign-in."
