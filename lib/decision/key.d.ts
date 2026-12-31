import type { DecisionBackend } from './backends.js';
/** Budget for one `security` lookup. See the module doc: a locked keychain must not park the loop. */
export declare const KEYCHAIN_TIMEOUT_MS = 3000;
/**
 * Runs `security find-generic-password …` and resolves the secret, or null for
 * "no key". Injected in tests so no unit test touches the real keychain.
 */
export type KeychainRunner = (args: readonly string[]) => Promise<string | null>;
/** Everything the resolver reads from the outside world; all injectable. */
export interface DecisionKeyDeps {
    env?: NodeJS.ProcessEnv;
    /**
     * Resolve a dsh credentials-service ref to its value. Wired to
     * `ctx.get('credentials').resolve(ref)` in the plugin; absent in bare tests.
     */
    credentialResolver?: (ref: string) => Promise<string | undefined>;
    keychainRunner?: KeychainRunner;
}
/** Drop the memoized lookups. Tests, and a long-lived process that rotated a key. */
export declare function clearDecisionKeyCache(): void;
/**
 * Resolve one backend's key, or '' when no source has one.
 *
 * Never throws: a credentials service that rejects, a keychain that is
 * locked, and a malformed ref all land on "no key" so the caller's fail-open
 * path runs. Errors are swallowed deliberately — a diagnostic here would be
 * the one place a key value could leak into a log.
 */
export declare function resolveDecisionKey(backend: DecisionBackend, deps?: DecisionKeyDeps): Promise<string>;
/** Whether the backend's chain resolves to a key (no network). The jev-optional branch point. */
export declare function isDecisionConfigured(backend: DecisionBackend, deps?: DecisionKeyDeps): Promise<boolean>;
