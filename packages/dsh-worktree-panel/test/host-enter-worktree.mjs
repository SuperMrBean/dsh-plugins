// Host test for the explicitly selected legacy worktree_task behaviors:
// enter-current moves the same session's cwd; new-session creates a blank one.
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { existsSync } from "node:fs"
import { mkdtemp, mkdir, writeFile, readFile, realpath, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"

const temp = await mkdtemp(join(tmpdir(), "wtp-host-enter-"))
const dshHome = join(temp, "dsh-home")
const repo = join(temp, "demo-app")
await Promise.all([
  mkdir(dshHome, { recursive: true }),
  mkdir(repo, { recursive: true }),
])

const git = (args, cwd = repo) => execFileSync("git", args, { cwd, stdio: "ignore" })
git(["init"])
await writeFile(join(repo, "README.md"), "demo\n")
git(["add", "."])
git(["-c", "user.name=Test", "-c", "user.email=test@example.com", "commit", "--no-verify", "-m", "init"])

process.env.DSH_HOME = dshHome
await writeFile(join(dshHome, "worktree-panel.json"), JSON.stringify({
  version: 1,
  root: "",
  worktreeRoot: "",
  worktreeTaskMode: "enter-current",
  repos: [{ name: "demo-app", path: repo }],
}))

const {
  buildTree,
  handleGetConfig,
  handleSetConfig,
  handleWorktreeTask,
} = await import(`../lib/index.js?host-enter=${Date.now()}`)

const attached = []
const created = []
const followups = []
const wdCalls = []
let nextWorkspace = 1
const workspaces = [{
  id: "ws-main",
  title: "demo-app",
  path: repo,
  createdAt: "2026-01-01T00:00:00.000Z",
  attachSession: async (sessionId) => attached.push({ workspaceId: "ws-main", sessionId }),
}]
const workspaceRegistry = {
  list: () => workspaces,
  resolveByPath: async (path) => {
    const key = await realpath(path).catch(() => String(path))
    for (const workspace of workspaces) {
      if ((await realpath(workspace.path).catch(() => workspace.path)) === key) return workspace
    }
    return null
  },
  create: async (path, title) => {
    const workspace = {
      id: `ws-created-${nextWorkspace++}`,
      title,
      path,
      createdAt: "2026-01-01T00:00:00.000Z",
      attachSession: async (sessionId) => attached.push({ workspaceId: `ws-created-${nextWorkspace - 1}`, sessionId }),
    }
    workspaces.push(workspace)
    return workspace
  },
  delete: async () => {},
}

const currentAgent = {
  id: "s-current",
  session: { id: "s-current" },
  options: { provider: "test-provider", model: "test-model" },
  status: "idle",
}
let currentCwd = repo
const workingDirectory = {
  get: (session) => session.id === "s-current" ? currentCwd : undefined,
  set: async (agent, path) => {
    const resolved = await realpath(path)
    currentCwd = resolved
    wdCalls.push({ agentId: agent.id, path: resolved })
    return resolved
  },
}
const agents = {
  get: (id) => id === "s-current" ? currentAgent : undefined,
  create: async (options) => {
    created.push(options)
    return {
      agent: {
        id: options.sessionId,
        session: { id: options.sessionId },
        whenIdle: async () => {},
        followup: (message) => followups.push(message),
      },
    }
  },
}
const sessionQuery = {
  listSessions: async () => [{ header: { id: "s-current", cwd: repo }, live: true }],
  readTitleSnapshots: async (ids) => ids.map((sessionId) => ({
    status: "fulfilled",
    sessionId,
    value: { title: { title: "当前任务" } },
  })),
}
const ctx = {
  sessionQuery,
  sessions: { list: () => [] },
  workspaceRegistry,
  get: (name) => {
    if (name === "workingDirectory") return workingDirectory
    if (name === "agents") return agents
    if (name === "agentDefaultModel") {
      return { currentSelection: () => ({ provider: "test-provider", model: "test-model" }) }
    }
    if (name === "agentPresets") {
      return { resolve: async () => ({ id: "default-preset" }), mount: async () => {} }
    }
    return undefined
  },
}

try {
  const initialConfig = await handleGetConfig(ctx)
  assert.equal(initialConfig.worktreeTaskMode, "enter-current")

  const firstBranch = "feature/enter-current-test"
  const firstTarget = join(repo, ".dsh", "workspaces", firstBranch)
  const firstResult = await handleWorktreeTask(ctx, {
    repo: "demo-app",
    task: "验证当前会话进入 worktree",
    branch: firstBranch,
  }, { agent: currentAgent })
  assert.match(firstResult, /未新建会话/)
  assert.equal(created.length, 0)
  assert.equal(followups.length, 0)
  assert.equal(wdCalls.length, 1)
  assert.equal(wdCalls[0].agentId, "s-current")
  assert.equal(await realpath(firstTarget), currentCwd)
  assert.equal(existsSync(firstTarget), true)

  // buildTree must group the moved session under the new worktree using the
  // current working directory, not the immutable original header.cwd.
  const tree = await buildTree(ctx)
  assert.equal(tree.repos[0].sessions.length, 0)
  const firstNode = tree.repos[0].worktrees.find((node) => node.branch === firstBranch)
  assert.ok(firstNode, "new worktree should appear in the tree")
  assert.deepEqual(firstNode.sessions.map((session) => session.id), ["s-current"])

  const [status, saved] = await handleSetConfig(ctx, { worktreeTaskMode: "new-session" })
  assert.equal(status, 200)
  assert.equal(saved.worktreeTaskMode, "new-session")
  assert.equal(saved.worktreeRoot, "")

  const secondBranch = "feature/new-session-test"
  const secondTarget = join(repo, ".dsh", "workspaces", secondBranch)
  const secondResult = await handleWorktreeTask(ctx, {
    repo: "demo-app",
    task: "验证新建会话模式",
    branch: secondBranch,
  }, { agent: currentAgent })
  assert.match(secondResult, /新建会话/)
  assert.equal(created.length, 1)
  assert.equal(created[0].meta.cwd, secondTarget)
  assert.equal(created[0].meta.agentPreset, "default-preset")
  assert.equal(followups.length, 1)
  assert.match(JSON.stringify(followups[0]), /验证新建会话模式/)
  assert.equal(wdCalls.length, 1, "new-session mode must not move the caller")
  assert.equal(attached.length, 1)
  assert.equal(attached[0].sessionId, String(created[0].sessionId))

  const finalConfig = await handleGetConfig(ctx)
  assert.equal(finalConfig.worktreeTaskMode, "new-session")
  console.log("host enter-worktree test OK: explicit enter-current and new-session modes still work")
} finally {
  await rm(temp, { recursive: true, force: true })
}
