---
name: zentao-workflow
description: 团队禅道任务与 Bug 协作流程。当用户要求查看、领取、开始、排查或更新禅道任务/Bug 时使用，编排 zentao MCP 工具并遵循最小改动与回填确认规范。
---

# 禅道协作流程（团队骨架版）

> 使用前提：当前客户端已接入 `@strawberrysmilk/zentao-mcp` 并配置了个人禅道环境变量。

## 适用场景

- 查看当前账号分配的任务或 Bug
- 领取/开始某个任务并准备开发
- 根据 Bug 详情（描述、截图、附件、历史记录）定位与修复问题
- 完成修改后回填工时、状态或任务信息

## 标准步骤

1. **查看待办**
   - 任务：调用 `zentao_list_my_tasks`（`status` 可选 `wait` / `doing` / `all`）
   - Bug：调用 `zentao_list_my_bugs`
2. **读取详情（先读后改）**
   - 任务：调用 `zentao_get_task`（传入 `task_id`）
   - Bug：调用 `zentao_get_bug`（传入 `bug_id`），重点关注复现描述、图片/附件链接和历史记录
3. **领取或开始任务（写操作前确认）**
   - 未指派给自己且用户明确要接手时，调用 `zentao_claim_task`
   - 准备开始处理时，调用 `zentao_start_task`
4. **开发与验证**
   - 在代码仓库按最小改动原则完成修复或功能开发
   - 运行相关构建、静态检查或测试，保留真实结果
5. **更新禅道（需用户确认字段）**
   - 调用 `zentao_update_task` 更新 `status`、`consumed`、`left`、`desc` 等字段前，先向用户列出将要写入的字段值并确认

## 安全与约束

- 未经用户明确指令，不自动执行 `zentao_claim_task`、`zentao_start_task`、`zentao_update_task` 等写操作。
- 汇报时区分「已验证」与「未验证」，如遇到会话失效、权限不足或附件无法访问，如实反馈。
