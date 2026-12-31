import type { Context } from '@deepseek-ai/cordis';
import type { QuotaWindow } from './quota.js';
/** Exact path of the single quota endpoint. */
export declare const QUOTA_API_PATH = "/api/dsh-orchestrator/quota";
/** One quota reply: windows only, no secrets. */
export interface QuotaReply {
    windows: QuotaWindow[];
    /** True when this is a retained last-good value after a failed refresh. */
    stale?: boolean;
}
/** The credentials seam slice this module reads (optional peer). */
interface CredentialsResolveSeam {
    resolve(ref: string): Promise<{
        value: string;
    } | undefined>;
}
/** The launch-environment snapshot slice (optional service; synthesized fallback reads process.env). */
interface LaunchEnvironmentSnapshot {
    get(name: string): {
        value: string;
    } | undefined;
}
/** The settings descriptor slice (matches route-credential.ts's reader). */
interface SettingsDescribeSlice {
    describe(): Array<{
        ns: string;
        user?: unknown;
    }>;
}
/** The subset of Context the service reads; every service is optional. */
export interface QuotaContext {
    get(name: 'credentials'): CredentialsResolveSeam | undefined;
    get(name: 'launchEnvironment'): LaunchEnvironmentSnapshot | undefined;
    get(name: 'settings'): SettingsDescribeSlice | undefined;
    get(name: string): unknown;
    logger?: {
        warn?: (format: string, ...args: unknown[]) => void;
    };
}
/** A minimal fetch compatible enough for tests to stub. */
export type FetchLike = (url: string, init: {
    headers: Record<string, string>;
    signal: AbortSignal;
    redirect: 'error';
}) => Promise<{
    ok: boolean;
    status: number;
    json(): Promise<unknown>;
}>;
/**
 * The service behind the quota endpoint. Plain class (not a cordis Service):
 * the route registration owns the lifetime, and `ctx.get` reads the optional
 * peers lazily so a profile without credentials/settings stays quiet.
 */
export declare class QuotaService {
    private readonly ctx;
    private readonly fetchImpl;
    /** Live master switch; false answers empty without reading keys or the network. */
    private readonly isEnabled;
    private readonly options;
    private readonly cache;
    private readonly inflight;
    /** Routes resting in the 1-minute throttle window, until this epoch ms. */
    private readonly blocked;
    constructor(ctx: QuotaContext, fetchImpl?: FetchLike, 
    /** Live master switch; false answers empty without reading keys or the network. */
    isEnabled?: () => boolean, options?: {
        timeoutMs?: number;
    });
    /**
     * Resolve one route's API key through the same seam the pi-ai provider
     * uses: a mounted `credentials` service is authoritative (a miss is
     * unconfigured — no ambient fallback, mirroring the host's
     * `resolveCredentialRef`), and only a seam-less composition reads the
     * launch environment. The value is trimmed and must stay visible ASCII.
     */
    resolveKey(route: string): Promise<string | undefined>;
    /** Trim a candidate key; reject empty values and non-header characters. */
    private checked;
    /**
     * One provider usage fetch. A terminal outcome clears the route's cache;
     * a transient one keeps the last good value. Never throws.
     */
    private fetchQuota;
    /**
     * Test hook: expire one route's cached value and clear its throttle
     * backoff, so the next `quotaFor` really fetches. Named `ForTest` on
     * purpose; not used by the route handler.
     */
    expireCacheForTest(route: string): void;
    /**
     * Cached quota for one route: 5-minute TTL, concurrent merges, stale
     * fallback, and a unified 1-minute throttle after ANY fetch. `force` (a
     * hover/role-switch refresh) skips the TTL check so the host really
     * fetches — but not the throttle: within 60s of the last attempt even a
     * forced call answers the cache (stale marker preserved). The
     * `isEnabled` gate is checked first: disabled answers empty without
     * touching keys or the network. Never throws.
     */
    quotaFor(route: string, { force }?: {
        force?: boolean;
    }): Promise<QuotaReply>;
}
export interface ClientRequestEnvelope {
    type: 'client-request';
    rpcId: string;
    method: string;
    payload: unknown;
}
export interface ClientRequestSchema {
    safeParse(value: unknown): {
        success: true;
        data: ClientRequestEnvelope;
    } | {
        success: false;
    };
}
/** Structural equivalent used when the optional host schema package is not resolvable. */
export declare function parseClientRequestFallback(raw: unknown, expectedMethod: string): {
    success: true;
    data: ClientRequestEnvelope;
} | {
    success: false;
};
export declare function parseClientRequest(raw: unknown, expectedMethod: string): Promise<ReturnType<typeof parseClientRequestFallback>>;
/**
 * Register the quota route. Fired through `ctx.inject(['connection'])` in
 * index.ts. A seam-less context skips registration; every failure inside the
 * handler answers as a structured error envelope instead of throwing.
 */
export declare function registerQuotaRpc(ctx: Context, service: QuotaService): void;
export {};
