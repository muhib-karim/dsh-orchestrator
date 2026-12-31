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
        models[provider.id] = listed.slice(0, MAX_OPTIONS).map(m => ({ id: m.id, name: m.name || m.id }));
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
    const roleColumn = (role, title) => ({
        type: 'stack',
        children: [
            { type: 'text', text: title },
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
            { type: 'row', children: [roleColumn('planner', 'Planner'), roleColumn('executor', 'Executor')] },
            { type: 'toggle', label: 'Enable Orchestrator', bind: 'data.enabled', onChange: 'toggle-enabled' },
            { type: 'text', text: { $: 'data.summary' } },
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
        const providerOptions = providers.map(p => ({ label: p.name || p.id, value: p.id }));
        const plannerModels = models[cfg.planner.provider] ?? [];
        const executorModels = models[cfg.executor.provider] ?? [];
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
    };
    service.on('pair-open', () => ({ open: 'panel:model-pair' }));
    service.panel('model-pair', { view: pairView, data, actions });
    return true;
}
