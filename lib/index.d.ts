import { Context, Service } from '@deepseek-ai/cordis';
import { LlmAdapter, ReasoningEffortId } from '@deepseek-ai/dsh-llm';
import type { GenerateOptions, LlmModelInfo, LlmProviderInfo, LlmResolvedModelInfo, StreamChunk } from '@deepseek-ai/dsh-llm';
import type { Session } from '@deepseek-ai/dsh-session';
import type { Config as OrchestratorConfig } from './config.js';
import type { Role, RoleSelection, RoleUnitState } from './types.js';
export { COMBO_PREFIX, Config, DEFAULT_COMBO } from './config.js';
export type { ComboConfig, Config as OrchestratorConfig } from './config.js';
export type * from './types.js';
declare module '@deepseek-ai/dsh-llm' {
    interface MessageSourceMap {
        'dsh-orchestrator': {
            kind: 'dsh-orchestrator';
        } & ContextFormed;
    }
}
import type { ContextFormed } from '@deepseek-ai/dsh-llm';
export declare const name = "dsh-orchestrator";
export declare const ROUTE = "dsh-orchestrator";
export declare const HANDOFF = "orchestrator_handoff";
/** A session's per-workspace route table, recorded when the role changes. */
interface SessionRoutes {
    planner?: RoleSelection;
    executor?: RoleSelection;
}
/** Single fixed chat-UI think level: role-level reasoning comes from plugin config. */
export declare const AUTO_EFFORT: ReasoningEffortId;
export declare const ORCHESTRATOR_REASONING: NonNullable<LlmResolvedModelInfo['reasoning']>;
/** Format an internal hook/tool failure with actionable context for logs, tools, and notices. */
export declare function describeOrchestratorError(phase: string, error: unknown): string;
/**
 * Routes the virtual route's requests to the current role's real model. One
 * selection serves the whole loop, so role switching is a lookup here rather
 * than an `agent.model.select()` that would flip the badge on every step.
 */
export declare class OrchestratorAdapter extends LlmAdapter {
    private readonly ctx;
    private readonly config;
    /** Role of each live session; requests without one fall back to the planner. */
    private readonly roles;
    /**
     * Resolved routes of each live session. The loop resolves the workspace layer
     * at every transition (`/on`, a new turn, a handoff, a review) and records the
     * result here, so one virtual route can serve sessions whose workspaces point
     * at different planner/executor models.
     */
    private readonly routes;
    constructor(ctx: Context, config: OrchestratorConfig);
    /** Record the role and the routes this session's requests run as (called at every transition). */
    setRole(session: Session, role: Role | null, routes?: SessionRoutes): void;
    /** The global layer; requests without a session have no workspace to resolve. */
    private global;
    /** A named combo must be live and complete; a missing one is an error, never the global combo. */
    private namedComboValues;
    /** Routes a request must run as. A named virtual model always resolves from config, never from the cached/global fallback. */
    private resolveRequestedValues;
    /** Route one request: the role's model for conversation, the planner for auxiliary calls. */
    private routeFor;
    providerInfo(provider: string): LlmProviderInfo;
    listModels(_provider: string): Promise<readonly LlmModelInfo[]>;
    resolveModel(provider: string, model: string): Promise<LlmResolvedModelInfo>;
    stream(options: GenerateOptions): AsyncIterable<StreamChunk>;
}
/**
 * `ctx.orchestrator`: owns the role projection, the step-boundary role switch,
 * the role prompt section, the handoff tool and the `/orchestrator on|off|status`
 * commands. Prompt assembly reads the projection; await plugin activation
 * before running an agent.
 */
export default class Orchestrator extends Service {
    static inject: string[];
    /**
     * cordis reads the schema off the default export (`unwrapExports` prefers
     * `module.default`), so a module-level `Config` export is never consulted.
     * Without this the YAML config arrives as a plain object and every
     * `Volatile.get()` call throws. Keep both: the class static is the one that
     * counts, the module export stays for direct `Config({})` callers.
     */
    static Config: import("@deepseek-ai/schemastery").default<Schemastery.ObjectS<NoInfer<{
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
    }>>, Schemastery.ObjectT<NoInfer<{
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
    }>>, "plain">;
    private readonly config;
    /** Serves every request of the virtual route; owns the session → role table. */
    private readonly adapter;
    private handle;
    /**
     * The planner's two tools (`orchestrator_handoff`, `git_inspect`), added per
     * Agent through `set(agent, names)`. dsh 0.3.0 removed the registration-time
     * `when` predicate from `ctx.tools.register()` in favour of this seam: a
     * provider registers its tools in an `AgentToolRegistry`, includes it in
     * `ctx.tools`, and calls `set()` whenever the inputs of its visibility rule
     * change — the rule itself is unchanged ({@link plannerToolVisible}).
     */
    private readonly plannerToolRegistry;
    /** False until the boot restore has settled; no snapshot writes before then. */
    private restoreSettled;
    /** `/orchestrator on` issued during an open turn: activate at the next accepted pre-step. */
    private readonly pendingActivate;
    /** `/orchestrator off` issued during an open turn: deactivate at the next accepted pre-step. */
    private readonly pendingOff;
    /**
     * Role the current step actually runs with. The loop captures the step's
     * model and prompt BEFORE `agent/pre-step` runs, so a role change made here
     * only reaches the next step; policy checks inside the current step must use
     * this recorded role, not the freshly written state (a handoff followed by a
     * write in the same assistant message would otherwise pass).
     */
    private readonly stepRole;
    /** Previous `model/selection` per session, kept so an activation can record what the loop replaced. */
    private readonly lastSelection;
    /** Virtual model id (combination) that activated each session's loop. */
    private readonly comboOfSession;
    /** Combo switch requested mid-turn while ON: applied at the next accepted pre-step (no off/activate churn). */
    private readonly pendingCombo;
    /**
     * Sessions whose loop already auto-resumed once after a review-round reply
     * that was neither a handoff nor a delivery. One resume per turn: if the
     * resumed round still ends silently, that is the user's call, not a ping-pong.
     * Cleared by a user message (`flushPendingUserRole`) and by `off()`.
     */
    private readonly autoResumedOnce;
    /**
     * Sessions already sent back for writing questions into the reply body.
     * One interception per turn, for the same reason: the second violation is
     * reported instead of looping.
     */
    private readonly resumedForQuestions;
    /** Latest async/hook error queued to surface at the next step boundary. */
    private readonly pendingErrors;
    /** Last error surfaced into a session, preventing identical per-step notice spam. */
    private readonly lastReportedErrors;
    /**
     * User-turn planner transition captured in `agent/pre-step` (`atStepStart`),
     * deferred until `user/message` lands on the session log so the Planner
     * timeline card is anchored after the user prompt rather than above it.
     */
    private readonly pendingUserRole;
    /**
     * Cached `isDecisionConfigured` per backend name. Each probe may fork a
     * `security` process, so `/orchestrator status` must not re-run it every
     * time; a missing key is cached too (with a short TTL) so a locked keychain
     * costs one probe per window instead of one per status call.
     */
    private readonly decisionKeyCache;
    /** The decision layer's runtime facade, built once and reused by every call site. */
    private decisionCallerInstance;
    /** Which override combination the cached caller was built with (see `caller()`). */
    private decisionCallerStamp;
    /**
     * Session → the id of the user message already classified. A user turn can be
     * presented to `agent/pre-step` more than once (resume, re-entry); the same
     * message must not be billed and injected twice.
     */
    private readonly classifiedId;
    /**
     * Session → the id of the user message the goal site already asked about.
     * Same hazard as `classifiedId`: the host can present one step more than once
     * (resume, re-entry), and the goal question is billed per call, so a
     * re-presented first pass must not pay twice.
     */
    private readonly goalAskedId;
    /** True when `decisionStyle` changed and has not yet been emitted via a tail notice. */
    private readonly dirtyDecisionStyle;
    /** Last `goalActive` boolean communicated to the planner via a tail notice. */
    private readonly lastNotifiedGoalActive;
    /**
     * A user Stop (`agent.cancel({kind:'user'})`) aborts the turn without ever
     * reaching `agent/turn-stopping`, so the role state stays frozen. Capture the
     * pre-abort role/plan here on `turn/end` so the next non-user-driven step
     * (goal round / steering / any continuation) can restore it. A real new
     * `source.kind==='user'` message wins and discards the marker. One-shot:
     * consumed by the first matching step, never re-armed — no ping-pong.
     */
    private readonly pendingAbortResume;
    /** One append-only file. Constructed once per plugin instance, with a live warn logger. */
    private readonly decisionLog;
    /** Outcome key → session, registered before a call and deleted by the hook. */
    private readonly outcomeSessions;
    /** Session → site → the one still-uncompared decision for this turn. */
    private readonly telemetryPending;
    /** Tool names observed in the current planner step, per session. Weak, no leaks. */
    private readonly plannerTools;
    /** The exact `cd` target the user approved through ask_user_question (per session). */
    private readonly cdApproved;
    /** The `cd` target awaiting the user's approval, matched by the ask question text. */
    private readonly pendingCdPath;
    /**
     * Decision style per activation (plan-execution gate): which categories of
     * decisions need the user's sign-off, asked once at the activation's
     * goal-setting moment (the `create_goal` entry) — before the planner writes
     * the first plan; a session that never sets a goal is asked before its first
     * plan commits at the handoff. Plugin-memory only — a WeakMap keyed by the
     * live Session, so it dies with the session and is never persisted; `off()`
     * clears it too, so a fresh activation (a new loop) asks again. Written by
     * the first-ask panel, the no-response degrade, the host's late
     * `user-question-reply` channel, and the planner's `decision-style` re-ask
     * (overwrite).
     */
    private readonly decisionStyle;
    /**
     * The first-ask panel's unattended deadline in ms. Production default is
     * `DECISION_STYLE_ASK_TIMEOUT_MS` (5 minutes); tests overwrite this seam
     * with a short value to exercise the timeout branch for real.
     */
    private decisionStyleAskDeadlineMs;
    /**
     * Transport override for the decision layer. Undefined in production (the
     * host's global fetch, which honours the host proxy policy); tests assign a
     * fake so no assertion ever reaches a network.
     */
    protected decisionFetchImpl: typeof fetch | undefined;
    /**
     * Key override for the decision layer. Undefined in production (the env →
     * credentials-ref → keychain chain resolves it); tests assign a value so no
     * assertion touches a real keychain or credentials service.
     */
    protected decisionApiKeyOverride: string | undefined;
    constructor(ctx: Context, config?: OrchestratorConfig);
    private hasLegacyVirtualEffort;
    /**
     * Keep the virtual route selected: it is the loop's badge and the adapter's entry.
     * Without a recorded combo, preserve the current virtual selection: the session
     * log is authoritative across a restart, and rewriting `orchestrator-<name>` to
     * the default here would bypass the adapter's explicit failure for a missing combo.
     */
    private ensureVirtual;
    private recordFailure;
    private flushFailure;
    /**
     * Configuration of the combination this session activated. Named combos are
     * global; the workspace layer only applies to the default combination.
     * Falls back to the current virtual selection, then the default.
     */
    private values;
    /**
     * The session's effective `askStyle`: workspace override → global, already
     * folded by `resolveValues`. `''` means neither layer configured it, which
     * is what lets the one-time panel run.
     *
     * Read through `this.values()` rather than the raw config so the workspace
     * layer applies exactly as it does for routes and limits.
     */
    private askStyleOf;
    /**
     * Write one answered ask style to the GLOBAL layer.
     *
     * Best-effort by design: the session style is already recorded in memory, so
     * a refused or unavailable write only means the NEXT session asks again —
     * never that this one loses its answer.
     */
    private persistAskStyle;
    /**
     * The decision line `/orchestrator status` appends. The key probe runs only
     * while the master switch is on, and its answer is cached per backend so two
     * status calls in a row cost one `security` fork at most.
     */
    private decisionStatus;
    /** Cached key probe. A miss is cached for 60s so a locked keychain is not re-forked per status call. */
    private decisionKeyOk;
    /**
     * Key sources for the decision layer. The credentials service is optional
     * (absent outside a dsh profile), so it is resolved lazily and a missing
     * service simply drops that leg from the chain.
     */
    private decisionKeyDeps;
    /** Resolve one dsh credentials-service ref to its value; '' when no service or no entry. */
    private resolveCredentialRef;
    /**
     * The decision caller for this plugin instance (built lazily: it reads volatile config per call).
     *
     * Rebuilt when a test override changes, so assigning `decisionFetchImpl` or
     * `decisionApiKeyOverride` after the first call takes effect instead of
     * silently reusing a caller wired to the old deps.
     */
    private caller;
    /** Synchronous, fail-open compare writer. */
    private writeCompare;
    /** Synchronous, fail-open telemetry hook called by the caller after each attempt. */
    private recordDecisionOutcome;
    private compareOnPlannerStop;
    /** `decisionKeyOk` by backend *name*, for the caller's cache-shaped hook. */
    private decisionKeyOkCached;
    /**
     * Classify the incoming user turn, if the call site is armed.
     *
     * One classification per user message: `seq` comes from the newest message
     * the host handed us, and a re-entered pre-step for the same message must
     * neither re-bill the model nor inject a second notice. Any failure — off,
     * no key, timeout, HTTP — returns `decision` unchanged, which is exactly the
     * behaviour the plugin had before the layer existed.
     */
    private classifyInput;
    /**
     * Screen the executor's report with the decision layer.
     *
     * Returns `{ gated: true }` only when the gate may close the round, which
     * requires ALL of: the master switch and the review site on; an executor
     * hand-back with a plan (`state.role === 'executor'`, `plan !== null`); the
     * `gate` mode; a verdict of `accept`; and confidence at or above the
     * threshold. Anything else returns `{ gated: false }`, and the caller's
     * control flow is byte-identical to the pre-decision-layer behaviour.
     *
     * In `hint` mode an ok verdict is stashed for the next planner prompt instead
     * (the planner's own text is NOT the report, so this is the only point in the
     * turn where a verdict about the report can be formed).
     */
    /**
     * The review site's synchronous precondition — whether a screening call is
     * even possible for this state. Kept separate from `screenReview` so the
     * turn-stopping listener can skip the `await` entirely when the layer is off:
     * an `async` listener that awaits unconditionally would resume in a microtask
     * even with nothing to do, which changes the timing existing callers rely on.
     */
    private reviewSiteArmed;
    private screenReview;
    /**
     * Pre-warm the goal hint for a first-pass planner turn.
     *
     * The host assembles the system prompt *before* `agent/pre-step`, so a hint
     * produced here cannot ride the prompt section — it is injected into the
     * step's messages instead (see the `withNotice` call in the pre-step
     * handler). Only a first pass (`plan === null`) asks: a review round is
     * judging an existing plan, and the "does this need a goal" question was
     * already answered when that plan was written. Nothing here creates or
     * updates a goal — a goal needs the user's confirmation, and `create_goal` is
     * the planner's call alone.
     */
    private warmGoalHint;
    /** The role routes a resolved configuration points at; recorded with every transition. */
    private routesOf;
    protected [Service.init](): Promise<void>;
    /**
     * Restore the plugin-owned model-config snapshot on boot, but only when the
     * live patch is completely unconfigured. A snapshot that cannot be located
     * or parsed is ignored; nothing ever overwrites an existing configuration.
     */
    private restoreSnapshot;
    /** Persist model config on every settings change; identical content is not rewritten. */
    private watchConfigForSnapshot;
    /**
     * `/orchestrator config` (ticket 010): two ask_user_question panels, then
     * one `settings.mutate` into this entry's config section. Without a UI
     * that provides `userQuestions` the wizard explains and changes nothing.
     */
    private wizard;
    /**
     * Current session goal as far as the loop cares about it, or `undefined`
     * when there is no goal (or the goal service / agent is unavailable).
     *
     * Both fields matter and they answer different questions:
     * - `phase` is durable. Only `'active'` is unfinished work; `paused` /
     *   `blocked` / `complete` are human or budget decisions.
     * - `activation` is process-local ("may this process continue it?"), never
     *   persisted. `dsh-goal`'s `disarm()` drops it without touching `phase`
     *   (e.g. when a lifecycle driver unloads), so an `active` goal can be
     *   `disarmed` and then **nobody** continues it automatically.
     *
     * The continuation owner follows from the pair: `active` + `armed` belongs to
     * the dsh `goal-round-driver`, which continues on `agent/status → idle` via
     * `agent.followup()`. Everything else falls back to this plugin's own
     * `turn-stopping` stop guard, which uses `agent.steer()`. See
     * docs/notes/goal-driver-handoff.md.
     *
     * `activation` is optional on the return type because a missing value is not
     * a runtime case for the shipped dependency (`GoalView.activation` is
     * required there) — it only appears in a pre-activation goal service or a
     * test stub. Callers treat it as "not armed", which is the safe reading.
     *
     * `ctx.goals.get()` requires the registry's exact live agent, so this is
     * called from a hook that already holds one, and any failure degrades to
     * "no goal" rather than breaking the turn stop.
     */
    private goalViewOf;
    /** Current role state of a session (projection fold). */
    state(session: Session): RoleUnitState;
    /**
     * The user closed the loop in this session (an `off` role record in the
     * projection history) and has not asked to re-open it. A fresh session has an
     * empty history — its initial `reason` is also `off`, so history, not reason,
     * is the signal. A pending activation (`/orchestrator on` mid-turn or a
     * toggle check) wins over the recorded close.
     */
    private userClosed;
    /**
     * Whether the decision layer belongs to this session at all.
     *
     * The layer is part of the orchestrator loop, not a global service: an
     * ordinary conversation (the user's currently selected model is a real model,
     * not the `dsh-orchestrator` virtual route) must never be billed by jev or
     * shown a classification / goal notice. "On" means the current selection is
     * the virtual route, or an activation is queued (`/orchestrator on` or the
     * model-menu toggle). `userClosed` keeps an explicitly closed session quiet
     * even while the virtual route is still selected.
     *
     * This is deliberately a selection-based test, not `state.role !== null`:
     * the role projection can still be `planner` on the step where the user picks
     * a real model (the loop closes in `atStepStart`, which runs AFTER the
     * decision hooks), and the model menu is the user-visible switch.
     */
    private decisionLayerActive;
    /** Append a role transition; counters reset with the event. */
    /**
     * The session's sandbox mode from the host's sandboxPolicy service (a host
     * service, not a peer dep — reached through a narrow structured lookup, no
     * new dependency). A missing or failing service (or an unknown mode) yields
     * undefined; each caller degrades on its own terms.
     */
    private sandboxModeOf;
    /**
     * The planner's working_directory context: the session's sandbox mode, plus
     * any `cd` target the user already approved. Missing service = restricted.
     */
    private plannerCdContext;
    /**
     * The session's committed working directory — the base the planner's on-disk
     * record is written under. Resolved the same way the loop's `cd` rules are:
     * the host's workingDirectory service, whose `get` reads the committed
     * projection without I/O, so a planner-approved `cd` is honoured. A missing
     * service or a session without a cwd yields undefined and the artifact is
     * simply not written — there is no workspace to anchor it to.
     */
    private plannerStoreCwd;
    /**
     * Decision style (plan-execution gate).
     *
     * Resolution order, since 1.3.0:
     * 1. the session's CONFIG — `workspaces[cwd].askStyle` then the global
     *    `askStyle`, both already folded by `resolveValues`. A configured value
     *    is recorded as the session style and **no panel is shown**;
     * 2. only when neither layer is configured, the one-time multi-select panel.
     *    A real answer is written back to the GLOBAL `askStyle` (the user chose
     *    this), so every later session — and every other workspace — resolves
     *    from config and never asks again.
     *
     * Degrade classes (deliberately distinct, see `styleFromFirstAsk`) — they
     * apply to the panel path only, and never write config:
     * - EXTERNAL STOP (the host's `signal` aborted, e.g. the user pressed Stop):
     *   the panel outcome is discarded — nothing is recorded (a later moment may
     *   still ask) and the caller must YIELD (`true` return): no unanswered
     *   degrade, no forced goal, no forced handoff.
     * - TIMEOUT / no UI / thrown error (the ask never produced a real answer):
     *   record the unanswered style (`answered: false`, every category
     *   agent-decided) and let the caller continue (`false` return). The config
     *   stays empty, so a later session may ask again.
     * - The panel really returned: an explicit response — even an empty or
     *   skipped selection folds to `answered: true`.
     *
     * At most one panel per session: any recorded style (answered, configured or
     * degraded) short-circuits the ask; the planner's `decision-style` re-ask and
     * the host's late `user-question-reply` channel are the only overwrite paths
     * (both session-only — an explicit re-ask must not rewrite the saved config).
     *
     * @returns `true` when the caller must yield because the host aborted
     *   (external stop); `false` when a style is recorded and the flow continues.
     */
    private askDecisionStyleOnce;
    /**
     * The store directory bound to the session's CURRENT plan, and the sessions
     * already warned once that a read-only sandbox disables the store.
     */
    private readonly plannerPlanDirs;
    private readonly plannerStoreWarned;
    /**
     * A read-only sandbox cannot persist anything: skip the store write and warn
     * once per session (the loop itself is never interrupted). Every other mode
     * — and a missing sandboxPolicy service — writes as usual.
     */
    private plannerStoreBlocked;
    /**
     * The store directory of the session's current plan, bound in process
     * memory. A NEW plan (its first handoff) resolves the persist root once
     * (workingDirectory service → session.header.cwd fallback) and claims the
     * next `<seq>` subdirectory; the same plan's later handoffs, re-plans and
     * reviews reuse the binding, so a mid-plan `cd` cannot split one plan's
     * files across working directories. The binding is not persisted: after a
     * restart it is gone and the next persist re-resolves, so a plan continued
     * across a restart continues in a fresh `<seq>` directory (known, accepted
     * gap — the numbering itself stays restart-safe via the readdir scan).
     */
    private plannerPlanDirOf;
    /** One best-effort artifact write; a filesystem failure is a warn, never a throw. */
    private writePlannerFile;
    /**
     * Persist a handoff's artifacts under the plan's store directory
     * (`<cwd>/.orchestrator/planner/<sanitized session id>/<seq>/`): the plan
     * exactly as handed off (`plan-<round>.md`) and, on a send-back, the review
     * conclusion that produced it (`review-<round>.md`, the round the notes
     * judged). A send-back without `notes` still writes the file — the planner's
     * last step text (captured before the transition cleared it) stands in, then
     * '(empty)'. A handoff at round 0 IS a new plan's first handoff (a role
     * reset zeroes the round only when the plan was cleared): it binds a fresh
     * `<seq>` directory; every later round of that plan reuses it, including
     * the Guard-2 automatic resume handoff. Best-effort and fail-open: the
     * handoff itself never notices.
     */
    private persistHandoffStore;
    /**
     * Persist the planner's closing review conclusion as `review-<round>.md`.
     * `content` is the full untruncated text — the file is the record, not a
     * card, so it keeps what `formatSummary` would cut for display.
     */
    private persistReviewStore;
    private transition;
    /**
     * Whether the planner's tools are visible to `agent`'s next step. This is
     * the former `when` predicate of `ctx.tools.register()`, unchanged: the
     * loop is active as planner, the virtual route is selected (the toggle just
     * landed and activation follows), or `/orchestrator on` is queued — and
     * only for a top-level session (a subagent never drives the loop). The
     * executor role alone does not hide them: the virtual route stays selected
     * through the executor phase, so the route arm still admits both (as the
     * 1.4.1 `when` did) and `orchestrator_handoff` refuses in its own body.
     */
    private plannerToolVisible;
    /**
     * Re-evaluate {@link plannerToolVisible} for one Agent and add or withdraw
     * the planner's tools accordingly (the dsh 0.3.0 per-Agent tool seam).
     * `set()` throws on a name the registry does not hold, so a registration
     * that failed to load would surface here instead of hiding silently.
     */
    private syncPlannerTools;
    /**
     * Write one ask lifecycle record. Best-effort: a failed write never fails the
     * ask itself (same posture as the planner store). `ignorable: true` keeps old
     * readers able to skip it. The projection folds it into `activeCard.asks`.
     */
    private recordAsk;
    private hasOpenTurn;
    /** Flush a deferred user-turn planner transition after `user/message` commits. */
    private flushPendingUserRole;
    /** True when the current selection/config has distinct, complete planner + executor routes and is enabled. */
    private canActivate;
    private setDecisionStyle;
    /** Render the tail planner state notice from the committed projection state and sync tracking flags. */
    private buildPlannerNotice;
    /** All step-boundary rules (004 v2 decision table), in order. */
    private atStepStart;
    /**
     * Proxy-inject user-only (`disable-model-invocation: true`) skills for the
     * planner when mentioned in user/steering prose or listed in `plannerSkills`,
     * plus the proof gate skill when the plan demands proof (planner review and
     * every executor step).
     */
    private injectSkills;
    /**
     * Activation from the shim (virtual route selected) or `/orchestrator on`.
     * `restore` overrides the replaced-selection snapshot: the instant path sees
     * the virtual route already committed, so the caller passes the previous
     * selection it captured before the append landed.
     */
    private activate;
    /**
     * Switch the active combination without leaving the loop: keep the current
     * role and the original restore selection, only re-resolve routes + badge.
     * No `off`/`activate` pair is appended, so the loop's counters and the
     * model-menu toggle's restore target survive the switch.
     */
    private switchCombo;
    /**
     * Hand the session back to the real model the loop replaced, when there is
     * one and the virtual route is still selected. Shared by `off()` and the
     * already-closed branch of `/orchestrator off` so the two paths cannot drift.
     */
    private restoreSelection;
    /**
     * Leave the loop and hand the session back to its real model. `restore` is
     * the selection the loop replaced at activation; re-selecting it ends the
     * virtual route so the badge, the adapter and the tool gates all return to
     * the ordinary model. A legacy session without a restore snapshot (or one
     * whose restore is virtual) just writes the `off` role: the virtual route
     * stays selected and the adapter serves it through the global planner route.
     * `agent` is optional only for the `session/event` path where the host has
     * not registered the agent yet; a later `/orchestrator off` (or the toggle)
     * still hands the model back from the retained `restore` snapshot.
     */
    private off;
    /**
     * Instant application of a `model/selection` append (the model-menu toggle
     * and the picker both commit through it): activation must not wait for the
     * user's next message, and any selection away from the virtual route (even
     * back to the planner route, which is also the toggle's restore target) must
     * end the loop.
     */
    private atSelectionChanged;
    /** `/orchestrator on|off|status|config`; `config` opens the ticket-010 wizard. */
    private command;
}
/** Trim and cap the planner's final reply for the completion card. */
export declare function formatSummary(raw: string): string | undefined;
