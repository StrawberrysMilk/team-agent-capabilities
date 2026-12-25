export type TaskStatusFilter = "wait" | "doing" | "all";

export interface ZentaoTaskItem {
  id: number;
  name: string;
  status: string;
  summary: string;
  url: string;
}

export interface ZentaoBugItem {
  id: number;
  title: string;
  status?: string;
  summary: string;
  url: string;
}

export interface ZentaoImage {
  url: string;
  alt: string;
}

export interface ZentaoAttachment {
  name: string;
  url: string;
}

export interface ZentaoHistoryItem {
  id: number | string;
  action: string;
  content: string;
  comment: string;
  changes: string;
}

export interface ZentaoDetail {
  id: number;
  type: "task" | "bug";
  description: string;
  images: ZentaoImage[];
  attachments: ZentaoAttachment[];
  history: ZentaoHistoryItem[];
}

export function decodeEntities(value: string): string {
  let decoded = String(value);
  for (let pass = 0; pass < 3; pass += 1) {
    const next = decoded
      .replace(/&quot;/g, '"')
      .replace(/&#39;|&apos;/g, "'")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&#x2F;/gi, "/")
      .replace(/&amp;/g, "&")
      .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)));
    if (next === decoded) break;
    decoded = next;
  }
  return decoded;
}

export function htmlText(value: string): string {
  return decodeEntities(
    value
      .replace(/<script[\s\S]*?<\/script>/gi, "")
      .replace(/<style[\s\S]*?<\/style>/gi, "")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/g, " ")
  )
    .replace(/\s+/g, " ")
    .trim();
}

function readJsonArray(source: string, start: number): string {
  if (start < 0) return "[]";
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let index = start; index < source.length; index += 1) {
    const character = source[index];
    if (inString) {
      if (escaped) escaped = false;
      else if (character === "\\") escaped = true;
      else if (character === '"') inString = false;
      continue;
    }
    if (character === '"') inString = true;
    else if (character === "[") depth += 1;
    else if (character === "]") {
      depth -= 1;
      if (depth === 0) return source.slice(start, index + 1);
    }
  }
  return "[]";
}

function findRecords(source: string): Array<Record<string, unknown>> {
  const dataField = source.match(/"data"\s*:\s*/);
  const markerIndex = dataField && dataField.index !== undefined ? dataField.index + dataField[0].length : -1;
  if (markerIndex < 0) return [];
  const start = source.indexOf("[", markerIndex);
  if (start < 0) return [];
  try {
    const parsed: unknown = JSON.parse(readJsonArray(source, start));
    return Array.isArray(parsed) ? (parsed as Array<Record<string, unknown>>) : [];
  } catch {
    return [];
  }
}

export function safeFileUrl(href: string, baseUrl: string): string {
  const normalizedBase = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
  const url = new URL(decodeEntities(href), normalizedBase);
  url.searchParams.delete("zentaosid");
  return url.href;
}

/**
 * 解析禅道 22.7 任务列表页面（优先提取 ZUI 内嵌 JSON，失败时回退到表格行解析）。
 */
export function parseTasks(html: string, baseUrl: string): ZentaoTaskItem[] {
  const decoded = html
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&#x2F;/gi, "/")
    .replace(/\\\//g, "/");
  const records = findRecords(decoded);
  if (records.length > 0) {
    return records.map((task) => {
      const id = Number(task.id);
      const name = String(task.name ?? "");
      const status = String(task.status ?? "未知");
      return {
        id,
        name,
        status,
        summary: name,
        url: `${baseUrl}/task-view-${id}.html`,
      };
    });
  }

  const tasks: ZentaoTaskItem[] = [];
  for (const match of html.matchAll(/<tr\b[\s\S]*?<\/tr>/gi)) {
    const row = match[0];
    const idMatch = row.match(/(?:task-view-|taskID=|id=['"]task-)(\d+)/i);
    if (!idMatch) continue;
    const id = Number(idMatch[1]);
    const links = [...row.matchAll(/href=['"]([^'"]*task-view[^'"]*)['"][^>]*>([\s\S]*?)<\/a>/gi)];
    const text = htmlText(row);
    const name = links[0] ? htmlText(links[0][2]) : text.slice(0, 160);
    const status = text.match(/(未开始|进行中|已完成|已关闭|已取消|暂停)/)?.[1] ?? "未知";
    tasks.push({
      id,
      name,
      status,
      summary: text,
      url: `${baseUrl}/task-view-${id}.html`,
    });
  }
  return tasks.filter((task, index, list) => list.findIndex((item) => item.id === task.id) === index);
}

/**
 * 按状态过滤任务列表，同时兼容禅道英文状态枚举与中文展示文案。
 */
export function filterTasksByStatus(tasks: ZentaoTaskItem[], status: TaskStatusFilter): ZentaoTaskItem[] {
  if (status === "all") return tasks;
  return tasks.filter((task) => {
    const normalized = task.status.trim().toLowerCase();
    if (status === "wait") {
      return normalized === "wait" || normalized === "未开始";
    }
    return normalized === "doing" || normalized === "进行中";
  });
}

/**
 * 解析禅道 22.7 Bug 列表页面（优先提取 ZUI 内嵌 JSON，失败时回退到表格行解析）。
 */
export function parseBugs(html: string, baseUrl: string): ZentaoBugItem[] {
  const decoded = html
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&#x2F;/gi, "/")
    .replace(/\\\//g, "/");
  const records = findRecords(decoded);
  if (records.length > 0) {
    return records.map((bug) => {
      const id = Number(bug.id);
      const title = String(bug.title ?? bug.name ?? "");
      return {
        id,
        title,
        status: String(bug.status ?? ""),
        summary: title,
        url: `${baseUrl}/bug-view-${id}.html`,
      };
    });
  }

  const bugs: ZentaoBugItem[] = [];
  for (const match of html.matchAll(/<tr\b[\s\S]*?<\/tr>/gi)) {
    const row = match[0];
    const idMatch = row.match(/(?:bug-view-|bugID=|id=['"]bug-)(\d+)/i);
    if (!idMatch) continue;
    const id = Number(idMatch[1]);
    const links = [...row.matchAll(/href=['"]([^'"]*bug-view[^'"]*)['"][^>]*>([\s\S]*?)<\/a>/gi)];
    const text = htmlText(row);
    const title = links[0] ? htmlText(links[0][2]) : text.slice(0, 160);
    bugs.push({
      id,
      title,
      summary: text,
      url: `${baseUrl}/bug-view-${id}.html`,
    });
  }
  return bugs.filter((bug, index, list) => list.findIndex((item) => item.id === bug.id) === index);
}

/**
 * 解析禅道 22.7 任务/Bug 详情页：描述、图片、附件链接（自动剥离 zentaosid）与历史记录。
 */
export function parseDetail(html: string, type: "task" | "bug", id: number, baseUrl: string): ZentaoDetail {
  const normalizedBase = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;

  const images = [
    ...new Map(
      [...html.matchAll(/<img\b[^>]*src=["']([^"']+)["'][^>]*>/gi)]
        .filter((match) => /file-read-/i.test(match[1]))
        .map((match) => ({
          url: new URL(decodeEntities(match[1]), normalizedBase).href,
          alt: decodeEntities(match[0].match(/\balt=["']([^"']*)["']/i)?.[1] ?? ""),
        }))
        .map((image) => [image.url, image] as const)
    ).values(),
  ];

  const attachmentMatches = [...html.matchAll(/<a\b[^>]*href=["']([^"']*file-download[^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi)];
  const attachments = [
    ...new Map(
      attachmentMatches
        .filter((match) => !attachmentMatches.some((other) => other !== match && other[0].includes(match[0])))
        .map((match) => ({
          name: htmlText(match[2]),
          url: safeFileUrl(match[1], baseUrl),
        }))
        .map((attachment) => [attachment.url, attachment] as const)
    ).values(),
  ];

  const historyMatches = [...html.matchAll(/zui-create-historyPanel=(?:"([^"]*)"|'([^']*)')/gi)];
  const historyMatch = historyMatches.sort(
    (a, b) => (b[1] || b[2] || "").length - (a[1] || a[2] || "").length
  )[0];

  let history: ZentaoHistoryItem[] = [];
  if (historyMatch) {
    try {
      const configText = decodeEntities(historyMatch[1] ?? historyMatch[2] ?? "").replace(/\\\//g, "/");
      const config = JSON.parse(configText) as { actions?: Array<Record<string, unknown>> };
      history = (config.actions ?? []).map((action) => ({
        id: (action.id as number | string | undefined) ?? "",
        action: String(action.action ?? ""),
        content: htmlText(decodeEntities(String(action.content ?? ""))),
        comment: String(action.comment ?? ""),
        changes: htmlText(decodeEntities(String(action.historyChanges ?? ""))),
      }));
    } catch {
      const decodedHtml = decodeEntities(html);
      history = [...decodedHtml.matchAll(/"id"\s*:\s*(\d+)[\s\S]*?"action"\s*:\s*"([^"]+)"[\s\S]*?"content"\s*:\s*"([^"]*)"/g)].map(
        (match) => ({
          id: Number(match[1]),
          action: match[2],
          content: htmlText(match[3]),
          comment: "",
          changes: "",
        })
      );
    }
  }

  const section = html.match(
    /<div class=["'][^"']*detail-section[^"']*["'][^>]*zui-key=["'][^"']*描述[^"']*["'][\s\S]*?<div class=["'][^"']*article[^"']*["'][^>]*>([\s\S]*?)<\/div>/i
  );
  const fallbackSection = html.match(/<div class=["'][^"']*article[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);

  return {
    id,
    type,
    description: section ? htmlText(section[1]) : fallbackSection ? htmlText(fallbackSection[1]) : "",
    images,
    attachments,
    history,
  };
}
