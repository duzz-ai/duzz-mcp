import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

import {
  MCP_URL,
  OAUTH_PROTECTED_RESOURCE_URL,
  OAUTH_AUTH_SERVER_URL,
  mergeJsonConfig,
  mergeCodexToml,
  getClients,
  configureClient,
  runDoctor,
  parseArgs,
  main,
} from "../bin/duzz-mcp-setup.mjs";

function makeTempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "duzz-mcp-test-"));
}

function captureStream() {
  let buf = "";
  return {
    isTTY: false,
    write(chunk) {
      buf += String(chunk);
    },
    text() {
      return buf;
    },
  };
}

test("mergeJsonConfig creates new config and preserves existing servers", () => {
  const fresh = mergeJsonConfig("", "mcpServers", "duzz", { url: MCP_URL });
  assert.equal(fresh.changed, true);
  assert.deepEqual(JSON.parse(fresh.content), {
    mcpServers: { duzz: { url: MCP_URL } },
  });

  const existing = JSON.stringify(
    {
      theme: "dark",
      mcpServers: {
        other: { url: "https://other.example/mcp" },
      },
    },
    null,
    2
  );
  const updated = mergeJsonConfig(existing, "mcpServers", "duzz", { url: MCP_URL });
  assert.equal(updated.changed, true);
  const parsed = JSON.parse(updated.content);
  assert.equal(parsed.theme, "dark");
  assert.deepEqual(parsed.mcpServers.other, { url: "https://other.example/mcp" });
  assert.deepEqual(parsed.mcpServers.duzz, { url: MCP_URL });

  // Idempotent second merge
  const repeat = mergeJsonConfig(updated.content, "mcpServers", "duzz", { url: MCP_URL });
  assert.equal(repeat.changed, false);
});

test("mergeJsonConfig rejects malformed JSON safely", () => {
  assert.throws(
    () => mergeJsonConfig("{ invalid json", "mcpServers", "duzz", { url: MCP_URL }),
    /Invalid JSON/
  );
});

test("mergeCodexToml creates, appends, updates in place, and stays idempotent", () => {
  const created = mergeCodexToml("");
  assert.equal(created.changed, true);
  assert.equal(created.content, `[mcp_servers.duzz]\nurl = "${MCP_URL}"\n`);

  const existingOther = `model = "gpt-5"\n\n[mcp_servers.other]\nurl = "https://other.example/mcp"\n`;
  const appended = mergeCodexToml(existingOther);
  assert.equal(appended.changed, true);
  assert.match(appended.content, /\[mcp_servers\.other\]/);
  assert.match(appended.content, /\[mcp_servers\.duzz\]\nurl = "https:\/\/mcp\.duzz\.ai\/mcp"/);

  // Idempotent on already-configured file
  const unchanged = mergeCodexToml(appended.content);
  assert.equal(unchanged.changed, false);

  // Updates stale URL inside existing [mcp_servers.duzz] without duplicating header
  const stale = `# comment\n[mcp_servers.duzz]\nurl = "https://old.example/mcp"\nenabled = true\n\n[profiles.dev]\n`;
  const fixed = mergeCodexToml(stale);
  assert.equal(fixed.changed, true);
  assert.equal((fixed.content.match(/\[mcp_servers\.duzz\]/g) || []).length, 1);
  assert.match(fixed.content, /url = "https:\/\/mcp\.duzz\.ai\/mcp"/);
  assert.match(fixed.content, /enabled = true/);
  assert.match(fixed.content, /\[profiles\.dev\]/);

  // Inserts url when section exists without url key
  const noUrl = `[mcp_servers.duzz]\nenabled = true\n`;
  const inserted = mergeCodexToml(noUrl);
  assert.equal(inserted.changed, true);
  assert.match(inserted.content, /\[mcp_servers\.duzz\]\nurl = "https:\/\/mcp\.duzz\.ai\/mcp"\nenabled = true/);
});

test("configureClient creates timestamped .bak backups on updates and leaves files untouched in --dry-run", () => {
  const root = makeTempDir();
  try {
    const homeDir = path.join(root, "home");
    const cwd = path.join(root, "proj");
    fs.mkdirSync(path.join(homeDir, ".cursor"), { recursive: true });
    fs.mkdirSync(path.join(cwd, ".vscode"), { recursive: true });

    const cursorFile = path.join(homeDir, ".cursor", "mcp.json");
    const original = JSON.stringify({ mcpServers: { existing: { url: "https://a.test" } } }, null, 2) + "\n";
    fs.writeFileSync(cursorFile, original, "utf8");

    const clients = getClients({
      homeDir,
      cwd,
      platform: "darwin",
      env: {},
      hasCommand: () => false,
    });
    const cursor = clients.find((c) => c.id === "cursor");
    const vscode = clients.find((c) => c.id === "vscode-copilot");

    // Dry run must NOT modify or create files and must NOT dump unrelated keys/secrets
    const dryRes = configureClient(cursor, { dryRun: true });
    assert.equal(dryRes.status, "dry-run");
    assert.equal(fs.readFileSync(cursorFile, "utf8"), original);
    assert.equal(fs.readdirSync(path.join(homeDir, ".cursor")).length, 1);
    assert.doesNotMatch(dryRes.preview, /https:\/\/a\.test/);
    assert.match(dryRes.preview, /https:\/\/mcp\.duzz\.ai\/mcp/);

    const fixedDate = () => new Date("2026-12-22T09:30:00Z");
    const updatedRes = configureClient(cursor, { dryRun: false, now: fixedDate });
    assert.equal(updatedRes.status, "updated");
    assert.equal(updatedRes.backupPath, `${cursorFile}.20261222T093000Z.bak`);
    assert.equal(fs.readFileSync(updatedRes.backupPath, "utf8"), original);
    const parsedCursor = JSON.parse(fs.readFileSync(cursorFile, "utf8"));
    assert.deepEqual(parsedCursor.mcpServers.duzz, { url: MCP_URL });
    assert.deepEqual(parsedCursor.mcpServers.existing, { url: "https://a.test" });

    // Second run is idempotent and does NOT create another backup
    const secondRes = configureClient(cursor, { dryRun: false, now: fixedDate });
    assert.equal(secondRes.status, "unchanged");
    assert.equal(secondRes.backupPath, undefined);

    // VS Code Copilot creates new .vscode/mcp.json with `servers` key
    const vscodeRes = configureClient(vscode, { dryRun: false });
    assert.equal(vscodeRes.status, "created");
    assert.deepEqual(JSON.parse(fs.readFileSync(vscode.configPath, "utf8")), {
      servers: { duzz: { type: "http", url: MCP_URL } },
    });
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("configureClient handles Claude Code CLI in dry-run, apply, and missing-binary modes", () => {
  const calls = [];
  const detectedClients = getClients({
    homeDir: "/tmp/nonexistent-home",
    cwd: "/tmp/nonexistent-cwd",
    platform: "darwin",
    env: {},
    hasCommand: (cmd) => cmd === "claude",
  });
  const claude = detectedClients.find((c) => c.id === "claude-code");

  const dry = configureClient(claude, {
    dryRun: true,
    execCli: (...a) => calls.push(a),
  });
  assert.equal(dry.status, "dry-run");
  assert.equal(calls.length, 0);

  const applied = configureClient(claude, {
    dryRun: false,
    execCli: (cmd, args) => calls.push([cmd, args]),
  });
  assert.equal(applied.status, "configured");
  assert.deepEqual(calls, [
    ["claude", ["mcp", "add", "duzz", "--transport", "http", MCP_URL]],
  ]);

  const missingClients = getClients({
    homeDir: "/tmp/nonexistent-home",
    cwd: "/tmp/nonexistent-cwd",
    platform: "darwin",
    env: {},
    hasCommand: () => false,
  });
  const skipped = configureClient(
    missingClients.find((c) => c.id === "claude-code"),
    { dryRun: false }
  );
  assert.equal(skipped.status, "skipped");
  assert.match(skipped.manualCommand, /claude mcp add duzz --transport http/);
});

test("main configures all 7 clients cleanly via --client all", async () => {
  const root = makeTempDir();
  try {
    const homeDir = path.join(root, "home");
    const cwd = path.join(root, "proj");
    fs.mkdirSync(homeDir, { recursive: true });
    fs.mkdirSync(cwd, { recursive: true });

    const out = captureStream();
    const err = captureStream();
    const cliCalls = [];

    const code = await main(["--client", "all", "--json"], {
      stdout: out,
      stderr: err,
      homeDir,
      cwd,
      platform: "darwin",
      env: {},
      hasCommand: (cmd) => cmd === "claude",
      execCli: (cmd, args) => cliCalls.push([cmd, args]),
    });

    assert.equal(code, 0, err.text());
    const payload = JSON.parse(out.text());
    assert.equal(payload.results.length, 7);
    assert.equal(cliCalls.length, 1);

    // Verify exact schemas written for each file-based client
    assert.deepEqual(
      JSON.parse(fs.readFileSync(path.join(homeDir, ".cursor", "mcp.json"), "utf8")),
      { mcpServers: { duzz: { url: MCP_URL } } }
    );
    assert.equal(
      fs.readFileSync(path.join(homeDir, ".codex", "config.toml"), "utf8"),
      `[mcp_servers.duzz]\nurl = "${MCP_URL}"\n`
    );
    assert.deepEqual(
      JSON.parse(
        fs.readFileSync(path.join(homeDir, ".gemini", "antigravity", "mcp_config.json"), "utf8")
      ),
      { mcpServers: { duzz: { serverUrl: MCP_URL } } }
    );
    assert.deepEqual(
      JSON.parse(fs.readFileSync(path.join(homeDir, ".gemini", "settings.json"), "utf8")),
      { mcpServers: { duzz: { httpUrl: MCP_URL } } }
    );
    assert.deepEqual(
      JSON.parse(fs.readFileSync(path.join(cwd, ".vscode", "mcp.json"), "utf8")),
      { servers: { duzz: { type: "http", url: MCP_URL } } }
    );
    assert.deepEqual(
      JSON.parse(
        fs.readFileSync(
          path.join(
            homeDir,
            "Library",
            "Application Support",
            "Claude",
            "claude_desktop_config.json"
          ),
          "utf8"
        )
      ),
      {
        mcpServers: {
          duzz: { command: "npx", args: ["-y", "mcp-remote", MCP_URL] },
        },
      }
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("parseArgs validates flags and rejects unknown clients/options", async () => {
  const parsed = parseArgs(["--dry-run", "--client", "cursor,codex", "--json"]);
  assert.equal(parsed.dryRun, true);
  assert.equal(parsed.json, true);
  assert.deepEqual(parsed.clients, ["cursor", "codex"]);

  assert.throws(() => parseArgs(["--unknown-flag"]), /Unknown option/);

  const out = captureStream();
  const err = captureStream();
  const code = await main(["--client", "not-a-client"], {
    stdout: out,
    stderr: err,
    env: {},
  });
  assert.equal(code, 2);
  assert.match(err.text(), /Unknown client "not-a-client"/);
});

test("runDoctor passes when all 4 OAuth/MCP/CORS probes return valid responses", async () => {
  const mockFetch = async (url, options = {}) => {
    if (url === OAUTH_PROTECTED_RESOURCE_URL) {
      return new Response(
        JSON.stringify({
          resource: MCP_URL,
          authorization_servers: ["https://signin.duzz.ai/"],
          bearer_methods_supported: ["header"],
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      );
    }
    if (url === MCP_URL && options.method === "GET") {
      return new Response(JSON.stringify({ error: "invalid_token" }), {
        status: 401,
        headers: {
          "www-authenticate":
            'Bearer error="invalid_token", resource_metadata="https://mcp.duzz.ai/.well-known/oauth-protected-resource/mcp"',
        },
      });
    }
    if (url === MCP_URL && options.method === "OPTIONS") {
      return new Response("OK", {
        status: 200,
        headers: {
          "access-control-allow-origin": "*",
          "access-control-allow-methods": "GET, POST, DELETE, OPTIONS",
          "access-control-allow-headers": "Accept, Authorization, Content-Type, Mcp-Session-Id",
        },
      });
    }
    if (url === OAUTH_AUTH_SERVER_URL) {
      return new Response(
        JSON.stringify({
          issuer: "https://signin.duzz.ai",
          code_challenge_methods_supported: ["S256"],
          client_id_metadata_document_supported: true,
          registration_endpoint: "https://signin.duzz.ai/oauth2/register",
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      );
    }
    throw new Error(`Unexpected URL: ${url}`);
  };

  const report = await runDoctor({ fetchImpl: mockFetch });
  assert.equal(report.allPassed, true);
  assert.equal(report.checks.length, 4);
  for (const check of report.checks) {
    assert.equal(check.pass, true, `${check.id}: ${check.detail}`);
  }
});

test("runDoctor surfaces failures accurately when probes fail", async () => {
  const failingFetch = async (url, options = {}) => {
    if (url === OAUTH_PROTECTED_RESOURCE_URL) {
      return new Response("server error", { status: 500 });
    }
    if (url === MCP_URL && options.method === "GET") {
      return new Response("ok", { status: 200 });
    }
    if (url === MCP_URL && options.method === "OPTIONS") {
      return new Response("", { status: 200, headers: {} });
    }
    if (url === OAUTH_AUTH_SERVER_URL) {
      return new Response(
        JSON.stringify({ issuer: "https://signin.duzz.ai", code_challenge_methods_supported: ["plain"] }),
        { status: 200 }
      );
    }
    throw new Error("boom");
  };

  const report = await runDoctor({ fetchImpl: failingFetch });
  assert.equal(report.allPassed, false);
  assert.equal(report.checks.filter((c) => !c.pass).length, 4);
});
