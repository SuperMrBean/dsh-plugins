// Browser handoff helper: choose the forked child only once the official
// session list has received it, and never retry a failed handoff.
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const source = readFileSync(join(root, "lib/client.js"), "utf8")
const extract = (name) => {
  const start = source.indexOf(`function ${name}(`)
  assert.ok(start >= 0, `generated client must include ${name}`)
  let depth = 0
  let end = -1
  for (let i = start; i < source.length; i++) {
    if (source[i] === "{") depth++
    else if (source[i] === "}" && --depth === 0) { end = i + 1; break }
  }
  assert.ok(end > start, `${name} must have a complete body`)
  return new Function(`${source.slice(start, end)}; return ${name}`)()
}
const pending = extract("__wtpPendingHandoffId")
const failure = extract("__wtpHandoffFailure")
const scheduled = extract("__wtpScheduledHandoffId")
const child = "session-child"
const list = { byId: { [child]: { id: child, title: "实施" } } }
const tree = { handoffs: [{ parentSessionId: "parent", sessionId: child, status: "scheduled" }] }
assert.equal(pending(tree, list, "parent"), child)
assert.equal(pending(tree, list, "other"), null, "only the planning parent hands off")
assert.equal(pending(tree, { byId: {} }, "parent"), null, "wait for the official session feed")
assert.equal(pending({ handoffs: [{ ...tree.handoffs[0], error: "fork failed" }] }, list, "parent"), null)
assert.equal(pending({ handoffs: [{ ...tree.handoffs[0], parentSessionId: "other" }] }, list, "parent"), null)
assert.equal(pending(tree, list, "parent", () => true), null, "opened handoffs are skipped")
const newer = "session-newer"
assert.equal(pending({
  handoffs: [...tree.handoffs, { parentSessionId: "parent", sessionId: newer }],
}, { byId: { ...list.byId, [newer]: { id: newer } } }, "parent", (id) => id === child), newer, "the newest unopened handoff wins")
const failedRecord = { parentSessionId: "parent", sessionId: "failed-child", status: "failed", error: "attach failed" }
assert.equal(failure({ handoffs: [failedRecord] }, "parent")?.error, "attach failed")
assert.equal(failure({ handoffs: [failedRecord] }, "other"), null)
assert.equal(failure({ handoffs: [failedRecord, { parentSessionId: "parent", sessionId: child, status: "started" }] }, "parent"), null, "newer success supersedes an old failure")
assert.equal(failure({ handoffs: [failedRecord, { ...tree.handoffs[0], sessionId: newer }] }, "parent")?.error, "attach failed", "an in-progress retry does not hide an earlier failure")
assert.equal(scheduled(tree, "parent"), child, "scheduled handoffs trigger /tree polling")
assert.equal(scheduled({ handoffs: [{ ...tree.handoffs[0], status: "forking" }] }, "parent"), child)
assert.equal(scheduled({ handoffs: [{ ...tree.handoffs[0], status: "ready" }] }, "parent"), child)
assert.equal(scheduled(tree, "other"), null)
assert.equal(scheduled({ handoffs: [{ parentSessionId: "parent", sessionId: child, status: "started" }] }, "parent"), null, "polling stops after settlement")

const effectStart = source.indexOf("const wtpHandoffId = __wtpPendingHandoffId")
assert.ok(effectStart >= 0, "SessionTree must evaluate the pending handoff")
const effect = source.slice(effectStart, effectStart + 1400)
assert.match(effect, /react\.useEffect/, "opening must be an effect, not a render side effect")
assert.match(effect, /open\(wtpHandoffId\)/, "the ready child must be opened")
assert.match(effect, /sessionStorage/, "a tab must not reopen the same handoff on every render")
assert.match(source, /wtp\.setActionError\(message\)/, "a failed handoff must surface through the panel error banner")
assert.match(source, /wtp\.api\.handoffs\(\)/, "pending handoff polling uses the lightweight handoff endpoint")
console.log("client handoff test OK: waits for official child feed, ignores failures, opens once")
