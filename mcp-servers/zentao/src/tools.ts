import type { McpServer } from "@modelcontextprotocol/server";
import * as z from "zod/v4";
import type { ZentaoClient } from "./client.js";

function toToolResult(value: unknown, isError = false) {
  return {
    content: [
      {
        type: "text" as const,
        text: typeof value === "string" ? value : JSON.stringify(value, null, 2),
      },
    ],
    isError,
  };
}

async function runTool(action: () => Promise<unknown>) {
  try {
    return toToolResult(await action());
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return toToolResult(message, true);
  }
}

/**
 * 向 MCP Server 注册禅道相关的全部 7 个工具（与旧版 zentao-mcp-local 契约完全兼容）。
 */
export function registerZentaoTools(server: McpServer, client: ZentaoClient): void {
  server.registerTool(
    "zentao_list_my_tasks",
    {
      description: "列出当前账号分配的禅道任务。status=wait 表示未开始，doing 表示进行中，all 表示全部。",
      inputSchema: z.object({
        status: z.enum(["wait", "doing", "all"]).default("all").describe("任务状态过滤：wait / doing / all"),
      }),
    },
    async ({ status }) => runTool(() => client.listMyTasks(status))
  );

  server.registerTool(
    "zentao_list_my_bugs",
    {
      description: "列出当前账号分配的禅道 Bug。",
      inputSchema: z.object({}),
    },
    async () => runTool(() => client.listMyBugs())
  );

  server.registerTool(
    "zentao_get_task",
    {
      description: "读取禅道任务详情。",
      inputSchema: z.object({
        task_id: z.number().int().positive().describe("禅道任务 ID"),
      }),
    },
    async ({ task_id }) => runTool(() => client.getTask(task_id))
  );

  server.registerTool(
    "zentao_get_bug",
    {
      description: "读取禅道 Bug 详情，包含描述、图片、附件链接和历史记录。",
      inputSchema: z.object({
        bug_id: z.number().int().positive().describe("禅道 Bug ID"),
      }),
    },
    async ({ bug_id }) => runTool(() => client.getBug(bug_id))
  );

  server.registerTool(
    "zentao_claim_task",
    {
      description: "领取禅道任务并指派给当前账号。",
      inputSchema: z.object({
        task_id: z.number().int().positive().describe("要领取的禅道任务 ID"),
      }),
    },
    async ({ task_id }) => runTool(() => client.claimTask(task_id))
  );

  server.registerTool(
    "zentao_start_task",
    {
      description: "开始禅道任务，将任务状态改为进行中。",
      inputSchema: z.object({
        task_id: z.number().int().positive().describe("要开始的禅道任务 ID"),
      }),
    },
    async ({ task_id }) => runTool(() => client.startTask(task_id))
  );

  server.registerTool(
    "zentao_update_task",
    {
      description: "更新禅道任务名称、描述、状态、剩余工时等字段。",
      inputSchema: z.object({
        task_id: z.number().int().positive().describe("禅道任务 ID"),
        status: z.string().optional().describe("任务状态"),
        name: z.string().optional().describe("任务名称"),
        desc: z.string().optional().describe("任务描述"),
        left: z.number().optional().describe("剩余工时"),
        consumed: z.number().optional().describe("已消耗工时"),
      }),
    },
    async (args) => runTool(() => client.updateTask(args))
  );
}
