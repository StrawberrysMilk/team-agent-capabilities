import crypto from "node:crypto";
import fs from "node:fs";
import type { ZentaoConfig } from "./config.js";
import {
  filterTasksByStatus,
  htmlText,
  parseBugs,
  parseDetail,
  parseTasks,
  type TaskStatusFilter,
  type ZentaoBugItem,
  type ZentaoDetail,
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

  async listMyTasks(status: TaskStatusFilter = "all"): Promise<ZentaoTaskItem[]> {
    const html = await this.requestTextWithRetry("/my-work-task-assignedTo.html", {}, "禅道任务列表读取失败");
    return filterTasksByStatus(parseTasks(html, this.config.baseUrl), status);
  }

  async listMyBugs(): Promise<ZentaoBugItem[]> {
    const html = await this.requestTextWithRetry("/my-work-bug-assignedTo.html", {}, "禅道 Bug 列表读取失败");
    return parseBugs(html, this.config.baseUrl);
  }

  async getTask(taskId: number): Promise<ZentaoDetail & { text: string; url: string }> {
    const id = Number(taskId);
    const html = await this.requestTextWithRetry(`/task-view-${id}.html`, {}, `读取任务 #${id} 失败`);
    return {
      ...parseDetail(html, "task", id, this.config.baseUrl),
      text: htmlText(html),
      url: `${this.config.baseUrl}/task-view-${id}.html`,
    };
  }

  async getBug(bugId: number): Promise<ZentaoDetail & { text: string; url: string }> {
    const id = Number(bugId);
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
