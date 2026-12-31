/**
 * Decision-model backend table.
 *
 * A *decision model* answers typed questions (choice / score / noul) about a
 * state instead of generating text — Jev (TypeSafe System One) is the
 * reference shape, and `gemini-decision-1` speaks the same contract on
 * Google's endpoint. This module only holds the per-backend constants; the
 * transport (./transport.ts) and key resolution (./key.ts) read from here so
 * an endpoint or model id is never spelled twice.
 *
 * Model ids are PINNED versioned ids, never aliases (`jev-latest` and friends
 * move silently on every vendor release, which invalidates thresholds and eval
 * numbers without a deliberate upgrade). `decisionModel: ''` means "the
 * backend's own default at call time", which is this table's `defaultModel`.
 *
 * Two backends ship:
 *
 * - `native` — TypeSafe's hosted System One, billed per input token.
 * - `go`     — OpenCode's Go gateway, which serves both the pinned Jev 1.14
 *              and Google's `gemini-decision-1`. Decision requests need no
 *              `x-opencode-session` header (Go docs, "Decision and embedding
 *              requests"), and they are billed at list price with no Go
 *              discount.
 *
 * `zen` is the free OpenCode tier. It stays declared (endpoint and default
 * model are known) but reserved: resolving it throws, so a config typo cannot
 * quietly start billing a different account.
 *
 * @module decision/backends
 */
/** Wire protocol family. `systemone` is the only family shipping today. */
export type DecisionFamily = 'systemone';
/** One backend's constants. */
export interface DecisionBackend {
    name: DecisionBackendName;
    family: DecisionFamily;
    endpoint: string;
    /** Pinned model id used when `decisionModel` is empty. */
    defaultModel: string;
    /** Environment variable holding the key ('' = no env leg). */
    keyEnv: string;
    /** macOS Keychain service consulted after env and the credentials ref. */
    keychainService: string;
    /**
     * Whether the keychain leg is part of the default chain. `false` limits the
     * backend to env + the credentials ref, so a stale keychain entry in a
     * shared login keychain can never silently answer for a paid backend.
     */
    keychainByDefault: boolean;
    /**
     * dsh credentials-service ref (`ctx.get('credentials').resolve(ref)`) that
     * carries this backend's key. '' = no credentials leg.
     */
    credentialRef: string;
    /** Declared but not usable yet; `resolveBackend` throws for it. */
    reserved?: true;
}
export type DecisionBackendName = 'native' | 'go' | 'zen';
export declare const DECISION_BACKENDS: Readonly<Record<DecisionBackendName, DecisionBackend>>;
/** The backend a config name resolves to; anything unknown falls back to `native`. */
export declare function resolveBackend(name: string | undefined): DecisionBackend;
/** The model id a config may pin. Kept in lockstep with the schema in `config.ts`. */
export declare const DECISION_MODELS: readonly ["", "jev-1.13.0", "jev-1.14", "gemini-decision-1"];
export type DecisionModel = (typeof DECISION_MODELS)[number];
/** The one pin that only the Go gateway serves (it selects the Gemini wire shape). */
export declare const GEMINI_DECISION_MODEL = "gemini-decision-1";
/**
 * The model id a call uses: the configured pin, else the backend's default.
 *
 * Throws when the pin does not belong to the backend. `gemini-decision-1` is
 * served only by the Go gateway — its wire shape and `x-goog-api-key` header
 * are gateway-specific, so asking `native` for it would post the TypeSafe key
 * to `api.typesafe.ai` under a header that gateway never reads, and then fail
 * open on every call with nothing in the status line to say why. Rejecting the
 * pair up front turns a silent misroute into `failed/backend`, which the
 * caller already handles as a skipped (never-sent) attempt.
 */
export declare function modelFor(backend: DecisionBackend, configured: string | undefined): string;
