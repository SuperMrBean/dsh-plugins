/**
 * Client half source for dsh-tavily-switch.
 * `factory` must stay self-contained: scripts/build-client.mjs serializes it
 * with Function.prototype.toString into the window.__ModuleLoader__ bundle.
 */
export const id = 'dsh-tavily-switch'

export function factory(require) {
  const react = require('react')

  const inject = ['slots']

  // The Tavily usage endpoint is rate limited, so the pill only ever asks for it
  // on demand: no timers anywhere. A pointer that leaves within this window
  // never fires a request at all, and a pointer that leaves mid-flight aborts
  // the one in progress.
  const HOVER_DEBOUNCE_MS = 250

  const STRATEGIES = [
    { id: 'rotate', label: 'Round-robin', hint: 'Use keys in turn; on HTTP 401/429 (invalid key or exhausted quota) the next key is tried automatically.' },
    { id: 'low-usage-first', label: 'Lowest usage first', hint: 'Re-orders keys by current Tavily usage, least-used first. The first key becomes primary.' },
    { id: 'high-usage-first', label: 'Highest usage first', hint: 'Re-orders keys by current Tavily usage, most-used first. The first key becomes primary.' },
  ]

  const ICONS = {
    eye: ['M1.5 8C1.5 8 4 3.5 8 3.5S14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8Z', 'M8 5.8a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4Z'],
    eyeOff: ['M1.5 8C1.5 8 4 3.5 8 3.5c1.6 0 3 .5 4.1 1.2', 'M14.5 8C14.5 8 12 12.5 8 12.5c-1.6 0-3-.5-4.1-1.2', 'M2 2l12 12', 'M8 5.8a2.2 2.2 0 0 1 2.2 2.2'],
    pencil: ['M11.2 2.3l2.5 2.5L6 12.5l-3.3.8.8-3.3 7.7-7.7Z', 'M9.5 4l2.5 2.5'],
    trash: ['M2.5 4h11', 'M6.2 4V2.8h3.6V4', 'M4.2 4l.7 9.2h6.2L11.8 4', 'M6.5 6.5v4.2', 'M9.5 6.5v4.2'],
    check: ['M3 8.5l3.5 3.5L13 5'],
    close: ['M4 4l8 8', 'M12 4l-8 8'],
    restore: ['M8 3a5 5 0 1 0 4.9 4', 'M13.4 1.8V5H10'],
  }

  const btn = { height: 28, borderRadius: 14, border: '1px solid var(--dsw-alias-border-l2)', background: 'var(--dsw-alias-bg-layer-1)', color: 'var(--dsw-alias-label-primary)', padding: '0 10px', cursor: 'pointer', fontSize: 12 }
  const inputStyle = { boxSizing: 'border-box', border: '1px solid var(--dsw-alias-border-l2)', width: '100%', background: 'var(--dsw-alias-bg-layer-1)', color: 'var(--dsw-alias-label-primary)', borderRadius: 8, padding: '8px 10px', fontSize: 13, fontFamily: 'var(--ds-font-family-code, monospace)' }

  function formatDate(iso) {
    if (!iso) return '—'
    const d = new Date(iso)
    if (isNaN(d.getTime())) return '—'
    const pad = (n) => String(n).padStart(2, '0')
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
  }

  function SvgIcon({ name, size, style }) {
    const paths = ICONS[name] || []
    return react.createElement('svg', { width: size || 14, height: size || 14, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true', style: style },
      paths.map((d, index) => react.createElement('path', { key: index, d: d })),
    )
  }

  function IconButton({ icon, title, onClick, disabled, danger, className }) {
    return react.createElement('button', {
      type: 'button',
      title: title,
      'aria-label': title,
      disabled: disabled,
      onClick: onClick,
      className: className || 'dts-icon-btn',
      style: { width: 26, height: 26, borderRadius: 6, border: 'none', background: 'transparent', color: danger ? 'var(--dsw-alias-state-error-primary)' : 'var(--dsw-alias-label-tertiary)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: 0, flex: 'none' },
    }, react.createElement(SvgIcon, { name: icon, size: 13 }))
  }

  function UsageCircle({ percent, size, label, onClick }) {
    const radius = 15
    const circumference = 2 * Math.PI * radius
    const pct = percent != null ? Math.min(100, Math.max(0, percent)) : 0
    const dim = size || 44
    return react.createElement('button', { type: 'button', title: 'Reload usage', 'aria-label': 'Reload usage', onClick: onClick, style: { position: 'relative', width: dim, height: dim, border: 'none', background: 'transparent', padding: 0, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' } },
      react.createElement('svg', { width: dim, height: dim, viewBox: '0 0 40 40' },
        react.createElement('circle', { cx: 20, cy: 20, r: radius, fill: 'none', stroke: 'var(--dsw-alias-border-l2)', strokeWidth: 4 }),
        react.createElement('circle', { cx: 20, cy: 20, r: radius, fill: 'none', stroke: 'var(--dsw-alias-state-success-primary)', strokeWidth: 4, strokeLinecap: 'round', strokeDasharray: circumference, strokeDashoffset: circumference - (pct / 100) * circumference, transform: 'rotate(-90 20 20)' }),
      ),
      react.createElement('span', { style: { position: 'absolute', fontSize: 11, fontWeight: 600, color: 'var(--dsw-alias-label-primary)' } }, label != null ? label : (percent != null ? percent + '%' : '—')),
    )
  }

  function Switch({ checked, onChange, disabled }) {
    const track = { width: 40, height: 22, borderRadius: 11, border: 'none', background: checked ? 'var(--dsw-alias-state-success-primary)' : 'var(--dsw-alias-border-l2)', cursor: 'pointer', position: 'relative', padding: 0, flex: 'none', transition: 'background .15s ease' }
    const thumb = { position: 'absolute', top: 3, left: checked ? 21 : 3, width: 16, height: 16, borderRadius: 8, background: 'var(--dsw-alias-bg-layer-1)', transition: 'left .15s ease' }
    return react.createElement('button', { type: 'button', role: 'switch', 'aria-checked': checked, disabled: disabled, onClick: () => onChange(!checked), style: track }, react.createElement('span', { style: thumb }))
  }

  /**
   * Compact ON/OFF toggle that lives in the composer's input dock, right by the
   * input box. It mirrors the switch on the Plugins page and, when ON, sends
   * web_search through Tavily; when OFF, through the built-in DeepSeek search.
   */
  function TavilyInputSwitch() {
    const [enabled, setEnabled] = react.useState(null)
    const [activity, setActivity] = react.useState(null)
    const [busy, setBusy] = react.useState(false)
    const [hover, setHover] = react.useState(false)
    const [usage, setUsage] = react.useState(null)
    const [usageError, setUsageError] = react.useState(null)
    const [loading, setLoading] = react.useState(false)
    const [rect, setRect] = react.useState(null)
    const anchorRef = react.useRef(null)

    // One mount read so the pill renders the correct position. Everything after
    // this is on demand (hover) — there are deliberately no timers.
    react.useEffect(() => {
      let mounted = true
      fetch('/api/tavily-manager', { cache: 'no-store' })
        .then((response) => response.json())
        .then((data) => {
          if (!mounted || !data.ok) return
          setEnabled(data.enabled)
          if (data.activity) setActivity(data.activity)
        })
        .catch(() => {})
      return () => { mounted = false }
    }, [])

    // On-demand only: the hover fires the read, leaving cancels it. The 250ms
    // debounce means a quick fly-by never hits the rate-limited usage endpoint,
    // and leaving mid-flight aborts the request that is already out. `?fresh=1`
    // bypasses the server's read cache so the figure really comes from Tavily.
    react.useEffect(() => {
      if (!hover) return undefined
      let mounted = true
      const controller = new AbortController()
      setLoading(true)
      const timer = setTimeout(() => {
        Promise.all([
          fetch('/api/tavily-usage?fresh=1', { cache: 'no-store', signal: controller.signal })
            .then((response) => response.json())
            .then((data) => {
              if (!mounted) return
              if (data.ok) { setUsage(data.totals ?? null); setUsageError(null) }
              else { setUsageError(data.error || 'usage unavailable') }
            }),
          fetch('/api/tavily-manager', { cache: 'no-store', signal: controller.signal })
            .then((response) => response.json())
            .then((data) => {
              if (!mounted || !data.ok) return
              setEnabled(data.enabled)
              if (data.activity) setActivity(data.activity)
            }),
        ])
          .catch(() => { /* aborted or failed — keep the previous reading on screen */ })
          .finally(() => { if (mounted) setLoading(false) })
      }, HOVER_DEBOUNCE_MS)
      return () => { mounted = false; clearTimeout(timer); controller.abort() }
    }, [hover])

    const toggle = async () => {
      if (busy || enabled === null) return
      setBusy(true)
      try {
        const response = await fetch('/api/tavily-manager', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ enabled: !enabled }),
        })
        const data = await response.json()
        if (data.ok) { setEnabled(data.enabled); if (data.activity) setActivity(data.activity) }
      } catch (error) {
        /* keep the current state on transient failure */
      } finally {
        setBusy(false)
      }
    }

    const on = enabled === true
    const lastAt = activity !== null && typeof activity.lastAt === 'number' ? new Date(activity.lastAt) : null
    const lastText = lastAt === null
      ? 'no searches recorded yet'
      : 'last search: ' + (activity.lastBackend === 'tavily' ? 'Tavily' : 'built-in DeepSeek') + ' at ' + lastAt.toLocaleTimeString()
    const pill = {
      display: 'inline-flex',
      alignItems: 'center',
      gap: 6,
      height: 26,
      padding: '0 10px',
      borderRadius: 13,
      border: '1px solid ' + (on ? 'var(--dsw-alias-state-success-primary)' : 'var(--dsw-alias-border-l2)'),
      background: on ? 'var(--dsw-alias-state-success-primary)' : 'var(--dsw-alias-bg-layer-1)',
      color: on ? 'var(--dsw-alias-text-on-accent, #fff)' : 'var(--dsw-alias-label-secondary)',
      cursor: 'pointer',
      fontSize: 12,
      fontWeight: 500,
      lineHeight: 1,
      flex: 'none',
      opacity: busy ? 0.6 : 1,
      transition: 'background .15s ease, border-color .15s ease, color .15s ease',
    }
    const dot = { width: 7, height: 7, borderRadius: 4, background: on ? 'var(--dsw-alias-text-on-accent, #fff)' : 'var(--dsw-alias-label-tertiary)', flex: 'none', transition: 'background .15s ease' }

    // Credits readout: Tavily's totals across every configured key.
    const num = (value) => typeof value === 'number' ? value : null
    const used = usage !== null ? (num(usage.planUsage) !== null ? num(usage.planUsage) : num(usage.usage)) : null
    const limit = usage !== null ? num(usage.planLimit) : null
    const pct = used !== null && limit !== null && limit > 0 ? Math.min(1, used / limit) : null
    // The previous reading stays on screen while a refresh is in flight; the
    // loading state is reported on its own line instead of blanking the number.
    const creditsText = usage !== null
      ? 'Credits: ' + (used === null ? '—' : used) + ' / ' + (limit === null ? '—' : limit)
        + (pct !== null ? '  (' + Math.round(pct * 100) + '%)' : '')
      : 'Credits: ' + (usageError !== null ? usageError : 'reading…')
    const refreshText = loading
      ? (usage === null ? 'fetching…' : 'refreshing…  (showing the previous reading)')
      : (usageError !== null && usage !== null ? 'last refresh failed — showing the previous reading' : '')
    const planText = usage !== null && typeof usage.currentPlan === 'string' && usage.currentPlan.length > 0
      ? 'plan: ' + usage.currentPlan
      : ''
    // Per-capability split, so the figure can be reconciled with Tavily's own console.
    const breakdownText = usage !== null && usage.breakdown !== undefined && usage.breakdown !== null
      ? ['search', 'extract', 'crawl', 'map', 'research']
        .filter((name) => num(usage.breakdown[name]) !== null)
        .map((name) => name + ' ' + usage.breakdown[name])
        .join('  ·  ')
      : ''
    const detailText = planText + (planText.length > 0 && breakdownText.length > 0 ? '  ·  ' : '') + breakdownText
    // Fixed positioning escapes any overflow clipping in the composer bar; the
    // anchor rect is captured when the pointer enters (and only while open).
    const tooltip = {
      position: 'fixed',
      left: rect === null ? 8 : Math.max(8, Math.round(rect.left)),
      bottom: rect === null ? 8 : Math.max(8, Math.round(window.innerHeight - rect.top + 8)),
      zIndex: 2147483000,
      minWidth: 200,
      maxWidth: 320,
      padding: '8px 10px',
      borderRadius: 8,
      border: '1px solid var(--dsw-alias-border-l2)',
      background: 'var(--dsw-alias-bg-layer-1)',
      color: 'var(--dsw-alias-label-primary)',
      boxShadow: '0 6px 20px rgba(0,0,0,.18)',
      fontSize: 12,
      lineHeight: 1.5,
      pointerEvents: 'none',
      display: 'flex',
      flexDirection: 'column',
      gap: 3,
      textAlign: 'left',
    }
    const muted = { color: 'var(--dsw-alias-label-tertiary)', whiteSpace: 'normal' }
    const barTrack = { height: 4, borderRadius: 2, background: 'var(--dsw-alias-border-l2)', overflow: 'hidden' }
    const barFill = { height: '100%', width: (pct === null ? 0 : Math.round(pct * 100)) + '%', background: 'var(--dsw-alias-state-success-primary)', transition: 'width .2s ease' }

    const stateLabel = enabled === null ? 'Tavily…' : (on
      ? 'Tavily search ON — web_search uses Tavily. Click to switch to the built-in DeepSeek search.'
      : 'Tavily search OFF — web_search uses the built-in DeepSeek search. Click to switch to Tavily.')

    const open = () => {
      const node = anchorRef.current
      if (node !== null && node !== undefined && typeof node.getBoundingClientRect === 'function') setRect(node.getBoundingClientRect())
      setHover(true)
    }

    return react.createElement('span', {
      ref: anchorRef,
      style: { position: 'relative', display: 'inline-flex', flex: 'none' },
      onMouseEnter: open,
      onMouseLeave: () => setHover(false),
      onFocus: open,
      onBlur: () => setHover(false),
    },
      react.createElement('button', {
        type: 'button',
        role: 'switch',
        'aria-checked': on,
        'aria-label': stateLabel + ' · ' + lastText,
        disabled: busy || enabled === null,
        onClick: toggle,
        style: pill,
      },
        react.createElement('span', { style: dot }),
        enabled === null ? 'Tavily…' : (on ? 'Tavily ON' : 'Tavily OFF'),
      ),
      hover && rect !== null && react.createElement('div', { style: tooltip, role: 'tooltip' },
        react.createElement('div', { style: { fontWeight: 600 } },
          enabled === null ? 'Tavily: loading…' : (on ? 'Tavily: ON (searching via Tavily)' : 'Tavily: OFF (built-in DeepSeek search)')),
        react.createElement('div', { style: { fontVariantNumeric: 'tabular-nums' } }, creditsText),
        refreshText.length > 0 && react.createElement('div', { style: muted }, refreshText),
        pct !== null && react.createElement('div', { style: barTrack }, react.createElement('div', { style: barFill })),
        detailText.length > 0 && react.createElement('div', { style: muted }, detailText),
        usage !== null && num(usage.keys) !== null && react.createElement('div', { style: muted },
          'keys: ' + usage.keys + (num(usage.okKeys) !== null ? '  (' + usage.okKeys + ' reporting usage)' : ''),
        ),
        react.createElement('div', { style: muted }, lastText),
      ),
    )
  }

  /**
   * Human-readable proof of which backend actually served the last search.
   * The Tavily usage endpoint is an account quota that Tavily refreshes on its
   * own schedule, so it cannot show per-search activity — this can.
   */
  function activityLabel(payload) {
    const activity = payload !== null && payload !== undefined ? payload.activity : null
    if (activity === null || activity === undefined || typeof activity.lastAt !== 'number') {
      return 'No web_search recorded yet since this plugin loaded — run one to see which backend served it.'
    }
    const counts = activity.counts !== undefined && activity.counts !== null ? activity.counts : {}
    const tavily = typeof counts.tavily === 'number' ? counts.tavily : 0
    const official = typeof counts.official === 'number' ? counts.official : 0
    const toolCalls = typeof activity.toolCalls === 'number' ? activity.toolCalls : 0
    return 'Last web_search: ' + (activity.lastBackend === 'tavily' ? 'Tavily' : 'built-in DeepSeek')
      + ' at ' + new Date(activity.lastAt).toLocaleString()
      + ' · web_search via Tavily: ' + tavily + ', via built-in: ' + official
      + (toolCalls > 0 ? ' · direct tavily_* calls: ' + toolCalls : '')
  }

  function TavilySettingsCard() {
    const [server, setServer] = react.useState(null)
    const [loadError, setLoadError] = react.useState(null)
    const [strategy, setStrategy] = react.useState('rotate')
    const [enabled, setEnabled] = react.useState(null)
    const [removing, setRemoving] = react.useState({})
    const [replacing, setReplacing] = react.useState({})
    const [replaceDrafts, setReplaceDrafts] = react.useState({})
    const [adds, setAdds] = react.useState([])
    const [revealed, setRevealed] = react.useState({})
    const [confirm, setConfirm] = react.useState({})
    const [busy, setBusy] = react.useState(false)
    const [notice, setNotice] = react.useState(null)
    const [usage, setUsage] = react.useState(null)
    const [usageError, setUsageError] = react.useState(null)

    const refresh = react.useCallback(async () => {
      try {
        const response = await fetch('/api/tavily-manager', { cache: 'no-store' })
        const data = await response.json()
        if (data.ok) { setServer(data); setStrategy(data.strategy); setEnabled(data.enabled) } else { setLoadError(data.error || 'Failed to load settings') }
      } catch (error) {
        setLoadError(String(error && error.message ? error.message : error))
      }
      try {
        const response = await fetch('/api/tavily-usage', { cache: 'no-store' })
        const data = await response.json()
        setUsage(data)
        setUsageError(null)
      } catch (error) {
        setUsageError(String(error && error.message ? error.message : error))
      }
    }, [])

    react.useEffect(() => { refresh() }, [refresh])

    const post = async (body) => {
      setBusy(true)
      setNotice(null)
      try {
        const response = await fetch('/api/tavily-manager', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        })
        const data = await response.json()
        if (!data.ok) { setNotice({ error: data.error || 'Save failed' }); return false }
        return true
      } catch (error) {
        setNotice({ error: String(error && error.message ? error.message : error) })
        return false
      } finally {
        setBusy(false)
      }
    }

    const saveEnabled = async (next) => {
      const ok = await post({ enabled: next, strategy, add: [], remove: [] })
      if (ok) { setNotice({ ok: next ? 'Tavily search is ON — web_search now uses Tavily.' : 'Tavily search is OFF — web_search now uses the built-in DeepSeek provider.' }); setEnabled(next); await refresh() }
    }

    const saveStrategy = async (next) => {
      const ok = await post({ enabled, strategy: next, add: [], remove: [] })
      if (ok) { setNotice({ ok: 'Strategy saved — effective on the next search.' }); setStrategy(next); await refresh() }
    }

    const saveAdd = async (item) => {
      const value = item.value.trim()
      if (!value) return
      const ok = await post({ enabled, strategy, add: [value], remove: [] })
      if (ok) { setNotice({ ok: 'Key saved.' }); setAdds((current) => current.filter((entry) => entry.id !== item.id)); await refresh() }
    }

    const saveRemove = async (masked) => {
      const ok = await post({ enabled, strategy, add: [], remove: [masked] })
      if (ok) {
        setNotice({ ok: 'Key removed.' })
        setConfirm((current) => Object.assign({}, current, { [masked]: false }))
        setRemoving((current) => Object.assign({}, current, { [masked]: false }))
        setRevealed((current) => Object.assign({}, current, { [masked]: false }))
        await refresh()
      }
    }

    const saveReplace = async (masked) => {
      const value = typeof replaceDrafts[masked] === 'string' ? replaceDrafts[masked].trim() : ''
      if (!value) return
      const ok = await post({ enabled, strategy, add: [value], remove: [masked] })
      if (ok) {
        setNotice({ ok: 'Key updated.' })
        setReplacing((current) => Object.assign({}, current, { [masked]: false }))
        setReplaceDrafts((current) => Object.assign({}, current, { [masked]: '' }))
        setRevealed((current) => Object.assign({}, current, { [masked]: false }))
        await refresh()
      }
    }

    const toggleReveal = async (masked) => {
      if (typeof revealed[masked] === 'string') {
        setRevealed((current) => Object.assign({}, current, { [masked]: false }))
        return
      }
      setBusy(true)
      setNotice(null)
      try {
        const response = await fetch('/api/tavily-manager?reveal=' + encodeURIComponent(masked), { cache: 'no-store' })
        const data = await response.json()
        if (data.ok) setRevealed((current) => Object.assign({}, current, { [masked]: data.value }))
        else setNotice({ error: data.error || 'Failed to reveal key' })
      } catch (error) {
        setNotice({ error: String(error && error.message ? error.message : error) })
      } finally {
        setBusy(false)
      }
    }

    const markRemoved = (masked) => {
      if (confirm[masked] !== true) {
        setConfirm((current) => Object.assign({}, current, { [masked]: true }))
        return
      }
      setConfirm((current) => Object.assign({}, current, { [masked]: false }))
      setRemoving((current) => Object.assign({}, current, { [masked]: true }))
      setRevealed((current) => Object.assign({}, current, { [masked]: false }))
      saveRemove(masked)
    }

    const restore = (masked) => {
      setRemoving((current) => Object.assign({}, current, { [masked]: false }))
      setConfirm((current) => Object.assign({}, current, { [masked]: false }))
    }

    const startReplace = (masked) => {
      setReplacing((current) => Object.assign({}, current, { [masked]: true }))
      setReplaceDrafts((current) => Object.assign({}, current, { [masked]: '' }))
      setNotice(null)
    }

    const cancelReplace = (masked) => {
      setReplacing((current) => Object.assign({}, current, { [masked]: false }))
      setReplaceDrafts((current) => Object.assign({}, current, { [masked]: '' }))
    }

    const headStyle = { textAlign: 'left', padding: '6px 8px', borderBottom: '1px solid var(--dsw-alias-border-l2)', fontSize: 12, color: 'var(--dsw-alias-label-tertiary)' }
    const cellStyle = { padding: '8px', verticalAlign: 'top' }

    return react.createElement('div', { style: { display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 } },
      react.createElement('style', null, '.dts-icon-btn:hover{background:var(--dsw-alias-interactive-bg-hover)}.dts-icon-btn:disabled{opacity:.4;cursor:default}.dts-icon-btn-danger:hover{background:var(--dsw-alias-interactive-bg-hover-danger)}'),
      react.createElement(react.Fragment, null,
        react.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 10 } },
          react.createElement(Switch, { checked: enabled === true, onChange: saveEnabled, disabled: busy }),
          react.createElement('div', { style: { display: 'flex', flexDirection: 'column', gap: 2 } },
            react.createElement('span', { style: { fontWeight: 600, fontSize: 13 } }, enabled === true ? 'Tavily search is ON' : enabled === false ? 'Tavily search is OFF (using built-in DeepSeek search)' : 'Loading…'),
            react.createElement('span', { style: { fontSize: 12, color: 'var(--dsw-alias-label-tertiary)' } }, 'When ON, web_search uses Tavily across every key below; when OFF, it uses the built-in DeepSeek provider.'),
          ),
        ),
        react.createElement('p', { style: { margin: 0, fontSize: 13, color: 'var(--dsw-alias-label-tertiary)' } },
          'All keys are listed below; the green dot marks the first (primary) key. Search uses every key according to the strategy, rotating past a key whose quota is exhausted or that returns HTTP 401/429.',
        ),
        react.createElement('p', { style: { margin: 0, fontSize: 12, color: 'var(--dsw-alias-label-tertiary)' } }, activityLabel(server)),
        server !== null && server.writable !== undefined && server.writable.keys === false &&
          react.createElement('p', { style: { margin: 0, fontSize: 12, color: 'var(--dsw-alias-label-tertiary)' } },
            'Read-only: these keys come from the environment that launched dsh, so this card cannot change them. Unset TAVILY_API_KEYS / TAVILY_API_KEY in that shell and restart dsh to manage keys here.',
          ),
        loadError !== null && react.createElement('p', { style: { margin: 0, fontSize: 12, color: 'var(--dsw-alias-state-error-primary)' } }, String(loadError)),
        react.createElement('table', { style: { width: '100%', borderCollapse: 'collapse', fontSize: 13 } },
          react.createElement('thead', null,
            react.createElement('tr', null,
              react.createElement('th', { style: headStyle }, 'Key'),
              react.createElement('th', { style: headStyle }, 'Usage'),
              react.createElement('th', { style: headStyle }, 'Saved'),
              react.createElement('th', { style: headStyle }, 'Actions'),
            ),
          ),
          react.createElement('tbody', null,
            (server !== null ? server.keys : []).map((key, index) => {
              const masked = key.masked
              const isRemoved = removing[masked] === true
              const isReplacing = replacing[masked] === true
              const isRevealed = typeof revealed[masked] === 'string'
              const usageRow = usage !== null && usage.ok === true
                ? (usage.perKey.find((row) => row.masked === masked) || usage.perKey[index])
                : null
              const pct = usageRow && usageRow.ok && usageRow.planLimit != null && usageRow.planLimit > 0 && usageRow.planUsage != null
                ? Math.min(100, Math.round((usageRow.planUsage / usageRow.planLimit) * 100))
                : null
              return react.createElement('tr', { key: masked, style: { borderBottom: '1px solid var(--dsw-alias-border-l2)', opacity: isRemoved ? 0.45 : 1 } },
                react.createElement('td', { style: Object.assign({}, cellStyle, { fontFamily: 'var(--ds-font-family-code, monospace)', fontSize: 12, wordBreak: 'break-all' }) },
                  isReplacing
                    ? react.createElement('textarea', {
                        style: Object.assign({}, inputStyle, { minHeight: 32, resize: 'vertical' }),
                        placeholder: 'New key value (leave blank to keep)',
                        value: replaceDrafts[masked] || '',
                        onChange: (event) => setReplaceDrafts((current) => Object.assign({}, current, { [masked]: event.target.value })),
                        disabled: busy,
                      })
                    : react.createElement('span', null,
                        isRevealed ? revealed[masked] : masked,
                        key.primary === true && !isRemoved && react.createElement('span', {
                          title: 'Primary — the first key in the rotation',
                          style: { display: 'inline-block', width: 8, height: 8, borderRadius: 4, background: 'var(--dsw-alias-state-success-primary)', marginLeft: 8, verticalAlign: 'middle', flex: 'none' },
                        }),
                      ),
                ),
                react.createElement('td', { style: cellStyle },
                  react.createElement(UsageCircle, { percent: pct, label: pct != null ? pct + '%' : (usageRow && usageRow.ok && usageRow.planUsage != null ? String(usageRow.planUsage) : '—'), onClick: refresh }),
                ),
                react.createElement('td', { style: Object.assign({}, cellStyle, { color: 'var(--dsw-alias-label-tertiary)', whiteSpace: 'nowrap' }) }, formatDate(key.savedAt)),
                react.createElement('td', { style: cellStyle },
                  isReplacing
                    ? react.createElement('span', { style: { display: 'inline-flex', gap: 2 } },
                        react.createElement(IconButton, { icon: 'check', title: 'Save key', onClick: () => saveReplace(masked), disabled: busy || (typeof replaceDrafts[masked] === 'string' ? replaceDrafts[masked].trim().length === 0 : true) }),
                        react.createElement(IconButton, { icon: 'close', title: 'Cancel', onClick: () => cancelReplace(masked), disabled: busy }),
                      )
                    : react.createElement('span', { style: { display: 'inline-flex', gap: 2 } },
                        !isRemoved && react.createElement(IconButton, { icon: isRevealed ? 'eyeOff' : 'eye', title: isRevealed ? 'Hide key' : 'Show key', onClick: () => toggleReveal(masked), disabled: busy }),
                        !isRemoved && react.createElement(IconButton, { icon: 'pencil', title: 'Edit', onClick: () => startReplace(masked), disabled: busy }),
                        react.createElement(IconButton, {
                          icon: isRemoved ? 'restore' : (confirm[masked] === true ? 'check' : 'trash'),
                          title: key.removable === false
                            ? 'Read-only: this key comes from the environment that launched dsh. Unset it there and restart dsh to change it here.'
                            : (isRemoved ? 'Restore' : (confirm[masked] === true ? 'Click again to confirm' : 'Delete')),
                          danger: !isRemoved,
                          className: isRemoved ? 'dts-icon-btn' : 'dts-icon-btn dts-icon-btn-danger',
                          onClick: () => isRemoved ? restore(masked) : markRemoved(masked),
                          disabled: busy || (key.removable === false && !isRemoved),
                        }),
                      ),
                ),
              )
            }),
            adds.map((item) => react.createElement('tr', { key: item.id, style: { borderBottom: '1px solid var(--dsw-alias-border-l2)' } },
              react.createElement('td', { style: cellStyle },
                react.createElement('input', {
                  style: inputStyle,
                  placeholder: 'New key value',
                  value: item.value,
                  onChange: (event) => setAdds((current) => current.map((entry) => entry.id === item.id ? Object.assign({}, entry, { value: event.target.value }) : entry)),
                  onKeyDown: (event) => { if (event.key === 'Enter') saveAdd(item) },
                  disabled: busy,
                }),
              ),
              react.createElement('td', { style: cellStyle }, '—'),
              react.createElement('td', { style: cellStyle }, '—'),
              react.createElement('td', { style: cellStyle },
                react.createElement('span', { style: { display: 'inline-flex', gap: 2 } },
                  react.createElement(IconButton, { icon: 'check', title: 'Save key', onClick: () => saveAdd(item), disabled: busy || item.value.trim().length === 0 }),
                  react.createElement(IconButton, { icon: 'trash', title: 'Remove', danger: true, onClick: () => setAdds((current) => current.filter((entry) => entry.id !== item.id)), disabled: busy }),
                ),
              ),
            )),
          ),
        ),
        react.createElement('div', { style: { display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' } },
          react.createElement('button', { type: 'button', style: btn, onClick: () => setAdds((current) => [...current, { id: 'add-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7), value: '' }]), disabled: busy }, '+ Add key'),
          usage !== null && usage.ok === true && usage.totals && react.createElement('span', { style: { fontSize: 12, color: 'var(--dsw-alias-label-tertiary)' } },
            usage.totals.planLimit != null
              ? 'Total plan usage: ' + usage.totals.planUsage + ' / ' + usage.totals.planLimit + ' (' + Math.round((usage.totals.planUsage / usage.totals.planLimit) * 100) + '%) across ' + usage.totals.keys + ' key' + (usage.totals.keys === 1 ? '' : 's')
              : usage.totals.usage + ' credits used across ' + usage.totals.keys + ' key' + (usage.totals.keys === 1 ? '' : 's'),
          ),
          usage !== null && usage.ok === true && usage.totals && usage.totals.breakdown != null && react.createElement('span', { style: { fontSize: 12, color: 'var(--dsw-alias-label-tertiary)' } },
            (typeof usage.totals.currentPlan === 'string' && usage.totals.currentPlan.length > 0 ? 'plan: ' + usage.totals.currentPlan + '  ·  ' : '')
            + ['search', 'extract', 'crawl', 'map', 'research']
              .filter((name) => typeof usage.totals.breakdown[name] === 'number')
              .map((name) => name + ' ' + usage.totals.breakdown[name])
              .join('  ·  '),
          ),
        ),
        react.createElement('div', { style: { display: 'flex', flexDirection: 'column', gap: 6 } },
          react.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' } },
            react.createElement('label', { style: { fontWeight: 500, fontSize: 13 } }, 'Key usage strategy'),
            react.createElement('select', {
              style: { maxWidth: 280, height: 32, border: '1px solid var(--dsw-alias-border-l2)', borderRadius: 8, background: 'var(--dsw-alias-bg-layer-1)', color: 'var(--dsw-alias-label-primary)', padding: '0 10px', fontSize: 13 },
              value: strategy,
              onChange: (event) => saveStrategy(event.target.value),
              disabled: busy,
            }, STRATEGIES.map((option) => react.createElement('option', { key: option.id, value: option.id }, option.label))),
            notice !== null && react.createElement('span', { style: { fontSize: 13, color: notice.ok ? 'var(--dsw-alias-state-success-primary)' : 'var(--dsw-alias-state-error-primary)' } }, notice.ok ? notice.ok : String(notice.error)),
          ),
          react.createElement('p', { style: { margin: 0, fontSize: 12, color: 'var(--dsw-alias-label-tertiary)' } },
            (STRATEGIES.find((option) => option.id === strategy) || STRATEGIES[0]).hint + ' Saved immediately when selected.',
          ),
        ),
        usageError !== null && react.createElement('p', { style: { margin: 0, fontSize: 12, color: 'var(--dsw-alias-state-error-primary)' } }, String(usageError)),
        usage !== null && usage.ok === false && react.createElement('p', { style: { margin: 0, fontSize: 12, color: 'var(--dsw-alias-state-error-primary)' } }, String(usage.error)),
      ),
    )
  }

  function TavilyCard(props) {
    if (props && props.view === 'summary') {
      return 'Switch web_search between Tavily (multiple keys, quota-aware failover) and the built-in DeepSeek provider, with a usage dashboard.'
    }
    return react.createElement(TavilySettingsCard, null)
  }

  function apply(ctx) {
    ctx.slots.inject('plugins.bundle.config', () => ctx.slots.register({
      name: 'plugins.bundle.config',
      key: 'dsh-tavily-switch',
      id: 'dsh-tavily-switch',
    }, TavilyCard))
    ctx.slots.inject('conversation.input.left', () => ctx.slots.register({
      name: 'conversation.input.left',
      id: 'dsh-tavily-switch',
      order: 0,
    }, TavilyInputSwitch))
  }

  return { apply, inject }
}
