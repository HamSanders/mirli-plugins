#!/usr/bin/env node
/**
 * mirli-mcp: a stdio MCP server that forwards everything to the Mirli app.
 *
 * Some MCP clients (Claude Desktop's local servers, desktop-only ChatGPT
 * plugins) can only start a command and talk to it over stdin/stdout. Mirli
 * serves MCP over streamable HTTP inside the app, at
 * http://127.0.0.1:17494/mcp. This script sits between the two: each JSON-RPC
 * message read from stdin is POSTed to Mirli, and every message Mirli sends
 * back (a JSON body, or a stream of server-sent events carrying progress
 * notifications and the final result) is written to stdout, one per line.
 *
 * It loads no models and has no dependencies beyond Node 18+. It sends nothing
 * anywhere except the Mirli address below.
 *
 * Environment:
 *   MIRLI_URL        MCP endpoint (default http://127.0.0.1:17494/mcp)
 *   MIRLI_API_TOKEN  optional; sent as "Authorization: Bearer <token>" when
 *                    Mirli was started with SOUNDBOX_API_TOKEN
 *
 * Usage in an MCP client config:
 *   { "command": "node", "args": ["/path/to/mirli-mcp.mjs"] }
 */

import { createInterface } from "node:readline";

const URL_ = process.env.MIRLI_URL || "http://127.0.0.1:17494/mcp";
const TOKEN = process.env.MIRLI_API_TOKEN || "";
const NOT_RUNNING = `Can't reach Mirli at ${URL_}. Open the Mirli app, then try again.`;

let sessionId = null;
let protocolVersion = null;
/** The client's initialize request, kept so a lost session can be re-opened. */
let initRequest = null;

const log = (...args) => process.stderr.write(`[mirli-mcp] ${args.join(" ")}\n`);
const send = (msg) => process.stdout.write(JSON.stringify(msg) + "\n");

function headers() {
  const h = {
    "content-type": "application/json",
    accept: "application/json, text/event-stream",
  };
  if (sessionId) h["mcp-session-id"] = sessionId;
  if (protocolVersion) h["mcp-protocol-version"] = protocolVersion;
  if (TOKEN) h.authorization = `Bearer ${TOKEN}`;
  return h;
}

/** Read a server-sent-events body and hand each JSON message to `onMessage`. */
async function readEvents(body, onMessage) {
  const decoder = new TextDecoder();
  let buffer = "";
  let data = [];
  const flush = () => {
    if (data.length) {
      const text = data.join("\n");
      data = [];
      try {
        onMessage(JSON.parse(text));
      } catch {
        log("skipped an event that was not JSON");
      }
    }
  };
  for await (const chunk of body) {
    buffer += decoder.decode(chunk, { stream: true });
    let nl;
    while ((nl = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, nl).replace(/\r$/, "");
      buffer = buffer.slice(nl + 1);
      if (line === "") flush();
      else if (line.startsWith("data:")) data.push(line.slice(5).replace(/^ /, ""));
      // id:, event: and retry: lines carry nothing this bridge needs.
    }
  }
  flush();
}

/** POST one message and relay whatever comes back. Returns the HTTP status. */
async function post(msg, onMessage) {
  const res = await fetch(URL_, { method: "POST", headers: headers(), body: JSON.stringify(msg) });
  const sid = res.headers.get("mcp-session-id");
  if (sid) sessionId = sid;
  if (res.status === 202 || res.status === 204) return res.status;
  const type = res.headers.get("content-type") || "";
  if (res.ok && type.includes("text/event-stream") && res.body) {
    await readEvents(res.body, onMessage);
  } else if (res.ok && type.includes("application/json")) {
    const body = await res.json();
    for (const m of Array.isArray(body) ? body : [body]) onMessage(m);
  } else {
    const text = await res.text().catch(() => "");
    if (!res.ok) {
      const err = new Error(`Mirli answered HTTP ${res.status}${text ? `: ${text.slice(0, 300)}` : ""}`);
      err.status = res.status;
      throw err;
    }
  }
  return res.status;
}

/** Re-open a session the server forgot (Mirli restarted), replaying initialize. */
async function reinitialize() {
  if (!initRequest) return false;
  sessionId = null;
  let ok = false;
  await post({ ...initRequest, id: `mirli-mcp-reinit-${Date.now()}` }, (m) => {
    if (m.result?.protocolVersion) protocolVersion = m.result.protocolVersion;
    ok = !!m.result;
  });
  if (ok) await post({ jsonrpc: "2.0", method: "notifications/initialized" }, send);
  log(ok ? "re-opened the Mirli session" : "could not re-open the Mirli session");
  return ok;
}

async function forward(msg) {
  const isRequest = msg.method !== undefined && msg.id !== undefined;
  if (msg.method === "initialize") {
    initRequest = msg;
    sessionId = null;
  }
  const relay = (m) => {
    if (msg.method === "initialize" && m.id === msg.id && m.result?.protocolVersion) {
      protocolVersion = m.result.protocolVersion;
    }
    send(m);
  };
  try {
    try {
      await post(msg, relay);
    } catch (err) {
      // 404 on a session id means Mirli no longer knows the session.
      if (err.status === 404 && sessionId && msg.method !== "initialize" && (await reinitialize())) {
        await post(msg, relay);
      } else {
        throw err;
      }
    }
  } catch (err) {
    const unreachable = err.cause || err.name === "TypeError";
    const message = unreachable ? NOT_RUNNING : err.message;
    log(message);
    if (isRequest) send({ jsonrpc: "2.0", id: msg.id, error: { code: -32000, message } });
  }
}

const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
const pending = new Set();

rl.on("line", (line) => {
  if (!line.trim()) return;
  let msg;
  try {
    msg = JSON.parse(line);
  } catch {
    send({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } });
    return;
  }
  // Each message runs on its own, so a long generation never blocks a ping
  // or a cancellation sent while it is running.
  for (const m of Array.isArray(msg) ? msg : [msg]) {
    const p = forward(m).finally(() => pending.delete(p));
    pending.add(p);
  }
});

rl.on("close", async () => {
  await Promise.allSettled([...pending]);
  if (sessionId) {
    await fetch(URL_, { method: "DELETE", headers: headers() }).catch(() => undefined);
  }
  process.exit(0);
});
