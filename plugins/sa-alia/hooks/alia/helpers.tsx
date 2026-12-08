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

type RowProps = {
  text?: string
  origin?: { kind?: string; from?: unknown; senderTaskId?: unknown }
  from?: { name: string }
  task?: { id?: string; type?: string; toolUseId?: string }
}
const str = (v: unknown): string | undefined => (typeof v === 'string' && v ? v : undefined)

/** Whether the row may be a subagent's: a sender, a task, or a hand-back (a `peer` row, which may name neither). */
export function maybeHelper(props: RowProps): boolean {
  return !!(props.from || props.task || (props.origin && props.origin.kind === 'peer'))
}

/**
 * Who sent the row: the agent type behind it, or null when the row is no subagent's.
 * - An id the row carries — the notice's task (`task.id`, `task.toolUseId`), a hand-back's origin (`from`,
 *   `senderTaskId`) — names the agent remembered at its spawn.
 * - A sender's name is a role on the terminal; the desktop app may say only `subagent`. Then the agent whose own
 *   description the row carries is the sender, else the one kind of agent this session has at work or has spawned.
 * - A hand-back with no id and no sender is a subagent's only while this session has spawned one kind of agent.
 */
export async function helperOf($: EngineInterface, props: RowProps): Promise<string | null> {
  const t = props.task
  if (t && t.type) return null                     // a typed task is a shell's watch, a workflow, a remote agent
  const o = props.origin && props.origin.kind === 'peer' ? props.origin : undefined
  const ids = [t && t.id, t && t.toolUseId, o && str(o.from), o && str(o.senderTaskId)].filter((x): x is string => !!x)
  const byId = () => ids.map((i) => known.get(i)).find((x) => !!x)
  const hit = byId()
  if (hit) return hit.type
  const live = await agents($)
  const listed = byId()
  if (listed) return listed.type
  if (t) return null                               // a notice whose task is no agent of this session: a shell
  const name = props.from && props.from.name
  if (name && helperRole(name) !== 'helper') return name
  if (name) {
    const byName = [...known.values()].find((a) => a.type === name || a.type.split(':').pop() === name)
    if (byName) return byName.type
  }
  const text = props.text || ''
  const longest = [...known.values()].filter((a) => a.description && text.includes(a.description)).sort((x, y) => y.description.length - x.description.length)[0]
  if (longest) return longest.type
  const running = new Set(live.filter((a) => a.status === 'running').map((a) => a.type))
  const only = running.size === 1 ? [...running][0] : undefined
  if (only) return only
  const spawned = new Set([...known.values()].map((a) => a.type))
  const one = spawned.size === 1 ? [...spawned][0] : undefined
  return one ?? name ?? null
}

// A trace for a surface nobody can inspect (the desktop app): while `<project>/.cache/sa-skills/alia-debug` exists, every
// user-role row that is not the person's own is written — what the engine said of it and who she took it for — to
// `alia-rows.json` beside it. Off without the file; the cache is never versioned.
const traced: unknown[] = []
let traceDir: string | null | undefined
export async function traceRow($: EngineInterface, surface: string, props: RowProps, who: string | null) {
  try {
    if (traceDir === undefined) {
      const dir = `${String(await $.session.root()).replace(/\\/g, '/')}/.cache/sa-skills`
      traceDir = (await $.fs.exists(`${dir}/alia-debug`)) ? dir : null
    }
    if (!traceDir || (props.origin && props.origin.kind === 'composer')) return
    traced.push({ surface, origin: props.origin, from: props.from, task: props.task, text: (props.text || '').slice(0, 80), who, known: known.size })
    await $.fs.write(`${traceDir}/alia-rows.json`, JSON.stringify(traced.slice(-200), null, 1))
  } catch { /* a trace never breaks a row */ }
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
