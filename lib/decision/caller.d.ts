/**
 * The decision layer's single runtime entry point.
 *
 * Everything that can go wrong with a decision call is a *reason to do nothing*
 * in this plugin: the layer is advisory, so a disabled call site, a missing key,
 * a timeout, an HTTP error, or a response the strict validator rejects all
 * resolve the same way — `{ kind: 'failed' | 'off' }` and the call site keeps
 * its pre-existing behaviour. That is why this module never throws: a throwing
 * background seam would turn "the decision model is down" into "the orchestrator
 * loop is down", which is exactly backwards.
 *
 * Three call sites share it (`classify`, `review`, `goal`), each gated by its
 * own config switch, so one site can be evaluated in isolation. The counters it
 * keeps are the only observability the layer has by default: they feed the
 * `decision:` status line and the settings tab, and nothing else.
 *
 * @module decision/caller
 */
import { JevError, JevInvalidResponseError, type JevAnswers } from '@aiwayds/dsh-jev-core';
import type { DecisionKeyDeps } from './key.js';
/** Which call site a result came from. */
export type DecisionSite = 'classify' | 'review' | 'goal';
/** The longest state text sent to a model. Jev's own allowance is 64k total; this is a plugin-side budget. */
export declare const STATE_MAX_CHARS = 12000;
/** Per-call outcome. `off` and `failed` are both "keep your existing behaviour". */
export type DecisionResult = {
    kind: 'off';
} | {
    kind: 'failed';
    code: string;
    message: string;
} | {
    kind: 'ok';
    site: DecisionSite;
    answers: JevAnswers;
    /** Confidence of the primary answer, in [0, 1]; undefined when the model gave none. */
    confidence: number | undefined;
    latencyMs: number;
    model: string;
    /** True when the state was cut before sending. */
    truncated: boolean;
};
/**
 * A completed call result, flattened for telemetry. `site` and `messageId`
 * are supplied by the caller because a bare `DecisionResult` does not carry
 * them on the off/failed branches.
 */
export interface DecisionOutcome {
    site: DecisionSite;
    kind: DecisionResult['kind'];
    code?: string;
    primary?: string | number;
    confidence?: number;
    latencyMs?: number;
    model?: string;
    truncated?: boolean;
    messageId?: string;
}
/** Telemetry hook. Must never affect the result: exceptions are swallowed by `run`. */
export type DecisionResultHook = (outcome: DecisionOutcome) => void;
/**
 * Process-lifetime call accounting for the status line and the settings tab.
 *
 * The three counters are nested, not disjoint: `failures ⊆ calls`, and
 * `skipped` sits outside both because no request was ever made.
 *
 * - `calls` — requests that actually reached the transport. A call that is
 *   cancelled mid-flight still counts: the wire exchange happened and the
 *   provider may bill it, so rolling the counter back would under-report spend.
 * - `failures` — the subset of `calls` that ended in a real failure (HTTP
 *   error, timeout, invalid response, unknown transport error). A cancelled
 *   step is NOT a failure: nothing is wrong with the layer.
 * - `skipped` — attempts that never reached the transport (no API key, a
 *   reserved/unknown backend). Keeping these out of `failures` is what makes
 *   `failures ⊆ calls` hold, so the status line never reads `calls=0 fail=2`.
 * - `bySite` — per-site share of `calls`.
 */
export interface DecisionStats {
    calls: number;
    failures: number;
    skipped: number;
    bySite: Record<DecisionSite, number>;
}
/** What the caller needs from the plugin: config refs plus injectables. */
export interface DecisionCallerDeps {
    config: {
        decisionEnabled: {
            get(): boolean;
        };
        decisionClassify: {
            get(): boolean;
        };
        decisionReview: {
            get(): boolean;
        };
        decisionGoal: {
            get(): boolean;
        };
        decisionBackend: {
            get(): string;
        };
        decisionModel: {
            get(): string;
        };
        decisionTimeoutMs: {
            get(): number;
        };
    };
    keyDeps: DecisionKeyDeps;
    /** Injectable for tests; the host's global fetch otherwise (it honours the host proxy policy). */
    fetchImpl?: typeof fetch;
    /** Clock, injectable so latency assertions are stable. */
    now?: () => number;
    /** Pre-resolved key check. The plugin caches this; a bare caller probes each time. */
    keyOk?: (backendName: string) => Promise<boolean>;
    /**
     * Resolved key for a backend. Passed in by the plugin so the key probe it
     * already caches is the same one the call uses; without it the caller
     * resolves the key itself (one extra credentials/keychain read per call).
     */
    apiKey?: (backendName: string) => Promise<string>;
    /** Optional telemetry sink; absent means zero behaviour change. */
    onResult?: DecisionResultHook;
}
/** The runtime facade the three call sites use. */
export interface DecisionCaller {
    classify(text: string, signal?: AbortSignal, messageId?: string): Promise<DecisionResult>;
    review(report: string, plan: string | null, signal?: AbortSignal, messageId?: string): Promise<DecisionResult>;
    goal(context: string, signal?: AbortSignal, messageId?: string): Promise<DecisionResult>;
    /** A notice for a classification result, or undefined when there is nothing to inject. */
    classifyNotice(result: DecisionResult): string | undefined;
    /** A review hint for a result, or undefined. */
    reviewHint(result: DecisionResult): string | undefined;
    /** A goal hint for a result, or undefined. */
    goalHint(result: DecisionResult): string | undefined;
    getStats(): DecisionStats;
}
/** Cut `text` to the state budget and say whether it was cut. */
export declare function truncateState(text: string): {
    text: string;
    truncated: boolean;
};
/** The confidence of a site's primary answer: a choice's own confidence, or how far a noul is from a coin flip. */
export declare function confidenceOf(site: DecisionSite, answers: JevAnswers): number | undefined;
/**
 * Build the caller for one plugin instance.
 *
 * `keyOk` is passed in (wrapped) so a site's gate does not fork `security` per
 * call: the plugin owns a cache, and this module only asks it.
 */
export declare function decisionCaller(deps: DecisionCallerDeps): DecisionCaller;
/** Re-exported so call sites can narrow without importing jev-core. */
export { JevError, JevInvalidResponseError };
