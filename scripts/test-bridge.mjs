#!/usr/bin/env node
/**
 * Drives mirli-mcp.mjs the way an MCP client does, over stdio.
 *
 *   node scripts/test-bridge.mjs            needs the Mirli app running
 *
 * Checks: initialize, tools/list (every tool has a title), a read-only
 * tools/call, and that a wrong address answers with a readable error instead
 * of hanging.
 */

import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";

const BRIDGE = fileURLToPath(new URL("../plugins/mirli/bridge/mirli-mcp.mjs", import.meta.url));

function start(env = {}) {
  const child = spawn(process.execPath, [BRIDGE], { env: { ...process.env, ...env }, stdio: ["pipe", "pipe", "pipe"] });
  const waiting = new Map();
  createInterface({ input: child.stdout }).on("line", (line) => {
    const msg = JSON.parse(line);
    if (msg.id !== undefined && waiting.has(msg.id)) {
      waiting.get(msg.id)(msg);
      waiting.delete(msg.id);
    }
  });
  let next = 1;
  const request = (method, params) =>
    new Promise((resolve, reject) => {
      const id = next++;
      waiting.set(id, resolve);
      child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
      setTimeout(() => reject(new Error(`${method} timed out`)), 60_000);
    });
  const notify = (method, params) => child.stdin.write(JSON.stringify({ jsonrpc: "2.0", method, params }) + "\n");
  const stop = () => new Promise((r) => { child.on("exit", r); child.stdin.end(); });
  return { request, notify, stop };
}

const check = (ok, what) => {
  if (!ok) throw new Error(`FAIL: ${what}`);
  console.log(`ok   ${what}`);
};

const init = {
  protocolVersion: "2025-06-18",
  capabilities: {},
  clientInfo: { name: "mirli-mcp-test", version: "0" },
};

// 1. Against the running app.
const c = start();
const hello = await c.request("initialize", init);
check(hello.result?.serverInfo?.name, `initialize (server ${hello.result?.serverInfo?.name} ${hello.result?.serverInfo?.version})`);
c.notify("notifications/initialized");
const list = await c.request("tools/list", {});
const tools = list.result?.tools ?? [];
check(tools.length >= 20, `tools/list returns ${tools.length} tools`);
check(tools.every((t) => t.title), "every tool has a title");
const models = await c.request("tools/call", { name: "soundbox.list_models", arguments: {} });
const text = models.result?.content?.[0]?.text ?? "";
check(!models.result?.isError && text.includes("id"), `tools/call soundbox.list_models (${text.length} chars)`);
await c.stop();

// 2. Against an address with nothing on it.
const d = start({ MIRLI_URL: "http://127.0.0.1:9/mcp" });
const fail = await d.request("initialize", init);
check(fail.error?.message?.includes("Open the Mirli app"), `unreachable Mirli gives a readable error: "${fail.error?.message}"`);
await d.stop();

console.log("all passed");
