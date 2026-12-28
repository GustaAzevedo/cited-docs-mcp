#!/usr/bin/env node
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { LibraryReader } from "./library.js";
import { createServer } from "./server.js";

// On stdio, stdout belongs to the protocol. Everything for people goes to stderr.
const folder = process.argv[2];
if (!folder || process.argv.length > 3) {
  console.error("Usage: cited-docs-mcp <folder with Markdown files>");
  process.exit(2);
}

let reader: LibraryReader;
try {
  reader = await LibraryReader.open(folder);
} catch {
  console.error(`Can't open this folder: ${folder}`);
  process.exit(1);
}

serveStdio(() => createServer(reader), { onerror: (error) => console.error(error.message) });
console.error("cited-docs-mcp is ready and read-only. Waiting for an MCP client on stdin.");
