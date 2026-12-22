#!/usr/bin/env node
/**
 * duzz-mcp-setup — Zero-dependency multi-harness installer & live OAuth doctor
 * for Duzz Remote Devices MCP (https://mcp.duzz.ai/mcp).
 *
 * License: MIT
 * Requires: Node.js >= 18 (zero external npm dependencies)
 */

import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

export const VERSION = "1.0.2";
export const MCP_URL = "https://mcp.duzz.ai/mcp";
export const OAUTH_PROTECTED_RESOURCE_URL =
  "https://mcp.duzz.ai/.well-known/oauth-protected-resource";
export const OAUTH_AUTH_SERVER_URL =
  "https://signin.duzz.ai/.well-known/oauth-authorization-server";
export const EXPECTED_AUTH_SERVER = "https://signin.duzz.ai/";
export const EXPECTED_ISSUER = "https://signin.duzz.ai";

const DEFAULT_TIMEOUT_MS = 5000;

/**
 * ANSI color helper honoring NO_COLOR and non-TTY streams.
 */
export function makeColors(enabled) {
  const wrap = (code) => (str) => (enabled ? `\x1b[${code}m${str}\x1b[0m` : str);
  return {
    green: wrap("32"),
    red: wrap("31"),
    yellow: wrap("33"),
    cyan: wrap("36"),
    dim: wrap("2"),
    bold: wrap("1"),
  };
}

/**
 * Resolve Claude Desktop config path for macOS, Linux, or Windows.
 */
export function getClaudeDesktopConfigPath(homeDir, platform = process.platform, env = process.env) {
  if (platform === "darwin") {
    return path.join(
      homeDir,
      "Library",
      "Application Support",
      "Claude",
      "claude_desktop_config.json"
    );
  }
  if (platform === "win32") {
    const appData = env.APPDATA || path.join(homeDir, "AppData", "Roaming");
    return path.join(appData, "Claude", "claude_desktop_config.json");
  }
  const xdgConfig = env.XDG_CONFIG_HOME || path.join(homeDir, ".config");
  return path.join(xdgConfig, "Claude", "claude_desktop_config.json");
}

/**
 * Check if an executable exists on PATH without invoking a shell.
 */
export function commandExists(cmd, env = process.env, platform = process.platform) {
  const pathVar = env.PATH || env.Path || "";
  const dirs = pathVar.split(path.delimiter).filter(Boolean);
  const exts =
    platform === "win32"
      ? (env.PATHEXT || ".EXE;.CMD;.BAT;.COM").split(";").filter(Boolean)
      : [""];
  for (const dir of dirs) {
    for (const ext of exts) {
      const candidate = path.join(dir, cmd + ext);
      try {
        fs.accessSync(candidate, fs.constants.X_OK);
        if (fs.statSync(candidate).isFile()) {
          return candidate;
        }
      } catch {
        // continue
      }
    }
  }
  return null;
}

/**
 * Build client definitions for a given environment (pure / testable).
 */
export function getClients({
  homeDir = os.homedir(),
  cwd = process.cwd(),
  platform = process.platform,
  env = process.env,
  hasCommand = (cmd) => Boolean(commandExists(cmd, env, platform)),
} = {}) {
  const claudeDesktopPath = getClaudeDesktopConfigPath(homeDir, platform, env);
  return [
    {
      id: "claude-code",
      name: "Claude Code",
      kind: "cli",
      configPath: "claude mcp add duzz --transport http " + MCP_URL,
      detect: () => hasCommand("claude"),
      cliCommand: "claude",
      cliArgs: ["mcp", "add", "duzz", "--transport", "http", MCP_URL],
      nextStep: "Run /mcp in Claude Code, pick 'duzz' -> Authenticate, then call whoami.",
    },
    {
      id: "cursor",
      name: "Cursor",
      kind: "json",
      configPath: path.join(homeDir, ".cursor", "mcp.json"),
      detect: () =>
        fs.existsSync(path.join(homeDir, ".cursor")) || hasCommand("cursor"),
      rootKey: "mcpServers",
      entry: { url: MCP_URL },
      nextStep: "Open Cursor Settings -> MCP and click Login next to 'duzz'.",
    },
    {
      id: "codex",
      name: "OpenAI Codex CLI",
      kind: "toml",
      configPath: path.join(homeDir, ".codex", "config.toml"),
      detect: () =>
        fs.existsSync(path.join(homeDir, ".codex")) || hasCommand("codex"),
      section: "mcp_servers.duzz",
      url: MCP_URL,
      nextStep: "Run `codex mcp login duzz` (or launch Codex) to complete OAuth sign-in.",
    },
    {
      id: "antigravity",
      name: "Antigravity",
      kind: "json",
      configPath: path.join(homeDir, ".gemini", "antigravity", "mcp_config.json"),
      detect: () => fs.existsSync(path.join(homeDir, ".gemini", "antigravity")),
      rootKey: "mcpServers",
      entry: { serverUrl: MCP_URL },
      nextStep: "Reload Antigravity MCP servers and sign in via OAuth when prompted.",
    },
    {
      id: "gemini-cli",
      name: "Gemini CLI",
      kind: "json",
      configPath: path.join(homeDir, ".gemini", "settings.json"),
      detect: () =>
        fs.existsSync(path.join(homeDir, ".gemini")) || hasCommand("gemini"),
      rootKey: "mcpServers",
      entry: { httpUrl: MCP_URL },
      nextStep: "Launch `gemini` and approve the OAuth browser prompt for 'duzz'.",
    },
    {
      id: "vscode-copilot",
      name: "VS Code Copilot",
      kind: "json",
      configPath: path.join(cwd, ".vscode", "mcp.json"),
      detect: () => fs.existsSync(path.join(cwd, ".vscode")),
      rootKey: "servers",
      entry: { type: "http", url: MCP_URL },
      nextStep: "Open VS Code Command Palette -> 'MCP: List Servers' -> start 'duzz'.",
    },
    {
      id: "claude-desktop",
      name: "Claude Desktop",
      kind: "json",
      configPath: claudeDesktopPath,
      detect: () => fs.existsSync(path.dirname(claudeDesktopPath)),
      rootKey: "mcpServers",
      entry: {
        command: "npx",
        args: ["-y", "mcp-remote", MCP_URL],
      },
      nextStep:
        "Restart Claude Desktop (or add https://mcp.duzz.ai/mcp directly under Settings -> Connectors).",
    },
  ];
}

/**
 * Format UTC timestamp suitable for backup filenames: YYYYMMDDTHHMMSSZ
 */
export function formatBackupTimestamp(date = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}` +
    `T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
  );
}

/**
 * Deep equality check for small JSON config entries.
 */
function deepEqual(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * Merge Duzz MCP entry into a JSON config string.
 * Returns { content, changed }.
 */
export function mergeJsonConfig(existingText, rootKey, serverName, entry) {
  let parsed = {};
  if (existingText && existingText.trim().length > 0) {
    try {
      parsed = JSON.parse(existingText);
    } catch (err) {
      throw new Error(`Invalid JSON (${err.message}). Fix the file manually before re-running.`);
    }
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("Expected top-level JSON object.");
    }
  }

  const currentSection = parsed[rootKey];
  if (
    currentSection !== undefined &&
    (currentSection === null || typeof currentSection !== "object" || Array.isArray(currentSection))
  ) {
    throw new Error(`Expected "${rootKey}" to be a JSON object.`);
  }

  const nextSection = { ...(currentSection || {}) };
  const alreadyMatches =
    Object.prototype.hasOwnProperty.call(nextSection, serverName) &&
    deepEqual(nextSection[serverName], entry);

  if (alreadyMatches && existingText && existingText.trim().length > 0) {
    return { content: existingText, changed: false };
  }

  nextSection[serverName] = entry;
  const nextRoot = { ...parsed, [rootKey]: nextSection };
  return {
    content: JSON.stringify(nextRoot, null, 2) + "\n",
    changed: true,
  };
}

/**
 * Merge `[mcp_servers.duzz]` with `url = "..."` into a TOML config string
 * while preserving existing sections, comments, and unrelated keys.
 */
export function mergeCodexToml(existingText, url = MCP_URL) {
  const desiredLine = `url = "${url}"`;
  if (!existingText || existingText.trim().length === 0) {
    return {
      content: `[mcp_servers.duzz]\n${desiredLine}\n`,
      changed: true,
    };
  }

  const lineEnding = existingText.includes("\r\n") ? "\r\n" : "\n";
  const lines = existingText.split(/\r?\n/);
  const sectionHeaderRe = /^\s*\[\s*mcp_servers\.duzz\s*\]\s*(?:#.*)?$/;
  const anyTableHeaderRe = /^\s*\[[^\]]+\]\s*(?:#.*)?$/;
  const urlKeyRe = /^\s*url\s*=\s*(?:"([^"]*)"|'([^']*)')\s*(?:#.*)?$/;

  let sectionStart = -1;
  for (let i = 0; i < lines.length; i++) {
    if (sectionHeaderRe.test(lines[i])) {
      sectionStart = i;
      break;
    }
  }

  if (sectionStart === -1) {
    const trimmed = existingText.replace(/\s+$/, "");
    const prefix = trimmed.length > 0 ? trimmed + lineEnding + lineEnding : "";
    return {
      content: `${prefix}[mcp_servers.duzz]${lineEnding}${desiredLine}${lineEnding}`,
      changed: true,
    };
  }

  let sectionEnd = lines.length;
  for (let i = sectionStart + 1; i < lines.length; i++) {
    if (anyTableHeaderRe.test(lines[i])) {
      sectionEnd = i;
      break;
    }
  }

  for (let i = sectionStart + 1; i < sectionEnd; i++) {
    const match = lines[i].match(urlKeyRe);
    if (match) {
      const existingUrl = match[1] ?? match[2];
      if (existingUrl === url) {
        return { content: existingText, changed: false };
      }
      const nextLines = [...lines];
      nextLines[i] = desiredLine;
      return { content: nextLines.join(lineEnding), changed: true };
    }
  }

  // Section exists without a url key — insert directly after section header.
  const nextLines = [...lines];
  nextLines.splice(sectionStart + 1, 0, desiredLine);
  let joined = nextLines.join(lineEnding);
  if (!joined.endsWith(lineEnding)) {
    joined += lineEnding;
  }
  return { content: joined, changed: true };
}

/**
 * Configure a single client (with dry-run support and automatic timestamped `.bak` backups).
 */
export function configureClient(
  client,
  {
    dryRun = false,
    now = () => new Date(),
    execCli = (cmd, args) => execFileSync(cmd, args, { stdio: "pipe", encoding: "utf8" }),
  } = {}
) {
  if (client.kind === "cli") {
    const commandStr = `${client.cliCommand} ${client.cliArgs.join(" ")}`;
    if (!client.detect()) {
      return {
        id: client.id,
        name: client.name,
        status: "skipped",
        reason: `'${client.cliCommand}' CLI not found on PATH`,
        manualCommand: commandStr,
      };
    }
    if (dryRun) {
      return {
        id: client.id,
        name: client.name,
        status: "dry-run",
        action: `Would run: ${commandStr}`,
        nextStep: client.nextStep,
      };
    }
    try {
      execCli(client.cliCommand, client.cliArgs);
      return {
        id: client.id,
        name: client.name,
        status: "configured",
        action: `Ran: ${commandStr}`,
        nextStep: client.nextStep,
      };
    } catch (err) {
      const stderr = err?.stderr ? String(err.stderr).trim() : "";
      const msg = stderr || err.message || String(err);
      if (/already exists/i.test(msg)) {
        return {
          id: client.id,
          name: client.name,
          status: "unchanged",
          action: "'duzz' is already configured in Claude Code",
          nextStep: client.nextStep,
        };
      }
      return {
        id: client.id,
        name: client.name,
        status: "error",
        error: msg,
        manualCommand: commandStr,
      };
    }
  }

  const filePath = client.configPath;
  const existed = fs.existsSync(filePath);
  const existingText = existed ? fs.readFileSync(filePath, "utf8") : "";

  let merged;
  try {
    if (client.kind === "json") {
      merged = mergeJsonConfig(existingText, client.rootKey, "duzz", client.entry);
    } else if (client.kind === "toml") {
      merged = mergeCodexToml(existingText, client.url);
    } else {
      throw new Error(`Unsupported client kind: ${client.kind}`);
    }
  } catch (err) {
    return {
      id: client.id,
      name: client.name,
      status: "error",
      configPath: filePath,
      error: err.message,
    };
  }

  if (!merged.changed) {
    return {
      id: client.id,
      name: client.name,
      status: "unchanged",
      configPath: filePath,
      nextStep: client.nextStep,
    };
  }

  if (dryRun) {
    const snippet =
      client.kind === "json"
        ? JSON.stringify({ [client.rootKey]: { duzz: client.entry } }, null, 2)
        : `[mcp_servers.duzz]\nurl = "${client.url}"`;
    return {
      id: client.id,
      name: client.name,
      status: "dry-run",
      configPath: filePath,
      action: existed
        ? `Would back up and update ${filePath}`
        : `Would create ${filePath}`,
      preview: snippet,
      nextStep: client.nextStep,
    };
  }

  let backupPath = null;
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  if (existed) {
    backupPath = `${filePath}.${formatBackupTimestamp(now())}.bak`;
    fs.copyFileSync(filePath, backupPath);
  }
  fs.writeFileSync(filePath, merged.content, "utf8");

  return {
    id: client.id,
    name: client.name,
    status: existed ? "updated" : "created",
    configPath: filePath,
    backupPath,
    nextStep: client.nextStep,
  };
}

/**
 * Timed fetch with AbortSignal timeout.
 */
async function timedFetch(fetchImpl, url, options = {}, timeoutMs = DEFAULT_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const start = performance.now();
  try {
    const res = await fetchImpl(url, { ...options, signal: controller.signal });
    const text = await res.text();
    const durationMs = Math.round(performance.now() - start);
    return { ok: true, status: res.status, headers: res.headers, text, durationMs };
  } catch (err) {
    const durationMs = Math.round(performance.now() - start);
    return {
      ok: false,
      error: err?.name === "AbortError" ? `Timed out after ${timeoutMs}ms` : err.message,
      durationMs,
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Live OAuth 2.1 + Streamable HTTP + CORS doctor.
 * Probes all 4 public endpoints concurrently (typically completes in <1s).
 */
export async function runDoctor({
  fetchImpl = globalThis.fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS,
} = {}) {
  const totalStart = performance.now();

  const [prmRes, mcpRes, corsRes, authRes] = await Promise.all([
    timedFetch(fetchImpl, OAUTH_PROTECTED_RESOURCE_URL, { method: "GET" }, timeoutMs),
    timedFetch(
      fetchImpl,
      MCP_URL,
      { method: "GET", headers: { Accept: "application/json, text/event-stream" } },
      timeoutMs
    ),
    timedFetch(
      fetchImpl,
      MCP_URL,
      {
        method: "OPTIONS",
        headers: {
          Origin: "https://claude.ai",
          "Access-Control-Request-Method": "POST",
          "Access-Control-Request-Headers": "Authorization, Content-Type, Mcp-Session-Id",
        },
      },
      timeoutMs
    ),
    timedFetch(fetchImpl, OAUTH_AUTH_SERVER_URL, { method: "GET" }, timeoutMs),
  ]);

  const checks = [];

  // 1. RFC 9728 Protected Resource Metadata
  {
    const base = {
      id: "protected-resource",
      label: "RFC 9728 Protected Resource Metadata",
      url: OAUTH_PROTECTED_RESOURCE_URL,
      durationMs: prmRes.durationMs,
    };
    if (!prmRes.ok) {
      checks.push({ ...base, pass: false, detail: prmRes.error });
    } else if (prmRes.status !== 200) {
      checks.push({ ...base, pass: false, detail: `HTTP ${prmRes.status} (expected 200)` });
    } else {
      try {
        const data = JSON.parse(prmRes.text);
        const resourceOk = data.resource === MCP_URL;
        const authServerOk =
          Array.isArray(data.authorization_servers) &&
          data.authorization_servers.some((s) =>
            String(s).replace(/\/$/, "") === EXPECTED_ISSUER
          );
        if (resourceOk && authServerOk) {
          checks.push({
            ...base,
            pass: true,
            detail: `HTTP 200 · resource=${data.resource} · auth=${data.authorization_servers[0]}`,
          });
        } else {
          checks.push({
            ...base,
            pass: false,
            detail: `Unexpected metadata (resource=${data.resource}, authorization_servers=${JSON.stringify(data.authorization_servers)})`,
          });
        }
      } catch (err) {
        checks.push({ ...base, pass: false, detail: `Invalid JSON: ${err.message}` });
      }
    }
  }

  // 2. /mcp unauthenticated OAuth 401 challenge
  {
    const base = {
      id: "mcp-endpoint",
      label: "Streamable HTTP /mcp OAuth Challenge",
      url: MCP_URL,
      durationMs: mcpRes.durationMs,
    };
    if (!mcpRes.ok) {
      checks.push({ ...base, pass: false, detail: mcpRes.error });
    } else {
      const wwwAuth = mcpRes.headers.get("www-authenticate") || "";
      const hasBearer = /\bBearer\b/i.test(wwwAuth);
      const hasResourceMeta = /resource_metadata=/i.test(wwwAuth);
      if (mcpRes.status === 401 && hasBearer && hasResourceMeta) {
        checks.push({
          ...base,
          pass: true,
          detail: "HTTP 401 · WWW-Authenticate Bearer + resource_metadata present",
        });
      } else {
        checks.push({
          ...base,
          pass: false,
          detail: `HTTP ${mcpRes.status} · WWW-Authenticate="${wwwAuth || "<missing>"}" (expected 401 Bearer + resource_metadata)`,
        });
      }
    }
  }

  // 3. OPTIONS CORS preflight
  {
    const base = {
      id: "mcp-cors",
      label: "Streamable HTTP /mcp CORS Preflight (OPTIONS)",
      url: MCP_URL,
      durationMs: corsRes.durationMs,
    };
    if (!corsRes.ok) {
      checks.push({ ...base, pass: false, detail: corsRes.error });
    } else {
      const allowOrigin = corsRes.headers.get("access-control-allow-origin") || "";
      const allowMethods = corsRes.headers.get("access-control-allow-methods") || "";
      const allowHeaders = corsRes.headers.get("access-control-allow-headers") || "";
      const statusOk = corsRes.status === 200 || corsRes.status === 204;
      const originOk = allowOrigin === "*" || allowOrigin === "https://claude.ai";
      const methodsOk = /\bPOST\b/i.test(allowMethods);
      const headersOk =
        /\bAuthorization\b/i.test(allowHeaders) && /\bMcp-Session-Id\b/i.test(allowHeaders);
      if (statusOk && originOk && methodsOk && headersOk) {
        checks.push({
          ...base,
          pass: true,
          detail: `HTTP ${corsRes.status} · origin=${allowOrigin} · methods=${allowMethods}`,
        });
      } else {
        checks.push({
          ...base,
          pass: false,
          detail: `HTTP ${corsRes.status} · origin="${allowOrigin}" · methods="${allowMethods}" · headers="${allowHeaders}"`,
        });
      }
    }
  }

  // 4. RFC 8414 Authorization Server Metadata
  {
    const base = {
      id: "oauth-auth-server",
      label: "RFC 8414 OAuth Authorization Server",
      url: OAUTH_AUTH_SERVER_URL,
      durationMs: authRes.durationMs,
    };
    if (!authRes.ok) {
      checks.push({ ...base, pass: false, detail: authRes.error });
    } else if (authRes.status !== 200) {
      checks.push({ ...base, pass: false, detail: `HTTP ${authRes.status} (expected 200)` });
    } else {
      try {
        const data = JSON.parse(authRes.text);
        const issuerOk =
          String(data.issuer || "").replace(/\/$/, "") === EXPECTED_ISSUER;
        const pkceOk =
          Array.isArray(data.code_challenge_methods_supported) &&
          data.code_challenge_methods_supported.includes("S256");
        const regOk = Boolean(
          data.client_id_metadata_document_supported || data.registration_endpoint
        );
        if (issuerOk && pkceOk && regOk) {
          const regModes = [
            data.client_id_metadata_document_supported ? "CIMD" : null,
            data.registration_endpoint ? "DCR" : null,
          ]
            .filter(Boolean)
            .join("+");
          checks.push({
            ...base,
            pass: true,
            detail: `HTTP 200 · PKCE S256 · ${regModes} · issuer=${data.issuer}`,
          });
        } else {
          checks.push({
            ...base,
            pass: false,
            detail: `Missing required OAuth 2.1 fields (issuer=${data.issuer}, pkce=${JSON.stringify(data.code_challenge_methods_supported)})`,
          });
        }
      } catch (err) {
        checks.push({ ...base, pass: false, detail: `Invalid JSON: ${err.message}` });
      }
    }
  }

  const totalMs = Math.round(performance.now() - totalStart);
  const allPassed = checks.every((c) => c.pass);
  return { allPassed, totalMs, checks };
}

/**
 * Parse CLI arguments.
 */
export function parseArgs(argv) {
  const opts = {
    dryRun: false,
    doctor: false,
    list: false,
    json: false,
    help: false,
    version: false,
    clients: [],
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--dry-run" || arg === "-n") {
      opts.dryRun = true;
    } else if (arg === "--doctor") {
      opts.doctor = true;
    } else if (arg === "--list" || arg === "-l") {
      opts.list = true;
    } else if (arg === "--json") {
      opts.json = true;
    } else if (arg === "--help" || arg === "-h") {
      opts.help = true;
    } else if (arg === "--version" || arg === "-v") {
      opts.version = true;
    } else if (arg === "--client" || arg === "-c") {
      const next = argv[++i];
      if (!next || next.startsWith("-")) {
        throw new Error("--client requires a value (e.g. --client cursor or --client all)");
      }
      for (const item of next.split(",")) {
        const trimmed = item.trim().toLowerCase();
        if (trimmed) opts.clients.push(trimmed);
      }
    } else if (arg.startsWith("--client=")) {
      const val = arg.slice("--client=".length);
      for (const item of val.split(",")) {
        const trimmed = item.trim().toLowerCase();
        if (trimmed) opts.clients.push(trimmed);
      }
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
  }

  return opts;
}

export function renderHelp() {
  return `duzz-mcp-setup v${VERSION} — Multi-client installer & OAuth 2.1 doctor for Duzz Remote MCP

Endpoint: ${MCP_URL} (Remote OAuth 2.1 + PKCE S256 · Zero API keys)

Usage:
  duzz-mcp-setup [options]

Options:
  --dry-run, -n             Preview detected clients & exact file changes without writing
  --client, -c <names>      Configure specific client(s), comma-separated, or "all"
                            Supported: claude-code, cursor, codex, antigravity,
                                       gemini-cli, vscode-copilot, claude-desktop
  --doctor                  Probe live Duzz OAuth 2.1, /mcp, and CORS endpoints (<1s)
  --list, -l                Show all supported clients, config paths, and detection status
  --json                    Output machine-readable JSON (works with --doctor, --dry-run, --list)
  --version, -v             Print version
  --help, -h                Show this help

Examples:
  node bin/duzz-mcp-setup.mjs --doctor
  node bin/duzz-mcp-setup.mjs --dry-run
  node bin/duzz-mcp-setup.mjs --client cursor,codex
  node bin/duzz-mcp-setup.mjs --client all --dry-run
`;
}

/**
 * Main CLI runner (accepts injected dependencies for deterministic tests).
 */
export async function main(
  argv = process.argv.slice(2),
  {
    stdout = process.stdout,
    stderr = process.stderr,
    homeDir = os.homedir(),
    cwd = process.cwd(),
    platform = process.platform,
    env = process.env,
    fetchImpl = globalThis.fetch,
    hasCommand,
    execCli,
    now,
  } = {}
) {
  let opts;
  try {
    opts = parseArgs(argv);
  } catch (err) {
    stderr.write(`Error: ${err.message}\nRun with --help for usage.\n`);
    return 2;
  }

  if (opts.help) {
    stdout.write(renderHelp());
    return 0;
  }

  if (opts.version) {
    stdout.write(`duzz-mcp-setup ${VERSION}\n`);
    return 0;
  }

  const useColor = Boolean(stdout.isTTY && !env.NO_COLOR && !opts.json);
  const c = makeColors(useColor);

  if (opts.doctor) {
    const report = await runDoctor({ fetchImpl });
    if (opts.json) {
      stdout.write(JSON.stringify(report, null, 2) + "\n");
      return report.allPassed ? 0 : 1;
    }
    stdout.write(
      `\n${c.bold("Duzz MCP Live OAuth 2.1 Doctor")} ${c.dim(`(${MCP_URL})`)}\n\n`
    );
    for (const check of report.checks) {
      const icon = check.pass ? c.green("✔") : c.red("✖");
      const status = check.pass ? c.green("PASS") : c.red("FAIL");
      stdout.write(
        `  ${icon} ${c.bold(check.label)} ${c.dim(`(${check.durationMs}ms)`)}  [${status}]\n`
      );
      stdout.write(`    ${c.dim(check.url)}\n`);
      stdout.write(`    ${check.pass ? c.dim(check.detail) : c.red(check.detail)}\n`);
    }
    const passedCount = report.checks.filter((x) => x.pass).length;
    const summary = report.allPassed
      ? c.green(`All ${passedCount}/${report.checks.length} checks passed in ${report.totalMs}ms.`)
      : c.red(`${passedCount}/${report.checks.length} checks passed in ${report.totalMs}ms.`);
    stdout.write(`\n  ${summary}\n\n`);
    return report.allPassed ? 0 : 1;
  }

  const allClients = getClients({ homeDir, cwd, platform, env, hasCommand });

  if (opts.list) {
    const rows = allClients.map((cl) => ({
      id: cl.id,
      name: cl.name,
      detected: Boolean(cl.detect()),
      configPath: cl.configPath,
    }));
    if (opts.json) {
      stdout.write(JSON.stringify(rows, null, 2) + "\n");
      return 0;
    }
    stdout.write(`\n${c.bold("Supported MCP Clients")}\n\n`);
    for (const row of rows) {
      const badge = row.detected ? c.green("detected") : c.dim("not detected");
      stdout.write(
        `  ${c.cyan(row.id.padEnd(16))} ${row.name.padEnd(18)} [${badge}]\n` +
          `  ${" ".repeat(16)} ${c.dim(row.configPath)}\n`
      );
    }
    stdout.write("\n");
    return 0;
  }

  let selectedClients;
  if (opts.clients.length > 0) {
    if (opts.clients.includes("all")) {
      selectedClients = allClients;
    } else {
      const byId = new Map(allClients.map((cl) => [cl.id, cl]));
      selectedClients = [];
      for (const req of opts.clients) {
        if (!byId.has(req)) {
          const valid = allClients.map((cl) => cl.id).join(", ");
          stderr.write(`Error: Unknown client "${req}". Valid clients: ${valid}, all\n`);
          return 2;
        }
        if (!selectedClients.some((cl) => cl.id === req)) {
          selectedClients.push(byId.get(req));
        }
      }
    }
  } else {
    selectedClients = allClients.filter((cl) => cl.detect());
  }

  if (selectedClients.length === 0) {
    if (opts.json) {
      stdout.write(JSON.stringify({ dryRun: opts.dryRun, endpoint: MCP_URL, results: [] }, null, 2) + "\n");
      return 0;
    }
    stdout.write(
      `\n${c.yellow("No supported MCP clients were auto-detected.")}\n` +
        `Specify one explicitly, for example:\n` +
        `  ${c.cyan("node bin/duzz-mcp-setup.mjs --client cursor")}\n` +
        `  ${c.cyan("node bin/duzz-mcp-setup.mjs --client claude-code")}\n` +
        `Or run ${c.cyan("--list")} to inspect all supported targets.\n\n`
    );
    return 0;
  }

  const results = selectedClients.map((client) =>
    configureClient(client, { dryRun: opts.dryRun, now, execCli })
  );

  const hasErrors = results.some((r) => r.status === "error");

  if (opts.json) {
    stdout.write(
      JSON.stringify({ dryRun: opts.dryRun, endpoint: MCP_URL, results }, null, 2) + "\n"
    );
    return hasErrors ? 1 : 0;
  }

  const header = opts.dryRun
    ? `${c.bold("Duzz MCP Setup (Dry Run)")} ${c.dim("— no files modified")}`
    : `${c.bold("Duzz MCP Setup")} ${c.dim(`(${MCP_URL})`)}`;
  stdout.write(`\n${header}\n\n`);

  for (const r of results) {
    if (r.status === "created" || r.status === "updated" || r.status === "configured") {
      stdout.write(`  ${c.green("✔")} ${c.bold(r.name)} (${r.status})\n`);
      if (r.configPath) stdout.write(`    ${c.dim("Config:")} ${r.configPath}\n`);
      if (r.action) stdout.write(`    ${c.dim(r.action)}\n`);
      if (r.backupPath) stdout.write(`    ${c.dim("Backup:")} ${r.backupPath}\n`);
      if (r.nextStep) stdout.write(`    ${c.cyan("Next:")}   ${r.nextStep}\n`);
    } else if (r.status === "unchanged") {
      stdout.write(`  ${c.green("✔")} ${c.bold(r.name)} ${c.dim("(already configured)")}\n`);
      if (r.configPath) stdout.write(`    ${c.dim("Config:")} ${r.configPath}\n`);
    } else if (r.status === "dry-run") {
      stdout.write(`  ${c.cyan("•")} ${c.bold(r.name)} ${c.dim("(dry-run)")}\n`);
      stdout.write(`    ${r.action}\n`);
      if (r.preview) {
        const indented = r.preview
          .trimEnd()
          .split("\n")
          .map((l) => `      ${c.dim(l)}`)
          .join("\n");
        stdout.write(`${indented}\n`);
      }
    } else if (r.status === "skipped") {
      stdout.write(`  ${c.yellow("!")} ${c.bold(r.name)} ${c.yellow("(skipped)")}: ${r.reason}\n`);
      if (r.manualCommand) stdout.write(`    ${c.dim("Manual:")} ${r.manualCommand}\n`);
    } else if (r.status === "error") {
      stdout.write(`  ${c.red("✖")} ${c.bold(r.name)} ${c.red("(error)")}: ${r.error}\n`);
      if (r.manualCommand) stdout.write(`    ${c.dim("Manual:")} ${r.manualCommand}\n`);
    }
  }

  stdout.write(
    `\n  ${c.dim("Tip:")} Run ${c.cyan("node bin/duzz-mcp-setup.mjs --doctor")} to verify live OAuth 2.1 connectivity.\n\n`
  );
  return hasErrors ? 1 : 0;
}

const isDirectRun =
  process.argv[1] &&
  pathToFileURL(fs.realpathSync(process.argv[1])).href === import.meta.url;

if (isDirectRun) {
  const code = await main(process.argv.slice(2));
  process.exit(code);
}
