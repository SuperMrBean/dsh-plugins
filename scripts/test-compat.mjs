/**
 * Cross-version compatibility runner.
 *
 * Runs this plugin's test suite against one or more installed dsh releases, so
 * "supports 0.1.5 and up" is a verified claim rather than an assertion.
 *
 * For each version it:
 *   1. installs the dsh packages the plugin/tests import into .compat/<version>
 *      (skipped when already present, or with --no-install);
 *   2. copies src/, test/, package.json and cordis.patch.yml into
 *      .compat/<version>/run so bare imports resolve to THAT release;
 *   3. runs `node --test` there and reports pass/fail.
 *
 * Usage:
 *   node scripts/test-compat.mjs                       # default version matrix
 *   node scripts/test-compat.mjs 0.1.5-rc.3 0.2.0-rc.1 # explicit versions
 *   node scripts/test-compat.mjs --no-install 0.1.7-rc.2
 *
 * `NPM_FLAGS` is passed through to npm (e.g. NPM_FLAGS="--registry=...").
 */
import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const pluginDir = resolve(here, '..')
const compatRoot = join(pluginDir, '.compat')

/**
 * The newest release of each supported minor line (keep in step with the README
 * table). `0.1.7-rc.1` is omitted because it is the devDependency and the plain
 * `npm test` already runs against it.
 */
const DEFAULT_VERSIONS = ['0.1.5-rc.3', '0.1.6-alpha.2', '0.1.7-rc.2', '0.2.0-rc.2', '0.2.1-rc.4', '0.2.2-alpha.2', '0.3.0-rc.4']

/** The dsh packages the plugin imports at runtime plus the ones its tests need. */
const PACKAGES = [
  '@deepseek-ai/dsh-app-boot',
  '@deepseek-ai/dsh-web',
  '@deepseek-ai/dsh-tools',
  '@deepseek-ai/dsh-base',
  '@deepseek-ai/dsh-home-paths',
]

const argv = process.argv.slice(2)
const install = !argv.includes('--no-install')
const versions = argv.filter((value) => !value.startsWith('--'))
const targets = versions.length > 0 ? versions : DEFAULT_VERSIONS

const npmFlags = (process.env.NPM_FLAGS ?? '').split(' ').filter((flag) => flag.length > 0)

function fail(message) {
  console.error(`\n✖ ${message}`)
  process.exit(1)
}

function ensureInstalled(version) {
  const dir = join(compatRoot, version)
  mkdirSync(dir, { recursive: true })
  const manifest = join(dir, 'package.json')
  if (!existsSync(manifest)) {
    writeFileSync(manifest, JSON.stringify({ name: `dsh-compat-${version}`, private: true, type: 'module' }, null, 2) + '\n')
  }
  const probe = join(dir, 'node_modules', '@deepseek-ai', 'dsh-app-boot', 'package.json')
  if (existsSync(probe)) return dir
  if (!install) fail(`${version} is not installed under .compat/ and --no-install was given`)
  console.log(`  installing ${version} ...`)
  const specs = PACKAGES.map((name) => `${name}@${version}`).concat('js-yaml@^4.2.0')
  const result = spawnSync('npm', ['install', '--no-audit', '--no-fund', ...npmFlags, ...specs], {
    cwd: dir,
    stdio: 'inherit',
  })
  if (result.status !== 0) fail(`npm install failed for ${version}`)
  return dir
}

function stage(version, dir) {
  const run = join(dir, 'run')
  rmSync(run, { recursive: true, force: true })
  mkdirSync(run, { recursive: true })
  for (const entry of ['src', 'test']) {
    cpSync(join(pluginDir, entry), join(run, entry), { recursive: true })
  }
  for (const entry of ['package.json', 'cordis.patch.yml']) {
    cpSync(join(pluginDir, entry), join(run, entry))
  }
  return run
}

function runSuite(run) {
  // An explicit glob (not a bare `--test`) so a local .compat/ tree can never
  // be picked up as extra test files.
  const result = spawnSync('node', ['--test', 'test/**/*.test.js'], { cwd: run, encoding: 'utf8' })
  const output = `${result.stdout ?? ''}${result.stderr ?? ''}`
  const counts = {}
  for (const key of ['tests', 'pass', 'fail', 'skipped']) {
    const match = output.match(new RegExp(`^\\u2139 ${key} (\\d+)$`, 'm'))
    counts[key] = match === null ? 0 : Number(match[1])
  }
  const failures = output
    .split('\n')
    .filter((line) => line.startsWith('✖ ') && !line.includes('failing tests'))
    .map((line) => line.replace(/^✖ /, '').trim())
  return { status: result.status, counts, failures, output }
}

console.log(`dsh-tavily-switch cross-version check — ${targets.length} release(s)\n`)

const rows = []
for (const version of targets) {
  console.log(`▶ ${version}`)
  const dir = ensureInstalled(version)
  const run = stage(version, dir)
  const { counts, failures } = runSuite(run)
  const ok = counts.fail === 0 && failures.length === 0
  rows.push({ version, ok, counts, failures })
  const skipNote = counts.skipped > 0 ? `, ${counts.skipped} skipped` : ''
  console.log(`  ${ok ? '✔' : '✖'} ${counts.pass}/${counts.tests} passed${skipNote}`)
  for (const failure of failures) console.log(`      - ${failure}`)
  console.log('')
}

const supported = readFileSync(join(pluginDir, 'package.json'), 'utf8')
const peers = JSON.parse(supported).peerDependencies
console.log('package.json peer ranges:')
for (const [name, range] of Object.entries(peers)) console.log(`  ${name}: ${range}`)
console.log('')

const failed = rows.filter((row) => !row.ok)
if (failed.length > 0) {
  console.error(`✖ ${failed.length}/${rows.length} release(s) failed: ${failed.map((row) => row.version).join(', ')}`)
  process.exit(1)
}
console.log(`✔ all ${rows.length} release(s) passed`)
