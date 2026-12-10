// sa-alia · her hub's views that open what already exists: the command center's HTML in the desktop app's Browser pane
// (panel.ts), or apart when asked or where there is no pane; the explainer video in the system's player (xdg-open, open, start). What does not exist yet is the skill's to make: the prompt is filled with
// the words that route to it — nothing is sent on its own.
import type { EngineInterface } from 'claude-code'

import { openInPanel } from './panel'

export const ARTIFACTS = {
  center: { file: 'visualizations/architecture-command-center.html', prompt: 'command center' },
  video: { file: 'visualizations/architecture-video.mp4', prompt: 'architecture video' },
} as const

/** The command that opens a file with the system's viewer: macOS `open`, Windows `start`, otherwise `xdg-open`. */
export async function opener($: EngineInterface): Promise<(file: string) => string[]> {
  // Windows: OS=Windows_NT, or its command interpreter named (a mod's environment may hold only part of the process's)
  if (/windows/i.test((await $.env.get('OS')) || '') || /cmd\.exe$/i.test((await $.env.get('ComSpec')) || '')) return (f) => ['cmd', '/c', 'start', '', f]
  try { if ((await $.process.run(['uname'], { timeoutMs: 3000 })).stdout.trim() === 'Darwin') return (f) => ['open', f] } catch { /* no uname */ }
  return (f) => ['xdg-open', f]
}

/** Open the artifact when it exists — the command center in the app's pane unless `apart` — else fill the prompt that makes it; the text the command answers. */
export async function openArtifact($: EngineInterface, which: keyof typeof ARTIFACTS, es: boolean, apart = false): Promise<string> {
  const a = ARTIFACTS[which], root = await $.session.root(), file = `${root}/${a.file}`
  if (await $.fs.exists(file)) {
    let why = ''
    if (which === 'center' && !apart) {
      const shown = await openInPanel($, file, es ? 'es' : 'en')
      if (shown === true) return es ? 'Centro de mando en el panel del navegador. «Abrir aparte», en su barra, lo lleva a tu navegador.' : 'Command center in the Browser pane. "Open apart", in its bar, takes it to your own browser.'
      // loaded but out of sight: the app holds it, so it is not opened a second time
      if (shown === 'hidden') {
        const text = es ? 'El centro de mando está cargado en el panel del navegador, pero la app no lo muestra: pulsa Ctrl+Shift+B (Cmd+Shift+B en Mac), o `/alia center aparte` para abrirlo en tu navegador.' : 'The command center is loaded in the Browser pane, but the app is not showing it: press Ctrl+Shift+B (Cmd+Shift+B on a Mac), or `/alia center apart` for your own browser.'
        $.ui.toast(text)   // the hub's button has no line of its own to answer on
        return text
      }
      if (shown !== 'no pane') why = es ? ` (el panel no lo mostró: ${shown.slice(0, 160)})` : ` (the pane did not show it: ${shown.slice(0, 160)})`
    }
    try {
      const r = await $.process.run((await opener($))(file), { timeoutMs: 15000 })
      if (r.exitCode === 0) return (es ? `Abierto: ${a.file}` : `Opened: ${a.file}`) + why
      return es ? `No pude abrir ${a.file} (salida ${r.exitCode}).` : `Could not open ${a.file} (exit ${r.exitCode}).`
    } catch (err) { return es ? `No pude abrir ${a.file}: ${(err as Error).message}` : `Could not open ${a.file}: ${(err as Error).message}` }
  }
  await $.prompt.fill({ text: a.prompt })
  return es ? `Aún no existe ${a.file}: dejé «${a.prompt}» en el prompt para generarlo.` : `${a.file} does not exist yet: "${a.prompt}" is in the prompt to make it.`
}
