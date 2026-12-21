/**
 * Build lib/client.js in the browser module-loader format.
 *
 * esbuild bundles the local TS/TSX client half and extracts CSS modules. The
 * output is wrapped in the same `window.__ModuleLoader__.load({ id, factory })`
 * shape the shipped client packages use, with the CSS injected under the
 * plugin's package id so the module system can remove it on unload.
 */
import { build } from 'esbuild'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const id = pkg.name
const entry = join(root, 'src/client/index.ts')
const outdir = join(root, 'lib')

// The shell's static module table. Everything else (including the small
// workspace-path helpers) is bundled into this plugin's client artifact.
const platformModules = new Set([
  'react',
  'react/jsx-runtime',
  'react-dom',
  'react-dom/client',
  '@deepseek-ai/cordis',
  'zod',
  '@tanstack/react-virtual',
  '@deepseek-ai/dsh-client-store',
  '@deepseek-ai/dsh-client-ui-slots',
  '@deepseek-ai/dsh-client-ui-primitives',
  '@deepseek-ai/dsh-client-ui-dockkit',
])

rmSync(outdir, { recursive: true, force: true })
mkdirSync(outdir, { recursive: true })

const result = await build({
  absWorkingDir: root,
  entryPoints: { client: entry },
  bundle: true,
  write: false,
  outdir,
  format: 'cjs',
  platform: 'browser',
  target: ['es2022'],
  jsx: 'automatic',
  loader: { '.css': 'local-css' },
  external: [...platformModules],
  logLevel: 'warning',
})

const jsOutput = result.outputFiles.find(file => file.path.endsWith('.js'))
const cssOutput = result.outputFiles.find(file => file.path.endsWith('.css'))
if (jsOutput === undefined) throw new Error('esbuild produced no client.js')
const css = cssOutput?.text ?? ''
const js = jsOutput.text.replace(/^"use strict";\r?\n/, '')
const cssId = `${id}/styles.css`
const inject = `if (typeof document !== 'undefined') {
  if (document.querySelector('style[data-plugin-css=' + ${JSON.stringify(JSON.stringify(cssId))} + ']') === null) {
    const tag = document.createElement('style');
    tag.dataset.plugin = ${JSON.stringify(id)};
    tag.dataset.pluginCss = ${JSON.stringify(cssId)};
    tag.textContent = ${JSON.stringify(css)};
    document.head.appendChild(tag);
  }
}`

const body = `${inject}\n${js}`
const wrapped = `window.__ModuleLoader__.load({
  id: ${JSON.stringify(id)},
  factory: function factory(require) {
    "use strict";
    var module = { exports: {} };
    var exports = module.exports;
${body}
    return module.exports;
  }
});
`
const out = join(outdir, 'client.js')
writeFileSync(out, wrapped)
console.log(`built ${out} (${wrapped.length} bytes, css ${css.length} bytes)`)
