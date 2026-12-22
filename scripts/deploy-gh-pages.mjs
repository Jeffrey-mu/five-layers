#!/usr/bin/env node
/*
 * 把 dist/ 发布到 gh-pages 分支（GitHub Pages 项目站点）。
 *
 *   npm run deploy   （= npm run build:pages + 本脚本）
 *
 * 做法：在临时目录里用构建产物建一个单独的 git 仓库，提交后强制推送到远程的 gh-pages 分支。
 * 不会碰主分支的历史，也不需要额外的依赖或 GitHub Actions 权限。
 */
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const dist = join(root, "dist");
const remote = process.env.DEPLOY_REMOTE ?? "origin";

const run = (cmd, args, cwd) =>
  execFileSync(cmd, args, { cwd, stdio: ["ignore", "inherit", "inherit"] });

if (!existsSync(join(dist, "index.html"))) {
  console.error("找不到 dist/index.html，请先运行 npm run deploy");
  process.exit(1);
}

// 防止把根路径构建误推到 Pages 子路径上（资源会全部 404）
const html = readFileSync(join(dist, "index.html"), "utf8");
if (!html.includes("/five-layers/assets/")) {
  console.error("dist 不是为 GitHub Pages 构建的（资源应以 /five-layers/ 开头），请直接运行 npm run deploy");
  process.exit(1);
}

const remoteUrl = execFileSync("git", ["remote", "get-url", remote], { cwd: root, encoding: "utf8" }).trim();
const staging = mkdtempSync(join(tmpdir(), "five-layers-pages-"));

try {
  cpSync(dist, staging, { recursive: true });
  // 让 GitHub Pages 原样提供静态文件（不经过 Jekyll）
  writeFileSync(join(staging, ".nojekyll"), "");

  run("git", ["init", "-q", "-b", "gh-pages"], staging);
  run("git", ["add", "-A"], staging);
  run("git", ["commit", "-q", "-m", `deploy: ${new Date().toISOString()}`], staging);
  run("git", ["push", "--force", remoteUrl, "gh-pages"], staging);

  console.log(`\n✓ 已把 dist/ 推送到 ${remote} 的 gh-pages 分支`);
} finally {
  rmSync(staging, { recursive: true, force: true });
}
