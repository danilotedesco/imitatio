#!/usr/bin/env node
// Static server for the built app (dist/) whose network can be switched off for tests.
//   GET /__network/off   every other request then fails at the connection level (like a lost connection)
//   GET /__network/on    normal service again
// Usage: node tests/support/offline-switch-server.mjs <dir> <port> [host]
//   host: e.g. 127.0.0.1 to accept connections from this computer only (default: all interfaces)
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(process.argv[2] ?? 'dist');
const port = Number(process.argv[3] ?? 4173);
const host = process.argv[4];
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.txt': 'text/plain' };
let online = true;

createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://x');
  if (url.pathname === '/__network/off' || url.pathname === '/__network/on') {
    online = url.pathname.endsWith('/on');
    res.writeHead(200, { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' }).end(online ? 'online' : 'offline');
    return;
  }
  if (!online) {
    req.socket.destroy();
    return;
  }
  let file = path.join(root, decodeURIComponent(url.pathname));
  if (!file.startsWith(root)) return res.writeHead(403).end();
  try {
    if ((await stat(file)).isDirectory()) file = path.join(file, 'index.html');
  } catch {
    file = path.join(root, 'index.html');
  }
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-cache' }).end(body);
  } catch {
    res.writeHead(404).end('Not found');
  }
}).listen(port, host, () => console.log(`offline-switch server: ${root} on http://${host ?? 'localhost'}:${port}/`));
