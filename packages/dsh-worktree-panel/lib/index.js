// dsh-worktree-panel — host half.
// The official workspace/session browser (ui-workspace) is disabled in
// cordis.patch.yml; this plugin's client half (generated from that exact
// component by lib/build.mjs) owns the sidebar slot and adds the
// project -> worktree dimension while preserving every official interaction.
// This host half serves the worktree topology: real git worktrees at
// <worktreeRoot>/<repoName>/<branch>/, registered as DSH workspaces, plus a
// per-directory session map so the tree can render 项目 → worktree → 会话.
// Node builtins only; no runtime dependencies.
import { execFile } from "node:child_process"
import { promisify } from "node:util"
import { existsSync, statSync } from "node:fs"
import { mkdir, readFile, writeFile, readdir, realpath, rename } from "node:fs/promises"
import { join, basename, dirname, isAbsolute } from "node:path"
import { homedir } from "node:os"
import { randomUUID } from "node:crypto"
import { defineTool } from "@deepseek-ai/dsh-tools"
import { SessionId } from "@deepseek-ai/dsh-session"
import { installModelSelection } from "@deepseek-ai/dsh-agent"
import { createUserMessage } from "@deepseek-ai/dsh-llm"

const execFileAsync = promisify(execFile)
const MANIFEST_PATH = join(process.env.DSH_HOME || join(homedir(), ".dsh"), "worktree-panel.json")
const GROUPS_PATH = join(process.env.DSH_HOME || join(homedir(), ".dsh"), "worktree-panel-groups.json")
const HANDOFFS_PATH = join(process.env.DSH_HOME || join(homedir(), ".dsh"), "worktree-panel-handoffs.json")
/** Chrome-like group palette; the file stores the key, the client renders the hex. */
const GROUP_COLORS = ["grey", "blue", "red", "yellow", "green", "pink", "purple", "cyan"]
const API_PREFIX = "/api/dsh-worktree"
const SECTION_ORDER = 210

const inject = ["webServer", "sessions", "workspaceRegistry", "systemPrompt", "sessionQuery", "tools", "agents", "workingDirectory", "sessionTitle"]

const GUIDANCE = "本机已安装 dsh-worktree-panel 插件（DSH Web GUI 的 worktree 分支管理面板）：为 git 项目增加 worktree 维度——项目组内展示主工作树与各分支 worktree，可创建/删除 worktree、切换主分支。worktree 默认存于 <项目>/.dsh/workspaces/，可在设置中改为全局路径。用户提到「worktree 面板 / 分支管理」时即指本插件。"

const TOOL_GUIDANCE = "当用户要求「创建 worktree 并修复/实现 xxx」或在某个项目里隔离地做改动时，用 worktree_task 工具：它为该项目创建分支和 git worktree，并把目录注册为工作区。创建前会自动 fetch/prune 相关远端，新分支默认基于该基准分支最新的远端跟踪提交（不会强行改主工作树的本地分支）；已有分支在可快进时会先快进。默认（worktreeTaskMode=fork）是带上下文的交接：可以在当前工作树先讨论需求，在对话中确定分支名后再调用；它会在本轮结束后自动从当前讨论会话 fork 一个继承已完成轮次历史的新会话，把子会话的初始目录设为目标 worktree、归到新 worktree 工作区并自动注入 task 开始实施，原会话留在原工作区作为讨论记录。因此调用后请正常结束本轮，不要继续在当前会话实施，不要再调用 worktree_session/worktree_task，也不要用 workingDirectory.set 假装迁移同一会话。插件设置 worktreeTaskMode=enter-current 是兼容模式，只把同一会话的当前工作目录切到 worktree（官方工作区仍属于主工作树）；worktreeTaskMode=new-session 只新建空白会话，不继承讨论上下文。项目名用 worktree 面板里的项目名。\n\nFork 模式创建前必须在对话中确认分支名：必须显式传 branch，不允许静默自动生成。contextMode 可选：full（默认，完整继承已完成上下文）、summary（只带最近对话摘录，节省上下文）、blank（新空白实施会话）。交接状态卡会展示等待/创建/失败并允许重试；失败不会重复创建分支。旧的 enter-current 会话如果要修正官方工作区归属，用 worktree_convert_session（可选 sessionId，默认当前会话；可带 task/contextMode）：保留原会话作为讨论记录，本轮结束后 fork 新实施会话绑定正确的 worktree 工作区。\n\n已有工作区自动派单：当用户明确要求「根据需求自动找工作区/worktree 并新建会话」「继续某个需求」或「在某项目/需求下另起会话」时，先调用 worktree_list（已明确项目时传 repo 过滤），根据项目名、主工作树/分支名、已有会话标题和任务描述判断归属，再调用 worktree_session({ path, task })。path 必须原样取自列表结果，不要拼接或猜测。已有会话只用于判断归属，不要复用；worktree_session 总会在目标目录新建会话并后台开始任务，且不会创建分支或 worktree。若用户明确要求「在已有 session 上继续」「续聊某个会话」，改用 worktree_session_continue({ sessionId, task })：sessionId 必须原样取自 worktree_list，工具只向原会话追加任务；运行中排为后续轮次，空闲则立即开始，已持久化的冷会话先 resume 再继续，绝不新建会话。只有一个高置信匹配时才自动派发；多个候选或无法确定时，列出项目/分支/目录请用户选择，不要猜。只能唯一确定项目、没有对应分支 worktree 且用户未要求隔离新分支时，可派到该项目主工作树。\n\n分支命名规则（worktree_task 的 branch 参数）：修复类 → fix/<英文连字符（kebab）命名>；功能类 → feature/<英文连字符（kebab）命名>。请根据用户描述自动生成简短英文小写、用连字符连接的（kebab-case）分支名，例如「修复登录页偶发崩溃」→ fix/login-page-crash、「实现导出 PDF」→ feature/export-pdf。若用户已明确给出分支名就沿用；fork 模式缺 branch 时必须先向用户确认，不能静默生成；兼容模式才自动生成。\n\n删除 worktree：用 worktree_remove（参数 repo、branch，可选 force）。它删除对应分支的 git worktree 并 prune、按需注销其工作区；该目录有会话正在运行且未传 force 会被拒绝。完成一次需求建议用面板行上的 ✓ 或 worktree_remove 前先确认已合并状态、归档会话和分支保留选择。"

// ---------------------------------------------------------------------------
// git helpers
// ---------------------------------------------------------------------------
// Node 用裸命令名 "git" spawn 时会对整个 PATH 顺序 stat/readdir 来定位可执行文件；
// 本机 PATH 有 30+ 条（Android SDK / flutter / orbstack / cryptex…），实测每次 spawn
// 120ms，而用绝对路径只要 13ms。解析一次并缓存（一次 PATH 扫描），之后每次 execFile
// 都直接 execve 绝对路径。main 分支本来有这段优化，adapt 重写时丢失了。
let GIT = null
function resolveGitPath() {
  const dirs = String(process.env.PATH ?? "").split(":")
  for (const dir of dirs) {
    if (!dir) continue
    const candidate = join(dir, "git")
    try {
      if (statSync(candidate).isFile()) {
        GIT = candidate
        return candidate
      }
    } catch {
      // 该目录下没有 git，继续查下一项
    }
  }
  GIT = "git" // 兜底：PATH 解析不到 git 时沿用裸名（保持旧行为）
  return GIT
}

// ---------------------------------------------------------------------------
// git 读结果缓存（移植自上游 main 的 11d2620）
//
// /tree 每 5s 重建一次，而一次 buildTree 会跑上百次 git 子进程（本机约 150ms/spawn）。
// 用 30s 短 TTL 缓存「只读查询」的结果，避免每次重建都重复拖 git。
//
// 安全性：
//   · 只缓存只读子命令（白名单），mutation 一律不缓存并清空缓存；
//   · 任何 mutation 走 invalidateGitCaches() 显式失效；
//   · TTL 兜底捕获 git 的旁路变更（外部改了仓库）。
// ---------------------------------------------------------------------------
const GIT_CACHE_TTL_MS = 30000
/** key -> { value, expiresAt } */
const gitCache = new Map()

/**
 * 只读、可安全缓存的 git 调用判定。
 *
 * 注意 `worktree` 既有只读（list）也有写（add/prune/move），
 * `branch`/`remote`/`config` 同理，所以必须按「子命令 + 二级参数」精确判断，
 * 不能只看第一个 token——否则会把写操作也缓存住，导致界面状态不刷新。
 */
function isCacheableGitCall(args) {
  const [sub, sub2] = args
  if (typeof sub !== "string") return false
  switch (sub) {
    case "rev-parse":
    case "rev-list":
    case "for-each-ref":
    case "symbolic-ref":
    case "status":
    case "log":
    case "show":
    case "diff":
      return true
    case "worktree":
      // 只有 list 是只读；add/remove/prune/move/lock/unlock 都会改仓库。
      return sub2 === "list"
    case "branch":
      // 无参数或 --list/-a/-v 是列举；-d/-D/-m/-M 是修改。
      return sub2 === undefined || sub2 === "--list" || sub2 === "-a" || sub2 === "-v"
    case "remote":
      return sub2 === undefined || sub2 === "-v" || sub2 === "show"
    default:
      return false
  }
}

function gitCacheKey(args, cwd) {
  return cwd + "\u0000" + args.join("\u0001")
}

function gitCacheGet(key) {
  const entry = gitCache.get(key)
  if (entry === undefined) return undefined
  if (entry.expiresAt > Date.now()) return entry.value
  gitCache.delete(key)
  return undefined
}

function gitCacheSet(key, value) {
  gitCache.set(key, { value, expiresAt: Date.now() + GIT_CACHE_TTL_MS })
}

/** 清空 git 缓存（mutation 后必须调用）。 */
function invalidateGitCaches() {
  gitCache.clear()
}

async function git(args, cwd, timeoutMs = 30000) {
  // 只读调用走缓存；写操作一律直通，并在成功后清空缓存。
  const cacheable = isCacheableGitCall(args)
  let key
  if (cacheable) {
    key = gitCacheKey(args, cwd)
    const hit = gitCacheGet(key)
    if (hit !== undefined) return hit
  }

  try {
    const { stdout } = await execFileAsync(GIT ?? (GIT = resolveGitPath()), args, {
      cwd,
      timeout: timeoutMs,
      maxBuffer: 8 * 1024 * 1024,
    })
    const value = { ok: true, out: String(stdout).trim() }
    if (cacheable) gitCacheSet(key, value)
    // 写操作成功后，之前缓存的读结果全部作废（哪怕 git 没报错也可能改了状态）。
    else invalidateGitCaches()
    return value
  } catch (error) {
    const detail = (error.stderr ? String(error.stderr) : String(error.message ?? error)).trim()
    const value = { ok: false, error: detail }
    // 失败也缓存：非 git 目录会被反复探测，缓存失败可避免重复 spawn。
    if (cacheable) gitCacheSet(key, value)
    else invalidateGitCaches()
    return value
  }
}

/** Main repo root of a checkout (main tree or linked worktree), or null. */
async function gitCommonRoot(path) {
  const r = await git(["rev-parse", "--path-format=absolute", "--git-common-dir"], path)
  if (!r.ok) return null
  const common = r.out
  return common.endsWith(".git") ? dirname(common) : common
}

async function canonical(path) {
  try {
    return await realpath(path)
  } catch {
    return path
  }
}

async function listBranches(repoRoot) {
  const r = await git(["for-each-ref", "refs/heads", "--format=%(refname:short)"], repoRoot)
  if (!r.ok) return []
  return r.out.split("\n").filter(Boolean)
}

/** All linked worktrees of a repo via `git worktree list --porcelain` —
 *  covers BOTH the orca layout (<root>/<project>/<branch>) and git's own
 *  relative worktrees (<repo>/.worktrees/<branch>). Broken/orphaned worktree
 *  checkouts are not registered by git and are skipped automatically. */
async function listWorktrees(repoRoot) {
  const r = await git(["worktree", "list", "--porcelain"], repoRoot)
  if (!r.ok) return []
  const result = []
  let cur = null
  for (const line of r.out.split("\n")) {
    if (line.startsWith("worktree ")) {
      if (cur !== null) result.push(cur)
      cur = { path: line.slice("worktree ".length) }
    } else if (line.startsWith("branch ") && cur !== null) {
      cur.branch = line.slice("branch ".length).replace(/^refs\/heads\//, "")
    } else if (line === "detached" && cur !== null) {
      cur.detached = true
    }
  }
  if (cur !== null) result.push(cur)
  return result.filter((w) => w.path !== repoRoot)
}

async function currentBranchRef(repoRoot) {
  const r = await git(["symbolic-ref", "-q", "--short", "HEAD"], repoRoot)
  if (r.ok && r.out) return { branch: r.out, detached: false }
  const h = await git(["rev-parse", "--short", "HEAD"], repoRoot)
  return h.ok ? { branch: `(detached ${h.out})`, detached: true } : { branch: "unknown", detached: false }
}

/** Names of configured remotes (for fetch-before-create resolution). */
async function listRemotes(repoRoot) {
  const r = await git(["remote"], repoRoot)
  if (!r.ok) return []
  return r.out.split("\n").map((name) => name.trim()).filter(Boolean)
}

/** Find the remote named by a local/remote-tracking ref (longest match wins). */
function remoteOfRef(remotes, ref) {
  let best = null
  for (const remote of remotes) {
    if (ref === remote || ref.startsWith(remote + "/")) {
      if (best === null || remote.length > best.length) best = remote
    }
  }
  return best
}

/** `main@{upstream}` → `origin/main`, or null when the branch has no upstream. */
async function upstreamOf(repoRoot, ref) {
  if (!ref || ref === "HEAD") return null
  const r = await git(["rev-parse", "--abbrev-ref", "--symbolic-full-name", `${ref}@{upstream}`], repoRoot)
  if (!r.ok) return null
  const upstream = r.out.trim()
  return upstream && upstream !== ref && upstream !== "HEAD" ? upstream : null
}

/**
 * Fetch the remote that owns the requested base and return the freshest ref
 * a new branch should start from.
 *
 * - explicit `origin/main` style ref: fetched and used as-is
 * - local branch (or default current branch) with upstream: use its fetched upstream
 * - local branch without upstream: use `<defaultRemote>/<branch>` if that exists
 * - otherwise: local HEAD / explicit ref
 *
 * We never fast-forward or checkout the user's existing main working tree; this
 * only refreshes remote-tracking refs and builds the new branch from them.
 */
async function prepareNewBranchBase(repoRoot, requestedBase) {
  const base = typeof requestedBase === "string" ? requestedBase.trim() : ""
  const remotes = await listRemotes(repoRoot)
  const current = base === "" ? await currentBranchRef(repoRoot) : null
  const localBase = base !== "" ? base : (current && !current.detached ? current.branch : "")
  let upstream = localBase ? await upstreamOf(repoRoot, localBase) : null
  if (upstream && !remoteOfRef(remotes, upstream)) upstream = null
  if (remotes.length === 0) {
    return { baseRef: upstream || (base || "HEAD"), fetchedRemote: null }
  }
  let remote = upstream ? remoteOfRef(remotes, upstream) : null
  if (remote === null && base !== "") remote = remoteOfRef(remotes, base)
  if (remote === null) remote = remotes.includes("origin") ? "origin" : remotes[0]
  const fetched = await git(["fetch", "--prune", remote], repoRoot, 120000)
  if (!fetched.ok) throw new Error(`拉取远端 ${remote} 失败：${fetched.error}`)
  let baseRef = upstream || (base !== "" ? base : "HEAD")
  // An explicit local branch (or the current branch) may not have an upstream
  // configured yet; if <remote>/<branch> exists after fetch, it is still the
  // best interpretation of "pull that branch before creating".
  if (!upstream && localBase && localBase !== "HEAD") {
    const isLocalBranch = (await git(["rev-parse", "--verify", "--quiet", `refs/heads/${localBase}`], repoRoot)).ok
    if (isLocalBranch) {
      const candidate = `${remote}/${localBase}`
      const hasCandidate = (await git(["rev-parse", "--verify", "--quiet", `refs/remotes/${candidate}`], repoRoot)).ok
      if (hasCandidate) baseRef = candidate
    }
  }
  return { baseRef, fetchedRemote: remote }
}

/**
 * Fetch an existing worktree branch's upstream and fast-forward the local
 * branch when that is lossless (local is an ancestor of upstream). Diverged
 * branches keep their local commits; the later worktree-add will fail if the
 * branch is already checked out somewhere else, exactly as before.
 */
async function refreshExistingBranch(repoRoot, branch) {
  const remotes = await listRemotes(repoRoot)
  if (remotes.length === 0) return { updated: false, fetchedRemote: null }
  const upstream = await upstreamOf(repoRoot, branch)
  const remote = upstream ? remoteOfRef(remotes, upstream) : null
  if (!upstream || !remote) return { updated: false, fetchedRemote: null }
  const fetched = await git(["fetch", "--prune", remote], repoRoot, 120000)
  if (!fetched.ok) throw new Error(`拉取远端 ${remote} 失败：${fetched.error}`)
  const local = `refs/heads/${branch}`
  const ancestor = await git(["merge-base", "--is-ancestor", local, upstream], repoRoot)
  if (!ancestor.ok) return { updated: false, fetchedRemote: remote }
  const localTip = await git(["rev-parse", local], repoRoot)
  const remoteTip = await git(["rev-parse", upstream], repoRoot)
  if (localTip.ok && remoteTip.ok && localTip.out === remoteTip.out) {
    return { updated: false, fetchedRemote: remote }
  }
  const advanced = await git(["branch", "-f", branch, upstream], repoRoot)
  return { updated: advanced.ok, fetchedRemote: remote }
}

/** Directory creation time as an ISO string, for the worktree hover card.
 *  Prefers the filesystem birth time and falls back to mtime on filesystems
 *  that do not record one; null when the path cannot be stat'ed. */
function createdAtOf(path) {
  try {
    const st = statSync(path)
    const ms = st.birthtimeMs > 0 ? st.birthtimeMs : st.mtimeMs
    return Number.isFinite(ms) ? new Date(ms).toISOString() : null
  } catch {
    return null
  }
}

/** Dirty file count plus ahead/behind parsed from `git status -sb --porcelain`. */
async function porcelainState(path) {
  const r = await git(["status", "--porcelain", "-b"], path)
  if (!r.ok) return { dirty: null, ahead: null, behind: null, upstream: null }
  const lines = r.out.split("\n").filter(Boolean)
  const head = lines[0] ?? ""
  const dirty = Math.max(0, lines.length - 1)
  let ahead = null
  let behind = null
  let upstream = null
  if (head.includes("...")) {
    upstream = "tracking"
    const m = head.match(/\[(ahead (\d+))?(, )?(behind (\d+))?|\[gone\]/)
    if (head.includes("[gone]")) {
      upstream = "gone"
    } else if (m) {
      ahead = m[2] ? Number(m[2]) : 0
      behind = m[5] ? Number(m[5]) : 0
    }
  }
  return { dirty, ahead, behind, upstream }
}

// ---------------------------------------------------------------------------
// manifest (durable repo list + worktree location config)
// ---------------------------------------------------------------------------
function defaultManifest() {
  return {
    version: 1,
    root: join(homedir(), "orca", "workspaces"), // 兼容旧布局；worktreeRoot 为空时不再使用
    // 空 = 项目内 .dsh/workspaces；绝对路径 = 全局 <root>/<项目>/<分支>；
    // SIBLING_SENTINEL = 主工作树同级 <项目父目录>/<项目名>-<分支>
    worktreeRoot: "",
    // fork（默认）= 本轮结束后从当前讨论会话 fork 到新 worktree 继续实施；
    // enter-current = 兼容旧行为，同一会话只切工作目录；
    // new-session = 保留旧行为，在新 worktree 中另开空白会话。
    worktreeTaskMode: "fork",
    repos: [],
  }
}

const WORKTREE_TASK_MODES = ["fork", "enter-current", "new-session"]

/** 读取稳定的 worktree 创建模式；旧 manifest 缺字段时使用带上下文的 fork 交接。 */
function worktreeTaskModeOf(manifest) {
  return WORKTREE_TASK_MODES.includes(manifest?.worktreeTaskMode) ? manifest.worktreeTaskMode : "fork"
}

/**
 * sibling 模式的哨兵值。因为空串已表示「项目内 .dsh/workspaces」、且绝对路径
 * 已表示「全局布局」，同级布局需要一个不会与真实路径冲突的独立取值。
 */
const SIBLING_SENTINEL = "@sibling"

/** 该 worktreeRoot 取值是否表示 sibling（同级）模式。 */
function isSiblingRoot(root) {
  return typeof root === "string" && root.trim().toLowerCase() === SIBLING_SENTINEL
}

/**
 * worktree 落盘基准目录：
 * - worktreeRoot 为空 → `<项目主仓库>/.dsh/workspaces`（项目内，默认）
 * - worktreeRoot 为绝对路径 → `<worktreeRoot>/<项目名>`（全局布局）
 * - worktreeRoot 为 `@sibling` → `<项目父目录>/<项目名>-<分支>`（同级布局）
 *
 * 同级布局下分支名直接拼在 base 后面会变成 `<项目名>-feature/xxx` 再套一层目录，
 * 所以这里把 `/` 换成 `-`，让「目录名」与「分支名」保持可读的一一对应。
 */
function worktreeBase(manifest, repo) {
  const root = manifest.worktreeRoot
  // sibling 模式没有统一的基准目录：每个分支一个同名同级目录（见 worktreePathFor）。
  // 这里返回主仓库路径仅作为「分流锚点」，调用方必须用 isSiblingRoot() 提前分流，
  // 真正 sibling 目录的判定由 worktreePathFor / siblingDirName 承担。
  if (isSiblingRoot(root)) {
    return repo.path
  }
  if (typeof root === "string" && root.trim() !== "") return join(root.trim(), repo.name)
  return join(repo.path, ".dsh", "workspaces")
}

/**
 * 分支名 → 同级布局的目录名。分支里的 `/` 不能在单个目录名里保留，
 * 统一折成 `-`（feature/foldable-x → feature-foldable-x）。
 */
function siblingDirName(branch) {
  return String(branch).replace(/[/\\]+/g, "-")
}

/**
 * sibling 布局下，目录名由分支名折叠而来，存在碰撞：`feature/a-b` 与 `feature/a/b`
 * 都会折成 `feature-a-b`。当 target 目录已存在时，读它的 HEAD 实际指向哪个分支，
 * 若与要建的 branch 不同，返回那个占用目录的分支名（用于报命名冲突，而非模糊的
 * 「worktree 已存在」）。非 sibling 模式或目录属于同一分支时返回 null。
 */
async function siblingCollisionBranch(manifest, repo, branch) {
  if (!isSiblingRoot(manifest.worktreeRoot)) return null
  const target = worktreePathFor(manifest, repo, branch)
  if (!existsSync(target)) return null
  const ref = await currentBranchRef(target)
  if (ref.detached) return null
  return ref.branch === branch ? null : ref.branch
}

/**
 * 计算某个分支在该 repo 下的最终落盘路径。三种模式唯一的路径出口，
 * 供创建 worktree 的两处调用点共用，避免规则分散后不一致。
 */
function worktreePathFor(manifest, repo, branch) {
  if (isSiblingRoot(manifest.worktreeRoot)) {
    const parent = dirname(repo.path)
    const name = basename(repo.path)
    return join(parent, `${name}-${siblingDirName(branch)}`)
  }
  return join(worktreeBase(manifest, repo), branch)
}

async function loadManifest() {
  try {
    const raw = JSON.parse(await readFile(MANIFEST_PATH, "utf8"))
    return { ...defaultManifest(), ...raw }
  } catch {
    return defaultManifest()
  }
}

async function saveManifest(manifest) {
  await mkdir(dirname(MANIFEST_PATH), { recursive: true })
  await writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + "\n")
}

// ---------------------------------------------------------------------------
// session groups (Chrome-like named + colored buckets of sessions)
// ---------------------------------------------------------------------------
function defaultGroups() {
  return { version: 1, groups: [] }
}

/** Coerce the on-disk file into shape: unique group ids, unique session membership. */
function normalizeGroups(raw) {
  const groups = []
  const groupIds = new Set()
  const members = new Set()
  for (const item of Array.isArray(raw?.groups) ? raw.groups : []) {
    if (item === null || typeof item !== "object") continue
    const id = typeof item.id === "string" && item.id !== "" && !groupIds.has(item.id) ? item.id : `g-${randomUUID()}`
    if (groupIds.has(id)) continue
    groupIds.add(id)
    const name = (typeof item.name === "string" ? item.name : "").trim().slice(0, 60) || "Group"
    const color = GROUP_COLORS.includes(item.color) ? item.color : "blue"
    const sessionIds = []
    for (const sid of Array.isArray(item.sessionIds) ? item.sessionIds : []) {
      if (typeof sid !== "string" || sid === "" || members.has(sid)) continue
      members.add(sid)
      sessionIds.push(sid)
    }
    groups.push({ id, name, color, sessionIds })
  }
  return { version: 1, groups }
}

async function loadGroups() {
  try {
    return normalizeGroups(JSON.parse(await readFile(GROUPS_PATH, "utf8")))
  } catch {
    return defaultGroups()
  }
}

async function saveGroups(data) {
  await mkdir(dirname(GROUPS_PATH), { recursive: true })
  await writeFile(GROUPS_PATH, JSON.stringify(data, null, 2) + "\n")
}

/** A session lives in at most one group, like a tab in one Chrome tab group. */
function removeSessionsFromGroups(groups, sessionIds) {
  const drop = new Set(sessionIds)
  for (const group of groups) group.sessionIds = group.sessionIds.filter((id) => !drop.has(id))
}

/** One mutation per POST; returns the full group list so the client can replace state. */
async function handleGroupAction(body) {
  const data = await loadGroups()
  const groups = data.groups
  const action = typeof body?.action === "string" ? body.action : ""
  if (action === "create") {
    const sessionIds = Array.isArray(body?.sessionIds)
      ? body.sessionIds.filter((id) => typeof id === "string" && id !== "")
      : []
    removeSessionsFromGroups(groups, sessionIds)
    groups.push({
      id: `g-${randomUUID()}`,
      name: (typeof body?.name === "string" ? body.name : "").trim().slice(0, 60) || "Group",
      color: GROUP_COLORS.includes(body?.color) ? body.color : "blue",
      sessionIds,
    })
  } else if (action === "update") {
    const group = groups.find((item) => item.id === body?.id)
    if (group === void 0) return [404, { error: "group not found" }]
    if (typeof body?.name === "string" && body.name.trim() !== "") group.name = body.name.trim().slice(0, 60)
    if (GROUP_COLORS.includes(body?.color)) group.color = body.color
  } else if (action === "delete") {
    data.groups = groups.filter((item) => item.id !== body?.id)
  } else if (action === "assign") {
    const sessionId = typeof body?.sessionId === "string" ? body.sessionId : ""
    if (sessionId === "") return [400, { error: "sessionId required" }]
    removeSessionsFromGroups(groups, [sessionId])
    const group = groups.find((item) => item.id === body?.groupId)
    if (group !== void 0) group.sessionIds.push(sessionId)
  } else if (action === "unassign") {
    const sessionId = typeof body?.sessionId === "string" ? body.sessionId : ""
    if (sessionId === "") return [400, { error: "sessionId required" }]
    removeSessionsFromGroups(groups, [sessionId])
  } else {
    return [400, { error: "unknown group action" }]
  }
  const next = normalizeGroups(data)
  await saveGroups(next)
  return [200, { ok: true, groups: next.groups }]
}

/** Auto-discover git repos from the DSH workspace list (read-only seeding). */
async function seedRepos(ctx, manifest) {
  const existingRoots = new Set()
  for (const r of manifest.repos) {
    const root = await gitCommonRoot(r.path)
    if (root !== null) existingRoots.add(await canonical(root))
  }
  const candidates = []
  try {
    for (const ws of ctx.workspaceRegistry.list()) {
      if (typeof ws.path === "string") candidates.push(ws.path)
    }
  } catch {
    /* registry unavailable */
  }
  for (const path of candidates) {
    const root = await gitCommonRoot(path)
    if (root === null) continue
    const key = await canonical(root)
    // Worktree directories resolve to the same common root: only one repo entry.
    if (existingRoots.has(key)) continue
    existingRoots.add(key)
    let name = basename(root)
    const taken = new Set(manifest.repos.map((r) => r.name))
    if (taken.has(name)) {
      let i = 2
      while (taken.has(`${name}-${i}`)) i++
      name = `${name}-${i}`
    }
    manifest.repos.push({ name, path: root })
  }
}

/** Collapse manifest entries whose canonical git root is already covered. */
async function dedupeManifest(manifest) {
  const byRoot = new Map()
  const kept = []
  for (const r of manifest.repos) {
    const root = await gitCommonRoot(r.path)
    if (root === null) continue
    const key = await canonical(root)
    if (byRoot.has(key)) continue
    byRoot.set(key, r.name)
    kept.push({ ...r, path: root })
  }
  if (kept.length !== manifest.repos.length) {
    manifest.repos = kept
    await saveManifest(manifest)
  }
}

/** Load the manifest, seed it from the workspace registry, persist new repos. */
async function loadManifestSeeded(ctx, sessions) {
  const manifest = await loadManifest()
  const before = manifest.repos.length
  await seedRepos(ctx, manifest)
  if (manifest.repos.length !== before) await saveManifest(manifest)
  await dedupeManifest(manifest)
  await pruneOrphanWorkspaces(ctx, manifest, sessions)
  return manifest
}

/**
 * Self-heal: unregister DSH workspaces that point at a deleted worktree
 * directory under <root>/<repo>/<branch> and have no running sessions.
 */
async function pruneOrphanWorkspaces(ctx, manifest, sessions) {
  // sibling 模式下 worktree 落在项目父目录、不在 worktreeBase 之内，前缀匹配失效。
  // 这里不能用宽泛的 `<项目名>-` 前缀（会误伤 `<项目名>-notes` / `<项目名>-tools` 这类
  // 并非本仓库 worktree 的同级目录，甚至可能是另一个被追踪的仓库），而是按每个 repo
  // 的真实分支列表推出精确的 sibling 目录集合，再据此精确匹配。
  const isSibling = isSiblingRoot(manifest.worktreeRoot)
  const orphanPrefixes = isSibling
    ? []
    : manifest.repos.map((r) => worktreeBase(manifest, r) + "/")
  const siblingPrefixes = []
  if (isSibling) {
    // 用 git 实际认可的 worktree 目录（而非分支列表）推出精确前缀：这样只会匹配
    // 本仓库真实的 worktree，不会误伤 `<项目名>-notes` / `<项目名>-tools` 这类
    // 同名前缀的无关目录（可能本身是另一个被追踪仓库）。分支被删但仍 `worktree list`
    // 残留的条目也能覆盖到，比用 branches 更贴近“worktree 是否还存在”这个判断。
    for (const r of manifest.repos) {
      const root = await gitCommonRoot(r.path)
      if (!root) continue
      for (const wt of await listWorktrees(root)) {
        const c = await canonical(wt.path)
        siblingPrefixes.push(c + "/")
      }
    }
  }
  const prefixes = [...orphanPrefixes, ...siblingPrefixes]
  if (prefixes.length === 0) return
  let workspaces = []
  try {
    workspaces = ctx.workspaceRegistry.list()
  } catch {
    return
  }
  sessions = sessions ?? (await sessionMap(ctx))
  for (const ws of workspaces) {
    const path = typeof ws.path === "string" ? ws.path : ""
    if (!prefixes.some((prefix) => path.startsWith(prefix))) continue
    if (existsSync(path)) continue
    if (sessionsUnder(sessions.byCwd, await canonical(path)).some((s) => s.running)) continue
    try {
      await ctx.workspaceRegistry.delete(ws.id)
    } catch {
      /* keep the entry if cleanup fails */
    }
  }
}

// ---------------------------------------------------------------------------
// sessions per canonical directory + id index
// ---------------------------------------------------------------------------
/** 子代理（subagent）会话不应出现在侧边栏：官方侧边栏按 origin==='subagent' 隐藏。 */
function isSubagentSession(header) {
  if (header == null) return false
  if (header.origin === "subagent") return true
  return typeof header.delegationDepth === "number" && header.delegationDepth > 0
}

// 标题 fold 需要读完整会话日志（本机 50 个会话全量解码约 8s），是 /tree 首请求慢的
// 主因。持久化标题缓存：每个会话只 fold 一次，跨请求、跨重启复用；live 会话每次取最新。
const TITLE_CACHE_PATH = join(process.env.DSH_HOME || join(homedir(), ".dsh"), "worktree-panel-titles.json")
let titleCache = null

async function loadTitleCache() {
  if (titleCache !== null) return titleCache
  try {
    const raw = JSON.parse(await readFile(TITLE_CACHE_PATH, "utf8"))
    titleCache = new Map(Object.entries(raw))
  } catch {
    titleCache = new Map()
  }
  return titleCache
}

async function saveTitleCache() {
  if (titleCache === null) return
  try {
    await mkdir(dirname(TITLE_CACHE_PATH), { recursive: true })
    await writeFile(TITLE_CACHE_PATH, JSON.stringify(Object.fromEntries(titleCache), null, 2) + "\n")
  } catch {
    /* best effort */
  }
}

/**
 * 当前会话所在目录。DSH 0.3 的 header.cwd 只是创建时的原始目录；会话被
 * workingDirectory/set 移到 worktree 后，需要以当前工作目录为准，否则
 * worktree-panel 会把它继续归在主工作树下面。
 */
function currentSessionCwd(ctx, rec, agent) {
  if (agent) {
    try {
      const wd = ctx.get("workingDirectory")
      if (wd && typeof wd.get === "function") {
        const value = wd.get(agent.session)
        if (typeof value === "string" && value !== "") return value
      }
    } catch {
      /* fall through to the persisted projection */
    }
  }
  // 冷会话读持久化投影（若已有缓存）；没有缓存时回退到 header.cwd。
  try {
    const projections = ctx.get("sessionProjections")
    if (projections && typeof projections.getProjectionsFromCache === "function") {
      const snapshot = projections.getProjectionsFromCache(rec.header, ["workingDirectory"])
      const value = snapshot && snapshot.values && snapshot.values.workingDirectory
      if (typeof value === "string" && value !== "") return value
    }
  } catch {
    /* projections not available; header.cwd is the best remaining source */
  }
  return rec.header.cwd
}

async function sessionMap(ctx) {
  const byCwd = new Map()
  const byId = new Map()
  const agents = ctx.get("agents")

  // 单一事实来源：sessionQuery 返回 live + persisted 全量 logical 会话。
  // 不再从 ctx.sessions.list() 读 —— raw Session 对象没有 cwd/title 直读属性，
  // 之前导致 live 会话整体丢失。这里统一用 rec.header.cwd 归因。
  let records = []
  try {
    records = await ctx.sessionQuery.listSessions()
  } catch {
    // sessionQuery 不可用：退回 live-only（仍用 header 取 cwd）。
    try {
      records = ctx.sessions.list().map((s) => ({ header: s.header, live: true, persisted: false }))
    } catch {
      records = []
    }
  }

  // 标题：live 会话每次取最新（直接折，无持久化读）；持久化会话只在缓存未命中时 fold。
  const cache = await loadTitleCache()
  const toFold = []
  for (const rec of records) {
    if (isSubagentSession(rec.header)) continue
    if (!rec.header.cwd) continue
    if (rec.live || !cache.has(rec.header.id)) toFold.push(rec.header.id)
  }
  if (toFold.length > 0) {
    try {
      const snapshots = await ctx.sessionQuery.readTitleSnapshots(toFold)
      for (const snap of snapshots) {
        if (snap.status !== "fulfilled") continue
        cache.set(snap.sessionId, snap.value.title?.title ?? null)
      }
      await saveTitleCache()
    } catch {
      /* 标题读取失败时回退到 id */
    }
  }

  for (const rec of records) {
    if (isSubagentSession(rec.header)) continue // 子代理会话不进侧边栏
    const id = rec.header.id
    const agent = rec.live ? agents?.get(id) : undefined
    const cwd = currentSessionCwd(ctx, rec, agent)
    if (!cwd) continue
    let running = false
    if (rec.live) {
      try {
        running = agent?.status === "running"
      } catch {
        /* not running */
      }
    }
    const summary = { id, title: cache.get(id) || id, running }
    byId.set(id, summary)
    const key = await canonical(cwd)
    const arr = byCwd.get(key) ?? []
    arr.push(summary)
    byCwd.set(key, arr)
  }
  return { byCwd, byId }
}

/** 某目录下的会话：cwd 精确 + 前缀（会话可能在子目录里）。 */
function sessionsUnder(byCwd, key) {
  const out = []
  for (const [cwd, arr] of byCwd) {
    if (cwd === key || cwd.startsWith(key + "/")) out.push(...arr)
  }
  return out
}

/** 同 sessionsUnder，但排除落在任一排除目录（及其子目录）下的会话。
 *  用于主项目节点：worktree 子目录里的会话应归到 worktree 节点，不进主节点。 */
function sessionsUnderExcluding(byCwd, key, excludeKeys) {
  const out = []
  for (const [cwd, arr] of byCwd) {
    if (cwd === key) {
      out.push(...arr)
      continue
    }
    if (!cwd.startsWith(key + "/")) continue
    let excluded = false
    for (const ex of excludeKeys) {
      if (cwd === ex || cwd.startsWith(ex + "/")) {
        excluded = true
        break
      }
    }
    if (!excluded) out.push(...arr)
  }
  return out
}

/**
 * 把某个目录下已存在的会话补挂到其 DSH 工作区的 sessionIds。
 *
 * dsh-workspace 的 attachSession 只接受「cwd 精确等于 workspace.path」的会话（子目录会话会因
 * cwd 校验不匹配而抛错，这里逐条 best-effort 挂载、失败跳过），且幂等（已挂的会话不再写入）。
 * 用于 worktree 注册 / worktree_task 里回填那些「先于工作区注册而创建」的历史会话——否则会话
 * 不在 sessionIds 里，依赖 workspace feed 的其它插件（如 dsh-gitlab 的 GitLab tab）会判定它
 * 「没有 workspace」。
 * @param ctx - 插件上下文。
 * @param workspace - 目标工作区实体（可为 undefined，无则直接返回）。
 * @param records - 可选：先取好的会话记录（`{ header }[]`），复用避免每工作区重复 listSessions。
 */
async function attachSessionsFor(ctx, workspace, records, options = {}) {
  if (!workspace) return
  if (records === undefined) {
    records = []
    try {
      records = await ctx.sessionQuery.listSessions()
    } catch {
      // sessionQuery 不可用：退回 live-only（仍用 header 取 cwd）。
      try {
        records = ctx.sessions.list().map((s) => ({ header: s.header }))
      } catch {
        records = []
      }
    }
  }
  const key = await canonical(workspace.path)
  const minCreatedAt = typeof options.minCreatedAt === "string" ? Date.parse(options.minCreatedAt) : NaN
  for (const rec of records) {
    const header = rec.header
    if (!header || !header.cwd) continue
    if (isSubagentSession(header)) continue
    if (Number.isFinite(minCreatedAt) && Number.isFinite(header.createdAt) && header.createdAt < minCreatedAt) continue
    let cwd
    try {
      cwd = await canonical(header.cwd)
    } catch {
      continue
    }
    if (cwd !== key) continue
    try {
      await workspace.attachSession(header.id)
    } catch {
      /* 子目录会话或 cwd 不匹配，跳过 */
    }
  }
}

/**
 * Hide sessions left from an older incarnation of a recreated worktree. If a
 * session predates the current worktree workspace and was not explicitly
 * attached as a member, archive it so it cannot resurface in the new row.
 */
async function archiveStaleWorktreeSessions(ctx, records) {
  if (!Array.isArray(records) || records.length === 0) return
  const registry = ctx.get("workspaceRegistry") ?? ctx.workspaceRegistry
  if (typeof registry?.archiveSession !== "function") return
  const workspaces = new Map((registry.list?.() ?? []).map((workspace) => [String(workspace.id), workspace]))
  const tree = await buildTree(ctx)
  for (const repo of tree.repos ?? []) {
    for (const worktree of repo.worktrees ?? []) {
      if (worktree.workspaceId == null) continue
      const workspace = workspaces.get(String(worktree.workspaceId))
      if (!workspace || !Array.isArray(workspace.sessionIds)) continue
      const members = new Set(workspace.sessionIds.map(String))
      const createdAt = Date.parse(workspace.createdAt)
      if (!Number.isFinite(createdAt)) continue
      const key = await canonical(worktree.path)
      for (const record of records) {
        const header = record.header
        if (!header || typeof header.cwd !== "string" || isSubagentSession(header)) continue
        const id = String(header.id)
        if (members.has(id)) continue
        if (!Number.isFinite(header.createdAt) || header.createdAt >= createdAt) continue
        if (await canonical(header.cwd) !== key) continue
        try {
          await registry.archiveSession(header.id)
        } catch (error) {
          console.warn("dsh-worktree-panel: failed to archive stale worktree session:", String(error?.message ?? error))
        }
      }
    }
  }
}

/** 按路径解析工作区：先 canonical（realpath）再原路径。
 *  macOS 上 /Users 是 /private/Users 的符号链接，注册表存的可能是任一种写法。 */
async function resolveWorkspaceByPath(ctx, path) {
  try {
    const ws = await ctx.workspaceRegistry.resolveByPath(await canonical(path))
    if (ws) return ws
  } catch {
    /* fall through */
  }
  try {
    return await ctx.workspaceRegistry.resolveByPath(path)
  } catch {
    return null
  }
}

// ---------------------------------------------------------------------------
// tree
// ---------------------------------------------------------------------------
/** 有界并发 map：对 items 逐项跑 async fn，同时最多 limit 个在跑。 */
async function mapLimit(items, limit, fn) {
  const results = new Array(items.length)
  let next = 0
  const workers = []
  const workerCount = Math.min(limit, items.length)
  for (let w = 0; w < workerCount; w++) {
    workers.push((async () => {
      while (next < items.length) {
        const i = next++
        results[i] = await fn(items[i], i)
      }
    })())
  }
  await Promise.all(workers)
  return results
}

// /tree 结果缓存：轮询时避免每次全量重算（git 子进程 + 标题 fold 都很贵）。
// 任何成功 mutation 都会失效；另设短 TTL 兜底捕获 git 的旁路变更（新分支等）。
const TREE_CACHE_TTL_MS = 5000
let treeCache = null

function invalidateTreeCache() {
  treeCache = null
}

async function buildTreeCached(ctx) {
  const now = Date.now()
  if (treeCache !== null && treeCache.expiresAt > now) return treeCache.payload
  const payload = await buildTree(ctx)
  treeCache = { payload, expiresAt: now + TREE_CACHE_TTL_MS }
  return payload
}

async function buildTree(ctx) {
  // sessionMap 只算一次：传给 loadManifestSeeded → pruneOrphanWorkspaces 复用，
  // 避免标题 fold（读全量日志）在单次 /tree 里跑两遍。
  const sessions = await sessionMap(ctx)
  const manifest = await loadManifestSeeded(ctx, sessions)

  // 并行收集每个 repo 的 git 拓扑 + worktree 详情（git 调用互相独立）。
  const repoResults = await mapLimit(manifest.repos, 8, async (repo) => {
    const root = await gitCommonRoot(repo.path)
    if (root === null) return null
    const [head, main, branches, wtList] = await Promise.all([
      currentBranchRef(root),
      porcelainState(root),
      listBranches(root),
      listWorktrees(root),
    ])
    const wtKeys = new Set()
    const worktrees = await mapLimit(wtList.filter((w) => existsSync(w.path)), 8, async (wt) => {
      const path = wt.path
      const [ref, state, key] = await Promise.all([
        currentBranchRef(path),
        porcelainState(path),
        canonical(path),
      ])
      wtKeys.add(key)
      let workspaceId = null
      let createdAt = null
      let workspaceSessionIds = null
      try {
        // 只解析已有注册，不自动注册子目录（注册由用户显式操作触发）。
        const ws = await resolveWorkspaceByPath(ctx, key)
        workspaceId = ws?.id ?? null
        // A registered worktree has one current workspace generation. Sessions
        // left at the same cwd from a previously deleted worktree must not be
        // resurrected into this generation's list.
        workspaceSessionIds = Array.isArray(ws?.sessionIds) ? new Set(ws.sessionIds.map(String)) : null
        // 悬停卡片上的创建时间：已注册就沿用工作区的 createdAt（与工作区行一致），
        // 未注册则退回目录自身的创建时间，保证每个 worktree 都有时间可显示。
        createdAt = ws?.createdAt ?? createdAtOf(path)
      } catch {
        createdAt = createdAtOf(path)
      }
      // 会话归属按当前 cwd（精确 + 前缀）判定：优先用 workingDirectory，冷会话
      // 用持久化投影；未注册工作区才用 cwd 兜底。已注册工作区以当前成员为准。
      const cwdSessions = sessionsUnder(sessions.byCwd, key)
      return {
        name: wt.branch ?? basename(path),
        path,
        branch: ref.branch,
        dirty: state.dirty,
        ahead: state.ahead,
        behind: state.behind,
        upstream: state.upstream,
        sessions: workspaceSessionIds !== null
          ? cwdSessions.filter((session) => workspaceSessionIds.has(String(session.id)))
          : cwdSessions,
        workspaceId,
        createdAt,
      }
    })
    const mainKey = await canonical(root)
    return {
      repo,
      root,
      head,
      main,
      branches,
      worktrees,
      wtKeys,
      mainKey,
      // 未过滤的 worktree 原始路径（含目录已被 rm 掉、git worktree list 仍残留的）。
      // buildTree 里 sibling 模式下要用它来排除「已删除但注册残留」的同级 worktree。
      allWtPaths: wtList.map((w) => w.path),
    }
  })

  // 主工作区解析（含可能的补注册，是写操作，串行执行避免并发写注册表）。
  const repos = []
  for (const r of repoResults) {
    if (r === null) continue
    let mainWorkspaceId = null
    let mainCreatedAt = null
    // 主工作区的 title 是用户手动标注的项目语义（如「ds-pc-20260623（大神 pc web 页面）」），
    // 与 worktree 面板清单里的 name（多为目录名）不同，必须单独保留给 agent 路由用。
    let mainWorkspaceTitle = null
    try {
      const ws = await resolveWorkspaceByPath(ctx, r.mainKey)
      if (ws) {
        mainWorkspaceId = ws.id
        mainCreatedAt = ws.createdAt
        if (typeof ws.title === "string" && ws.title.trim() !== "") mainWorkspaceTitle = ws.title
      } else {
        // 旧清单条目可能缺主工作区注册：补注册一次，让项目组出现在官方列表。
        const created = await ctx.workspaceRegistry.create(r.root, r.repo.name)
        mainWorkspaceId = created.id
        mainCreatedAt = created.createdAt
        if (typeof created.title === "string" && created.title.trim() !== "") {
          mainWorkspaceTitle = created.title
        }
      }
    } catch {
      /* not registered */
    }
    // 主节点排除 worktree 子目录：worktree 会话已在各自节点展示，不能重复兜进主节点。
    // 除「现存 worktree 目录」外，还要排除该 repo 的 worktree 基准目录（worktreeBase，
    // 如 <repo>/.dsh/workspaces）。否则某分支 worktree 一旦被删除，其路径不在 wtKeys 里，
    // 该分支下的孤儿会话会因 cwd 以主目录开头而误归入「主工作树」节点。
    const excludeKeys = new Set(r.wtKeys)
    // sibling 模式没有统一 base（worktreeBase 返回的是主仓库路径占位），跳过它，
    // 同级 worktree 目录的排除单独处理：直接用 git 认可的 worktree 原始路径
    // （含目录已被 rm 掉、git worktree list 仍残留的），而不是按分支列表反推 ——
    // 分支名可能在 worktree 被删后随之删除，导致残留目录漏排而被误归入主节点。
    if (!isSiblingRoot(manifest.worktreeRoot)) {
      const wtBase = await canonical(worktreeBase(manifest, r.repo))
      if (wtBase !== r.mainKey) excludeKeys.add(wtBase)
    }
    if (isSiblingRoot(manifest.worktreeRoot)) {
      for (const p of r.allWtPaths) {
        excludeKeys.add(await canonical(p))
      }
    }
    repos.push({
      name: r.repo.name,
      path: r.root,
      branch: r.head.branch,
      dirty: r.main.dirty,
      ahead: r.main.ahead,
      behind: r.main.behind,
      branches: r.branches,
      worktrees: r.worktrees,
      sessions: sessionsUnderExcluding(sessions.byCwd, r.mainKey, excludeKeys),
      workspaceId: mainWorkspaceId,
      workspaceTitle: mainWorkspaceTitle,
      createdAt: mainCreatedAt ?? createdAtOf(r.root),
    })
  }
  // 基础项目：DSH 工作区里不落在任何仓库/工作树目录下的节点（非 git 项目），
  // 它们的会话原样复用挂进来，与 worktree 维度合并展示。
  const covered = new Set()
  for (const repo of repos) {
    covered.add(await canonical(repo.path))
    for (const wt of repo.worktrees) covered.add(await canonical(wt.path))
  }
  const workspaces = []
  try {
    for (const ws of ctx.workspaceRegistry.list()) {
      const path = typeof ws.path === "string" ? ws.path : undefined
      if (!path) continue
      const key = await canonical(path)
      if (covered.has(key)) continue
      workspaces.push({
        id: ws.id,
        name: (typeof ws.title === "string" && ws.title) || basename(path),
        path,
        sessions: sessionsUnder(sessions.byCwd, key),
      })
    }
  } catch {
    /* registry unavailable */
  }
  return { root: manifest.root, worktreeRoot: manifest.worktreeRoot ?? "", repos, workspaces }
}

// ---------------------------------------------------------------------------
// mutations
// ---------------------------------------------------------------------------
const BRANCH_NAME_RE = /^[A-Za-z0-9._/-]+$/

async function handleAddRepo(body, ctx) {
  const path = String(body.path ?? "").trim()
  if (!path) return [400, { error: "请提供仓库路径" }]
  const root = await gitCommonRoot(path)
  if (root === null) return [400, { error: `该路径不是 git 仓库：${path}` }]
  const manifest = await loadManifestSeeded(ctx)
  let name = basename(root)
  const taken = new Set(manifest.repos.map((r) => r.name))
  if (taken.has(name)) {
    let i = 2
    while (taken.has(`${name}-${i}`)) i++
    name = `${name}-${i}`
  }
  manifest.repos.push({ name, path: root })
  await saveManifest(manifest)
  // 注册主工作区（若尚未注册），这样项目组会出现在官方工作区列表里，
  // worktree 维度也才有挂载点。
  let workspaceId = null
  try {
    const key = await canonical(root)
    const existing = await resolveWorkspaceByPath(ctx, key)
    if (existing) workspaceId = existing.id
    else {
      const ws = await ctx.workspaceRegistry.create(root, name)
      workspaceId = ws.id
    }
  } catch (error) {
    console.warn("dsh-worktree-panel: main workspace registration failed:", String(error))
  }
  return [200, { ok: true, name, path: root, workspaceId }]
}

/** 把非 git 目录初始化为 git 仓库（含首次提交），并收录为项目。 */
async function handleInitRepo(body, ctx) {
  const path = String(body.path ?? "").trim()
  if (!path) return [400, { error: "请提供目录路径" }]
  if (!existsSync(path)) return [404, { error: `目录不存在：${path}` }]
  const existingRoot = await gitCommonRoot(path)
  if (existingRoot !== null) {
    // 已是 git 仓库：直接收录为项目（等价于 add）。
    return handleAddRepo({ path }, ctx)
  }
  const init = await git(["init", "-b", "main"], path)
  if (!init.ok) return [400, { error: `git init 失败：${init.error}` }]
  // 首次提交：目录为空时补一个占位文件保证提交成功。
  const hasFiles = (await readdir(path)).length > 0
  if (!hasFiles) {
    try {
      await writeFile(join(path, ".gitkeep"), "")
    } catch {
      /* best effort */
    }
  }
  await git(["add", "-A"], path)
  const commit = await git(["commit", "-m", "init"], path)
  if (!commit.ok && hasFiles) {
    return [200, { ok: true, warning: `git 已初始化，但首次提交失败：${commit.error}` }]
  }
  // 收录为项目（manifest 条目 + 主工作区注册）。
  const manifest = await loadManifestSeeded(ctx)
  let name = basename(path)
  const taken = new Set(manifest.repos.map((r) => r.name))
  if (taken.has(name)) {
    let i = 2
    while (taken.has(`${name}-${i}`)) i++
    name = `${name}-${i}`
  }
  manifest.repos.push({ name, path })
  await saveManifest(manifest)
  let workspaceId = null
  try {
    const key = await canonical(path)
    const existing = await resolveWorkspaceByPath(ctx, key)
    if (existing) workspaceId = existing.id
    else {
      const ws = await ctx.workspaceRegistry.create(path, name)
      workspaceId = ws.id
    }
  } catch (error) {
    console.warn("dsh-worktree-panel: main workspace registration failed:", String(error))
  }
  return [200, { ok: true, name, path, workspaceId }]
}

async function handleRemoveRepo(body, ctx) {
  const manifest = await loadManifestSeeded(ctx)
  const repo = manifest.repos.find((r) => r.name === String(body.name ?? ""))
  if (!repo) return [404, { error: `未找到项目：${body.name}` }]
  // 一并清理该项目下的所有 linked worktree（受运行中会话保护，除非 force）。
  const root = await gitCommonRoot(repo.path)
  if (root !== null) {
    const wts = await listWorktrees(root)
    for (const wt of wts) {
      const path = wt.path
      if (!existsSync(path)) continue
      const label = wt.branch ?? basename(path)
      if (!body.force) {
        const running = sessionsUnder((await sessionMap(ctx)).byCwd, await canonical(path)).filter((s) => s.running)
        if (running.length > 0) {
          return [409, { error: `worktree「${label}」有 ${running.length} 个会话正在运行，请先结束会话或改用 force` }]
        }
      }
      // 目录删除前解析注册（删除后 resolveByPath 可能失配）。
      let ws = null
      try {
        ws = await resolveWorkspaceByPath(ctx, path)
      } catch {
        /* not registered */
      }
      const removed = await git(
        ["worktree", "remove", path, ...(body.force ? ["--force"] : [])],
        root,
      )
      if (removed.ok && ws !== null) {
        try {
          await ctx.workspaceRegistry.delete(ws.id)
        } catch {
          /* keep the registry entry if cleanup fails */
        }
      }
    }
    await git(["worktree", "prune"], root)
  }
  manifest.repos = manifest.repos.filter((r) => r.name !== repo.name)
  await saveManifest(manifest)
  // 注销主工作区（磁盘目录与会话记录保留；无会话引用时才删除注册）。
  if (root !== null) {
    const remaining = sessionsUnder((await sessionMap(ctx)).byCwd, await canonical(root))
    if (remaining.length === 0) {
      try {
        const ws = await resolveWorkspaceByPath(ctx, root)
        if (ws) await ctx.workspaceRegistry.delete(ws.id)
      } catch {
        /* keep the registry entry if cleanup fails */
      }
    }
  }
  return [200, { ok: true }]
}

async function handleCreateWorktree(ctx, body) {
  const manifest = await loadManifestSeeded(ctx)
  const repo = manifest.repos.find((r) => r.name === body.repo)
  if (!repo) return [404, { error: `未找到项目：${body.repo}` }]
  const branch = String(body.branch ?? "").trim()
  if (!BRANCH_NAME_RE.test(branch)) return [400, { error: `非法分支名：${branch}` }]
  const root = await gitCommonRoot(repo.path)
  if (root === null) return [400, { error: `项目不是有效的 git 仓库：${repo.path}` }]
  const target = worktreePathFor(manifest, repo, branch)
  if (existsSync(target)) {
    const clash = await siblingCollisionBranch(manifest, repo, branch)
    if (clash) {
      return [409, { error: `分支名折叠冲突：${branch} 与 ${clash} 都映射到同一目录 ${target}` }]
    }
    return [409, { error: `该分支的 worktree 已存在：${target}` }]
  }
  const hasBranch = (await git(["rev-parse", "--verify", "--quiet", `refs/heads/${branch}`], root)).ok
  try {
    if (!hasBranch) {
      const prepared = await prepareNewBranchBase(root, body.base ? String(body.base) : undefined)
      const created = await git(["branch", branch, prepared.baseRef], root)
      if (!created.ok) return [400, { error: `创建分支失败：${created.error}` }]
    } else {
      await refreshExistingBranch(root, branch)
    }
  } catch (error) {
    return [400, { error: `准备分支失败：${String(error && error.message ? error.message : error)}` }]
  }
  await mkdir(dirname(target), { recursive: true })
  const added = await git(["worktree", "add", target, branch], root)
  if (!added.ok) return [400, { error: `创建 worktree 失败：${added.error}` }]
  // 不自动注册子目录为工作区（注册由用户在 worktree 上显式操作触发）。
  return [200, { ok: true, path: target, workspaceId: null }]
}

async function handleRemoveWorktree(ctx, body) {
  const manifest = await loadManifestSeeded(ctx)
  const repo = manifest.repos.find((r) => r.name === body.repo)
  if (!repo) return [404, { error: `未找到项目：${body.repo}` }]
  const branch = String(body.branch ?? "")
  if (!BRANCH_NAME_RE.test(branch)) return [400, { error: `非法分支名：${branch}` }]
  const root = await gitCommonRoot(repo.path)
  if (root === null) return [400, { error: `项目不是有效的 git 仓库：${repo.path}` }]
  // 按分支名在 git 注册表里定位 worktree（覆盖 orca 与 .worktrees 两种布局）。
  const wts = await listWorktrees(root)
  const wt = wts.find((w) => w.branch === branch || basename(w.path) === branch)
  if (!wt || !existsSync(wt.path)) return [404, { error: `未找到 worktree：${branch}` }]
  const target = wt.path
  const sessions = await sessionMap(ctx)
  const inside = sessionsUnder(sessions.byCwd, await canonical(target))
  const running = inside.filter((session) => session.running)
  if (!body.force && running.length > 0) {
    return [409, { error: `有 ${running.length} 个会话正在该 worktree 中运行，请先结束会话或改用 force` }]
  }
  // 解析目标工作区（在目录删除前解析：resolveByPath 对不存在的目录可能失配）。
  let targetWorkspace = null
  try {
    const key = await canonical(target)
    targetWorkspace = await resolveWorkspaceByPath(ctx, target)
  } catch {
    /* not registered */
  }
  // A removed worktree's sessions must not resurface when the same branch/path
  // is created again later. Archive idle sessions from this generation first
  // (they stay recoverable in DSH's archive). An explicit finish cleanup can
  // opt out with archiveOldSessions:false.
  if (body.archiveOldSessions !== false && typeof ctx.workspaceRegistry.archiveSession === "function") {
    for (const session of inside) {
      if (session.running) continue
      try {
        await ctx.workspaceRegistry.archiveSession(SessionId(String(session.id)))
      } catch (error) {
        console.warn("dsh-worktree-panel: failed to archive removed worktree session:", String(error?.message ?? error))
      }
    }
  }
  const removed = await git(
    ["worktree", "remove", target, ...(body.force ? ["--force"] : [])],
    root,
  )
  if (!removed.ok) return [400, { error: `删除失败：${removed.error}` }]
  await git(["worktree", "prune"], root)
  // 删除了 worktree 就无条件注销其工作区注册：目录已不存在，保留的注册只会让
  // 工作区数量不变，客户端侧边栏（按 workspaces.length 变化触发 /tree 刷新）就不会
  // 刷新，导致删除后侧边栏仍显示旧的 worktree 节点。
  if (targetWorkspace !== null) {
    try {
      await ctx.workspaceRegistry.delete(targetWorkspace.id)
    } catch {
      /* keep the registry entry if cleanup fails */
    }
  }
  await loadHandoffs()
  let handoffJournalChanged = false
  for (const finished of Array.from(handoffsBySession.values())) {
    if (finished.repo === repo.name && finished.branch === branch) {
      handoffsBySession.delete(finished.sessionId)
      handoffJournalChanged = true
    }
  }
  if (handoffJournalChanged) await persistHandoffs()
  return [200, { ok: true }]
}

/** Preflight for the finish-requirement flow: merge state, dirty state, running sessions. */
async function handleFinishPreview(ctx, body) {
  const manifest = await loadManifestSeeded(ctx)
  const repo = manifest.repos.find((r) => r.name === body.repo)
  if (!repo) return [404, { error: `未找到项目：${body.repo}` }]
  const branch = String(body.branch ?? "")
  if (!BRANCH_NAME_RE.test(branch)) return [400, { error: `非法分支名：${branch}` }]
  const root = await gitCommonRoot(repo.path)
  if (root === null) return [400, { error: `项目不是有效的 git 仓库：${repo.path}` }]
  const wts = await listWorktrees(root)
  const wt = wts.find((w) => w.branch === branch || basename(w.path) === branch)
  if (!wt || !existsSync(wt.path)) return [404, { error: `未找到 worktree：${branch}` }]
  const state = await porcelainState(wt.path)
  const sessions = await sessionMap(ctx)
  const inside = sessionsUnder(sessions.byCwd, await canonical(wt.path))
  const head = await currentBranchRef(root)
  const merged = head.branch
    ? (await git(["merge-base", "--is-ancestor", branch, head.branch], root)).ok
    : false
  return [200, {
    branch,
    dirty: state.dirty,
    ahead: state.ahead,
    behind: state.behind,
    upstream: state.upstream,
    merged,
    mainBranch: head.branch ?? null,
    sessionCount: inside.length,
    runningSessions: inside.filter((session) => session.running).map((session) => ({ id: session.id, title: session.title })),
  }]
}

/**
 * Finish a requirement's worktree in one step: refuse active sessions, honor
 * dirty-worktree force confirmation, optionally archive its sessions, remove
 * the worktree/workspace, and optionally delete a merged local branch.
 */
async function handleFinishWorktree(ctx, body) {
  const manifest = await loadManifestSeeded(ctx)
  const repo = manifest.repos.find((r) => r.name === body.repo)
  if (!repo) return [404, { error: `未找到项目：${body.repo}` }]
  const branch = String(body.branch ?? "")
  if (!BRANCH_NAME_RE.test(branch)) return [400, { error: `非法分支名：${branch}` }]
  const root = await gitCommonRoot(repo.path)
  if (root === null) return [400, { error: `项目不是有效的 git 仓库：${repo.path}` }]
  const wts = await listWorktrees(root)
  const wt = wts.find((w) => w.branch === branch || basename(w.path) === branch)
  if (!wt || !existsSync(wt.path)) return [404, { error: `未找到 worktree：${branch}` }]
  const sessions = await sessionMap(ctx)
  const inside = sessionsUnder(sessions.byCwd, await canonical(wt.path))
  const running = inside.filter((session) => session.running)
  const busy = new Map(running.map((session) => [session.id, { id: session.id, title: session.title, activity: ["turn"] }]))
  if (typeof ctx.waterfall === "function") {
    for (const session of inside) {
      try {
        const activity = await ctx.waterfall("workspace/session-activity", { sessionId: SessionId(session.id) }, () => Promise.resolve([]))
        if (activity.length > 0) busy.set(session.id, { id: session.id, title: session.title, activity: activity.map((item) => item.kind) })
      } catch {
        /* preview is advisory; finish performs the fail-closed check */
      }
    }
  }
  if (busy.size > 0) {
    return [409, {
      error: `仍有 ${busy.size} 个会话正在该 worktree 中运行或持有后台工作，请先结束它们：${Array.from(busy.values()).map((session) => session.title).join("、")}`,
      runningSessions: Array.from(busy.values()),
    }]
  }
  const state = await porcelainState(wt.path)
  if (state.dirty != null && state.dirty > 0 && body.force !== true) {
    return [409, { error: `worktree 有 ${state.dirty} 个未提交改动；请先提交，或确认强制清理` }]
  }
  const head = await currentBranchRef(root)
  const merged = head.branch
    ? (await git(["merge-base", "--is-ancestor", branch, head.branch], root)).ok
    : false
  if (body.deleteBranch === true && !merged) {
    return [409, { error: `分支「${branch}」尚未合并到 ${head.branch ?? "主分支"}，不能自动删除；可先只移除 worktree 并保留分支` }]
  }
  let archived = 0
  if (body.archiveSessions === true) {
    for (const session of inside) {
      try {
        await ctx.workspaceRegistry.archiveSession(SessionId(session.id))
        archived++
      } catch (error) {
        return [409, {
          error: `归档会话失败，未移除 worktree：${String(error?.message ?? error)}`,
          runningSessions: [{ id: session.id, title: session.title }],
        }]
      }
    }
  }
  const [code, payload] = await handleRemoveWorktree(ctx, {
    repo: repo.name,
    branch,
    force: body.force === true,
    archiveOldSessions: false,
  })
  if (code < 200 || code >= 300) return [code, payload]
  let branchDeleted = false
  let warning = null
  if (body.deleteBranch === true && merged) {
    const removed = await git(["branch", "-d", branch], root)
    if (removed.ok) branchDeleted = true
    else warning = `worktree 已移除，但删除分支失败：${removed.error}`
  }
  // Drop retry entries for a worktree that intentionally no longer exists.
  let journalChanged = false
  for (const rec of Array.from(handoffsBySession.values())) {
    if (rec.repo === repo.name && rec.branch === branch) {
      handoffsBySession.delete(rec.sessionId)
      journalChanged = true
    }
  }
  if (journalChanged) await persistHandoffs()
  invalidateTreeCache()
  return [200, {
    ok: true,
    archivedSessions: archived,
    branchDeleted,
    merged,
    ...(warning !== null ? { warning } : {}),
  }]
}

/**
 * 切换主工作树的分支（在主仓库执行 git checkout）。
 * 已在其他 worktree 检出的分支不可切（git 限制）。
 */
async function handleSwitchMain(ctx, body) {
  const manifest = await loadManifestSeeded(ctx)
  const repo = manifest.repos.find((r) => r.name === body.repo)
  if (!repo) return [404, { error: `未找到项目：${body.repo}` }]
  const branch = String(body.branch ?? "").trim()
  if (!BRANCH_NAME_RE.test(branch)) return [400, { error: `非法分支名：${branch}` }]
  const root = await gitCommonRoot(repo.path)
  if (root === null) return [400, { error: `项目不是有效的 git 仓库：${repo.path}` }]
  // create：新建分支并切换（不建 worktree），让新分支直接成为主工作树的当前分支。
  if (body.create === true) {
    const exists = (await git(["rev-parse", "--verify", "--quiet", `refs/heads/${branch}`], root)).ok
    if (exists) return [409, { error: `分支已存在：${branch}` }]
    const r = await git(["checkout", "-b", branch], root)
    if (!r.ok) return [400, { error: `创建分支失败：${r.error}` }]
    return [200, { ok: true, branch }]
  }
  const wts = await listWorktrees(root)
  if (wts.some((w) => w.branch === branch)) {
    return [409, { error: `分支「${branch}」已在 worktree 中检出，无法在主工作树切换` }]
  }
  const r = await git(["checkout", branch], root)
  if (!r.ok) return [400, { error: `切换分支失败：${r.error}` }]
  return [200, { ok: true, branch }]
}

/**
 * 按需注册一个 worktree 为 DSH 工作区（用户显式触发：在该 worktree 上点
 * 「+ 新会话」）。注册后该目录可开新会话、会话归类到其下。
 */
async function handleRegisterWorktree(ctx, body) {
  const manifest = await loadManifestSeeded(ctx)
  const repo = manifest.repos.find((r) => r.name === body.repo)
  if (!repo) return [404, { error: `未找到项目：${body.repo}` }]
  const branch = String(body.branch ?? "").trim()
  if (!BRANCH_NAME_RE.test(branch)) return [400, { error: `非法分支名：${branch}` }]
  const root = await gitCommonRoot(repo.path)
  if (root === null) return [400, { error: `项目不是有效的 git 仓库：${repo.path}` }]
  const wts = await listWorktrees(root)
  const wt = wts.find((w) => w.branch === branch || basename(w.path) === branch)
  if (!wt || !existsSync(wt.path)) return [404, { error: `未找到 worktree：${branch}` }]
  try {
    const key = await canonical(wt.path)
    const existing = await resolveWorkspaceByPath(ctx, wt.path)
    const ws = existing ?? await ctx.workspaceRegistry.create(wt.path, `${repo.name}/${branch}`)
    // 回填该 worktree 目录下已存在的会话：注册本身不创建会话，若会话先于工作区注册而建
    // （例如先开 worktree、后手动「注册」），它们不在 sessionIds 里，其它插件会判定无 workspace。
    await attachSessionsFor(ctx, ws)
    return [200, { ok: true, workspaceId: ws.id }]
  } catch (error) {
    return [500, { error: `注册失败：${String(error)}` }]
  }
}

// ---------------------------------------------------------------------------
// worktree_task — agent-callable tool: create worktree + spawn a session in it
// ---------------------------------------------------------------------------
const WORKTREE_TASK_OUTPUT = {
  schema: { type: "string" },
  render: (_args, value) => [{ type: "text", text: value }],
}

// ---------------------------------------------------------------------------
// Agent routing: discover existing targets, then spawn in an existing target
// ---------------------------------------------------------------------------
const AGENT_SESSION_LIMIT = 20
const AGENT_DISCOVERY_SESSION_LIMIT = 5

/** Keep enough history for semantic routing without dumping every session title. */
function agentSessionSummary(sessions, sessionLimit) {
  const all = (Array.isArray(sessions) ? sessions : []).map((session) => ({
    id: session.id,
    title: session.title,
    running: session.running === true,
  }))
  return {
    sessionCount: all.length,
    sessions: all.slice(0, sessionLimit),
    sessionsTruncated: Math.max(0, all.length - sessionLimit),
  }
}

/**
 * 工作区 title 里用户手动写的业务注解才是项目本体语义（如「大神 pc web 页面」），
 * 而 name 往往只是目录名。title 与 name 等价时不再重复输出，避免噪音。
 */
function workspaceTitleOf(item) {
  const title = typeof item.workspaceTitle === "string" ? item.workspaceTitle.trim() : ""
  if (title === "") return null
  return title === item.name ? null : title
}

/** Compact, path-addressable view of the exact tree shown in the sidebar. */
function agentTreePayload(tree, sessionLimit = AGENT_SESSION_LIMIT) {
  return {
    repos: (tree.repos ?? []).map((repo) => ({
      name: repo.name,
      path: repo.path,
      branch: repo.branch,
      workspaceId: repo.workspaceId ?? null,
      workspaceTitle: workspaceTitleOf(repo),
      ...agentSessionSummary(repo.sessions, sessionLimit),
      worktrees: (repo.worktrees ?? []).map((worktree) => ({
        name: worktree.name,
        path: worktree.path,
        branch: worktree.branch,
        workspaceId: worktree.workspaceId ?? null,
        workspaceTitle: workspaceTitleOf(worktree),
        ...agentSessionSummary(worktree.sessions, sessionLimit),
      })),
    })),
    workspaces: (tree.workspaces ?? []).map((workspace) => ({
      name: workspace.name,
      path: workspace.path,
      workspaceId: workspace.id ?? null,
      ...agentSessionSummary(workspace.sessions, sessionLimit),
    })),
  }
}

async function handleWorktreeList(ctx, args) {
  const query = String(args.repo ?? "").trim().toLowerCase()
  const payload = agentTreePayload(
    await buildTreeCached(ctx),
    query ? AGENT_SESSION_LIMIT : AGENT_DISCOVERY_SESSION_LIMIT,
  )
  if (query) {
    // 过滤词也匹配 workspace title：用户常按业务语义（如「大神」）找项目，而 name 只是目录名。
    const matches = (item) =>
      item.name.toLowerCase().includes(query) ||
      item.path.toLowerCase().includes(query) ||
      (typeof item.workspaceTitle === "string" && item.workspaceTitle.toLowerCase().includes(query))
    payload.repos = payload.repos.filter(matches)
    payload.workspaces = payload.workspaces.filter(matches)
  }
  return JSON.stringify({
    ...payload,
    routing: "path 是 worktree_session 的目标参数；sessions 仅供判断需求归属，调用后始终新建会话。",
    ...(query ? { repoFilter: args.repo } : {}),
    ...(query && payload.repos.length + payload.workspaces.length === 0
      ? { warning: "过滤后没有候选；省略 repo 重试完整列表，不要猜路径。" }
      : {}),
  }, null, 2)
}

/** Tool definition factory: read-only discovery of existing routing targets. */
function registerWorktreeListTool(ctx) {
  return defineTool({
    name: "worktree_list",
    description:
      "列出 worktree 面板里已有的项目主工作树、分支 worktree、独立工作区及其最近会话标题，供 agent 按需求语义选择归属。每个仓库的 workspaceTitle 是用户手动标注的项目业务语义（如「大神 pc web 页面」），判断项目归属时优先看它，name 往往只是目录名。返回的 path 可原样传给 worktree_session。此工具不创建分支、worktree 或会话。",
    parameters: {
      repo: { type: "string", description: "可选项目名/路径/工作区标题过滤词（大小写不敏感的包含匹配，可写业务关键词如「大神」）；不确定项目时省略以列出全部候选。" },
    },
    output: WORKTREE_TASK_OUTPUT,
    timeoutMs: 60_000,
    execute: (args) => handleWorktreeList(ctx, args),
  })
}

/** Resolve a path only against targets that actually exist in the panel tree. */
async function findAgentTargetInTree(tree, requestedPath) {
  const key = await canonical(requestedPath)
  for (const repo of tree.repos ?? []) {
    if (await canonical(repo.path) === key) {
      return { kind: "主工作树", path: repo.path, title: repo.name, repo: repo.name, branch: repo.branch }
    }
    for (const worktree of repo.worktrees ?? []) {
      if (await canonical(worktree.path) === key) {
        return {
          kind: "分支 worktree",
          path: worktree.path,
          title: `${repo.name}/${worktree.branch ?? worktree.name}`,
          repo: repo.name,
          branch: worktree.branch ?? worktree.name,
        }
      }
    }
  }
  for (const workspace of tree.workspaces ?? []) {
    if (await canonical(workspace.path) === key) {
      return { kind: "独立工作区", path: workspace.path, title: workspace.name, repo: null, branch: null }
    }
  }
  return null
}

/** 把文本压成英文连字符命名的小写 slug：只保留 a-z0-9，其余（含中文）一律丢弃并转为连字符。 */
function slugify(text) {
  return String(text ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)
    .replace(/-+$/g, "")
}

/** 推断任务类型（fix | feature）：显式 kind 优先，否则按任务文本关键词。 */
function inferTaskKind(task, kind) {
  if (typeof kind === "string" && kind.trim() !== "") {
    const k = kind.trim().toLowerCase()
    if (["fix", "bug", "bugfix", "defect", "修复", "缺陷"].includes(k)) return "fix"
    return "feature"
  }
  const t = String(task ?? "").toLowerCase()
  if (/修复|解决|修正|fix|bug|缺陷|报错|崩溃|故障|问题/.test(t)) return "fix"
  return "feature"
}

/** Resolve the model for a new agent: deployment default, then the caller's model. */
function modelSelectionFor(ctx, exec) {
  let selection = null
  try {
    const sel = ctx.get("agentDefaultModel")?.currentSelection?.()
    if (sel?.provider && sel?.model) selection = sel
  } catch {
    /* fall through to caller model */
  }
  if (!selection) {
    const caller = exec?.agent?.options
    if (caller?.provider && caller?.model) selection = { provider: caller.provider, model: caller.model }
  }
  return selection
}

/** Resolve a requested preset, falling back to the deployment default. */
async function presetSelectionFor(ctx, preferred, strict = false) {
  const presets = ctx.get("agentPresets")
  if (!presets) return { presets: null, presetId: null }
  const candidates = []
  if (typeof preferred === "string" && preferred !== "") candidates.push(preferred)
  candidates.push(undefined)
  for (const candidate of candidates) {
    try {
      const preset = await presets.resolve(candidate)
      if (typeof preset?.id === "string" && preset.id !== "") return { presets, presetId: preset.id }
    } catch (error) {
      // A fork must not silently downgrade a missing source preset to a
      // different tool/permission composition. Only the default lookup falls back.
      if (strict && typeof candidate === "string") {
        throw new Error(`无法恢复来源会话的 agent preset「${candidate}」：${String(error?.message ?? error)}`)
      }
      /* try the next candidate */
    }
  }
  return { presets, presetId: null }
}

async function configureAgent(agentCtx, selection, presets, presetId) {
  installModelSelection(agentCtx, { current: selection, assembled: undefined })
  if (presetId !== null && presets) await presets.mount(agentCtx, presetId)
}

/**
 * Create and start a fresh session in an already materialized directory.
 * Shared by new-worktree and existing-target dispatch so model/preset selection,
 * workspace attachment and background task injection stay identical.
 */
async function startSessionTask(ctx, { target, workspaceObj, task, exec }) {
  const agents = ctx.get("agents")
  if (!agents) throw new Error("agents 服务不可用")
  const selection = modelSelectionFor(ctx, exec)
  if (!selection) throw new Error("无法确定模型：请先配置默认模型")
  const { presets, presetId } = await presetSelectionFor(ctx)

  const sessionId = SessionId(`session-${randomUUID()}`)
  const { agent } = await agents.create({
    sessionId,
    meta: { cwd: target, ...(presetId !== null ? { agentPreset: presetId } : {}) },
    agentOptions: { provider: selection.provider, model: selection.model },
    setup: async (agentCtx) => {
      await configureAgent(agentCtx, selection, presets, presetId)
    },
  })

  // 把刚创建的会话挂到目标工作区，否则它不在 sessionIds 里，
  // 依赖 workspace feed 的其它插件（如 dsh-gitlab 的 GitLab tab）会判定「没有 workspace」。
  if (workspaceObj) {
    try {
      await workspaceObj.attachSession(sessionId)
    } catch {
      /* best effort：挂不上不阻断任务 */
    }
  }

  // 等首轮就绪后注入任务；只排队唤醒，不等它跑完（后台运行）。
  await agent.whenIdle()
  agent.followup(createUserMessage({
    content: [{ type: "text", text: task }],
    source: { kind: "user" },
  }))
  return sessionId
}

/** Latest completed-turn boundary, matching DSH's own default fork point. */
function latestCompletedPrefixBoundary(events) {
  const lastTurnEnd = events.findLast((event) => event.type === "turn/end")
  if (lastTurnEnd === undefined) return undefined
  let boundary = lastTurnEnd.seq
  for (const next of events.slice(boundary + 1)) {
    if (next.type === "turn/start" || (next.type === "user/message" && next.surfaceOp === "append") || next.type === "agent/inbox/spliced") break
    boundary = next.seq
  }
  return boundary
}

const HANDOFF_IDLE_TIMEOUT_MS = 10 * 60 * 1000

/** Wait for the discussion turn to finish without leaving a handoff pending forever. */
function waitForSourceIdle(sourceAgent) {
  let timer = null
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error("等待当前会话结束本轮超时（10 分钟）；未创建交接会话，请结束当前回复后重试")), HANDOFF_IDLE_TIMEOUT_MS)
    timer.unref?.()
  })
  return Promise.race([Promise.resolve(sourceAgent.whenIdle()), timeout]).finally(() => {
    if (timer !== null) clearTimeout(timer)
  })
}

/** Recent parent → implementation-session handoffs, exposed in /tree for the client. */
// Share this state across plugin module reloads in the same Host process, so a
// hot-reloaded panel can see the old instance's in-flight handoff and cannot
// start the same child id twice. Across a real process restart the journal file
// is the source of truth.
const HANDOFF_RUNTIME_KEY = Symbol.for("dsh.worktree-panel.handoff-runtime.v1")
const handoffRuntime = globalThis[HANDOFF_RUNTIME_KEY] ??= {
  records: new Map(),
  pendingParents: new Set(),
  active: new Map(),
  loadPromise: null,
  persistChain: Promise.resolve(),
}
const handoffsBySession = handoffRuntime.records
const pendingHandoffParents = handoffRuntime.pendingParents
const HANDOFF_RETENTION_MS = 7 * 24 * 60 * 60 * 1000

function normalizeHandoffRecord(raw) {
  if (!raw || typeof raw !== "object") return null
  const parentSessionId = String(raw.parentSessionId ?? "")
  const sessionId = String(raw.sessionId ?? "")
  if (parentSessionId === "" || sessionId === "") return null
  const createdAt = Number.isFinite(raw.createdAt) ? raw.createdAt : Date.now()
  const status = ["scheduled", "forking", "ready", "started", "failed"].includes(raw.status) ? raw.status : "failed"
  return {
    parentSessionId,
    sessionId,
    repo: String(raw.repo ?? ""),
    branch: String(raw.branch ?? ""),
    path: String(raw.path ?? ""),
    workspaceId: raw.workspaceId == null ? null : String(raw.workspaceId),
    task: String(raw.task ?? ""),
    contextMode: ["full", "summary", "blank"].includes(raw.contextMode) ? raw.contextMode : "full",
    ...(typeof raw.digest === "string" ? { digest: raw.digest } : {}),
    ...(raw.parentArchived === true ? { parentArchived: true } : {}),
    ...(typeof raw.parentArchiveError === "string" ? { parentArchiveError: raw.parentArchiveError } : {}),
    status,
    ...(typeof raw.error === "string" && raw.error !== "" ? { error: raw.error } : {}),
    createdAt,
    updatedAt: Number.isFinite(raw.updatedAt) ? raw.updatedAt : createdAt,
  }
}

/**
 * Load the durable handoff journal once per Host plugin lifetime. The branch
 * and worktree are created before the fork runs, so losing this record across
 * a plugin reload would strand a worktree with no implementation session.
 */
function loadHandoffs() {
  if (handoffRuntime.loadPromise !== null) return handoffRuntime.loadPromise
  handoffRuntime.loadPromise = (async () => {
    try {
      const data = JSON.parse(await readFile(HANDOFFS_PATH, "utf8"))
      for (const raw of Array.isArray(data?.records) ? data.records : []) {
        const record = normalizeHandoffRecord(raw)
        if (record !== null) handoffsBySession.set(record.sessionId, record)
      }
    } catch {
      /* no journal yet, or unreadable: start empty */
    }
    return handoffsBySession
  })()
  return handoffRuntime.loadPromise
}

function persistHandoffs() {
  const snapshot = JSON.stringify({ version: 1, records: Array.from(handoffsBySession.values()) }, null, 2) + "\n"
  handoffRuntime.persistChain = handoffRuntime.persistChain.then(async () => {
    await mkdir(dirname(HANDOFFS_PATH), { recursive: true })
    const temporary = HANDOFFS_PATH + "." + process.pid + ".tmp"
    await writeFile(temporary, snapshot)
    await rename(temporary, HANDOFFS_PATH)
  }).catch((error) => {
    console.warn("dsh-worktree-panel: failed to persist handoff journal:", String(error?.message ?? error))
  })
  return handoffRuntime.persistChain
}

function handoffRecords(now = Date.now()) {
  let changed = false
  for (const [id, record] of handoffsBySession) {
    if (now - record.createdAt > HANDOFF_RETENTION_MS) {
      handoffsBySession.delete(id)
      changed = true
    }
  }
  while (handoffsBySession.size > 200) {
    handoffsBySession.delete(handoffsBySession.keys().next().value)
    changed = true
  }
  if (changed) void persistHandoffs()
  return Array.from(handoffsBySession.values(), (record) => ({ ...record }))
}

/** Compact text of recent user/assistant messages for the "summary" handoff. */
function handoffMessageText(event) {
  if (event?.type !== "user/message" && event?.type !== "assistant/message") return ""
  const data = event.data ?? {}
  const collect = (value, depth) => {
    if (depth > 5 || value == null) return ""
    if (typeof value === "string") return value
    if (Array.isArray(value)) return value.map((item) => collect(item, depth + 1)).filter(Boolean).join("\n")
    if (typeof value === "object") {
      if (value.type === "text" && typeof value.text === "string") return value.text
      if (value.content !== undefined) return collect(value.content, depth + 1)
      if (value.message !== undefined) return collect(value.message, depth + 1)
    }
    return ""
  }
  return collect(data.message ?? data.content ?? data.text, 0).trim()
}

function handoffDigest(events) {
  const lines = []
  for (const event of events) {
    const text = handoffMessageText(event).replace(/\s+/g, " ").trim()
    if (text === "") continue
    lines.push(`${event.type === "user/message" ? "用户" : "助手"}：${text.slice(0, 1800)}`)
  }
  return lines.slice(-12).join("\n").slice(-12000)
}

function buildHandoffPrompt(record, digest) {
  const context = record.contextMode === "blank"
    ? "这是在该 worktree 中新建的空白实施会话，不继承之前的讨论历史。"
    : record.contextMode === "summary"
      ? `以下是从原讨论自动摘录的最近已完成对话，不是完整历史：\n${digest}`
      : "继承的对话已经包含需求与方案。"
  return [
    "你正在新 worktree 中接手需求并继续实施。",
    `来源会话：${record.parentSessionId}`,
    `项目：${record.repo}`,
    `分支：${record.branch}`,
    `worktree 目录：${record.path}`,
    `工作区：${record.workspaceId ?? "(未注册)"}`,
    `交接标识：${record.sessionId}`,
    "",
    context,
    "下面是在新 worktree 中要执行的任务：",
    record.task,
    "",
    "请确认当前工作目录是上述 worktree，然后直接继续实施；不要回到主工作树修改文件，也不要重复已经完成的讨论。",
  ].join("\n")
}

/** Successful handoffs no longer need the planning conversation in the sidebar. */
async function archiveHandoffParent(ctx, record) {
  const registry = ctx.get("workspaceRegistry") ?? ctx.workspaceRegistry
  if (typeof registry?.archiveSession !== "function") {
    throw new Error("workspaceRegistry 不支持归档会话")
  }
  await registry.archiveSession(SessionId(String(record.parentSessionId)))
  record.parentArchived = true
  delete record.parentArchiveError
}

/** Name the handoff child after its worktree branch and pin that title. */
function nameHandoffChild(ctx, childAgent, branch) {
  const service = ctx.get("sessionTitle") ?? ctx.sessionTitle
  if (typeof service?.rename !== "function") return false
  const current = typeof service.get === "function" ? service.get(childAgent.session)?.title : undefined
  if (current !== branch) service.rename(childAgent.session, branch)
  return true
}

/** Best effort after completion and once on startup for older completed records. */
async function reconcileHandoffParents(ctx) {
  await loadHandoffs()
  let changed = false
  for (const record of handoffsBySession.values()) {
    if (record.status !== "started" || record.parentArchived === true) continue
    try {
      await archiveHandoffParent(ctx, record)
    } catch (error) {
      record.parentArchived = false
      record.parentArchiveError = String(error?.message ?? error)
    }
    changed = true
  }
  if (changed) {
    await persistHandoffs()
    invalidateTreeCache()
  }
}

async function handoffChildExists(ctx, childId) {
  const id = SessionId(String(childId))
  if (ctx.get("agents")?.get?.(id) || ctx.get("sessions")?.get?.(id)) return true
  try {
    const records = await ctx.get("sessionQuery").listSessions()
    return records.some((record) => String(record?.header?.id ?? record?.id ?? "") === String(id))
  } catch {
    return false
  }
}

/** Whether the child's durable log already contains this handoff's task prompt. */
async function handoffPromptAlreadyQueued(ctx, childId, marker) {
  const observation = await ctx.get("sessionQuery").observeSession(SessionId(String(childId)))
  try {
    const events = await observation.data.readEvents()
    return events.some((event) => handoffMessageText(event).includes("交接标识：" + marker))
  } finally {
    observation?.[Symbol.dispose]?.()
  }
}

/** Re-open an already persisted handoff child after a crash or retry. */
async function resumeHandoffChild(ctx, childId, selection) {
  const agents = ctx.get("agents")
  const id = SessionId(String(childId))
  const live = agents.get(id)
  if (live) return live
  let persistedPresetId
  let observation
  try {
    observation = await ctx.get("sessionQuery").observeSession(id)
    persistedPresetId = observation.projections?.values?.agentPreset ?? observation.header.agentPreset
  } finally {
    observation?.[Symbol.dispose]?.()
  }
  return await resumeContinuationAgent(ctx, id, persistedPresetId, selection)
}

/**
 * Fork the planning conversation *after its current turn has completed*, into
 * a Session whose immutable starting cwd is the new worktree. DSH workspace
 * membership is derived from that header cwd, so attaching this child to the
 * worktree workspace gives the correct official ownership (unlike
 * workingDirectory.set, which cannot re-home an existing Session).
 */
/** One active completion per child id across hot reloads of this plugin. */
function completeForkHandoff(ctx, recordOrId, sourceAgent = null) {
  const key = typeof recordOrId === "string" ? recordOrId : String(recordOrId?.sessionId ?? "")
  if (key === "") return Promise.resolve()
  const running = handoffRuntime.active.get(key)
  if (running) return running
  const task = completeForkHandoffInner(ctx, recordOrId, sourceAgent).finally(() => {
    if (handoffRuntime.active.get(key) === task) handoffRuntime.active.delete(key)
  })
  handoffRuntime.active.set(key, task)
  return task
}

async function completeForkHandoffInner(ctx, recordOrId, sourceAgent = null) {
  const record = typeof recordOrId === "string" ? handoffsBySession.get(recordOrId) : recordOrId
  if (!record) return
  const sourceId = SessionId(String(record.parentSessionId))
  const childId = SessionId(String(record.sessionId))
  const target = String(record.path)
  let observation = null
  let childHandle = null
  let handedOff = false
  pendingHandoffParents.add(String(sourceId))
  try {
    if (sourceAgent) await waitForSourceIdle(sourceAgent)
    else {
      const liveParent = ctx.get("agents")?.get?.(sourceId)
      if (liveParent?.status === "running") await waitForSourceIdle(liveParent)
    }
    record.status = "forking"
    delete record.error
    record.updatedAt = Date.now()
    await persistHandoffs()
    invalidateTreeCache()
    const sessionQuery = ctx.get("sessionQuery")
    const agents = ctx.get("agents")
    if (typeof sessionQuery?.observeSession !== "function" || typeof agents?.createFromData !== "function") {
      throw new Error("当前 DSH 不支持带上下文的会话交接（缺少 session fork 能力）")
    }
    const selection = modelSelectionFor(ctx, null)
    if (!selection) throw new Error("无法确定模型：请先配置默认模型")
    let childAgent = null
    let digest = typeof record.digest === "string" ? record.digest : ""
    const childAlready = await handoffChildExists(ctx, childId)
    if (childAlready) {
      childAgent = await resumeHandoffChild(ctx, childId, selection)
      if (record.contextMode === "summary" && digest === "") {
        observation = await sessionQuery.observeSession(sourceId)
        const events = await observation.data.readEvents()
        const at = latestCompletedPrefixBoundary(events)
        if (at !== undefined) {
          digest = handoffDigest(events.slice(0, at + 1))
          record.digest = digest
          await persistHandoffs()
        }
      }
    } else {
      let sourcePreset
      let childData = null
      if (record.contextMode === "full" || record.contextMode === "summary") {
        observation = await sessionQuery.observeSession(sourceId)
        const events = await observation.data.readEvents()
        const at = latestCompletedPrefixBoundary(events)
        if (at === undefined) throw new Error("当前讨论会话还没有已完成的轮次可供交接")
        // The header records the preset the Session was created with. A user
        // may switch presets later, so prefer the current projection.
        sourcePreset = observation.projections?.values?.agentPreset !== undefined
          ? observation.projections.values.agentPreset
          : observation.header.agentPreset
        if (record.contextMode === "summary") {
          digest = handoffDigest(events.slice(0, at + 1))
          if (digest === "") throw new Error("讨论会话没有可用于摘要的用户或助手文本")
          record.digest = digest
          await persistHandoffs()
        } else {
          const { presets, presetId } = await presetSelectionFor(ctx, sourcePreset, true)
          childData = await observation.data.fork(childId, {
            at,
            meta: { cwd: target, ...(presetId !== null ? { agentPreset: presetId } : {}) },
          })
          childHandle = await agents.createFromData(childData, {
            mode: "create",
            agentOptions: { provider: selection.provider, model: selection.model },
            setup: async (agentCtx) => {
              await configureAgent(agentCtx, selection, presets, presetId)
            },
          })
          childAgent = childHandle.agent
        }
      }
      if (childAgent === null) {
        const { presets, presetId } = await presetSelectionFor(
          ctx,
          record.contextMode === "summary" ? sourcePreset : undefined,
          record.contextMode === "summary",
        )
        if (typeof agents.create !== "function") throw new Error("agents 服务不支持新建会话")
        childHandle = await agents.create({
          sessionId: childId,
          meta: { cwd: target, ...(presetId !== null ? { agentPreset: presetId } : {}) },
          agentOptions: { provider: selection.provider, model: selection.model },
          setup: async (agentCtx) => {
            await configureAgent(agentCtx, selection, presets, presetId)
          },
        })
        childAgent = childHandle.agent
      }
    }
    let workspaceObj = null
    try {
      const registry = ctx.get("workspaceRegistry")
      workspaceObj = registry?.get?.(record.workspaceId) ?? await resolveWorkspaceByPath(ctx, target)
    } catch {
      /* resolved below with a clearer error */
    }
    if (!workspaceObj) throw new Error(`找不到目标 worktree 工作区：${target}`)
    record.workspaceId = workspaceObj.id ?? record.workspaceId
    // Fork copies the parent's completed events, including any earlier
    // `workspace-root/change`. The child header points at the new worktree,
    // but replaying those inherited events would leave its effective cwd in
    // the parent's old worktree. Commit the target as the child's last cwd
    // event before attaching and queuing its task.
    const workingDirectory = ctx.get("workingDirectory")
    if (!workingDirectory || typeof workingDirectory.set !== "function") {
      throw new Error("workingDirectory 服务不可用，无法把交接会话的工作目录切到 worktree")
    }
    await workingDirectory.set(childAgent, target)
    if (!nameHandoffChild(ctx, childAgent, record.branch)) {
      console.warn("dsh-worktree-panel: sessionTitle service unavailable; handoff child keeps its inherited title")
    }
    await workspaceObj.attachSession(childId)
    record.status = "ready"
    record.updatedAt = Date.now()
    await persistHandoffs()
    invalidateTreeCache()
    const alreadyQueued = childAlready
      && await handoffPromptAlreadyQueued(ctx, childId, String(childId))
    if (!alreadyQueued) {
      await childAgent.whenIdle()
      childAgent.followup(createUserMessage({
        content: [{ type: "text", text: buildHandoffPrompt(record, digest) }],
        source: { kind: "user" },
      }))
    }
    record.status = "started"
    record.updatedAt = Date.now()
    handedOff = true
    try {
      await archiveHandoffParent(ctx, record)
    } catch (error) {
      // The child is already running; keep the handoff successful and record
      // why the planning session could not be hidden for a later retry.
      record.parentArchived = false
      record.parentArchiveError = String(error?.message ?? error)
    }
    await persistHandoffs()
    invalidateTreeCache()
  } catch (error) {
    const message = String(error?.message ?? error)
    if (childHandle !== null && !handedOff && typeof childHandle.dispose === "function") {
      try {
        await childHandle.dispose()
      } catch (disposeError) {
        console.warn("dsh-worktree-panel: failed to dispose unfinished handoff child:", String(disposeError?.message ?? disposeError))
      }
    }
    record.status = "failed"
    record.error = message
    record.updatedAt = Date.now()
    await persistHandoffs()
    invalidateTreeCache()
    console.warn("dsh-worktree-panel: fork handoff failed:", message)
  } finally {
    pendingHandoffParents.delete(String(sourceId))
    try {
      observation?.[Symbol.dispose]?.()
    } catch {
      /* observation disposal is best effort */
    }
  }
}

/** Retry a failed handoff and reuse its existing worktree/child idempotently. */
async function retryHandoff(ctx, sessionId) {
  await loadHandoffs()
  const record = handoffsBySession.get(String(sessionId))
  if (!record) throw new Error("未找到该交接记录")
  if (record.status !== "failed") throw new Error("只有失败的交接可以重试")
  if (pendingHandoffParents.has(record.parentSessionId)) throw new Error("该会话已有正在进行的交接")
  record.status = "scheduled"
  delete record.error
  record.updatedAt = Date.now()
  await persistHandoffs()
  invalidateTreeCache()
  const liveParent = ctx.get("agents")?.get?.(SessionId(record.parentSessionId)) ?? null
  void completeForkHandoff(ctx, record, liveParent)
  return record
}

/** Drop a failed/old handoff journal entry; never deletes sessions or worktrees. */
async function dismissHandoff(ctx, sessionId) {
  await loadHandoffs()
  const record = handoffsBySession.get(String(sessionId))
  if (!record) return false
  if (record.status === "scheduled" || record.status === "forking" || record.status === "ready") {
    throw new Error("交接仍在进行，不能忽略")
  }
  handoffsBySession.delete(String(sessionId))
  await persistHandoffs()
  invalidateTreeCache()
  return true
}

/** Resume journal entries left pending by a previous Host process or reload. */
async function recoverPendingHandoffs(ctx) {
  await loadHandoffs()
  for (const record of Array.from(handoffsBySession.values())) {
    if (!["scheduled", "forking", "ready"].includes(record.status)) continue
    if (pendingHandoffParents.has(record.parentSessionId)) continue
    const liveParent = ctx.get("agents")?.get?.(SessionId(record.parentSessionId)) ?? null
    void completeForkHandoff(ctx, record, liveParent)
  }
}

/**
 * Spawn a branch + git worktree, register it as a DSH workspace, then create
 * and start a fresh session rooted in that worktree with the given task.
 *
 * Runs the new session in the background (fire-and-forget): the tool returns
 * immediately after queueing the task, and the new agent loop keeps running
 * under the host. Uses the deployment-default model and agent preset.
 */
async function handleWorktreeTask(ctx, args, exec) {
  const repoName = String(args.repo ?? "").trim()
  const task = String(args.task ?? "").trim()
  if (!repoName) throw new Error("请提供项目名 repo")
  if (!task) throw new Error("请提供任务描述 task")
  const manifest = await loadManifestSeeded(ctx)
  const repo = manifest.repos.find((r) => r.name === repoName)
  if (!repo) throw new Error(`未找到项目：${repoName}`)
  const taskMode = worktreeTaskModeOf(manifest)
  const contextMode = ["summary", "blank"].includes(args.contextMode) ? args.contextMode : "full"
  // Fork 交接的分支名必须先在对话中确认后显式传入，避免在研究清楚前静默命名。
  let branch = String(args.branch ?? "").trim()
  if (!branch && taskMode === "fork") {
    throw new Error("fork 交接前请先在对话中与用户确认分支名，再把确认后的英文 branch 传给 worktree_task（不会静默生成）")
  }
  // 兼容模式：缺省按 kind/任务自动推断为 fix/<slug> 或 feature/<slug>。
  if (!branch) {
    const kind = inferTaskKind(task, args.kind)
    const slug = slugify(task)
    if (!slug) {
      throw new Error(`无法从任务自动生成英文分支名，请显式传入英文 branch 参数（如 fix/login-page-crash 或 feature/export-pdf）。`)
    }
    branch = `${kind}/${slug}`
  }
  if (!BRANCH_NAME_RE.test(branch)) throw new Error(`非法分支名（需英文，用连字符连接，如 fix/login-page-crash）：${branch}`)

  const workingDirectory = ctx.get("workingDirectory")
  const callerAgent = exec && exec.agent
  const sourceId = callerAgent !== undefined ? String(callerAgent.session?.id ?? callerAgent.id ?? "") : ""
  if (taskMode === "fork") {
    await loadHandoffs()
    if (callerAgent === undefined || typeof callerAgent.whenIdle !== "function" || sourceId === "") {
      throw new Error("当前会话无法交接新 worktree：缺少可 fork 的调用会话。请在设置中切换创建方式。")
    }
    if (typeof ctx.get("sessionQuery")?.observeSession !== "function" || typeof ctx.get("agents")?.createFromData !== "function") {
      throw new Error("当前会话无法交接新 worktree：DSH 缺少 session fork 能力")
    }
    if (pendingHandoffParents.has(sourceId)) {
      throw new Error("当前会话已有一个等待接手的 worktree，请等待本轮交接完成后再创建新的 worktree。")
    }
  }
  if (taskMode === "enter-current") {
    if (callerAgent === undefined) {
      throw new Error("当前会话无法进入新 worktree：缺少调用会话。可在插件设置中把创建方式改为「新建会话」。")
    }
    if (workingDirectory === undefined || typeof workingDirectory.set !== "function") {
      throw new Error("当前会话无法进入新 worktree：workingDirectory 服务不可用。可在插件设置中把创建方式改为「新建会话」。")
    }
  }

  // 1. 创建分支 + worktree。
  const root = await gitCommonRoot(repo.path)
  if (root === null) throw new Error(`项目不是有效的 git 仓库：${repo.path}`)
  const mainState = await porcelainState(root)
  const dirtyNote = mainState.dirty != null && mainState.dirty > 0
    ? `注意：主工作树有 ${mainState.dirty} 个未提交改动，它们不会带入新 worktree。`
    : ""
  const target = worktreePathFor(manifest, repo, branch)
  if (existsSync(target)) {
    const clash = await siblingCollisionBranch(manifest, repo, branch)
    if (clash) {
      throw new Error(`分支名折叠冲突：${branch} 与 ${clash} 都映射到同一目录 ${target}`)
    }
    throw new Error(`该分支的 worktree 已存在：${target}`)
  }
  const hasBranch = (await git(["rev-parse", "--verify", "--quiet", `refs/heads/${branch}`], root)).ok
  let baseNote = ""
  if (!hasBranch) {
    const prepared = await prepareNewBranchBase(root, typeof args.base === "string" ? args.base : undefined)
    const created = await git(["branch", branch, prepared.baseRef], root)
    if (!created.ok) throw new Error(`创建分支失败：${created.error}`)
    baseNote = prepared.fetchedRemote
      ? `基准：${prepared.baseRef}（已从 ${prepared.fetchedRemote} 拉取）`
      : `基准：${prepared.baseRef}（本地）`
  } else {
    const refreshed = await refreshExistingBranch(root, branch)
    if (refreshed.fetchedRemote) {
      baseNote = refreshed.updated
        ? `已从 ${refreshed.fetchedRemote} 拉取并快进分支 ${branch}`
        : `已从 ${refreshed.fetchedRemote} 拉取（本地分支无可快进更新）`
    }
  }
  await mkdir(dirname(target), { recursive: true })
  const added = await git(["worktree", "add", target, branch], root)
  if (!added.ok) throw new Error(`创建 worktree 失败：${added.error}`)

  // 2. 把该 worktree 注册为 DSH 工作区（这样会话归到它的下面、可开新会话）。
  let workspaceId = null
  let workspaceObj = null
  try {
    const key = await canonical(target)
    const existing = await resolveWorkspaceByPath(ctx, key)
    if (existing) {
      workspaceId = existing.id
      workspaceObj = existing
    } else {
      const ws = await ctx.workspaceRegistry.create(target, `${repo.name}/${branch}`)
      workspaceId = ws.id
      workspaceObj = ws
    }
  } catch (error) {
    throw new Error(`注册 worktree 工作区失败：${String(error)}`)
  }

  // 3. 默认交接：讨论仍在当前会话中完成；本轮结束后 fork 一个以 worktree
  // 为初始目录的子会话，继承讨论上下文并归属新工作区，再自动开始实施。
  if (taskMode === "fork") {
    const childId = SessionId(`session-${randomUUID()}`)
    // attachSession validates header.cwd against the registry's canonical
    // workspace path; never give the fork a symlink spelling of that path.
    const forkPath = typeof workspaceObj?.path === "string" && workspaceObj.path !== "" ? workspaceObj.path : target
    handoffsBySession.set(String(childId), {
      parentSessionId: sourceId,
      sessionId: String(childId),
      repo: repo.name,
      branch,
      path: forkPath,
      workspaceId: workspaceId ?? workspaceObj?.id ?? null,
      task,
      contextMode,
      status: "scheduled",
      createdAt: Date.now(),
      updatedAt: Date.now(),
    })
    pendingHandoffParents.add(sourceId)
    await persistHandoffs()
    invalidateTreeCache()
    const record = handoffsBySession.get(String(childId))
    void completeForkHandoff(ctx, record, callerAgent)
    return [
      "已创建 worktree，将在本轮对话结束后自动交接到新会话：",
      `项目：${repo.name}  分支：${branch}`,
      ...(baseNote ? [baseNote] : []),
      ...(dirtyNote ? [dirtyNote] : []),
      `worktree 目录：${forkPath}`,
      `目标工作区：${workspaceId ?? "(未注册)"}`,
      `即将创建的实施会话：${String(childId)}`,
      `任务：${task}`,
      "",
      "当前会话保留在原工作区，作为需求讨论记录。本轮请正常结束回复，不要继续在当前会话实施，也不要再调用 worktree_session 或 worktree_task。交接完成后会在新的 worktree 会话中继承本轮已完成的对话并自动继续；若新会话没有自动打开，可在该 worktree 分支下点击它。",
    ].join("\n")
  }

  // 3b. 兼容设置：把当前会话的工作目录切到新 worktree，不新建会话。
  if (taskMode === "enter-current") {
    let entered = target
    try {
      entered = await workingDirectory.set(callerAgent, target)
    } catch (error) {
      throw new Error(`当前会话进入新 worktree 失败：${String(error)}。新 worktree 仍保留在 ${target}`)
    }
    invalidateTreeCache()
    return [
      "已在当前会话中进入新 worktree，未新建会话：",
      `项目：${repo.name}  分支：${branch}`,
      ...(baseNote ? [baseNote] : []),
      ...(dirtyNote ? [dirtyNote] : []),
      `worktree 目录：${entered}`,
      `当前会话：${String(callerAgent.id ?? "")}`,
      `工作区：${workspaceId ?? "(未注册)"}`,
      `任务：${task}`,
    ].join("\n")
  }

  // 3c. 兼容设置「新建会话」：在该目录下新建并启动一个空白会话，默认模型 + 默认预设。
  const sessionId = await startSessionTask(ctx, { target, workspaceObj, task, exec })

  invalidateTreeCache()

  return [
    "已在 worktree 中新建会话并开始任务：",
    `项目：${repo.name}  分支：${branch}`,
    ...(baseNote ? [baseNote] : []),
    ...(dirtyNote ? [dirtyNote] : []),
    `worktree 目录：${target}`,
    `新会话：${String(sessionId)}`,
    `工作区：${workspaceId ?? "(未注册)"}`,
    `任务：${task}`,
  ].join("\n")
}

/** Tool definition factory bound to the plugin context. */
function registerWorktreeTaskTool(ctx) {
  return defineTool({
    name: "worktree_task",
    description:
      "为指定项目创建一个新分支和 git worktree 并注册为工作区。创建前会 fetch/prune 相关远端，新分支默认基于该基准分支最新的远端跟踪提交（不会强行改动主工作树的本地分支），已有分支只在可快进时先快进。默认（worktreeTaskMode=fork）会在本轮结束后从当前讨论会话 fork 一个继承已完成对话历史的新会话，以新 worktree 为初始目录、归属该 worktree 的工作区并自动注入 task 开始实施；原会话留在原工作区。可在当前主工作树会话中先讨论需求、确定分支名后再调用；调用后正常结束本轮，不要继续在当前会话实施，也不要再调用 worktree_session。兼容模式 enter-current 只切换同一会话的当前工作目录（官方工作区归属不变）；new-session 另开空白会话（不继承对话）。用于用户要求「创建 worktree 并修复/实现 xxx」时隔离工作。分支名必须为英文、用小写连字符命名：修复类 → fix/<kebab>，实现/功能类 → feature/<kebab>。fork 模式缺 branch 会直接拒绝，必须先与用户确认；仅兼容模式允许按 kind/任务自动推断。",
    parameters: {
      repo: { type: "string", required: true, description: "worktree 面板中的项目名。" },
      task: { type: "string", required: true, description: "在该 worktree 新会话中要完成的任务（修复/实现内容）。" },
      branch: { type: "string", description: "分支名（必须英文、小写连字符）。修复类 fix/<kebab>，功能类 feature/<kebab>。fork 模式必填且必须已在对话中与用户确认；兼容模式缺省才自动推断。" },
      contextMode: { type: "string", enum: ["full", "summary", "blank"], description: "可选：full（默认）完整继承已完成对话；summary 只带最近对话摘录；blank 不继承历史的新空白实施会话。" },
      kind: { type: "string", description: "任务类型：fix | feature。省略时按任务内容推断（含「修复/解决/缺陷」等则为 fix，其余视为 feature）。" },
      base: { type: "string", description: "新分支基于的基准分支/引用；缺省用主工作树当前分支。创建前会 fetch，优先以该分支最新的远端 upstream 创建；传 HEAD 可基于当前本地提交。" },
    },
    output: WORKTREE_TASK_OUTPUT,
    timeoutMs: 60_000,
    execute: (args, exec) => handleWorktreeTask(ctx, args, exec),
  })
}

/** Spawn in an existing main/worktree/standalone workspace selected from worktree_list. */
async function handleWorktreeSession(ctx, args, exec) {
  const requestedPath = String(args.path ?? "").trim()
  const task = String(args.task ?? "").trim()
  if (!requestedPath) throw new Error("请提供 worktree_list 返回的目标目录 path")
  if (!isAbsolute(requestedPath)) throw new Error(`path 必须是绝对路径：${requestedPath}`)
  if (!task) throw new Error("请提供任务描述 task")

  const target = await findAgentTargetInTree(await buildTreeCached(ctx), requestedPath)
  if (!target) {
    throw new Error(`目录不在 worktree 面板的已有目标中：${requestedPath}。请先重新调用 worktree_list 并原样选择返回的 path；如需新分支/新 worktree，改用 worktree_task。`)
  }
  if (!existsSync(target.path) || !statSync(target.path).isDirectory()) {
    throw new Error(`目标目录已不存在或不是目录：${target.path}，请重新调用 worktree_list`)
  }

  let workspaceObj = await resolveWorkspaceByPath(ctx, target.path)
  if (!workspaceObj) {
    try {
      workspaceObj = await ctx.workspaceRegistry.create(target.path, target.title)
    } catch (error) {
      throw new Error(`注册目标工作区失败：${String(error)}`)
    }
  }

  const sessionId = await startSessionTask(ctx, {
    target: target.path,
    workspaceObj,
    task,
    exec,
  })
  invalidateTreeCache()

  return [
    "已在已有工作区中新建会话并开始任务：",
    `目标：${target.kind}`,
    ...(target.repo ? [`项目：${target.repo}`] : []),
    ...(target.branch ? [`分支：${target.branch}`] : []),
    `目录：${target.path}`,
    `新会话：${String(sessionId)}`,
    `工作区：${workspaceObj.id}`,
    `任务：${task}`,
  ].join("\n")
}

/** Tool definition factory: create a session without creating a branch/worktree. */
function registerWorktreeSessionTool(ctx) {
  return defineTool({
    name: "worktree_session",
    description:
      "在 worktree 面板已有的项目主工作树、分支 worktree 或独立工作区下新建一个 DSH 会话，自动注入任务并后台开始工作。用于根据需求自动匹配已有工作区后派单；不会复用已有会话，也不会创建分支或 worktree。path 必须先通过 worktree_list 获取。",
    parameters: {
      path: { type: "string", required: true, description: "worktree_list 返回的目标目录绝对路径，必须原样传入，不要猜测或拼接。" },
      task: { type: "string", required: true, description: "在目标目录的新会话中要完成的完整任务描述。" },
    },
    output: WORKTREE_TASK_OUTPUT,
    timeoutMs: 60_000,
    execute: (args, exec) => handleWorktreeSession(ctx, args, exec),
  })
}

// ---------------------------------------------------------------------------
// Continue an existing panel session without minting a new session identity.
// ---------------------------------------------------------------------------

/** Resolve the same model fallback used for new worktree sessions. */
function continuationModelSelection(ctx, exec) {
  const defaultModel = ctx.get("agentDefaultModel")
  try {
    const selection = defaultModel?.currentSelection?.()
    if (selection?.provider && selection?.model) return selection
  } catch {
    /* fall through to the caller's model */
  }
  const caller = exec?.agent?.options
  if (caller?.provider && caller?.model) return { provider: caller.provider, model: caller.model }
  throw new Error("无法确定模型：请先配置默认模型")
}

/** Prefer the persisted preset; fall back to the deployment default if it disappeared. */
async function continuationPreset(ctx, persistedPresetId) {
  const presets = ctx.get("agentPresets")
  if (!presets) return { presets: undefined, presetId: null }
  try {
    return { presets, presetId: (await presets.resolve(persistedPresetId)).id }
  } catch {
    try {
      return { presets, presetId: (await presets.resolve(undefined)).id }
    } catch {
      return { presets, presetId: null }
    }
  }
}

/** Resume a cold session, tolerating a concurrent live publication. */
async function resumeContinuationAgent(ctx, sessionId, persistedPresetId, selection) {
  const agents = ctx.get("agents")
  if (!agents) throw new Error("agents 服务不可用")
  const { presets, presetId } = await continuationPreset(ctx, persistedPresetId)
  const setup = async (agentCtx) => {
    installModelSelection(agentCtx, { current: selection, assembled: undefined })
    if (presets && presetId !== null) await presets.mount(agentCtx, presetId)
  }
  try {
    return (await agents.resume({
      resumeSessionId: sessionId,
      agentOptions: { provider: selection.provider, model: selection.model },
      setup,
    })).agent
  } catch (error) {
    // Another caller may have resumed the same session between our observation
    // and resume. Continue that exact live agent rather than creating another.
    if (error?.name === "SessionAlreadyOwnedError") {
      const live = agents.get(sessionId)
      if (live) return live
    }
    throw error
  }
}

/**
 * Append a normal follow-up to an existing panel session.
 * Running agents queue it for a later turn; idle agents start immediately;
 * persisted-only sessions are resumed first. No new session id is ever minted.
 */
async function handleWorktreeSessionContinue(ctx, args, exec) {
  const rawSessionId = String(args.sessionId ?? "").trim()
  const task = String(args.task ?? "").trim()
  if (!rawSessionId) throw new Error("请提供 worktree_list 返回的已有会话 sessionId")
  if (!task) throw new Error("请提供要追加到原会话的任务描述 task")

  const agents = ctx.get("agents")
  if (!agents) throw new Error("agents 服务不可用")
  const sessionId = SessionId(rawSessionId)

  // Observe before touching the live registry: this proves existence, rejects
  // subagents and binds the session to a directory owned by the panel.
  let observation
  let target
  let persistedPresetId
  try {
    observation = await ctx.sessionQuery.observeSession(sessionId)
    if (observation.header.id !== sessionId || isSubagentSession(observation.header)) {
      throw new Error(`会话不能通过 worktree_session_continue 继续：${rawSessionId}`)
    }
    target = await findAgentTargetInTree(await buildTreeCached(ctx), observation.header.cwd)
    if (!target) {
      throw new Error(`会话不属于 worktree 面板的已有目标目录：${observation.header.cwd ?? "(无 cwd)"}`)
    }
    persistedPresetId = observation.projections?.values?.agentPreset
  } catch (error) {
    throw new Error(`无法继续会话 ${rawSessionId}：${String(error?.message ?? error)}`)
  } finally {
    observation?.dispose?.()
  }

  const live = agents.get(sessionId)
  const wasRunning = live?.status === "running"
  const agent = live ?? await resumeContinuationAgent(
    ctx,
    sessionId,
    persistedPresetId,
    continuationModelSelection(ctx, exec),
  )

  // A cold resume mirrors first-turn startup; waiting for its initial idle
  // boundary ensures setup is ready before the follow-up is queued.
  if (!live) await agent.whenIdle()
  agent.followup(createUserMessage({
    content: [{ type: "text", text: task }],
    source: { kind: "user" },
  }))

  const delivery = live ? (wasRunning ? "运行中，已排为后续轮次" : "空闲，已开始新轮次") : "已恢复原会话并投递任务"
  invalidateTreeCache()
  return [
    "已在原会话中追加任务（未创建新会话）：",
    `会话：${rawSessionId}`,
    `目录：${target.path}`,
    `状态：${delivery}`,
    `任务：${task}`,
  ].join("\n")
}

/** Tool definition factory: continue an existing session by exact id. */
function registerWorktreeSessionContinueTool(ctx) {
  return defineTool({
    name: "worktree_session_continue",
    description:
      "在 worktree 面板已有的某个 DSH 会话上继续，向原 session 追加任务并唤醒它，不创建新会话、分支或 worktree。sessionId 必须原样取自 worktree_list。会话运行中则排为后续轮次，空闲则立即开始；已持久化但不在内存中的会话先 resume 再继续。用于「在已有 session 上继续」「续聊某个会话」，不要用于另起新会话。",
    parameters: {
      sessionId: { type: "string", required: true, description: "worktree_list 返回的已有会话 id，必须原样传入。" },
      task: { type: "string", required: true, description: "要追加到原会话的完整任务描述。" },
    },
    output: WORKTREE_TASK_OUTPUT,
    timeoutMs: 60_000,
    execute: (args, exec) => handleWorktreeSessionContinue(ctx, args, exec),
  })
}

/**
 * Upgrade a legacy enter-current session (same session id, cwd moved into a
 * worktree but official workspace still its original main workspace) into a
 * fork handoff owned by that worktree. The old session stays as the planning
 * record; a new child gets the correct workspace and continues the task.
 */
async function handleConvertWorktreeSession(ctx, args, exec) {
  const callerAgent = exec?.agent
  const rawSessionId = String(args.sessionId ?? callerAgent?.id ?? "").trim()
  if (rawSessionId === "") throw new Error("请提供要转换的旧会话 sessionId")
  const task = String(args.task ?? "").trim() || "继续之前会话中已经确认的需求实施，请先查看继承的对话上下文。"
  const contextMode = ["summary", "blank"].includes(args.contextMode) ? args.contextMode : "full"
  await loadHandoffs()
  if (pendingHandoffParents.has(rawSessionId)) throw new Error("该会话已有正在进行的交接")
  const priorHandoff = Array.from(handoffsBySession.values()).find((record) => record.parentSessionId === rawSessionId)
  if (priorHandoff) {
    throw new Error(priorHandoff.status === "failed"
      ? "该会话已有失败的交接记录，请在交接状态卡中重试，不要重复转换"
      : "该会话已经交接过，请直接使用已有实施会话")
  }
  const tree = await buildTreeCached(ctx)
  const sessions = await sessionMap(ctx)
  let repo = null
  let wt = null
  for (const candidate of tree.repos ?? []) {
    for (const worktree of candidate.worktrees ?? []) {
      const cwdSessions = sessionsUnder(sessions.byCwd, await canonical(worktree.path))
      if (cwdSessions.some((session) => String(session.id) === rawSessionId)) {
        repo = candidate
        wt = worktree
        break
      }
    }
    if (wt) break
  }
  if (repo === null || wt === null) throw new Error("该会话不属于任何分支 worktree，无需转换工作区归属")
  const key = await canonical(wt.path)
  let workspaceObj = ctx.get("workspaceRegistry")?.get?.(wt.workspaceId) ?? await resolveWorkspaceByPath(ctx, key)
  if (!workspaceObj) {
    workspaceObj = await ctx.workspaceRegistry.create(wt.path, `${repo.name}/${wt.branch ?? wt.name}`)
  }
  if (Array.isArray(workspaceObj.sessionIds) && workspaceObj.sessionIds.some((id) => String(id) === rawSessionId)) {
    throw new Error("该会话的官方工作区已属于这个 worktree，无需转换")
  }
  const sourceAgent = ctx.get("agents")?.get?.(SessionId(rawSessionId)) ?? (callerAgent?.id === rawSessionId ? callerAgent : null)
  const childId = SessionId(`session-${randomUUID()}`)
  const record = {
    parentSessionId: rawSessionId,
    sessionId: String(childId),
    repo: repo.name,
    branch: String(wt.branch ?? wt.name),
    path: typeof workspaceObj.path === "string" ? workspaceObj.path : key,
    workspaceId: workspaceObj.id ?? null,
    task,
    contextMode,
    status: "scheduled",
    createdAt: Date.now(),
    updatedAt: Date.now(),
  }
  handoffsBySession.set(String(childId), record)
  pendingHandoffParents.add(rawSessionId)
  await persistHandoffs()
  invalidateTreeCache()
  void completeForkHandoff(ctx, record, sourceAgent)
  return [
    "已安排把这条旧会话转换为 worktree 实施会话：",
    `原会话：${rawSessionId}（留在原工作区，标记为已交接）`,
    `项目：${repo.name}  分支：${record.branch}`,
    `worktree 目录：${record.path}`,
    `即将创建的实施会话：${String(childId)}`,
    "本轮结束后会继承已完成对话、绑定到该 worktree 工作区并自动继续实施；旧会话 ID 不会被修改。",
  ].join("\n")
}

function registerWorktreeConvertTool(ctx) {
  return defineTool({
    name: "worktree_convert_session",
    description:
      "把一条通过旧 enter-current 模式进入 worktree 的会话转换为正确的 worktree 工作区归属：保留原会话作为讨论记录，本轮结束后 fork 一个继承已完成历史的实施子会话，绑定到原分支的 worktree 工作区并继续任务。适用于用户说「把这条旧会话转到 worktree」「修正会话工作区归属」「继续旧分支会话」等场景。默认 sessionId 为当前会话；如果目标会话仍是主工作树会话，则无需转换。",
    parameters: {
      sessionId: { type: "string", description: "要转换的旧会话 id（可选，默认当前会话）。必须是 worktree 面板中处于分支 worktree 下的会话。" },
      task: { type: "string", description: "可选：新会话要执行的任务，缺省为继续原会话中已确认的实施。" },
      contextMode: { type: "string", enum: ["full", "summary", "blank"], description: "可选：full（默认，完整继承）| summary（最近对话摘录）| blank（空白）" },
    },
    output: WORKTREE_TASK_OUTPUT,
    timeoutMs: 60_000,
    execute: (args, exec) => handleConvertWorktreeSession(ctx, args, exec),
  })
}

/** worktree_remove 的 execute 体：复用 handleRemoveWorktree，把 [code,payload] 映射为结果/错误。 */
async function handleWorktreeRemove(ctx, args) {
  const repo = String(args.repo ?? "")
  const branch = String(args.branch ?? "")
  const force = args.force === true
  const [code, payload] = await handleRemoveWorktree(ctx, { repo, branch, force })
  if (code >= 200 && code < 300) {
    invalidateTreeCache()
    return `已删除 worktree：项目 ${repo} / 分支 ${branch}${force ? "（force）" : ""}`
  }
  throw new Error(payload?.error ?? `删除 worktree 失败（HTTP ${code}）`)
}

/** Tool definition factory: symmetric counterpart of worktree_task. */
function registerWorktreeRemoveTool(ctx) {
  return defineTool({
    name: "worktree_remove",
    description:
      "删除指定项目下某分支的 git worktree（含 prune，并按需注销其 DSH 工作区）。若该目录有会话正在运行且未传 force 会被拒绝。用于用户要求「删除/移除 worktree」、「清理隔离分支」时。",
    parameters: {
      repo: { type: "string", required: true, description: "worktree 面板中的项目名。" },
      branch: { type: "string", required: true, description: "要删除的 worktree 对应分支名（如 fix/login-page-crash）。" },
      force: { type: "boolean", description: "是否强制删除（忽略运行中会话，并会丢弃未提交改动）。缺省 false。" },
    },
    output: WORKTREE_TASK_OUTPUT,
    timeoutMs: 60_000,
    execute: (args, exec) => handleWorktreeRemove(ctx, args),
  })
}

// ---------------------------------------------------------------------------
// config (worktree 落盘位置)
// ---------------------------------------------------------------------------

/** 由 worktreeRoot 取值归一出模式名：project（项目内）/ global（全局）/ sibling（同级）。 */
function modeOfRoot(worktreeRoot) {
  if (isSiblingRoot(worktreeRoot)) return "sibling"
  return String(worktreeRoot ?? "").trim() === "" ? "project" : "global"
}

/** 读取 worktree 落盘配置：空 worktreeRoot = 项目内 .dsh/workspaces。 */
async function handleGetConfig(ctx) {
  const manifest = await loadManifest()
  const worktreeRoot = typeof manifest.worktreeRoot === "string" ? manifest.worktreeRoot : ""
  return { worktreeRoot, mode: modeOfRoot(worktreeRoot), worktreeTaskMode: worktreeTaskModeOf(manifest) }
}

/**
 * 更新 worktree 落盘位置：
 * - 空字符串 = 恢复项目内 `<项目>/.dsh/workspaces`
 * - `@sibling` = 主工作树同级 `<项目父目录>/<项目名>-<分支>`
 * - 绝对路径 = 全局 `<root>/<项目名>/<分支>`
 */
async function handleSetConfig(ctx, body) {
  const hasRoot = body !== undefined && body !== null && Object.hasOwn(body, "worktreeRoot")
  const hasTaskMode = body !== undefined && body !== null && Object.hasOwn(body, "worktreeTaskMode")
  if (!hasRoot && !hasTaskMode) {
    return [400, { error: "请至少提供 worktreeRoot 或 worktreeTaskMode" }]
  }
  const value = body?.worktreeRoot
  if (hasRoot && value !== undefined && value !== null && typeof value !== "string") {
    return [400, { error: "worktreeRoot 必须是字符串" }]
  }
  const taskMode = body?.worktreeTaskMode
  if (hasTaskMode && (typeof taskMode !== "string" || !WORKTREE_TASK_MODES.includes(taskMode))) {
    return [400, { error: `worktreeTaskMode 必须是 ${WORKTREE_TASK_MODES.join(" 或 ")}` }]
  }
  const worktreeRoot = String(value ?? "").trim()
  if (hasRoot && worktreeRoot !== "" && !isSiblingRoot(worktreeRoot)) {
    if (!isAbsolute(worktreeRoot)) {
      return [400, { error: `worktreeRoot 必须是绝对路径或 ${SIBLING_SENTINEL}：${worktreeRoot}` }]
    }
    await mkdir(worktreeRoot, { recursive: true })
  }
  const manifest = await loadManifest()
  if (hasRoot) {
    // sibling 模式统一存小写哨兵，避免 "@Sibling" 之类写法被当成不同取值。
    manifest.worktreeRoot = isSiblingRoot(worktreeRoot) ? SIBLING_SENTINEL : worktreeRoot
  }
  if (hasTaskMode) manifest.worktreeTaskMode = taskMode
  await saveManifest(manifest)
  return [200, {
    ok: true,
    worktreeRoot: manifest.worktreeRoot,
    mode: modeOfRoot(manifest.worktreeRoot),
    worktreeTaskMode: worktreeTaskModeOf(manifest),
  }]
}

// ---------------------------------------------------------------------------
// migration（worktree 存放位置变更时的批量搬运）
// ---------------------------------------------------------------------------

/** 生成迁移计划：遍历每个项目，找到旧 base 下的 worktree 并计算新路径。 */
async function buildMigrationPlan(ctx, oldWorktreeRoot, newWorktreeRoot) {
  const manifest = await loadManifest()
  const oldRoot = String(oldWorktreeRoot ?? manifest.worktreeRoot ?? "").trim()
  const newRoot = String(newWorktreeRoot ?? "").trim()
  if (oldRoot === newRoot) return { same: true, oldRoot, newRoot, items: [] }

  const items = []
  const sessions = await sessionMap(ctx)

  for (const repo of manifest.repos) {
    const oldBase = worktreeBase({ ...manifest, worktreeRoot: oldRoot }, repo)
    const newBase = worktreeBase({ ...manifest, worktreeRoot: newRoot }, repo)
    // sibling 模式下 worktree 落在项目父目录、不在 base 内，所以不能只比 base；
    // 目标路径一律走 worktreePathFor 按分支重算。
    const newIsSibling = isSiblingRoot(newRoot)
    const oldIsSibling = isSiblingRoot(oldRoot)
    if (oldBase === newBase && newIsSibling === oldIsSibling) continue

    const root = await gitCommonRoot(repo.path)
    if (!root) continue

    const wts = await listWorktrees(root)
    for (const wt of wts) {
      if (!existsSync(wt.path)) continue
      const detached = !!wt.detached
      // branch 为 undefined 时不能拿 basename(wt.path) 冒充分支名：在 sibling 布局下
      // basename 是 `<项目名>-<分支>`，带项目名前缀，再拼目录名会得到重复的
      // `<项目名>-<项目名>-<分支>`。detached（游离 HEAD）worktree 没有分支，单独处理。
      const branch = wt.branch || null
      // 目录名：有分支由分支名推出（/ 折 -）；detached 时从原目录名剥掉项目名前缀。
      const namePrefix = `${basename(repo.path)}-`
      const dirName =
        branch != null
          ? siblingDirName(branch)
          : basename(wt.path).startsWith(namePrefix)
            ? basename(wt.path).slice(namePrefix.length)
            : basename(wt.path)

      if (newIsSibling) {
        // 迁往 sibling：目标目录名必须由分支名推出；detached 没有分支，无法安全迁移，跳过。
        if (detached) continue
        if (wt.path === worktreePathFor({ ...manifest, worktreeRoot: newRoot }, repo, branch)) continue
      } else if (oldIsSibling) {
        // 从 sibling 迁出：同级目录下的都算，且不要求在 oldBase 之下。
        if (basename(wt.path) !== `${basename(repo.path)}-${dirName}`) continue
      } else if (!wt.path.startsWith(oldBase + "/")) {
        continue
      }

      // 目标路径：有分支走 worktreePathFor；detached 迁往非 sibling 时照搬目录名。
      const newPath =
        detached ? join(newBase, dirName) : worktreePathFor({ ...manifest, worktreeRoot: newRoot }, repo, branch)
      const state = await porcelainState(wt.path)
      const dirty = state.dirty != null && state.dirty > 0
      const key = await canonical(wt.path)
      const active = sessionsUnder(sessions.byCwd, key).some((s) => s.running)
      const ws = await resolveWorkspaceByPath(ctx, wt.path)

      items.push({
        repo: repo.name,
        branch: branch ?? basename(wt.path),
        oldPath: wt.path,
        newPath,
        dirty,
        active,
        detached,
        workspaceId: ws?.id || null,
        skipped: dirty || active,
        skipReason: dirty ? "dirty" : active ? "active" : null,
      })
    }
  }

  return { same: false, oldRoot, newRoot, items }
}

/** 执行迁移：逐项 git worktree move + 更新 DSH 工作区注册。 */
async function executeMigration(ctx, plan) {
  const manifest = await loadManifest()
  const results = []

  for (const item of plan.items) {
    if (item.skipped) {
      results.push({ ...item, migrated: false })
      continue
    }

    try {
      const repo = manifest.repos.find((r) => r.name === item.repo)
      if (!repo) {
        results.push({ ...item, migrated: false, error: "项目不在清单中" })
        continue
      }

      await mkdir(dirname(item.newPath), { recursive: true })
      const root = await gitCommonRoot(repo.path)
      const r = await git(["worktree", "move", item.oldPath, item.newPath], root)
      if (!r.ok) {
        results.push({ ...item, migrated: false, error: r.error })
        continue
      }

      let newWorkspaceId = null
      if (item.workspaceId) {
        try { await ctx.workspaceRegistry.delete(item.workspaceId) } catch { /* gone already */ }
        try {
          const ws = await ctx.workspaceRegistry.create(item.newPath, `${item.repo}/${item.branch}`)
          newWorkspaceId = ws.id
        } catch (e) {
          results.push({ ...item, migrated: true, newWorkspaceId: null, workspaceError: String(e?.message ?? e) })
          continue
        }
      }

      results.push({ ...item, migrated: true, newWorkspaceId })
    } catch (e) {
      results.push({ ...item, migrated: false, error: String(e?.message ?? e) })
    }
  }

  return results
}

async function handleMigrate(ctx, body) {
  const oldRoot = body.oldWorktreeRoot !== undefined ? String(body.oldWorktreeRoot) : undefined
  const newRoot = String(body.worktreeRoot ?? "")
  const execute = body.execute === true

  // oldWorktreeRoot 缺省时会退化为 manifest 当前值；若 config 刚保存完，
  // 两者相等会导致迁移静默跳过。显式提醒调用方传旧值。
  if (oldRoot === undefined) {
    const manifest = await loadManifest()
    if (String(manifest.worktreeRoot ?? "").trim() === newRoot.trim()) {
      console.warn(
        "dsh-worktree-panel: /migrate 未传 oldWorktreeRoot，且 manifest 已等于目标值，" +
          "迁移会被判定为 no-op。调用方（设置页）应始终携带保存前的旧路径。"
      )
    }
  }

  const plan = await buildMigrationPlan(ctx, oldRoot, newRoot)
  if (plan.same) return [200, { same: true, oldRoot: plan.oldRoot, newRoot: plan.newRoot, items: [] }]
  if (!execute) return [200, { ...plan, dryRun: true }]

  const results = await executeMigration(ctx, plan)
  return [200, { ...plan, items: results, executed: true }]
}

// ---------------------------------------------------------------------------
// http plumbing
// ---------------------------------------------------------------------------
function isLoopback(req) {
  const addr = req.socket?.remoteAddress ?? ""
  return addr === "127.0.0.1" || addr === "::1" || addr === "::ffff:127.0.0.1"
}

function readJson(req, limit = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let body = ""
    req.on("data", (chunk) => {
      body += chunk
      if (body.length > limit) {
        reject(new Error("请求体过大"))
        req.destroy()
      }
    })
    req.on("end", () => {
      try {
        resolve(JSON.parse(body || "{}"))
      } catch (error) {
        reject(error)
      }
    })
    req.on("error", reject)
  })
}

function sendJson(res, code, payload) {
  const text = JSON.stringify(payload)
  res.writeHead(code, { "content-type": "application/json; charset=utf-8" })
  res.end(text)
}

/** Wrap a (body, req) => [code, payload] handler into a Node http handler. */
function routeHandler(fn, { mutate = false } = {}) {
  return async (req, res) => {
    if (req.method === "OPTIONS") {
      sendJson(res, 204, {})
      return
    }
    if (mutate && req.method === "POST" && !isLoopback(req)) {
      sendJson(res, 403, { error: "变更操作仅限本机（127.0.0.1）调用" })
      return
    }
    try {
      const body = req.method === "POST" ? await readJson(req) : {}
      const [code, payload] = await fn(body, req)
      if (mutate && code >= 200 && code < 300) invalidateTreeCache()
      sendJson(res, code, payload)
    } catch (error) {
      sendJson(res, 500, { error: String(error?.message ?? error) })
    }
  }
}

// ---------------------------------------------------------------------------
// plugin
// ---------------------------------------------------------------------------
export function apply(ctx, config) {
  const cfg = config ?? {}
  if (cfg.enabled === false) return

  ctx.systemPrompt.section({
    name: "plugin:worktree-panel",
    order: SECTION_ORDER,
    text: GUIDANCE,
  })

  // Agent-callable tools + their guidance: discover existing targets, spawn in
  // an existing target or a new worktree, and remove worktrees with cleanup.
  ctx.tools.register(registerWorktreeListTool(ctx))
  ctx.tools.register(registerWorktreeSessionTool(ctx))
  ctx.tools.register(registerWorktreeSessionContinueTool(ctx))
  ctx.tools.register(registerWorktreeTaskTool(ctx))
  ctx.tools.register(registerWorktreeConvertTool(ctx))
  ctx.tools.register(registerWorktreeRemoveTool(ctx))
  ctx.systemPrompt.section({
    name: "tool:worktree-panel",
    order: 112,
    text: TOOL_GUIDANCE,
  })

  const routes = [
    {
      kind: "exact",
      path: `${API_PREFIX}/tree`,
      handler: routeHandler(async () => {
        await loadHandoffs()
        return [200, { ...(await buildTreeCached(ctx)), handoffs: handoffRecords() }]
      }),
    },
    {
      kind: "exact",
      path: `${API_PREFIX}/config`,
      handler: routeHandler(async (body, req) => {
        if (req.method === "POST") return handleSetConfig(ctx, body)
        return [200, await handleGetConfig(ctx)]
      }, { mutate: true }),
    },
    {
      kind: "exact",
      path: `${API_PREFIX}/repos`,
      handler: routeHandler(async (body) => handleAddRepo(body, ctx), { mutate: true }),
    },
    {
      kind: "exact",
      path: `${API_PREFIX}/repos/remove`,
      handler: routeHandler(async (body) => handleRemoveRepo(body, ctx), { mutate: true }),
    },
    {
      kind: "exact",
      path: `${API_PREFIX}/repos/init`,
      handler: routeHandler(async (body) => handleInitRepo(body, ctx), { mutate: true }),
    },
    {
      kind: "exact",
      path: `${API_PREFIX}/worktrees`,
      handler: routeHandler(async (body) => handleCreateWorktree(ctx, body), { mutate: true }),
    },
    {
      kind: "exact",
      path: `${API_PREFIX}/worktrees/remove`,
      handler: routeHandler(async (body) => handleRemoveWorktree(ctx, body), { mutate: true }),
    },
    {
      kind: "exact",
      path: `${API_PREFIX}/worktrees/finish-preview`,
      handler: routeHandler(async (body) => handleFinishPreview(ctx, body)),
    },
    {
      kind: "exact",
      path: `${API_PREFIX}/worktrees/finish`,
      handler: routeHandler(async (body) => handleFinishWorktree(ctx, body), { mutate: true }),
    },
    {
      kind: "exact",
      path: `${API_PREFIX}/worktrees/register`,
      handler: routeHandler(async (body) => handleRegisterWorktree(ctx, body), { mutate: true }),
    },
    {
      kind: "exact",
      path: `${API_PREFIX}/worktrees/switch`,
      handler: routeHandler(async (body) => handleSwitchMain(ctx, body), { mutate: true }),
    },
    {
      kind: "exact",
      path: `${API_PREFIX}/groups`,
      handler: routeHandler(async (body, req) => {
        if (req.method === "POST") return handleGroupAction(body)
        return [200, { groups: (await loadGroups()).groups }]
      }, { mutate: true }),
    },
    {
      kind: "exact",
      path: `${API_PREFIX}/migrate`,
      handler: routeHandler(async (body) => handleMigrate(ctx, body), { mutate: true }),
    },
    {
      kind: "exact",
      path: `${API_PREFIX}/handoffs/retry`,
      handler: routeHandler(async (body) => {
        try {
          const handoff = await retryHandoff(ctx, body.sessionId)
          return [200, { ok: true, handoff }]
        } catch (error) {
          return [409, { error: String(error?.message ?? error) }]
        }
      }, { mutate: true }),
    },
    {
      kind: "exact",
      path: `${API_PREFIX}/handoffs`,
      handler: routeHandler(async () => {
        await loadHandoffs()
        return [200, { handoffs: handoffRecords() }]
      }),
    },
    {
      kind: "exact",
      path: `${API_PREFIX}/handoffs/dismiss`,
      handler: routeHandler(async (body) => {
        try {
          await dismissHandoff(ctx, body.sessionId)
          return [200, { ok: true }]
        } catch (error) {
          return [409, { error: String(error?.message ?? error) }]
        }
      }, { mutate: true }),
    },
  ]

  ctx.effect(() => {
    const disposers = routes.map((route) => ctx.webServer.register(route))
    return () => {
      for (const dispose of disposers) dispose()
    }
  })

  // 启动时回填：把各工作区目录下「已存在但未挂靠到 sessionIds」的会话补进工作区。
  // 历史会话可能先于工作区注册而建（worktree 尤其如此），若不补挂，依赖 workspace feed
  // 的其它插件（如 dsh-gitlab 的 GitLab tab）会判定它们「没有 workspace」。
  const healTimer = setTimeout(async () => {
    try {
      let records
      try {
        records = await ctx.sessionQuery.listSessions()
      } catch {
        records = undefined
      }
      for (const ws of ctx.workspaceRegistry.list()) await attachSessionsFor(ctx, ws, records, { minCreatedAt: ws.createdAt })
      await archiveStaleWorktreeSessions(ctx, records)
      await recoverPendingHandoffs(ctx)
      await reconcileHandoffParents(ctx)
    } catch {
      /* best effort：回填失败不阻断启动 */
    }
  }, 0)
  ctx.effect(() => () => clearTimeout(healTimer))
}

export {
  API_PREFIX,
  BRANCH_NAME_RE,
  GUIDANCE,
  agentTreePayload,
  archiveStaleWorktreeSessions,
  attachSessionsFor,
  buildTree,
  findAgentTargetInTree,
  handleGetConfig,
  handleSetConfig,
  handleCreateWorktree,
  handleWorktreeList,
  handleWorktreeSession,
  handleWorktreeSessionContinue,
  handleWorktreeTask,
  handleConvertWorktreeSession,
  handleFinishPreview,
  handleFinishWorktree,
  handleRemoveWorktree,
  handoffRecords,
  dismissHandoff,
  inject,
  loadHandoffs,
  HANDOFFS_PATH,
  MANIFEST_PATH,
  recoverPendingHandoffs,
  reconcileHandoffParents,
  retryHandoff,
  startSessionTask,
}
