import { describe, expect, it } from "vitest";
import { filterTasksByStatus, parseBugs, parseDetail, parseTasks, safeFileUrl } from "../src/parser.js";

const BASE_URL = "http://zentao.example.com/zentao";

describe("parseTasks & filterTasksByStatus", () => {
  it("优先从 ZUI 内嵌 JSON 提取任务并兼容中英文状态过滤", () => {
    const html = `
      <script>
        const cfg = {"data": [{"id": 101, "name": "完善登录页", "status": "wait"}, {"id": 102, "name": "修复导出接口", "status": "doing"}, {"id": 103, "name": "文档归档", "status": "已完成"}]};
      </script>
    `;
    const tasks = parseTasks(html, BASE_URL);
    expect(tasks).toHaveLength(3);
    expect(tasks[0]).toEqual({
      id: 101,
      name: "完善登录页",
      status: "wait",
      summary: "完善登录页",
      url: `${BASE_URL}/task-view-101.html`,
    });
    expect(filterTasksByStatus(tasks, "wait").map((t) => t.id)).toEqual([101]);
    expect(filterTasksByStatus(tasks, "doing").map((t) => t.id)).toEqual([102]);
    expect(filterTasksByStatus(tasks, "all")).toHaveLength(3);
  });

  it("在无内嵌 JSON 时回退到表格行解析", () => {
    const html = `
      <table>
        <tr><td><a href="/zentao/task-view-201.html">列表分页优化</a></td><td>未开始</td></tr>
        <tr><td><a href="/zentao/task-view-202.html">权限校验补全</a></td><td>进行中</td></tr>
      </table>
    `;
    const tasks = parseTasks(html, BASE_URL);
    expect(tasks).toHaveLength(2);
    expect(filterTasksByStatus(tasks, "wait").map((t) => t.id)).toEqual([201]);
    expect(filterTasksByStatus(tasks, "doing").map((t) => t.id)).toEqual([202]);
  });
});

describe("parseBugs", () => {
  it("从表格行提取 Bug 标题与链接", () => {
    const html = `
      <table>
        <tr><td><a href="/zentao/bug-view-301.html">导出 Excel 报错</a></td></tr>
      </table>
    `;
    const bugs = parseBugs(html, BASE_URL);
    expect(bugs).toEqual([
      {
        id: 301,
        title: "导出 Excel 报错",
        summary: "导出 Excel 报错",
        url: `${BASE_URL}/bug-view-301.html`,
      },
    ]);
  });
});

describe("parseDetail & safeFileUrl", () => {
  it("解析描述、图片、附件（移除 zentaosid）与历史记录", () => {
    const html = `
      <div class="detail-section" zui-key="描述">
        <div class="article"><p>复现步骤：点击导出</p></div>
      </div>
      <img src="/zentao/file-read-10.png" alt="报错截图" />
      <a href="/zentao/file-download-20.zip?zentaosid=secret123&amp;name=a">log.zip</a>
      <div zui-create-historyPanel='{&quot;actions&quot;:[{&quot;id&quot;:1,&quot;action&quot;:&quot;opened&quot;,&quot;content&quot;:&quot;&lt;b&gt;创建&lt;/b&gt;&quot;,&quot;comment&quot;:&quot;初始&quot;,&quot;historyChanges&quot;:&quot;&quot;}]}'></div>
    `;
    const detail = parseDetail(html, "bug", 301, BASE_URL);
    expect(detail.description).toBe("复现步骤：点击导出");
    expect(detail.images).toEqual([
      { url: "http://zentao.example.com/zentao/file-read-10.png", alt: "报错截图" },
    ]);
    expect(detail.attachments).toEqual([
      { name: "log.zip", url: "http://zentao.example.com/zentao/file-download-20.zip?name=a" },
    ]);
    expect(detail.history).toEqual([
      { id: 1, action: "opened", content: "创建", comment: "初始", changes: "" },
    ]);
  });

  it("safeFileUrl 剥离 zentaosid 参数", () => {
    expect(safeFileUrl("/zentao/file-download-1.png?zentaosid=abc&foo=bar", BASE_URL)).toBe(
      "http://zentao.example.com/zentao/file-download-1.png?foo=bar"
    );
  });
});
