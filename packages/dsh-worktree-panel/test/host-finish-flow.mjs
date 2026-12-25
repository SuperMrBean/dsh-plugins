// Finish-requirement flow: preview reports merge/dirty/running state; cleanup
// refuses active sessions and dirty worktrees unless forced, archives sessions,
// removes the worktree/workspace and deletes a merged local branch.
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { existsSync, writeFileSync } from "node:fs"
import { mkdtemp, mkdir, writeFile, realpath, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"

const temp = await mkdtemp(join(tmpdir(), "wtp-finish-flow-"))
const dshHome = join(temp, "dsh-home")
const repo = join(temp, "demo-app")
const worktree = join(temp, "demo-finish")
await Promise.all([mkdir(dshHome, { recursive: true }), mkdir(repo, { recursive: true })])
const git = (args, cwd = repo) => execFileSync("git", args, { cwd, encoding: "utf8" })
git(["init"])
await writeFile(join(repo, "README.md"), "demo\n")
git(["add", "."])
git(["-c", "user.name=Test", "-c", "user.email=test@example.com", "commit", "--no-verify", "-m", "init"])
const branch = "feature/finish-flow"
git(["worktree", "add", "-b", branch, worktree])
const canonicalWorktree = await realpath(worktree)
process.env.DSH_HOME = dshHome
await writeFile(join(dshHome, "worktree-panel.json"), JSON.stringify({
  version: 1, root: "", worktreeRoot: "", worktreeTaskMode: "fork", repos: [{ name: "demo-app", path: repo }],
}))

const { handleFinishPreview, handleFinishWorktree } = await import(`../lib/index.js?finish=${Date.now()}`)
const sessionId = "s-finish"
let running = false
let backgroundActive = false
const archived = []
let deletedWorkspace = false
let workspace = {
  id: "ws-finish",
  title: "demo-app/feature/finish-flow",
  path: canonicalWorktree,
  sessionIds: [sessionId],
  attachSession: async () => {},
  archiveSession: async (id) => { archived.push(String(id)); return { ok: true } },
}
const ctx = {
  sessionQuery: {
    listSessions: async () => [{ header: { id: sessionId, cwd: worktree }, live: true, persisted: false }],
    readTitleSnapshots: async (ids) => ids.map((id) => ({ status: "fulfilled", sessionId: id, value: { title: { title: "导出任务实现" } } })),
  },
  sessions: { list: () => [] },
  workspaceRegistry: {
    list: () => workspace === null ? [] : [workspace],
    resolveByPath: async (path) => workspace !== null && (workspace.path === path || await realpath(path).catch(() => null) === workspace.path) ? workspace : null,
    get: (id) => workspace !== null && workspace.id === id ? workspace : undefined,
    delete: async (id) => { if (workspace?.id === id) deletedWorkspace = true; workspace = null; return true },
    archiveSession: async (id) => { archived.push(String(id)) },
  },
  get: (name) => {
    if (name === "agents") return { get: (id) => String(id) === sessionId ? { status: running ? "running" : "idle" } : undefined }
    return undefined
  },
  waterfall: async (name, input, fallback) => {
    assert.equal(name, "workspace/session-activity")
    assert.equal(String(input.sessionId), sessionId)
    return backgroundActive ? [{ kind: "job", id: "job-1", label: "export-all" }] : await fallback()
  },
}

try {
  let [code, preview] = await handleFinishPreview(ctx, { repo: "demo-app", branch })
  assert.equal(code, 200, preview.error)
  assert.equal(preview.merged, true)
  assert.equal(preview.dirty, 0)
  assert.equal(preview.sessionCount, 1)
  assert.deepEqual(preview.runningSessions, [])

  running = true
  let [finishCode, blocked] = await handleFinishWorktree(ctx, { repo: "demo-app", branch, archiveSessions: true, deleteBranch: true })
  assert.equal(finishCode, 409)
  assert.match(blocked.error, /正在该 worktree 中运行/)
  assert.deepEqual(blocked.runningSessions.map((session) => session.title), ["导出任务实现"])
  assert.equal(archived.length, 0)
  running = false

  backgroundActive = true
  ;[finishCode, blocked] = await handleFinishWorktree(ctx, { repo: "demo-app", branch, archiveSessions: true, deleteBranch: true })
  assert.equal(finishCode, 409, "background job activity must block cleanup")
  assert.match(blocked.error, /后台工作/)
  assert.equal(existsSync(worktree), true)
  assert.equal(archived.length, 0)
  backgroundActive = false

  writeFileSync(join(worktree, "dirty.txt"), "uncommitted\n")
  let result
  ;[code, preview] = await handleFinishPreview(ctx, { repo: "demo-app", branch })
  assert.equal(preview.dirty, 1, "preview must expose dirty worktree changes")
  ;[finishCode, blocked] = await handleFinishWorktree(ctx, { repo: "demo-app", branch, archiveSessions: true, deleteBranch: true })
  assert.equal(finishCode, 409)
  assert.match(blocked.error, /未提交改动/)
  assert.equal(existsSync(worktree), true)
  assert.equal(archived.length, 0)

  ;[finishCode, result] = await handleFinishWorktree(ctx, {
    repo: "demo-app",
    branch,
    force: true,
    archiveSessions: true,
    deleteBranch: true,
  })
  assert.equal(finishCode, 200, result.error)
  assert.equal(result.ok, true)
  assert.equal(result.merged, true)
  assert.equal(result.archivedSessions, 1)
  assert.equal(result.branchDeleted, true)
  assert.deepEqual(archived, [sessionId], "finish archives the worktree session")
  assert.equal(deletedWorkspace, true, "removed worktree unregisters its workspace")
  assert.equal(existsSync(worktree), false)
  assert.throws(() => git(["rev-parse", "--verify", `refs/heads/${branch}`]), /Command failed/)
  console.log("host finish flow test OK: preview, active/dirty guards, archive, remove worktree and merged branch")
} finally {
  await rm(temp, { recursive: true, force: true })
}
