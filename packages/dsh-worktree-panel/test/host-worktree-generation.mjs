// Recreating a deleted branch path must not resurrect sessions from the old
// worktree generation. The current workspace membership wins for display,
// startup backfill ignores sessions older than the workspace, and removing a
// worktree archives its idle sessions so they do not return on recreation.
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { existsSync } from "node:fs"
import { mkdtemp, mkdir, writeFile, realpath, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"

const temp = await mkdtemp(join(tmpdir(), "wtp-worktree-generation-"))
const dshHome = join(temp, "dsh-home")
const repo = join(temp, "demo-app")
const worktree = join(temp, "demo-feature-test")
await Promise.all([mkdir(dshHome, { recursive: true }), mkdir(repo, { recursive: true })])
const git = (args, cwd = repo) => execFileSync("git", args, { cwd, encoding: "utf8" })
git(["init"])
await writeFile(join(repo, "README.md"), "demo\n")
git(["add", "."])
git(["-c", "user.name=Test", "-c", "user.email=test@example.com", "commit", "--no-verify", "-m", "init"])
const branch = "feature/test"
git(["worktree", "add", "-b", branch, worktree])
process.env.DSH_HOME = dshHome
await writeFile(join(dshHome, "worktree-panel.json"), JSON.stringify({
  version: 1, root: "", worktreeRoot: "", worktreeTaskMode: "fork", repos: [{ name: "demo-app", path: repo }],
}))

const { buildTree, attachSessionsFor, archiveStaleWorktreeSessions, handleRemoveWorktree, handleRemovePreview } = await import(`../lib/index.js?generation=${Date.now()}`)
const now = Date.now()
const oldSession = { id: "session-old-generation", title: "旧 feature/test", createdAt: now - 60_000 }
const newSession = { id: "session-new-generation", title: "新 feature/test", createdAt: now }
const mainSession = { id: "session-main", title: "主工作树会话", createdAt: now - 120_000 }
const legacySession = { id: "session-legacy-moved", title: "旧 enter-current 会话", createdAt: now - 120_000 }
const allSessions = [oldSession, newSession, mainSession, legacySession]
const records = allSessions.map((session) => ({
  header: { id: session.id, cwd: session.id === mainSession.id || session.id === legacySession.id ? repo : worktree, createdAt: session.createdAt },
  live: session.id === legacySession.id,
  persisted: true,
}))
const attached = []
const archived = []
const deleted = []
let deadWorktreeWs = false
const mainWs = {
  id: "ws-main", title: "demo-app", path: repo, createdAt: new Date(now - 120_000).toISOString(), sessionIds: [mainSession.id],
}
const worktreeWs = {
  id: "ws-feature-test",
  title: "demo-app/feature/test",
  path: await realpath(worktree),
  createdAt: new Date(now - 30_000).toISOString(),
  sessionIds: [newSession.id],
  attachSession: async (id) => { attached.push(String(id)); if (!worktreeWs.sessionIds.includes(String(id))) worktreeWs.sessionIds.push(String(id)) },
  archiveSession: async (id) => { archived.push(String(id)) },
}
const ctx = {
  sessionQuery: {
    listSessions: async () => records,
    readTitleSnapshots: async (ids) => ids.map((id) => ({ status: "fulfilled", sessionId: id, value: { title: { title: allSessions.find((s) => s.id === id)?.title ?? id } } })),
  },
  sessions: { list: () => [] },
  workspaceRegistry: {
    list: () => deadWorktreeWs ? [mainWs] : [mainWs, worktreeWs],
    get: (id) => id === "ws-main" ? mainWs : id === "ws-feature-test" && !deadWorktreeWs ? worktreeWs : undefined,
    resolveByPath: async (path) => {
      const candidate = await realpath(path).catch(() => null)
      for (const ws of deadWorktreeWs ? [mainWs] : [mainWs, worktreeWs]) if (candidate === await realpath(ws.path).catch(() => null)) return ws
      return null
    },
    create: async () => { throw new Error("explicit existing workspaces are supplied") },
    delete: async (id) => { deleted.push(id); if (id === worktreeWs.id) deadWorktreeWs = true; return true },
    archiveSession: async (id) => { archived.push(String(id)) },
  },
}
ctx.get = (name) => {
  if (name === "workspaceRegistry") return ctx.workspaceRegistry
  if (name === "agents") return { get: (id) => String(id) === legacySession.id ? { id: String(id), session: { id: String(id) }, status: "idle" } : undefined }
  if (name === "workingDirectory") return { get: (session) => String(session.id) === legacySession.id ? worktree : undefined }
  return undefined
}
let backgroundActive = false
const stopped = []
ctx.waterfall = async (name, input, fallback) => {
  assert.equal(name, "workspace/session-activity")
  if (backgroundActive && String(input.sessionId) === newSession.id) return [{ kind: "job", id: "job-1", label: "build" }]
  return await fallback()
}
ctx.parallel = async (name, input) => {
  if (name === "workspace/session-stop") {
    stopped.push(String(input.sessionId))
    if (String(input.sessionId) === newSession.id) backgroundActive = false
  }
}

try {
  // Display: a restored workspace still shows its new member and legacy
  // enter-current sessions whose effective cwd is this worktree (their header
  // cwd remains the main repo). Old-generation sessions are handled below.
  const tree = await buildTree(ctx)
  const wt = tree.repos[0].worktrees.find((item) => item.branch === branch)
  assert.ok(wt)
  assert.ok(wt.sessions.some((s) => s.id === newSession.id), "current workspace member is visible")
  assert.ok(wt.sessions.some((s) => s.id === legacySession.id), "legacy enter-current session must not be hidden by membership filtering")

  // Backfill: a late workspace registration must not adopt old-generation
  // sessions just because they share the directory header.
  await attachSessionsFor(ctx, worktreeWs, records, { minCreatedAt: worktreeWs.createdAt })
  assert.ok(attached.includes(newSession.id))
  assert.equal(attached.includes(oldSession.id), false, "older generation must not be reattached by startup backfill")
  assert.ok(worktreeWs.sessionIds.includes(newSession.id))
  assert.equal(worktreeWs.sessionIds.includes(oldSession.id), false)
  await archiveStaleWorktreeSessions(ctx, records)
  assert.ok(archived.includes(oldSession.id), "startup reconciliation archives the old-generation session")
  assert.equal(archived.includes(newSession.id), false, "current-generation member is not archived")
  assert.equal(archived.includes(legacySession.id), false, "legacy enter-current session is not treated as stale")

  // A rejected git removal (dirty worktree, no force) must not archive any
  // sessions. Only a successful worktree removal triggers the archive step.
  await writeFile(join(worktree, "dirty.txt"), "uncommitted\n")
  const archivedBeforeFailure = archived.length
  backgroundActive = true
  const [previewCode, preview] = await handleRemovePreview(ctx, { repo: "demo-app", branch })
  assert.equal(previewCode, 200, preview.error)
  assert.deepEqual(preview.activeSessions.map((s) => s.id), [newSession.id])
  assert.deepEqual(preview.activeSessions[0].activity, [{ kind: "job", id: "job-1", label: "build" }])
  const [activeCode, activeBlocked] = await handleRemoveWorktree(ctx, { repo: "demo-app", branch })
  assert.equal(activeCode, 409, "official activity check blocks deletion without confirmation")
  assert.deepEqual(activeBlocked.activeSessions.map((s) => s.id), [newSession.id])
  assert.equal(stopped.length, 0)
  const [failedCode, failed] = await handleRemoveWorktree(ctx, { repo: "demo-app", branch, stopActivity: true })
  assert.equal(failedCode, 400, failed.error)
  assert.equal(stopped.length, 0, "dirty worktree is rejected before stopping activity: " + JSON.stringify(failed))
  assert.equal(existsSync(worktree), true)
  assert.equal(archived.length, archivedBeforeFailure, "failed git removal must not archive sessions")
  await rm(join(worktree, "dirty.txt"), { force: true })

  // Removal after explicit stop confirmation: stop active work, let git remove
  // succeed, then archive the worktree sessions.
  const [code, payload] = await handleRemoveWorktree(ctx, { repo: "demo-app", branch, stopActivity: true })
  assert.equal(code, 200, payload.error)
  assert.deepEqual(stopped, [newSession.id])
  assert.equal(existsSync(worktree), false)
  assert.ok(archived.includes(oldSession.id), "old generation is archived on worktree removal")
  assert.ok(archived.includes(newSession.id), "current generation is archived on worktree removal")
  assert.ok(archived.includes(legacySession.id), "legacy session living in the removed worktree is archived")
  assert.deepEqual(deleted, ["ws-feature-test"])
  console.log("host worktree generation test OK: activity guard, stop confirmation, failed removal keeps archive, success archives")
} finally {
  await rm(temp, { recursive: true, force: true })
}
