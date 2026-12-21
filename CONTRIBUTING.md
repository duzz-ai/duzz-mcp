# Contributing to `duzz-mcp`

This repository hosts public connection configs, documentation, and registry manifests (`server.json`, `glama.json`, `smithery.yaml`) for the hosted Duzz Remote MCP server at `https://mcp.duzz.ai/mcp`.

## What Belongs Here

- Client setup recipes under `configs/` (verified against real client versions)
- Improvements to `docs/` and troubleshooting guides
- Schema updates to `server.json`, `glama.json`, and `smithery.yaml`

## Before Opening a PR

1. Validate JSON files:
   ```bash
   python3 -m json.tool server.json > /dev/null
   python3 -m json.tool glama.json > /dev/null
   for f in configs/*.json; do python3 -m json.tool "$f" > /dev/null; done
   ```
2. Keep descriptions clear, factual, and free of secrets or customer-specific data.
3. Verify `server.json` still validates against `https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json`.
