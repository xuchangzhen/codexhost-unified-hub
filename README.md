# codexhost-unified-hub

CodexHost Web UI 扩展插件（零第三方依赖，支持 **Windows / macOS / Linux**）：

- **侧栏 Agent 筛选 & ⇄ 接力聚合**（`codexhost-unified-hub.agent-filter`）：按 Harness（Codex、Antigravity、DSH、doubao、kiro-cli 等）筛选会话，并支持跨 Agent 接力链折叠聚合与角标展示。
- **全局能力同步中心**（`codexhost-capability-hub`）：统一发现、分类管理与跨设备（Paired Peers）同步 Skills、MCP、Rules、Hooks、Plugins 与 CodexHost Roles。
- **输入框技能快捷选择器**（`codexhost-unified-hub.quick-skill-picker`）：在对话输入框左下角按分组快速检索并插入 Skill。

## 在 CodexHost 中直接导入（Windows / macOS / Linux 通用）

1. 确保本机已安装 Node.js（含 `npm`）且 CodexHost 正在运行。
2. 打开 CodexHost 的 **Web 扩展 / 插件导入页面**，在来源地址中直接填写本仓库地址：

   ```text
   https://github.com/xuchangzhen/codexhost-unified-hub
   ```

3. 点击安装并启用扩展，刷新页面即可在侧栏顶部看到「Agent 筛选 / ⇄ 聚合」与「能力中心」。

## Windows 兼容说明（v1.4.1）

- 支持 Windows `USERPROFILE` / `APPDATA` 路径解析、盘符路径（`[A-Za-z]:\`）与 `.exe`/`.cmd`/`.bat` 便携性判定。
- 跨机 Remote MCP 执行器在 Windows 下自动隐藏控制台窗口（`windowsHide: true`），兼容 `npx`/`npm`/`pnpm`/`yarn`/`.cmd`/`.bat` 启动与 `os.homedir()` 工作目录。
- 文件原子写入在 Windows 下增加针对防病毒/索引器临时锁定的短退避重试，避免 `EPERM`/`EBUSY`。
- SSH Peer 探测在 Windows 下不再调用 POSIX `ps` 命令，支持 `peer.ssh.localPort` 或自动回退直连 HTTP/Tailscale。
- 前端快捷插入 `SKILL.md` 路径与 `/hub/api/skills/raw` 校验均兼容 Windows 反斜杠路径。
