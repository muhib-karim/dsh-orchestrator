/**
 * DSH Go native panel: a two-column Planner | Executor picker.
 *
 * Registered only when the host carries the `dshGo` service (the DSH Go
 * bridge). The app shows the panel from the "AI Pair" composer capsule or from
 * the chat plugin sheet. Every pick writes the same config section the
 * `/orchestrator config` wizard writes (`settings.mutate`), so provider, model
 * and thinking level can be changed live on the phone — and on a VM host that
 * is viewed through DSH Go as well.
 *
 * The view shape follows DSH Go's native plugin view protocol: v2 dropdowns
 * when the app advertises them (`caps.components`), a v1 text + buttons
 * fallback otherwise.
 */
import type { LlmModelInfo, LlmProviderInfo } from '@deepseek-ai/dsh-llm'

export type SettingsOp = { op: 'set', path: readonly string[], value: unknown }

export interface PairPanelHost {
  /** Real providers only; the orchestrator's own virtual provider is filtered here. */
  listProviders(): LlmProviderInfo[]
  listModels(provider: string): Promise<readonly LlmModelInfo[]>
  config(): {
    planner: { provider: string, model: string, effort: string }
    executor: { provider: string, model: string, effort: string }
    enabled: boolean
    combos: string[]
  }
  mutate(ops: SettingsOp[]): Promise<void>
}

const OWN_PROVIDER = 'dsh-orchestrator'

/** Effort choices as shown in the picker. The wire value for the first one is ''. */
const EFFORT_CHOICES: ReadonlyArray<{ value: string, label: string }> = [
  { value: 'default', label: 'Model default' },
  { value: 'off', label: 'Off' },
  { value: 'minimal', label: 'Minimal' },
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'xhigh', label: 'Extra high' },
  { value: 'max', label: 'Max' },
]

const EFFORT_VALUES = new Set(EFFORT_CHOICES.map(c => c.value))

const MAX_OPTIONS = 24

interface ModelRow { id: string, name: string }

/**
 * Short, single-line picker label: drop price parentheticals such as
 * "(Vultr $0.15/$0.6)" and cap the length, so the dropdown does not wrap
 * into a tall box on a narrow phone.
 */
export function cleanLabel(name: string, fallback: string): string {
  const stripped = name
    .replace(/\s*[（(][^()（）]*[)）]/g, m => (/[$¥€]|vultr|inference|usd|per\s*million/i.test(m) ? '' : m))
    .replace(/\s+/g, ' ')
    .trim()
  const text = stripped || name.trim() || fallback
  return text.length > 44 ? `${text.slice(0, 43)}…` : text
}

async function catalog(host: PairPanelHost): Promise<{ providers: LlmProviderInfo[], models: Record<string, ModelRow[]> }> {
  const providers: LlmProviderInfo[] = []
  const models: Record<string, ModelRow[]> = {}
  for (const provider of host.listProviders()) {
    if (provider.id === OWN_PROVIDER) continue
    let listed: readonly LlmModelInfo[] = []
    try {
      listed = await host.listModels(provider.id)
    } catch {
      listed = []
    }
    if (listed.length === 0) continue
    providers.push(provider)
    models[provider.id] = listed.slice(0, MAX_OPTIONS).map(m => ({ id: m.id, name: cleanLabel(m.name || m.id, m.id) }))
  }
  return { providers, models }
}

function optionList(roles: ReadonlyArray<ModelRow>): Array<{ label: string, value: string }> {
  return roles.map(r => ({ label: r.name, value: r.id }))
}

function effortWire(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  return EFFORT_VALUES.has(value) ? value : undefined
}

function routeText(route: { provider: string, model: string, effort: string }): string {
  if (route.provider === '' || route.model === '') return '—'
  return route.effort === '' ? `${route.provider} / ${route.model}` : `${route.provider} / ${route.model} · ${route.effort}`
}

/** DSH Go view (v2) when the app advertises the v2 inputs, a v1 summary otherwise. */
export function pairView(_scope: unknown, caps: { components?: string[] } | undefined): Record<string, unknown> {
  const hasV2 = Array.isArray(caps?.components) && caps.components.includes('select')
  if (!hasV2) {
    return {
      type: 'stack',
      title: 'Planner & Exec',
      children: [
        { type: 'text', text: { $: 'data.summary' } },
        { type: 'actions', items: [
          { label: 'Enable', action: 'enable' },
          { label: 'Disable', action: 'disable' },
        ] },
      ],
    }
  }
  const roleSection = (role: 'planner' | 'executor', title: string): Record<string, unknown> => ({
    type: 'stack',
    children: [
      { type: 'text', text: title, style: { size: 'subtitle', weight: 'semibold' } },
      {
        type: 'select',
        label: 'Provider',
        bind: `data.${role}Provider`,
        options: { $: `data.${role}ProviderOptions` },
        onChange: `${role}-provider`,
      },
      {
        type: 'select',
        label: 'Model',
        bind: `data.${role}Model`,
        options: { $: `data.${role}ModelOptions` },
        onChange: `${role}-model`,
      },
      {
        type: 'select',
        label: 'Thinking level',
        bind: `data.${role}Effort`,
        options: { $: 'data.effortOptions' },
        onChange: `${role}-effort`,
      },
    ],
  })
  return {
    v: 2,
    type: 'stack',
    title: 'Planner & Exec',
    children: [
      roleSection('planner', 'Planner'),
      { type: 'divider' },
      roleSection('executor', 'Executor'),
      { type: 'divider' },
      { type: 'toggle', label: 'Enable Orchestrator', bind: 'data.enabled', onChange: 'toggle-enabled' },
      { type: 'text', text: { $: 'data.summary' }, tone: 'muted', style: { size: 'caption' } },
      { type: 'text', text: { $: 'data.combos' }, tone: 'muted', style: { size: 'caption' } },
      {
        type: 'form',
        submit: 'save-combo',
        submitLabel: 'Save as combo',
        children: [
          {
            type: 'textField',
            label: 'Combo name',
            bind: 'data.comboName',
            placeholder: 'e.g. astra-max',
            maxLength: 32,
          },
        ],
      },
      { type: 'actions', items: [{ label: 'Refresh', action: 'refresh-panel' }] },
    ],
  }
}

/**
 * Register the DSH Go panel. `goCtx` is a Cordis context that has the `dshGo`
 * service (the DSH Go bridge); this returns false when that service is absent.
 */
export function registerDshGoPair(goCtx: unknown, host: PairPanelHost): boolean {
  const ctx = goCtx as { get?: (name: string) => unknown, dshGo?: unknown }
  const go = (typeof ctx.get === 'function' ? ctx.get('dshGo') : undefined) ?? ctx.dshGo
  if (go === undefined || go === null) return false
  const service = go as {
    on: (id: string, handler: (scope: unknown, event: unknown) => unknown) => unknown
    panel: (id: string, def: unknown) => unknown
  }

  const data = async (_scope: unknown, emit: (value: unknown) => void): Promise<() => void> => {
    const { providers, models } = await catalog(host)
    const cfg = host.config()
    const providerOptions = providers.map(p => ({ label: cleanLabel(p.name || p.id, p.id), value: p.id }))
    const plannerModels = models[cfg.planner.provider] ?? []
    const executorModels = models[cfg.executor.provider] ?? []
    emit({
      plannerProvider: cfg.planner.provider,
      plannerProviderOptions: providerOptions,
      plannerModel: cfg.planner.model,
      plannerModelOptions: optionList(plannerModels),
      plannerEffort: cfg.planner.effort === '' ? 'default' : cfg.planner.effort,
      executorProvider: cfg.executor.provider,
      executorProviderOptions: providerOptions,
      executorModel: cfg.executor.model,
      executorModelOptions: optionList(executorModels),
      executorEffort: cfg.executor.effort === '' ? 'default' : cfg.executor.effort,
      effortOptions: EFFORT_CHOICES.map(c => ({ label: c.label, value: c.value })),
      enabled: cfg.enabled,
      comboName: '',
      combos: cfg.combos.length === 0 ? 'No saved combos yet.' : `Saved combos: ${cfg.combos.join(', ')}`,
      summary: `${cfg.enabled ? 'On' : 'Off'} · Planner: ${routeText(cfg.planner)} · Executor: ${routeText(cfg.executor)}`,
    })
    return () => {}
  }

  const setRoute = async (role: 'planner' | 'executor', field: 'provider' | 'model' | 'effort', value: unknown): Promise<unknown> => {
    const wire = field === 'effort' ? effortWire(value) : (typeof value === 'string' && value !== '' ? value : undefined)
    if (wire === undefined) return {}
    const ops: SettingsOp[] = [{ op: 'set', path: [role, field], value: field === 'effort' && wire === 'default' ? '' : wire }]
    if (field === 'provider') {
      // The old model belongs to the old provider: pick the first model of the new provider.
      let first = ''
      try {
        const listed = await host.listModels(String(value))
        first = listed[0]?.id ?? ''
      } catch {
        first = ''
      }
      if (first !== '') ops.push({ op: 'set', path: [role, 'model'], value: first })
    }
    try {
      await host.mutate(ops)
    } catch (error) {
      return { toast: `Save failed: ${error instanceof Error ? error.message : String(error)}`.slice(0, 40) }
    }
    return { refresh: true }
  }

  const previous = async (event: unknown): Promise<unknown> => {
    const value = (event as { value?: { value?: unknown } } | undefined)?.value?.value
    return value
  }

  const actions: Record<string, (scope: unknown, event: unknown) => unknown> = {
    'planner-provider': async (_s, e) => setRoute('planner', 'provider', await previous(e)),
    'planner-model': async (_s, e) => setRoute('planner', 'model', await previous(e)),
    'planner-effort': async (_s, e) => setRoute('planner', 'effort', await previous(e)),
    'executor-provider': async (_s, e) => setRoute('executor', 'provider', await previous(e)),
    'executor-model': async (_s, e) => setRoute('executor', 'model', await previous(e)),
    'executor-effort': async (_s, e) => setRoute('executor', 'effort', await previous(e)),
    'toggle-enabled': async (_s, e) => {
      const value = (e as { value?: { value?: unknown } } | undefined)?.value?.value
      if (typeof value !== 'boolean') return {}
      try {
        await host.mutate([{ op: 'set', path: ['enabled'], value }])
      } catch {
        return {}
      }
      return { refresh: true }
    },
    'enable': async () => {
      await host.mutate([{ op: 'set', path: ['enabled'], value: true }])
      return { refresh: true }
    },
    'disable': async () => {
      await host.mutate([{ op: 'set', path: ['enabled'], value: false }])
      return { refresh: true }
    },
    'refresh-panel': () => ({ refresh: true }),
    'save-combo': async (_s, e) => {
      const values = (e as { value?: { values?: Record<string, unknown> } } | undefined)?.value?.values ?? {}
      const raw = values['data.comboName']
      const name = typeof raw === 'string' ? raw.trim().toLowerCase() : ''
      if (!/^[a-z0-9][a-z0-9-]{0,31}$/.test(name) || name === 'orchestrator') {
        return { toast: 'Name: a-z, 0-9, hyphen (not orchestrator)' }
      }
      const cfg = host.config()
      const combo = {
        planner: { provider: cfg.planner.provider, model: cfg.planner.model, effort: cfg.planner.effort },
        executor: { provider: cfg.executor.provider, model: cfg.executor.model, effort: cfg.executor.effort },
      }
      try {
        await host.mutate([{ op: 'set', path: ['combos', name], value: combo }])
      } catch (error) {
        return { toast: `Save failed: ${error instanceof Error ? error.message : String(error)}`.slice(0, 40) }
      }
      const text = `Saved combo: ${name}`
      return [{ type: 'toast', text: text.slice(0, 40) }, { type: 'refresh', id: 'model-pair' }]
    },
  }

  service.on('pair-open', () => ({ open: 'panel:model-pair' }))
  service.panel('model-pair', { view: pairView, data, actions })
  return true
}
