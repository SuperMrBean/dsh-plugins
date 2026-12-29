// A pending handoff survives a Host module reload: recovery reads the journal,
// forks the persisted discussion into the existing worktree, attaches the
// child workspace and queues the task exactly once with its original child id.
import assert from "node:assert/strict"
import { mkdtemp, mkdir, writeFile, readFile, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"

const temp = await mkdtemp(join(tmpdir(), "wtp-handoff-recovery-"))
const dshHome = join(temp, "dsh-home")
const worktree = join(temp, "feature-recovered")
await Promise.all([mkdir(dshHome, { recursive: true }), mkdir(worktree, { recursive: true })])
const parentId = "session-parent"
const childId = "session-pending-child"
process.env.DSH_HOME = dshHome
const journal = {
  version: 1,
  records: [{
    parentSessionId: parentId,
    sessionId: childId,
    repo: "demo-app",
    branch: "feature/recovered",
    path: worktree,
    workspaceId: "ws-worktree",
    task: "继续实施被重启打断的任务",
    contextMode: "full",
    status: "scheduled",
    createdAt: Date.now(),
    updatedAt: Date.now(),
  }],
}
await writeFile(join(dshHome, "worktree-panel-handoffs.json"), JSON.stringify(journal))

const events = [
  { seq: 0, type: "turn/start", data: { turn: 1 } },
  { seq: 1, type: "user/message", surfaceOp: "append", data: { message: { content: [{ type: "text", text: "已确认的实现方案" }] } } },
  { seq: 2, type: "turn/end", data: { turn: 1, reason: "completed" } },
]
let forkCalls = 0
let attached = 0
let cwdCorrected = 0
const workingDirs = new Map([[parentId, "/old/parent-worktree"]])
const sessionTitles = new Map()
const followups = []
const archivedParents = []
const childAgent = {
  id: childId,
  session: { id: childId },
  whenIdle: async () => {},
  followup: (message) => followups.push(message),
}
const workspace = {
  id: "ws-worktree",
  path: worktree,
  sessionIds: [],
  attachSession: async (sessionId) => { assert.equal(String(sessionId), childId); attached++ },
}
const ctx = {
  get(name) {
    if (name === "agents") return {
      get: () => undefined,
      createFromData: async (data, options) => {
        assert.equal(String(data.childId), childId)
        assert.equal(String(data.forkedAt), "2")
        workingDirs.set(childId, "/old/parent-worktree")
        sessionTitles.set(childId, "讨论会话原标题")
        forkCalls++
        return { agent: childAgent, dispose: async () => {} }
      },
    }
    if (name === "sessionQuery") return {
      listSessions: async () => [{ header: { id: parentId, cwd: temp }, live: true }],
      observeSession: async () => ({
        header: { id: parentId, cwd: temp, agentPreset: "source-preset" },
        projections: { values: { agentPreset: "source-preset" } },
        data: {
          readEvents: async () => events,
          fork: async (id, options) => {
            assert.equal(String(id), childId)
            assert.equal(options.at, 2)
            assert.equal(options.meta.cwd, worktree)
            return { childId: String(id), forkedAt: String(options.at) }
          },
        },
        [Symbol.dispose]: () => {},
      }),
    }
    if (name === "workspaceRegistry") return {
      get: (id) => id === "ws-worktree" ? workspace : undefined,
      list: () => [workspace],
      archiveSession: async (id) => { archivedParents.push(String(id)) },
    }
    if (name === "workingDirectory") return {
      get: (session) => workingDirs.get(String(session.id)),
      set: async (agent, path) => {
        workingDirs.set(String(agent.id), path)
        cwdCorrected++
        return path
      },
    }
    if (name === "agentDefaultModel") return { currentSelection: () => ({ provider: "p", model: "m" }) }
    if (name === "agentPresets") return { resolve: async (id) => ({ id: id ?? "default" }), mount: async () => {} }
    if (name === "sessionTitle") return {
      get: (session) => ({ title: sessionTitles.get(String(session.id)) }),
      rename: (session, title) => sessionTitles.set(String(session.id), title),
    }
    return undefined
  },
}

try {
  const mod = await import(`../lib/index.js?recovery=${Date.now()}`)
  await mod.loadHandoffs()
  const pending = mod.handoffRecords()
  assert.equal(pending.length, 1)
  assert.equal(pending[0].status, "scheduled")
  await mod.recoverPendingHandoffs(ctx)
  for (let i = 0; i < 100; i++) {
    const current = mod.handoffRecords()[0]
    if (current?.status === "started" || current?.status === "failed") break
    await new Promise((resolve) => setTimeout(resolve, 10))
  }
  const settled = await mod.loadHandoffs()
  const record = settled.get(childId)
  assert.equal(record.status, "started", record.error)
  assert.equal(record.contextMode, "full")
  assert.equal(forkCalls, 1, "recovery must not fork twice")
  assert.equal(attached, 1, "recovered child must attach to its worktree workspace")
  assert.equal(cwdCorrected, 1, "recovered child must get a final cwd event for its worktree")
  assert.equal(workingDirs.get(childId), worktree)
  assert.equal(sessionTitles.get(childId), "feature/recovered", "handoff child title follows the branch")
  assert.deepEqual(archivedParents, [parentId], "successful recovery archives the planning parent")
  assert.equal(followups.length, 1)
  assert.match(followups[0].content[0].text, /继续实施被重启打断的任务/)
  const persisted = JSON.parse(await readFile(mod.HANDOFFS_PATH, "utf8"))
  assert.equal(persisted.records[0].sessionId, childId)
  assert.equal(persisted.records[0].status, "started")

  // A fresh module re-import sees the completed journal and does not resume it.
  const fresh = await import(`../lib/index.js?recovery-second=${Date.now()}`)
  await fresh.loadHandoffs()
  assert.equal(fresh.handoffRecords()[0].status, "started")
  const stored = (await fresh.loadHandoffs()).get(childId)
  stored.parentArchived = false
  await fresh.reconcileHandoffParents(ctx)
  assert.equal(archivedParents.length, 2, "startup reconciliation hides older completed handoff parents")
  assert.equal(fresh.handoffRecords()[0].parentArchived, true)
  await fresh.recoverPendingHandoffs(ctx)
  assert.equal(forkCalls, 1, "completed records are not replayed after another reload")
  console.log("host handoff recovery test OK: durable journal resumes once after module reload")
} finally {
  await rm(temp, { recursive: true, force: true })
}
