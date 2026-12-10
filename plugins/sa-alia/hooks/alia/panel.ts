// sa-alia · a generated page in the desktop app's Browser pane (1.7.0): a mod's own pane draws no HTML, so the page is
// served from this computer (scripts/serve-page.js) and the app's Browser opens it, live, with a button that opens the
// file apart. Where there is no such pane — the terminal, an editor — the answer is why, and the caller opens it apart.
import type { EngineInterface } from 'claude-code'

import { ALIA_PANE } from '../state'

const BROWSER = 'mcp__Claude_Browser__'
let served: { file: string; lang: string; url: string } | null = null   // one page, for the session's life: the child ends with the module

/** Start the server, or keep the one running; its address. */
async function addressOf($: EngineInterface, file: string, lang: 'en' | 'es'): Promise<string> {
  if (served && served.file === file && served.lang === lang) return served.url
  return new Promise((resolve, reject) => {
    void (async () => {
      let out = '', mine: typeof served = null
      try {
        for await (const { stream, text } of $.process.spawn({ argv: ['bun', `${$.plugin.root}/scripts/serve-page.js`, file, '--lang', lang] })) {
          if (stream !== 'stdout' || mine) continue
          out += text
          const url = out.match(/^(http:\/\/127\.0\.0\.1:\d+\/\w+\/)\s*$/m)?.[1]
          if (url) { mine = served = { file, lang, url }; resolve(url) }
        }
        reject(new Error('the page server ended'))
      } catch (err) { reject(err as Error) }
      if (served === mine) served = null
    })()
  })
}

/** True once the person sees the page in the pane; else why not. */
export async function openInPanel($: EngineInterface, file: string, lang: 'en' | 'es'): Promise<true | string> {
  // asked first: no server is started where there is no pane to show it
  const before = await tabsOf($)
  if (!before) return 'no pane'
  try {
    const url = await addressOf($, file, lang), { mtimeMs } = await $.fs.stat(file)
    // the tab that already shows it is used again: as the person left it, or reloaded when the page was regenerated
    const tab = before.tabs.find((t) => t.origin === new URL(url).origin)
    if (!tab) await browser($, 'preview_start', { url })
    else if (opened?.url === url && opened.mtimeMs === mtimeMs) await browser($, 'tabs_select', { tabId: tab.tabId })
    else await browser($, 'navigate', { url, tabId: tab.tabId })
    opened = { url, mtimeMs }
    // the app opens a tab a plugin asked for out of sight: the pane is brought forward apart, and looked at before she says so
    const shown = await bringForward($)
    if (shown !== true) return shown
    if (await isSeen($)) return true
    await $.ui.close({ id: ALIA_PANE })   // her hub holds the panel's front: it gives way, `/alia` brings it back
    await bringForward($)
    return (await isSeen($)) ? true : 'hidden'
  } catch (err) { return (err as Error).message }
}

let opened: { url: string; mtimeMs: number } | null = null
type Answer = { deny?: string; isError?: boolean; text?: string }

/** A tool of the app's Browser; a refusal is thrown with its words. */
async function browser($: EngineInterface, tool: string, args: Record<string, unknown> = {}): Promise<string> {
  const r = await $.tool.call({ tool: `${BROWSER}${tool}`, ...args } as never) as Answer
  if (r.deny || r.isError) throw new Error(r.deny || r.text || `the Browser pane refused ${tool}`)
  return r.text || ''
}

/** The app's Browser answers: it is a tool of the desktop app alone, and the list of open tabs changes nothing. */
async function tabsOf($: EngineInterface): Promise<{ tabs: { tabId: string; origin?: string }[]; text: string } | null> {
  try {
    const text = await browser($, 'tabs_context')
    let tabs: { tabId: string; origin?: string }[] = []
    try { tabs = (JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)) as { tabs?: typeof tabs }).tabs ?? [] } catch { /* no tab yet: a sentence alone */ }
    return { tabs, text }
  } catch { return null }
}

async function bringForward($: EngineInterface): Promise<true | string> {
  try {
    const r = await $.tool.call({ tool: 'mcp__ccd_view__show_pane', pane: 'preview' } as never) as Answer
    return r.deny || (r.isError ? r.text || 'the app did not show the pane' : true)
  } catch { return true }   // an app without that tool: what the person sees is asked next
}

/** The app says it in words («The Browser pane is currently displayed.»); it takes a moment to seat the pane. */
async function isSeen($: EngineInterface): Promise<boolean> {
  for (let i = 0; i < 4; i++) {
    if (/ is currently displayed\./.test((await tabsOf($))?.text ?? '')) return true
    await $.clock.sleep(300)
  }
  return false
}
