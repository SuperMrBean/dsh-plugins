// Host regression for the default "fork into worktree" handoff:
// the discussion stays in its workspace, and a child started after the turn
// has a worktree cwd, inherited history, target workspace membership and task.
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { existsSync } from "node:fs"
import { mkdtemp, mkdir, writeFile, realpath, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"

const temp = await mkdtemp(join(tmpdir(), "wtp-fork-handoff-"))
const dshHome = join(temp, "dsh-home")
const repo = join(temp, "demo-app")
await Promise.all([mkdir(dshHome, { recursive: true }), mkdir(repo, { recursive: true })])
const git = (args) => execFileSync("git", args, { cwd: repo, stdio: "ignore" })
git(["init"])
await writeFile(join(repo, "README.md"), "demo\n")
git(["add", "."])
git(["-c", "user.name=Test", "-c", "user.email=test@example.com", "commit", "--no-verify", "-m", "init"])
process.env.DSH_HOME = dshHome
// No worktreeTaskMode: the default must be the new fork handoff.
await writeFile(join(dshHome, "worktree-panel.json"), JSON.stringify({
  version: 1,
  root: "",
  worktreeRoot: "",
  repos: [{ name: "demo-app", path: repo }],
}))

const { handleGetConfig, handleWorktreeTask, handoffRecords, retryHandoff, HANDOFFS_PATH } = await import(`../lib/index.js?host-fork=${Date.now()}`)

const attached = []
const forkCalls = []
const createdFromData = []
const createdFresh = []
const followups = []
const disposedChildren = []
const archivedParents = []
const wdCalls = []
const workingDirs = new Map([["s-current", repo]])
const sessionTitles = new Map()
let observationDisposals = 0
let nextWorkspace = 1
let failAttach = false
let sourcePresetUnavailable = false
const workspaces = [{
  id: "ws-main",
  title: "demo-app",
  path: repo,
  createdAt: "2026-01-01T00:00:00.000Z",
  attachSession: async (sessionId) => {
    if (failAttach) throw new Error("simulated workspace attach failure")
    attached.push({ workspaceId: "ws-main", sessionId: String(sessionId) })
  },
}]
const workspaceRegistry = {
  list: () => workspaces,
  archiveSession: async (sessionId) => { archivedParents.push(String(sessionId)) },
  resolveByPath: async (path) => {
    const key = await realpath(path).catch(() => String(path))
    for (const workspace of workspaces) {
      if ((await realpath(workspace.path).catch(() => workspace.path)) === key) return workspace
    }
    return null
  },
  create: async (path, title) => {
    const id = `ws-created-${nextWorkspace++}`
    const workspace = {
      id,
      title,
      path,
      createdAt: "2026-01-01T00:00:00.000Z",
      attachSession: async (sessionId) => {
        if (failAttach) throw new Error("simulated workspace attach failure")
        attached.push({ workspaceId: id, sessionId: String(sessionId) })
      },
    }
    workspaces.push(workspace)
    return workspace
  },
  delete: async () => {},
}

let releaseIdle
const idle = new Promise((resolve) => { releaseIdle = resolve })
const currentAgent = {
  id: "s-current",
  session: { id: "s-current" },
  options: { provider: "test-provider", model: "test-model" },
  whenIdle: () => idle,
}
let events = [
  { seq: 0, type: "turn/start", data: { turn: 1 } },
  { seq: 1, type: "user/message", surfaceOp: "append", data: {} },
  { seq: 2, type: "assistant/message", data: {} },
  { seq: 3, type: "turn/end", data: { turn: 1, reason: "completed" } },
]
const sessionQuery = {
  listSessions: async () => [{ header: { id: "s-current", cwd: repo }, live: true }],
  readTitleSnapshots: async (ids) => ids.map((sessionId) => ({ status: "fulfilled", sessionId, value: { title: { title: "需求讨论" } } })),
  observeSession: async (sessionId) => {
    assert.equal(String(sessionId), "s-current")
    return {
      header: { id: "s-current", cwd: repo, agentPreset: "stale-header-preset" },
      projections: { values: { agentPreset: "source-preset" } },
      data: {
        readEvents: async () => events,
        fork: async (childId, options) => {
          forkCalls.push({ childId: String(childId), options })
          return { childId: String(childId) }
        },
      },
      [Symbol.dispose]: () => { observationDisposals++ },
    }
  },
}
const agents = {
  get: (id) => String(id) === "s-current" ? currentAgent : undefined,
  createFromData: async (data, options) => {
    createdFromData.push({ data, options })
    // A fork replays the parent's historical workspace-root/change events:
    // before our correction the child's effective cwd is the old worktree.
    workingDirs.set(String(data.childId), "/stale/parent-worktree")
    sessionTitles.set(String(data.childId), "讨论会话原标题")
    return {
      agent: {
        id: data.childId,
        session: { id: data.childId },
        whenIdle: async () => {},
        followup: (message) => followups.push({ childId: data.childId, message }),
      },
      dispose: async () => { disposedChildren.push(data.childId) },
    }
  },
  create: async (options) => {
    createdFresh.push(options)
    const id = String(options.sessionId)
    workingDirs.set(id, options.meta.cwd)
    sessionTitles.set(id, "未命名会话")
    return {
      agent: {
        id,
        session: { id },
        whenIdle: async () => {},
        followup: (message) => followups.push({ childId: id, message }),
      },
      dispose: async () => { disposedChildren.push(id) },
    }
  },
}
const ctx = {
  sessionQuery,
  sessions: { list: () => [] },
  workspaceRegistry,
  get: (name) => {
    if (name === "agents") return agents
    if (name === "sessionQuery") return sessionQuery
    if (name === "workingDirectory") return {
      get: (session) => workingDirs.get(String(session.id)),
      set: async (agent, path) => {
        const id = String(agent.id)
        if (workingDirs.get(id) === path) return path
        workingDirs.set(id, path)
        wdCalls.push({ agentId: id, path })
        return path
      },
    }
    if (name === "agentDefaultModel") return { currentSelection: () => ({ provider: "test-provider", model: "test-model" }) }
    if (name === "agentPresets") return {
      resolve: async (id) => {
        if (sourcePresetUnavailable && id === "source-preset") throw new Error("preset removed")
        return { id: id ?? "default-preset" }
      },
      mount: async () => {},
    }
    if (name === "sessionTitle") return {
      get: (session) => ({ title: sessionTitles.get(String(session.id)) }),
      rename: (session, title) => sessionTitles.set(String(session.id), title),
    }
    return undefined
  },
  effect: () => () => {},
}

const settleUntil = async (predicate) => {
  for (let i = 0; i < 100; i++) {
    if (predicate()) return
    await new Promise((resolve) => setTimeout(resolve, 5))
  }
  assert.fail("handoff did not settle: " + JSON.stringify(handoffRecords()))
}

try {
  assert.equal((await handleGetConfig(ctx)).worktreeTaskMode, "fork")
  await assert.rejects(
    handleWorktreeTask(ctx, { repo: "demo-app", task: "未确认分支名不应创建" }, { agent: currentAgent }),
    /请先在对话中与用户确认分支名/,
  )
  const branch = "feature/context-handoff"
  const target = join(repo, ".dsh", "workspaces", branch)
  const result = await handleWorktreeTask(ctx, { repo: "demo-app", task: "实现已经确认的方案", branch }, { agent: currentAgent })
  assert.match(result, /本轮对话结束后自动交接/)
  assert.match(result, /不要继续在当前会话实施/)
  assert.equal(existsSync(target), true)
  assert.equal(forkCalls.length, 0, "fork must wait for the discussion turn to finish")
  assert.equal(createdFromData.length, 0)
  assert.equal(wdCalls.length, 0, "fork mode must not move the existing session")
  assert.equal(observationDisposals, 0)

  let records = handoffRecords()
  assert.equal(records.length, 1)
  assert.equal(records[0].parentSessionId, "s-current")
  assert.equal(records[0].branch, branch)
  assert.equal(records[0].status, "scheduled")
  const childId = records[0].sessionId
  assert.match(childId, /^session-/)

  await assert.rejects(
    handleWorktreeTask(ctx, { repo: "demo-app", task: "重复交接", branch: "feature/should-not-exist" }, { agent: currentAgent }),
    /已有一个等待接手的 worktree/,
  )
  assert.equal(existsSync(join(repo, ".dsh", "workspaces", "feature/should-not-exist")), false)

  releaseIdle()
  await settleUntil(() => observationDisposals >= 1 && handoffRecords().some((record) => record.status === "started" || record.status === "failed"))
  records = handoffRecords()
  assert.equal(records[0].status, "started", records[0].error)
  assert.equal(records[0].parentArchived, true)
  assert.equal(sessionTitles.get(childId), branch, "handoff child must be named after the worktree branch")
  assert.ok(archivedParents.includes("s-current"), "successful handoff archives the original planning session")
  assert.equal(forkCalls.length, 1)
  assert.equal(forkCalls[0].childId, childId)
  assert.equal(forkCalls[0].options.at, 3, "only completed turns are inherited")
  assert.equal(await realpath(forkCalls[0].options.meta.cwd), await realpath(target))
  assert.equal(await realpath(workingDirs.get(childId)), await realpath(target), "fork must override inherited stale cwd events")
  assert.deepEqual(wdCalls.map((call) => call.agentId), [childId])
  assert.equal(forkCalls[0].options.meta.agentPreset, "source-preset")
  assert.equal(createdFromData.length, 1)
  assert.equal(createdFromData[0].options.mode, "create")
  assert.deepEqual(createdFromData[0].options.agentOptions, { provider: "test-provider", model: "test-model" })
  assert.deepEqual(attached, [{ workspaceId: records[0].workspaceId, sessionId: childId }], "child belongs to the new worktree workspace")
  assert.notEqual(records[0].workspaceId, "ws-main")
  assert.equal(observationDisposals, 1)
  assert.equal(followups.length, 1)
  const text = followups[0].message.content[0].text
  assert.match(text, /实现已经确认的方案/)
  assert.match(text, new RegExp(branch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")))
  assert.match(text, /继承的对话已经包含需求与方案/)
  assert.equal(wdCalls.some((call) => call.agentId === "s-current"), false, "fork mode must not move the parent session")

  // A second handoff is allowed after the first settles. With no completed
  // turn in the source, it fails without creating or attaching an agent.
  events = []
  const failedBranch = "feature/no-completed-turn"
  await handleWorktreeTask(ctx, { repo: "demo-app", task: "不应创建子会话", branch: failedBranch }, { agent: currentAgent })
  await settleUntil(() => handoffRecords().some((record) => record.branch === failedBranch && record.status === "failed"))
  const failed = handoffRecords().find((record) => record.branch === failedBranch)
  assert.match(failed.error, /还没有已完成的轮次/)
  assert.equal(forkCalls.length, 1)
  assert.equal(createdFromData.length, 1)
  assert.equal(followups.length, 1)

  // If attaching the already-created child fails, stop the live child and
  // surface a failed handoff; do not leave an unattached Agent running.
  events = [
    { seq: 0, type: "turn/start", data: { turn: 1 } },
    { seq: 1, type: "turn/end", data: { turn: 1, reason: "completed" } },
  ]
  failAttach = true
  const attachFailureBranch = "feature/attach-failure"
  await handleWorktreeTask(ctx, { repo: "demo-app", task: "attach 失败也不应留下运行中的子 agent", branch: attachFailureBranch }, { agent: currentAgent })
  await settleUntil(() => handoffRecords().some((record) => record.branch === attachFailureBranch && record.status === "failed"))
  const attachFailure = handoffRecords().find((record) => record.branch === attachFailureBranch)
  assert.match(attachFailure.error, /simulated workspace attach failure/)
  assert.equal(forkCalls.length, 2)
  assert.equal(createdFromData.length, 2)
  assert.deepEqual(disposedChildren, [attachFailure.sessionId], "unattached child must be disposed")
  assert.equal(followups.length, 1, "failed child must not receive the implementation task")
  assert.equal(existsSync(HANDOFFS_PATH), true, "the handoff journal must be durable")
  failAttach = false
  await retryHandoff(ctx, attachFailure.sessionId)
  await settleUntil(() => followups.length === 2 && handoffRecords().find((record) => record.sessionId === attachFailure.sessionId)?.status === "started")
  const retried = handoffRecords().find((record) => record.sessionId === attachFailure.sessionId)
  assert.equal(retried.status, "started")
  assert.equal(retried.error, undefined)
  assert.equal(forkCalls.length, 3, "retry reuses the failed handoff child id")
  assert.equal(forkCalls[2].childId, attachFailure.sessionId)
  assert.equal(createdFromData.length, 3)
  assert.match(JSON.stringify(followups[1].message), /attach 失败也不应留下运行中的子 agent/)

  // "summary" and "blank" create fresh sessions in the worktree instead of
  // copying the complete log; both still bind the worktree workspace.
  sourcePresetUnavailable = false
  events = [
    { seq: 0, type: "turn/start", data: { turn: 1 } },
    { seq: 1, type: "user/message", surfaceOp: "append", data: { message: { content: [{ type: "text", text: "请把导出按钮做成异步任务" }] } } },
    { seq: 2, type: "assistant/message", data: { message: { content: [{ type: "text", text: "方案已确认：新增导出任务接口和进度展示" }] } } },
    { seq: 3, type: "turn/end", data: { turn: 1, reason: "completed" } },
  ]
  const summaryBranch = "feature/summary-handoff"
  await handleWorktreeTask(ctx, { repo: "demo-app", task: "实现已确认的导出方案", branch: summaryBranch, contextMode: "summary" }, { agent: currentAgent })
  await settleUntil(() => handoffRecords().some((record) => record.branch === summaryBranch && record.status === "started"))
  assert.equal(createdFresh.length, 1, "summary mode starts a fresh session, not a full fork")
  assert.equal(sessionTitles.get(String(createdFresh[0].sessionId)), summaryBranch)
  assert.equal(createdFresh[0].meta.agentPreset, "source-preset")
  assert.equal(forkCalls.length, 3, "summary mode does not call data.fork")
  const summaryPrompt = JSON.stringify(followups.at(-1).message)
  assert.match(summaryPrompt, /请把导出按钮做成异步任务/)
  assert.match(summaryPrompt, /实现已确认的导出方案/)

  const blankBranch = "feature/blank-handoff"
  await handleWorktreeTask(ctx, { repo: "demo-app", task: "从零实现另一个方案", branch: blankBranch, contextMode: "blank" }, { agent: currentAgent })
  await settleUntil(() => handoffRecords().some((record) => record.branch === blankBranch && record.status === "started"))
  assert.equal(createdFresh.length, 2)
  assert.equal(sessionTitles.get(String(createdFresh[1].sessionId)), blankBranch)
  const blankPrompt = JSON.stringify(followups.at(-1).message)
  assert.match(blankPrompt, /空白实施会话/)
  assert.doesNotMatch(blankPrompt, /请把导出按钮做成异步任务/)

  // A removed source preset must fail closed rather than silently applying a
  // different default composition to an inherited conversation.
  failAttach = false
  sourcePresetUnavailable = true
  const missingPresetBranch = "feature/missing-preset"
  await handleWorktreeTask(ctx, { repo: "demo-app", task: "验证来源 preset 缺失时拒绝交接", branch: missingPresetBranch }, { agent: currentAgent })
  await settleUntil(() => handoffRecords().some((record) => record.branch === missingPresetBranch && record.status === "failed"))
  const missingPreset = handoffRecords().find((record) => record.branch === missingPresetBranch)
  assert.match(missingPreset.error, /无法恢复来源会话的 agent preset「source-preset」/)
  assert.equal(forkCalls.length, 3, "no child data is forked with a different preset")
  assert.equal(createdFromData.length, 3)
  assert.equal(createdFresh.length, 2)
  assert.equal(followups.length, 4)
  console.log("host fork handoff test OK: default forks after idle into worktree workspace; guards and failure status")
} finally {
  await rm(temp, { recursive: true, force: true })
}
