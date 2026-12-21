import { test } from 'node:test'
import assert from 'node:assert/strict'
import { writeFileSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  OFFICIAL_PROVIDER_ID,
  STRATEGIES,
  TAVILY_KEYS_REF,
  TAVILY_PRIMARY_REF,
  TAVILY_PROVIDER_ID,
  clampInt,
  isValidStrategy,
  maskValue,
  orderKeys,
  parseKeyList,
  readJsonFile,
  resolveTavilyKeys,
} from '../src/lib.js'

test('stable ids and refs', () => {
  assert.equal(TAVILY_PROVIDER_ID, 'tavily')
  assert.equal(OFFICIAL_PROVIDER_ID, 'deepseek-official')
  assert.equal(TAVILY_KEYS_REF, 'TAVILY_API_KEYS')
})

test('STRATEGIES and isValidStrategy', () => {
  assert.deepEqual(STRATEGIES, ['rotate', 'low-usage-first', 'high-usage-first'])
  assert.equal(isValidStrategy('rotate'), true)
  assert.equal(isValidStrategy('bogus'), false)
  assert.equal(isValidStrategy(undefined), false)
})

test('maskValue', () => {
  const long = 'tvly-dev-1234567890abcdef'
  assert.equal(maskValue(long), 'tvly-dev-123…cdef')
  assert.equal(maskValue('short'), '••••')
  assert.equal(maskValue(''), '')
  assert.equal(maskValue('tvly-dev-1234567890abcdef, tvly-dev-xyz'),
    'tvly-dev-123…cdef, ••••')
})

test('parseKeyList', () => {
  assert.deepEqual(parseKeyList(' a , b , a , , c '), ['a', 'b', 'c'])
  assert.deepEqual(parseKeyList(''), [])
  assert.deepEqual(parseKeyList(undefined), [])
  assert.deepEqual(parseKeyList('only'), ['only'])
})

test('orderKeys: rotate keeps order', () => {
  assert.deepEqual(orderKeys(['b', 'a', 'c'], 'rotate', () => 0), ['b', 'a', 'c'])
})

test('orderKeys: low-usage-first asc, unknown treated as 0', () => {
  const usageOf = (key) => ({ a: 100, b: null }[key] ?? 0)
  assert.deepEqual(orderKeys(['a', 'b', 'c'], 'low-usage-first', usageOf), ['b', 'c', 'a'])
})

test('orderKeys: high-usage-first desc', () => {
  const usageOf = (key) => ({ a: 100, b: 10 }[key] ?? 0)
  assert.deepEqual(orderKeys(['c', 'a', 'b'], 'high-usage-first', usageOf), ['a', 'b', 'c'])
})

test('clampInt', () => {
  assert.equal(clampInt(3, 1, 20, 5), 3)
  assert.equal(clampInt(0, 1, 20, 5), 1)
  assert.equal(clampInt(99, 1, 20, 5), 20)
  assert.equal(clampInt(undefined, 1, 20, 5), 5)
  assert.equal(clampInt('abc', 1, 20, 5), 5)
  assert.equal(clampInt(2.6, 1, 20, 5), 3)
})

function credsRef(values) {
  return {
    async resolve(ref) {
      return Object.prototype.hasOwnProperty.call(values, ref) ? { value: values[ref], source: 'test' } : undefined
    },
  }
}

test('resolveTavilyKeys: list is authoritative over the primary', async () => {
  const runtime = { keys: [] }
  const keys = await resolveTavilyKeys(credsRef({ TAVILY_API_KEYS: 'a, b', TAVILY_API_KEY: 'primary-only' }), runtime)
  assert.deepEqual(keys, ['a', 'b'])
  assert.deepEqual(runtime.keys, ['a', 'b'])
})

test('resolveTavilyKeys: falls back to the primary when the list is empty', async () => {
  const runtime = { keys: [] }
  const keys = await resolveTavilyKeys(credsRef({ TAVILY_API_KEY: 'primary-only' }), runtime)
  assert.deepEqual(keys, ['primary-only'])
  assert.deepEqual(runtime.keys, ['primary-only'])
})

test('resolveTavilyKeys: returns the warm cache when both refs are empty', async () => {
  const runtime = { keys: ['warm'] }
  const keys = await resolveTavilyKeys(credsRef({}), runtime)
  assert.deepEqual(keys, ['warm'])
})

test('resolveTavilyKeys: tolerates a throwing credential service', async () => {
  const runtime = { keys: [] }
  const keys = await resolveTavilyKeys({ async resolve() { throw new Error('boom') } }, runtime)
  assert.deepEqual(keys, [])
})

test('readJsonFile: missing or broken file falls back', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-tavily-switch-test-'))
  assert.deepEqual(readJsonFile(join(dir, 'nope.json'), { x: 1 }), { x: 1 })
  const broken = join(dir, 'broken.json')
  writeFileSync(broken, 'not json')
  assert.deepEqual(readJsonFile(broken, { x: 1 }), { x: 1 })
  const good = join(dir, 'good.json')
  writeFileSync(good, '{"a":1}')
  assert.deepEqual(readJsonFile(good, { x: 1 }), { a: 1 })
})
