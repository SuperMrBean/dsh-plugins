/**
 * Verifies the bundle patch against the REAL `@deepseek-ai/dsh-base` layer it
 * overrides. A bundle patch is applied after the base bundle's patch, so this
 * reimplements `applyEntryPatches` (read from dsh-app-boot) faithfully and
 * proves the `web` row override actually matches and takes effect.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join, dirname } from 'node:path'
import { createRequire } from 'node:module'
import yaml from 'js-yaml'

const require = createRequire(import.meta.url)
const here = dirname(fileURLToPath(import.meta.url))

// The base patch uses the `!!js` custom tag (evaluated by the Cordis patch
// loader). For this test we only need it to parse, not to evaluate.
const schema = yaml.DEFAULT_SCHEMA.extend([
  new yaml.Type('tag:yaml.org,2002:js', { kind: 'scalar', resolve: (data) => data !== null, construct: (data) => data }),
])

function loadYaml(file) {
  return yaml.load(readFileSync(file, 'utf8'), { schema })
}

const patch = loadYaml(join(here, '..', 'cordis.patch.yml'))

function basePatch() {
  const baseDir = dirname(require.resolve('@deepseek-ai/dsh-base/package.json'))
  return loadYaml(join(baseDir, 'cordis.patch.yml'))
}

// Faithful reimplementation of applyEntryPatches from dsh-app-boot.
function applyEntryPatches(data, patches) {
  if (!patches?.length) return [...data]
  data = structuredClone(data)
  const entryMap = new Map()
  const buildMap = (entries) => {
    for (const entry of entries) {
      if (entry.id) entryMap.set(entry.id, entry)
      if (entry.group && Array.isArray(entry.config)) buildMap(entry.config)
    }
  }
  buildMap(data)
  for (const patchEntry of patches) {
    const { id, insert, name, ...overrides } = patchEntry
    if (insert) {
      if (id) {
        const target = entryMap.get(id)
        if (!target || !target.group) continue
        if (!Array.isArray(target.config)) target.config = []
        target.config.push(...insert)
      } else data.push(...insert)
      buildMap(insert)
      continue
    }
    if (!id) continue
    const target = entryMap.get(id)
    if (!target) continue
    if (name && name !== target.name) continue
    for (const [key, value] of Object.entries(overrides)) {
      if (key === 'id') continue
      target[key] = value
    }
  }
  return data
}

test('bundle patch overrides the base web row and inserts the plugin row', () => {
  assert.ok(Array.isArray(patch))
  assert.equal(patch.length, 2)

  const [webOverride, insertEntry] = patch
  assert.equal(webOverride.id, 'web')
  assert.equal(webOverride.name, '@deepseek-ai/dsh-web')
  assert.deepEqual(webOverride.config, { searchProvider: 'tavily', fetchProvider: 'http' })
  assert.ok(insertEntry.insert, 'second patch entry must be an insert')
  assert.equal(insertEntry.insert[0].id, 'dsh-tavily-switch')
  assert.equal(insertEntry.insert[0].name, 'dsh-tavily-switch')
})

test('the override matches the base web row and flips the pinned provider', () => {
  const composed = applyEntryPatches(applyEntryPatches([], basePatch()), patch)
  const web = composed.find((entry) => entry.id === 'web')
  assert.ok(web, 'the web row must exist after composition')
  assert.equal(web.name, '@deepseek-ai/dsh-web')
  assert.deepEqual(web.config, { searchProvider: 'tavily', fetchProvider: 'http' })
  assert.ok(composed.some((entry) => entry.id === 'dsh-tavily-switch'), 'the plugin row must be inserted')
})
