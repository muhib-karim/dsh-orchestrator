/**
 * User-editable configuration for the orchestrator virtual provider.
 *
 * Every leaf field is `.volatile()`: dsh-settings projects the static schema
 * into the entry's settings form, and volatile-only edits swap the live
 * references in place (no plugin remount). Values are read through `.get()`.
 *
 * Empty provider/model/effort strings are sentinels: the actual planner and
 * executor routes are chosen on the settings page before the virtual model is
 * useful. The numeric limits are scaffolding for the future orchestration loop.
 *
 * Two layers, both persisted in the profile's cordis patch file:
 *
 * - the top-level fields are the **global** values and the first (default)
 *   combination, whose virtual model id is `orchestrator`;
 * - `combos` holds additional named combinations, exposed as virtual models
 *   `orchestrator-<name>`. A combination is just a planner/executor route pair;
 *   the enable switch and loop thresholds stay global across combinations;
 * - `workspaces` holds per-workspace overrides keyed by the session's absolute
 *   working directory, and `workspaceScoped` (default on) decides whether the
 *   overrides apply at all. They only affect the default combination.
 *
 * The loop resolves one combination's routes plus `workspaces[cwd]` for the
 * default combination per session, so two workspaces can run the same plugin
 * with different planner/executor routes. Keeping the overrides inside this
 * entry (rather than in files of their own) is what lets the settings form stay
 * the only writer: the profile patch already is a file, and it is the one
 * document the config editor validates and reloads.
 */
import z from '@deepseek-ai/schemastery';
import type { Volatile } from '@deepseek-ai/cordis';
import type { DecisionBackendName } from './decision/backends.js';
/** How the decision layer's review verdict is used. */
export type DecisionReviewMode = 'hint' | 'gate';
/** One route: provider/model plus an optional reasoning effort ('' = model default). */
export interface RouteConfig {
    provider: Volatile<string>;
    model: Volatile<string>;
    effort: Volatile<string>;
}
/**
 * A workspace's overrides. Every field is optional and absent means "inherit
 * the global value"; a nested route merges field by field.
 */
export interface WorkspaceOverride {
    planner?: Partial<Record<'provider' | 'model' | 'effort', string>>;
    executor?: Partial<Record<'provider' | 'model' | 'effort', string>>;
    enabled?: boolean;
    executorStepCap?: number;
    toolFailThreshold?: number;
    maxReviewRounds?: number;
    /**
     * This workspace's ask style. `''` (the schema default) means "inherit the
     * global value"; the resolution order is workspace → global → ask once.
     */
    askStyle?: string;
}
/**
 * A named planner/executor route pair, exposed as `orchestrator-<name>`.
 * The whole `combos` dict is volatile, so its inner fields stay plain strings:
 * schemastery rejects a volatile leaf nested under a volatile dict.
 */
export interface ComboConfig {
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
}
/** Prefix of every non-default virtual model id. */
export declare const COMBO_PREFIX = "orchestrator-";
/** Virtual model id of the first, fixed combination (the top-level routes). */
export declare const DEFAULT_COMBO = "orchestrator";
export interface Config {
    planner: RouteConfig;
    executor: RouteConfig;
    /** Extra combinations keyed by their bare name; `orchestrator` is reserved. */
    combos: Volatile<Record<string, ComboConfig>>;
    /** Master switch; off = plugin inert (no role switching). */
    enabled: Volatile<boolean>;
    /** Every N executor steps, hand control to the planner for a progress review. */
    executorStepCap: Volatile<number>;
    /** Consecutive executor tool failures (isError or bash `[exit code: N≠0]`) before returning to the planner. */
    toolFailThreshold: Volatile<number>;
    maxReviewRounds: Volatile<number>;
    /** Apply the per-workspace overrides below; default on. */
    workspaceScoped: Volatile<boolean>;
    /** Per-workspace overrides keyed by the session's absolute working directory. */
    workspaces: Volatile<Record<string, WorkspaceOverride>>;
    /** Skill names (including `disable-model-invocation: true` user-only skills) preloaded for the planner when absent from the visible session surface. */
    plannerSkills: Volatile<string[]>;
    /** Dock quota chip master switch; off = the chip never renders and the host never queries usage endpoints. */
    quotaEnabled: Volatile<boolean>;
    /**
     * Decision-model layer (Jev / Gemini Decisions). The master switch is off by
     * default: while off the plugin makes ZERO decision calls, exactly like
     * `quotaEnabled`. Each call site below has its own switch so a site can be
     * turned on and evaluated alone.
     */
    decisionEnabled: Volatile<boolean>;
    /** Call site: classify the incoming user message (replaces the planner's self-labelled marker). */
    decisionClassify: Volatile<boolean>;
    /** Call site: pre-screen the executor's report before the planner reviews it. */
    decisionReview: Volatile<boolean>;
    /** Call site: judge goal lifecycle (needs a goal / complete / blocked). */
    decisionGoal: Volatile<boolean>;
    /** Which decision backend serves the call ('zen' is reserved and rejected at resolve time). */
    decisionBackend: Volatile<DecisionBackendName>;
    /** Pinned model id; '' = the backend's own default at call time. */
    decisionModel: Volatile<string>;
    /** Per-call total deadline. */
    decisionTimeoutMs: Volatile<number>;
    /**
     * How the review call site uses its verdict: `hint` injects it as review
     * context and the planner still decides; `gate` lets a confident verdict
     * skip the planner's review round.
     */
    decisionReviewMode: Volatile<DecisionReviewMode>;
    /** Confidence at or above which a `gate` verdict is acted on; below it the planner reviews. */
    decisionReviewThreshold: Volatile<number>;
    /** Days to keep local decision telemetry (1–30, default 7). */
    decisionLogRetentionDays: Volatile<number>;
    /**
     * Which decision categories need the user's sign-off, as one string.
     *
     * - `''` — not configured. A session in a workspace with no override falls
     *   through to the global value; when that is empty too, the loop asks the
     *   user ONCE and writes the answer to the global value.
     * - `'none'` — explicitly nothing: every category is agent-decided and the
     *   loop never asks.
     * - anything else — the category list, separated by `,` or `、`
     *   (e.g. `安全问题、需求变化`).
     *
     * A plain string rather than a union of an enum and a free list: the host's
     * generic settings form renders a closed union as a select that cannot
     * express "none + arbitrary custom categories", and a workspace override
     * has to be distinguishable from "inherit" by emptiness alone.
     */
    askStyle: Volatile<string>;
}
export declare const Config: z<Schemastery.ObjectS<NoInfer<{
    planner: z<Schemastery.ObjectS<NoInfer<{
        provider: z<string, string, "volatile-defined">;
        model: z<string, string, "volatile-defined">;
        effort: z<string, string, "volatile-defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        provider: z<string, string, "volatile-defined">;
        model: z<string, string, "volatile-defined">;
        effort: z<string, string, "volatile-defined">;
    }>>, "plain">;
    executor: z<Schemastery.ObjectS<NoInfer<{
        provider: z<string, string, "volatile-defined">;
        model: z<string, string, "volatile-defined">;
        effort: z<string, string, "volatile-defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        provider: z<string, string, "volatile-defined">;
        model: z<string, string, "volatile-defined">;
        effort: z<string, string, "volatile-defined">;
    }>>, "plain">;
    combos: z<NoInfer<import("@deepseek-ai/cosmokit").Dict<{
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
        planner: z<Schemastery.ObjectS<NoInfer<{
            provider: z<string, string, "defined">;
            model: z<string, string, "defined">;
            effort: z<string, string, "defined">;
        }>>, Schemastery.ObjectT<NoInfer<{
            provider: z<string, string, "defined">;
            model: z<string, string, "defined">;
            effort: z<string, string, "defined">;
        }>>, "plain">;
        executor: z<Schemastery.ObjectS<NoInfer<{
            provider: z<string, string, "defined">;
            model: z<string, string, "defined">;
            effort: z<string, string, "defined">;
        }>>, Schemastery.ObjectT<NoInfer<{
            provider: z<string, string, "defined">;
            model: z<string, string, "defined">;
            effort: z<string, string, "defined">;
        }>>, "plain">;
    }>>, string>>, "volatile-defined">;
    enabled: z<boolean, boolean, "volatile-defined">;
    executorStepCap: z<number, number, "volatile-defined">;
    toolFailThreshold: z<number, number, "volatile-defined">;
    maxReviewRounds: z<number, number, "volatile-defined">;
    workspaceScoped: z<boolean, boolean, "volatile-defined">;
    workspaces: z<NoInfer<import("@deepseek-ai/cosmokit").Dict<{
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
        planner: z<Schemastery.ObjectS<NoInfer<{
            provider: z<string, string, "plain">;
            model: z<string, string, "plain">;
            effort: z<string, string, "plain">;
        }>>, Schemastery.ObjectT<NoInfer<{
            provider: z<string, string, "plain">;
            model: z<string, string, "plain">;
            effort: z<string, string, "plain">;
        }>>, "plain">;
        executor: z<Schemastery.ObjectS<NoInfer<{
            provider: z<string, string, "plain">;
            model: z<string, string, "plain">;
            effort: z<string, string, "plain">;
        }>>, Schemastery.ObjectT<NoInfer<{
            provider: z<string, string, "plain">;
            model: z<string, string, "plain">;
            effort: z<string, string, "plain">;
        }>>, "plain">;
        enabled: z<boolean, boolean, "plain">;
        executorStepCap: z<number, number, "plain">;
        toolFailThreshold: z<number, number, "plain">;
        maxReviewRounds: z<number, number, "plain">;
        askStyle: z<string, string, "defined">;
    }>>, string>>, "volatile-defined">;
    plannerSkills: z<NoInfer<string[]>, NoInfer<string[]>, "volatile-defined">;
    quotaEnabled: z<boolean, boolean, "volatile-defined">;
    decisionEnabled: z<boolean, boolean, "volatile-defined">;
    decisionClassify: z<boolean, boolean, "volatile-defined">;
    decisionReview: z<boolean, boolean, "volatile-defined">;
    decisionGoal: z<boolean, boolean, "volatile-defined">;
    decisionBackend: z<"native" | "go", "native" | "go", "volatile-defined">;
    decisionModel: z<"" | "jev-1.13.0" | "jev-1.14" | "gemini-decision-1", "" | "jev-1.13.0" | "jev-1.14" | "gemini-decision-1", "volatile-defined">;
    decisionTimeoutMs: z<number, number, "volatile-defined">;
    decisionReviewMode: z<"hint" | "gate", "hint" | "gate", "volatile-defined">;
    decisionReviewThreshold: z<number, number, "volatile-defined">;
    decisionLogRetentionDays: z<number, number, "volatile-defined">;
    askStyle: z<string, string, "volatile-defined">;
}>>, Schemastery.ObjectT<NoInfer<{
    planner: z<Schemastery.ObjectS<NoInfer<{
        provider: z<string, string, "volatile-defined">;
        model: z<string, string, "volatile-defined">;
        effort: z<string, string, "volatile-defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        provider: z<string, string, "volatile-defined">;
        model: z<string, string, "volatile-defined">;
        effort: z<string, string, "volatile-defined">;
    }>>, "plain">;
    executor: z<Schemastery.ObjectS<NoInfer<{
        provider: z<string, string, "volatile-defined">;
        model: z<string, string, "volatile-defined">;
        effort: z<string, string, "volatile-defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        provider: z<string, string, "volatile-defined">;
        model: z<string, string, "volatile-defined">;
        effort: z<string, string, "volatile-defined">;
    }>>, "plain">;
    combos: z<NoInfer<import("@deepseek-ai/cosmokit").Dict<{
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
        planner: z<Schemastery.ObjectS<NoInfer<{
            provider: z<string, string, "defined">;
            model: z<string, string, "defined">;
            effort: z<string, string, "defined">;
        }>>, Schemastery.ObjectT<NoInfer<{
            provider: z<string, string, "defined">;
            model: z<string, string, "defined">;
            effort: z<string, string, "defined">;
        }>>, "plain">;
        executor: z<Schemastery.ObjectS<NoInfer<{
            provider: z<string, string, "defined">;
            model: z<string, string, "defined">;
            effort: z<string, string, "defined">;
        }>>, Schemastery.ObjectT<NoInfer<{
            provider: z<string, string, "defined">;
            model: z<string, string, "defined">;
            effort: z<string, string, "defined">;
        }>>, "plain">;
    }>>, string>>, "volatile-defined">;
    enabled: z<boolean, boolean, "volatile-defined">;
    executorStepCap: z<number, number, "volatile-defined">;
    toolFailThreshold: z<number, number, "volatile-defined">;
    maxReviewRounds: z<number, number, "volatile-defined">;
    workspaceScoped: z<boolean, boolean, "volatile-defined">;
    workspaces: z<NoInfer<import("@deepseek-ai/cosmokit").Dict<{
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
        planner: z<Schemastery.ObjectS<NoInfer<{
            provider: z<string, string, "plain">;
            model: z<string, string, "plain">;
            effort: z<string, string, "plain">;
        }>>, Schemastery.ObjectT<NoInfer<{
            provider: z<string, string, "plain">;
            model: z<string, string, "plain">;
            effort: z<string, string, "plain">;
        }>>, "plain">;
        executor: z<Schemastery.ObjectS<NoInfer<{
            provider: z<string, string, "plain">;
            model: z<string, string, "plain">;
            effort: z<string, string, "plain">;
        }>>, Schemastery.ObjectT<NoInfer<{
            provider: z<string, string, "plain">;
            model: z<string, string, "plain">;
            effort: z<string, string, "plain">;
        }>>, "plain">;
        enabled: z<boolean, boolean, "plain">;
        executorStepCap: z<number, number, "plain">;
        toolFailThreshold: z<number, number, "plain">;
        maxReviewRounds: z<number, number, "plain">;
        askStyle: z<string, string, "defined">;
    }>>, string>>, "volatile-defined">;
    plannerSkills: z<NoInfer<string[]>, NoInfer<string[]>, "volatile-defined">;
    quotaEnabled: z<boolean, boolean, "volatile-defined">;
    decisionEnabled: z<boolean, boolean, "volatile-defined">;
    decisionClassify: z<boolean, boolean, "volatile-defined">;
    decisionReview: z<boolean, boolean, "volatile-defined">;
    decisionGoal: z<boolean, boolean, "volatile-defined">;
    decisionBackend: z<"native" | "go", "native" | "go", "volatile-defined">;
    decisionModel: z<"" | "jev-1.13.0" | "jev-1.14" | "gemini-decision-1", "" | "jev-1.13.0" | "jev-1.14" | "gemini-decision-1", "volatile-defined">;
    decisionTimeoutMs: z<number, number, "volatile-defined">;
    decisionReviewMode: z<"hint" | "gate", "hint" | "gate", "volatile-defined">;
    decisionReviewThreshold: z<number, number, "volatile-defined">;
    decisionLogRetentionDays: z<number, number, "volatile-defined">;
    askStyle: z<string, string, "volatile-defined">;
}>>, "plain">;
