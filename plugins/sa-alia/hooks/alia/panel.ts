// sa-alia · a generated page in the desktop app's Browser pane (1.7.0): a mod's own pane draws no HTML, so the page is
// served from this computer (scripts/serve-page.js) and the app's Browser opens it, live, with a button that opens the
// file apart. Where there is no such pane — the terminal, an editor — the answer is why, and the caller opens it apart.
import type { EngineInterface } from 'claude-code'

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

/** True once the page is in the pane; else why it is not. */
export async function openInPanel($: EngineInterface, file: string, lang: 'en' | 'es'): Promise<true | string> {
  // asked first: no server is started where there is no pane to show it
  if (!(await hasBrowser($))) return 'no pane'
  try {
    const url = await addressOf($, file, lang)
    const r = await $.tool.call({ tool: `${BROWSER}preview_start`, url } as never) as { deny?: string; isError?: boolean; text?: string }
    return r.deny ? r.deny : r.isError ? (r.text || 'the Browser pane refused it') : true
  } catch (err) { return (err as Error).message }
}

/** The app's Browser answers: it is a tool of the desktop app alone, and the list of open tabs changes nothing. */
async function hasBrowser($: EngineInterface): Promise<boolean> {
  try { return !((await $.tool.call({ tool: `${BROWSER}tabs_context` } as never)) as { deny?: string }).deny } catch { return false }
}
