/**
 * The shared test harness: a real cordis context with the orchestrator mounted
 * on the host services it expects, plus a fake Agent that records what the loop
 * asks it to do.
 *
 * Extracted from orchestrator.test.ts so the decision-layer tests drive the
 * exact same mount. Behaviour is unchanged by the move — this file only adds
 * the `export` keywords and takes its imports from the modules it uses.
 */
import { Context } from '@deepseek-ai/cordis';
import { SessionId } from '@deepseek-ai/dsh-session';
// dsh 0.3.0 seam: `@deepseek-ai/dsh-session` is types/guards only. The store
// plugin (`ctx.sessions`) is `@deepseek-ai/dsh-session-store`, the abstract
// `ctx.sessionData` service it prepares sessions over is provided by
// `@deepseek-ai/dsh-session-data-persisted`, and `sessions.create(id)` became
// `sessionData.create(id, meta)` → `sessions.prepare(data, { mode })` →
// `enter` → `announce` (the same steps the host's agent loop takes).
import SessionStore from '@deepseek-ai/dsh-session-store';
import PersistedSessionData from '@deepseek-ai/dsh-session-data-persisted';
import SessionProjectionRegistry from '@deepseek-ai/dsh-session-projection';
import { Config } from '../config.js';
import Orchestrator, { ROUTE } from '../index.js';
export function makeRawConfig(overrides = {}) {
    return {
        enabled: true,
        workspaceScoped: false,
        planner: { provider: 'zai', model: 'glm-5.4', effort: 'high' },
        executor: { provider: 'zai', model: 'glm-5.3-flash', effort: 'low' },
        ...overrides,
    };
}
export function makeConfig(overrides = {}) {
    return Config(makeRawConfig(overrides));
}
export async function mountRealSessionOrchestrator(overrides = {}, services = {}) {
    const ctx = new Context();
    const listeners = new Map();
    const origOn = ctx.on.bind(ctx);
    ctx.on = ((event, listener) => {
        const list = listeners.get(event) ?? [];
        list.push(listener);
        listeners.set(event, list);
        return origOn(event, listener);
    });
    let openTurnStartSeq = null;
    const agents = new Map();
    const tools = new Map();
    /**
     * Per-Agent tool visibility, keyed by tool name (off-cleanup gate tests).
     * dsh 0.3.0 removed the registration-time `when` predicate: the plugin now
     * includes an `AgentToolRegistry` and calls `set(agent, names)`, so the
     * answer for one agent is `registry.get(name, agent)`. The callable keeps the
     * old `({ agent }) => boolean` shape so gate tests read the same.
     */
    const toolWhen = new Map();
    const commands = new Map();
    const sessionsFiber = ctx.plugin(SessionStore);
    const dataFiber = ctx.plugin(PersistedSessionData);
    const projFiber = ctx.plugin(SessionProjectionRegistry);
    // Capture the registered prompt sections so a test can render the exact text
    // a step would run with — the host assembles them once, before `pre-step`.
    const sections = new Map();
    ctx.provide('systemPrompt', {
        getSectionOrder: () => 100,
        section: (section) => {
            sections.set(section.name, section);
            return () => { };
        },
    });
    ctx.provide('tools', {
        register: (tool) => {
            tools.set(tool.name, tool);
        },
        // dsh 0.3.0 per-Agent seam: an `AgentToolRegistry` exposes each tool to an
        // Agent only after `set(agent, names)`; `get(name, agent)` is that answer.
        // The definitions stay reachable unconditionally (as the unscoped view lists
        // them), so tests call the bodies exactly as before; only the gate reads
        // the per-Agent set.
        include: (registry) => {
            for (const tool of registry.getAll()) {
                tools.set(tool.name, tool);
                toolWhen.set(tool.name, (context) => registry.get(tool.name, context.agent) !== undefined);
            }
            return () => { };
        },
        guard: () => { },
    });
    ctx.provide('llm', {
        registerAdapter: () => { },
        resolveModelInfo: async () => ({}),
        stream: () => (async function* () { })(),
    });
    ctx.provide('agents', {
        get: (id) => agents.get(id),
        list: () => [...agents.values()],
        turnBoundaryOf: () => ({ openTurnStartSeq }),
    });
    ctx.provide('commands', {
        register: (cmd) => { commands.set(cmd.name, cmd.handler); },
    });
    if (services.skills !== undefined)
        ctx.provide('skills', services.skills);
    if (services.workingDirectory !== undefined)
        ctx.provide('workingDirectory', services.workingDirectory);
    if (services.sandboxPolicy !== undefined)
        ctx.provide('sandboxPolicy', services.sandboxPolicy);
    if (services.userQuestions !== undefined)
        ctx.provide('userQuestions', services.userQuestions);
    if (services.settings !== undefined)
        ctx.provide('settings', services.settings);
    const orcFiber = ctx.plugin(Orchestrator, makeRawConfig({
        planner: { provider: 'zai', model: 'glm-5.4', effort: '' },
        executor: { provider: 'opencode', model: 'hy4-flash', effort: 'high' },
        ...overrides,
    }));
    await dataFiber.await();
    await sessionsFiber.await();
    await projFiber.await();
    await orcFiber.await();
    const orchestrator = ctx.get('orchestrator');
    return {
        ctx,
        orchestrator,
        listeners,
        agents,
        tools,
        toolWhen,
        commands,
        /** The orchestrator fiber itself, so a test can dispose/remount ONLY the loop (a restart). */
        orcFiber,
        /** Render `orchestrator:role` exactly as `systemPrompt.assemble()` would. */
        roleSectionText: (agent) => sections.get('orchestrator:role')?.text({ agent }) ?? '',
        setOpenTurn: (seq) => { openTurnStartSeq = seq; },
        dispose: async () => {
            await orcFiber.dispose();
            await projFiber.dispose();
            await sessionsFiber.dispose();
            await dataFiber.dispose();
        },
    };
}
/**
 * A real, live, top-level session in the mounted store — the 0.3.0 form of the
 * old `sessions.create(id)`: data first, then a store-owned Session, entered
 * and announced (appends are refused until the announcement completes). Like
 * the old call it records no `cwd`, so the workspace config layer stays
 * covered by its own tests rather than by the process cwd.
 */
export async function createSession(env, id) {
    const data = await env.ctx.sessionData.create(SessionId(id));
    const session = env.ctx.sessions.prepare(data, { mode: 'create' });
    env.ctx.sessions.enter(session);
    env.ctx.sessions.announce(session);
    return session;
}
export function makeFakeAgent(session, initial) {
    let current = initial;
    const selectedHistory = [];
    const steered = [];
    return {
        session,
        inbox: { nextStep: [] },
        selectedHistory,
        steered,
        steer: (message) => { steered.push(message); },
        model: {
            current: () => current,
            select: (next) => {
                selectedHistory.push(next);
                current = next;
                session.append('model/selection', next);
            },
        },
    };
}
