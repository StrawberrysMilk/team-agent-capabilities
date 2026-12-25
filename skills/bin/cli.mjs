#!/usr/bin/env node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SKILLS_ROOT = path.resolve(__dirname, "..");

const TARGET_DIRS = {
  agents: () => path.join(os.homedir(), ".agents", "skills"),
  claude: () => path.join(os.homedir(), ".claude", "skills"),
  codex: () => path.join(os.homedir(), ".codex", "skills"),
  cursor: () => path.join(os.homedir(), ".cursor", "skills"),
  antigravity: () => path.join(os.homedir(), ".gemini", "antigravity", "skills"),
};

function parseDescription(skillMdPath) {
  try {
    const content = fs.readFileSync(skillMdPath, "utf8");
    const match = content.match(/^description:\s*(.+)$/m);
    return match ? match[1].trim().replace(/^["']|["']$/g, "") : "";
  } catch {
    return "";
  }
}

export function discoverSkills(root = SKILLS_ROOT) {
  const results = [];
  const scanDir = (dirPath, source) => {
    if (!fs.existsSync(dirPath)) return;
    for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      if (source === "team" && (entry.name === "bin" || entry.name === "upstream" || entry.name === "node_modules")) {
        continue;
      }
      const fullPath = path.join(dirPath, entry.name);
      const skillMd = path.join(fullPath, "SKILL.md");
      if (!fs.existsSync(skillMd)) continue;
      results.push({
        name: entry.name,
        source,
        dir: fullPath,
        description: parseDescription(skillMd),
      });
    }
  };

  scanDir(root, "team");
  scanDir(path.join(root, "upstream"), "upstream");
  return results.sort((a, b) => a.name.localeCompare(b.name));
}

function copyDirRecursive(src, dest) {
  fs.rmSync(dest, { recursive: true, force: true });
  fs.mkdirSync(dest, { recursive: true });
  fs.cpSync(src, dest, { recursive: true });
}

function resolveTargetDir(target, customDir) {
  if (customDir) return path.resolve(customDir);
  const key = (target || "agents").toLowerCase();
  const resolver = TARGET_DIRS[key];
  if (!resolver) {
    throw new Error(`未知目标 "${target}"，可选：${Object.keys(TARGET_DIRS).join(" | ")}`);
  }
  return resolver();
}

function printHelp() {
  console.log(`用法：
  npx -y @strawberrysmilk/skills list
  npx -y @strawberrysmilk/skills add <skill...> [--target agents|claude|codex|cursor|antigravity] [--dir <path>]
  npx -y @strawberrysmilk/skills add --all [--target agents|claude|codex|cursor|antigravity] [--dir <path>]

说明：
  默认安装目录：~/.agents/skills/
  更新方式：重新执行相同的 add 命令即可覆盖更新。`);
}

function runCli(argv) {
  const args = [...argv];
  const command = args.shift();

  if (!command || command === "-h" || command === "--help" || command === "help") {
    printHelp();
    return 0;
  }

  const allSkills = discoverSkills();

  if (command === "list") {
    if (allSkills.length === 0) {
      console.log("当前没有可安装的 Skill。");
      return 0;
    }
    for (const skill of allSkills) {
      const desc = skill.description ? ` - ${skill.description}` : "";
      console.log(`[${skill.source}] ${skill.name}${desc}`);
    }
    console.log(`\n共 ${allSkills.length} 个 Skill（team: 自研，upstream: 同步自 Fan-s-Collective/skills）`);
    return 0;
  }

  if (command === "add") {
    let installAll = false;
    let target = "agents";
    let customDir = "";
    const names = [];

    for (let i = 0; i < args.length; i += 1) {
      const token = args[i];
      if (token === "--all") {
        installAll = true;
      } else if (token === "--target" && args[i + 1]) {
        target = args[i + 1];
        i += 1;
      } else if (token === "--dir" && args[i + 1]) {
        customDir = args[i + 1];
        i += 1;
      } else if (!token.startsWith("-")) {
        names.push(token);
      }
    }

    const selected = installAll
      ? allSkills
      : names.map((name) => {
          const found = allSkills.find((s) => s.name === name);
          if (!found) throw new Error(`未找到 Skill: ${name}（请先运行 list 查看可用列表）`);
          return found;
        });

    if (selected.length === 0) {
      throw new Error("请指定要安装的 Skill 名称，或使用 --all");
    }

    const destRoot = resolveTargetDir(target, customDir);
    fs.mkdirSync(destRoot, { recursive: true });

    for (const skill of selected) {
      const dest = path.join(destRoot, skill.name);
      const existed = fs.existsSync(dest);
      copyDirRecursive(skill.dir, dest);
      console.log(`${existed ? "已更新" : "已安装"}: ${skill.name} -> ${dest}`);
    }
    return 0;
  }

  throw new Error(`未知命令: ${command}（支持 list / add / help）`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = runCli(process.argv.slice(2));
  } catch (error) {
    console.error(`[strawberrysmilk-skills] ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
}
