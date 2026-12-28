import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";

const main = fileURLToPath(new URL("../dist/main.js", import.meta.url));

/** Starts the real server as a separate process, as an AI client would. */
export async function connect(folder) {
  const client = new Client({ name: "cited-docs-scripts", version: "0.1.0" });
  await client.connect(
    new StdioClientTransport({ command: process.execPath, args: [main, folder], stderr: "ignore" }),
  );
  return client;
}
