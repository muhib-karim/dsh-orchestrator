/**
 * The decision-model transport: one batched question set, one HTTP call.
 *
 * Two wire shapes exist behind one entry point:
 *
 * - **jev / System One** (`native`, `go` with a Jev model): the request is
 *   `{ model, state, questions }` with `authorization: Bearer <key>`, and the
 *   response is `{ model, answers: { <id>: { noul | choice+probabilities |
 *   score+probabilities } }, usage }`. This is exactly what `@aiwayds/dsh-jev-core`
 *   speaks, so it is delegated whole: `classify()` builds the body, owns the
 *   deadline, and runs the strict validator.
 * - **Gemini Decisions** (`gemini-decision-1`, served by the OpenCode Go
 *   gateway): same `questions` map, but the state travels as `input` and the
 *   key may be checked as `x-goog-api-key` (the Gemini Developer API
 *   convention) rather than a bearer token. There is no SDK here, so this
 *   module speaks the wire directly and then feeds the response through
 *   jev-core's `normalizeAnswers` — the strict single-level validator (argmax,
 *   exact key sets, sum tolerance, every question answered) is the reason the
 *   answer is trustworthy, and it is reused rather than reimplemented.
 *
 * The Gemini answer fields differ by ingress. Google's own API returns
 * `{ type: "yes_no", probability }` for a noul question (Simon Willison's
 * 2026-11 probe: https://simonwillison.net/tags/decision-models/), while the
 * OpenCode gateway normalizes decision traffic to the Jev shape. `toJevPayload`
 * below accepts both: per answer it keeps the Jev fields when present and maps
 * `probability` → `noul` otherwise. The mapping is one field, it is documented
 * at the call site, and it is covered by a test — nothing else is rewritten.
 *
 * Failures are typed and rethrown as-is (jev-core's `JevError` family):
 * deciding to fall back is the caller's policy, never the transport's.
 *
 * @module decision/transport
 */
import { JevInvalidResponseError, JevNoKeyError, JevTimeoutError, JevHttpError, type JevAnswer, type JevClassifyResult, type JevQuestions } from '@aiwayds/dsh-jev-core';
import { GEMINI_DECISION_MODEL, type DecisionBackend } from './backends.js';
/** One transport call. */
export interface DecisionCallInput {
    backend: DecisionBackend;
    /** Resolved model id (see `modelFor`). */
    model: string;
    questions: JevQuestions;
    /** The text under judgement. */
    state: string;
    apiKey: string;
    timeoutMs: number;
    signal?: AbortSignal;
    /** Injectable for tests and for routing through a proxy. */
    fetchImpl?: typeof fetch;
}
/** The model id that selects the Gemini wire shape instead of System One. */
export { GEMINI_DECISION_MODEL };
/** Call jev-core's System One client. Errors (typed) propagate untouched. */
export declare function askSystemOne(input: DecisionCallInput): Promise<JevClassifyResult>;
/**
 * Normalize one Gemini answer onto the Jev field names.
 *
 * Google's direct API names a yes/no answer `probability` and tags it
 * `type: "yes_no"`; the Jev contract calls it `noul`. `choice` and `score`
 * answers already carry the Jev field names on both ingresses, so only the
 * yes/no leg is rewritten. The unknown-but-present field is left in place —
 * `normalizeAnswers` ignores fields it does not read.
 */
declare function toJevAnswer(id: string, raw: unknown): unknown;
/** The per-answer normalizer, exported for the mapping test. */
export declare const toJevAnswerForTest: typeof toJevAnswer;
/** Map a Gemini response body onto the payload `normalizeAnswers` expects. */
export declare function toJevPayload(body: unknown, questions: JevQuestions): Record<string, unknown>;
/**
 * Ask `gemini-decision-1` through the OpenCode Go gateway.
 *
 * Both auth headers go out on purpose: the gateway authenticates with a
 * bearer token, while the Gemini Developer API convention (which this model id
 * comes from) is `x-goog-api-key`. Sending both means neither ingress can
 * reject the call for the wrong header, and a server that only reads one
 * ignores the other.
 */
export declare function askGeminiDecisions(input: DecisionCallInput): Promise<JevClassifyResult>;
/** A resolved decision route: which backend, which model, how long. */
export interface DecisionRoute {
    backend: DecisionBackend;
    model: string;
    timeoutMs: number;
}
/**
 * The one entry point call sites use: dispatch on the model id.
 *
 * `gemini-decision-1` selects the Gemini wire shape; everything else is
 * System One (`jev-1.x` on either backend).
 */
export declare function askDecision(route: DecisionRoute, input: Omit<DecisionCallInput, 'backend' | 'model' | 'timeoutMs'>): Promise<JevClassifyResult>;
/** Re-exported so callers branch on the typed failure without a second import. */
export { JevHttpError, JevInvalidResponseError, JevNoKeyError, JevTimeoutError };
export type { JevAnswer, JevClassifyResult, JevQuestions };
