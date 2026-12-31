const OWN_PROVIDER = 'dsh-orchestrator';
/** Effort choices as shown in the picker. The wire value for the first one is ''. */
const EFFORT_CHOICES = [
    { value: 'default', label: 'Model default' },
    { value: 'off', label: 'Off' },
    { value: 'minimal', label: 'Minimal' },
    { value: 'low', label: 'Low' },
    { value: 'medium', label: 'Medium' },
    { value: 'high', label: 'High' },
    { value: 'xhigh', label: 'Extra high' },
    { value: 'max', label: 'Max' },
];
const EFFORT_VALUES = new Set(EFFORT_CHOICES.map(c => c.value));
const MAX_OPTIONS = 24;
/** Bare combination name accepted by the picker and `/orchestrator on <name>`. */
const COMBO_NAME = /^[a-z0-9][a-z0-9-]{0,31}$/;
/**
 * Short, single-line picker label: drop price parentheticals such as
 * "(Vultr $0.15/$0.6)" and cap the length, so the dropdown does not wrap
 * into a tall box on a narrow phone.
 */
export function cleanLabel(name, fallback) {
    const stripped = name
        .replace(/\s*[（(][^()（）]*[)）]/g, m => (/[$¥€]|vultr|inference|usd|per\s*million/i.test(m) ? '' : m))
        .replace(/\s+/g, ' ')
        .trim();
    const text = stripped || name.trim() || fallback;
    return text.length > 44 ? `${text.slice(0, 43)}…` : text;
}
async function catalog(host) {
    const providers = [];
    const models = {};
    for (const provider of host.listProviders()) {
        if (provider.id === OWN_PROVIDER)
            continue;
        let listed = [];
        try {
            listed = await host.listModels(provider.id);
        }
        catch {
            listed = [];
        }
        if (listed.length === 0)
            continue;
        providers.push(provider);
        models[provider.id] = listed.slice(0, MAX_OPTIONS).map(m => ({ id: m.id, name: cleanLabel(m.name || m.id, m.id) }));
    }
    return { providers, models };
}
function optionList(roles) {
    return roles.map(r => ({ label: r.name, value: r.id }));
}
function effortWire(value) {
    if (typeof value !== 'string')
        return undefined;
    return EFFORT_VALUES.has(value) ? value : undefined;
}
/** Read one text-field value from a form submit event, whichever shape the host sends. */
function formField(event, key) {
    const value = event?.value;
    if (value === null || value === undefined || typeof value !== 'object')
        return undefined;
    const outer = value;
    for (const source of [outer.values, outer.fields, outer.data, outer]) {
        if (source === null || typeof source !== 'object')
            continue;
        const record = source;
        if (record[`data.${key}`] !== undefined)
            return record[`data.${key}`];
        if (record[key] !== undefined)
            return record[key];
    }
    return undefined;
}
function routeText(route) {
    if (route.provider === '' || route.model === '')
        return '—';
    return route.effort === '' ? `${route.provider} / ${route.model}` : `${route.provider} / ${route.model} · ${route.effort}`;
}
/** DSH Go view (v2) when the app advertises the v2 inputs, a v1 summary otherwise. */
export function pairView(_scope, caps) {
    const hasV2 = Array.isArray(caps?.components) && caps.components.includes('select');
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
        };
    }
    const roleSection = (role, title) => ({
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
    });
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
            { type: 'text', text: 'Combinations — tap to activate', style: { size: 'subtitle', weight: 'semibold' } },
            { type: 'list', items: { $: 'data.comboRows' } },
            {
                type: 'form',
                submit: 'save-combo',
                submitLabel: 'Save combo',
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
    };
}
/**
 * Register the DSH Go panel. `goCtx` is a Cordis context that has the `dshGo`
 * service (the DSH Go bridge); this returns false when that service is absent.
 */
export function registerDshGoPair(goCtx, host) {
    const ctx = goCtx;
    const go = (typeof ctx.get === 'function' ? ctx.get('dshGo') : undefined) ?? ctx.dshGo;
    if (go === undefined || go === null)
        return false;
    const service = go;
    const data = async (_scope, emit) => {
        const { providers, models } = await catalog(host);
        const cfg = host.config();
        const providerOptions = providers.map(p => ({ label: cleanLabel(p.name || p.id, p.id), value: p.id }));
        const plannerModels = models[cfg.planner.provider] ?? [];
        const executorModels = models[cfg.executor.provider] ?? [];
        const pairText = (pair) => {
            const side = (r) => r.provider === '' || r.model === '' ? '—' : `${r.provider}/${r.model}${r.effort === '' ? '' : ` · ${r.effort}`}`;
            return `${side(pair.planner)} → ${side(pair.executor)}`;
        };
        const comboRows = [
            {
                title: 'orchestrator (default)',
                subtitle: pairText({ planner: cfg.planner, executor: cfg.executor }),
                trailing: 'Activate',
                action: { id: 'activate-combo', args: { name: 'orchestrator' } },
            },
            ...Object.entries(cfg.combos).map(([name, pair]) => ({
                title: name,
                subtitle: pairText(pair),
                trailing: 'Activate',
                action: { id: 'activate-combo', args: { name } },
            })),
        ];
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
            comboRows,
            combos: Object.keys(cfg.combos).length === 0 ? 'No saved combos yet.' : `Saved combos: ${Object.keys(cfg.combos).join(', ')}`,
            summary: `${cfg.enabled ? 'On' : 'Off'} · Planner: ${routeText(cfg.planner)} · Executor: ${routeText(cfg.executor)}`,
        });
        return () => { };
    };
    const setRoute = async (role, field, value) => {
        const wire = field === 'effort' ? effortWire(value) : (typeof value === 'string' && value !== '' ? value : undefined);
        if (wire === undefined)
            return {};
        const ops = [{ op: 'set', path: [role, field], value: field === 'effort' && wire === 'default' ? '' : wire }];
        if (field === 'provider') {
            // The old model belongs to the old provider: pick the first model of the new provider.
            let first = '';
            try {
                const listed = await host.listModels(String(value));
                first = listed[0]?.id ?? '';
            }
            catch {
                first = '';
            }
            if (first !== '')
                ops.push({ op: 'set', path: [role, 'model'], value: first });
        }
        try {
            await host.mutate(ops);
        }
        catch (error) {
            return { toast: `Save failed: ${error instanceof Error ? error.message : String(error)}`.slice(0, 40) };
        }
        return { refresh: true };
    };
    const previous = async (event) => {
        const value = event?.value?.value;
        return value;
    };
    const actions = {
        'planner-provider': async (_s, e) => setRoute('planner', 'provider', await previous(e)),
        'planner-model': async (_s, e) => setRoute('planner', 'model', await previous(e)),
        'planner-effort': async (_s, e) => setRoute('planner', 'effort', await previous(e)),
        'executor-provider': async (_s, e) => setRoute('executor', 'provider', await previous(e)),
        'executor-model': async (_s, e) => setRoute('executor', 'model', await previous(e)),
        'executor-effort': async (_s, e) => setRoute('executor', 'effort', await previous(e)),
        'toggle-enabled': async (_s, e) => {
            const value = e?.value?.value;
            if (typeof value !== 'boolean')
                return {};
            try {
                await host.mutate([{ op: 'set', path: ['enabled'], value }]);
            }
            catch {
                return {};
            }
            return { refresh: true };
        },
        'enable': async () => {
            await host.mutate([{ op: 'set', path: ['enabled'], value: true }]);
            return { refresh: true };
        },
        'disable': async () => {
            await host.mutate([{ op: 'set', path: ['enabled'], value: false }]);
            return { refresh: true };
        },
        'refresh-panel': () => ({ refresh: true }),
        'activate-combo': async (_s, e) => {
            const value = e?.value;
            const raw = value !== null && value !== undefined && typeof value === 'object'
                ? value.name
                : value;
            const name = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
            const isDefault = name === 'orchestrator';
            if (name === '' || (!isDefault && (!COMBO_NAME.test(name) || host.config().combos[name] === undefined))) {
                return { toast: 'Unknown combination' };
            }
            if (!host.config().enabled) {
                try {
                    await host.mutate([{ op: 'set', path: ['enabled'], value: true }]);
                }
                catch (error) {
                    return { toast: `Enable failed: ${error instanceof Error ? error.message : String(error)}`.slice(0, 40) };
                }
            }
            return {
                command: { name: 'orchestrator', args: isDefault ? 'on' : `on ${name}` },
                toast: `Activating ${name}`.slice(0, 40),
            };
        },
        'save-combo': async (_s, e) => {
            const raw = formField(e, 'comboName');
            const name = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
            if (!COMBO_NAME.test(name) || name === 'orchestrator') {
                return { toast: 'Name: a-z, 0-9, hyphen (not orchestrator)' };
            }
            const cfg = host.config();
            const combo = {
                planner: { provider: cfg.planner.provider, model: cfg.planner.model, effort: cfg.planner.effort },
                executor: { provider: cfg.executor.provider, model: cfg.executor.model, effort: cfg.executor.effort },
            };
            try {
                await host.mutate([{ op: 'set', path: ['combos', name], value: combo }]);
            }
            catch (error) {
                return { toast: `Save failed: ${error instanceof Error ? error.message : String(error)}`.slice(0, 40) };
            }
            const text = `Saved combo: ${name}`;
            return [{ type: 'toast', text: text.slice(0, 40) }, { type: 'refresh', id: 'model-pair' }];
        },
    };
    service.on('pair-open', () => ({ open: 'panel:model-pair' }));
    service.panel('model-pair', { view: pairView, data, actions });
    return true;
}
