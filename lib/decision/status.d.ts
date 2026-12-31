/**
 * The `/orchestrator status` decision line, as a pure function.
 *
 * Extracted so the wording is unit-testable without booting a session: the
 * host harness gives a command handler a live `Agent`, and the only thing
 * worth asserting here is the text. The index composes it with
 * `isDecisionConfigured()`, whose answer is cached per plugin instance (a
 * `security` fork+exec per status call would be silly).
 *
 * @module decision/status
 */
import { type DecisionBackend } from './backends.js';
/** Everything the status line renders, already resolved. */
export interface DecisionStatusView {
    enabled: boolean;
    /** Backend name (`native` | `go`). */
    backend: string;
    /** The model id actually in effect (configured pin, else the backend default). */
    model: string;
    classify: boolean;
    review: boolean;
    goal: boolean;
    /** Whether the backend's key chain resolves. Only meaningful when enabled. */
    keyOk: boolean;
    /** Decision calls made since process start (all sites). */
    calls?: number;
    /** The subset of `calls` that failed (off/skipped do not count as failures). */
    failures?: number;
    /** Attempts that never reached the transport (no key, reserved backend). */
    skipped?: number;
}
/**
 * Render the decision line.
 *
 * - master switch off → `decision: off` (no key probe was run).
 * - on → `decision: on (<backend>/<model>, classify=… review=… goal=…, key=ok|missing)`.
 */
export declare function decisionStatusText(view: DecisionStatusView): string;
/** How long a *miss* is cached before the key probe runs again. */
export declare const DECISION_KEY_MISS_TTL_MS = 60000;
/** The route a status line reports: what was configured, and what it resolved to. */
export interface DecisionRouteLabels {
    /** The resolved backend, or undefined when the config does not resolve. */
    backend: DecisionBackend | undefined;
    /** Backend as it should be displayed (`go`, or `zen ✗`). */
    backendLabel: string;
    /** Model as it should be displayed (`jev-1.14`, or `gemini-decision-1 ✗`). */
    modelLabel: string;
    /** Why the config was rejected; undefined when both halves resolved. */
    error?: string;
}
/**
 * Resolve the configured backend/model pair into display labels.
 *
 * `/orchestrator status` is usually asked for *because* something looks wrong,
 * so a bad `decisionBackend`/`decisionModel` must not take the whole report
 * down: the offending value is echoed with `✗` and the layer keeps failing open
 * (the caller re-runs these same resolvers and turns a throw into a skipped
 * attempt). Kept here rather than in `index.ts` so the wording is testable
 * without mounting a session.
 */
export declare function decisionRouteLabels(configuredBackend: string | undefined, configuredModel: string | undefined): DecisionRouteLabels;
