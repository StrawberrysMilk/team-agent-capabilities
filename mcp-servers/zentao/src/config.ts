/**
 * 禅道 MCP 服务配置定义。
 */
export interface ZentaoConfig {
  /** 禅道基础地址（已去除末尾斜杠，例如 http://zentao.example.com/zentao） */
  baseUrl: string;
  /** 禅道站点 origin（例如 http://zentao.example.com） */
  origin: string;
  /** 登录账号（优先读取 ZENTAO_USERNAME，兼容 ZENTAO_ACCOUNT） */
  account: string;
  /** 登录密码 */
  password: string;
  /** 可选 API Token（优先读取 ZENTAO_API_TOKEN，兼容 ZENTAO_TOKEN） */
  apiToken: string;
  /** 可选本地 Cookie 文件路径（兼容旧版 Playwright storageState 格式） */
  cookieFile: string;
}

/**
 * 从环境变量加载并校验禅道 MCP 配置。
 * 校验失败时抛出可读错误信息，避免静默使用空配置。
 */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): ZentaoConfig {
  const rawBaseUrl = (env.ZENTAO_URL ?? "").trim().replace(/\/+$/, "");
  const account = (env.ZENTAO_USERNAME || env.ZENTAO_ACCOUNT || "").trim();
  const password = env.ZENTAO_PASSWORD ?? "";
  const apiToken = (env.ZENTAO_API_TOKEN || env.ZENTAO_TOKEN || "").trim();
  const cookieFile = (env.ZENTAO_COOKIE_FILE ?? "").trim();

  if (!rawBaseUrl) {
    throw new Error("缺少环境变量 ZENTAO_URL，例如 http://your-zentao-host/zentao");
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(rawBaseUrl);
  } catch {
    throw new Error(`ZENTAO_URL 格式无效: ${rawBaseUrl}`);
  }

  if (!apiToken && (!account || !password)) {
    throw new Error(
      "缺少禅道认证信息：请设置 ZENTAO_API_TOKEN（或 ZENTAO_TOKEN），或者同时设置 ZENTAO_USERNAME/ZENTAO_ACCOUNT 与 ZENTAO_PASSWORD"
    );
  }

  return {
    baseUrl: rawBaseUrl,
    origin: parsedUrl.origin,
    account,
    password,
    apiToken,
    cookieFile,
  };
}
