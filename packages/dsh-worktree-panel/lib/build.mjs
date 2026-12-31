// Build script: generates lib/client.js from the OFFICIAL
// @deepseek-ai/dsh-client-ui-workspace browser bundle, patched to add the
// project -> worktree dimension while keeping every official interaction
// (search, view options, rename/delete/archive, drag reorder, overflow
// collapse, dialogs). The official ui-workspace row is disabled in
// cordis.patch.yml and this plugin owns the same slots with the same deps.
//
// Patch points (all anchored on unique, version-checked substrings):
//   1. module id renamed to "dsh-worktree-panel"
//   2. worktree helper components + api client + topology hook injected
//      before SessionTree
//   3. SessionTree gains the topology hook + worktree expansion state
//   4. SessionTree's return block replaced: git-project groups render nested
//      worktree sub-rows (status, open/collapse, + 新会话, delete) and a
//      [+ 分支 -> 创建 worktree] picker; worktree workspaces are hidden from
//      the top level so sessions appear nested instead of duplicated
//   5. zh/en dictionaries gain the wtp.* keys
//   6. the session-status subagent guard normalises `runningSubagentCount` to a
//      number, so sessions the core renders from its OWN node shape (the
//      `retainedBy` ones, which lack the field) stop fabricating an "ongoing"
//      status — see the long note at that patch point
//
// Run: node lib/build.mjs  (writes lib/client.js)
//
// WHICH BUNDLE GETS PATCHED — read this before building
// ----------------------------------------------------
// Several DSH installs can live side by side on one machine, each with its own
// DSH_HOME (e.g. `~/.dsh` on core 0.1.1-rc.2 and `~/.dsh-next` on 0.1.5-rc.1).
// This script patches whichever install it resolves, and the patched client is
// only valid against THAT core version: a bundle built from an older core's
// ui-workspace does not activate on a newer core, and the failure mode is the
// worst possible one — the whole Web GUI comes up blank (the module loader
// reports "N entries did not activate … waiting for service: uiWorkspace"),
// not merely a missing panel.
//
// The patch anchors below are version-checked substrings, but they are checked
// only for PRESENCE: an older official bundle can still satisfy every anchor and
// build cleanly. So anchor success does NOT mean "built against the right core".
//
// Therefore:
//   * `DSH_HOME` selects the install, exactly like `dsh web` reads it:
//       DSH_HOME="$HOME/.dsh-next" node lib/build.mjs
//   * Without it, the default install is used and a warning lists any other
//     installs found, so a mismatched build is hard to make by accident.
//   * The resolved bundle's own package version is printed for the same reason.
import { readFileSync, writeFileSync, globSync, existsSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { homedir } from "node:os"
import { createRequire } from "node:module"

const here = dirname(fileURLToPath(import.meta.url))
const OUT = join(here, "client.js")

/** The `@deepseek-ai/dsh-client-ui-workspace` client bundle inside one DSH home. */
const bundleIn = (dshHome) => join(dshHome, "profiles", "web", "node_modules", "@deepseek-ai", "dsh-client-ui-workspace", "lib", "client.js")
const fallbackBundleIn = (dshHome) => join(dshHome, "profiles", "node_modules", "@deepseek-ai", "dsh-client-ui-workspace", "lib", "client.js")

const envHome = process.env.DSH_HOME
const defaultHome = join(homedir(), ".dsh")
// DSH_CLIENT_BUNDLE (explicit, wins outright), then the exact official client
// installed as this package's development dependency, then DSH_HOME
// (profile-local install, then the shared fallback dir), then the default
// install, then any npx-store copy.
//
// ⚠️ 0.2.0 dropped the `profiles/node_modules` projection dir and ships the core
// as a FLAT project-local install (`~/dsh-<version>/node_modules/@deepseek-ai`),
// which none of the DSH_HOME-relative candidates below can reach. With no
// explicit DSH_CLIENT_BUNDLE the resolution therefore falls through to a STALE
// older core — measured on this machine: `~/.dsh/profiles/node_modules` still
// holding 0.1.5-rc.1 while the target was 0.2.0-rc.2 — and builds a bundle that
// cannot activate on the new core (the blank-GUI failure mode described above).
// So for 0.2.0+ point it at the flat install explicitly:
//   DSH_CLIENT_BUNDLE=~/dsh-0.2.0-rc.2/node_modules/@deepseek-ai/dsh-client-ui-workspace/lib/client.js \
//     node lib/build.mjs
let workspaceBundle
try {
  workspaceBundle = createRequire(import.meta.url).resolve("@deepseek-ai/dsh-client-ui-workspace/client")
} catch {
  // Standalone installs may not have devDependencies; fall through to DSH homes.
}
const candidates = [
  ...(process.env.DSH_CLIENT_BUNDLE ? [process.env.DSH_CLIENT_BUNDLE] : []),
  ...(workspaceBundle ? [workspaceBundle] : []),
  ...(envHome ? [bundleIn(envHome), fallbackBundleIn(envHome)] : []),
  bundleIn(defaultHome),
  fallbackBundleIn(defaultHome),
  ...globSync(join(homedir(), ".npm", "_npx", "*", "node_modules", "@deepseek-ai", "dsh-client-ui-workspace", "lib", "client.js")),
]
const SRC = candidates.find((p) => {
  try {
    readFileSync(p, "utf8")
    return true
  } catch {
    return false
  }
})
if (!SRC) throw new Error("cannot locate @deepseek-ai/dsh-client-ui-workspace/lib/client.js")

/** The `@deepseek-ai/dsh-client-ui-workspace` version a resolved bundle belongs to. */
const versionOf = (bundlePath) => {
  try {
    const pkg = JSON.parse(readFileSync(join(dirname(bundlePath), "..", "package.json"), "utf8"))
    return `${pkg.name}@${pkg.version}`
  } catch {
    return "(unknown version — no readable package.json beside the bundle)"
  }
}

console.log(`patching: ${SRC}`)
console.log(`          ${versionOf(SRC)}`)

if (envHome === undefined) {
  // Warn when another DSH home exists, because building against the wrong core is
  // silent here and blank-GUI at runtime.
  const others = [
    join(homedir(), ".dsh-next"),
    join(homedir(), ".dsh-rc"),
    join(homedir(), ".dsh-test"),
  ].filter((h) => h !== defaultHome && (existsSync(bundleIn(h)) || existsSync(fallbackBundleIn(h))))
  if (others.length > 0) {
    console.warn(`warning: DSH_HOME is unset, so the default install (${defaultHome}) was used.`)
    console.warn(`         another DSH install was found at: ${others.join(", ")}`)
    console.warn(`         if you run that one, rebuild with: DSH_HOME=<path> node lib/build.mjs`)
    console.warn(`         (a client built from a different core version renders a blank GUI)`)
  }
}

let src = readFileSync(SRC, "utf8")

const expect = (haystack, needle, label) => {
  if (!haystack.includes(needle)) throw new Error(`patch anchor not found: ${label}`)
}

// ---------------------------------------------------------------------------
// 1. module id
// ---------------------------------------------------------------------------
const OLD_ID = `id:\`@deepseek-ai/dsh-client-ui-workspace\``
expect(src, OLD_ID, "module id")
src = src.replace(OLD_ID, `id:\`dsh-worktree-panel\``)

// ---------------------------------------------------------------------------
// 2. helper chunk injected before SessionTree
// ---------------------------------------------------------------------------
const HELPERS = `
		// ==================== dsh-worktree-panel augmentation ====================
		/** 会话行两态折叠的私有实现。0.2.0 的官方 bundle 里有模块内 collapsedSessionRows
		 *  和 COLLAPSED_SESSION_LIMIT；0.2.1 把它们改名成 watermarkRows / 内联掉，注入代码
		 *  若继续引用旧名，侧栏 slot 会直接 ReferenceError 崩掉（整个工作区列表消失）。
		 *  自带一份等价实现，别依赖官方的私有符号。 */
		const COLLAPSED_SESSION_LIMIT = 5;
		/** 「最近会话」tab 里展示的条数（超出靠列表滚动）；更多会话仍走官方搜索。 */
		const WTP_RECENT_PAGE = 30;
		/** Chrome 风格分组色：宿主文件里存 key，渲染时映射成十六进制。 */
		const WTP_GROUP_COLORS = ["grey", "blue", "red", "yellow", "green", "pink", "purple", "cyan"];
		const WTP_GROUP_HEX = {
			grey: "#9aa0a6",
			blue: "#1a73e8",
			red: "#d93025",
			yellow: "#f9ab00",
			green: "#1e8e3e",
			pink: "#d01884",
			purple: "#9334e6",
			cyan: "#007b83"
		};
		function __wtpGroupHex(color) {
			return WTP_GROUP_HEX[color] || WTP_GROUP_HEX.blue;
		}
		/** SessionTree 向下暴露分组数据/动作；官方会话行里注入的标签按钮消费它。 */
		const __wtpGroupCtx = (0, react.createContext)(null);
		/** apply() 把官方 UiWorkspaceService 挂到这里，供行内 pin/unpin 复用（patch 4d）。 */
		var __wtpWorkspaceService = null;
		function collapsedSessionRows(sessions, limit) {
			const keep = limit === void 0 ? COLLAPSED_SESSION_LIMIT : limit;
			const rows = [];
			let count = 0;
			for (const session of sessions) {
				if (session.blank) {
					rows.push(session);
					continue;
				}
				count += 1;
				if (count <= keep) rows.push(session);
			}
			return {
				rows,
				hiddenCount: sessions.length - rows.length
			};
		}
		var __wtpCssDone = false;
		/** 后端 worktreeRoot 取值 → 模式名："" = project，@sibling = sibling，绝对路径 = global。
		 *  集中到 HELPERS 块，避免配置对话框与通用设置行各写一份且哨兵常量不一致。 */
		var __wtpSiblingSentinel = "@sibling";
		function __wtpModeOfRoot(root) {
			var v = typeof root === "string" ? root.trim() : "";
			if (v.toLowerCase() === __wtpSiblingSentinel) return "sibling";
			return v === "" ? "project" : "global";
		}
		function __wtpEnsureCss() {
			if (__wtpCssDone || typeof document === "undefined") return;
			__wtpCssDone = true;
			if (document.querySelector("style[data-dsh-wtp]") !== null) return;
			var tag = document.createElement("style");
			tag.dataset.dshWtp = "";
			tag.textContent = [
				".dsh-wtp-worktree-row{display:flex;align-items:center;gap:6px;margin-left:14px;padding:0 8px;height:26px;border-radius:8px;cursor:pointer;font-size:13px;color:var(--dsw-alias-label-primary,#222831);line-height:1}",
				".dsh-wtp-worktree-row:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.12))}",
				".dsh-wtp-branch-icon{flex:none;width:12px;height:12px;color:var(--dsw-alias-label-tertiary,#8a919e);fill:currentColor;transition:transform .16s cubic-bezier(.4,0,.2,1),color .16s ease}",
				".dsh-wtp-branch-icon-open{transform:rotate(90deg)}",
				".dsh-wtp-worktree-row:hover .dsh-wtp-branch-icon{color:var(--dsw-alias-state-business-primary,#2f7cf6)}",
				".dsh-wtp-worktree-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:500}",
				".dsh-wtp-worktree-name-main{font-weight:650}",
				".dsh-wtp-row-actions{display:none;align-items:center;gap:2px;flex:none;margin-left:auto}",
				".dsh-wtp-worktree-row:hover .dsh-wtp-row-actions{display:inline-flex}",
				".dsh-wtp-dot{flex:none;width:7px;height:7px;border-radius:50%}",
				".dsh-wtp-dot-dirty{background:#f5a623}",
				".dsh-wtp-dot-clean{background:var(--dsw-alias-state-business-primary,#2f7cf6)}",
				".dsh-wtp-icon-btn{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border:none;background:transparent;border-radius:50%;color:var(--dsw-alias-label-secondary,#5f6672);cursor:pointer;font-size:12px;line-height:1}",
				".dsh-wtp-icon-btn:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.16));color:var(--dsw-alias-label-primary,#222831)}",
				".dsh-wtp-icon-btn-danger:hover{background:rgba(214,69,69,.12);color:#d64545}",
				".dsh-wtp-icon-btn-archive:hover{background:rgba(46,160,67,.14);color:#2e9b55}",
				// 侧栏视图切换：最近会话 / 置顶 / 工作区 三个文字 tab（下划线高亮），各自占满列表高度。
				".dsh-wtp-tabs{display:flex;flex:none;gap:12px;margin:0 8px;border-bottom:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,.14))}",
				".dsh-wtp-tab{position:relative;height:30px;padding:0 2px;border:none;background:transparent;color:var(--dsw-alias-label-tertiary,#8a919e);font-size:12.5px;font-weight:500;line-height:1;white-space:nowrap;cursor:pointer}",
				".dsh-wtp-tab:hover{color:var(--dsw-alias-label-secondary,#5f6672)}",
				".dsh-wtp-tab-active{color:var(--dsw-alias-label-primary,#222831)}",
				".dsh-wtp-tab-active:after{content:'';position:absolute;left:0;right:0;bottom:-1px;height:2px;border-radius:2px;background:var(--dsw-alias-state-business-primary,#2f7cf6)}",
				// 「临时会话」常驻入口：一条虚线动作行，压在列表顶部（不随列表滚动）。
				".dsh-wtp-quick-session{display:flex;align-items:center;gap:7px;flex:none;box-sizing:border-box;width:calc(100% - 16px);height:30px;margin:6px 8px 2px;padding:0 9px;border:1px dashed var(--dsw-alias-border-l2,rgba(127,127,127,.32));border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary,#5f6672);font-size:12.5px;font-weight:500;line-height:1;text-align:left;cursor:pointer;transition:border-color .12s ease,color .12s ease,background-color .12s ease}",
				".dsh-wtp-quick-session>svg{flex:none}",
				".dsh-wtp-quick-session:hover{border-color:var(--dsw-alias-state-business-primary,#2f7cf6);color:var(--dsw-alias-state-business-primary,#2f7cf6);background:rgba(47,124,246,.06)}",
				".dsh-wtp-quick-session-label{flex:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
				".dsh-wtp-quick-session-hint{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:right;font-size:11px;font-weight:400;color:var(--dsw-alias-label-tertiary,#8a919e)}",
				".dsh-wtp-quick-session:hover .dsh-wtp-quick-session-hint{color:inherit}",
				".dsh-wtp-quick-session-missing{opacity:.55;cursor:default}",
				".dsh-wtp-quick-session-missing:hover{border-color:var(--dsw-alias-border-l2,rgba(127,127,127,.32));color:var(--dsw-alias-label-secondary,#5f6672);background:transparent}",
				".dsh-wtp-recent{padding:4px 6px}",
				".dsh-wtp-recent-list{display:flex;flex-direction:column;gap:1px}",
				".dsh-wtp-recent-row{position:relative;display:flex;align-items:flex-start;gap:4px;box-sizing:border-box;width:100%;padding:3px 4px;border-radius:8px;background:var(--dsh-wtp-group-tint,transparent);color:var(--dsw-alias-label-primary,#222831)}",
				".dsh-wtp-recent-actions{position:absolute;top:3px;right:2px;display:flex;align-items:center;gap:2px;padding-left:12px;opacity:0;pointer-events:none;transition:opacity .12s ease;background:linear-gradient(90deg,transparent,var(--dsw-specific-sidebar-fill,#1f1f1f) 12px)}",
				".dsh-wtp-recent-row:hover .dsh-wtp-recent-actions,.dsh-wtp-recent-actions:focus-within,.dsh-wtp-menu-open .dsh-wtp-recent-actions{opacity:1;pointer-events:auto}",
				".dsh-wtp-recent-row:hover .dsh-wtp-recent-time,.dsh-wtp-menu-open .dsh-wtp-recent-time{visibility:hidden}",
				".dsh-wtp-recent-row:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.12))}",
				".dsh-wtp-recent-row-current{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.12))}",
				".dsh-wtp-recent-bar{flex:none;align-self:stretch;width:3px;min-height:14px;border-radius:2px}",
				".dsh-wtp-recent-section-head{display:flex;align-items:center;gap:4px;padding:3px 6px 2px;font-size:10.5px;line-height:14px;font-weight:600;color:var(--dsw-alias-label-tertiary,#8a919e)}",
				".dsh-wtp-recent-section-head>svg{color:var(--dsw-alias-state-business-primary,#2f7cf6)}",
				".dsh-wtp-recent-sep{height:1px;margin:5px 6px;background:var(--dsw-alias-border-l2,rgba(127,127,127,.16))}",
				".dsh-wtp-recent-more{display:block;width:100%;box-sizing:border-box;margin-top:2px;padding:6px 8px;border:none;border-radius:8px;background:transparent;color:var(--dsw-alias-label-tertiary,#8a919e);font-size:12px;line-height:16px;text-align:center;cursor:pointer;transition:background-color .12s ease,color .12s ease}",
				".dsh-wtp-recent-more:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.12));color:var(--dsw-alias-label-secondary,#5f6672)}",
				".dsh-wtp-recent-main{display:flex;align-items:flex-start;gap:6px;flex:1;min-width:0;padding:0;border:none;background:transparent;color:inherit;text-align:left;cursor:pointer}",
				".dsh-wtp-recent-anchor{flex:none;display:inline-flex;align-items:center;justify-content:center;width:18px;height:20px;box-sizing:border-box;padding:0;border:none;border-radius:5px;background:transparent;color:var(--dsw-alias-label-tertiary,#8a919e);cursor:pointer;transition:opacity .12s ease,color .12s ease,background-color .12s ease}",
				".dsh-wtp-recent-anchor:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.12));color:var(--dsw-alias-state-business-primary,#2f7cf6)}",
				".dsh-wtp-recent-anchor.dsh-wtp-pin-on{color:var(--dsw-alias-state-business-primary,#2f7cf6)}",
				".dsh-wtp-recent-anchor.dsh-wtp-session-delete:hover:not(:disabled){background:rgba(214,69,69,.12);color:#d64545}",
				".dsh-wtp-recent-anchor.dsh-wtp-session-delete:disabled{opacity:.35;cursor:not-allowed}",
				".dsh-wtp-recent-dot{flex:none;display:inline-flex;align-items:center;justify-content:center;width:16px;height:20px}",
				".dsh-wtp-recent-text{flex:1;min-width:0;display:flex;flex-direction:column}",
				".dsh-wtp-recent-title-row{display:flex;align-items:center;gap:4px;min-width:0}",
				".dsh-wtp-recent-title{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:14px;line-height:20px}",
				".dsh-wtp-recent-pin{flex:none;display:inline-flex;align-items:center;color:var(--dsw-alias-state-business-primary,#2f7cf6)}",
				".dsh-wtp-recent-context-row{display:flex;flex-wrap:wrap;align-items:center;column-gap:6px;row-gap:1px;min-width:0;font-size:12px;line-height:16px}",
				".dsh-wtp-recent-group{flex:0 1 auto;display:inline-flex;align-items:center;gap:4px;max-width:100%;height:14px;padding:0 6px;border-radius:7px;box-sizing:border-box}",
				".dsh-wtp-recent-group-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:10.5px;line-height:14px;color:var(--dsw-alias-label-secondary,#5f6672)}",
				".dsh-wtp-recent-context{display:inline-flex;align-items:center;gap:3px;flex:0 1 auto;min-width:0;font-size:12px;line-height:16px;color:var(--dsw-alias-label-tertiary,#8a919e)}",
				".dsh-wtp-recent-context>svg{flex:none}",
				".dsh-wtp-recent-context-text{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
				".dsh-wtp-recent-branch{display:flex;align-items:center;gap:4px;min-width:0;font-size:12px;line-height:16px;color:var(--dsw-alias-label-tertiary,#8a919e)}",
				".dsh-wtp-recent-branch .dsh-wtp-branch-icon{width:11px;height:11px}",
				".dsh-wtp-recent-branch-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
				".dsh-wtp-recent-time{flex:none;font-size:10px;line-height:20px;color:var(--dsw-alias-label-tertiary,#8a919e)}",
				".dsh-wtp-recent-empty{color:var(--dsw-alias-label-tertiary,#8a919e);padding:4px 8px;font-size:12px;line-height:18px}",
				// 会话分组（Chrome tab group 风格）：彩色圆点 + 染色标题 + 可折叠。
				".dsh-wtp-groups{display:flex;flex-direction:column;gap:6px;padding:6px 6px 10px}",
				".dsh-wtp-groups-bar{display:flex;justify-content:flex-end;padding:0 2px}",
				".dsh-wtp-groups-new{border:none;background:transparent;color:var(--dsw-alias-label-tertiary,#8a919e);font-size:11.5px;line-height:16px;padding:3px 8px;border-radius:6px;cursor:pointer;white-space:nowrap}",
				".dsh-wtp-groups-new:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.12));color:var(--dsw-alias-label-primary,#222831)}",
				".dsh-wtp-group-section{border:1px solid transparent;border-radius:10px;padding:2px 0 4px}",
				".dsh-wtp-group-head{display:flex;align-items:center;gap:4px;padding:1px 4px}",
				".dsh-wtp-group-toggle{display:flex;align-items:center;gap:6px;flex:1;min-width:0;padding:3px 2px;border:none;background:transparent;color:var(--dsw-alias-label-primary,#222831);font-size:12px;font-weight:600;line-height:16px;cursor:pointer;text-align:left}",
				".dsh-wtp-gdot{flex:none;width:8px;height:8px;border-radius:50%}",
				".dsh-wtp-group-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
				".dsh-wtp-group-count{flex:none;color:var(--dsw-alias-label-tertiary,#8a919e);font-size:10.5px;font-weight:400}",
				".dsh-wtp-group-edit{width:22px;height:22px;opacity:.55}",
				".dsh-wtp-group-head:hover .dsh-wtp-group-edit{opacity:1}",
				".dsh-wtp-group-empty{color:var(--dsw-alias-label-tertiary,#8a919e);padding:2px 8px 4px 18px;font-size:11.5px;line-height:16px}",
				".dsh-wtp-group-input{box-sizing:border-box;width:100%;height:32px;border:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,.25));border-radius:8px;background:transparent;color:var(--dsw-alias-label-primary,#222831);padding:0 10px;font-size:13px;outline:none}",
				".dsh-wtp-group-input:focus{border-color:var(--dsw-alias-state-business-primary,#2f7cf6)}",
				".dsh-wtp-color-row{display:flex;gap:8px;margin:12px 0 4px}",
				".dsh-wtp-color-swatch{width:20px;height:20px;border-radius:50%;border:none;padding:0;cursor:pointer;box-shadow:0 0 0 1px rgba(0,0,0,.12)}",
				".dsh-wtp-color-swatch-active{box-shadow:0 0 0 2px var(--dsw-alias-bg-layer-1,#fff),0 0 0 4px var(--dsw-alias-label-secondary,#5f6672)}",
				".dsh-wtp-group-delete{color:#d64545}",
				".dsh-wtp-groups-empty{color:var(--dsw-alias-label-tertiary,#8a919e);padding:6px 8px;font-size:12px;line-height:18px}",
				".dsh-wtp-groups-hint{color:var(--dsw-alias-label-tertiary,#8a919e);font-size:11px;line-height:16px;padding:0 2px}",
				// 从最近会话跳转过来时，短暂高亮目标会话行和它所在的 worktree 行。
				"@keyframes dsh-wtp-reveal{0%{background-color:rgba(47,124,246,.32)}70%{background-color:rgba(47,124,246,.14)}100%{background-color:transparent}}",
				".dsh-wtp-revealed{animation:dsh-wtp-reveal 1.3s cubic-bezier(.2,.8,.3,1)}",
				".dsh-wtp-dialog-overlay{position:fixed;inset:0;background:rgba(15,20,30,.34);backdrop-filter:blur(2px);z-index:1200;display:flex;align-items:center;justify-content:center}",
				".dsh-wtp-dialog{box-sizing:border-box;width:min(380px,calc(100vw - 48px));max-height:78vh;overflow-y:auto;background:var(--dsw-alias-bg-layer-1,#fff);border:1px solid rgba(0,0,0,.08);border-radius:14px;padding:20px;box-shadow:0 12px 40px rgba(0,0,0,.18),0 2px 8px rgba(0,0,0,.08);color:var(--dsw-alias-label-primary,#222831);animation:dsh-wtp-dialog-in .16s cubic-bezier(.2,.8,.3,1)}",
				"@keyframes dsh-wtp-dialog-in{from{opacity:0;transform:scale(.96) translateY(8px)}to{opacity:1;transform:none}}",
				".dsh-wtp-dialog-title{display:flex;align-items:center;gap:8px;font-size:13.5px;font-weight:600;margin-bottom:12px;color:var(--dsw-alias-label-primary,#222831)}",
				".dsh-wtp-dialog-title-text{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
				".dsh-wtp-spinner{flex:none;width:12px;height:12px;border-radius:50%;border:2px solid var(--dsw-alias-border-l2,rgba(0,0,0,.15));border-top-color:var(--dsw-alias-state-business-primary,#2f7cf6);animation:dsh-wtp-spin .7s linear infinite;display:inline-block}",
				"@keyframes dsh-wtp-spin{to{transform:rotate(360deg)}}",
				".dsh-wtp-disabled{opacity:.5;pointer-events:none}",
				".dsh-wtp-dirty-warn{font-size:11px;line-height:1.5;color:#b8791a;background:rgba(245,166,35,.12);border-radius:6px;padding:6px 10px;margin:4px 0 10px}",
				".dsh-wtp-dialog-action-desc{display:block;font-size:11px;line-height:1.5;font-weight:400;color:var(--dsw-alias-label-tertiary,#8a919e);margin-top:3px}",
				".dsh-wtp-btn-primary:disabled{background:var(--dsw-alias-fill-l2,#e5e7eb);color:var(--dsw-alias-label-tertiary,#9aa0a6);cursor:not-allowed}",
				".dsh-wtp-dialog-action:disabled{opacity:.5;cursor:default}",
				".dsh-wtp-dialog .dsh-wtp-error{padding:0 0 4px;margin-bottom:8px}",
				".dsh-wtp-dialog-section{font-size:11px;line-height:1.5;color:var(--dsw-alias-label-tertiary,#8a919e);margin:4px 0 10px}",
				".dsh-wtp-dialog-actions-col{display:flex;flex-direction:column;gap:10px}",
				".dsh-wtp-dialog-action{width:100%;text-align:left;padding:9px 12px;border:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.12));border-radius:10px;background:transparent;color:var(--dsw-alias-label-primary,#222831);font-size:12.5px;line-height:1.4;cursor:pointer}",
				".dsh-wtp-dialog-action:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.12))}",
				".dsh-wtp-dialog-action-title{display:block;font-size:12.5px;font-weight:600;line-height:1.4}",
				".dsh-wtp-dialog-action-primary{width:100%;text-align:left;padding:10px 12px;border:1px solid transparent;border-radius:10px;background:var(--dsw-alias-state-business-primary,#2f7cf6);color:#fff;font-size:12.5px;line-height:1.4;cursor:pointer;display:flex;flex-direction:column;gap:3px}",
				".dsh-wtp-dialog-action-primary:hover{background:var(--dsw-alias-state-business-hover,#245ec4)}",
				".dsh-wtp-dialog-action-primary:disabled{opacity:.6;cursor:default}",
				".dsh-wtp-dialog-action-primary .dsh-wtp-dialog-action-desc{color:rgba(255,255,255,.82)}",
				".dsh-wtp-btn-primary{flex:none;height:30px;padding:0 16px;border:none;border-radius:8px;background:var(--dsw-alias-state-business-primary,#2f7cf6);color:#fff;font-size:12.5px;font-weight:500;line-height:1;cursor:pointer}",
				".dsh-wtp-btn-primary:hover{background:var(--dsw-alias-state-business-hover,#245ec4)}",
				".dsh-wtp-btn-primary:disabled:hover{background:var(--dsw-alias-fill-l2,#e5e7eb)}",
				".dsh-wtp-btn-ghost{flex:none;height:30px;padding:0 14px;border:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.14));border-radius:8px;background:transparent;color:var(--dsw-alias-label-primary,#222831);font-size:12.5px;font-weight:500;line-height:1;cursor:pointer}",
				".dsh-wtp-btn-ghost:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.12))}",
				".dsh-wtp-pill{flex:none;font-size:11px;font-weight:500;padding:1px 7px;border-radius:8px;background:var(--dsw-alias-fill-l2,rgba(127,127,127,.16));color:var(--dsw-alias-label-secondary,#5f6672);max-width:90px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
				".dsh-wtp-pill-btn{border:1px solid transparent;cursor:pointer;transition:border-color .15s ease,color .15s ease,background .15s ease}",
				".dsh-wtp-pill-btn:hover{border-color:var(--dsw-alias-state-business-primary,#2f7cf6);color:var(--dsw-alias-state-business-primary,#2f7cf6)}",
				".dsh-wtp-select-box{width:100%;box-sizing:border-box;height:32px;padding:0 28px 0 10px;cursor:pointer;appearance:none;background-image:linear-gradient(45deg,transparent 50%,var(--dsw-alias-label-secondary,#5f6672) 50%),linear-gradient(135deg,var(--dsw-alias-label-secondary,#5f6672) 50%,transparent 50%);background-position:calc(100% - 16px) 50%,calc(100% - 11px) 50%;background-size:5px 5px,5px 5px;background-repeat:no-repeat}",
				".dsh-wtp-dialog-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:12px;flex-wrap:wrap}",
				".dsh-wtp-branch-item-current{cursor:default;opacity:.85}",
				".dsh-wtp-status{flex:none;font-size:10.5px;color:var(--dsw-alias-label-tertiary,#8a919e)}",
				".dsh-wtp-status-dirty{color:#d98a1d}",
				".dsh-wtp-status-clean{color:var(--dsw-alias-state-business-primary,#2f7cf6)}",
				".dsh-wtp-nested{margin-left:18px;padding-left:8px;border-left:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.08));animation:dsh-wtp-nested-in .14s ease}",
				"@keyframes dsh-wtp-nested-in{from{opacity:0;transform:translateY(-2px)}to{opacity:1;transform:none}}",
				".dsh-wtp-archived-section{margin-left:14px;margin-top:3px}",
				".dsh-wtp-archived-toggle{display:flex;align-items:center;gap:4px;width:100%;padding:4px 8px;border:none;border-radius:8px;background:transparent;color:var(--dsw-alias-label-tertiary,#8a919e);font-size:12px;line-height:1.3;cursor:pointer;text-align:left}",
				".dsh-wtp-archived-toggle:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.12));color:var(--dsw-alias-label-secondary,#5f6672)}",
				".dsh-wtp-archived-entries{margin:2px 0 2px 8px;padding-left:8px;border-left:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.08))}",
				".dsh-wtp-archived-item{padding:4px 6px;border-radius:6px}",
				".dsh-wtp-archived-item:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.1))}",
				".dsh-wtp-archived-head{display:flex;align-items:center;gap:6px;min-width:0;font-size:12px}",
				".dsh-wtp-archived-meta{flex:none;color:var(--dsw-alias-label-tertiary,#8a919e);font-size:10.5px}",
				".dsh-wtp-archived-restore{margin-left:auto;flex:none;border:none;background:transparent;color:var(--dsw-alias-state-business-primary,#2f7cf6);font-size:11px;line-height:1.4;cursor:pointer;padding:1px 4px;border-radius:4px}",
				".dsh-wtp-archived-restore:hover{background:rgba(47,124,246,.1)}",
				".dsh-wtp-archived-delete{color:#d64545}",
				".dsh-wtp-archived-delete:hover{background:rgba(214,69,69,.12);color:#c33}",
				".dsh-wtp-archived-sessions{display:flex;flex-direction:column;gap:1px;margin:2px 0 0 4px;color:var(--dsw-alias-label-tertiary,#8a919e);font-size:11px;opacity:.82}",
				".dsh-wtp-archived-session{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
				".dsh-wtp-picker-row{display:flex;align-items:center;gap:6px;margin-left:14px;padding:4px 8px;border-radius:8px;cursor:pointer;font-size:12px;color:var(--dsw-alias-label-tertiary,#8a919e)}",
				".dsh-wtp-picker-row:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.12));color:var(--dsw-alias-state-business-primary,#2f7cf6)}",
				".dsh-wtp-picker-open{margin-left:14px;padding:2px 8px 8px}",
				".dsh-wtp-branch-list{max-height:224px;overflow-y:auto;margin:0 -4px 2px;padding-right:2px}",
				".dsh-wtp-branch-item{display:flex;align-items:center;gap:8px;padding:7px 10px;border-radius:8px;font-size:12.5px;color:var(--dsw-alias-label-primary,#222831);cursor:pointer;transition:background .12s ease}",
				".dsh-wtp-branch-item:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.12))}",
				".dsh-wtp-branch-item-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
				".dsh-wtp-tag{flex:none;font-size:10.5px;font-weight:500;padding:1px 7px;border-radius:999px;border:1px solid var(--dsw-alias-state-business-primary,#2f7cf6);color:var(--dsw-alias-state-business-primary,#2f7cf6);white-space:nowrap}",
				".dsh-wtp-branch-plus{flex:none;width:20px;height:20px;display:inline-flex;align-items:center;justify-content:center;border-radius:50%;color:var(--dsw-alias-label-secondary,#5f6672);font-size:14px;line-height:1;transition:background .12s ease,color .12s ease}",
				".dsh-wtp-branch-item:hover .dsh-wtp-branch-plus{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.18));color:var(--dsw-alias-state-business-primary,#2f7cf6)}",
				".dsh-wtp-dialog-divider{border-top:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.08));margin:16px 0 14px}",
				".dsh-wtp-newbranch-row{display:flex;align-items:center;gap:8px}",
				".dsh-wtp-empty{padding:18px 6px;text-align:center;color:var(--dsw-alias-label-tertiary,#8a919e);font-size:12px;line-height:1.6}",
				".dsh-wtp-input{display:block;width:100%;box-sizing:border-box;height:32px;background:var(--dsw-alias-bg-layer-1,#f3f4f6);border:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.12));color:var(--dsw-alias-label-primary,#222831);border-radius:8px;padding:0 10px;font-size:12.5px;outline:none}",
				".dsh-wtp-input:focus{border-color:var(--dsw-alias-state-business-primary,#2f7cf6)}",
				".dsh-wtp-btn-block{width:100%;justify-content:center;margin-top:12px}",
				".dsh-wtp-error{color:var(--dsw-alias-state-error-primary,#d64545);font-size:11.5px;padding:4px 8px 0 22px;white-space:pre-wrap}",
				".dsh-wtp-config-row{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:10px;padding-top:10px;border-top:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.08))}",
				".dsh-wtp-config-loc{font-size:11px;color:var(--dsw-alias-label-tertiary,#8a919e);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
				".dsh-wtp-config-gear{border:none;background:none;cursor:pointer;font-size:14px;line-height:1;padding:2px 4px;border-radius:6px;color:var(--dsw-alias-label-tertiary,#8a919e);flex:none}",
				".dsh-wtp-config-gear:hover{color:var(--dsw-alias-label-primary,#222831);background:var(--dsw-alias-bg-layer-1,#f3f4f6)}",
				".dsh-wtp-config-desc{margin-top:10px;font-size:11px;color:var(--dsw-alias-label-tertiary,#8a919e);line-height:1.6}",
				".dsh-wtp-settings-row{padding:16px 0;border-bottom:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.08));display:flex;flex-direction:column;gap:10px}",
				".dsh-wtp-plugin-config{display:flex;flex-direction:column;min-width:0}",
				".dsh-wtp-plugin-config .dsh-wtp-settings-row:last-child{border-bottom:0}",
				".dsh-wtp-settings-title{color:var(--dsw-alias-label-primary,#222831);font-size:14px;line-height:22px}",
				".dsh-wtp-settings-radio{display:flex;align-items:center;gap:6px;cursor:pointer;padding:2px 0}",
				".dsh-wtp-settings-radio input[type=radio]{accent-color:var(--dsw-alias-state-business-primary,#2f7cf6);margin:0}",
				".dsh-wtp-settings-radio-label{font-size:13px;color:var(--dsw-alias-label-primary,#222831)}",
				".dsh-wtp-settings-radio-hint{font-size:11px;color:var(--dsw-alias-label-tertiary,#8a919e);margin-left:2px}",
				".dsh-wtp-settings-path{margin-top:2px;margin-left:22px;max-width:420px}",
				".dsh-wtp-settings-saving{font-size:11px;color:var(--dsw-alias-label-tertiary,#8a919e);margin-top:2px;margin-left:22px}",
				".dsh-wtp-migrate-box{margin-top:4px;padding:12px;border:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.08));border-radius:8px;background:var(--dsw-alias-bg-layer-1,#f3f4f6)}",
				".dsh-wtp-migrate-title{font-size:12.5px;color:var(--dsw-alias-label-primary,#222831);font-weight:500;margin-bottom:8px}",
				".dsh-wtp-migrate-list{list-style:none;margin:0;padding:0;max-height:180px;overflow-y:auto}",
				".dsh-wtp-migrate-item{display:flex;justify-content:space-between;align-items:flex-start;gap:8px;padding:4px 0;font-size:12px;line-height:1.5}",
				".dsh-wtp-migrate-item:not(:last-child){border-bottom:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.05))}",
				".dsh-wtp-migrate-item-name{color:var(--dsw-alias-label-primary,#222831);font-weight:500;flex:none}",
				".dsh-wtp-migrate-item-path{color:var(--dsw-alias-label-tertiary,#8a919e);text-align:right;word-break:break-all;min-width:0}",
				".dsh-wtp-migrate-item-skip .dsh-wtp-migrate-item-path{color:var(--dsw-alias-state-warning-primary,#d97706)}",
				".dsh-wtp-migrate-done{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:4px;font-size:12px;color:var(--dsw-alias-label-primary,#222831)}",
				".dsh-wtp-handoff-card{margin:6px 8px 8px;padding:8px 10px;border:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.08));border-radius:8px;background:var(--dsw-alias-bg-l1,#fff);display:flex;flex-direction:column;gap:4px;font-size:12px;line-height:1.45}",
				".dsh-wtp-handoff-card.is-failed{border-color:var(--dsw-alias-state-error-primary,#d64545)}",
				".dsh-wtp-handoff-status{font-weight:600;color:var(--dsw-alias-label-primary,#222831);white-space:pre-wrap}",
				".dsh-wtp-handoff-card.is-failed .dsh-wtp-handoff-status{color:var(--dsw-alias-state-error-primary,#d64545)}",
				".dsh-wtp-handoff-meta{color:var(--dsw-alias-label-secondary,#667085);word-break:break-word}",
				".dsh-wtp-handoff-task{color:var(--dsw-alias-label-tertiary,#8a919e);overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}",
				".dsh-wtp-handoff-actions{display:flex;flex-wrap:wrap;gap:6px;margin-top:2px}",
				".dsh-wtp-handoff-btn{border:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.14));border-radius:5px;background:transparent;color:var(--dsw-alias-label-primary,#222831);font-size:11.5px;padding:2px 7px;cursor:pointer}",
				".dsh-wtp-handoff-btn:disabled{opacity:.5;cursor:default}",
				".dsh-wtp-settings-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:8px}"
			].join("\\n");
			document.head.appendChild(tag);
		}
		function __wtpApi() {
			var prefix = "/api/dsh-worktree";
			// 非 2xx 一律抛错（否则 404 等会被当成成功、静默失败）。
			var jsonOrThrow = (r) => r.json().then((d) => {
				if (!r.ok) throw new Error(d.error || d.message || ("HTTP " + r.status));
				return d;
			}).catch((e) => { throw e; });
			var post = (path, body) => fetch(prefix + path, {
				method: "POST",
				credentials: "same-origin",
				headers: { "content-type": "application/json" },
				body: JSON.stringify(body ?? {})
			}).then(jsonOrThrow);
			return {
				tree: () => fetch(prefix + "/tree", { credentials: "same-origin" }).then(jsonOrThrow),
				handoffs: () => fetch(prefix + "/handoffs", { credentials: "same-origin" }).then(jsonOrThrow),
				groups: () => fetch(prefix + "/groups", { credentials: "same-origin" }).then(jsonOrThrow),
				mutateGroups: (body) => post("/groups", body),
				addRepo: (path) => post("/repos", { path }),
				initRepo: (path) => post("/repos/init", { path }),
				createWorktree: (repo, branch) => post("/worktrees", { repo, branch }),
				removePreview: (repo, branch) => post("/worktrees/remove-preview", { repo, branch }),
				removeWorktree: (repo, branch, stopActivity, force) => post("/worktrees/remove", { repo, branch, stopActivity: stopActivity === true, force: force === true }),
				archiveWorktree: (repo, branch, stopActivity, force) => post("/worktrees/archive", { repo, branch, stopActivity: stopActivity === true, force: force === true }),
				restoreArchivedWorktree: (id) => post("/worktrees/restore-archived", { id }),
				archivedWorktreeDeletePreview: (id) => post("/worktrees/archived-delete-preview", { id }),
				deleteArchivedWorktree: (id, stopActivity) => post("/worktrees/archived-delete", { id, stopActivity: stopActivity === true }),
				sessionDeletePreview: (sessionId) => post("/sessions/delete-preview", { sessionId }),
				deleteSession: (sessionId, stopActivity) => post("/sessions/delete", { sessionId, stopActivity: stopActivity === true }),
				registerWorktree: (repo, branch) => post("/worktrees/register", { repo, branch }),
				switchMain: (repo, branch, create) => post("/worktrees/switch", { repo, branch, create: create === true }),
				retryHandoff: (sessionId) => post("/handoffs/retry", { sessionId }),
				dismissHandoff: (sessionId) => post("/handoffs/dismiss", { sessionId }),
				getConfig: () => fetch(prefix + "/config", { credentials: "same-origin" }).then(jsonOrThrow),
				setConfig: (body) => post("/config", typeof body === "string" ? { worktreeRoot: body } : body),
				setWorktreeTaskMode: (worktreeTaskMode) => post("/config", { worktreeTaskMode }),
				migrate: (body) => post("/migrate", body)
			};
		}
		/** Worktree topology + actions state for the browser tree. */
		function __wtpUseTopology() {
			__wtpEnsureCss();
			var api = (0, react.useMemo)(() => __wtpApi(), []);
			// Test seam (browser never sets it): SSR/render tests seed the initial tree.
			var initialTree = typeof window !== "undefined" && window.__wtpInitialTree ? window.__wtpInitialTree : null;
			var [tree, setTreeState] = (0, react.useState)(initialTree ? { repos: initialTree.repos || [], workspaces: initialTree.workspaces || [], handoffs: Array.isArray(initialTree.handoffs) ? initialTree.handoffs : [] } : { repos: [], workspaces: [], handoffs: [] });
			var treeStateRef = (0, react.useRef)(tree);
			treeStateRef.current = tree;
			var setTree = (next) => {
				var state = reloadRef.current;
				setTreeState((prev) => {
					var value = typeof next === "function" ? next(prev) : next;
					if (state !== null) state.currentTree = value;
					return value;
				});
			};
			var [config, setConfigState] = (0, react.useState)({
				worktreeRoot: initialTree && typeof initialTree.worktreeRoot === "string" ? initialTree.worktreeRoot : "",
				quickSessionWorkspaceId: initialTree && typeof initialTree.quickSessionWorkspaceId === "string" ? initialTree.quickSessionWorkspaceId : "",
			});
			var [actionError, setActionErrorState] = (0, react.useState)(null);
			var setActionError = (message) => {
				if (reloadRef.current !== null) reloadRef.current.error = message;
				setActionErrorState(message);
			};
			var [branchPickerOpen, setBranchPickerOpen] = (0, react.useState)(null);
			var [newBranch, setNewBranch] = (0, react.useState)("");
			var [dialog, setDialog] = (0, react.useState)(null);
			// 会话分组：宿主文件持久化（worktree-panel-groups.json）。
			var [groups, setGroups] = (0, react.useState)([]);
			var [groupsReady, setGroupsReady] = (0, react.useState)(true);
			// /tree 是独立于官方 workspace 流的拓扑快照。只用一个在途守卫会丢掉操作后的刷新，
			// 也会让旧响应覆盖新拓扑。请求串行：手动操作等在途请求结束后再取，空闲时的触发器合并。
			// 旧 generation 的响应只允许清除自己的错误，不能提交 tree 或关闭新一轮的错误反馈。
			var reloadRef = (0, react.useRef)(null);
			if (reloadRef.current === null) reloadRef.current = {
				generation: 0, committed: 0, pending: false, queued: null, timer: null, disposed: false, error: null, committedTree: null,
				currentTree: treeStateRef.current, optimisticTree: null, optimisticVersion: 0, setGeneration: 0, requestError: null,
				settings: { root: config.worktreeRoot }
			};
			reloadRef.current.error = actionError;
			// 显式用户状态的更新只合并 workspaceId；若已有刷新提交了新快照，以新快照
			// 为底，不能把挂靠信息写回旧树后反过来覆盖更新的 branch/dirty 状态。
			var applyWorktreeWorkspaceId = (repoName, worktreeName, workspaceId) => {
				var state = reloadRef.current;
				var base = state.committedTree !== null ? state.committedTree : state.optimisticTree || state.currentTree;
				if (!base || !Array.isArray(base.repos)) return;
				var patchRepos = (repos) => repos.map((rr) => rr.name === repoName ? {
					...rr, worktrees: (rr.worktrees || []).map((w) => w.name === worktreeName ? { ...w, workspaceId } : w)
				} : rr);
				state.optimisticTree = { ...base, repos: patchRepos(base.repos) };
				state.optimisticVersion++;
				state.setGeneration++;
				setTree((prev) => ({ ...prev, repos: patchRepos(prev.repos || []) }));
			};
			reloadRef.current.applyWorktreeWorkspaceId = applyWorktreeWorkspaceId;
			var reload = (0, react.useCallback)(() => {
				var state = reloadRef.current;
				if (state.disposed) return Promise.resolve();
				if (state.queued !== null) {
					var run = state.queued;
					state.queued = null;
					run();
				}
				var committedTree = state.committedTree;
				if (committedTree !== null && state.optimisticTree === null) setTree((prev) => prev === committedTree ? prev : committedTree);
				if (state.pending) return Promise.resolve();
				state.pending = true;
				var generation = ++state.generation;
				// 真正发出查询前恢复权威快照：排队中的旧闭包可能已经改了 React 状态。
				if (state.committedTree !== null && state.optimisticTree === null) {
					var committedTree = state.committedTree;
					setTree((prev) => prev === committedTree ? prev : committedTree);
				}
				var request = Promise.resolve().then(() => api.tree()).then((t) => {
					if (reloadRef.current !== state || state.disposed || generation < state.committed) return;
					if (!t || !Array.isArray(t.repos)) {
						var invalid = "无效的拓扑响应";
						state.requestError = invalid;
						state.error = invalid;
						setActionError(invalid);
						return;
					}
					// 每个成功响应都作废此前发出的查询结果，即使分支名没变。
					// 注册成功的乐观 workspaceId 仅作为新响应的补丁，不能丢也不能回流旧 branch。
					state.committed = state.generation;
					var nextTree = t;
					if (state.optimisticVersion > 0) {
						var optimisticRepos = new Map((state.optimisticTree?.repos || []).flatMap((repo) => (repo.worktrees || []).map((wt) => [[repo.name, wt.name], wt.workspaceId])));
						nextTree = { ...t, repos: (t.repos || []).map((repo) => ({ ...repo, worktrees: (repo.worktrees || []).map((wt) => {
							var workspaceId = wt.workspaceId ?? optimisticRepos.get(repo.name + "\0" + wt.name);
							return workspaceId == null ? wt : { ...wt, workspaceId };
						}) })) };
					}
					state.optimisticTree = null;
					state.optimisticVersion = 0;
					state.currentTree = nextTree;
					state.committedTree = nextTree;
					var setGeneration = ++state.setGeneration;
					setTree((prev) => {
						if (setGeneration !== state.setGeneration) return prev;
						return nextTree;
					});
					setConfigState({
						worktreeRoot: typeof t.worktreeRoot === "string" ? t.worktreeRoot : "",
						quickSessionWorkspaceId: typeof t.quickSessionWorkspaceId === "string" ? t.quickSessionWorkspaceId : "",
					});
					if (state.requestError !== null && state.error === state.requestError) {
						state.error = null;
						setActionError(null);
					}
					state.requestError = null;
				}, (e) => {
					if (reloadRef.current !== state || state.disposed || generation < state.committed) return;
					var message = String((e && e.message) || e);
					state.requestError = message;
					state.error = message;
					setActionError(message);
				}).then(() => {
					if (reloadRef.current !== state) return;
					state.pending = false;
					if (state.disposed) return;
					// 已提交的最新快照仍是权威状态；旧闭包里的 setTree 不能在其后再把
					// 它改回旧分支，即使那次状态更新被排队到刷新结束之后。
					var committedTree = state.committedTree;
					if (committedTree !== null && state.optimisticTree === null) setTree((prev) => prev === committedTree ? prev : committedTree);
					if (state.timer !== null) window.clearTimeout(state.timer);
					state.timer = null;
					if (state.queued !== null || generation < state.generation) return reload();
				});
				return request;
			}, [api]);
			// mutation 应答到达后立即取新快照；普通触发器只安排一次尾部刷新，不丢在途期间的多次变更。
			var reloadDebounced = (0, react.useCallback)((immediate) => {
				var state = reloadRef.current;
				if (state.disposed) return;
				var committedTree = state.committedTree;
				if (committedTree !== null && state.optimisticTree === null) setTree((prev) => prev === committedTree ? prev : committedTree);
				if (immediate === true) {
					if (state.timer !== null) window.clearTimeout(state.timer);
					state.timer = null;
					if (!state.pending) state.queued = null;
					reload();
					return;
				}
				// 在途期间多次触发只排一个尾部刷新。pending 完成时会先消费 queued，
				// 再释放 pending 并重新进入 reload，读到的必然是那时的新快照。
				if (state.pending) {
					if (state.queued === null) state.queued = () => reload();
					return;
				}
				var run = () => reload();
				state.queued = run;
				state.timer = window.setTimeout(() => {
					if (reloadRef.current !== state || state.disposed) return;
					state.timer = null;
					run();
				}, 250);
			}, [reload]);
			var reloadEffectsInstalled = false;
			(0, react.useEffect)(() => {
				var state = reloadRef.current;
				state.disposed = false;
				reloadEffectsInstalled = true;
				reloadRef.current.trigger = (immediate) => {
					if (reloadEffectsInstalled) reloadDebounced(immediate);
				};
				return () => {
					reloadEffectsInstalled = false;
					state.disposed = true;
					if (state.timer !== null) window.clearTimeout(state.timer);
					state.timer = null;
					state.queued = null;
				};
			}, [reload]);
			var reloadGroups = (0, react.useCallback)(() => {
				api.groups().then((r) => {
					setGroups(r && Array.isArray(r.groups) ? r.groups : []);
					setGroupsReady(true);
				}).catch(() => {
					// 宿主还没重启、没有 /groups 路由时降级为「不可用」提示。
					setGroupsReady(false);
				});
			}, [api]);
			(0, react.useEffect)(() => { reloadGroups(); }, [reloadGroups]);
			var mutateGroups = (0, react.useCallback)((body) => api.mutateGroups(body).then((r) => {
				if (r && Array.isArray(r.groups)) setGroups(r.groups);
				setGroupsReady(true);
				setActionError(null);
				return r;
			}).catch((e) => {
				setActionError(String((e && e.message) || e));
				throw e;
			}), [api]);
			return { api, tree, setTree, applyWorktreeWorkspaceId, reload, reloadDebounced, actionError, setActionError, branchPickerOpen, setBranchPickerOpen, newBranch, setNewBranch, dialog, setDialog, config, groups, groupsReady, reloadGroups, mutateGroups };
		}
		/** Worktree 状态小圆点（默认隐藏，悬停浮现）。 */
		function __wtpStatus({ dirty, t }) {
			if (dirty == null) return null;
			return (0, react_jsx_runtime.jsx)("span", {
				className: "dsh-wtp-dot" + (dirty > 0 ? " dsh-wtp-dot-dirty" : " dsh-wtp-dot-clean"),
				title: dirty > 0 ? t("wtp.dirty") : t("wtp.clean")
			});
		}
		/** 最近会话的一行：点正文 = 打开会话；右侧定位按钮 = 展开并滚动到它在侧栏里的位置。
		 *  归属分成「项目(工作区)」和「worktree 分支」两行，避免合成一行后被截断看不清。 */
		function __wtpRecentRow({ node, context, currentId, now, onOpen, onReveal, onAssign, onAssignNew, groups, groupsReady, showGroup, renderSlot, renderFactorySlot, t }) {
			const statuses = sessionStatuses(node, t);
			const label = displayTitle(node, t);
			const project = context == null ? t("group.ungrouped") : context.project;
			const worktree = context == null ? void 0 : context.worktree;
			const title = worktree == null ? label + "\\n" + project : label + "\\n" + project + "\\n" + worktree;
			const groupList = Array.isArray(groups) ? groups : [];
			const currentGroup = groupList.find((group) => group.sessionIds.includes(node.id));
			const [menuOpen, setMenuOpen] = (0, react.useState)(false);
			const [sessionMenuOpen, setSessionMenuOpen] = (0, react.useState)(false);
			const sessionMenuState = (0, react.useMemo)(() => [sessionMenuOpen, setSessionMenuOpen], [sessionMenuOpen]);
			const anyMenuOpen = menuOpen || sessionMenuOpen;
			const menuItems = [];
			for (const group of groupList) menuItems.push({
				id: group.id,
				label: group.name,
				icon: (0, react_jsx_runtime.jsx)("span", { className: "dsh-wtp-gdot", style: { backgroundColor: __wtpGroupHex(group.color) } })
			});
			if (groupList.length > 0) menuItems.push({ type: "separator", id: "sep" });
			menuItems.push({ id: "__new", label: t("wtp.newGroup") });
			if (currentGroup !== void 0) menuItems.push({ id: "__remove", label: t("wtp.removeFromGroup") });
			const pickGroup = (id) => {
				setMenuOpen(false);
				if (id === "__new") onAssignNew(node.id);
				else if (id === "__remove") onAssign(node.id, null);
				else onAssign(node.id, id);
			};
			// 行内 pin/unpin：复用官方 UiWorkspaceService（apply 时挂到 __wtpWorkspaceService）。
			const pinnedNow = node.pinned === true;
			const togglePin = (event) => {
				event.stopPropagation();
				const service = __wtpWorkspaceService;
				if (service === null) return;
				(pinnedNow ? service.unpinSession(node.id) : service.pinSession(node.id)).catch(() => {});
			};
			return (0, react_jsx_runtime.jsxs)("div", {
				className: "dsh-wtp-recent-row" + (node.id === currentId ? " dsh-wtp-recent-row-current" : "") + (anyMenuOpen ? " dsh-wtp-menu-open" : ""),
				"data-session-id": node.id,
				style: showGroup !== false && currentGroup !== void 0 ? { "--dsh-wtp-group-tint": __wtpGroupHex(currentGroup.color) + "14" } : void 0,
				children: [
					(0, react_jsx_runtime.jsx)("span", {
						className: "dsh-wtp-recent-bar",
						style: { backgroundColor: showGroup !== false && currentGroup !== void 0 ? __wtpGroupHex(currentGroup.color) : "transparent" },
						"aria-hidden": "true"
					}),
					(0, react_jsx_runtime.jsxs)("button", {
						type: "button",
						className: "dsh-wtp-recent-main",
						title,
						onClick: () => onOpen(node.id),
						children: [
							(0, react_jsx_runtime.jsx)("span", {
								className: "dsh-wtp-recent-dot",
								children: statuses[0].state === "idle" ? null : (0, react_jsx_runtime.jsx)(SessionStatusDots, { statuses })
							}),
							(0, react_jsx_runtime.jsxs)("span", {
								className: "dsh-wtp-recent-text",
								children: [
									(0, react_jsx_runtime.jsxs)("span", {
										className: "dsh-wtp-recent-title-row",
										children: [
											node.pinned === true && (0, react_jsx_runtime.jsx)("span", {
												className: "dsh-wtp-recent-pin",
												title: t("wtp.pinned"),
												"aria-label": t("wtp.pinned"),
												role: "img",
												children: (0, react_jsx_runtime.jsx)("svg", {
													viewBox: "0 0 24 24",
													width: "12",
													height: "12",
													"aria-hidden": "true",
													fill: "currentColor",
													children: (0, react_jsx_runtime.jsx)("path", { d: "M16 9V4h1V2H7v2h1v5c0 1.66-1.34 3-3 3v2h5.97v7l1 1 1-1v-7H19v-2c-1.66 0-3-1.34-3-3Z" })
												})
											}),
											(0, react_jsx_runtime.jsx)("span", { className: "dsh-wtp-recent-title", children: label })
										]
									}),
									(0, react_jsx_runtime.jsxs)("span", {
										className: "dsh-wtp-recent-context-row",
										children: [
											(0, react_jsx_runtime.jsxs)("span", {
												className: "dsh-wtp-recent-context",
												children: [
													(0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives_client.IconFolderCloseRegular, { size: 12 }),
													(0, react_jsx_runtime.jsx)("span", { className: "dsh-wtp-recent-context-text", children: project })
												]
											}),
											showGroup !== false && currentGroup !== void 0 && (0, react_jsx_runtime.jsxs)("span", {
												className: "dsh-wtp-recent-group",
												style: { backgroundColor: __wtpGroupHex(currentGroup.color) + "26" },
												title: currentGroup.name,
												children: [
													(0, react_jsx_runtime.jsx)("span", { className: "dsh-wtp-gdot", style: { backgroundColor: __wtpGroupHex(currentGroup.color) } }),
													(0, react_jsx_runtime.jsx)("span", { className: "dsh-wtp-recent-group-name", children: currentGroup.name })
												]
											})
										]
									}),
									worktree != null && (0, react_jsx_runtime.jsxs)("span", {
										className: "dsh-wtp-recent-branch",
										children: [
											(0, react_jsx_runtime.jsx)(__wtpBranchIcon, { expanded: false }),
											(0, react_jsx_runtime.jsx)("span", { className: "dsh-wtp-recent-branch-name", children: worktree })
										]
									})
								]
							}),
							(0, react_jsx_runtime.jsx)("span", { className: "dsh-wtp-recent-time", children: timeLabel(node.updatedAt, now, t) })
						]
					}),
					(0, react_jsx_runtime.jsxs)("span", {
						className: "dsh-wtp-recent-actions",
						children: [
							(0, react_jsx_runtime.jsx)("button", {
								type: "button",
								className: "dsh-wtp-recent-anchor" + (pinnedNow ? " dsh-wtp-pin-on" : ""),
								title: t(pinnedNow ? "menu.unpinSession" : "menu.pinSession"),
								"aria-label": t(pinnedNow ? "menu.unpinSession" : "menu.pinSession"),
								onClick: togglePin,
								children: (0, react_jsx_runtime.jsx)("svg", {
									viewBox: "0 0 24 24",
									width: "16",
									height: "16",
									"aria-hidden": "true",
									fill: "currentColor",
									children: (0, react_jsx_runtime.jsx)("path", { d: "M16 9V4h1V2H7v2h1v5c0 1.66-1.34 3-3 3v2h5.97v7l1 1 1-1v-7H19v-2c-1.66 0-3-1.34-3-3Z" })
								})
							}),
							groupsReady !== false && (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives_client.Menu, {
						open: menuOpen,
						onClose: () => setMenuOpen(false),
						items: menuItems,
						onSelect: pickGroup,
						portal: true,
						closeOnPointerLeave: true,
						side: "bottom",
						align: "end",
						anchor: (0, react_jsx_runtime.jsx)("button", {
							type: "button",
							className: "dsh-wtp-recent-anchor",
							title: t("wtp.assignGroup"),
							"aria-label": t("wtp.assignGroup"),
							onClick: (e) => {
								e.stopPropagation();
								setMenuOpen((open) => !open);
							},
							children: (0, react_jsx_runtime.jsxs)("svg", {
								viewBox: "0 0 16 16",
								width: "16",
								height: "16",
								"aria-hidden": "true",
								fill: "none",
								stroke: "currentColor",
								"stroke-width": "1.3",
								"stroke-linejoin": "round",
								children: [
									(0, react_jsx_runtime.jsx)("path", { d: "M2.8 3.6a.8.8 0 0 1 .8-.8h3.2a.8.8 0 0 1 .6.3l5.1 5.1a.9.9 0 0 1 0 1.2l-2.4 2.4a.9.9 0 0 1-1.2 0L3.1 6.9a.8.8 0 0 1-.3-.6V3.6Z" }),
									(0, react_jsx_runtime.jsx)("circle", { cx: "5.4", cy: "5.4", r: "0.8", fill: "currentColor", stroke: "none" })
								]
							})
						})
					}),
					(0, react_jsx_runtime.jsx)("button", {
						type: "button",
						className: "dsh-wtp-recent-anchor",
						title: t("wtp.reveal"),
						"aria-label": t("wtp.reveal"),
						onClick: (e) => {
							e.stopPropagation();
							onReveal(node.id);
						},
						children: (0, react_jsx_runtime.jsxs)("svg", {
							viewBox: "0 0 16 16",
							width: "16",
							height: "16",
							"aria-hidden": "true",
							fill: "none",
							stroke: "currentColor",
							"stroke-width": "1.3",
							"stroke-linecap": "round",
							children: [
								(0, react_jsx_runtime.jsx)("circle", { cx: "8", cy: "8", r: "3.2" }),
								(0, react_jsx_runtime.jsx)("path", { d: "M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2" })
							]
						})
					}),
					renderFactorySlot("contextMenu.button", {
						target: { kind: "session", value: { sessionId: node.id, displayTitle: label } },
						label: t("actions.session.aria", { name: label }),
						size: "row"
					}),
					(0, react_jsx_runtime.jsx)(__wtpSessionDeleteButton, { node })
					] }),
				]
			});
		}
		/** 会话操作栏最右侧的彻底删除按钮；只在 SessionTree Provider 内显示。 */
		function __wtpSessionDeleteButton({ node }) {
			const ctx = (0, react.useContext)(__wtpGroupCtx);
			const [busy, setBusy] = (0, react.useState)(false);
			if (ctx === null || ctx.wtp === void 0) return null;
			const t = ctx.t;
			const isCurrent = ctx.currentId === node.id;
			const title = isCurrent ? t("wtp.deleteSessionCurrent") : busy ? t("wtp.deletingSession") : t("wtp.deleteSession");
			const onClick = (e) => {
				e.stopPropagation();
				if (busy || isCurrent) return;
				const wtp = ctx.wtp;
				wtp.setActionError(null);
				setBusy(true);
				wtp.api.sessionDeletePreview(node.id).then((preview) => {
					const label = preview != null && preview.title ? preview.title : displayTitle(node, t);
					const active = Array.isArray(preview && preview.activeSessions) ? preview.activeSessions : [];
					let stopActivity = false;
					if (active.length > 0) {
						const details = active.map((session) => label + "：" + (session.activity || []).map((entry) => entry.kind === "turn" ? t("wtp.activityTurn") : entry.kind).join("、")).join("\\n");
						if (!window.confirm(t("wtp.deleteSessionActiveConfirm", { title: label, details }))) return null;
						stopActivity = true;
					} else if (!window.confirm(t("wtp.deleteSessionConfirm", { title: label }))) {
						return null;
					}
					return wtp.api.deleteSession(node.id, stopActivity).then(() => {
						const service = __wtpWorkspaceService;
						const sessions = service != null ? service.sessions : null;
						if (sessions == null || typeof sessions.refresh !== "function") {
							window.location.reload();
							return;
						}
						return sessions.refresh().then(() => {
							wtp.reloadDebounced(true);
						}).catch((err) => {
							wtp.setActionError(String((err && err.message) || err));
							wtp.reloadDebounced(true);
						});
					});
				}).catch((err) => wtp.setActionError(String((err && err.message) || err))).then(() => setBusy(false));
			};
			return (0, react_jsx_runtime.jsx)("button", {
				type: "button",
				className: "dsh-wtp-recent-anchor dsh-wtp-session-delete",
				title,
				"aria-label": t("wtp.deleteSession"),
				disabled: isCurrent || busy,
				onClick,
				children: (0, react_jsx_runtime.jsxs)("svg", {
					viewBox: "0 0 16 16",
					width: "16",
					height: "16",
					"aria-hidden": "true",
					fill: "none",
					stroke: "currentColor",
					"stroke-width": "1.3",
					"stroke-linecap": "round",
					"stroke-linejoin": "round",
					children: [
						(0, react_jsx_runtime.jsx)("path", { d: "M3 4.5h10M6 4.5V3h4v1.5M4.5 4.5l.5 8h6l.5-8M6.5 7v3M9.5 7v3" })
					]
				})
			});
		}
		/** 工作区树里官方会话行的分组按钮：在 SessionTree 的 Provider 外（平铺/搜索）返回 null。 */
		function __wtpSessionGroupButton({ node }) {
			const ctx = (0, react.useContext)(__wtpGroupCtx);
			const [menuOpen, setMenuOpen] = (0, react.useState)(false);
			const btnRef = (0, react.useRef)(null);
			// 菜单开着时给官方行加 menuOpen 类：官方 CSS 会保持 rowActions 可见，
			// 否则指针一移向 popover 行就失焦、按钮被 display:none，菜单随即关闭。
			(0, react.useEffect)(() => {
				const button = btnRef.current;
				const row = button !== null && typeof button.closest === "function" ? button.closest('[data-row-key^="session:"]') : null;
				if (row === null) return;
				const cls = Rows_module_css_default.menuOpen;
				if (menuOpen) row.classList.add(cls);
				else row.classList.remove(cls);
				return () => row.classList.remove(cls);
			}, [menuOpen]);
			if (ctx === null || ctx.ready === false) return null;
			const groups = Array.isArray(ctx.groups) ? ctx.groups : [];
			const currentGroup = groups.find((group) => group.sessionIds.includes(node.id));
			const items = [];
			for (const group of groups) items.push({
				id: group.id,
				label: group.name,
				icon: (0, react_jsx_runtime.jsx)("span", { className: "dsh-wtp-gdot", style: { backgroundColor: __wtpGroupHex(group.color) } })
			});
			if (groups.length > 0) items.push({ type: "separator", id: "sep" });
			items.push({ id: "__new", label: ctx.t("wtp.newGroup") });
			if (currentGroup !== void 0) items.push({ id: "__remove", label: ctx.t("wtp.removeFromGroup") });
			const pick = (id) => {
				setMenuOpen(false);
				if (id === "__new") ctx.onAssignNew(node.id);
				else if (id === "__remove") ctx.onAssign(node.id, null);
				else ctx.onAssign(node.id, id);
			};
			return (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives_client.Menu, {
				open: menuOpen,
				onClose: () => setMenuOpen(false),
				items,
				onSelect: pick,
				portal: true,
				closeOnPointerLeave: true,
				side: "bottom",
				align: "end",
				anchor: (0, react_jsx_runtime.jsx)("button", {
					ref: btnRef,
					type: "button",
					className: "dsh-wtp-recent-anchor",
					title: ctx.t("wtp.assignGroup"),
					"aria-label": ctx.t("wtp.assignGroup"),
					onClick: (event) => {
						event.stopPropagation();
						setMenuOpen((open) => !open);
					},
					children: (0, react_jsx_runtime.jsxs)("svg", {
						viewBox: "0 0 16 16",
						width: "16",
						height: "16",
						"aria-hidden": "true",
						fill: "none",
						stroke: "currentColor",
						"stroke-width": "1.3",
						"stroke-linejoin": "round",
						children: [
							(0, react_jsx_runtime.jsx)("path", { d: "M2.8 3.6a.8.8 0 0 1 .8-.8h3.2a.8.8 0 0 1 .6.3l5.1 5.1a.9.9 0 0 1 0 1.2l-2.4 2.4a.9.9 0 0 1-1.2 0L3.1 6.9a.8.8 0 0 1-.3-.6V3.6Z" }),
							(0, react_jsx_runtime.jsx)("circle", { cx: "5.4", cy: "5.4", r: "0.8", fill: "currentColor", stroke: "none" })
						]
					})
				})
			});
		}
		/** 最近会话列表：可见性由 tab 决定，行内交互与原来一致。 */
		function __wtpRecentList({ nodes, contextOf, currentId, now, onOpen, onReveal, onAssign, onAssignNew, groups, groupsReady, renderSlot, renderFactorySlot, t }) {
			const [limit, setLimit] = (0, react.useState)(WTP_RECENT_PAGE);
			if (nodes.length === 0) return (0, react_jsx_runtime.jsx)("div", { className: "dsh-wtp-recent-empty", children: t("empty.none") });
			const visibleNodes = nodes.slice(0, limit);
			const remaining = Math.max(0, nodes.length - visibleNodes.length);
			const pinnedNodes = visibleNodes.filter((node) => node.pinned === true);
			const restNodes = visibleNodes.filter((node) => node.pinned !== true);
			const renderRow = (node) => (0, react_jsx_runtime.jsx)(__wtpRecentRow, {
				node,
				context: contextOf(node.id),
				currentId,
				now,
				onOpen,
				onReveal,
				onAssign,
				onAssignNew,
				groups,
				groupsReady,
				renderSlot,
				renderFactorySlot,
				t
			}, node.id);
			return (0, react_jsx_runtime.jsxs)("div", {
				className: "dsh-wtp-recent-list",
				children: [
					pinnedNodes.length > 0 && (0, react_jsx_runtime.jsxs)("div", {
						className: "dsh-wtp-recent-section-head",
						children: [
							(0, react_jsx_runtime.jsx)("svg", {
								viewBox: "0 0 24 24",
								width: "11",
								height: "11",
								"aria-hidden": "true",
								fill: "currentColor",
								children: (0, react_jsx_runtime.jsx)("path", { d: "M16 9V4h1V2H7v2h1v5c0 1.66-1.34 3-3 3v2h5.97v7l1 1 1-1v-7H19v-2c-1.66 0-3-1.34-3-3Z" })
							}),
							(0, react_jsx_runtime.jsx)("span", { children: t("wtp.pinned") })
						]
					}),
					pinnedNodes.map(renderRow),
					pinnedNodes.length > 0 && restNodes.length > 0 && (0, react_jsx_runtime.jsx)("div", { className: "dsh-wtp-recent-sep" }),
					restNodes.map(renderRow),
					(remaining > 0 || visibleNodes.length > WTP_RECENT_PAGE) && (0, react_jsx_runtime.jsx)("button", {
						type: "button",
						className: "dsh-wtp-recent-more",
						onClick: () => setLimit(remaining > 0 ? limit + WTP_RECENT_PAGE : WTP_RECENT_PAGE),
						children: remaining > 0 ? t("wtp.showMore", { n: remaining }) : t("wtp.showLess")
					})
				]
			});
		}
		/** 一个会话分组：彩色标题 + 可折叠的会话行（Chrome tab group 的观感）。 */
		function __wtpGroupSection({ group, nodes, collapsed, onToggle, onEdit, contextOf, currentId, now, onOpen, onReveal, onAssign, onAssignNew, groups, renderSlot, renderFactorySlot, t }) {
			const hex = __wtpGroupHex(group.color);
			return (0, react_jsx_runtime.jsxs)("div", {
				className: "dsh-wtp-group-section",
				style: { borderColor: hex + "40", backgroundColor: hex + "14" },
				children: [
					(0, react_jsx_runtime.jsxs)("div", {
						className: "dsh-wtp-group-head",
						children: [
							(0, react_jsx_runtime.jsxs)("button", {
								type: "button",
								className: "dsh-wtp-group-toggle",
								"aria-expanded": !collapsed,
								onClick: onToggle,
								children: [
									(0, react_jsx_runtime.jsx)("span", { className: "dsh-wtp-gdot", style: { backgroundColor: hex } }),
									(0, react_jsx_runtime.jsx)("span", { className: "dsh-wtp-group-name", children: group.name }),
									(0, react_jsx_runtime.jsx)("span", { className: "dsh-wtp-group-count", children: nodes.length })
								]
							}),
							(0, react_jsx_runtime.jsx)("button", {
								type: "button",
								className: "dsh-wtp-recent-anchor dsh-wtp-group-edit",
								title: t("wtp.editGroup"),
								"aria-label": t("wtp.editGroup"),
								onClick: onEdit,
								children: (0, react_jsx_runtime.jsx)("svg", {
									viewBox: "0 0 16 16",
									width: "18",
									height: "18",
									"aria-hidden": "true",
									fill: "currentColor",
									children: (0, react_jsx_runtime.jsx)("path", { d: "M11.3 2.2a1 1 0 0 1 1.4 1.4l-.7.7-1.4-1.4.7-.7ZM10 3.5l1.4 1.4-5.8 5.8-1.7.3.3-1.7L10 3.5Z" })
								})
							})
						]
					}),
					!collapsed && (nodes.length === 0
						? (0, react_jsx_runtime.jsx)("div", { className: "dsh-wtp-group-empty", children: t("wtp.groupEmpty") })
						: (0, react_jsx_runtime.jsx)("div", {
							className: "dsh-wtp-recent-list",
							children: nodes.map((node) => (0, react_jsx_runtime.jsx)(__wtpRecentRow, {
								node,
								context: contextOf(node.id),
								currentId,
								now,
								onOpen,
								onReveal,
								onAssign,
								onAssignNew,
								groups,
								showGroup: false,
								renderSlot,
								renderFactorySlot,
								t
							}, node.id))
						}))
				]
			});
		}
		/** 新建 / 编辑分组对话框：名称 + 8 个 Chrome 风格色块，编辑态可删除。 */
		function __wtpGroupDialog({ mode, group, t, onClose, onSave, onDelete }) {
			const [name, setName] = (0, react.useState)(group === void 0 ? "" : group.name);
			const [color, setColor] = (0, react.useState)(group === void 0 ? "blue" : group.color);
			const inputRef = (0, react.useRef)(null);
			(0, react.useEffect)(() => {
				if (inputRef.current !== null) {
					inputRef.current.focus();
					inputRef.current.select();
				}
			}, []);
			const save = () => {
				const trimmed = name.trim();
				if (trimmed === "") return;
				onSave(trimmed, color);
			};
			return (0, react_jsx_runtime.jsx)(__wtpDialog, {
				title: mode === "edit" ? t("wtp.editGroup") : t("wtp.newGroup"),
				onClose,
				t,
				children: (0, react_jsx_runtime.jsxs)("div", {
					children: [
						(0, react_jsx_runtime.jsx)("input", {
							ref: inputRef,
							className: "dsh-wtp-group-input",
							value: name,
							placeholder: t("wtp.groupName"),
							maxLength: 40,
							onChange: (e) => setName(e.target.value),
							onKeyDown: (e) => {
								if (e.key === "Enter") save();
							}
						}),
						(0, react_jsx_runtime.jsx)("div", {
							className: "dsh-wtp-color-row",
							children: WTP_GROUP_COLORS.map((entry) => (0, react_jsx_runtime.jsx)("button", {
								type: "button",
								className: "dsh-wtp-color-swatch" + (entry === color ? " dsh-wtp-color-swatch-active" : ""),
								style: { backgroundColor: __wtpGroupHex(entry) },
								title: entry,
								"aria-label": entry,
								onClick: () => setColor(entry)
							}, entry))
						}),
						(0, react_jsx_runtime.jsxs)("div", {
							className: "dsh-wtp-dialog-actions",
							children: [
								mode === "edit" && (0, react_jsx_runtime.jsx)("button", { type: "button", className: "dsh-wtp-btn-ghost dsh-wtp-group-delete", onClick: onDelete, children: t("wtp.groupDelete") }),
								(0, react_jsx_runtime.jsx)("button", { type: "button", className: "dsh-wtp-btn-ghost", onClick: onClose, children: t("wtp.cancel") }),
								(0, react_jsx_runtime.jsx)("button", { type: "button", className: "dsh-wtp-btn-primary", disabled: name.trim() === "", onClick: save, children: t("wtp.save") })
							]
						})
					]
				})
			});
		}
		/** 侧栏视图 tab：最近会话 / 置顶 / 分组 / 工作区。 */
		function __wtpSidebarTabs({ tab, onSelect, t }) {
			const entry = (id, label) => (0, react_jsx_runtime.jsx)("button", {
				type: "button",
				role: "tab",
				"aria-selected": tab === id,
				className: "dsh-wtp-tab" + (tab === id ? " dsh-wtp-tab-active" : ""),
				onClick: () => onSelect(id),
				children: label
			}, id);
			return (0, react_jsx_runtime.jsxs)("div", {
				className: "dsh-wtp-tabs",
				role: "tablist",
				children: [entry("recent", t("wtp.recent")), entry("groups", t("wtp.groups")), entry("workspaces", t("section.workspaces"))]
			});
		}
		/** 侧栏头部「收起全部」按钮：广播事件，由 SessionTree 里监听并折叠各层。 */
		function __wtpCollapseAllButton({ t }) {
			return (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives_client.Tooltip, {
				label: t("wtp.collapseAll"),
				side: "bottom",
				delayMs: 500,
				children: (0, react_jsx_runtime.jsx)("button", {
					type: "button",
					className: WorkspaceBrowser_module_css_default.iconButton,
					"aria-label": t("wtp.collapseAll"),
					onClick: () => {
						window.dispatchEvent(new Event("dsh-wtp:collapse-all"));
					},
					children: (0, react_jsx_runtime.jsxs)("svg", {
						viewBox: "0 0 16 16",
						width: "16",
						height: "16",
						"aria-hidden": "true",
						fill: "none",
						stroke: "currentColor",
						"stroke-width": "1.5",
						"stroke-linecap": "round",
						"stroke-linejoin": "round",
						children: [
							(0, react_jsx_runtime.jsx)("path", { d: "M4.5 7.6 8 4.6l3.5 3" }),
							(0, react_jsx_runtime.jsx)("path", { d: "M4.5 11.4 8 8.4l3.5 3" })
						]
					})
				})
			});
		}
		/**
		* 「临时会话」快捷入口的目标工作区。
		*
		* 侧栏里开临时会话的老路径是：先展开 misc 分组，再点分组行上的「+ 新会话」。
		* 这是高频动作，所以给它一个常驻入口。目标解析顺序：
		*   1. 标题就是 misc 的工作区（大小写/首尾空白不敏感）；
		*   2. 目录名（basename）是 misc 的工作区；
		* 都找不到时返回 undefined，调用方据此禁用按钮 —— 绝不在别的工作区里偷偷开会话。
		*/
		function __wtpQuickSessionTarget(workspaces, preferredId) {
			var list = workspaces || [];
			var preferred = String(preferredId || "").trim();
			if (preferred !== "") {
				for (var p = 0; p < list.length; p++) {
					var selected = list[p];
					if (String(selected.workspaceId || selected.id || "") === preferred) return selected;
				}
				return void 0;
			}
			var want = "chat";
			var backslash = String.fromCharCode(92);
			var basename = function (path) {
				var s = String(path || "");
				while (s.length > 1 && (s.charAt(s.length - 1) === "/" || s.charAt(s.length - 1) === backslash)) s = s.slice(0, -1);
				var at = Math.max(s.lastIndexOf("/"), s.lastIndexOf(backslash));
				return at === -1 ? s : s.slice(at + 1);
			};
			var byPath;
			for (var i = 0; i < list.length; i++) {
				var w = list[i];
				if (String(w.title || "").trim().toLowerCase() === want) return w;
				if (byPath === void 0 && basename(w.path).toLowerCase() === want) byPath = w;
			}
			return byPath;
		}
		/**
		* 侧栏「临时会话」快捷入口：一次点击就在 misc 工作区开一个空白会话。
		* 与工作区分组行上的「+ 新会话」走同一条 startSession(workspaceId) 路径。
		* @param props - workspaces（工作区快照）、workspaceReady（快照是否已就绪）、
		*   startSession（uiWorkspace 注入的回调）、t。
		* @returns 常驻在侧栏列表顶部的入口行。
		*/
		function __wtpQuickSessionRow({ workspaces, workspaceReady, startSession, quickSessionWorkspaceId, t }) {
			var target = __wtpQuickSessionTarget(workspaces, quickSessionWorkspaceId);
			// 快照还没就绪时不要报「找不到 misc」：那一瞬间只是列表为空，
			// 按未命中处理会让入口在首屏闪一下灰。
			var missing = target === void 0 && workspaceReady !== false;
			var fallback = quickSessionWorkspaceId ? t("wtp.quickSessionUnset") : "chat";
			var title = target === void 0 ? fallback : String(target.title || target.name || fallback);
			var tip = t(missing ? "wtp.quickSessionMissing" : "wtp.quickSessionTooltip");
			return (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives_client.Tooltip, {
				label: tip,
				side: "bottom",
				delayMs: 500,
				children: (0, react_jsx_runtime.jsxs)("button", {
					type: "button",
					className: "dsh-wtp-quick-session" + (missing ? " dsh-wtp-quick-session-missing" : ""),
					"aria-label": tip,
					"aria-disabled": missing ? "true" : void 0,
					onClick: () => {
						if (target === void 0) return;
						startSession(target.workspaceId);
					},
					children: [
						(0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives_client.IconNewChatOutlineRegular, { size: 14 }),
						(0, react_jsx_runtime.jsx)("span", { className: "dsh-wtp-quick-session-label", children: t("wtp.quickSession") }),
						(0, react_jsx_runtime.jsx)("span", { className: "dsh-wtp-quick-session-hint", children: missing ? fallback : title })
					]
				})
			});
		}
		/** 项目级「＋」弹出的对话框壳：遮罩 + 面板 + Esc/× 关闭 + 就地错误显示。 */
		function __wtpDialog({ title, onClose, error, t, children }) {
			(0, react.useEffect)(() => {
				var onKey = (e) => { if (e.key === "Escape") onClose(); };
				document.addEventListener("keydown", onKey);
				return () => document.removeEventListener("keydown", onKey);
			}, [onClose]);
			return (0, react_jsx_runtime.jsxs)("div", {
				className: "dsh-wtp-dialog-overlay",
				onMouseDown: (e) => { if (e.target === e.currentTarget) onClose(); },
				children: [
					(0, react_jsx_runtime.jsx)("div", {
						className: "dsh-wtp-dialog",
						role: "dialog",
						"aria-modal": "true",
						children: (0, react_jsx_runtime.jsxs)("div", { children: [
							(0, react_jsx_runtime.jsxs)("div", { className: "dsh-wtp-dialog-title", children: [
								(0, react_jsx_runtime.jsx)("span", { className: "dsh-wtp-dialog-title-text", children: title }),
								(0, react_jsx_runtime.jsx)("button", {
									type: "button",
									className: "dsh-wtp-icon-btn",
									"aria-label": t("wtp.close"),
									onClick: onClose,
									children: "✕"
								})
							] }),
							error != null && (0, react_jsx_runtime.jsx)("div", { className: "dsh-wtp-error", children: error }),
							children
						] })
					})
				]
			});
		}
		/** 创建分支/工作树弹窗：下拉选择框选已有分支 + 输入框建新分支。 */
		function __wtpBranchDialog({ repo, onClose, wtp, t }) {
			var worktrees = new Set((repo.worktrees || []).map((w) => w.name));
			var pending = (repo.branches || []).filter((b) => !worktrees.has(b));
			var current = repo.branch != null && !worktrees.has(repo.branch) ? repo.branch : null;
			if (current !== null) pending = [current, ...pending.filter((b) => b !== current)];
			var [busy, setBusy] = (0, react.useState)(null);
			var [error, setError] = (0, react.useState)(null);
			var [name, setName] = (0, react.useState)("");
			var [selected, setSelected] = (0, react.useState)(current ?? pending[0] ?? "");
			var nameValid = /^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(name) && !name.includes("..");
			var creating = name.trim() !== "";
			var create = (branch) => {
				var n = String(branch || "").trim();
				if (!n || busy !== null) return;
				if (!/^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(n) || n.includes("..")) {
					setError(t("wtp.branchNameInvalid"));
					return;
				}
				setBusy(n);
				setError(null);
				wtp.api.createWorktree(repo.name, n).then(() => {
					wtp.reloadDebounced(true);
					onClose();
				}).catch((err) => {
					setError(String((err && err.message) || err));
					setBusy(null);
				});
			};
			var createBranchSwitch = () => {
				var n = name.trim();
				if (!n || busy !== null) return;
				if (!/^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(n) || n.includes("..")) {
					setError(t("wtp.branchNameInvalid"));
					return;
				}
				setBusy(n);
				setError(null);
				wtp.api.switchMain(repo.name, n, true).then(() => {
					wtp.reloadDebounced(true);
					onClose();
				}).catch((err) => {
					setError(String((err && err.message) || err));
					setBusy(null);
				});
			};
			// 输入框有值 → 用它建新分支；否则用选择框里的已有分支。
			var submit = () => {
				var n = name.trim();
				create(n !== "" ? n : selected);
			};
			return (0, react_jsx_runtime.jsx)(__wtpDialog, {
				title: t("wtp.dialogBranchTitle", { name: repo.name }),
				onClose,
				error,
				t,
				children: (0, react_jsx_runtime.jsxs)("div", { children: [
					pending.length > 0 && (0, react_jsx_runtime.jsx)("div", { className: "dsh-wtp-dialog-section", children: t("wtp.dialogPickBranch") }),
					pending.length > 0 && (0, react_jsx_runtime.jsx)("select", {
						className: "dsh-wtp-input dsh-wtp-select-box",
						value: selected,
						onChange: (e) => setSelected(e.target.value),
						children: pending.map((b) => (0, react_jsx_runtime.jsx)("option", {
							value: b,
							children: b === current ? b + "（" + t("wtp.currentBranch") + "）" : b
						}, b))
					}),
					pending.length === 0 && (0, react_jsx_runtime.jsx)("div", { className: "dsh-wtp-empty", children: t("wtp.noPendingBranches") }),
					(0, react_jsx_runtime.jsx)("div", { className: "dsh-wtp-dialog-divider" }),
					(0, react_jsx_runtime.jsx)("div", { className: "dsh-wtp-dialog-section", children: t("wtp.newBranchHint") }),
					(0, react_jsx_runtime.jsx)("input", {
						className: "dsh-wtp-input",
						placeholder: t("wtp.newBranchPlaceholder"),
						value: name,
						onChange: (e) => setName(e.target.value),
						onKeyDown: (e) => { if (e.key === "Enter") submit(); }
					}),
					(0, react_jsx_runtime.jsxs)("div", { className: "dsh-wtp-dialog-actions", children: [
						(0, react_jsx_runtime.jsx)("button", { type: "button", className: "dsh-wtp-btn-ghost", onClick: onClose, children: t("wtp.cancel") }),
						creating
							? (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [
								(0, react_jsx_runtime.jsx)("button", {
									type: "button",
									className: "dsh-wtp-btn-ghost",
									disabled: busy !== null || !nameValid,
									onClick: createBranchSwitch,
									children: busy !== null ? t("wtp.busyCreating") : t("wtp.createBranchSwitch")
								}),
								(0, react_jsx_runtime.jsx)("button", {
									type: "button",
									className: "dsh-wtp-btn-primary",
									disabled: busy !== null || !nameValid,
									onClick: submit,
									children: busy !== null ? t("wtp.busyCreating") : t("wtp.createWorktree")
								})
							] })
							: (0, react_jsx_runtime.jsx)("button", {
								type: "button",
								className: "dsh-wtp-btn-primary",
								disabled: busy !== null || !selected,
								onClick: submit,
								children: busy !== null ? t("wtp.busyCreating") : t("wtp.createWorktree")
							})
					] }),
					(0, react_jsx_runtime.jsxs)("div", { className: "dsh-wtp-config-row", children: [
						(0, react_jsx_runtime.jsx)("span", { className: "dsh-wtp-config-loc", children: (wtp.config.worktreeRoot && wtp.config.worktreeRoot.trim().toLowerCase() === __wtpSiblingSentinel) ? t("wtp.configLocSibling") : (wtp.config.worktreeRoot && wtp.config.worktreeRoot.trim() !== "") ? t("wtp.configLocGlobal", { path: wtp.config.worktreeRoot }) : t("wtp.configLocProject") }),
						(0, react_jsx_runtime.jsx)("button", {
							type: "button",
							className: "dsh-wtp-config-gear",
							title: t("wtp.configOpen"),
							onClick: () => wtp.setDialog({ type: "config" }),
							children: "⚙"
						})
					] })
				] })
			});
		}
		/** 非 git 工作区的「新建」弹窗：初始化 git 并开 worktree / 直接创建会话。 */
		function __wtpNewDialog({ workspace, onClose, wtp, startSession, t }) {
			var [busy, setBusy] = (0, react.useState)(false);
			var [error, setError] = (0, react.useState)(null);
			var initGit = () => {
				if (busy) return;
				setBusy(true);
				setError(null);
				wtp.api.initRepo(workspace.path).then(() => {
					wtp.reloadDebounced(true);
					onClose();
				}).catch((err) => {
					setError(String((err && err.message) || err));
					setBusy(false);
				});
			};
			var newSession = () => {
				onClose();
				startSession(workspace.workspaceId);
			};
			return (0, react_jsx_runtime.jsx)(__wtpDialog, {
				title: t("wtp.dialogNewTitle", { name: workspace.label }),
				onClose,
				error,
				t,
				children: (0, react_jsx_runtime.jsxs)("div", { className: "dsh-wtp-dialog-actions-col", children: [
					(0, react_jsx_runtime.jsx)("div", { className: "dsh-wtp-dialog-section", children: t("wtp.newDialogHint") }),
					(0, react_jsx_runtime.jsxs)("button", {
						type: "button",
						className: "dsh-wtp-dialog-action-primary",
						disabled: busy,
						onClick: initGit,
						children: [
							(0, react_jsx_runtime.jsx)("span", { className: "dsh-wtp-dialog-action-title", children: busy ? t("wtp.busyInit") : t("wtp.initGit") }),
							(0, react_jsx_runtime.jsx)("span", { className: "dsh-wtp-dialog-action-desc", children: t("wtp.initGitDesc") })
						]
					}),
					(0, react_jsx_runtime.jsxs)("button", {
						type: "button",
						className: "dsh-wtp-dialog-action",
						onClick: newSession,
						children: [
							(0, react_jsx_runtime.jsx)("span", { className: "dsh-wtp-dialog-action-title", children: t("wtp.createSessionHere") }),
							(0, react_jsx_runtime.jsx)("span", { className: "dsh-wtp-dialog-action-desc", children: t("wtp.createSessionDesc") })
						]
					})
				] })
			});
		}
		/** 切换主工作树分支弹窗：下拉选择框 + 确认/取消 + dirty 预警 + 空态。 */
		function __wtpSwitchDialog({ repo, onClose, wtp, t }) {
			var worktrees = new Set((repo.worktrees || []).map((w) => w.name));
			// 可切换的已有分支：排除当前分支和已在 worktree 检出的分支。
			var candidates = (repo.branches || []).filter((b) => !worktrees.has(b) && b !== repo.branch);
			var current = repo.branch;
			var [selected, setSelected] = (0, react.useState)(candidates[0] ?? "");
			var [newBranch, setNewBranch] = (0, react.useState)("");
			var [busy, setBusy] = (0, react.useState)(false);
			var [error, setError] = (0, react.useState)(null);
			var hasTarget = candidates.length > 0;
			var name = newBranch.trim();
			var creating = name !== "";
			var nameValid = /^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(name) && !name.includes("..");
			var switchTo = () => {
				if (busy || selected === "" || selected === current) return;
				setBusy(true);
				setError(null);
				wtp.api.switchMain(repo.name, selected).then(() => {
					wtp.reloadDebounced(true);
					onClose();
				}).catch((err) => {
					setError(String((err && err.message) || err));
					setBusy(false);
				});
			};
			var createSwitch = () => {
				if (busy || !nameValid) return;
				setBusy(true);
				setError(null);
				wtp.api.switchMain(repo.name, name, true).then(() => {
					wtp.reloadDebounced(true);
					onClose();
				}).catch((err) => {
					setError(String((err && err.message) || err));
					setBusy(false);
				});
			};
			var onEnter = () => { if (creating) createSwitch(); else switchTo(); };
			return (0, react_jsx_runtime.jsx)(__wtpDialog, {
				title: t("wtp.switchTitle", { name: repo.name }),
				onClose,
				error,
				t,
				children: (0, react_jsx_runtime.jsxs)("div", { children: [
					hasTarget
						? (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [
							(0, react_jsx_runtime.jsx)("div", { className: "dsh-wtp-dialog-section", children: t("wtp.switchHint") }),
							(repo.dirty != null && repo.dirty > 0) && (0, react_jsx_runtime.jsx)("div", { className: "dsh-wtp-dirty-warn", children: t("wtp.dirtyWarn") }),
							(0, react_jsx_runtime.jsx)("select", {
								className: "dsh-wtp-input dsh-wtp-select-box",
								value: selected,
								autoFocus: true,
								onChange: (e) => setSelected(e.target.value),
								onKeyDown: (e) => { if (e.key === "Enter") switchTo(); },
								children: candidates.map((b) => (0, react_jsx_runtime.jsx)("option", { value: b, children: b }, b))
							})
						] })
						: (0, react_jsx_runtime.jsx)("div", { className: "dsh-wtp-status", children: t("wtp.noSwitchTarget") }),
					(0, react_jsx_runtime.jsx)("div", { className: "dsh-wtp-dialog-section", children: t("wtp.switchNewBranchHint") }),
					(0, react_jsx_runtime.jsx)("input", {
						className: "dsh-wtp-input",
						placeholder: t("wtp.newBranchPlaceholder"),
						value: newBranch,
						disabled: busy,
						autoFocus: !hasTarget,
						onChange: (e) => setNewBranch(e.target.value),
						onKeyDown: (e) => { if (e.key === "Enter") onEnter(); }
					}),
					(0, react_jsx_runtime.jsxs)("div", { className: "dsh-wtp-dialog-actions", children: [
						(0, react_jsx_runtime.jsx)("button", { type: "button", className: "dsh-wtp-btn-ghost", onClick: onClose, children: t("wtp.cancel") }),
						creating
							? (0, react_jsx_runtime.jsx)("button", {
								type: "button",
								className: "dsh-wtp-btn-primary",
								disabled: busy || !nameValid,
								onClick: createSwitch,
								children: busy ? t("wtp.busyCreating") : t("wtp.createBranchSwitch")
							})
							: (0, react_jsx_runtime.jsx)("button", {
								type: "button",
								className: "dsh-wtp-btn-primary",
								disabled: busy || selected === "" || selected === current,
								onClick: switchTo,
								children: busy ? t("wtp.busySwitching") : t("wtp.switchTo")
							})
					] })
				] })
			});
		}
		/** 配置 worktree 落盘位置：项目内（默认）/ 主工作树同级 / 全局目录。 */
		function __wtpConfigDialog({ config, workspaces, onClose, wtp, t }) {
			var [mode, setMode] = (0, react.useState)(__wtpModeOfRoot(config.worktreeRoot));
			var [path, setPath] = (0, react.useState)(config.worktreeRoot || "");
			var [quickSessionWorkspaceId, setQuickSessionWorkspaceId] = (0, react.useState)(config.quickSessionWorkspaceId || "");
			var [busy, setBusy] = (0, react.useState)(false);
			var [error, setError] = (0, react.useState)(null);
			var quickWorkspaces = Array.isArray(workspaces) ? workspaces : [];
			var quickMissing = quickSessionWorkspaceId !== "" && !quickWorkspaces.some((w) => String(w.workspaceId || w.id || "") === quickSessionWorkspaceId);
			var save = () => {
				var root = mode === "global" ? path.trim() : mode === "sibling" ? __wtpSiblingSentinel : "";
				if (busy) return;
				if (mode === "global" && root === "") {
					setError(t("wtp.configPathRequired"));
					return;
				}
				setBusy(true);
				setError(null);
				wtp.api.setConfig({ worktreeRoot: root, quickSessionWorkspaceId }).then(() => {
					wtp.reloadDebounced(true);
					onClose();
				}).catch((err) => {
					setError(String((err && err.message) || err));
					setBusy(false);
				});
			};
			return (0, react_jsx_runtime.jsx)(__wtpDialog, {
				title: t("wtp.configTitle"),
				onClose,
				error,
				t,
				children: (0, react_jsx_runtime.jsxs)("div", { children: [
					(0, react_jsx_runtime.jsx)("div", { className: "dsh-wtp-dialog-section", children: t("wtp.configPickMode") }),
					(0, react_jsx_runtime.jsx)("select", {
						className: "dsh-wtp-input dsh-wtp-select-box",
						value: mode,
						onChange: (e) => setMode(e.target.value),
						children: [
							(0, react_jsx_runtime.jsx)("option", { value: "project", children: t("wtp.configModeProject") }),
							(0, react_jsx_runtime.jsx)("option", { value: "sibling", children: t("wtp.configModeSibling") }),
							(0, react_jsx_runtime.jsx)("option", { value: "global", children: t("wtp.configModeGlobal") })
						]
					}),
					mode === "project"
						? (0, react_jsx_runtime.jsx)("div", { className: "dsh-wtp-config-desc", children: t("wtp.configModeProjectDesc") })
						: mode === "sibling"
							? (0, react_jsx_runtime.jsx)("div", { className: "dsh-wtp-config-desc", children: t("wtp.configModeSiblingDesc") })
							: (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [
								(0, react_jsx_runtime.jsx)("input", {
									className: "dsh-wtp-input",
									style: { marginTop: 10 },
									placeholder: t("wtp.configPathPlaceholder"),
									value: path,
									onChange: (e) => setPath(e.target.value)
								}),
								(0, react_jsx_runtime.jsx)("div", { className: "dsh-wtp-config-desc", children: t("wtp.configModeGlobalDesc") })
							] }),
					(0, react_jsx_runtime.jsx)("div", { className: "dsh-wtp-dialog-section", children: t("wtp.quickSessionWorkspace") }),
					(0, react_jsx_runtime.jsx)("select", {
						className: "dsh-wtp-input dsh-wtp-select-box",
						value: quickSessionWorkspaceId,
						onChange: (e) => setQuickSessionWorkspaceId(e.target.value),
						children: [
							(0, react_jsx_runtime.jsx)("option", { value: "", children: t("wtp.quickSessionWorkspaceDefault") }),
							...(quickMissing ? [(0, react_jsx_runtime.jsx)("option", { value: quickSessionWorkspaceId, children: t("wtp.quickSessionUnset") })] : []),
							...quickWorkspaces.map((w) => (0, react_jsx_runtime.jsx)("option", {
								value: String(w.workspaceId || w.id || ""),
								children: String(w.title || w.name || w.path || w.workspaceId || w.id)
							}, String(w.workspaceId || w.id || "")))
						]
					}),
					(0, react_jsx_runtime.jsxs)("div", { className: "dsh-wtp-dialog-actions", children: [
						(0, react_jsx_runtime.jsx)("button", { type: "button", className: "dsh-wtp-btn-ghost", onClick: onClose, children: t("wtp.cancel") }),
						(0, react_jsx_runtime.jsx)("button", {
							type: "button",
							className: "dsh-wtp-btn-primary",
							disabled: busy || (mode === "global" && path.trim() === ""),
							onClick: save,
							children: busy ? t("wtp.busySaving") : t("wtp.configSave")
						})
					] })
				] })
			});
		}
		/** git-branch 图标：展开时旋转 90°。 */
		function __wtpBranchIcon({ expanded }) {
			return (0, react_jsx_runtime.jsx)("svg", {
				className: "dsh-wtp-branch-icon" + (expanded ? " dsh-wtp-branch-icon-open" : ""),
				viewBox: "0 0 16 16",
				width: "12",
				height: "12",
				fill: "currentColor",
				"aria-hidden": "true",
				children: (0, react_jsx_runtime.jsx)("path", {
					d: "M11.75 2.5a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5zm-2.25.75a2.25 2.25 0 1 1 3 2.122V6A2.5 2.5 0 0 1 10 8.5H6a1 1 0 0 0-1 1v1.128a2.251 2.251 0 1 1-1.5 0V5.372a2.25 2.25 0 1 1 1.5 0v1.836A2.493 2.493 0 0 1 6 7h4a1 1 0 0 0 1-1v-.628A2.25 2.25 0 0 1 9.5 3.25zM4.25 12a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5zM3.5 3.25a.75.75 0 1 0 1.5 0 .75.75 0 0 0-1.5 0z"
				})
			});
		}
		/** Worktree hover card: 名称 / 路径 / 创建时间，和工作区行同一套排版。
		 *  创建时间未知（未注册工作区）时省略最后一行，不渲染 Invalid Date。 */
		function __wtpHoverContent({ label, cwd, createdAt, t }) {
			return (0, react_jsx_runtime.jsxs)("div", {
				className: Rows_module_css_default.hoverContent,
				children: [
					(0, react_jsx_runtime.jsx)("div", { className: Rows_module_css_default.hoverTitle, children: label }),
					(0, react_jsx_runtime.jsx)("div", { className: Rows_module_css_default.hoverPath, children: cwd }),
					createdAt != null && (0, react_jsx_runtime.jsx)("div", { className: Rows_module_css_default.hoverTime, children: createdLabel(createdAt, t) })
				]
			});
		}
		/** One worktree line: 默认只显示分支图标 + 名称（+ 分支 pill）；
		 *  悬停时浮现状态点 / 「＋」新会话 / 「✕」删除。固定行高，悬停不撑高。
		 *  点击行 = 展开/收起；按钮点击均 stopPropagation。
		 *  悬停整行还出 hover 卡片（名称 / 路径 / 创建时间），点卡片复制路径 —— 与工作区行同款。 */
		function __wtpWorktreeRow({ name, pill, dirty, expanded, onToggle, sessions, overflow, currentId, now, onOpen, onRenameRequest, renderSlot, renderFactorySlot, useContextMenu, useContextMenuOpener, useSessionAccess, dragFactory, accountKey, onNewSession, onDelete, onArchive, main, onPillClick, path, createdAt, home, rowKey, t }) {
			const ownRow = (0, react_jsx_runtime.jsxs)("div", { className: "dsh-wtp-worktree-row" + (main ? " dsh-wtp-worktree-row-main" : ""), "data-wtp-key": rowKey, onClick: onToggle, children: [
					(0, react_jsx_runtime.jsx)(__wtpBranchIcon, { expanded }),
					(0, react_jsx_runtime.jsx)("span", { className: "dsh-wtp-worktree-name" + (main ? " dsh-wtp-worktree-name-main" : ""), children: name }),
					pill != null && (onPillClick != null
						? (0, react_jsx_runtime.jsx)("button", {
							type: "button",
							className: "dsh-wtp-pill dsh-wtp-pill-btn",
							title: t("wtp.switchMain"),
							onClick: (e) => {
								e.stopPropagation();
								onPillClick();
							},
							children: pill
						})
						: (0, react_jsx_runtime.jsx)("span", { className: "dsh-wtp-pill", children: pill })),
					(0, react_jsx_runtime.jsxs)("span", { className: "dsh-wtp-row-actions", children: [
						(0, react_jsx_runtime.jsx)(__wtpStatus, { dirty, t }),
						onNewSession != null && (0, react_jsx_runtime.jsx)("button", {
							type: "button",
							className: "dsh-wtp-icon-btn",
							title: t("wtp.newSession"),
							onClick: (e) => {
								e.stopPropagation();
								onNewSession();
							},
							children: "+"
						}),
						onArchive != null && (0, react_jsx_runtime.jsx)("button", {
							type: "button",
							className: "dsh-wtp-icon-btn dsh-wtp-icon-btn-archive",
							title: t("wtp.archiveWorktree"),
							onClick: (e) => {
								e.stopPropagation();
								onArchive();
							},
							children: "⇩"
						}),
						onDelete != null && (0, react_jsx_runtime.jsx)("button", {
							type: "button",
							className: "dsh-wtp-icon-btn dsh-wtp-icon-btn-danger",
							title: t("wtp.removeWorktree"),
							onClick: (e) => {
								e.stopPropagation();
								onDelete();
							},
							children: "✕"
						})
					] })
				] });
			// 只有拿到 worktree 真实目录才挂卡片；未注册工作区没有 createdAt 也能出卡片，只是少一行时间。
			const anchoredRow = path == null ? ownRow : (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives_client.HoverCard, {
				anchor: ownRow,
				content: (0, react_jsx_runtime.jsx)(__wtpHoverContent, {
					label: name,
					cwd: abbreviateHomePath(path, home),
					createdAt,
					t
				}),
				openDelayMs: 800,
				copyText: path,
				copyLabel: t("copy"),
				copiedLabel: t("hover.copied")
			});
			return (0, react_jsx_runtime.jsxs)("div", { children: [
				anchoredRow,
				expanded && (0, react_jsx_runtime.jsxs)("div", { className: "dsh-wtp-nested", children: [
					(sessions || []).map((node) => (0, react_jsx_runtime.jsx)(SessionNodeItem, {
						node,
						currentId,
						now,
						onOpen,
						onRenameRequest,
						renderSlot,
						renderFactorySlot,
						useContextMenu,
						useContextMenuOpener,
						useSessionAccess,
						home,
						drag: accountKey != null ? dragFactory(accountKey, node) : void 0,
						t
					}, node.id)),
					overflow != null && (0, react_jsx_runtime.jsx)("button", {
						type: "button",
						className: WorkspaceBrowser_module_css_default.sessionOverflowButton,
						"aria-expanded": overflow.expanded,
						onClick: overflow.onToggle,
						children: overflow.expanded ? t("sessions.collapse") : t("sessions.expand", { n: overflow.n })
					})
				] })
			] });
		}
		/** 迁移确认/结果块：从 LocationRow 抽出，减少嵌套层级。 */
		function __wtpArchivedWorktrees({ repo, expanded, onToggle, wtp, t }) {
			var [busy, setBusy] = (0, react.useState)(null);
			var records = Array.isArray(repo.archivedWorktrees) ? repo.archivedWorktrees : [];
			if (records.length === 0) return null;
			var restore = (record) => {
				if (busy !== null) return;
				if (!window.confirm(t("wtp.archiveRestoreConfirm", { name: record.branch, n: record.sessions.length }))) return;
				wtp.setActionError(null);
				setBusy(record.id);
				wtp.api.restoreArchivedWorktree(record.id).then((r) => {
					if (r != null && r.warning) wtp.setActionError(r.warning);
					wtp.reloadDebounced(true);
				}).catch((err) => wtp.setActionError(String((err && err.message) || err))).then(() => setBusy(null));
			};
			var remove = (record) => {
				if (busy !== null) return;
				wtp.setActionError(null);
				setBusy(record.id);
				wtp.api.archivedWorktreeDeletePreview(record.id).then((preview) => {
					const active = Array.isArray(preview && preview.activeSessions) ? preview.activeSessions : [];
					let stopActivity = false;
					if (active.length > 0) {
						const details = active.map((session) => session.title).join("、");
						if (!window.confirm(t("wtp.archiveDeleteActiveConfirm", { name: record.branch, n: active.length, details }))) return null;
						stopActivity = true;
					} else if (!window.confirm(t("wtp.archiveDeleteConfirm", { name: record.branch, n: record.sessions.length }))) {
						return null;
					}
					return wtp.api.deleteArchivedWorktree(record.id, stopActivity).then(() => {
						const service = __wtpWorkspaceService;
						const sessions = service != null ? service.sessions : null;
						const refresh = sessions != null && typeof sessions.refresh === "function" ? sessions.refresh() : Promise.resolve();
						return refresh.catch(() => {}).then(() => wtp.reloadDebounced(true));
					});
				}).catch((err) => wtp.setActionError(String((err && err.message) || err))).then(() => setBusy(null));
			};
			return (0, react_jsx_runtime.jsxs)("div", { className: "dsh-wtp-archived-section", children: [
				(0, react_jsx_runtime.jsx)("button", {
					type: "button",
					className: "dsh-wtp-archived-toggle",
					"aria-expanded": expanded,
					onClick: (e) => { e.stopPropagation(); onToggle(); },
					children: (expanded ? "▾ " : "▸ ") + t("wtp.archivedWorktrees", { n: records.length })
				}),
				expanded && (0, react_jsx_runtime.jsx)("div", { className: "dsh-wtp-archived-entries", children: records.map((record) => (0, react_jsx_runtime.jsxs)("div", { className: "dsh-wtp-archived-item", children: [
					(0, react_jsx_runtime.jsxs)("div", { className: "dsh-wtp-archived-head", children: [
						(0, react_jsx_runtime.jsx)("span", { className: "dsh-wtp-worktree-name", children: record.branch }),
						(0, react_jsx_runtime.jsx)("span", { className: "dsh-wtp-archived-meta", children: String(record.archivedAt || "").slice(0, 10) }),
						(0, react_jsx_runtime.jsx)("span", { className: "dsh-wtp-archived-meta", children: t("wtp.archiveSessions", { n: record.sessions.length }) }),
						(0, react_jsx_runtime.jsx)("button", {
							type: "button",
							className: "dsh-wtp-archived-restore",
							disabled: busy !== null,
							onClick: (e) => { e.stopPropagation(); restore(record); },
							children: t("wtp.archiveRestore")
						}),
						(0, react_jsx_runtime.jsx)("button", {
							type: "button",
							className: "dsh-wtp-archived-restore dsh-wtp-archived-delete",
							disabled: busy !== null,
							onClick: (e) => { e.stopPropagation(); remove(record); },
							children: t("wtp.archiveDelete")
						})
					] }),
					record.sessions.length > 0 && (0, react_jsx_runtime.jsx)("div", { className: "dsh-wtp-archived-sessions", children: record.sessions.map((session) => (0, react_jsx_runtime.jsx)("span", { className: "dsh-wtp-archived-session", title: session.title, children: session.title }, session.id)) })
				] }, record.id)) })
			] });
		}

		function __wtpMigrationBox({ migrate, t, onConfirm, onCancel, onClose }) {
			if (migrate === null) return null;
			return (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [
				!migrate.executed && (0, react_jsx_runtime.jsxs)("div", { className: "dsh-wtp-migrate-box", children: [
					(0, react_jsx_runtime.jsx)("div", { className: "dsh-wtp-migrate-title", children: t("wtp.migrateTitle", { n: migrate.items.length }) }),
					(0, react_jsx_runtime.jsx)("ul", { className: "dsh-wtp-migrate-list", children: migrate.items.map((item) => (0, react_jsx_runtime.jsxs)("li", {
						className: "dsh-wtp-migrate-item" + (item.skipped ? " dsh-wtp-migrate-item-skip" : ""),
						children: [
							(0, react_jsx_runtime.jsx)("span", { className: "dsh-wtp-migrate-item-name", children: item.repo + "/" + item.branch }),
							(0, react_jsx_runtime.jsx)("span", { className: "dsh-wtp-migrate-item-path", children: item.skipped ? t("wtp.migrateSkip", { reason: item.skipReason === "dirty" ? t("wtp.dirty") : t("wtp.migrateActive") }) : "→ " + item.newPath })
						]
					}, item.repo + "/" + item.branch)) })
				] }),
				!migrate.executed && !migrate.busy && (0, react_jsx_runtime.jsxs)("div", { className: "dsh-wtp-settings-actions", children: [
					(0, react_jsx_runtime.jsx)("button", { type: "button", className: "dsh-wtp-btn-ghost", onClick: onCancel, children: t("wtp.cancel") }),
					(0, react_jsx_runtime.jsx)("button", { type: "button", className: "dsh-wtp-btn-primary", onClick: onConfirm, children: t("wtp.migrateConfirm") })
				] }),
				migrate.busy && (0, react_jsx_runtime.jsx)("span", { className: "dsh-wtp-settings-saving", children: t("wtp.migrateRunning") }),
				migrate.executed && (0, react_jsx_runtime.jsxs)("div", { className: "dsh-wtp-migrate-done", children: [
					(0, react_jsx_runtime.jsx)("span", { children: t("wtp.migrateDone", { ok: migrate.items.filter((i) => i.migrated).length, n: migrate.items.length }) }),
					(0, react_jsx_runtime.jsx)("button", { type: "button", className: "dsh-wtp-btn-ghost", onClick: onClose, children: t("wtp.close") })
				] }),
				migrate.error && (0, react_jsx_runtime.jsx)("div", { className: "dsh-wtp-error", children: migrate.error })
			] });
		}
		/** 通用设置里的「工作树位置」：radio 三模式（项目内 / 同级 / 全局）+ 自动保存 + 迁移确认。 */
		function __wtpLocationRow({ t }) {
			var api = (0, react.useMemo)(() => __wtpApi(), []);
			var [state, setState] = (0, react.useState)({ loaded: false, mode: "project", path: "", initialRoot: "", saving: false, error: null });
			var [migrate, setMigrate] = (0, react.useState)(null); // null | { dryRun: true, items } | { executed: true, items }
			var timerRef = (0, react.useRef)(null);
			// modeOfRoot / 哨兵常量已上提到共享 HELPERS 块（__wtpModeOfRoot / __wtpSiblingSentinel），
			// 与配置对话框共用，避免两处重复定义、哨兵字面量漂移。
			(0, react.useEffect)(() => {
				api.getConfig().then((c) => {
					var root = c && typeof c.worktreeRoot === "string" ? c.worktreeRoot : "";
					setState({ loaded: true, mode: __wtpModeOfRoot(root), path: root, initialRoot: root, saving: false, error: null });
				}).catch((e) => setState({ loaded: true, mode: "project", path: "", initialRoot: "", saving: false, error: String((e && e.message) || e) }));
				return () => { if (timerRef.current !== null) window.clearTimeout(timerRef.current); };
			}, [api]);
			var doSave = (root) => {
				setState((s) => ({ ...s, saving: true, error: null }));
				api.setConfig(root).then((c) => {
					var next = c && typeof c.worktreeRoot === "string" ? c.worktreeRoot : "";
					var oldRoot = state.initialRoot;
					reloadRef.current.settings.root = next;
					setState((s) => ({ ...s, saving: false, mode: __wtpModeOfRoot(next), path: next, initialRoot: next }));
					// 路径变更 → 拉取迁移计划
					if (oldRoot !== next) {
						api.migrate({ worktreeRoot: next, oldWorktreeRoot: oldRoot }).then((plan) => {
							if (plan && !plan.same && plan.items.length > 0) setMigrate(plan);
							// 项目内 → sibling 不改变 worktreeRoot 时也可能改变现有 worktree 路径；
							// 在设置完成并确认已切换根目录时以最新拓扑覆盖前一次查询。
							else if (reloadRef.current.settings.root === next) reloadRef.current.trigger?.(true);
						}).catch(() => {});
					}
				}).catch((e) => {
					var msg = String((e && e.message) || e);
					setState((s) => ({ ...s, saving: false, error: msg }));
					if (timerRef.current !== null) window.clearTimeout(timerRef.current);
					timerRef.current = window.setTimeout(() => setState((s) => s.error === msg ? ({ ...s, error: null }) : s), 4000);
				});
			};
			var onModeChange = (mode) => {
				if (mode === "project") {
					setState((s) => ({ ...s, mode: "project", error: null }));
					doSave("");
				} else if (mode === "sibling") {
					setState((s) => ({ ...s, mode: "sibling", error: null }));
					doSave(__wtpSiblingSentinel);
				} else {
					setState((s) => ({ ...s, mode: "global", error: null }));
				}
			};
			var onPathBlur = () => {
				var root = state.path.trim();
				if (root === "") {
					setState((s) => ({ ...s, error: t("wtp.configPathRequired") }));
					return;
				}
				doSave(root);
			};
			var execMigrate = () => {
				var plan = migrate;
				if (!plan || plan.executed) return;
				setMigrate((m) => m ? ({ ...m, busy: true }) : null);
				api.migrate({ worktreeRoot: plan.newRoot, oldWorktreeRoot: plan.oldRoot, execute: true }).then((r) => {
					if (r && r.executed && reloadRef.current.settings.root === r.newRoot) reloadRef.current.trigger?.(true);
					setMigrate(r && r.executed ? r : ({ ...plan, executed: true, items: (r && r.items) || plan.items, error: "迁移返回异常" }));
				}).catch((e) => {
					setMigrate((m) => m ? ({ ...m, error: String((e && e.message) || e), busy: false }) : null);
				});
			};
			if (!state.loaded) return null;
			return (0, react_jsx_runtime.jsxs)("div", { className: "dsh-wtp-settings-row", children: [
				(0, react_jsx_runtime.jsx)("div", { className: "dsh-wtp-settings-title", children: t("wtp.configTitle") }),
				(0, react_jsx_runtime.jsxs)("label", { className: "dsh-wtp-settings-radio", children: [
					(0, react_jsx_runtime.jsx)("input", { type: "radio", name: "wtp-location-mode", checked: state.mode === "project", onChange: () => onModeChange("project"), disabled: state.saving }),
					(0, react_jsx_runtime.jsx)("span", { className: "dsh-wtp-settings-radio-label", children: t("wtp.configModeProject") }),
					(0, react_jsx_runtime.jsx)("span", { className: "dsh-wtp-settings-radio-hint", children: t("wtp.configModeProjectHint") })
				] }),
				(0, react_jsx_runtime.jsxs)("label", { className: "dsh-wtp-settings-radio", children: [
					(0, react_jsx_runtime.jsx)("input", { type: "radio", name: "wtp-location-mode", checked: state.mode === "sibling", onChange: () => onModeChange("sibling"), disabled: state.saving }),
					(0, react_jsx_runtime.jsx)("span", { className: "dsh-wtp-settings-radio-label", children: t("wtp.configModeSibling") }),
					(0, react_jsx_runtime.jsx)("span", { className: "dsh-wtp-settings-radio-hint", children: t("wtp.configModeSiblingHint") })
				] }),
				(0, react_jsx_runtime.jsxs)("label", { className: "dsh-wtp-settings-radio", children: [
					(0, react_jsx_runtime.jsx)("input", { type: "radio", name: "wtp-location-mode", checked: state.mode === "global", onChange: () => onModeChange("global"), disabled: state.saving }),
					(0, react_jsx_runtime.jsx)("span", { className: "dsh-wtp-settings-radio-label", children: t("wtp.configModeGlobal") }),
					(0, react_jsx_runtime.jsx)("span", { className: "dsh-wtp-settings-radio-hint", children: t("wtp.configModeGlobalHint") })
				] }),
				state.mode === "global" && (0, react_jsx_runtime.jsx)("input", {
					className: "dsh-wtp-input dsh-wtp-settings-path",
					placeholder: t("wtp.configPathPlaceholder"),
					value: state.path,
					disabled: state.saving,
					onChange: (e) => setState((s) => ({ ...s, path: e.target.value, error: null })),
					onBlur: onPathBlur,
					onKeyDown: (e) => { if (e.key === "Enter") onPathBlur(); }
				}),
				state.error != null && (0, react_jsx_runtime.jsx)("div", { className: "dsh-wtp-error", children: state.error }),
				state.saving && (0, react_jsx_runtime.jsx)("span", { className: "dsh-wtp-settings-saving", children: t("wtp.busySaving") }),
				(0, react_jsx_runtime.jsx)(__wtpMigrationBox, {
					migrate,
					t,
					onConfirm: execMigrate,
					onCancel: () => setMigrate(null),
					onClose: () => setMigrate(null)
				})
			] });
		}
		/** 通用设置里的工作树创建方式：默认 fork 当前讨论到新 worktree，兼容旧的同会话/空白会话模式。 */
		function __wtpWorktreeTaskModeRow({ t }) {
			var api = (0, react.useMemo)(() => __wtpApi(), []);
			var [state, setState] = (0, react.useState)({ loaded: false, mode: "fork", saving: false, error: null });
			var readMode = (c) => {
				var mode = c && c.worktreeTaskMode;
				return mode === "enter-current" || mode === "new-session" ? mode : "fork";
			};
			(0, react.useEffect)(() => {
				api.getConfig().then((c) => {
					var mode = readMode(c);
					setState({ loaded: true, mode, saving: false, error: null });
				}).catch((e) => setState({ loaded: true, mode: "fork", saving: false, error: String((e && e.message) || e) }));
			}, [api]);
			var save = (mode) => {
				if (state.saving || mode === state.mode) return;
				var previous = state.mode;
				setState((s) => ({ ...s, mode, saving: true, error: null }));
				api.setWorktreeTaskMode(mode).then((c) => {
					var next = readMode(c);
					setState({ loaded: true, mode: next, saving: false, error: null });
				}).catch((e) => {
					setState({ loaded: true, mode: previous, saving: false, error: String((e && e.message) || e) });
				});
			};
			if (!state.loaded) return null;
			return (0, react_jsx_runtime.jsxs)("div", { className: "dsh-wtp-settings-row", children: [
				(0, react_jsx_runtime.jsx)("div", { className: "dsh-wtp-settings-title", children: t("wtp.taskModeTitle") }),
				(0, react_jsx_runtime.jsxs)("label", { className: "dsh-wtp-settings-radio", children: [
					(0, react_jsx_runtime.jsx)("input", { type: "radio", name: "wtp-worktree-task-mode", checked: state.mode === "fork", onChange: () => save("fork"), disabled: state.saving }),
					(0, react_jsx_runtime.jsx)("span", { className: "dsh-wtp-settings-radio-label", children: t("wtp.taskModeFork") }),
					(0, react_jsx_runtime.jsx)("span", { className: "dsh-wtp-settings-radio-hint", children: t("wtp.taskModeForkHint") })
				] }),
				(0, react_jsx_runtime.jsxs)("label", { className: "dsh-wtp-settings-radio", children: [
					(0, react_jsx_runtime.jsx)("input", { type: "radio", name: "wtp-worktree-task-mode", checked: state.mode === "enter-current", onChange: () => save("enter-current"), disabled: state.saving }),
					(0, react_jsx_runtime.jsx)("span", { className: "dsh-wtp-settings-radio-label", children: t("wtp.taskModeEnter") }),
					(0, react_jsx_runtime.jsx)("span", { className: "dsh-wtp-settings-radio-hint", children: t("wtp.taskModeEnterHint") })
				] }),
				(0, react_jsx_runtime.jsxs)("label", { className: "dsh-wtp-settings-radio", children: [
					(0, react_jsx_runtime.jsx)("input", { type: "radio", name: "wtp-worktree-task-mode", checked: state.mode === "new-session", onChange: () => save("new-session"), disabled: state.saving }),
					(0, react_jsx_runtime.jsx)("span", { className: "dsh-wtp-settings-radio-label", children: t("wtp.taskModeNewSession") }),
					(0, react_jsx_runtime.jsx)("span", { className: "dsh-wtp-settings-radio-hint", children: t("wtp.taskModeNewSessionHint") })
				] }),
				state.error != null && (0, react_jsx_runtime.jsx)("div", { className: "dsh-wtp-error", children: state.error }),
				state.saving && (0, react_jsx_runtime.jsx)("span", { className: "dsh-wtp-settings-saving", children: t("wtp.busySaving") })
			] });
		}
		/** 插件页的配置入口：复用同一 /config API 与现有表单组件。 */
		function __wtpPluginConfig({ t, view }) {
			if (view === "summary") return null;
			return (0, react_jsx_runtime.jsxs)("div", { className: "dsh-wtp-plugin-config", children: [
				(0, react_jsx_runtime.jsx)(__wtpLocationRow, { t }),
				(0, react_jsx_runtime.jsx)(__wtpWorktreeTaskModeRow, { t })
			] });
		}
		/**
		 * 当前会话的交接状态卡：等待中、失败可重试/移除 worktree、已交接可互相跳转。
		 * 状态来自 Host 持久化的 handoff 记录；重试会复用已有 worktree 与 child id。
		 */
		function __wtpHandoffCard({ handoff, current, wtp, t, onOpen }) {
			const [busy, setBusy] = (0, react.useState)(false);
			const [error, setError] = (0, react.useState)(null);
			if (!handoff) return null;
			const isParent = handoff.parentSessionId === current;
			const pending = handoff.status === "scheduled" || handoff.status === "forking" || handoff.status === "ready";
			const failed = handoff.status === "failed" || handoff.error != null;
			const status = failed ? t("wtp.handoffFailed", { msg: handoff.error || "" })
				: handoff.status === "started" ? t("wtp.handoffDone")
					: handoff.status === "ready" ? t("wtp.handoffReady")
						: handoff.status === "forking" ? t("wtp.handoffForking")
							: t("wtp.handoffScheduled");
			const run = (operation) => {
				if (busy) return;
				setBusy(true);
				setError(null);
				Promise.resolve(operation()).then(() => wtp.reloadDebounced(true)).catch((e) => {
					setError(String((e && e.message) || e));
				}).finally(() => setBusy(false));
			};
			const retry = () => run(() => wtp.api.retryHandoff(handoff.sessionId));
			const dismiss = () => run(() => wtp.api.dismissHandoff(handoff.sessionId));
			const remove = () => {
				if (!window.confirm(t("wtp.handoffRemoveConfirm", { name: handoff.branch }))) return;
				run(() => wtp.api.removeWorktree(handoff.repo, handoff.branch).then(() => wtp.api.dismissHandoff(handoff.sessionId)));
			};
			return (0, react_jsx_runtime.jsxs)("div", {
				className: "dsh-wtp-handoff-card" + (failed ? " is-failed" : ""),
				children: [
					(0, react_jsx_runtime.jsx)("div", { className: "dsh-wtp-handoff-status", children: status }),
					(0, react_jsx_runtime.jsxs)("div", { className: "dsh-wtp-handoff-meta", children: [
						isParent ? t("wtp.handoffFromParent") : t("wtp.handoffFromChild"),
						" · ",
						handoff.branch
					] }),
					(0, react_jsx_runtime.jsx)("div", { className: "dsh-wtp-handoff-task", children: handoff.task }),
					(0, react_jsx_runtime.jsxs)("div", { className: "dsh-wtp-handoff-actions", children: [
						handoff.status === "started" && (0, react_jsx_runtime.jsx)("button", {
							type: "button", className: "dsh-wtp-handoff-btn", disabled: busy,
							onClick: () => onOpen(isParent ? handoff.sessionId : handoff.parentSessionId),
							children: isParent ? t("wtp.handoffOpenChild") : t("wtp.handoffOpenParent")
						}),
						failed && (0, react_jsx_runtime.jsx)("button", {
							type: "button", className: "dsh-wtp-handoff-btn", disabled: busy, onClick: retry,
							children: t("wtp.handoffRetry")
						}),
						failed && (0, react_jsx_runtime.jsx)("button", {
							type: "button", className: "dsh-wtp-handoff-btn", disabled: busy, onClick: remove,
							children: t("wtp.handoffRemoveWorktree")
						}),
						!pending && !failed && (0, react_jsx_runtime.jsx)("button", {
							type: "button", className: "dsh-wtp-handoff-btn", disabled: busy, onClick: dismiss,
							children: t("wtp.handoffDismiss")
						}),
						failed && (0, react_jsx_runtime.jsx)("button", {
							type: "button", className: "dsh-wtp-handoff-btn", disabled: busy, onClick: dismiss,
							children: t("wtp.handoffDismiss")
						})
					] }),
					error != null && (0, react_jsx_runtime.jsx)("div", { className: "dsh-wtp-error", children: error })
				]
			});
		}
		/** 非分组视图也复用同一套交接轮询、自动打开、失败提示与状态卡。 */
		function __wtpHandoffRuntime({ wtp, list, current, workspaceReady, open, t }) {
			const openedRef = (0, react.useRef)({});
			const errorShownRef = (0, react.useRef)(null);
			const scheduledId = __wtpScheduledHandoffId(wtp.tree, current);
			const pendingId = __wtpPendingHandoffId(wtp.tree, list, current, () => false);
			(0, react.useEffect)(() => {
				if (!workspaceReady || pendingId === null) return;
				const key = "dsh-wtp.handoff.opened." + pendingId;
				try {
					if (window.sessionStorage.getItem(key) === "1" || openedRef.current[pendingId]) return;
					window.sessionStorage.setItem(key, "1");
				} catch (e) {}
				openedRef.current[pendingId] = true;
				open(pendingId);
			}, [workspaceReady, pendingId, open]);
			const failure = __wtpHandoffFailure(wtp.tree, current);
			const failureId = failure === null ? null : failure.sessionId;
			(0, react.useEffect)(() => {
				if (failure !== null) {
					const message = t("wtp.handoffFailed", { msg: failure.error });
					if (errorShownRef.current !== message) {
						errorShownRef.current = message;
						wtp.setActionError(message);
					}
					return;
				}
				const previous = errorShownRef.current;
				if (previous !== null) {
					errorShownRef.current = null;
					if (wtp.actionError === previous) wtp.setActionError(null);
				}
			}, [failureId, wtp.actionError, current, t]);
			(0, react.useEffect)(() => {
				if (!workspaceReady || scheduledId === null) return;
				let alive = true;
				let timer = null;
				const poll = () => {
					if (!alive) return;
					wtp.api.handoffs().then((result) => {
						if (!alive || !result || !Array.isArray(result.handoffs)) return;
						wtp.setTree((previous) => ({ ...previous, handoffs: result.handoffs }));
					}).catch(() => {}).then(() => {
						if (alive) timer = window.setTimeout(poll, 1000);
					});
				};
				timer = window.setTimeout(poll, 1000);
				return () => {
					alive = false;
					if (timer !== null) window.clearTimeout(timer);
				};
			}, [scheduledId, workspaceReady, wtp.api]);
			return (0, react_jsx_runtime.jsx)(__wtpHandoffCard, {
				handoff: __wtpHandoffForSession(wtp.tree, current),
				current, wtp, t, onOpen: open
			});
		}
		/** Host 已创建且已被官方会话列表收到的 fork 子会话；每个父会话只交接一次。 */
		function __wtpPendingHandoffId(tree, list, current, isOpened) {
			if (typeof current !== "string" || current === "") return null;
			var handoffs = tree && Array.isArray(tree.handoffs) ? tree.handoffs : [];
			for (var i = handoffs.length - 1; i >= 0; i--) {
				var handoff = handoffs[i];
				if (!handoff || handoff.parentSessionId !== current || handoff.error || typeof handoff.sessionId !== "string") continue;
				if (!list || !list.byId || !list.byId[handoff.sessionId]) continue;
				if (typeof isOpened === "function" && isOpened(handoff.sessionId)) continue;
				return handoff.sessionId;
			}
			return null;
		}
		/** 当前父会话最新的交接结果：失败需要展示；之后真正成功则返回 null。 */
		function __wtpHandoffFailure(tree, current) {
			if (typeof current !== "string" || current === "") return null;
			var handoffs = tree && Array.isArray(tree.handoffs) ? tree.handoffs : [];
			for (var i = handoffs.length - 1; i >= 0; i--) {
				var handoff = handoffs[i];
				if (!handoff || handoff.parentSessionId !== current) continue;
				if (handoff.status === "ready" || handoff.status === "started") return null;
				if (handoff.error) return handoff;
			}
			return null;
		}
		/** 交接还在等待本轮结束：客户端轮询 /tree，避免后台失败后没有任何反馈。 */
		function __wtpScheduledHandoffId(tree, current) {
			if (typeof current !== "string" || current === "") return null;
			var handoffs = tree && Array.isArray(tree.handoffs) ? tree.handoffs : [];
			for (var i = handoffs.length - 1; i >= 0; i--) {
				var handoff = handoffs[i];
				if (handoff && handoff.parentSessionId === current && (handoff.status === "scheduled" || handoff.status === "forking" || handoff.status === "ready")) return handoff.sessionId;
			}
			return null;
		}
		/** 当前会话最近的一条交接记录（无论它是原会话还是实施子会话）。 */
		function __wtpHandoffForSession(tree, current) {
			if (typeof current !== "string" || current === "") return null;
			var handoffs = tree && Array.isArray(tree.handoffs) ? tree.handoffs : [];
			for (var i = handoffs.length - 1; i >= 0; i--) {
				var handoff = handoffs[i];
				if (handoff && (handoff.parentSessionId === current || handoff.sessionId === current)) return handoff;
			}
			return null;
		}
`
const SESSION_TREE_SIG = `function SessionTree({list,useSessionStatus,`
expect(src, SESSION_TREE_SIG, "SessionTree signature")
src = src.replace(SESSION_TREE_SIG, HELPERS + SESSION_TREE_SIG)

// ---------------------------------------------------------------------------
// 3. topology hook + expansion state inside SessionTree
// ---------------------------------------------------------------------------
const HOOK_ANCHOR = `useNativeDragAcceptance(nativeDragActive);`
expect(src, HOOK_ANCHOR, "SessionTree hooks anchor")
src = src.replace(HOOK_ANCHOR, HOOK_ANCHOR + `
			const wtp = __wtpUseTopology();
			const wtpOpenedHandoffsRef = (0, react.useRef)(null);
			if (wtpOpenedHandoffsRef.current === null) wtpOpenedHandoffsRef.current = {};
			const wtpHandoffId = __wtpPendingHandoffId(wtp.tree, list, current, (id) => {
				if (wtpOpenedHandoffsRef.current[id]) return true;
				try {
					return window.sessionStorage.getItem("dsh-wtp.handoff.opened." + id) === "1";
				} catch (e) {
					return false;
				}
			});
			(0, react.useEffect)(() => {
				if (!workspaceReady || wtpHandoffId === null) return;
				if (wtpOpenedHandoffsRef.current[wtpHandoffId]) return;
				var storageKey = "dsh-wtp.handoff.opened." + wtpHandoffId;
				try {
					if (window.sessionStorage.getItem(storageKey) === "1") return;
					window.sessionStorage.setItem(storageKey, "1");
				} catch (e) {
					/* storage unavailable：仍允许本次渲染交接一次 */
				}
				wtpOpenedHandoffsRef.current[wtpHandoffId] = true;
				open(wtpHandoffId);
			}, [workspaceReady, current, wtpHandoffId, open]);
			const wtpHandoffFailure = __wtpHandoffFailure(wtp.tree, current);
			const wtpHandoffFailureId = wtpHandoffFailure === null ? null : wtpHandoffFailure.sessionId;
			const wtpHandoffErrorShownRef = (0, react.useRef)(null);
			(0, react.useEffect)(() => {
				if (wtpHandoffFailure !== null) {
					var message = t("wtp.handoffFailed", { msg: wtpHandoffFailure.error });
					if (wtpHandoffErrorShownRef.current !== message) {
						wtpHandoffErrorShownRef.current = message;
						wtp.setActionError(message);
					}
					return;
				}
				var previous = wtpHandoffErrorShownRef.current;
				if (previous !== null) {
					wtpHandoffErrorShownRef.current = null;
					if (wtp.actionError === previous) wtp.setActionError(null);
				}
			}, [wtpHandoffFailureId, wtp.actionError, current, t]);
			const wtpScheduledHandoffId = __wtpScheduledHandoffId(wtp.tree, current);
			(0, react.useEffect)(() => {
				if (!workspaceReady || wtpScheduledHandoffId === null) return;
				let alive = true;
				let timer = null;
				const poll = () => {
					if (!alive) return;
					wtp.api.handoffs().then((result) => {
						if (!alive || !result || !Array.isArray(result.handoffs)) return;
						wtp.setTree((previous) => ({ ...previous, handoffs: result.handoffs }));
					}).catch(() => {}).then(() => {
						if (alive) timer = window.setTimeout(poll, 1000);
					});
				};
				timer = window.setTimeout(poll, 1000);
				return () => {
					alive = false;
					if (timer !== null) window.clearTimeout(timer);
				};
			}, [wtpScheduledHandoffId, workspaceReady, wtp.api]);
			const [wtpExpanded, setWtpExpanded] = (0, react.useState)({});
			// 会话行「展开其余 N 个 / 收起」的两态：0.2.1 的官方 SessionTree 换成了 watermark
			// 状态（而且只升不降），0.2.0 的 sessionLimits / setSessionLimits 已经不在了。
			// 插件自带一份，别依赖官方的私有状态名。
			const [wtpSessionLimits, setWtpSessionLimits] = (0, react.useState)({});
			// 侧栏视图 tab：最近会话 / 工作区；默认工作区，选择跨刷新保留。
			const [wtpTab, setWtpTab] = (0, react.useState)(() => {
				try {
					const saved = window.localStorage.getItem("dsh-wtp.sidebar.tab");
					if (saved === "recent" || saved === "groups" || saved === "workspaces") return saved;
					// 旧的 pinned tab 已并入最近会话：已记住 pinned 的浏览器落到 recent。
					return saved === "pinned" ? "recent" : "workspaces";
				} catch {
					return "workspaces";
				}
			});
			const wtpListRef = (0, react.useRef)(null);
			// 会话分组：对话框（新建/编辑）与每个分组的折叠状态。
			const [wtpGroupDialog, setWtpGroupDialog] = (0, react.useState)(null);
			const [wtpGroupCollapsed, setWtpGroupCollapsed] = (0, react.useState)({});
			// 头部「收起全部」按钮（__wtpCollapseAllButton 广播事件）：折叠所有 workspace 分组、
			// 所有 worktree 行，以及各段「展开其余 N 个会话」。显式写 false，官方/插件的
			// 「自动展开当前分组」就不会再把它打开。
			(0, react.useEffect)(() => {
				const collapseAll = () => {
					for (const w of workspaces) setGroupExpanded(w.workspaceId, false);
					// worktree 行默认是展开的（state 里没有键），所以不能只遍历已有键；
					// 按当前拓扑把所有 main / linked worktree 都显式写成 false。
					setWtpExpanded(() => {
						const next = {};
						for (const repo of wtp.tree.repos) {
							if (repo.workspaceId != null) next["main-" + repo.workspaceId] = false;
							for (const wt of (repo.worktrees || [])) next[repo.name + "/" + wt.name] = false;
						}
						return next;
					});
					setWtpSessionLimits({});
				};
				window.addEventListener("dsh-wtp:collapse-all", collapseAll);
				return () => window.removeEventListener("dsh-wtp:collapse-all", collapseAll);
			}, [
				workspaces,
				setGroupExpanded,
				wtp.tree
			]);
			// 官方添加/删除工作区后刷新 worktree 拓扑（新注册的 git 仓库自动出现）。
			// 删除未注册的 worktree 时官方 workspace 数组可能完全不变；不能只看长度。
			// 官方 workspace 的 path 没变，sessionIds 变化也可能来自目录重新挂靠，取最新拓扑。
			const wtpWorkspaceSignature = JSON.stringify(workspaces.map((w) => [w.workspaceId, w.path]));
			const wtpSessionSignature = JSON.stringify(workspaces.map((w) => [w.workspaceId, w.sessionIds]));
			const wtpSessionCwds = JSON.stringify(list.ids.map((id) => [id, list.byId[id] && list.byId[id].cwd]));
			const wtpSignaturesRef = (0, react.useRef)(null);
			if (wtpSignaturesRef.current === null) wtpSignaturesRef.current = { workspace: null, sessions: null };
			(0, react.useEffect)(() => {
				const next = { workspace: wtpWorkspaceSignature, sessions: wtpSessionSignature + wtpSessionCwds };
				if (!workspaceReady) {
					// 仅暂存新状态，等 readiness 到位后统一提交，不能在未就绪时取空 cwd。
					wtpSignaturesRef.current = { workspace: null, sessions: null };
					return;
				}
				// 等官方工作区/会话的 hydration 完成后再拉拓扑。不要在首屏时取空 cwd。
				const previous = wtpSignaturesRef.current;
				const groupChanged = previous.workspace !== null && (previous.workspace !== next.workspace || previous.sessions !== next.sessions);
				wtpSignaturesRef.current = next;
				if (previous.workspace === null) {
					wtp.reloadDebounced();
				} else if (groupChanged) wtp.reloadDebounced();
			}, [workspaceReady, wtpWorkspaceSignature, wtpSessionSignature, wtpSessionCwds]);
			// 官方只自动展开「当前会话所属分组」，其余一律折叠；而 worktree 只在父分组展开时
			// 才被收进层级、否则以「仓库/分支」平铺在最外层。于是在新 origin（新端口 / 新浏览器
			// profile）上侧栏看起来"没有按 worktree 归类"。这里补一条：含 linked worktree 的
			// 仓库分组默认展开；用户手动折叠过的（groupExpansion 里已有该键）尊重其选择。
			(0, react.useEffect)(() => {
				if (!workspaceReady) return;
				const known = new Set(workspaces.map((w) => w.workspaceId));
				for (const repo of wtp.tree.repos) {
					if (repo.workspaceId == null || !known.has(repo.workspaceId)) continue;
					if ((repo.worktrees || []).length === 0) continue;
					if (Object.hasOwn(groupExpansion, repo.workspaceId)) continue;
					setGroupExpanded(repo.workspaceId, true);
				}
			}, [
				wtp.tree,
				workspaces,
				workspaceReady,
				groupExpansion,
				setGroupExpanded
			]);`)

// ---------------------------------------------------------------------------
// 4. SessionTree return block replacement
// ---------------------------------------------------------------------------
const RETURN_START = `const workspaceDropAtListStart=rootGroups[0]?.workspaceId!==void 0&&workspaceDrag?.over?.id===rootGroups[0].workspaceId&&workspaceDrag.over.half===\`before\`;`
const RETURN_END = `function FlatList(`
expect(src, RETURN_START, "SessionTree return start")
expect(src, RETURN_END, "SessionTree return end")
const startIdx = src.indexOf(RETURN_START)
const endIdx = src.indexOf(RETURN_END, startIdx)
if (endIdx === -1) throw new Error("patch anchor not found: SessionTree return end (after start)")

const NEW_RETURN = `			const wtpRepoByWorkspace = new Map();
			for (const repo of wtp.tree.repos) if (repo.workspaceId != null) wtpRepoByWorkspace.set(repo.workspaceId, repo);
			const wtpGroupByWorkspace = new Map(groups.filter((g) => g.workspaceId !== void 0).map((g) => [g.workspaceId, g]));
			// A linked worktree's own workspace row is removed from the top level and
			// re-rendered as a nested sub-row under its project group — but that nested
			// render is gated on the parent group being present AND EXPANDED:
			//
			//     repo !== void 0 && group.expanded && (repo.worktrees || []).map(...)
			//
			// The one case that really strands a session is a project that has NO group
			// at all (its main tree was never registered as a workspace): then the nested
			// render can never happen, so the worktree's own row must stay. A merely
			// COLLAPSED parent is not that case — a collapsed group hides its children by
			// definition, and expanding it brings the worktree rows back — so hiding the
			// top-level row there is correct and is what keeps the tree stable while
			// collapsing/expanding instead of spilling worktrees out as top-level rows.
			const wtpHidden = new Set();
			// 兜底映射：worktree 目录 → 工作区 id。
			// 嵌套渲染只依赖 /tree 的目录会话映射（注释见上：「无需注册为工作区」），
			// 因此当 /tree 的 wt.workspaceId 为 null —— host 半边路径匹配失败、或该 worktree
			// 的工作区刚被注册而拓扑还没刷新 —— 只按 workspaceId 隐藏就会把顶层副本留下，
			// 于是同一目录同时出现在「嵌套」和「顶层」两处（重复）。用路径再兜一层。
			const wtpWorkspaceByPath = new Map();
			for (const w of workspaces) if (w !== void 0 && w.path) wtpWorkspaceByPath.set(w.path, w.workspaceId);
			for (const repo of wtp.tree.repos) {
				if (repo.workspaceId == null) continue;
				const wtpHome = wtpGroupByWorkspace.get(repo.workspaceId);
				if (wtpHome === void 0) continue;
				// 「折叠」不等于「没有分组」：折叠时嵌套行由 group.expanded 自行隐藏，
				// 展开即可看到；只有分组根本不存在时才必须保留顶层行。
				for (const wt of (repo.worktrees || [])) {
					if (wt.workspaceId != null) wtpHidden.add(wt.workspaceId);
					else if (wt.path) {
						const wid = wtpWorkspaceByPath.get(wt.path);
						if (wid != null) wtpHidden.add(wid);
					}
				}
			}
			const visibleGroups = groups.filter((g) => g.workspaceId === void 0 || !wtpHidden.has(g.workspaceId));
			// 官方状态名在 0.2.0（sessionLimits）和 0.2.1（watermark 只升不降）之间换过，
			// 插件用的是自己的 wtpSessionLimits：「已展开」= hiddenCount === 0。
			// 保持两态切换（收起→COLLAPSED_SESSION_LIMIT，展开→Infinity）。
			const wtpSessionsExpanded = (key, sessions) => collapsedSessionRows(sessions, wtpSessionLimits[key]).hiddenCount === 0;
			const wtpToggleSessions = (key, sessions) => setWtpSessionLimits((limits) => ({
				...limits,
				[key]: collapsedSessionRows(sessions, limits[key]).hiddenCount === 0 ? COLLAPSED_SESSION_LIMIT : Infinity
			}));
			const wtpResetSessionsLimit = (key) => setWtpSessionLimits((limits) => {
				const next = { ...limits };
				delete next[key];
				return next;
			});
			// ---- 最近会话：跨所有工作区 / worktree 的快捷入口 ----
			// 归属标签优先取 /tree（项目名、项目名 · worktree 分支），非 git 工作区退回工作区标题。
			const wtpRecentContext = new Map();
			for (const repo of wtp.tree.repos) {
				for (const s of (repo.sessions || [])) if (!wtpRecentContext.has(s.id)) wtpRecentContext.set(s.id, { project: repo.name });
				for (const w of (repo.worktrees || [])) for (const s of (w.sessions || [])) if (!wtpRecentContext.has(s.id)) wtpRecentContext.set(s.id, { project: repo.name, worktree: w.name });
			}
			// 用 workspaces（始终带 sessionIds）而不是 groups（折叠时 sessions 为空）。
			for (const w of workspaces) {
				for (const id of (w.sessionIds || [])) if (!wtpRecentContext.has(id)) wtpRecentContext.set(id, { project: w.title });
			}
			// 目标定位：最近会话 → 需要展开的 workspace 分组 / worktree 行 / 会话折叠段。
			const wtpRecentTarget = new Map();
			for (const repo of wtp.tree.repos) {
				const mainWs = repo.workspaceId;
				if (mainWs != null) {
					const mainTarget = { groupKey: mainWs, rowKey: "main-" + mainWs, ownerKey: mainWs };
					for (const s of (repo.sessions || [])) if (!wtpRecentTarget.has(s.id)) wtpRecentTarget.set(s.id, mainTarget);
				}
				for (const w of (repo.worktrees || [])) {
					// 有项目分组时嵌套在项目下（展开 worktree 行）；项目主树未注册时
					// 该 worktree 自己的工作区行仍在顶层（展开整个分组即可）。
					const target = mainWs != null
						? { groupKey: mainWs, rowKey: repo.name + "/" + w.name, ownerKey: void 0 }
						: w.workspaceId != null
							? { groupKey: w.workspaceId, rowKey: void 0, ownerKey: w.workspaceId }
							: void 0;
					if (target === void 0) continue;
					for (const s of (w.sessions || [])) if (!wtpRecentTarget.has(s.id)) wtpRecentTarget.set(s.id, target);
				}
			}
			for (const w of workspaces) {
				const target = { groupKey: w.workspaceId, rowKey: void 0, ownerKey: w.workspaceId };
				for (const id of (w.sessionIds || [])) if (!wtpRecentTarget.has(id)) wtpRecentTarget.set(id, target);
			}
			const wtpArchivedIds = new Set(rowState.archivedSessionIds);
			const wtpPinnedIds = new Set(rowState.pinnedSessionIds);
			const wtpArchivedFilter = rowState.archivedFilter ?? "default";
			const wtpArchiveAllowed = (id) => wtpArchivedFilter === "show" ? true : wtpArchivedFilter === "only" ? wtpArchivedIds.has(id) : !wtpArchivedIds.has(id);
			// 官方 pin 集合是「新 pin 的插到最前」，所以 index 越大 = 越早 pin。
			// 最近会话：pin 过的按 pin 时间正序排最前（越早 pin 越前），其余按更新时间倒序；
			// 这里保留全量，渲染时由 __wtpRecentList 分页（默认 30 条 + 显示更多）。
			const wtpPinOrder = new Map((rowState.pinnedSessionIds ?? []).map((id, index) => [id, index]));
			// 子 agent 会话（origin === "subagent"）不进侧栏：官方 sessionVisible 也是这么过滤的。
			const wtpRecentNodes = list.ids
				.map((id) => list.byId[id])
				.filter((s) => s !== void 0 && s.blank !== true && s.origin !== "subagent" && wtpArchiveAllowed(s.id))
				.sort((a, b) => {
					const pinA = wtpPinOrder.has(a.id);
					const pinB = wtpPinOrder.has(b.id);
					if (pinA !== pinB) return pinA ? -1 : 1;
					if (pinA) return wtpPinOrder.get(b.id) - wtpPinOrder.get(a.id);
					return (b.updatedAt ?? 0) - (a.updatedAt ?? 0);
				})
				.map((s) => sessionNode(s, list, statuses, wtpPinnedIds, wtpArchivedIds));
			// 自定义分组：组内会话按更新时间倒序；归档 / 空白不显示。
			const wtpGroupSections = (wtp.groups || []).map((group) => ({
				group,
				nodes: group.sessionIds
					.map((id) => list.byId[id])
					.filter((s) => s !== void 0 && s.blank !== true && s.origin !== "subagent" && wtpArchiveAllowed(s.id))
					.sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0))
					.map((s) => sessionNode(s, list, statuses, wtpPinnedIds, wtpArchivedIds))
			}));
			const wtpCurrentHandoff = __wtpHandoffForSession(wtp.tree, current);
			/** 切换侧栏 tab：写 localStorage，并把列表滚回顶部。 */
			const wtpSelectTab = (tab) => {
				setWtpTab(tab);
				try {
					window.localStorage.setItem("dsh-wtp.sidebar.tab", tab);
				} catch {}
				if (wtpListRef.current !== null) wtpListRef.current.scrollTop = 0;
			};
			/** 保存分组：新建（可带一个初始会话）或改名/换色。 */
			const wtpSaveGroup = (name, color) => {
				const dialog = wtpGroupDialog;
				if (dialog === null) return;
				const body = dialog.mode === "edit"
					? { action: "update", id: dialog.group.id, name, color }
					: { action: "create", name, color, sessionIds: dialog.sessionId == null ? [] : [dialog.sessionId] };
				wtp.mutateGroups(body).then(() => setWtpGroupDialog(null)).catch(() => {});
			};
			/** 删除分组（只删分组，不动会话）。 */
			const wtpDeleteGroup = () => {
				const dialog = wtpGroupDialog;
				if (dialog === null || dialog.mode !== "edit") return;
				if (!window.confirm(t("wtp.groupDeleteConfirm", { name: dialog.group.name }))) return;
				wtp.mutateGroups({ action: "delete", id: dialog.group.id }).then(() => setWtpGroupDialog(null)).catch(() => {});
			};
			/** 会话入组 / 移出分组（一个会话同一时间只属于一个组）。 */
			const wtpAssignSession = (sessionId, groupId) => {
				wtp.mutateGroups(groupId == null ? { action: "unassign", sessionId } : { action: "assign", sessionId, groupId }).catch(() => {});
			};
			const wtpOpenNewGroup = (sessionId) => setWtpGroupDialog({ mode: "create", sessionId });
			/** 短暂高亮目标行（class 动画，结束自动移除）。 */
			const wtpFlash = (el) => {
				if (el == null) return;
				el.classList.remove("dsh-wtp-revealed");
				void el.offsetWidth;
				el.classList.add("dsh-wtp-revealed");
				setTimeout(() => el.classList.remove("dsh-wtp-revealed"), 1400);
			};
			/** 等目标行渲染出来后滚动到视口中间；分组/折叠展开是异步的，所以重试到超时。 */
			const wtpScrollToSession = (sessionId, target) => {
				const deadline = Date.now() + 1600;
				const tick = () => {
					const row = document.querySelector('[data-row-key="session:' + sessionId + '"]');
					if (row === null) {
						if (Date.now() < deadline) requestAnimationFrame(tick);
						return;
					}
					row.scrollIntoView({ block: "center", behavior: "smooth" });
					wtpFlash(row);
					if (target !== void 0 && target.rowKey !== void 0) wtpFlash(document.querySelector('[data-wtp-key="' + target.rowKey + '"]'));
				};
				requestAnimationFrame(tick);
			};
			/** 最近会话的「定位」按钮：展开 workspace（含嵌套父级）与 worktree 行、解开会话折叠，再滚动 + 高亮。 */
			const wtpRevealSession = (sessionId) => {
				const target = wtpRecentTarget.get(sessionId);
				// 定位是在工作区树里做的：先切到工作区 tab，再展开/滚动。
				if (target !== void 0) wtpSelectTab("workspaces");
				if (target !== void 0 && target.groupKey !== void 0) {
					setGroupExpanded(target.groupKey, true);
					for (let key = parents.get(target.groupKey); key !== void 0; key = parents.get(key)) setGroupExpanded(key, true);
					if (target.rowKey !== void 0) setWtpExpanded((expanded) => expanded[target.rowKey] === false ? { ...expanded, [target.rowKey]: true } : expanded);
					if (target.ownerKey !== void 0) setWtpSessionLimits((limits) => limits[target.ownerKey] === Infinity ? limits : { ...limits, [target.ownerKey]: Infinity });
				}
				wtpScrollToSession(sessionId, target);
			};
			const workspaceDropAtListStart = visibleGroups[0]?.workspaceId !== void 0 && workspaceDrag?.over?.id === visibleGroups[0].workspaceId && workspaceDrag.over.half === "before";
			return (0, react_jsx_runtime.jsx)(__wtpGroupCtx.Provider, {
				value: {
					groups: wtp.groups,
					ready: wtp.groupsReady,
					onAssign: wtpAssignSession,
					onAssignNew: wtpOpenNewGroup,
					currentId: current,
					wtp,
					t
				},
				children: (0, react_jsx_runtime.jsxs)("div", {
				className: clsx(WorkspaceBrowser_module_css_default.treeBody, WorkspaceBrowser_module_css_default.wide),
				children: [
					workspaceDropAtListStart && (0, react_jsx_runtime.jsx)("span", {
						className: WorkspaceBrowser_module_css_default.listTopDropIndicator,
						"aria-hidden": "true"
					}),
					(0, react_jsx_runtime.jsx)(__wtpSidebarTabs, {
						tab: wtpTab,
						onSelect: wtpSelectTab,
						t
					}),
					(0, react_jsx_runtime.jsx)(__wtpHandoffCard, {
						handoff: wtpCurrentHandoff,
						current,
						wtp,
						t,
						onOpen: open
					}),
					// 「临时会话」常驻入口：固定在列表顶部（不随列表滚动），点一下就在 misc 开新会话。
					(0, react_jsx_runtime.jsx)(__wtpQuickSessionRow, {
						workspaces,
						workspaceReady,
						startSession,
						quickSessionWorkspaceId: wtp.config.quickSessionWorkspaceId,
						t
					}),
					(0, react_jsx_runtime.jsxs)("div", {
						ref: wtpListRef,
						className: clsx(WorkspaceBrowser_module_css_default.list, workspaceDropAtListStart && WorkspaceBrowser_module_css_default.listTopDropActive),
						role: wtpTab === "workspaces" ? "tree" : void 0,
						"aria-label": wtpTab === "workspaces" ? t("section.sessions") : wtpTab === "groups" ? t("wtp.groups") : t("wtp.recent"),
						children: [
							// 最近会话 tab：占满列表，不与工作区树混排。
							wtpTab === "recent" && (0, react_jsx_runtime.jsx)("div", {
								className: "dsh-wtp-recent",
								children: (0, react_jsx_runtime.jsx)(__wtpRecentList, {
									nodes: wtpRecentNodes,
									contextOf: (id) => wtpRecentContext.get(id),
									currentId: current,
									now,
									onOpen: open,
									onReveal: wtpRevealSession,
									onAssign: wtpAssignSession,
									onAssignNew: wtpOpenNewGroup,
									groups: wtp.groups,
									groupsReady: wtp.groupsReady,
									renderSlot,
									renderFactorySlot,
									t
								})
							}),
							wtpTab === "groups" && (0, react_jsx_runtime.jsx)("div", {
								className: "dsh-wtp-groups",
								children: [
									(0, react_jsx_runtime.jsx)("div", {
										className: "dsh-wtp-groups-bar",
										children: (0, react_jsx_runtime.jsx)("button", {
											type: "button",
											className: "dsh-wtp-groups-new",
											onClick: () => setWtpGroupDialog({ mode: "create" }),
											children: "+ " + t("wtp.newGroup")
										})
									}),
									wtp.groupsReady === false && (0, react_jsx_runtime.jsx)("div", { className: "dsh-wtp-groups-hint", children: t("wtp.groupsUnavailable") }),
									wtp.groups.length === 0
										? (0, react_jsx_runtime.jsx)("div", { className: "dsh-wtp-groups-empty", children: t("wtp.groupsEmpty") })
										: wtpGroupSections.map(({ group, nodes }) => (0, react_jsx_runtime.jsx)(__wtpGroupSection, {
											group,
											nodes,
											collapsed: wtpGroupCollapsed[group.id] === true,
											onToggle: () => setWtpGroupCollapsed((collapsed) => ({ ...collapsed, [group.id]: collapsed[group.id] !== true })),
											onEdit: () => setWtpGroupDialog({ mode: "edit", group }),
											contextOf: (id) => wtpRecentContext.get(id),
											currentId: current,
											now,
											onOpen: open,
											onReveal: wtpRevealSession,
											onAssign: wtpAssignSession,
											onAssignNew: wtpOpenNewGroup,
											groups: wtp.groups,
											renderSlot,
											renderFactorySlot,
											t
										}, group.id))
								]
							}),
							wtpTab === "workspaces" && visibleGroups.length === 0 && (0, react_jsx_runtime.jsx)("div", {
								className: WorkspaceBrowser_module_css_default.empty,
								children: t("empty.none")
							}),
							wtp.actionError != null && (0, react_jsx_runtime.jsx)("div", {
								className: "dsh-wtp-error",
								children: t("wtp.failed", { msg: wtp.actionError })
							}),
							wtpTab === "workspaces" && visibleGroups.map((group) => {
								const workspaceId = group.workspaceId;
								const repo = workspaceId === void 0 ? void 0 : wtpRepoByWorkspace.get(workspaceId);
								const workspaceMarker = workspaceId !== void 0 && workspaceDrag?.over?.id === workspaceId ? workspaceDrag.over.half : null;
								const workspaceDragProps = workspaceId === void 0 ? void 0 : {
									start: () => {
										workspaceDropCommitted.current = false;
										setWorkspaceDrag({
											workspaceId,
											over: null
										});
									},
									end: () => {
										if (workspaceDrag?.over !== null && workspaceDrag?.over !== void 0) commitWorkspaceDrag(workspaceDrag, workspaceDrag.over);
										else setWorkspaceDrag(null);
										workspaceDropCommitted.current = false;
									}
								};
								const hoverWorkspace = workspaceId === void 0 ? void 0 : (half) => {
									setWorkspaceDrag((active) => active === null ? active : {
										...active,
										over: {
											id: workspaceId,
											half
										}
									});
								};
								const dropWorkspace = workspaceId === void 0 ? void 0 : (half) => {
									if (workspaceDrag === null) return;
									commitWorkspaceDrag(workspaceDrag, {
										id: workspaceId,
										half
									});
								};
								const sessionDrag = (accountKey, node) => ({
									start: () => {
										sessionDropCommitted.current = false;
										setDrag({
											accountKey,
											sessionId: node.id,
											over: null
										});
									},
									active: drag !== null && drag.accountKey === accountKey,
									marker: drag !== null && drag.accountKey === accountKey && drag.over?.id === node.id ? drag.over.half : null,
									hover: (half) => {
										setDrag((d) => d === null ? d : {
											...d,
											over: {
												id: node.id,
												half
											}
										});
									},
									drop: (half) => {
										if (drag === null) return;
										commitSessionDrag(drag, {
											id: node.id,
											half
										});
									},
									end: () => {
										if (drag?.over !== null && drag?.over !== void 0) commitSessionDrag(drag, drag.over);
										else setDrag(null);
										sessionDropCommitted.current = false;
									}
								});
								return (0, react_jsx_runtime.jsxs)("div", {
									className: clsx(WorkspaceBrowser_module_css_default.groupSection, workspaceMarker === "before" && WorkspaceBrowser_module_css_default.workspaceDropBefore, workspaceMarker === "after" && WorkspaceBrowser_module_css_default.workspaceDropAfter),
									onDragOver: workspaceDrag === null || hoverWorkspace === void 0 ? void 0 : (e) => {
										e.preventDefault();
										e.dataTransfer.dropEffect = "move";
										hoverWorkspace(workspaceGroupHalf(e));
									},
									onDrop: workspaceDrag === null || dropWorkspace === void 0 ? void 0 : (e) => {
										e.preventDefault();
										dropWorkspace(workspaceGroupHalf(e));
									},
									children: [
										(0, react_jsx_runtime.jsx)(ProjectRowItem, {
											group,
											t,
											// 0.3.0: ProjectRow now needs the runtime access/context-menu props
											// that the official SessionTree forwards to every project row.
											home,
											newShortcut: shortcuts.find((row) => row.id === "session.new"),
											useWorkspaceAccess,
											renderFactorySlot,
											useContextMenu,
											useContextMenuOpener,
											containsCurrentDescendant: currentAncestors.has(group.key),
											onToggle: () => {
												if (group.expanded) wtpResetSessionsLimit(group.key);
												setGroupExpanded(group.key, !group.expanded);
											},
											onCreate: () => {
												setGroupExpanded(group.key, true);
												// 主目录「＋」：git 项目 → 创建分支/工作树弹窗；
												// 非 git 工作区 → 二选一弹窗（初始化 git / 创建会话）。
												if (repo !== void 0) {
													wtp.setDialog({ type: "branch", repo });
												} else if (group.workspaceId !== void 0) {
													wtp.setDialog({
														type: "new",
														workspace: { workspaceId: group.workspaceId, label: group.label, path: group.cwd }
													});
												}
											},
											drag: workspaceDragProps,
											actions: group.workspaceId === void 0 ? void 0 : {
												rename: () => {
													if (group.workspaceId !== void 0) onRenameRequest(group.workspaceId, group.label);
												},
												delete: () => {
													if (group.workspaceId !== void 0) onDeleteRequest(group.workspaceId, group.label);
												}
											}
										}),
										// 主工作树 (main)：仅 git 项目显示（用户按主目录选择）。
										// 会话 = 官方工作区会话 ∪ /tree 主目录 cwd 匹配会话（保证注册丢失时仍显示）。
										repo !== void 0 && group.expanded && (function () {
											// 空白「新会话」行与已归档会话不展示（正在对话的除外）。
											const blankOk = (n) => n !== void 0 && !(n.blank === true && n.id !== current) && wtpArchiveAllowed(n.id);
											// 会话从主工作树切入已创建的 worktree 后，当前 cwd 归分支节点，
											// 但官方工作区账本仍把它挂在主工作区下。以 /tree 的当前归属为准：
											// 分支已展示的 ID 不能再用官方成员关系兜底到主工作树。
											const linkedSessionIds = new Set();
											for (const wt of (repo.worktrees || [])) for (const s of (wt.sessions || [])) linkedSessionIds.add(s.id);
											const official = group.sessions.filter((n) => !linkedSessionIds.has(n.id) && blankOk(n));
											const all = [];
											const seen = new Set();
											for (const n of official) {
												if (n !== void 0 && !seen.has(n.id)) { seen.add(n.id); all.push(n); }
											}
											for (const s of (repo.sessions || [])) {
												const live = list.byId[s.id];
												if (live === void 0 || linkedSessionIds.has(live.id) || !blankOk(live) || seen.has(live.id)) continue;
												seen.add(live.id);
												all.push(sessionNode(live, list, statuses, wtpPinnedIds, wtpArchivedIds));
											}
											const overflow = all.length > COLLAPSED_SESSION_LIMIT ? {
												expanded: wtpSessionsExpanded(group.key, all),
												n: all.length - COLLAPSED_SESSION_LIMIT,
												onToggle: () => wtpToggleSessions(group.key, all)
											} : null;
											const shown = overflow !== null && !overflow.expanded ? all.slice(0, COLLAPSED_SESSION_LIMIT) : all;
											return (0, react_jsx_runtime.jsx)(__wtpWorktreeRow, {
												name: t("wtp.main"),
												path: repo.path,
												createdAt: repo.createdAt ?? group.createdAt,
												home,
												rowKey: "main-" + group.key,
												pill: repo.branch,
												dirty: repo.dirty,
												main: true,
												onPillClick: () => wtp.setDialog({ type: "switch", repo }),
												expanded: wtpExpanded["main-" + group.key] !== false,
												onToggle: () => setWtpExpanded((v) => ({ ...v, ["main-" + group.key]: wtpExpanded["main-" + group.key] !== false ? false : true })),
												sessions: shown,
												overflow,
												currentId: current,
												now,
												onOpen: open,
												onRenameRequest: onSessionRenameRequest,
												renderSlot,
															renderFactorySlot,
															useContextMenu,
															useContextMenuOpener,
															useSessionAccess,
												dragFactory: sessionDrag,
												accountKey: group.workspaceId,
												onNewSession: () => {
													// 自动展开主工作树行，让新会话立即可见。
													setWtpExpanded((v) => ({ ...v, ["main-" + group.key]: true }));
													startSession(group.workspaceId);
												},
												t
											});
										})(),
										// 非 git 工作区/未分组：无 worktree UI，保持官方直挂渲染（空白新会话行隐藏）。
										repo === void 0 && group.expanded && (wtpSessionsExpanded(group.key, group.sessions) ? group.sessions : group.sessions.slice(0, COLLAPSED_SESSION_LIMIT)).filter((node) => !(node.blank === true && node.id !== current)).map((node) => {
											const sameGroupDrag = drag !== null && drag.accountKey === group.key;
											return (0, react_jsx_runtime.jsx)(SessionNodeItem, {
												node,
												currentId: current,
												now,
												onOpen: open,
												onRenameRequest: onSessionRenameRequest,
												renderSlot,
												renderFactorySlot,
												useContextMenu,
												useContextMenuOpener,
												useSessionAccess,
												home,
												onReveal: node.id === revealSessionId ? revealSession : void 0,
												drag: {
													start: () => {
														sessionDropCommitted.current = false;
														setDrag({
															accountKey: group.key,
															sessionId: node.id,
															over: null
														});
													},
													active: sameGroupDrag,
													marker: sameGroupDrag && drag.over?.id === node.id ? drag.over.half : null,
													hover: (half) => {
														setDrag((d) => d === null ? d : {
															...d,
															over: {
																id: node.id,
																half
															}
														});
													},
													drop: (half) => {
														if (drag === null) return;
														commitSessionDrag(drag, {
															id: node.id,
															half
														});
													},
													end: () => {
														if (drag?.over !== null && drag?.over !== void 0) commitSessionDrag(drag, drag.over);
														else setDrag(null);
														sessionDropCommitted.current = false;
													}
												},
												t
											}, node.id);
										}),
										repo === void 0 && group.sessions.length > COLLAPSED_SESSION_LIMIT && (0, react_jsx_runtime.jsx)("button", {
											type: "button",
											className: WorkspaceBrowser_module_css_default.sessionOverflowButton,
											"aria-expanded": wtpSessionsExpanded(group.key, group.sessions),
											onClick: () => {
												wtpToggleSessions(group.key, group.sessions);
											},
											children: wtpSessionsExpanded(group.key, group.sessions) ? t("sessions.collapse") : t("sessions.expand", { n: group.sessions.length - COLLAPSED_SESSION_LIMIT })
										}),
										// 各 linked worktree：会话按 /tree 返回的目录会话 id 实时映射到官方 live 节点
										// （无需注册为工作区；注册由用户点「+ 新会话」时按需触发）。
										repo !== void 0 && group.expanded && (repo.worktrees || []).map((wt) => {
											const wtKey = repo.name + "/" + wt.name;
											const expandedWt = wtpExpanded[wtKey] !== false;
											// 空白「新会话」行与已归档会话都不展示（正在对话的除外）。
											const wtNodes = (wt.sessions || [])
												.map((s) => list.byId[s.id])
												.filter((n) => n !== void 0)
												.map((s) => sessionNode(s, list, statuses, wtpPinnedIds, wtpArchivedIds))
												.filter((n) => !(n.blank === true && n.id !== current) && wtpArchiveAllowed(n.id))
													return (0, react_jsx_runtime.jsx)(__wtpWorktreeRow, {
												name: wt.name,
												path: wt.path,
												rowKey: wtKey,
												// 新宿主直接给 createdAt（未注册时退回目录创建时间）；
												// 旧宿主没有该字段时再按 workspaceId 查注册工作区的 createdAt。
												createdAt: wt.createdAt ?? (wt.workspaceId != null ? (workspaces.find((w) => w.workspaceId === wt.workspaceId) || {}).createdAt : void 0),
												home,
												pill: null,
												dirty: wt.dirty,
												expanded: expandedWt,
												onToggle: () => setWtpExpanded((v) => ({ ...v, [wtKey]: expandedWt === true ? false : true })),
												sessions: wtNodes,
												overflow: null,
												currentId: current,
												now,
												onOpen: open,
												onRenameRequest: onSessionRenameRequest,
												renderSlot,
															renderFactorySlot,
															useContextMenu,
															useContextMenuOpener,
															useSessionAccess,
												dragFactory: sessionDrag,
												accountKey: wt.workspaceId != null ? wt.workspaceId : null,
												onNewSession: () => {
													// 先自动展开该 worktree 行，让新会话立即可见；
													// 已注册 → 直接开新会话，随后防抖刷新；
													// 未注册 → 按需注册（用户显式操作），乐观更新本地 workspaceId 避免整树重载闪烁。
													const start = (wid) => startSession(wid);
													setWtpExpanded((v) => ({ ...v, [wtKey]: true }));
													if (wt.workspaceId != null) {
														start(wt.workspaceId);
														wtp.reloadDebounced();
														return;
													}
													wtp.setActionError(null);
													wtp.api.registerWorktree(repo.name, wt.name).then((r) => {
														if (r && r.error) throw new Error(r.error);
														// 乐观更新：本地把该 worktree 的 workspaceId 置上，不整树重载。
														wtp.applyWorktreeWorkspaceId(repo.name, wt.name, r.workspaceId);
														start(r.workspaceId);
														wtp.reloadDebounced();
													}).catch((err) => wtp.setActionError(String((err && err.message) || err)));
												},
												onDelete: () => {
													wtp.setActionError(null);
													wtp.api.removePreview(repo.name, wt.name).then((preview) => {
														const active = Array.isArray(preview && preview.activeSessions) ? preview.activeSessions : [];
														const dirty = typeof (preview && preview.dirty) === "number" ? preview.dirty : 0;
														let stopActivity = false;
														let force = false;
														let confirmed = false;
														if (active.length > 0) {
															const summarize = (activity) => (activity || []).map((entry) => {
																const items = Array.isArray(entry.items) ? entry.items : [];
																const names = items.map((item) => item.label || item.id).join("、");
																const n = items.length;
																if (entry.kind === "turn") return t("wtp.activityTurn");
																if (entry.kind === "job") return t("wtp.activityJob", { n, names });
																if (entry.kind === "subagent") return t("wtp.activitySubagent", { n, names });
																if (entry.kind === "schedule") return t("wtp.activitySchedule", { n, names });
																return t("wtp.activityOther", { kind: entry.kind, n, names });
															}).join("；");
															const details = active.map((session) => session.title + "：" + summarize(session.activity)).join("\\n");
															if (!window.confirm(t("wtp.removeActiveConfirm", { n: active.length, details }))) return null;
															stopActivity = true;
															confirmed = true;
														}
														if (dirty > 0) {
															if (!window.confirm(t("wtp.removeDirtyConfirm", { n: dirty }))) return null;
															force = true;
															confirmed = true;
														}
														if (!confirmed && !window.confirm(t("wtp.removeConfirm", { name: wt.name }))) {
															return null;
														}
														return wtp.api.removeWorktree(repo.name, wt.name, stopActivity, force).then((r) => {
															if (r != null && r.warning) wtp.setActionError(r.warning);
															wtp.reloadDebounced(true);
														});
													}).catch((err) => wtp.setActionError(String((err && err.message) || err)));
												},
												onArchive: () => {
													wtp.setActionError(null);
													wtp.api.removePreview(repo.name, wt.name).then((preview) => {
														const active = Array.isArray(preview && preview.activeSessions) ? preview.activeSessions : [];
														const dirty = typeof (preview && preview.dirty) === "number" ? preview.dirty : 0;
														let stopActivity = false;
														let force = false;
														let confirmed = false;
														if (active.length > 0) {
															const summarize = (activity) => (activity || []).map((entry) => {
																const items = Array.isArray(entry.items) ? entry.items : [];
																const names = items.map((item) => item.label || item.id).join("、");
																const n = items.length;
																if (entry.kind === "turn") return t("wtp.activityTurn");
																if (entry.kind === "job") return t("wtp.activityJob", { n, names });
																if (entry.kind === "subagent") return t("wtp.activitySubagent", { n, names });
																if (entry.kind === "schedule") return t("wtp.activitySchedule", { n, names });
																return t("wtp.activityOther", { kind: entry.kind, n, names });
															}).join("；");
															const details = active.map((session) => session.title + "：" + summarize(session.activity)).join("\\n");
															if (!window.confirm(t("wtp.archiveActiveConfirm", { n: active.length, details }))) return null;
															stopActivity = true;
															confirmed = true;
														}
														if (dirty > 0) {
															if (!window.confirm(t("wtp.archiveDirtyConfirm", { n: dirty }))) return null;
															force = true;
															confirmed = true;
														}
														if (!confirmed && !window.confirm(t("wtp.archiveConfirm", { name: wt.name }))) {
															return null;
														}
														return wtp.api.archiveWorktree(repo.name, wt.name, stopActivity, force).then((r) => {
															if (r != null && r.warning) wtp.setActionError(r.warning);
															wtp.reloadDebounced(true);
														});
													}).catch((err) => wtp.setActionError(String((err && err.message) || err)));
												},
												t
											}, "wt-" + wtKey);
										}),
										repo !== void 0 && group.expanded && (0, react_jsx_runtime.jsx)(__wtpArchivedWorktrees, {
											repo,
											expanded: wtpExpanded["archived-wts:" + repo.name] === true,
											onToggle: () => {
												const key = "archived-wts:" + repo.name;
												setWtpExpanded((v) => ({ ...v, [key]: v[key] !== true }));
											},
											wtp,
											t
										}, "archived-wts-" + repo.name)
									]
								}, group.key);
							})
						]
					}),
					wtp.dialog !== null && (wtp.dialog.type === "branch"
						? (0, react_jsx_runtime.jsx)(__wtpBranchDialog, {
							repo: wtp.dialog.repo,
							onClose: () => wtp.setDialog(null),
							wtp,
							t
						})
						: wtp.dialog.type === "switch"
							? (0, react_jsx_runtime.jsx)(__wtpSwitchDialog, {
								repo: wtp.dialog.repo,
								onClose: () => wtp.setDialog(null),
								wtp,
								t
							})
							: wtp.dialog.type === "config"
								? (0, react_jsx_runtime.jsx)(__wtpConfigDialog, {
									config: wtp.config,
									workspaces,
									onClose: () => wtp.setDialog(null),
									wtp,
									t
								})
								: (0, react_jsx_runtime.jsx)(__wtpNewDialog, {
									workspace: wtp.dialog.workspace,
									onClose: () => wtp.setDialog(null),
									wtp,
									startSession,
									t
								})),
					wtpGroupDialog !== null && (0, react_jsx_runtime.jsx)(__wtpGroupDialog, {
						mode: wtpGroupDialog.mode,
						group: wtpGroupDialog.group,
						t,
						onClose: () => setWtpGroupDialog(null),
						onSave: wtpSaveGroup,
						onDelete: wtpDeleteGroup
					}),
					(0, react_jsx_runtime.jsx)("span", { className: WorkspaceBrowser_module_css_default.fade })
				]
			})
			});
		}
`
src = src.slice(0, startIdx) + NEW_RETURN + "\n" + src.slice(endIdx)

// FlatList ("single list" official view) bypasses SessionTree. Add the same
// handoff status/actions and session labels there; SearchResults remains the
// original compact search result list.
const FLAT_CURRENT = "useNativeDragAcceptance(drag!==null);const currentId=panelActive?void 0:currentRowSessionId(list);"
if (src.split(FLAT_CURRENT).length !== 2) throw new Error("FlatList currentId anchor changed")
src = src.replace(FLAT_CURRENT, FLAT_CURRENT + "const wtpFlat=__wtpUseTopology();")
const FLAT_MAP = "rows.map(node=>{const active=drag!==null&&drag.pinned===node.pinned;"
if (src.split(FLAT_MAP).length !== 2) throw new Error("FlatList rows map anchor changed")
const FLAT_CHILDREN = "children:[rows.length===0&&"
if (src.split(FLAT_CHILDREN).length !== 2) throw new Error("FlatList children anchor changed")
src = src.replace(FLAT_CHILDREN, "children:[(0,react_jsx_runtime.jsx)(__wtpHandoffRuntime,{wtp:wtpFlat,list,current:currentId,workspaceReady,open,t}),rows.length===0&&")

// ---------------------------------------------------------------------------
// 4b. "collapse all" icon in the official Workspaces section header
// ---------------------------------------------------------------------------
const HEADER_ACTIONS_ANCHOR = `children:[wide&&(0,react_jsx_runtime.jsx)(ViewOptionsMenu,{`
const HEADER_ACTIONS_PATCHED = `children:[wide&&(0,react_jsx_runtime.jsx)(__wtpCollapseAllButton,{t}),wide&&(0,react_jsx_runtime.jsx)(ViewOptionsMenu,{`
if (src.split(HEADER_ACTIONS_ANCHOR).length !== 2) {
  throw new Error(
    "patch anchor not found or ambiguous: the Workspaces section header's ViewOptionsMenu entry " +
    "moved — re-check this patch point",
  )
}
src = src.replace(HEADER_ACTIONS_ANCHOR, HEADER_ACTIONS_PATCHED)

// The official "Workspaces" section label lives in the same header row as the
// tabs this plugin renders below it; in grouped mode the active tab already
// names the view, and on the Recent tab a "Workspaces" label would be
// misleading. Keep the label for the flat list, drop it for the grouped views.
const HEADER_LABEL_OLD = `children:groupBy===\`flat\`?t(\`section.sessions\`):t(\`section.workspaces\`)`
const HEADER_LABEL_NEW = `children:groupBy===\`flat\`?t(\`section.sessions\`):null`
if (src.split(HEADER_LABEL_OLD).length !== 2) {
  throw new Error(
    "patch anchor not found or ambiguous: the Workspaces section label expression moved — " +
    "re-check this patch point",
  )
}
src = src.replace(HEADER_LABEL_OLD, HEADER_LABEL_NEW)

// ---------------------------------------------------------------------------
// 4d. expose the official UiWorkspaceService for pin/unpin from custom rows
// ---------------------------------------------------------------------------
const SERVICE_OLD = `const uiWorkspace=new UiWorkspaceService(ctx,ctx.remote.directoryPicker,workspaces,sessions,viewInstance.actions,notify,config.recentViewLimit);`
const SERVICE_NEW = `const uiWorkspace=(__wtpWorkspaceService=new UiWorkspaceService(ctx,ctx.remote.directoryPicker,workspaces,sessions,viewInstance.actions,notify,config.recentViewLimit));`
if (src.split(SERVICE_OLD).length !== 2) {
  throw new Error(
    "patch anchor not found or ambiguous: the UiWorkspaceService construction moved — re-check this patch point",
  )
}
src = src.replace(SERVICE_OLD, SERVICE_NEW)

// ---------------------------------------------------------------------------
// 4c. group-assign button inside the official session row actions
// ---------------------------------------------------------------------------
const SESSION_ROW_ACTION_OLD = `children:renderSlot(\`sidebar.workspaces.session.row.action\`,{sessionId:node.id,displayTitle:row.title})`
const SESSION_ROW_ACTION_NEW = `children:[(0,react_jsx_runtime.jsx)(__wtpSessionGroupButton,{node}),renderSlot(\`sidebar.workspaces.session.row.action\`,{sessionId:node.id,displayTitle:row.title}),(0,react_jsx_runtime.jsx)(__wtpSessionDeleteButton,{node})]`
if (src.split(SESSION_ROW_ACTION_OLD).length !== 2) {
  throw new Error(
    "patch anchor not found or ambiguous: the session row action slot moved — re-check this patch point",
  )
}
src = src.replace(SESSION_ROW_ACTION_OLD, SESSION_ROW_ACTION_NEW)

// ---------------------------------------------------------------------------
// 5. locale keys
// ---------------------------------------------------------------------------
const ZH_KEYS = [
  '"wtp.main": "主工作树"',
  '"wtp.recent": "最近会话"',
  '"wtp.pinned": "置顶"',
  '"wtp.showMore": "显示更多（还有 {n} 条）"',
  '"wtp.showLess": "收起"',
  '"wtp.groups": "分组"',
  '"wtp.newGroup": "新建分组"',
  '"wtp.editGroup": "编辑分组"',
  '"wtp.groupName": "分组名称"',
  '"wtp.save": "保存"',
  '"wtp.groupDelete": "删除分组"',
  '"wtp.groupDeleteConfirm": "删除分组「{name}」？组内会话不会被删除。"',
  '"wtp.groupEmpty": "组里还没有会话"',
  '"wtp.groupsEmpty": "还没有分组"',
  '"wtp.groupsUnavailable": "分组接口不可用：重启 dsh web 后生效"',
  '"wtp.assignGroup": "加入分组"',
  '"wtp.removeFromGroup": "移出分组"',
  '"wtp.collapseAll": "收起全部"',
  '"wtp.quickSession": "临时会话"',
  '"wtp.quickSessionTooltip": "在临时会话工作区新建会话"',
  '"wtp.quickSessionMissing": "未找到临时会话工作区（默认 chat，可在设置中选择）"',
  '"wtp.quickSessionWorkspace": "临时会话工作区"',
  '"wtp.quickSessionWorkspaceDefault": "默认（自动查找 chat）"',
  '"wtp.quickSessionUnset": "配置的工作区不可用"',
  '"wtp.reveal": "在侧栏中定位"',
  '"wtp.currentBranch": "当前分支"',
  '"wtp.clean": "干净"',
  '"wtp.dirty": "有改动"',
  '"wtp.open": "打开"',
  '"wtp.collapse": "收起"',
  '"wtp.newSession": "+ 新会话"',
  '"wtp.removeWorktree": "删除"',
  '"wtp.removeConfirm": "彻底删除 worktree「{name}」和其中所有会话？此操作不可恢复，本地分支会保留。"',
  '"wtp.removeActiveConfirm": "该 worktree 下有 {n} 个会话仍有未结束的工作：\\n{details}\\n\\n停止这些工作、永久删除会话并删除 worktree 吗？"',
  '"wtp.removeDirtyConfirm": "worktree 有 {n} 个未提交改动，确定强制删除并永久删除会话吗？"',
  '"wtp.deleteSession": "删除会话"',
  '"wtp.deleteSessionCurrent": "当前会话不能在这里删除，请先切换到其他会话"',
  '"wtp.deletingSession": "删除中…"',
  '"wtp.deleteSessionConfirm": "彻底删除会话「{title}」？对话、消息和本地会话记录将被永久删除，无法恢复。"',
  '"wtp.deleteSessionActiveConfirm": "会话「{title}」仍有未结束的工作：\\n{details}\\n\\n停止这些工作并永久删除该会话吗？"',
  '"wtp.archiveWorktree": "归档"',
  '"wtp.archiveConfirm": "归档 worktree「{name}」？将移除目录和工作区、归档其中会话并保留本地分支；可在「已归档 worktrees」中恢复。"',
  '"wtp.archiveActiveConfirm": "该 worktree 下有 {n} 个会话仍有未结束的工作：\\n{details}\\n\\n停止这些工作、归档会话并移除 worktree 吗？"',
  '"wtp.archiveDirtyConfirm": "worktree 有 {n} 个未提交改动，确定丢弃这些改动并归档吗？"',
  '"wtp.archivedWorktrees": "已归档 worktrees ({n})"',
  '"wtp.archiveSessions": "{n} 个会话"',
  '"wtp.archiveRestore": "恢复 worktree"',
  '"wtp.archiveRestoreConfirm": "重新创建 worktree「{name}」并取消归档其中 {n} 个会话吗？"',
  '"wtp.archiveRestored": "已恢复 worktree「{name}」"',
  '"wtp.archiveDelete": "删除"',
  '"wtp.archiveDeleteConfirm": "永久删除已归档 worktree「{name}」及其中 {n} 个会话？归档记录和会话都无法恢复。"',
  '"wtp.archiveDeleteActiveConfirm": "已归档 worktree「{name}」中仍有 {n} 个会话有未结束的工作：{details}\\n\\n停止这些工作并永久删除它们吗？"',
  '"wtp.activityTurn": "进行中的回合"',
  '"wtp.activityJob": "后台任务 {n} 个：{names}"',
  '"wtp.activitySubagent": "运行中的子智能体 {n} 个：{names}"',
  '"wtp.activitySchedule": "定时任务 {n} 个：{names}"',
  '"wtp.activityOther": "{kind} 活动 {n} 个：{names}"',
  '"wtp.pickerOpen": "＋ 分支 → 创建 worktree"',
  '"wtp.pickerClose": "－ 收起分支列表"',
  '"wtp.noPendingBranches": "所有分支都已有 worktree"',
  '"wtp.createWorktree": "创建 worktree"',
  '"wtp.newBranchPlaceholder": "新分支名"',
  '"wtp.failed": "操作失败：{msg}"',
  '"wtp.addRepo": "＋ 添加 git 仓库"',
  '"wtp.addRepoPrompt": "输入 git 仓库路径（将自动注册为工作区）"',
  '"wtp.dialogBranchTitle": "创建 worktree —— {name}"',
  '"wtp.dialogPickBranch": "选择已有分支："',
  '"wtp.dialogNewTitle": "新建 —— {name}"',
  '"wtp.initGit": "初始化 git 并创建 worktree"',
  '"wtp.createSessionHere": "在当前目录创建会话（暂无 git）"',
  '"wtp.switchTitle": "切换主工作树分支 —— {name}"',
  '"wtp.switchHint": "选择分支（已在 worktree 中检出的分支不可切）："',
  '"wtp.switchTo": "切换分支"',
  '"wtp.switchNewBranchHint": "或新建分支并切换（不创建 worktree）："',
  '"wtp.createBranchSwitch": "创建分支"',
  '"wtp.switchMain": "点击切换主工作树分支"',
  '"wtp.close": "关闭"',
  '"wtp.cancel": "取消"',
  '"wtp.busyCreating": "创建中…"',
  '"wtp.busyInit": "初始化中…"',
  '"wtp.busySwitching": "切换中…"',
  '"wtp.dirtyWarn": "主工作树有未提交改动，切换可能失败或被拒绝。"',
  '"wtp.noSwitchTarget": "没有可切换的分支——其它分支都已在 worktree 中检出。"',
  '"wtp.branchNameInvalid": "分支名不合法：不能含空格或 ..，请以字母或数字开头。"',
  '"wtp.createBranchWorktree": "创建分支并开 worktree"',
  '"wtp.newBranchHint": "或新建分支："',
  '"wtp.newDialogHint": "该目录还不是 git 仓库，选择如何继续："',
  '"wtp.initGitDesc": "初始化仓库，并为默认分支创建第一个 worktree（会写入文件系统）。"',
  '"wtp.createSessionDesc": "不改动目录，只是普通会话（之后随时可初始化 git）。"',
  '"wtp.configTitle": "工作树位置"',
  '"wtp.configPickMode": "选择 worktree 存放位置："',
  '"wtp.configModeProject": "项目内（默认）"',
  '"wtp.configModeSibling": "与主工作树同级"',
  '"wtp.configModeGlobal": "自定义目录"',
  '"wtp.configModeProjectHint": "每个 worktree 建在各自项目仓库内"',
  '"wtp.configModeSiblingHint": "建在主工作树旁边的兄弟目录"',
  '"wtp.configModeGlobalHint": "所有项目集中到一个路径下"',
  '"wtp.configModeProjectDesc": "每个 worktree 建在各自项目主仓库内的 .dsh/workspaces 下，随项目走（建议把 .dsh/ 加入 .gitignore）。"',
  '"wtp.configModeSiblingDesc": "每个 worktree 建在主工作树的同级目录，形如 <项目名>-<分支名>，例如 dsact-comic-detail-20260130-feature-login。"',
  '"wtp.configModeGlobalDesc": "所有项目的 worktree 集中放到一个绝对路径下（如 ~/orca/workspaces）。"',
  '"wtp.configPathPlaceholder": "绝对路径，例如 /Users/you/orca/workspaces"',
  '"wtp.configPathRequired": "请填写全局目录的绝对路径"',
  '"wtp.configSave": "保存"',
  '"wtp.busySaving": "保存中…"',
  '"wtp.configOpen": "更改存放位置"',
  '"wtp.configLocProject": "存放位置：项目内 .dsh/workspaces"',
  '"wtp.configLocSibling": "存放位置：与主工作树同级（<项目名>-<分支名>）"',
  '"wtp.configLocGlobal": "存放位置：{path}/<项目>"',
  '"wtp.migrateTitle": "检测到 {n} 个已有 worktree 需要迁移："',
  '"wtp.migrateConfirm": "确认迁移"',
  '"wtp.migrateRunning": "迁移中…"',
  '"wtp.migrateDone": "迁移完成（{ok}/{n}）"',
  '"wtp.migrateSkip": "跳过（{reason}）"',
  '"wtp.migrateActive": "有活跃会话"',
  '"wtp.taskModeTitle": "创建 worktree 后"',
  '"wtp.taskModeFork": "Fork 当前讨论到 worktree（推荐）"',
  '"wtp.taskModeForkHint": "本轮结束后继承已完成的对话上下文，在新 worktree 的新会话中自动继续实施；原会话留在主工作树"',
  '"wtp.handoffFailed": "worktree 交接失败：{msg}"',
  '"wtp.handoffScheduled": "等待当前回复结束后开始交接…"',
  '"wtp.handoffForking": "正在创建继承讨论历史的实施会话…"',
  '"wtp.handoffReady": "已创建实施会话，正在启动任务…"',
  '"wtp.handoffDone": "已交接完成"',
  '"wtp.handoffFromParent": "原讨论会话 · 已转入 worktree"',
  '"wtp.handoffFromChild": "worktree 实施会话"',
  '"wtp.handoffOpenChild": "打开实施会话"',
  '"wtp.handoffOpenParent": "打开原讨论会话"',
  '"wtp.handoffRetry": "重试交接"',
  '"wtp.handoffDismiss": "忽略"',
  '"wtp.handoffRemoveWorktree": "删除 worktree"',
  '"wtp.handoffRemoveConfirm": "彻底删除 worktree「{name}」及其中的会话？此操作不可恢复。"',
  '"wtp.taskModeEnter": "当前会话进入（兼容）"',
  '"wtp.taskModeEnterHint": "保留同一会话，只切换当前目录，不新建会话；DSH 的官方工作区归属仍在主工作树"',
  '"wtp.taskModeNewSession": "新建会话"',
  '"wtp.taskModeNewSessionHint": "保持当前会话不变，在 worktree 中另开空白会话并执行任务，不继承讨论历史"',
]
const EN_KEYS = [
  '"wtp.main": "Main worktree"',
  '"wtp.recent": "Recent"',
  '"wtp.pinned": "Pinned"',
  '"wtp.showMore": "Show more ({n} left)"',
  '"wtp.showLess": "Show less"',
  '"wtp.groups": "Groups"',
  '"wtp.newGroup": "New group"',
  '"wtp.editGroup": "Edit group"',
  '"wtp.groupName": "Group name"',
  '"wtp.save": "Save"',
  '"wtp.groupDelete": "Delete group"',
  '"wtp.groupDeleteConfirm": "Delete group \\"{name}\\"? Sessions inside are not deleted."',
  '"wtp.groupEmpty": "No sessions in this group"',
  '"wtp.groupsEmpty": "No groups yet"',
  '"wtp.groupsUnavailable": "Groups API unavailable: restart dsh web"',
  '"wtp.assignGroup": "Add to group"',
  '"wtp.removeFromGroup": "Remove from group"',
  '"wtp.collapseAll": "Collapse all"',
  '"wtp.quickSession": "Scratch session"',
  '"wtp.quickSessionTooltip": "New session in the scratch-session workspace"',
  '"wtp.quickSessionMissing": "No scratch-session workspace found (defaults to chat; choose one in settings)"',
  '"wtp.quickSessionWorkspace": "Scratch-session workspace"',
  '"wtp.quickSessionWorkspaceDefault": "Default (find chat automatically)"',
  '"wtp.quickSessionUnset": "Configured workspace unavailable"',
  '"wtp.reveal": "Reveal in sidebar"',
  '"wtp.currentBranch": "Current branch"',
  '"wtp.clean": "Clean"',
  '"wtp.dirty": "Modified"',
  '"wtp.open": "Open"',
  '"wtp.collapse": "Collapse"',
  '"wtp.newSession": "+ New session"',
  '"wtp.removeWorktree": "Delete"',
  '"wtp.removeConfirm": "Permanently delete worktree \\"{name}\\" and all of its sessions? This cannot be undone; the local branch is kept."',
  '"wtp.removeActiveConfirm": "{n} session(s) in this worktree still have unfinished work:\\n{details}\\n\\nStop that work, permanently delete the sessions, and remove the worktree?"',
  '"wtp.removeDirtyConfirm": "The worktree has {n} uncommitted change(s). Force deletion and permanently delete its sessions?"',
  '"wtp.deleteSession": "Delete session"',
  '"wtp.deleteSessionCurrent": "The current session cannot be deleted here; switch to another session first"',
  '"wtp.deletingSession": "Deleting…"',
  '"wtp.deleteSessionConfirm": "Permanently delete session \\"{title}\\"? Its conversation, messages and local session record will be removed and cannot be recovered."',
  '"wtp.deleteSessionActiveConfirm": "Session \\"{title}\\" still has unfinished work:\\n{details}\\n\\nStop that work and permanently delete the session?"',
  '"wtp.archiveWorktree": "Archive"',
  '"wtp.archiveConfirm": "Archive worktree \\"{name}\\"? Its directory and workspace will be removed, sessions archived, and the local branch kept. Restore it later from Archived worktrees."',
  '"wtp.archiveActiveConfirm": "{n} session(s) in this worktree still have unfinished work:\\n{details}\\n\\nStop that work, archive the sessions, and remove the worktree?"',
  '"wtp.archiveDirtyConfirm": "The worktree has {n} uncommitted change(s). Discard them and archive the worktree?"',
  '"wtp.archivedWorktrees": "Archived worktrees ({n})"',
  '"wtp.archiveSessions": "{n} session(s)"',
  '"wtp.archiveRestore": "Restore worktree"',
  '"wtp.archiveRestoreConfirm": "Recreate worktree \\"{name}\\" and unarchive its {n} session(s)?"',
  '"wtp.archiveRestored": "Restored worktree \\"{name}\\""',
  '"wtp.archiveDelete": "Delete"',
  '"wtp.archiveDeleteConfirm": "Permanently delete archived worktree \\"{name}\\" and its {n} session(s)? The record and sessions cannot be recovered."',
  '"wtp.archiveDeleteActiveConfirm": "Archived worktree \\"{name}\\" still has {n} session(s) with unfinished work: {details}\\n\\nStop that work and permanently delete them?"',
  '"wtp.activityTurn": "an active turn"',
  '"wtp.activityJob": "{n} background job(s): {names}"',
  '"wtp.activitySubagent": "{n} running subagent(s): {names}"',
  '"wtp.activitySchedule": "{n} schedule(s): {names}"',
  '"wtp.activityOther": "{n} {kind} activity item(s): {names}"',
  '"wtp.pickerOpen": "+ Branch -> Create worktree"',
  '"wtp.pickerClose": "- Collapse branch list"',
  '"wtp.noPendingBranches": "Every branch already has a worktree"',
  '"wtp.createWorktree": "Create worktree"',
  '"wtp.newBranchPlaceholder": "New branch name"',
  '"wtp.failed": "Operation failed: {msg}"',
  '"wtp.addRepo": "+ Add git repo"',
  '"wtp.addRepoPrompt": "Enter a git repo path (will be registered as a workspace)"',
  '"wtp.dialogBranchTitle": "Create worktree — {name}"',
  '"wtp.dialogPickBranch": "Pick an existing branch:"',
  '"wtp.dialogNewTitle": "New — {name}"',
  '"wtp.initGit": "Initialize git and create worktree"',
  '"wtp.createSessionHere": "Create a session here (no git yet)"',
  '"wtp.switchTitle": "Switch main-worktree branch — {name}"',
  '"wtp.switchHint": "Pick a branch (branches checked out in a worktree cannot be switched):"',
  '"wtp.switchTo": "Switch"',
  '"wtp.switchNewBranchHint": "Or create & switch to a new branch (no worktree):"',
  '"wtp.createBranchSwitch": "Create branch"',
  '"wtp.switchMain": "Click to switch the main-worktree branch"',
  '"wtp.close": "Close"',
  '"wtp.cancel": "Cancel"',
  '"wtp.busyCreating": "Creating…"',
  '"wtp.busyInit": "Initializing…"',
  '"wtp.busySwitching": "Switching…"',
  '"wtp.dirtyWarn": "The main worktree has uncommitted changes; switching may fail or be rejected."',
  '"wtp.noSwitchTarget": "No switchable branches — every other branch is checked out in a worktree."',
  '"wtp.branchNameInvalid": "Invalid branch name: no spaces or .., must start with a letter or digit."',
  '"wtp.createBranchWorktree": "Create branch + worktree"',
  '"wtp.newBranchHint": "Or new branch:"',
  '"wtp.newDialogHint": "This directory is not a git repo yet. Choose how to continue:"',
  '"wtp.initGitDesc": "Initialize the repo and create the first worktree from the default branch (writes to the filesystem)."',
  '"wtp.createSessionDesc": "Don\'t touch the directory, just a normal session (you can init git later)."',
  '"wtp.configTitle": "Worktree directory"',
  '"wtp.configPickMode": "Choose where worktrees live:"',
  '"wtp.configModeProject": "Inside project (default)"',
  '"wtp.configModeSibling": "Beside main worktree"',
  '"wtp.configModeGlobal": "Custom folder"',
  '"wtp.configModeProjectHint": "Each worktree lives inside its own project repo"',
  '"wtp.configModeSiblingHint": "A sibling folder next to the main worktree"',
  '"wtp.configModeGlobalHint": "All worktrees grouped under one path"',
  '"wtp.configModeProjectDesc": "Worktrees live under .dsh/workspaces inside each project\'s main repo (consider adding .dsh/ to .gitignore)."',
  '"wtp.configModeSiblingDesc": "Each worktree sits beside the main worktree as <project>-<branch>, e.g. dsact-comic-detail-20260130-feature-login."',
  '"wtp.configModeGlobalDesc": "All projects\' worktrees are grouped under one absolute path (e.g. ~/orca/workspaces)."',
  '"wtp.configPathPlaceholder": "Absolute path, e.g. /Users/you/orca/workspaces"',
  '"wtp.configPathRequired": "Enter an absolute path for the global folder"',
  '"wtp.configSave": "Save"',
  '"wtp.busySaving": "Saving…"',
  '"wtp.configOpen": "Change location"',
  '"wtp.configLocProject": "Location: inside project (.dsh/workspaces)"',
  '"wtp.configLocSibling": "Location: beside main worktree (<project>-<branch>)"',
  '"wtp.configLocGlobal": "Location: {path}/<project>"',
  '"wtp.migrateTitle": "{n} worktree(s) need to be moved:"',
  '"wtp.migrateConfirm": "Migrate"',
  '"wtp.migrateRunning": "Migrating…"',
  '"wtp.migrateDone": "Done ({ok}/{n})"',
  '"wtp.migrateSkip": "Skipped ({reason})"',
  '"wtp.migrateActive": "active session"',
  '"wtp.taskModeTitle": "After creating a worktree"',
  '"wtp.taskModeFork": "Fork this discussion into the worktree (recommended)"',
  '"wtp.taskModeForkHint": "After this turn, continue in a new worktree session with completed conversation history; the original stays in the main worktree"',
  '"wtp.handoffFailed": "worktree handoff failed: {msg}"',
  '"wtp.handoffScheduled": "Waiting for this reply to finish before handoff…"',
  '"wtp.handoffForking": "Creating the implementation session with the discussion history…"',
  '"wtp.handoffReady": "Session created; starting the task…"',
  '"wtp.handoffDone": "Handoff completed"',
  '"wtp.handoffFromParent": "Original discussion · moved to worktree"',
  '"wtp.handoffFromChild": "Worktree implementation session"',
  '"wtp.handoffOpenChild": "Open implementation session"',
  '"wtp.handoffOpenParent": "Open original discussion"',
  '"wtp.handoffRetry": "Retry handoff"',
  '"wtp.handoffDismiss": "Dismiss"',
  '"wtp.handoffRemoveWorktree": "Remove worktree"',
  '"wtp.handoffRemoveConfirm": "Permanently delete worktree \\"{name}\\" and its sessions? This cannot be undone."',
  '"wtp.taskModeEnter": "Enter in this session (legacy)"',
  '"wtp.taskModeEnterHint": "Keep the same session and only switch its working directory; DSH still assigns its official workspace to the main worktree"',
  '"wtp.taskModeNewSession": "Start a new session"',
  '"wtp.taskModeNewSessionHint": "Keep this session unchanged and start a blank worktree session without the discussion history"',
]
const ZH_ANCHOR = `"time.ago":\`{t}前\``
const EN_ANCHOR = `"time.ago":\`{t} ago\``
expect(src, ZH_ANCHOR, "zh time.ago")
expect(src, EN_ANCHOR, "en time.ago")
src = src.replace(ZH_ANCHOR, ZH_ANCHOR + ",\n" + ZH_KEYS.map((k) => "\t\t\t" + k).join(",\n"))
src = src.replace(EN_ANCHOR, EN_ANCHOR + ",\n" + EN_KEYS.map((k) => "\t\t\t" + k).join(",\n"))

// ---------------------------------------------------------------------------
// 6+7. plugin-page config + slash commands are appended at the real end of
// apply(ctx) in 0.3.0. After WorkspacePickerFactory the official apply keeps
// going (registerFactory + overlay registrations), so the old anchor there is
// no longer the end of the function. We anchor on the function tail instead.
// ---------------------------------------------------------------------------
const APPLY_END_ANCHOR = "locale:NS},WorkspacePickerFactory)}function activeSessionRefusal("
expect(src, APPLY_END_ANCHOR, "apply ending (WorkspacePickerFactory registration)")
src = src.replace(APPLY_END_ANCHOR, `locale:NS},WorkspacePickerFactory)
			// 插件页的配置入口：落盘位置 + 创建 worktree 后的会话行为；复用 /config API。
			ctx.slots.inject("plugins.bundle.config", () => ctx.slots.register({
				name: "plugins.bundle.config",
				key: "dsh-worktree-panel",
				locale: NS,
				inject: () => ({})
			}, __wtpPluginConfig));
			// Slash 命令（ctx.inputTriggers 存在时）：/wtfix <任务>、/wtfeat <任务>。
			const __wtpInputTriggers = ctx.get("inputTriggers");
			if (__wtpInputTriggers) {
				ctx.effect(() => __wtpInputTriggers.registerSource({
					trigger: "/",
					name: "worktree",
					order: 30,
					candidates: (s, req) => {
						let q = String(req.query || "").toLowerCase();
						if (q.charAt(0) === "/") q = q.slice(1);
						const all = [
							{ name: "wtfix", description: "创建 worktree 修复问题", value: "wtfix" },
							{ name: "wtfeat", description: "创建 worktree 实现功能", value: "wtfeat" }
						];
						return Promise.resolve(q === "" ? all : all.filter((c) => c.name.indexOf(q) >= 0 || q.indexOf(c.name) >= 0));
					},
					onPick: (pick) => {
						const v = pick && pick.candidate && pick.candidate.value;
						if (v === "wtfix") return { text: "创建 worktree 修复：" };
						if (v === "wtfeat") return { text: "创建 worktree 实现：" };
						return void 0;
					},
					matchSpace: (_s, token) => {
						const t = String(token || "").trim();
						if (t === "/wtfix") return { text: "创建 worktree 修复：" };
						if (t === "/wtfeat") return { text: "创建 worktree 实现：" };
						return void 0;
					},
					matchEnter: (_s, line) => {
						const l = String(line || "").trim();
						if (l === "/wtfix" || l.indexOf("/wtfix ") === 0) return { text: "创建 worktree 修复：" };
						if (l === "/wtfeat" || l.indexOf("/wtfeat ") === 0) return { text: "创建 worktree 实现：" };
						return void 0;
					}
				}), "ui-workspace: worktree slash commands");
			}
		}function activeSessionRefusal(`)

// ---------------------------------------------------------------------------
// 8. the subagent-descendant helper moved out of the deleted runtime package.
//
// Patch point 3's injected code calls `indexSubagentDescendants`, which the OLD
// official bundle re-exported from `@deepseek-ai/dsh-client-runtime/client` — a
// package DSH deleted in 0.1.2-alpha. The NEW official bundle defines the same
// helper as a module-local function instead (both bundles have carried the
// implementation all along; only the binding changed).
//
// Without this rewrite the injected code compiles but the identifier does not
// exist at runtime, so rendering the sidebar throws:
//     ReferenceError: _deepseek_ai_dsh_client_runtime_client is not defined
//     slot entry crashed in 'sidebar.workspaces'
// — which leaves the workspace tree EMPTY (only "New Session" renders). It is a
// slot-render crash rather than a load failure, so the GUI still comes up and
// the slash commands still register: easy to miss.
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// 8b. `sessionNode` gained a third parameter in 0.1.5-rc.1.
//
// The official signature is now `sessionNode(s, descendants, pendingInteractions)`
// and the body reads `pendingInteractions.get(s.id)`. Patch point 3/4's injected
// worktree rows called it with two arguments, so `pendingInteractions` was
// `undefined` and rendering a worktree row threw:
//     TypeError: Cannot read properties of undefined (reading 'get')
//     at sessionNode
//     slot entry crashed in 'sidebar.workspaces'
// — which blanks the ENTIRE sidebar, and only on the parent-group-expanded path.
// The calls above now pass the third argument; this guard fails loudly if the
// official signature moves again instead of silently emitting a broken bundle.
// ---------------------------------------------------------------------------
const SESSION_NODE_SIG = "function sessionNode(s,list,statuses,pinned,archived)"
if (!src.includes(SESSION_NODE_SIG)) {
  throw new Error(
    `patch anchor not found: official sessionNode signature is not "${SESSION_NODE_SIG}" — ` +
    `re-check the arguments the injected worktree rows pass to sessionNode()`,
  )
}

const DESCENDANTS_OLD = "_deepseek_ai_dsh_client_runtime_client.indexSubagentDescendants"
const DESCENDANTS_LOCAL = "indexSubagentDescendants"
if (src.includes(DESCENDANTS_OLD)) {
  if (!src.includes(`function ${DESCENDANTS_LOCAL}(`)) {
    throw new Error(
      `patch anchor not found: "${DESCENDANTS_OLD}" is referenced but the bundle defines no local ` +
      `${DESCENDANTS_LOCAL}() to bind it to — the helper moved again; re-check this patch point`,
    )
  }
  src = src.replaceAll(DESCENDANTS_OLD, DESCENDANTS_LOCAL)
}

// ---------------------------------------------------------------------------
// Patch point 6: normalise the subagent count before the `=== 0` guard.
//
// The official row builder stamps `runningSubagentCount` on every node it
// builds. 0.2.0's core ALSO renders sessions through a second path: the ones it
// *retains* for the main view (`retainedBy`, e.g. a session whose worktree is
// gone) arrive carrying the CORE's node shape —
//     { blank, cwd, displayTitle, id, projectionValues, retainedBy, running,
//       title, updatedAt }
// — which has no `runningSubagentCount` field at all.
//
// `undefined === 0` is false, so the guard below fell through and fabricated an
// `{ state: "ongoing" }` status for every such row: a spinner in the sidebar
// plus an "undefined subagents running" screen-reader label. Measured on a real
// home: 31 of 71 rows, exactly those carrying `retainedBy.mainView`.
//
// Normalising to a number makes both node shapes behave — no count, no subagents.
// ---------------------------------------------------------------------------
const SUBAGENT_GUARD_OLD = "const subagents=node.runningSubagentCount===0?void 0:{state:`ongoing`,label:t(node.runningSubagentCount===1?`status.subagentsRunning.one`:`status.subagentsRunning.other`,{n:node.runningSubagentCount})};"
// NOTE: the anchor below starts at `const subagents`, so the original 3-tab
// indent stays in front of this block — the FIRST line must carry no indent,
// every following line carries its own full indent.
const SUBAGENT_GUARD_NEW = "const subagentCount=node.runningSubagentCount??0;const subagents=subagentCount===0?void 0:{state:`ongoing`,label:t(subagentCount===1?`status.subagentsRunning.one`:`status.subagentsRunning.other`,{n:subagentCount})};"
if (!src.includes(SUBAGENT_GUARD_OLD)) {
  throw new Error(
    "patch anchor not found: the official session-status subagent guard is not the expected " +
    "3-line block — re-check this patch point",
  )
}
src = src.replace(SUBAGENT_GUARD_OLD, SUBAGENT_GUARD_NEW)

// ---------------------------------------------------------------------------
// Patch point 7: keep room for the extra sidebar header action.
// This fork adds the "collapse all" button beside the official view-options
// button. The old action row was sized for two controls (60px), so the restored
// "Add workspace" button is laid out but clipped by overflow:hidden. Three
// 28px buttons plus two 4px gaps need 92px; reserve 96px.
// ---------------------------------------------------------------------------
const HEADER_ACTIONS_OLD = ".bhn1Oq_headerActions{opacity:1;visibility:visible;max-width:60px;"
const HEADER_ACTIONS_NEW = ".bhn1Oq_headerActions{opacity:1;visibility:visible;max-width:96px;"
if (!src.includes(HEADER_ACTIONS_OLD)) {
  if (!src.includes(HEADER_ACTIONS_NEW)) {
    throw new Error(
      "patch anchor not found: the sidebar header-actions max-width rule is not the expected 60px block",
    )
  }
} else {
  src = src.replace(HEADER_ACTIONS_OLD, HEADER_ACTIONS_NEW)
}

writeFileSync(OUT, src)
console.log(`built ${OUT} from ${SRC} (${src.length} bytes)`)
