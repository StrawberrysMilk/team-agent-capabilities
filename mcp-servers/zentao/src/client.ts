import crypto from "node:crypto";
import fs from "node:fs";
import type { ZentaoConfig } from "./config.js";
import {
  extractAttachments,
  filterTasksByStatus,
  htmlText,
  mapRestDetail,
  parseBugs,
  parseDetail,
  parseTasks,
  stripRichHtml,
  type TaskStatusFilter,
  type ZentaoBugItem,
  type ZentaoDetail,
  type ZentaoRelatedStory,
  type ZentaoTaskItem,
} from "./parser.js";

export interface UpdateTaskInput {
  task_id: number;
  status?: string;
  name?: string;
  desc?: string;
  left?: number;
  consumed?: number;
}

export interface MutationResult {
  ok: boolean;
  response: string;
}

interface StorageStateCookie {
  name?: string;
  value?: string;
  domain?: string;
  path?: string;
}

function md5(value: string): string {
  return crypto.createHash("md5").update(value, "utf8").digest("hex");
}

function isLoginPage(response: Response, html: string): boolean {
  return response.status === 302 || /user-login|用户登录/i.test(html);
}

/**
 * 禅道 22.7 HTTP 会话客户端。
 * 封装登录、Cookie 维护以及会话过期后的自动重登重试。
 */
export class ZentaoClient {
  private readonly config: ZentaoConfig;
  private cookieJar = new Map<string, string>();
  private authenticated = false;
  private restToken = "";
  private restTokenExpiresAt = 0;

  constructor(config: ZentaoConfig) {
    this.config = config;
  }

  private loadCookieFile(): void {
    if (!this.config.cookieFile || !fs.existsSync(this.config.cookieFile)) return;
    try {
      const raw = fs.readFileSync(this.config.cookieFile, "utf8");
      const state = JSON.parse(raw) as { cookies?: StorageStateCookie[] };
      const targetUrl = new URL(this.config.baseUrl);
      const pathPrefix = targetUrl.pathname || "/";
      for (const cookie of state.cookies ?? []) {
        if (!cookie.name || cookie.value === undefined) continue;
        if (cookie.domain === targetUrl.hostname && (cookie.path ?? "/").startsWith(pathPrefix)) {
          this.cookieJar.set(cookie.name, cookie.value);
        }
      }
    } catch (error) {
      console.error(`[zentao-mcp] 读取 ZENTAO_COOKIE_FILE 失败，将改为账密登录: ${(error as Error).message}`);
    }
  }

  private absorbCookies(response: Response): void {
    const getSetCookie = (response.headers as Headers & { getSetCookie?: () => string[] }).getSetCookie;
    const values = getSetCookie ? getSetCookie.call(response.headers) : [];
    for (const value of values) {
      const pair = value.split(";", 1)[0];
      const index = pair.indexOf("=");
      if (index > 0) {
        this.cookieJar.set(pair.slice(0, index), pair.slice(index + 1));
      }
    }
  }

  private cookieHeader(): string {
    return [...this.cookieJar].map(([key, value]) => `${key}=${value}`).join("; ");
  }

  private async request(path: string, options: RequestInit = {}): Promise<Response> {
    const headers = new Headers(options.headers);
    if (this.config.apiToken) {
      headers.set("Token", this.config.apiToken);
      headers.set("Authorization", `Bearer ${this.config.apiToken}`);
    }
    const cookies = this.cookieHeader();
    if (cookies) {
      headers.set("Cookie", cookies);
    }
    const response = await fetch(`${this.config.baseUrl}${path}`, {
      ...options,
      headers,
      redirect: "manual",
    });
    this.absorbCookies(response);
    return response;
  }

  async login(force = false): Promise<void> {
    if (this.authenticated && !force) return;
    if (!force) {
      this.loadCookieFile();
    }
    if (this.config.apiToken) {
      this.authenticated = true;
      return;
    }

    this.cookieJar = new Map();
    await this.request("/user-login.html");

    const randomResponse = await this.request("/user-refreshRandom.html");
    const random = (await randomResponse.text()).trim();
    if (!/^\d+$/.test(random)) {
      throw new Error("禅道登录随机数接口不可用，请检查 ZENTAO_URL 是否指向禅道根目录");
    }

    const body = new URLSearchParams({
      account: this.config.account,
      password: md5(md5(this.config.password) + random),
      passwordStrength: "1",
      referer: `${new URL(this.config.baseUrl).pathname || ""}/`,
      verifyRand: random,
      keepLogin: "1",
      captcha: "",
    });

    const response = await this.request("/user-login.html", {
      method: "POST",
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140 Safari/537.36",
        Accept: "application/json, text/javascript, */*; q=0.01",
        "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
        "X-Requested-With": "XMLHttpRequest",
        Referer: `${this.config.baseUrl}/user-login.html`,
        Origin: this.config.origin,
      },
      body,
    });

    const text = await response.text();
    let payload: { result?: string; locate?: string; message?: string } | null = null;
    try {
      payload = JSON.parse(text) as { result?: string; locate?: string; message?: string };
    } catch {
      payload = null;
    }

    if (payload?.result === "fail" || /登录失败|密码错误|账号不存在/.test(text)) {
      throw new Error(payload?.message || "禅道网页登录失败：请确认账号、密码或验证码策略");
    }

    if (payload?.result === "success" || payload?.locate || !/user-login|用户登录/i.test(text)) {
      this.authenticated = true;
      return;
    }

    throw new Error("禅道网页登录失败：请确认账号、密码或验证码策略");
  }

  /**
   * 统一发起请求：若检测到会话失效（302 或返回登录页），自动重登并重试一次。
   */
  private async requestTextWithRetry(
    path: string,
    options: RequestInit = {},
    errorMessage = "禅道请求失败"
  ): Promise<string> {
    await this.login();
    let response = await this.request(path, options);
    let text = await response.text();

    if (isLoginPage(response, text)) {
      if (this.config.apiToken) {
        throw new Error("禅道 Token 已失效或无权限，请检查 ZENTAO_API_TOKEN");
      }
      this.authenticated = false;
      this.cookieJar.clear();
      await this.login(true);
      response = await this.request(path, options);
      text = await response.text();
    }

    if (response.status >= 400 || isLoginPage(response, text)) {
      throw new Error(`${errorMessage}（HTTP ${response.status}）`);
    }

    return text;
  }

  private async getRestToken(force = false): Promise<string> {
    if (this.config.apiToken) return this.config.apiToken;
    if (this.restToken && !force && this.restTokenExpiresAt > Date.now()) {
      return this.restToken;
    }
    const response = await fetch(`${this.config.baseUrl}/api.php/v1/tokens`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        account: this.config.account,
        password: this.config.password,
      }),
      signal: AbortSignal.timeout(10000),
    });
    const data = (await response.json().catch(() => ({}))) as { token?: string; error?: string };
    if (!response.ok || !data.token) {
      throw new Error(data.error || `禅道 REST API 认证失败（HTTP ${response.status}）`);
    }
    this.restToken = data.token;
    this.restTokenExpiresAt = Date.now() + 25 * 60 * 1000;
    return data.token;
  }

  private async requestRestJson<T = Record<string, unknown>>(
    endpoint: string,
    init: RequestInit = {},
    retried = false
  ): Promise<T> {
    const token = await this.getRestToken(retried);
    const response = await fetch(`${this.config.baseUrl}/api.php/v1${endpoint}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        Token: token,
        ...(init.headers ?? {}),
      },
      signal: AbortSignal.timeout(15000),
    });

    if (response.status === 401 && !retried && !this.config.apiToken) {
      this.restToken = "";
      this.restTokenExpiresAt = 0;
      return this.requestRestJson<T>(endpoint, init, true);
    }

    const text = await response.text();
    let parsed: unknown = {};
    try {
      parsed = text ? JSON.parse(text) : {};
    } catch {
      parsed = { raw: text };
    }

    if (!response.ok) {
      const errMsg =
        parsed && typeof parsed === "object" && "error" in parsed
          ? String((parsed as { error: unknown }).error)
          : `禅道 REST API 返回 HTTP ${response.status}`;
      throw new Error(errMsg);
    }

    return parsed as T;
  }

  private async fetchRelatedStory(detail: Record<string, unknown>): Promise<ZentaoRelatedStory | null> {
    const rawStoryField = detail.story;
    const storyId =
      typeof rawStoryField === "number" || typeof rawStoryField === "string"
        ? String(rawStoryField).trim()
        : rawStoryField && typeof rawStoryField === "object"
          ? String((rawStoryField as Record<string, unknown>).id ?? "").trim()
          : "";

    if (!storyId || storyId === "0") return null;

    try {
      const storyDetail = await this.requestRestJson<Record<string, unknown>>(`/stories/${storyId}`);
      if (String(storyDetail.id ?? "") === storyId) {
        const specHtml = typeof storyDetail.spec === "string" ? storyDetail.spec : "";
        const verifyHtml = typeof storyDetail.verify === "string" ? storyDetail.verify : "";
        return {
          id: Number(storyId),
          title: String(storyDetail.title ?? detail.storyTitle ?? `软件需求 #${storyId}`),
          spec: stripRichHtml(specHtml),
          verify: stripRichHtml(verifyHtml) || undefined,
          attachments: extractAttachments(`${specHtml}\n${verifyHtml}`, storyDetail.files, this.config.baseUrl),
          url: `${this.config.baseUrl}/story-view-${storyId}.html`,
        };
      }
    } catch {
      // 独立拉取需求失败时，降级使用任务/Bug 详情自带的 story 字段
    }

    const fallbackSpecHtml = typeof detail.storySpec === "string" ? detail.storySpec : "";
    if (detail.storyTitle || fallbackSpecHtml) {
      return {
        id: Number(storyId),
        title: String(detail.storyTitle ?? `软件需求 #${storyId}`),
        spec: stripRichHtml(fallbackSpecHtml),
        attachments: extractAttachments(fallbackSpecHtml, detail.storyFiles, this.config.baseUrl),
        url: `${this.config.baseUrl}/story-view-${storyId}.html`,
      };
    }

    return null;
  }

  private async fetchMyWorkJson(path: string): Promise<Record<string, unknown>> {
    const text = await this.requestTextWithRetry(path, {}, `读取 ${path} 失败`);
    const json = JSON.parse(text) as { data?: unknown };
    const parsed =
      typeof json.data === "string"
        ? (JSON.parse(json.data) as Record<string, unknown>)
        : ((json.data ?? {}) as Record<string, unknown>);
    if (parsed.loginExpired || parsed.title === "用户登录") {
      this.authenticated = false;
      this.cookieJar.clear();
      throw new Error("禅道会话已过期");
    }
    return parsed;
  }

  private toRecordArray(raw: unknown): Array<Record<string, unknown>> {
    if (Array.isArray(raw)) return raw as Array<Record<string, unknown>>;
    if (raw && typeof raw === "object") {
      return Object.values(raw as Record<string, Record<string, unknown>>);
    }
    return [];
  }

  async listMyTasks(status: TaskStatusFilter = "all"): Promise<ZentaoTaskItem[]> {
    try {
      const data = await this.fetchMyWorkJson("/my-work-task-assignedTo.json");
      const tasks = this.toRecordArray(data.tasks).map((task) => {
        const id = Number(task.id);
        const name = String(task.name ?? task.title ?? "");
        return {
          id,
          name,
          status: String(task.status ?? "未知"),
          summary: name,
          url: `${this.config.baseUrl}/task-view-${id}.html`,
        };
      });
      return filterTasksByStatus(tasks, status);
    } catch {
      const html = await this.requestTextWithRetry("/my-work-task-assignedTo.html", {}, "禅道任务列表读取失败");
      return filterTasksByStatus(parseTasks(html, this.config.baseUrl), status);
    }
  }

  async listMyBugs(): Promise<ZentaoBugItem[]> {
    try {
      const data = await this.fetchMyWorkJson("/my-work-bug-assignedTo.json");
      return this.toRecordArray(data.bugs).map((bug) => {
        const id = Number(bug.id);
        const title = String(bug.title ?? bug.name ?? "");
        return {
          id,
          title,
          status: String(bug.status ?? ""),
          summary: title,
          url: `${this.config.baseUrl}/bug-view-${id}.html`,
        };
      });
    } catch {
      const html = await this.requestTextWithRetry("/my-work-bug-assignedTo.html", {}, "禅道 Bug 列表读取失败");
      return parseBugs(html, this.config.baseUrl);
    }
  }

  async getTask(taskId: number): Promise<ZentaoDetail & { text: string; url: string }> {
    const id = Number(taskId);
    try {
      const detail = await this.requestRestJson<Record<string, unknown>>(`/tasks/${id}`);
      if (String(detail.id ?? "") === String(id)) {
        const relatedStory = await this.fetchRelatedStory(detail);
        return mapRestDetail(detail, "task", this.config.baseUrl, relatedStory);
      }
    } catch (error) {
      console.error(`[zentao-mcp] REST API 读取任务 #${id} 失败，降级为 HTML 解析: ${(error as Error).message}`);
    }
    const html = await this.requestTextWithRetry(`/task-view-${id}.html`, {}, `读取任务 #${id} 失败`);
    return {
      ...parseDetail(html, "task", id, this.config.baseUrl),
      text: htmlText(html),
      url: `${this.config.baseUrl}/task-view-${id}.html`,
    };
  }

  async getBug(bugId: number): Promise<ZentaoDetail & { text: string; url: string }> {
    const id = Number(bugId);
    try {
      const detail = await this.requestRestJson<Record<string, unknown>>(`/bugs/${id}`);
      if (String(detail.id ?? "") === String(id)) {
        const relatedStory = await this.fetchRelatedStory(detail);
        return mapRestDetail(detail, "bug", this.config.baseUrl, relatedStory);
      }
    } catch (error) {
      console.error(`[zentao-mcp] REST API 读取 Bug #${id} 失败，降级为 HTML 解析: ${(error as Error).message}`);
    }
    const html = await this.requestTextWithRetry(`/bug-view-${id}.html`, {}, `读取 Bug #${id} 失败`);
    return {
      ...parseDetail(html, "bug", id, this.config.baseUrl),
      text: htmlText(html),
      url: `${this.config.baseUrl}/bug-view-${id}.html`,
    };
  }

  private async mutateTask(path: string, fields: Record<string, string | number | undefined>): Promise<MutationResult> {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(fields)) {
      if (value !== undefined) {
        params.set(key, String(value));
      }
    }

    const text = await this.requestTextWithRetry(
      path,
      {
        method: "POST",
        headers: {
          Accept: "application/json, text/plain, */*",
          "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
          "X-Requested-With": "XMLHttpRequest",
          Origin: this.config.origin,
          Referer: `${this.config.baseUrl}${path}`,
        },
        body: params,
      },
      "禅道任务更新失败"
    );

    let payload: { result?: string; message?: unknown } | null = null;
    try {
      payload = JSON.parse(text) as { result?: string; message?: unknown };
    } catch {
      payload = null;
    }

    if (payload?.result === "fail") {
      const msg =
        typeof payload.message === "string"
          ? payload.message
          : payload.message
            ? JSON.stringify(payload.message)
            : "禅道返回失败状态";
      throw new Error(`任务操作失败：${msg}`);
    }

    return { ok: true, response: htmlText(text).slice(0, 500) };
  }

  async claimTask(taskId: number): Promise<MutationResult> {
    const id = Number(taskId);
    return this.mutateTask(`/task-assignTo-${id}.html`, { assignedTo: this.config.account });
  }

  async startTask(taskId: number): Promise<MutationResult> {
    const id = Number(taskId);
    return this.mutateTask(`/task-start-${id}.html`, { task: id });
  }

  async updateTask(input: UpdateTaskInput): Promise<MutationResult> {
    const id = Number(input.task_id);
    return this.mutateTask(`/task-edit-${id}.html`, {
      ...input,
      task: id,
    });
  }
}
