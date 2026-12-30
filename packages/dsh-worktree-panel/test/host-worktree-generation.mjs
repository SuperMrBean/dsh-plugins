// Recreating a deleted branch path must not resurrect sessions from the old
// worktree generation. The current workspace membership wins for display,
// startup backfill ignores sessions older than the workspace, and removing a
// worktree archives its idle sessions so they do not return on recreation.
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { existsSync } from "node:fs"
import { mkdtemp, mkdir, writeFile, readFile, realpath, rm } from "node:fs/promises"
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

const {
  buildTree,
  attachSessionsFor,
  archiveStaleWorktreeSessions,
  handleRemoveWorktree,
  handleRemovePreview,
  handleArchiveWorktree,
  handleRestoreArchivedWorktree,
  handleSessionDeletePreview,
  handleDeleteSession,
  handleArchivedWorktreeDeletePreview,
  handleDeleteArchivedWorktree,
  saveArchivedWorktrees,
} = await import(`../lib/index.js?generation=${Date.now()}`)
const now = Date.now()
const oldSession = { id: "session-old-generation", title: "旧 feature/test", createdAt: now - 60_000 }
const newSession = { id: "session-new-generation", title: "新 feature/test", createdAt: now }
const mainSession = { id: "session-main", title: "主工作树会话", createdAt: now - 120_000 }
const legacySession = { id: "session-legacy-moved", title: "旧 enter-current 会话", createdAt: now - 120_000 }
const extraSession = { id: "session-extra-single", title: "单会话活动测试", createdAt: now - 100_000 }
const allSessions = [oldSession, newSession, mainSession, legacySession, extraSession]
const records = allSessions.map((session) => ({
  header: { id: session.id, cwd: session.id === mainSession.id || session.id === legacySession.id || session.id === extraSession.id ? repo : worktree, createdAt: session.createdAt },
  live: session.id === legacySession.id,
  persisted: true,
}))
const attached = []
const archived = []
const deleted = []
let deadWorktreeWs = false
const mainWs = {
  id: "ws-main", title: "demo-app", path: repo, createdAt: new Date(now - 120_000).toISOString(), sessionIds: [mainSession.id],
  detachSession: async (id) => { mainWs.sessionIds = mainWs.sessionIds.filter((item) => String(item) !== String(id)) },
}
const worktreeWs = {
  id: "ws-feature-test",
  title: "demo-app/feature/test",
  path: await realpath(worktree),
  createdAt: new Date(now - 30_000).toISOString(),
  sessionIds: [newSession.id],
  detachSession: async (id) => { worktreeWs.sessionIds = worktreeWs.sessionIds.filter((item) => String(item) !== String(id)) },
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
    get: (id) => id === "ws-main" ? mainWs : !deadWorktreeWs && id === worktreeWs.id ? worktreeWs : undefined,
    resolveByPath: async (path) => {
      const candidate = await realpath(path).catch(() => null)
      for (const ws of deadWorktreeWs ? [mainWs] : [mainWs, worktreeWs]) if (candidate === await realpath(ws.path).catch(() => null)) return ws
      return null
    },
    create: async (path, title) => {
      worktreeWs.id = "ws-restored"
      worktreeWs.title = title
      worktreeWs.path = await realpath(path)
      worktreeWs.createdAt = new Date().toISOString()
      worktreeWs.sessionIds = []
      deadWorktreeWs = false
      return worktreeWs
    },
    delete: async (id) => { deleted.push(id); if (id === worktreeWs.id) deadWorktreeWs = true; return true },
    archiveSession: async (id) => { archived.push(String(id)) },
    get archivedSessionIds() { return [...archived] },
    unarchiveSession: async (id) => {
      const index = archived.indexOf(String(id))
      if (index >= 0) archived.splice(index, 1)
    },
  },
}
const fakeAgent = {
  id: legacySession.id,
  session: { id: legacySession.id },
  status: "idle",
  cancel() {},
  async whenIdle() {},
  scope: { async dispose() {} },
}
const agentEntries = new Map([[legacySession.id, { id: legacySession.id, agent: fakeAgent }]])
const fakeAgents = {
  store: agentEntries,
  get: (id) => String(id) === legacySession.id ? fakeAgent : undefined,
  detachEntered(entry) { this.store.delete(entry.id) },
}
const closedSessions = []
const fakeLiveSession = {
  id: newSession.id,
  data: { async close() { closedSessions.push(newSession.id) } },
}
const fakeSessionStore = {
  store: new Map([[newSession.id, { id: newSession.id }]]),
  get: (id) => String(id) === newSession.id ? fakeLiveSession : undefined,
  list: () => [],
  detachEntered(entry) { this.store.delete(entry.id) },
}
ctx.sessions = fakeSessionStore
ctx.get = (name) => {
  if (name === "workspaceRegistry") return ctx.workspaceRegistry
  if (name === "agents") return fakeAgents
  if (name === "sessions") return fakeSessionStore
  if (name === "workingDirectory") return { get: (session) => String(session.id) === legacySession.id ? worktree : undefined }
  return undefined
}
let backgroundActive = false
let stopShouldFail = false
const activeSessionIds = new Set()
const stopped = []
ctx.waterfall = async (name, input, fallback) => {
  assert.equal(name, "workspace/session-activity")
  const id = String(input.sessionId)
  if (backgroundActive && id === newSession.id || activeSessionIds.has(id)) return [{ kind: "job", id: "job-1", label: "build" }]
  return await fallback()
}
ctx.parallel = async (name, input) => {
  if (name === "workspace/session-stop") {
    if (stopShouldFail) throw new Error("simulated stop failure")
    const id = String(input.sessionId)
    stopped.push(id)
    if (id === newSession.id) backgroundActive = false
    activeSessionIds.delete(id)
  }
}

const sessionHome = join(dshHome, "sessions", "bucket-main")
const projCacheDir = join(dshHome, "storages", "session_projcache", "sessions")
await mkdir(projCacheDir, { recursive: true })
for (const session of [oldSession, newSession, legacySession, mainSession, extraSession]) {
  await mkdir(join(sessionHome, session.id), { recursive: true })
  await writeFile(join(sessionHome, session.id, "session.v4.jsonl.zstd"), "dummy")
  await writeFile(join(projCacheDir, session.id + ".json"), "{}")
}
await writeFile(join(dshHome, "worktree-panel-titles.json"), JSON.stringify({
  [oldSession.id]: oldSession.title,
  [newSession.id]: newSession.title,
  [legacySession.id]: legacySession.title,
  [extraSession.id]: extraSession.title,
  [mainSession.id]: mainSession.title,
}))
await writeFile(join(dshHome, "worktree-panel-groups.json"), JSON.stringify({
  version: 1,
  groups: [{ id: "g1", name: "test", color: "blue", sessionIds: [oldSession.id, newSession.id, legacySession.id] }],
}))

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
  const filteredTree = await buildTree(ctx)
  const filteredWt = filteredTree.repos[0].worktrees.find((item) => item.branch === branch)
  assert.equal(filteredWt.sessions.some((s) => s.id === oldSession.id), false, "archived old-generation session is not regrouped into the recreated worktree")
  assert.ok(filteredWt.sessions.some((s) => s.id === newSession.id), "current session remains visible")
  assert.ok(filteredWt.sessions.some((s) => s.id === legacySession.id), "unarchived legacy session remains visible")

  // A rejected git removal must not archive or delete any sessions.
  await writeFile(join(worktree, "dirty.txt"), "uncommitted\n")
  backgroundActive = true
  const [previewCode, preview] = await handleRemovePreview(ctx, { repo: "demo-app", branch })
  assert.equal(previewCode, 200, preview.error)
  assert.deepEqual(preview.activeSessions.map((s) => s.id), [newSession.id])
  assert.deepEqual(preview.activeSessions[0].activity, [{ kind: "job", id: "job-1", label: "build" }])
  const [activeCode, activeBlocked] = await handleArchiveWorktree(ctx, { repo: "demo-app", branch })
  assert.equal(activeCode, 409, "activity check blocks archive without confirmation")
  assert.deepEqual(activeBlocked.activeSessions.map((s) => s.id), [newSession.id])
  assert.equal(stopped.length, 0)
  const [failedCode, failed] = await handleArchiveWorktree(ctx, { repo: "demo-app", branch, stopActivity: true })
  assert.equal(failedCode, 400, failed.error)
  assert.equal(stopped.length, 0, "dirty worktree is rejected before stopping activity")
  assert.equal(existsSync(worktree), true)
  assert.equal(archived.length, 1, "failed archive changes no session state")
  await rm(join(worktree, "dirty.txt"), { force: true })
  stopShouldFail = true
  const [stopFailCode, stopFailPayload] = await handleArchiveWorktree(ctx, { repo: "demo-app", branch, stopActivity: true })
  assert.equal(stopFailCode, 409)
  assert.match(stopFailPayload.error, /停止会话活动失败/)
  assert.equal(existsSync(worktree), true)
  assert.equal(archived.length, 1, "stop failure does not archive or delete sessions")
  stopShouldFail = false

  // Archive after explicit stop confirmation: remove the worktree, archive the
  // current-generation sessions, keep the old-generation archived session
  // untouched, and persist a restorable history record.
  const [archiveCode, archivePayload] = await handleArchiveWorktree(ctx, { repo: "demo-app", branch, stopActivity: true })
  assert.equal(archiveCode, 200, archivePayload.error)
  assert.deepEqual(stopped, [newSession.id])
  assert.equal(existsSync(worktree), false)
  assert.ok(archived.includes(oldSession.id))
  assert.ok(archived.includes(newSession.id), "current session archived on worktree archive")
  assert.ok(archived.includes(legacySession.id), "current legacy session archived on worktree archive")
  assert.equal(existsSync(join(sessionHome, newSession.id)), true, "archive keeps session storage")
  const archivedTree = await buildTree(ctx)
  assert.equal(archivedTree.repos[0].archivedWorktrees.length, 1)
  const record = archivedTree.repos[0].archivedWorktrees[0]
  assert.deepEqual(record.sessions.map((s) => s.id).sort(), [newSession.id, legacySession.id].sort())
  const rawArchiveFile = JSON.parse(await readFile(join(dshHome, "worktree-panel-archived-worktrees.json"), "utf8"))
  assert.equal(rawArchiveFile.records.length, 1)

  // Restore re-creates the worktree/workspace, unarchives and reattaches only
  // the sessions recorded for this generation.
  const [restoreCode, restorePayload] = await handleRestoreArchivedWorktree(ctx, { id: record.id })
  assert.equal(restoreCode, 200, restorePayload.error)
  assert.equal(existsSync(worktree), true)
  assert.deepEqual(archived, [oldSession.id])
  assert.ok(worktreeWs.sessionIds.includes(newSession.id))
  assert.ok(worktreeWs.sessionIds.includes(legacySession.id))
  assert.equal(existsSync(join(dshHome, "worktree-panel-archived-worktrees.json")), true)
  assert.equal((await buildTree(ctx)).repos[0].archivedWorktrees.length, 0)

  // True deletion must remove current-generation sessions and their storage,
  // but must never delete the archived old-generation session with the same cwd.
  backgroundActive = true
  await writeFile(join(worktree, "dirty.txt"), "uncommitted\n")
  const [deleteDirtyCode] = await handleRemoveWorktree(ctx, { repo: "demo-app", branch, stopActivity: true })
  assert.equal(deleteDirtyCode, 400)
  assert.equal(existsSync(join(sessionHome, newSession.id)), true, "failed hard delete preserves session storage")
  await rm(join(worktree, "dirty.txt"), { force: true })
  const [code, payload] = await handleRemoveWorktree(ctx, { repo: "demo-app", branch, stopActivity: true })
  assert.equal(code, 200, payload.error)
  assert.deepEqual(payload.deletedSessions.sort(), [newSession.id, legacySession.id].sort())
  assert.equal(existsSync(worktree), false)
  assert.equal(existsSync(join(sessionHome, newSession.id)), false, "current session storage is really deleted")
  assert.equal(existsSync(join(sessionHome, legacySession.id)), false, "archived/current legacy session storage is really deleted")
  assert.equal(existsSync(join(sessionHome, oldSession.id)), true, "old-generation archived session is not deleted")
  assert.equal(existsSync(join(projCacheDir, newSession.id + ".json")), false)
  assert.equal(existsSync(join(projCacheDir, oldSession.id + ".json")), true)
  assert.deepEqual(archived, [oldSession.id], "archived old-generation session keeps its archive state")
  const finalGroups = JSON.parse(await readFile(join(dshHome, "worktree-panel-groups.json"), "utf8"))
  assert.deepEqual(finalGroups.groups[0].sessionIds, [oldSession.id])
  const finalTitles = JSON.parse(await readFile(join(dshHome, "worktree-panel-titles.json"), "utf8"))
  assert.equal(finalTitles[newSession.id], undefined)
  assert.equal(finalTitles[oldSession.id], oldSession.title)
  assert.equal(agentEntries.has(legacySession.id), false, "live agent entry is unregistered before deletion")
  assert.deepEqual(closedSessions, [newSession.id], "live session data is closed before its storage is removed")
  assert.equal(fakeSessionStore.store.has(newSession.id), false, "live session entry is detached from the store")
  assert.deepEqual(deleted, ["ws-feature-test", "ws-restored"])
  // Single-session deletion: exact id only, including archived sessions the
  // user explicitly targets, without touching the other persisted sessions.
  const [sessionPreviewCode, sessionPreview] = await handleSessionDeletePreview(ctx, { sessionId: oldSession.id })
  assert.equal(sessionPreviewCode, 200, sessionPreview.error)
  assert.deepEqual(sessionPreview.activeSessions, [])
  const [sessionDeleteCode, sessionDeleted] = await handleDeleteSession(ctx, { sessionId: oldSession.id })
  assert.equal(sessionDeleteCode, 200, sessionDeleted.error)
  assert.equal(existsSync(join(sessionHome, oldSession.id)), false)
  assert.equal(existsSync(join(projCacheDir, oldSession.id + ".json")), false)
  assert.equal(existsSync(join(sessionHome, mainSession.id)), true, "unrelated session storage survives")
  assert.equal(archived.includes(oldSession.id), false)
  const [missingCode] = await handleDeleteSession(ctx, { sessionId: "session-does-not-exist" })
  assert.equal(missingCode, 404)
  // Single-session activity guard: block without confirmation, fail closed if
  // stopping fails, and delete only after confirmed stop clears the activity.
  activeSessionIds.add(extraSession.id)
  const [extraPreviewCode, extraPreview] = await handleSessionDeletePreview(ctx, { sessionId: extraSession.id })
  assert.equal(extraPreviewCode, 200, extraPreview.error)
  assert.deepEqual(extraPreview.activeSessions.map((item) => item.id), [extraSession.id])
  const [extraBlockedCode] = await handleDeleteSession(ctx, { sessionId: extraSession.id })
  assert.equal(extraBlockedCode, 409)
  assert.equal(existsSync(join(sessionHome, extraSession.id)), true)
  stopShouldFail = true
  const [extraStopFailedCode, extraStopFailed] = await handleDeleteSession(ctx, { sessionId: extraSession.id, stopActivity: true })
  assert.equal(extraStopFailedCode, 409)
  assert.match(extraStopFailed.error, /停止会话活动失败/)
  assert.equal(existsSync(join(sessionHome, extraSession.id)), true, "failed stop keeps single-session storage")
  stopShouldFail = false
  const [extraDeleteCode, extraDeleted] = await handleDeleteSession(ctx, { sessionId: extraSession.id, stopActivity: true })
  assert.equal(extraDeleteCode, 200, extraDeleted.error)
  assert.equal(existsSync(join(sessionHome, extraSession.id)), false)
  assert.equal(existsSync(join(projCacheDir, extraSession.id + ".json")), false)
  assert.equal(stopped.includes(extraSession.id), true)
  // Deleting an archived worktree record removes its still-existing recorded
  // sessions, then removes the record itself; unrelated sessions stay intact.
  await saveArchivedWorktrees([{
    id: "archived-delete-test",
    repo: "demo-app",
    branch: "archived/test",
    path: join(temp, "archived-test"),
    workspaceId: null,
    workspaceTitle: "demo-app/archived/test",
    createdAt: null,
    archivedAt: new Date().toISOString(),
    sessions: [{ id: mainSession.id, title: mainSession.title }],
  }])
  activeSessionIds.add(mainSession.id)
  const [archivedPreviewCode, archivedPreview] = await handleArchivedWorktreeDeletePreview(ctx, { id: "archived-delete-test" })
  assert.equal(archivedPreviewCode, 200, archivedPreview.error)
  assert.equal(archivedPreview.branch, "archived/test")
  assert.deepEqual(archivedPreview.activeSessions.map((item) => item.id), [mainSession.id])
  const [archivedBlockedCode] = await handleDeleteArchivedWorktree(ctx, { id: "archived-delete-test" })
  assert.equal(archivedBlockedCode, 409)
  assert.equal(existsSync(join(sessionHome, mainSession.id)), true)
  const [archivedDeleteCode, archivedDelete] = await handleDeleteArchivedWorktree(ctx, { id: "archived-delete-test", stopActivity: true })
  assert.equal(archivedDeleteCode, 200, archivedDelete.error)
  assert.deepEqual(archivedDelete.deletedSessions, [mainSession.id])
  assert.equal(stopped.includes(mainSession.id), true)
  assert.equal(existsSync(join(sessionHome, mainSession.id)), false)
  assert.equal(existsSync(join(projCacheDir, mainSession.id + ".json")), false)
  assert.equal((await buildTree(ctx)).repos[0].archivedWorktrees.length, 0)
  const archivedFileAfterDelete = JSON.parse(await readFile(join(dshHome, "worktree-panel-archived-worktrees.json"), "utf8"))
  assert.equal(archivedFileAfterDelete.records.length, 0)
  const [missingArchivedCode] = await handleDeleteArchivedWorktree(ctx, { id: "missing" })
  assert.equal(missingArchivedCode, 404)
  console.log("host worktree generation test OK: archive/restore; worktree and single-session hard delete are scoped")
} finally {
  await rm(temp, { recursive: true, force: true })
}
