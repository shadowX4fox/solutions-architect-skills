// sa-alia · Alia's helpers (1.1.0) — a sub-agent's message row in the transcript ("Message from subagent") drawn under a
// smaller face of hers, one per role: the judge thinking on silver, a reviewer stern on amber, a writer talking on deep
// teal, any other a calm helper. The label names the role and the agent; the engine's own row (compact or expanded) is
// kept beneath it, untouched. Her replies keep the larger codec, so the main voice stays hers. The terminal draws the
// role's sparkle in its ring colour instead of a face.
import type { EngineInterface } from 'claude-code'

import { GLYPH } from '../ui'
import { ALIA, HELPER, HELPER_PX, codecSvg, helperRole } from './palette'

const faces = new Map<string, string>()
async function face($: EngineInterface, file: string): Promise<string | null> {
  if (faces.has(file)) return faces.get(file)!
  try { const { base64 } = await $.fs.read(`${$.plugin.root}/assets/alia/${file}`, { as: 'bytes' }); faces.set(file, base64); return base64 } catch { return null }
}

// Agent types by agent id and by the Agent call's tool_use_id, remembered at spawn and on every list: the engine drops
// a finished subagent from `$.agent.list()` (seconds after it ends), so a completion notice drawn later — or redrawn on
// a scroll — would find nothing there and lose its helper.
const known = new Map<string, { type: string; description: string }>()
export function rememberAgent(keys: Array<string | undefined>, type: string, description = '') {
  for (const k of keys) if (k) known.set(k, { type, description })
}
async function agents($: EngineInterface): Promise<Array<{ id: string; type: string; description: string; status?: string }>> {
  try {
    const list = await $.agent.list()
    for (const a of list) rememberAgent([a.id], a.type, a.description)
    return list
  } catch { return [] }
}

/**
 * Who sent the row: the agent type behind it. A completion notice names its task (`task.id`, `task.toolUseId`); a
 * message names its sender, whose name is a role on the terminal but may be the generic `subagent` on the desktop app —
 * then the agent whose own description the row carries, or the one kind of agent running, is the sender. Null when
 * the row is no subagent's.
 */
export async function helperOf($: EngineInterface, props: { text?: string; from?: { name: string }; task?: { id?: string; type?: string; toolUseId?: string } }): Promise<string | null> {
  const t = props.task
  if (t && !t.type && (t.id || t.toolUseId)) {     // a typed task is a shell, a workflow, a remote agent
    const hit = (t.id && known.get(t.id)) || (t.toolUseId && known.get(t.toolUseId))
    if (hit) return hit.type
    const a = (await agents($)).find((x) => x.id === t.id)
    return a ? a.type : null
  }
  if (!props.from || !props.from.name) return null
  const name = props.from.name
  if (helperRole(name) !== 'helper') return name
  const live = await agents($)
  const text = props.text || ''
  const byName = [...known.values()].find((a) => a.type === name || a.type.split(':').pop() === name)
  if (byName) return byName.type
  const byDescription = [...known.values()].filter((a) => a.description && text.includes(a.description))
  const longest = byDescription.sort((x, y) => y.description.length - x.description.length)[0]
  if (longest) return longest.type
  const running = new Set(live.filter((a) => a.status === 'running').map((a) => a.type))
  const only = running.size === 1 ? [...running][0] : undefined
  return only ?? name   // one kind of agent at work: the message is one of them
}

/** The helper's codec around the engine's row: her small face in the role's ring, «Alia · <role> · <agent>», the row. */
export async function Helper($: EngineInterface, els: { Box: any; Text: any; Svg?: any }, surface: string, who: string, lang: 'en' | 'es', row: unknown) {
  const { Box, Text, Svg } = els
  const role = HELPER[helperRole(who)]
  const name = who.split(':').pop() || who
  const f = surface === 'terminal' ? null : await face($, role.face)
  const mark = f && Svg
    ? <Svg source={codecSvg(f, role.ring, HELPER_PX)} alt={`Alia, ${role[lang]}`} width={HELPER_PX + 8} height={HELPER_PX + 8} />
    : <Text color={role.ring} bold>{GLYPH.brand}</Text>
  return (
    <Box flexDirection="row" gap={1} alignItems="flex-start">
      {mark}
      <Box flexDirection="column" flexGrow={1} flexShrink={1}>
        <Box flexDirection="row" gap={1}>
          <Text color={ALIA.aquaMark} bold>Alia</Text>
          <Text color={role.ring}>{`${GLYPH.dot} ${role[lang]}`}</Text>
          <Text dimColor>{`${GLYPH.dot} ${name}`}</Text>
        </Box>
        {row as never}
      </Box>
    </Box>
  )
}
