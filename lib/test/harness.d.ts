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
import type { Session } from '@deepseek-ai/dsh-session';
import Orchestrator from '../index.js';
export declare function makeRawConfig(overrides?: Record<string, unknown>): {
    enabled: boolean;
    workspaceScoped: boolean;
    planner: {
        provider: string;
        model: string;
        effort: string;
    };
    executor: {
        provider: string;
        model: string;
        effort: string;
    };
};
export declare function makeConfig(overrides?: Record<string, unknown>): Schemastery.ObjectT<NoInfer<{
    planner: import("@deepseek-ai/schemastery").default<Schemastery.ObjectS<NoInfer<{
        provider: import("@deepseek-ai/schemastery").default<string, string, "volatile-defined">;
        model: import("@deepseek-ai/schemastery").default<string, string, "volatile-defined">;
        effort: import("@deepseek-ai/schemastery").default<string, string, "volatile-defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        provider: import("@deepseek-ai/schemastery").default<string, string, "volatile-defined">;
        model: import("@deepseek-ai/schemastery").default<string, string, "volatile-defined">;
        effort: import("@deepseek-ai/schemastery").default<string, string, "volatile-defined">;
    }>>, "plain">;
    executor: import("@deepseek-ai/schemastery").default<Schemastery.ObjectS<NoInfer<{
        provider: import("@deepseek-ai/schemastery").default<string, string, "volatile-defined">;
        model: import("@deepseek-ai/schemastery").default<string, string, "volatile-defined">;
        effort: import("@deepseek-ai/schemastery").default<string, string, "volatile-defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        provider: import("@deepseek-ai/schemastery").default<string, string, "volatile-defined">;
        model: import("@deepseek-ai/schemastery").default<string, string, "volatile-defined">;
        effort: import("@deepseek-ai/schemastery").default<string, string, "volatile-defined">;
    }>>, "plain">;
    combos: import("@deepseek-ai/schemastery").default<NoInfer<import("@deepseek-ai/cosmokit").Dict<{
        planner?: ({
            provider?: string | null | undefined;
            model?: string | null | undefined;
            effort?: string | null | undefined;
        } & import("@deepseek-ai/cosmokit").Dict) | null | undefined;
        executor?: ({
            provider?: string | null | undefined;
            model?: string | null | undefined;
            effort?: string | null | undefined;
        } & import("@deepseek-ai/cosmokit").Dict) | null | undefined;
    } & import("@deepseek-ai/cosmokit").Dict, string>>, NoInfer<import("@deepseek-ai/cosmokit").Dict<Schemastery.ObjectT<NoInfer<{
        planner: import("@deepseek-ai/schemastery").default<Schemastery.ObjectS<NoInfer<{
            provider: import("@deepseek-ai/schemastery").default<string, string, "defined">;
            model: import("@deepseek-ai/schemastery").default<string, string, "defined">;
            effort: import("@deepseek-ai/schemastery").default<string, string, "defined">;
        }>>, Schemastery.ObjectT<NoInfer<{
            provider: import("@deepseek-ai/schemastery").default<string, string, "defined">;
            model: import("@deepseek-ai/schemastery").default<string, string, "defined">;
            effort: import("@deepseek-ai/schemastery").default<string, string, "defined">;
        }>>, "plain">;
        executor: import("@deepseek-ai/schemastery").default<Schemastery.ObjectS<NoInfer<{
            provider: import("@deepseek-ai/schemastery").default<string, string, "defined">;
            model: import("@deepseek-ai/schemastery").default<string, string, "defined">;
            effort: import("@deepseek-ai/schemastery").default<string, string, "defined">;
        }>>, Schemastery.ObjectT<NoInfer<{
            provider: import("@deepseek-ai/schemastery").default<string, string, "defined">;
            model: import("@deepseek-ai/schemastery").default<string, string, "defined">;
            effort: import("@deepseek-ai/schemastery").default<string, string, "defined">;
        }>>, "plain">;
    }>>, string>>, "volatile-defined">;
    enabled: import("@deepseek-ai/schemastery").default<boolean, boolean, "volatile-defined">;
    executorStepCap: import("@deepseek-ai/schemastery").default<number, number, "volatile-defined">;
    toolFailThreshold: import("@deepseek-ai/schemastery").default<number, number, "volatile-defined">;
    maxReviewRounds: import("@deepseek-ai/schemastery").default<number, number, "volatile-defined">;
    workspaceScoped: import("@deepseek-ai/schemastery").default<boolean, boolean, "volatile-defined">;
    workspaces: import("@deepseek-ai/schemastery").default<NoInfer<import("@deepseek-ai/cosmokit").Dict<{
        planner?: ({
            provider?: string | null | undefined;
            model?: string | null | undefined;
            effort?: string | null | undefined;
        } & import("@deepseek-ai/cosmokit").Dict) | null | undefined;
        executor?: ({
            provider?: string | null | undefined;
            model?: string | null | undefined;
            effort?: string | null | undefined;
        } & import("@deepseek-ai/cosmokit").Dict) | null | undefined;
        enabled?: boolean | null | undefined;
        executorStepCap?: number | null | undefined;
        toolFailThreshold?: number | null | undefined;
        maxReviewRounds?: number | null | undefined;
        askStyle?: string | null | undefined;
    } & import("@deepseek-ai/cosmokit").Dict, string>>, NoInfer<import("@deepseek-ai/cosmokit").Dict<Schemastery.ObjectT<NoInfer<{
        planner: import("@deepseek-ai/schemastery").default<Schemastery.ObjectS<NoInfer<{
            provider: import("@deepseek-ai/schemastery").default<string, string, "plain">;
            model: import("@deepseek-ai/schemastery").default<string, string, "plain">;
            effort: import("@deepseek-ai/schemastery").default<string, string, "plain">;
        }>>, Schemastery.ObjectT<NoInfer<{
            provider: import("@deepseek-ai/schemastery").default<string, string, "plain">;
            model: import("@deepseek-ai/schemastery").default<string, string, "plain">;
            effort: import("@deepseek-ai/schemastery").default<string, string, "plain">;
        }>>, "plain">;
        executor: import("@deepseek-ai/schemastery").default<Schemastery.ObjectS<NoInfer<{
            provider: import("@deepseek-ai/schemastery").default<string, string, "plain">;
            model: import("@deepseek-ai/schemastery").default<string, string, "plain">;
            effort: import("@deepseek-ai/schemastery").default<string, string, "plain">;
        }>>, Schemastery.ObjectT<NoInfer<{
            provider: import("@deepseek-ai/schemastery").default<string, string, "plain">;
            model: import("@deepseek-ai/schemastery").default<string, string, "plain">;
            effort: import("@deepseek-ai/schemastery").default<string, string, "plain">;
        }>>, "plain">;
        enabled: import("@deepseek-ai/schemastery").default<boolean, boolean, "plain">;
        executorStepCap: import("@deepseek-ai/schemastery").default<number, number, "plain">;
        toolFailThreshold: import("@deepseek-ai/schemastery").default<number, number, "plain">;
        maxReviewRounds: import("@deepseek-ai/schemastery").default<number, number, "plain">;
        askStyle: import("@deepseek-ai/schemastery").default<string, string, "defined">;
    }>>, string>>, "volatile-defined">;
    plannerSkills: import("@deepseek-ai/schemastery").default<NoInfer<string[]>, NoInfer<string[]>, "volatile-defined">;
    quotaEnabled: import("@deepseek-ai/schemastery").default<boolean, boolean, "volatile-defined">;
    decisionEnabled: import("@deepseek-ai/schemastery").default<boolean, boolean, "volatile-defined">;
    decisionClassify: import("@deepseek-ai/schemastery").default<boolean, boolean, "volatile-defined">;
    decisionReview: import("@deepseek-ai/schemastery").default<boolean, boolean, "volatile-defined">;
    decisionGoal: import("@deepseek-ai/schemastery").default<boolean, boolean, "volatile-defined">;
    decisionBackend: import("@deepseek-ai/schemastery").default<"native" | "go", "native" | "go", "volatile-defined">;
    decisionModel: import("@deepseek-ai/schemastery").default<"" | "jev-1.13.0" | "jev-1.14" | "gemini-decision-1", "" | "jev-1.13.0" | "jev-1.14" | "gemini-decision-1", "volatile-defined">;
    decisionTimeoutMs: import("@deepseek-ai/schemastery").default<number, number, "volatile-defined">;
    decisionReviewMode: import("@deepseek-ai/schemastery").default<"hint" | "gate", "hint" | "gate", "volatile-defined">;
    decisionReviewThreshold: import("@deepseek-ai/schemastery").default<number, number, "volatile-defined">;
    decisionLogRetentionDays: import("@deepseek-ai/schemastery").default<number, number, "volatile-defined">;
    askStyle: import("@deepseek-ai/schemastery").default<string, string, "volatile-defined">;
}>>;
export declare function mountRealSessionOrchestrator(overrides?: Record<string, unknown>, services?: {
    skills?: {
        register?: (skill: unknown) => () => void;
        list: (options?: unknown) => Promise<unknown[]>;
        get: (name: string, options?: unknown) => Promise<unknown>;
    };
    workingDirectory?: {
        ensure?: (agent: unknown, signal?: AbortSignal) => Promise<string>;
        get?: (session: unknown) => string;
    };
    sandboxPolicy?: {
        resolve: (request?: unknown) => {
            mode: 'read-only' | 'workspace-write' | 'danger-full-access';
        };
    };
    userQuestions?: {
        ask: (request: {
            questions: unknown[];
            agent?: unknown;
            signal?: AbortSignal;
        }) => Promise<{
            answers?: Array<{
                id: string;
                selected?: string[];
                custom?: string;
            }>;
        }>;
    };
    /** Settings stub; every `mutate(ns, ops)` call is recorded so a test can assert the config write. */
    settings?: {
        mutate: (ns: string, ops: readonly {
            op: string;
            path: readonly string[];
            value?: unknown;
        }[]) => Promise<void>;
    };
}): Promise<{
    ctx: Context;
    orchestrator: Orchestrator;
    listeners: Map<string, ((...args: unknown[]) => unknown)[]>;
    agents: Map<string, unknown>;
    tools: Map<string, {
        execute: (args: unknown, exec: unknown) => Promise<unknown>;
    }>;
    toolWhen: Map<string, (context: {
        agent: unknown;
        modelSelection: unknown;
    }) => boolean>;
    commands: Map<string, (inv: {
        agent: unknown;
        rawInput: string;
        signal?: AbortSignal;
    }) => Promise<unknown>>;
    /** The orchestrator fiber itself, so a test can dispose/remount ONLY the loop (a restart). */
    orcFiber: import("@deepseek-ai/cordis").Fiber & PromiseLike<import("@deepseek-ai/cordis").Fiber>;
    /** Render `orchestrator:role` exactly as `systemPrompt.assemble()` would. */
    roleSectionText: (agent: unknown) => string;
    setOpenTurn: (seq: number | null) => void;
    dispose: () => Promise<void>;
}>;
/**
 * A real, live, top-level session in the mounted store — the 0.3.0 form of the
 * old `sessions.create(id)`: data first, then a store-owned Session, entered
 * and announced (appends are refused until the announcement completes). Like
 * the old call it records no `cwd`, so the workspace config layer stays
 * covered by its own tests rather than by the process cwd.
 */
export declare function createSession(env: Pick<Awaited<ReturnType<typeof mountRealSessionOrchestrator>>, 'ctx'>, id: string): Promise<Session>;
export declare function makeFakeAgent(session: {
    header: {
        id: string;
    };
    append: (type: string, data: unknown) => unknown;
}, initial: {
    provider: string;
    model: string;
    reasoningEffort?: string;
}): {
    session: {
        header: {
            id: string;
        };
        append: (type: string, data: unknown) => unknown;
    };
    inbox: {
        nextStep: unknown[];
    };
    selectedHistory: {
        provider: string;
        model: string;
        reasoningEffort?: string;
    }[];
    steered: unknown[];
    steer: (message: unknown) => void;
    model: {
        current: () => {
            provider: string;
            model: string;
            reasoningEffort?: string;
        };
        select: (next: {
            provider: string;
            model: string;
            reasoningEffort?: string;
        }) => void;
    };
};
