/**
 * dsh-tavily-switch — the combined plugin.
 *
 * - `provider.js` registers the `tavily` search provider on the web seam
 *   (selected because the bundle patch pins `web.searchProvider: tavily`).
 *   The provider switches between Tavily (multi-key, quota-aware failover)
 *   and the built-in DeepSeek provider, so the stock `web_search` tool keeps
 *   working with either backend.
 * - `tools.js` registers the switch-aware direct Tavily tools
 *   (`tavily_search` / `tavily_extract` / `tavily_map` / `tavily_crawl` /
 *   `tavily_research`), which throw while the switch is OFF instead of
 *   silently dialing Tavily.
 * - `backend.js` serves the switch/key/usage routes the settings card reads.
 * - `client.js` (built to `lib/client.js`) renders the settings card on the
 *   Plugins page and the switch pill in the composer input dock.
 */
import { installSearchProvider } from './provider.js'
import { installTavilyTools } from './tools.js'
import { installBackend } from './backend.js'
import { createRuntime } from './state.js'

export const name = 'dsh-tavily-switch'

export const inject = ['web', 'tools', 'webServer', 'credentials', 'systemPrompt']

export function apply(ctx) {
  const runtime = createRuntime()
  const disposeProvider = installSearchProvider(ctx, runtime)
  const disposeTools = installTavilyTools(ctx, runtime)
  installBackend(ctx, runtime)

  // The fiber owns the teardown: unloading the row unregisters the provider,
  // every direct Tavily tool, and every route this row added.
  ctx.effect(() => () => { disposeProvider(); disposeTools() })
}
