---
name: e2e-report-contract
description: 定义跨项目、跨端（Web / 小程序 / Android / iOS / 桌面端）通用的 E2E 测试报告产物契约。约定被测项目下的目录结构、report.json 最小结构化字段、summary.md 留痕摘要模板、截图命名及失败归因规范，用于 PR/禅道留痕与后续轻量报告归档读取。
---

# E2E 报告产物契约

不管被测的是哪个外部项目、哪一端、使用什么测试框架（Playwright、小程序 automator、Maestro、Appium、adb 等），只要产出符合本契约的报告目录，就能直接给 `+1`/测试看懂并留痕，也可被工作台轻量只读入口直接读取或由 CI 上报。

## 标准目录结构（放在被测项目内）

```text
<被测项目根目录>/
  tests/e2e/
    cases/                    # 用例说明与评审记录（建议进 Git，随 PR 留痕）
    artifacts/                # 本次运行产物（建议加入 .gitignore，按需归档/粘贴）
      <run-id>/               # 推荐格式：YYYYMMDD-HHmmss-<platform>
        summary.md            # 给人看的留痕报告摘要（可直接复制到 PR / 禅道）
        report.json           # 给工具读取的极简结构化结果
        screenshots/          # 关键步骤与失败现场截图（PNG/JPG）
```

> 说明：用例与评审记录放在**被测项目**自己的 Git 仓库里保留上下文；工具本身（`YSTAutomated Work`）不存放其他业务项目的测试代码和截图垃圾。

## 失败归因分类（统一枚举）

每个失败/阻塞的用例必须归类到以下之一，避免把环境问题误报成业务 Bug：
- `env`：环境预检失败（服务未启动、设备离线、账号过期、网络异常）
- `setup`：前置数据准备失败（fixture 创建失败、权限不足）
- `assertion`：业务断言失败（真实功能异常或与预期不符）
- `cleanup`：清理阶段失败（主业务可能已通过，但残留数据待排查）
- `timeout`：等待关键业务状态超时

## `report.json` 最小契约（v1）

只保留留痕、筛选与诊断真正需要的最小字段，不随特定框架或模型参数膨胀：

```json
{
  "schemaVersion": "1.0",
  "runId": "20261222-174000-web",
  "project": {
    "name": "example-web",
    "branch": "feat/order-refund",
    "commit": "abc1234"
  },
  "target": {
    "platform": "web",
    "framework": "playwright",
    "env": "staging",
    "entry": "https://staging.example.com"
  },
  "executor": {
    "triggeredBy": "local",
    "startedAt": "2026-12-22T09:40:00Z",
    "finishedAt": "2026-12-22T09:42:15Z",
    "durationMs": 135000
  },
  "summary": {
    "total": 5,
    "passed": 4,
    "failed": 1,
    "skipped": 0,
    "blocked": 0
  },
  "cases": [
    {
      "id": "order-refund-001",
      "title": "已支付订单申请部分退款后，运营侧可见待审核记录",
      "status": "passed",
      "durationMs": 28400,
      "role": "buyer -> operator",
      "evidence": [
        "买家端提交退款后详情状态变为 refund_pending",
        "运营端列表按订单号检索到该记录"
      ],
      "screenshots": [
        "screenshots/order-refund-001-final.png"
      ]
    },
    {
      "id": "order-refund-002",
      "title": "同一订单重复发起退款时应被拒绝",
      "status": "failed",
      "durationMs": 19200,
      "failureCategory": "assertion",
      "failureStage": "第二次提交退款申请",
      "message": "预期提示“存在处理中的退款”，实际允许重复提交",
      "screenshots": [
        "screenshots/order-refund-002-failed.png"
      ]
    }
  ],
  "coverageGaps": [
    "支付渠道异步回调超时场景当前环境未 mock，暂未覆盖"
  ]
}
```

### 字段约束
- `target.platform`：取值建议 `web` | `miniprogram` | `android` | `ios` | `desktop` | `other`。
- `cases[].status`：取值限定 `passed` | `failed` | `skipped` | `blocked`。
- `cases[].screenshots`：一律使用**相对 `<run-id>/` 目录的 POSIX 路径**（如 `screenshots/xxx.png`），严禁写入本机绝对路径，确保跨平台（macOS / Windows）与上传后均可正常访问。
- 严禁在 `report.json`、`summary.md` 或截图中包含明文密码、Token、API Key 等敏感凭证。

## `summary.md` 留痕模板

生成后可直接复制到 PR 评论或禅道任务中给 `+1` 和测试审阅：

```markdown
# E2E 测试报告：<项目名>（<platform>）

- 运行 ID：`<runId>`
- 分支 / 提交：`<branch>` @ `<commit>`
- 测试环境：`<env>`（`<entry>`）
- 执行时间：`<startedAt>`（耗时 `<duration>`）
- 结果汇总：**通过 X / 失败 X / 跳过 X / 阻塞 X**（总计 X）

## 失败与阻塞摘要
> 若全部通过，写“无失败或阻塞用例”。

| 用例 ID | 用例标题 | 状态 | 归因 | 失败阶段与说明 | 截图 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `<id>` | `<title>` | failed | assertion | `<stage>: <message>` | `screenshots/...` |

## 用例明细
| 用例 ID | 标题 | 角色/前置 | 状态 | 关键业务证据 | 截图 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `<id>` | `<title>` | `<role>` | passed | `<evidence>` | `screenshots/...` |

## 覆盖缺口与风险提示
- `<未覆盖范围或待确认假设>`
```

## 截图命名规范
- 文件名格式：`<case-id>-<stage>.png`（如 `order-refund-001-final.png`、`order-refund-002-failed.png`）。
- 仅保留能证明业务结果或定位失败现场的关键截图，避免堆砌无意义的每步全屏截图。
