// Render test: mounts the patched official WorkspaceBrowser (captured from the
// slot registration) with react-dom/server, feeding it a realistic
// workspaces/sessions store plus a worktree-tree fixture from the /tree API.
// This exercises the injected nested SessionTree code exactly as the browser
// would — any undefined identifier or bad prop throws here first.
import { createRequire } from "node:module"
import { readFileSync, writeFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"

// Resolve react/react-dom from the plugin's own node_modules (the same tree the
// bundle is developed against) instead of an npx cache that drifts.
const here = dirname(fileURLToPath(import.meta.url))
const cliRequire = createRequire(join(here, "..", "package.json"))
const React = cliRequire("react")
const ReactDOMServer = cliRequire("react-dom/server")
// Use the REAL jsx-runtime: its 3rd argument is the element KEY (React
// 18 createElement's 3rd argument is children — a naive stub corrupts keys
// into text children, which previously made the render "lose" everything).
const jsxRuntime = cliRequire("react/jsx-runtime")
// Real primitives import katex .css at module load (browser-only bundling), so
// render with a stub for every export. The stub is a function component that
// renders its children (so wrapper components like Tooltip keep the content
// under test visible) and doubles as a callable for helpers such as
// relativeTime(). The code under test is OUR injected SessionTree code, not the
// primitives.
// 组件型导出（Tooltip / HoverCard 等）在现代 bundle 里分别用 children 和 anchor
// 承载内容：两者都要透传，否则整行文字被 stub 吃掉，断言会假失败。
const primitivesStubComponent = (props) => {
  if (props && typeof props === "object") {
    if (props.anchor !== undefined) return props.anchor
    if ("children" in props) return props.children
  }
  return "dsh-stub"
}
const primitives = new Proxy(
  {},
  {
    get: (target, prop) => {
      if (prop === Symbol.toStringTag) return "Module"
      return primitivesStubComponent
    },
  },
)

// ---- minimal DOM so module-level CSS injectors don't crash ----
const el = () => ({
  style: {}, dataset: {}, children: [], parentElement: null,
  setAttribute() {}, appendChild(c) { this.children.push(c); return c },
  addEventListener() {}, removeEventListener() {},
  querySelector() { return null }, matches() { return false },
})
const fakeDocument = {
  head: el(), body: el(),
  querySelector: () => null,
  createElement: () => el(),
  getElementById: () => null,
}
const fakeWindow = {
  document: fakeDocument,
  addEventListener() {}, removeEventListener() {}, confirm: () => true,
  setTimeout, clearTimeout,
  __wtpInitialTree: null, // seeded below once the fixture exists
  __ModuleLoader__: {
    load: ({ id, factory }) => {
      if (id !== "dsh-worktree-panel") throw new Error("unexpected id " + id)
      factoryRef = factory
    },
  },
}
let factoryRef

const code = readFileSync(join(here, "..", "lib", "client.js"), "utf8")
new Function("window", "document", code)(fakeWindow, fakeDocument)
if (!factoryRef) throw new Error("no factory")

const mod = factoryRef((name) => {
  if (name === "react") return React
  if (name === "react/jsx-runtime") return jsxRuntime
  if (name === "@deepseek-ai/dsh-client-store") {
    // 0.2.1 起官方 bundle 从 dsh-client-store 拿 store 工厂（0.2.0 走的是
    // dsh-client-runtime/client）；这里给一个最小实现，渲染只需要快照读取。
    const createSnapshotStore = (initial) => {
      let value = initial
      return {
        getSnapshot: () => value,
        set: (next) => { value = typeof next === "function" ? next(value) : next },
        subscribe: () => () => {},
      }
    }
    const defineStore = (spec) => {
      const create = () => {
        const state = spec.init ? spec.init({}) : {}
        const actions = {}
        for (const [key, fn] of Object.entries(spec.actions ?? {})) actions[key] = (...args) => fn(state, ...args)
        return { state, actions, getSnapshot: () => state, set: () => {}, subscribe: () => () => {} }
      }
      const empty = () => ({})
      return { ...spec, create, getSnapshot: empty, subscribe: () => () => {} }
    }
    return { createSnapshotStore, defineStore }
  }
  if (name === "@deepseek-ai/cordis") return { Service: class Service { constructor(ctx) { this.ctx = ctx } } }
  if (name === "@deepseek-ai/dsh-client-runtime/client") {
    return {
      defineStore: (s) => ({ ...s }),
      indexSubagentDescendants: () => new Map(),
      abbreviateHomePath: (p) => p,
    }
  }
  if (name === "@deepseek-ai/dsh-client-ui-primitives" || name === "@deepseek-ai/dsh-client-ui-primitives/client") return primitives
  throw new Error("unexpected require: " + name)
})

// capture the registered components
const registered = {}
const ctx = {
  remote: { directoryPicker: {} },
  remoteAccess: { source: () => ({ getSnapshot: () => false, subscribe: () => () => {} }) },
  uiSession: { sessionStatus: { getSnapshot: () => new Map(), subscribe: () => () => {} } },
  on: () => () => {},
  emit: () => {},
  contextMenus: { register: () => () => {} },
  shortcuts: { catalog: () => [] },
  slots: undefined,
  get: (name) => {
    if (name === "connection") return { hostDescription: "test-host" }
    if (name === "sessions") return ctx.sessions
    if (name === "workspaces") return ctx.workspaces
    return undefined
  },
  locale: { register: () => {}, bind: () => (key) => key, subscribe: () => () => {} },
  sessions: { search: async () => ({ ok: true, value: { items: [] } }), searchResultLimit: 50, binding: () => undefined },
  workspaces: {},
  slots: {
    entries: () => [], subscribe: () => () => {},
    inject: (name, cb) => { registered[name] = cb() },
    register: (opts, Component) => ({ opts, Component }),
    provideRoot: () => {},
    registerFactory: () => {},
    subscribe: () => () => {},
  },
  effect: () => () => {},
}
const recentViewLimit = { getSnapshot: () => 30, subscribe: () => () => {} }
mod.apply(ctx, { recentViewLimit })
const WorkspaceBrowser = registered["sidebar.workspaces"]?.Component
if (!WorkspaceBrowser) throw new Error("WorkspaceBrowser not captured")

// ---- store fixtures ----
const now = Date.now()
const sess = (id, title, extra = {}) => ({ id, title, displayTitle: title, updatedAt: now - 1000, completed: true, running: false, blank: false, retainedBy: { mainView: 1 }, runningSubagentCount: 0, projectionValues: {}, ...extra })
const byId = {
  s1: sess("s1", "主树上的会话"),
  s2: sess("s2", "feature-01 里的会话", { running: true }),
  s3: sess("s3", "feature-01 里另一个会话"),
  s4: sess("s4", "已进入分支的会话"),
  s5: sess("s5", "已归档的原会话"),
  s6: sess("s6", "旧 worktree 已归档会话"),
}
const sessionsState = {
  phase: "ready",
  current: "s1",
  ids: ["s1", "s2", "s3", "s4", "s5", "s6"],
  byId,
  projectionsBySession: {},
}
const workspacesState = {
  phase: "ready",
  items: [
    // 官方工作区成员关系仍记录在会话最初所在的主工作区；切换 cwd 后
    // /tree 将 s4 归入分支。主工作树只能显示一次，不能同时兜底再显示。
    { workspaceId: "ws-main", title: "myapp", createdAt: now, sessionIds: ["s1", "s4", "s5"] },
    { workspaceId: "ws-feature", title: "myapp/feature-01", createdAt: now, sessionIds: ["s2", "s3"] },
    // 「临时会话」默认目标：标题是 chat 的工作区（可在设置中选择其他工作区）。
    { workspaceId: "ws-chat", title: "chat", path: "/Users/you/lab/chat", createdAt: now, sessionIds: [] },
    { workspaceId: "ws-notes", title: "notes", path: "/Users/you/lab/notes", createdAt: now, sessionIds: [] },
  ],
  archivedSessionIds: ["s5", "s6"],
}
const viewState = {
  groupBy: "workspace",
  orderBy: "updated",
  groupExpansion: { "ws-main": true, "ws-feature": true },
  sessionOrderByAccount: {},
  sessionUpdatedAtByAccount: {},
}

// fetch mock returning the worktree topology
const treeFixture = {
  root: "/Users/you/orca/workspaces",
  repos: [
    {
      name: "myapp",
      path: "/wt/myapp/main",
      branch: "main",
      dirty: 0,
      ahead: 0,
      behind: 0,
      branches: ["main", "feature-01", "feature-02"],
      worktrees: [
        {
          name: "feature-01",
          path: "/wt/myapp/feature-01",
          branch: "feature-01",
          dirty: 2,
          ahead: 1,
          behind: 0,
          upstream: "tracking",
          workspaceId: "ws-feature",
          sessions: [{ id: "s2" }, { id: "s3" }, { id: "s4" }, { id: "s6" }],
        },
      ],
      sessions: [{ id: "s5" }],
      archivedWorktrees: [{ id: "archived-1", repo: "myapp", branch: "old/test", path: "/wt/myapp/old-test", archivedAt: "2026-12-29T10:00:00.000Z", sessions: [{ id: "s5", title: "已归档的原会话" }] }],
      workspaceId: "ws-main",
    },
  ],
  handoffs: [{ parentSessionId: "s1", sessionId: "s4", status: "started", branch: "feature-01", repo: "myapp", task: "完成迁移" }],
  workspaces: [],
}
globalThis.fetch = async () => ({ ok: true, json: async () => treeFixture })
fakeWindow.__wtpInitialTree = treeFixture
globalThis.window = fakeWindow
globalThis.document = fakeDocument

// ---- hooks ----
const selectorHook = (state) => (selector) => selector(state)
const useStore = selectorHook(viewState)
const useWorkspaces = (selector) => selector(workspacesState)
const useSessions = (selector) => selector(sessionsState)
const useDirectoryFlow = (selector) => selector(false)
const useHostInfo = (selector) => selector({ home: undefined })
const useShortcuts = (selector) => selector([])
const useWorkspaceShortcuts = (selector) => selector({ searchRequest: 0, addRequested: false, directoryBusy: false, renameTarget: null })
const usePanelInfo = (selector) => selector({ activePanelId: null })
const useSessionStatus = (selector) => selector(new Map())

const actions = {
  retainAccountKeys: () => {},
  setGroupBy: () => {}, setOrderBy: () => {}, setGroupExpanded: () => {},
  syncSessionOrderAccount: () => {}, setSessionOrder: () => {},
}
const t = (key, params) => {
  const zh = {
    "wtp.main": "主工作树",
    "wtp.currentBranch": "当前分支",
    "wtp.dirty": "有改动",
    "wtp.clean": "干净",
    "wtp.pickerOpen": "＋ 分支 → 创建 worktree",
    "wtp.pickerClose": "－ 收起分支列表",
    "wtp.open": "打开",
    "wtp.collapse": "收起",
    "wtp.newSession": "+ 新会话",
    "wtp.noPendingBranches": "所有分支都已有 worktree",
    "wtp.newBranchPlaceholder": "新分支名（创建分支并开 worktree）",
    "wtp.createWorktree": "为此分支创建 worktree",
    "wtp.removeWorktree": "删除该 worktree",
    "wtp.removeConfirm": "确定删除 worktree「{name}」？未提交的改动会丢失。",
    "wtp.failed": "操作失败：{msg}",
    "group.ungrouped": "未分组",
    "empty.none": "暂无会话",
    "section.sessions": "会话",
    "section.workspaces": "工作区",
    "sessions.expand": "展开其余 {n} 个会话",
    "sessions.collapse": "收起",
    "wtp.quickSession": "临时会话",
    "wtp.quickSessionTooltip": "在临时会话工作区新建会话",
    "wtp.quickSessionMissing": "未找到临时会话工作区（默认 chat，可在设置中选择）",
    "wtp.handoffDone": "已交接完成",
    "wtp.handoffFromParent": "原讨论会话 · 已转入 worktree",
    "wtp.handoffOpenChild": "打开实施会话",
    "wtp.archivedWorktrees": "已归档 worktrees ({n})",
    "wtp.archiveRestore": "恢复 worktree",
    "toast.archivedNotOpenable": "已归档对话暂时无法查看，请取消归档后查看",
  }
  if (params) return (zh[key] ?? key) + ":" + JSON.stringify(params)
  return zh[key] ?? key
}

// SessionTree needs `useSessions` as a hook returning the full state via selector
const props = {
  wide: true,
  expandSidebar: () => {},
  useSectionScroller: () => ({ bindScrollerRef: () => () => {} }),
  useSessions,
  useSessionStatus,
  useSessionAccess: () => true,
  useWorkspaceAccess: () => true,
  usePanelInfo,
  useWorkspaces,
  useStore,
  useWorkspaceActionRequest: (selector) => selector(null),
  settleWorkspaceAction: () => {},
  actions,
  startSession: () => {},
  open: () => {},
  renameSession: async () => {},
  forkSession: () => {},
  renameWorkspace: async () => {},
  deleteWorkspace: async () => {},
  insertWorkspaceBefore: async () => {},
  archiveSession: async () => {},
  insertSessionBefore: async () => {},
  createWorkspace: async () => ({}),
  searchSessions: async () => ({ items: [] }),
  searchResultLimit: 50,
  useDirectoryFlow,
  useHostInfo,
  useShortcuts,
  useWorkspaceShortcuts,
  requestSessionRename: () => {},
  notifyArchivedNotOpenable: () => {},
  unarchiveSession: async () => {},
  requestSearch: () => {},
  requestAddWorkspace: () => {},
  closeAddWorkspace: () => {},
  setDirectoryBusy: () => {},
  renderSlot: () => null,
  renderFactorySlot: () => null,
  useContextMenuOpener: (selector) => selector(""),
  useContextMenu: () => ({ getTriggerProps: () => ({}) }),
  t,
}

// SessionTree actually receives useSessions/useWorkspaces/useStore/useDirectoryFlow
// as slot-provided hooks — but the WorkspaceBrowser component signature we read
// destructures exactly these; render and catch any runtime error.
let html = ""
try {
  html = ReactDOMServer.renderToString(React.createElement(WorkspaceBrowser, props))
} catch (err) {
  console.error("RENDER FAILED:", err && err.stack ? err.stack : err)
  process.exit(1)
}
writeFileSync("/tmp/wtp-full.html", html)
const htmlShowArchived = ReactDOMServer.renderToString(
  React.createElement(WorkspaceBrowser, {
    ...props,
    useStore: (selector) => selector({ ...viewState, archivedFilter: "show" }),
  }),
)
const configuredFixture = { ...treeFixture, quickSessionWorkspaceId: "ws-notes" }
fakeWindow.__wtpInitialTree = configuredFixture
const htmlConfiguredQuick = ReactDOMServer.renderToString(React.createElement(WorkspaceBrowser, props))
fakeWindow.__wtpInitialTree = treeFixture

// 目标缺失：没有 chat 工作区时入口必须是置灰态（aria-disabled），
// 且绝不能变成「在最近的工作区开会话」。
const noMiscState = { ...workspacesState, items: workspacesState.items.filter((workspace) => workspace.title !== "chat") }
let htmlNoMisc = ""
try {
  htmlNoMisc = ReactDOMServer.renderToString(
    React.createElement(WorkspaceBrowser, { ...props, useWorkspaces: (selector) => selector(noMiscState) }),
  )
} catch (err) {
  console.error("RENDER FAILED (no misc):", err && err.stack ? err.stack : err)
  process.exit(1)
}

const checks = [
  ["nested worktree row", html.includes("feature-01")],
  ["worktree dirty status text", html.includes("有改动") || html.includes("Modified")],
  ["main worktree row", html.includes("主工作树") || html.includes("Main worktree")],
  ["main session under main worktree", html.includes("主树上的会话")],
  ["nested session under worktree", html.includes("feature-01 里的会话")],
  ["session moved to branch shown once", (html.match(/data-row-key="session:s4"/g) || []).length === 1],
  ["moved session shown under branch, not main", html.indexOf('data-row-key="session:s4"') > html.indexOf('data-wtp-key="myapp/feature-01"')],
  ["handed-off planning session keeps original title", html.includes("主树上的会话") && !html.includes("主树上的会话 · 已交接")],
  ["handoff child keeps original title", html.includes("已进入分支的会话") && !html.includes("已进入分支的会话 · 实施")],
  ["archived main session hidden by default", !html.includes("已归档的原会话")],
  ["show archived reveals main worktree session", htmlShowArchived.includes("已归档的原会话")],
  ["show archived reveals old worktree session", htmlShowArchived.includes("旧 worktree 已归档会话")],
  ["archived worktree session hidden by default", !html.includes("旧 worktree 已归档会话")],
  ["archived worktree session is marked/dimmed", htmlShowArchived.includes('aria-description="已归档对话暂时无法查看，请取消归档后查看"')],
  ["archived worktrees collapsible section with count", html.includes("已归档 worktrees") && html.includes('aria-expanded="false"')],
  ["session row has far-right delete action", html.includes("dsh-wtp-session-delete")],
  ["handoff status card is rendered", html.includes("dsh-wtp-handoff-card") && html.includes("已交接完成") && html.includes("打开实施会话")],
  ["worktree row plus button", (html.match(/<button[^>]*class="dsh-wtp-icon-btn"/g) || []).length >= 2],
  ["no duplicate new-session row", !/>\+ 新会话</.test(html)],
  ["dialog closed by default", !html.includes("创建分支") && !html.includes("Create branch")],
  ["quick session row rendered", html.includes('class="dsh-wtp-quick-session"')],
  ["quick session uses configured workspace tooltip", html.includes("在临时会话工作区新建会话")],
  ["quick session default hint is chat", /dsh-wtp-quick-session-hint[^>]*>chat</.test(html)],
  ["quick session configured workspace overrides chat", /dsh-wtp-quick-session-hint[^>]*>notes</.test(htmlConfiguredQuick)],
  ["quick session resolved a workspace", !html.includes("dsh-wtp-quick-session-missing")],
  ["quick session missing state", htmlNoMisc.includes("dsh-wtp-quick-session-missing") && htmlNoMisc.includes('aria-disabled="true"')],
  ["quick session missing tooltip", htmlNoMisc.includes("未找到临时会话工作区")],
]
let failed = 0
if (process.env.DUMP_HTML) console.log("--- html head ---\n" + html.slice(0, 2000) + "\n---")
for (const [name, ok] of checks) {
  console.log((ok ? "ok  " : "FAIL") + " " + name)
  if (!ok) failed++
}
if (failed) process.exit(1)
console.log("render test OK: patched WorkspaceBrowser rendered with nested worktree dimension")
