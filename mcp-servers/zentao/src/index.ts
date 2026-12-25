#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { ZentaoClient } from "./client.js";
import { loadConfig } from "./config.js";
import { registerZentaoTools } from "./tools.js";

const config = loadConfig();
const client = new ZentaoClient(config);

function createServer(): McpServer {
  const server = new McpServer({
    name: "zentao-mcp",
    version: "0.2.0",
  });
  registerZentaoTools(server, client);
  return server;
}

void serveStdio(createServer);
console.error(`[zentao-mcp] 已通过 stdio 启动，目标地址：${config.baseUrl}`);
