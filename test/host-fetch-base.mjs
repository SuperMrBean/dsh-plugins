// Host test: creating a worktree fetches the base branch's remote first and
// starts a new branch from the fetched upstream without mutating local main.
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"

const temp = await mkdtemp(join(tmpdir(), "wtp-host-fetch-"))
const dshHome = join(temp, "dsh-home")
const remote = join(temp, "remote.git")
const seed = join(temp, "seed")
const local = join(temp, "local")
const other = join(temp, "other")
await mkdir(dshHome, { recursive: true })
await mkdir(seed, { recursive: true })

const git = (args, cwd) => execFileSync("git", args, { cwd, stdio: "ignore" })
const commit = (cwd, message) => {
  git(["add", "."], cwd)
  git(["-c", "user.name=Test", "-c", "user.email=test@example.com", "commit", "--no-verify", "-m", message], cwd)
}

git(["init", "--bare", remote], temp)
git(["init", "-b", "main"], seed)
await writeFile(join(seed, "base.txt"), "one\n")
commit(seed, "base one")
git(["remote", "add", "origin", remote], seed)
git(["push", "-u", "origin", "main"], seed)
git(["clone", remote, local], temp)
const oldMain = execFileSync("git", ["rev-parse", "HEAD"], { cwd: local, encoding: "utf8" }).trim()

git(["clone", remote, other], temp)
await writeFile(join(other, "base.txt"), "two\n")
commit(other, "base two")
git(["push", "origin", "main"], other)
const latestMain = execFileSync("git", ["rev-parse", "HEAD"], { cwd: other, encoding: "utf8" }).trim()
assert.notEqual(oldMain, latestMain)

process.env.DSH_HOME = dshHome
await writeFile(join(dshHome, "worktree-panel.json"), JSON.stringify({
  version: 1,
  root: "",
  worktreeRoot: "",
  worktreeTaskMode: "new-session",
  repos: [{ name: "fetch-demo", path: local }],
}))

const { handleCreateWorktree, handleWorktreeTask } = await import(`../lib/index.js?host-fetch=${Date.now()}`)

const workspaces = []
const agents = {
  create: async () => ({
    agent: {
      session: { id: "s-fetch-test" },
      whenIdle: async () => {},
      followup: () => {},
    },
  }),
  get: () => undefined,
}
const ctx = {
  workspaceRegistry: {
    list: () => workspaces,
    resolveByPath: async () => null,
    create: async (path, title) => {
      const workspace = {
        id: `ws-${workspaces.length + 1}`,
        path,
        title,
        createdAt: "2026-01-01T00:00:00.000Z",
        attachSession: async () => {},
      }
      workspaces.push(workspace)
      return workspace
    },
    delete: async () => {},
  },
  sessionQuery: {
    listSessions: async () => [],
    readTitleSnapshots: async () => [],
  },
  sessions: { list: () => [] },
  get: (name) => {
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
  const branch = "feature/latest-base"
  const result = await handleWorktreeTask(ctx, {
    repo: "fetch-demo",
    task: "验证从远端最新基准创建",
    branch,
  }, {})
  assert.match(result, /已从 origin 拉取/)
  assert.match(result, /基准：origin\/main/)

  const worktree = join(local, ".dsh", "workspaces", branch)
  const newHead = execFileSync("git", ["rev-parse", "HEAD"], { cwd: worktree, encoding: "utf8" }).trim()
  assert.equal(newHead, latestMain, "new worktree should start from the fetched remote tip")

  const localMain = execFileSync("git", ["rev-parse", "HEAD"], { cwd: local, encoding: "utf8" }).trim()
  assert.equal(localMain, oldMain, "the main working tree must not be fast-forwarded or changed")

  // The sidebar's create-worktree API uses a separate handler with the same
  // fetch-before-create base resolution.
  const uiBranch = "feature/ui-fetch"
  const [status, payload] = await handleCreateWorktree(ctx, { repo: "fetch-demo", branch: uiBranch })
  assert.equal(status, 200, JSON.stringify(payload))
  const uiWorktree = join(local, ".dsh", "workspaces", uiBranch)
  const uiHead = execFileSync("git", ["rev-parse", "HEAD"], { cwd: uiWorktree, encoding: "utf8" }).trim()
  assert.equal(uiHead, latestMain, "sidebar-created worktree should also use the fetched remote tip")

  // An existing local branch tracking a newer upstream is fast-forwarded
  // (losslessly) before its worktree is attached.
  git(["branch", "feature/ff", oldMain], local)
  git(["branch", "--set-upstream-to=origin/main", "feature/ff"], local)
  const ffBranch = "feature/ff"
  const [ffStatus, ffPayload] = await handleCreateWorktree(ctx, { repo: "fetch-demo", branch: ffBranch })
  assert.equal(ffStatus, 200, JSON.stringify(ffPayload))
  const ffWorktree = join(local, ".dsh", "workspaces", ffBranch)
  const ffHead = execFileSync("git", ["rev-parse", "HEAD"], { cwd: ffWorktree, encoding: "utf8" }).trim()
  assert.equal(ffHead, latestMain, "existing branch should be fast-forwarded before attaching its worktree")
  console.log("host fetch-base test OK: fetched origin/main tip used; local main working tree untouched")
} finally {
  await rm(temp, { recursive: true, force: true })
}
