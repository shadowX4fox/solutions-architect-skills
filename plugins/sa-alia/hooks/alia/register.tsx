// sa-alia · Alia — the suite's navigator, present in Claude Code: `/alia` opens her codec over the architecture (where it
// stands, her line, the way to every view), and everything of hers is under it, each view a subcommand that does what its
// button in her hub does — `/alia status` the release, `/alia radar` the risk, `/alia arch` the explorer, `/alia center` and
// `/alia video` the command center (in the app's pane, or apart) and the video when they exist (else the prompt that makes them); while a turn runs in an
// architecture the spinner says what an architect does. Her line is composed by code (voice.ts); she
// never sends a prompt and never edits a document.
import { atom, read } from 'claude-code'
import type { On, PluginOptions } from 'claude-code'

import type { AliaLine } from '../../types'

import { ALIA_PANE } from '../state'
import { GLYPH, TONE } from '../ui'
import { Codec, Mark, portrait } from './codec'
import { openArch } from '../explorer/register'
import { openRadar } from '../radar/register'
import { openTrend } from '../radar/trend-pane'
import { openCoverage } from '../coverage/register'
import { openStatus } from '../status/register'
import { openArtifact } from './open'
import { Helper, helperOf, maybeHelper, rememberAgent, traceRow } from './helpers'
import { ALIA } from './palette'
import { DONE, SPINNER, pick } from './voice'

const aliaAtom = atom({ plugin: 'sa-alia', key: 'alia' } as const, null as AliaLine | null)
const langAtom = atom({ plugin: 'sa-alia', key: 'lang' } as const, 'en' as 'en' | 'es')

type View = 'status' | 'radar' | 'trend' | 'coverage' | 'arch' | 'center' | 'video'

/** What the hub offers, in order: one button per view, and the same view as `/alia <view>`. */
const VIEWS: { key: View; en: string; es: string }[] = [
  { key: 'status', en: 'Where the release stands', es: 'Cómo va el release' },
  { key: 'radar', en: 'Risk radar', es: 'Radar de riesgo' },
  { key: 'trend', en: 'Risk trend', es: 'Tendencia de riesgo' },
  { key: 'coverage', en: 'Requirements coverage', es: 'Cobertura de requisitos' },
  { key: 'arch', en: 'Browse the architecture', es: 'Explorar la arquitectura' },
  { key: 'center', en: 'Open the command center', es: 'Abrir el centro de mando' },
  { key: 'video', en: 'Watch the explainer video', es: 'Ver el video explicativo' },
]

/** Her subcommands, in either language: the view each is. */
const SUB: Record<string, View> = {
  status: 'status', release: 'status', estado: 'status',
  radar: 'radar', riesgo: 'radar', risk: 'radar',
  trend: 'trend', tendencia: 'trend',
  coverage: 'coverage', cobertura: 'coverage', trazabilidad: 'coverage', traceability: 'coverage',
  arch: 'arch', arquitectura: 'arch', architecture: 'arch', explorer: 'arch', explorar: 'arch',
  center: 'center', centro: 'center', mando: 'center', '3d': 'center',
  video: 'video', vídeo: 'video',
}
/** `/alia center aparte`: her command center in the person's own browser, never the pane. */
const APART = /^(aparte|fuera|apart|window|browser|navegador)$/
const SUBS = '/alia status · radar · trend · coverage · arch · center · video'

/** One view, opened: a pane read now, or an artifact that exists (else its prompt filled). The command's text. */
async function openView($: Parameters<typeof openStatus>[0], v: View, es: boolean, apart = false): Promise<string> {
  if (v === 'status') return openStatus($)
  if (v === 'radar') return openRadar($)
  if (v === 'trend') return openTrend($)
  if (v === 'coverage') return openCoverage($)
  if (v === 'arch') return openArch($)
  return openArtifact($, v, es, apart)
}

export function registerAlia(on: On, options: PluginOptions) {
  const voice = options.voice !== false
  const replyCodec = options.replyCodec !== false

  on('command.run', { command: 'alia' }, async ($, e) => {
    const word = e.args.trim().toLowerCase(), [first = '', rest = ''] = word.split(/\s+/, 2)
    const apart = SUB[first] === 'center' && APART.test(rest), sub = apart ? 'center' as const : SUB[word]
    const es = (await read($, langAtom)) === 'es'
    if (sub) return { text: await openView($, sub, es, apart) }
    const say = await read($, aliaAtom)
    await $.ui.open({ id: ALIA_PANE, title: 'Alia' })
    const unknown = word ? (es ? ` (no conozco «${e.args.trim()}»: ${SUBS})` : ` (unknown "${e.args.trim()}": ${SUBS})`) : ''
    return { text: (say ? `${GLYPH.brand} Alia: ${say.line}` : es ? 'Aquí no hay arquitectura (sin ARCHITECTURE.md).' : 'No architecture here (no ARCHITECTURE.md).') + unknown }
  })

  on('ui.render', { component: 'Pane', requestId: ALIA_PANE }, async ($, e) => {
    const els = $.ui.resolve(e)
    const { Box, Button, Text } = els
    const say = await read($, aliaAtom)
    const es = (await read($, langAtom)) === 'es'
    if (!say) return (
      <Codec els={els} say={null} svg={await portrait($, e.surface, 'calm')} kicker="sa-skills">
        <Text dimColor>{es ? 'Aquí no hay arquitectura (sin ARCHITECTURE.md). Pídeme «crea la arquitectura» para empezar.' : 'No architecture here (no ARCHITECTURE.md). Ask to "create the architecture" to begin.'}</Text>
      </Codec>
    )
    const status = say.status === 'Released' ? TONE.ok : say.status === 'Deprecated' ? TONE.critical : TONE.high
    return (
      <Box flexDirection="column" gap={1}>
        <Codec els={els} say={say} svg={await portrait($, e.surface, say.mood)}
          kicker={say.name || (es ? 'arquitectura' : 'architecture')}>
          <Box flexDirection="row" gap={1}>
            {say.version ? <Text bold>{`v${say.version}`}</Text> : null}
            <Text color={status}>{say.status}</Text>
          </Box>
        </Codec>
        <Box flexDirection="column">
          {VIEWS.map((v) => (
            <Box key={`row-${v.key}`} flexDirection="row" gap={1}>
              <Text color={TONE.info}>{GLYPH.step}</Text>
              <Button key={`v-${v.key}`} plain label={es ? v.es : v.en} onPress={async () => { await openView($, v.key, es) }} />
              {v.key === 'center' ? <Button key="v-center-apart" plain label={es ? '↗ aparte' : '↗ apart'} onPress={async () => { await openView($, 'center', es, true) }} /> : null}
            </Box>
          ))}
        </Box>
        <Text dimColor>{es ? `Cada vista abre directo; lo que hay que generar llena el prompt, nada se envía solo. También: ${SUBS}` : `Each view opens directly; what must be made fills the prompt, nothing is sent on its own. Also: ${SUBS}`}</Text>
      </Box>
    )
  })

  // `/alia`'s line in the transcript, as her codec; the model reads the text the command answered, unchanged
  on('ui.render', { component: 'CommandOutput' }, async ($, e, next) => {
    if (e.props.command !== 'alia' || e.props.isErrored || e.props.args.trim()) return next(e)
    const say = await read($, aliaAtom)
    if (!say) return next(e)
    const es = (await read($, langAtom)) === 'es'
    const els = $.ui.resolve(e)
    return <Codec els={els} say={say} svg={await portrait($, e.surface, say.mood)} kicker={[say.name, say.version ? `v${say.version}` : '', say.status].filter(Boolean).join(` ${GLYPH.dot} `) || (es ? 'arquitectura' : 'architecture')} />
  })

  // every reply in her codec, inside an architecture: her mark and name beside the reply's first block; the text is the engine's own drawing, untouched, and the stored message too (ctrl+o shows it).
  // Her calm face: a reply is her voice, not a judgement — the mood ring stays for those. Summaries pass as they are.
  on('ui.render', { component: 'AssistantMessage' }, async ($, e, next) => {
    // only the reply's first block carries her codec; a later block is the engine's own drawing, untouched — wrapped to line up
    // under her name, the desktop app (2.1.316) shrank it to its narrowest content at the right edge, one word a line (1.0.3)
    if (!replyCodec || e.props.isSummary || !e.props.isFirstOfReply || !(await read($, aliaAtom))) return next(e)
    const engine = await next(e)
    const els = $.ui.resolve(e)
    const { Box, Text } = els
    const svg = await portrait($, e.surface, 'calm')
    // her face at the start of the reply, beside her name — never centred on a long reply
    return (
      <Box flexDirection="row" gap={1} alignItems="flex-start" alignSelf="flex-start">
        <Mark els={els} mood="calm" svg={svg} />
        <Box flexDirection="column" flexGrow={1} flexShrink={1}>
          <Text color={ALIA.aquaMark} bold>Alia</Text>
          {engine}
        </Box>
      </Box>
    )
  })

  // every spawned agent's type, kept by its id and its call — the notice that reports on it may be drawn after the engine
  // has dropped it from `$.agent.list()`
  on('agent.spawn', async ($, e, next) => {
    const r = await next(e)
    if (r && !r.deny) rememberAgent([r.agentId, e.tool_use_id], e.subagentType, e.description)
    return r
  })

  // her helpers: a sub-agent's message row under a smaller face of hers, one per role (1.1.0) — inside an architecture,
  // with the reply codec on; every other user-role row (the person's prompt, a shell's notice) passes as it is
  on('ui.render', { component: 'UserMessage' }, async ($, e, next) => {
    if (!replyCodec || !(await read($, aliaAtom))) return next(e)
    const who = maybeHelper(e.props as never) ? await helperOf($, e.props as never) : null
    await traceRow($, e.surface, e.props as never, who)
    if (!who) return next(e)
    const row = await next(e)
    return await Helper($, $.ui.resolve(e), e.surface, who, await read($, langAtom), row)
  })

  // the Agent call's own row, where the surface is not the terminal (1.6.4): the desktop app raises no user-role row for
  // a sub-agent's report or its completion notice — the call's row is the one place it shows the sub-agent, and its
  // input names the type. The terminal draws the message rows above, so its call rows stay the engine's.
  on('ui.render', { component: 'ToolUse' }, async ($, e, next) => {
    if (e.surface === 'terminal' || (e.props.tool !== 'Agent' && e.props.tool !== 'Task') || !replyCodec || !(await read($, aliaAtom))) return next(e)
    const input = (e.props.input || {}) as { subagent_type?: unknown; description?: unknown }
    const who = typeof input.subagent_type === 'string' && input.subagent_type ? input.subagent_type : 'general-purpose'
    const description = typeof input.description === 'string' ? input.description : ''
    rememberAgent([e.props.tool_use_id], who, description)
    await traceRow($, e.surface, { origin: { kind: `tool-use:${e.props.tool}` }, text: description }, who)
    const row = await next(e)
    return await Helper($, $.ui.resolve(e), e.surface, who, await read($, langAtom), row)
  })

  // the folded run that holds an Agent call (1.6.5): the desktop app folds a turn's calls into one line («Ran a command,
  // ran a subagent»), and the call's own row is then drawn only when the person unfolds it — the line itself goes under
  // the helper of the first sub-agent in it, the engine's line beneath
  on('ui.render', { component: 'ToolGroup' }, async ($, e, next) => {
    if (e.surface === 'terminal' || e.props.isExpanded || !replyCodec || !(await read($, aliaAtom))) return next(e)
    const call = e.props.calls.find((c) => c.tool === 'Agent' || c.tool === 'Task')
    if (!call) return next(e)
    const input = (call.input || {}) as { subagent_type?: unknown; description?: unknown }
    const who = typeof input.subagent_type === 'string' && input.subagent_type ? input.subagent_type : 'general-purpose'
    await traceRow($, e.surface, { origin: { kind: 'tool-group' }, text: e.props.calls.map((c) => c.tool).join(',') }, who)
    const row = await next(e)
    return await Helper($, $.ui.resolve(e), e.surface, who, await read($, langAtom), row)
  })

  // the architecture in the prompt footer, beside the engine's modes: `✦ v1.10.2 Released` — what every turn works on
  on('ui.render', { component: 'SessionMode' }, async ($, e, next) => {
    const say = await read($, aliaAtom)
    if (!say || !say.version) return next(e)
    return next({ ...e, props: { ...e.props, modes: [...e.props.modes, `${GLYPH.brand} v${say.version} ${say.status}`] } })
  })

  // her words on the spinner and the turn's closing line — only inside an architecture, and only with `voice` on
  on('ui.render', { component: 'Spinner' }, async ($, e, next) => {
    if (!voice || !(await read($, aliaAtom))) return next(e)
    const lang = await read($, langAtom)
    return next({ ...e, props: { ...e.props, word: pick(SPINNER[lang], e.props.word) } })
  })
  on('ui.render', { component: 'TurnDuration' }, async ($, e, next) => {
    if (!voice || (await read($, langAtom)) !== 'en' || !(await read($, aliaAtom))) return next(e)
    return next({ ...e, props: { ...e.props, word: pick(DONE, e.props.word) } })
  })
}
