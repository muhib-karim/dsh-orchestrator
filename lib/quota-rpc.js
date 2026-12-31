import { identifyProvider, isChinaRoute, parseQuotaBody } from './quota.js';
/** Exact path of the single quota endpoint. */
export const QUOTA_API_PATH = '/api/dsh-orchestrator/quota';
/** Envelope `method`: the path without the `/api/` prefix. */
const METHOD = QUOTA_API_PATH.slice('/api/'.length);
const CACHE_TTL_MS = 5 * 60 * 1000;
const FETCH_TIMEOUT_MS = 8000;
/** After ANY fetch (success or failure), the route rests this long before the next attempt — even a forced one. */
const THROTTLE_MS = 60 * 1000;
const REF_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*$/;
/** A key must consist of visible ASCII only, to stay a valid HTTP header value. */
const KEY_PATTERN = /^[\x21-\x7E]+$/;
function isRecord(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}
function profileOf(ctx, route) {
    const settings = ctx.get('settings');
    if (settings === undefined)
        return undefined;
    let descriptors;
    try {
        descriptors = settings.describe();
    }
    catch {
        return undefined;
    }
    const section = descriptors.find(descriptor => descriptor.ns === 'llm-pi-ai')?.user;
    if (section === null || typeof section !== 'object')
        return undefined;
    const providers = section.providers;
    if (providers === null || typeof providers !== 'object')
        return undefined;
    const profile = providers[route];
    return isRecord(profile) ? profile : undefined;
}
/** Byte-for-byte the `deriveKeyRef` of dsh-model-sync's route-credential.ts (a sibling plugin, not this repo). */
function deriveKeyRef(provider) {
    return `${provider.toUpperCase().replace(/[^A-Z0-9]+/g, '_')}_API_KEY`;
}
/**
 * The service behind the quota endpoint. Plain class (not a cordis Service):
 * the route registration owns the lifetime, and `ctx.get` reads the optional
 * peers lazily so a profile without credentials/settings stays quiet.
 */
export class QuotaService {
    ctx;
    fetchImpl;
    isEnabled;
    options;
    cache = new Map();
    inflight = new Map();
    /** Routes resting in the 1-minute throttle window, until this epoch ms. */
    blocked = new Map();
    constructor(ctx, fetchImpl = fetch, 
    /** Live master switch; false answers empty without reading keys or the network. */
    isEnabled = () => true, options = {}) {
        this.ctx = ctx;
        this.fetchImpl = fetchImpl;
        this.isEnabled = isEnabled;
        this.options = options;
    }
    /**
     * Resolve one route's API key through the same seam the pi-ai provider
     * uses: a mounted `credentials` service is authoritative (a miss is
     * unconfigured — no ambient fallback, mirroring the host's
     * `resolveCredentialRef`), and only a seam-less composition reads the
     * launch environment. The value is trimmed and must stay visible ASCII.
     */
    async resolveKey(route) {
        const profile = profileOf(this.ctx, route);
        const declared = typeof profile?.apiKeyEnv === 'string' && profile.apiKeyEnv.trim() !== ''
            ? profile.apiKeyEnv.trim()
            : undefined;
        const ref = declared ?? deriveKeyRef(route);
        if (!REF_PATTERN.test(ref))
            return undefined;
        const credentials = this.ctx.get('credentials');
        if (credentials !== undefined) {
            const resolved = await credentials.resolve(ref);
            return this.checked(resolved?.value);
        }
        const snapshot = this.ctx.get('launchEnvironment') ?? {
            get(name) {
                const value = process.env[name];
                return value !== undefined && value !== '' ? { value, source: 'process' } : undefined;
            },
        };
        const entry = snapshot.get(ref);
        return this.checked(entry?.value);
    }
    /** Trim a candidate key; reject empty values and non-header characters. */
    checked(value) {
        if (typeof value !== 'string')
            return undefined;
        const trimmed = value.trim();
        if (trimmed === '' || !KEY_PATTERN.test(trimmed))
            return undefined;
        return trimmed;
    }
    /**
     * One provider usage fetch. A terminal outcome clears the route's cache;
     * a transient one keeps the last good value. Never throws.
     */
    async fetchQuota(route, profile) {
        const baseURL = typeof profile?.baseURL === 'string' && profile.baseURL.trim() !== '' ? profile.baseURL.trim() : undefined;
        const provider = identifyProvider(route, baseURL);
        if (provider === undefined)
            return { kind: 'terminal' };
        try {
            const key = await this.resolveKey(route);
            if (key === undefined)
                return { kind: 'terminal' };
            const url = provider === 'opencode'
                ? 'https://opencode.ai/inference/go/v1/usage'
                : provider === 'zai'
                    ? (isChinaRoute(route, baseURL) ? 'https://open.bigmodel.cn' : 'https://api.z.ai') + '/api/monitor/usage/quota/limit'
                    : (isChinaRoute(route, baseURL) ? 'https://www.minimax.cn' : 'https://www.minimax.io') + '/v1/token_plan/remains';
            const controller = new AbortController();
            // NOT unref'd: this timer is the only thing that settles the awaited
            // fetch/json promise below. An unref'd timer lets the event loop drain
            // while the promise is still pending — node:test then fails the whole
            // file with "Promise resolution is still pending but the event loop has
            // already resolved" (CI run #18, Linux). The cost of keeping it
            // referenced is at most one timeout tick of process lifetime.
            const timer = setTimeout(() => controller.abort(), this.options.timeoutMs ?? FETCH_TIMEOUT_MS);
            let body;
            try {
                const response = await this.fetchImpl(url, {
                    headers: { accept: 'application/json', authorization: `Bearer ${key}` },
                    signal: controller.signal,
                    redirect: 'error',
                });
                // 401/403/404: the provider rejects this key or subscription — not
                // worth retrying until something changes.
                if (response.status === 401 || response.status === 403 || response.status === 404)
                    return { kind: 'terminal' };
                if (!response.ok)
                    return { kind: 'transient' };
                try {
                    body = await response.json();
                }
                catch {
                    return { kind: 'transient' };
                }
            }
            finally {
                clearTimeout(timer);
            }
            const parsed = parseQuotaBody(provider, body);
            if (parsed.error === 'plan not found')
                return { kind: 'terminal' };
            if (parsed.windows.length === 0)
                return { kind: 'transient' };
            return { kind: 'ok', windows: parsed.windows };
        }
        catch {
            // Network failure or the 8s abort: the provider may come back.
            return { kind: 'transient' };
        }
    }
    /**
     * Test hook: expire one route's cached value and clear its throttle
     * backoff, so the next `quotaFor` really fetches. Named `ForTest` on
     * purpose; not used by the route handler.
     */
    expireCacheForTest(route) {
        this.blocked.delete(route);
        const cached = this.cache.get(route);
        if (cached !== undefined)
            this.cache.set(route, { ...cached, at: Date.now() - CACHE_TTL_MS - 1 });
    }
    /**
     * Cached quota for one route: 5-minute TTL, concurrent merges, stale
     * fallback, and a unified 1-minute throttle after ANY fetch. `force` (a
     * hover/role-switch refresh) skips the TTL check so the host really
     * fetches — but not the throttle: within 60s of the last attempt even a
     * forced call answers the cache (stale marker preserved). The
     * `isEnabled` gate is checked first: disabled answers empty without
     * touching keys or the network. Never throws.
     */
    quotaFor(route, { force = false } = {}) {
        const empty = { windows: [] };
        if (!this.isEnabled())
            return Promise.resolve(empty);
        if (typeof route !== 'string' || route.trim() === '')
            return Promise.resolve(empty);
        const now = Date.now();
        const cached = this.cache.get(route);
        if (!force && cached !== undefined && now - cached.at < CACHE_TTL_MS)
            return Promise.resolve(cached.value);
        // Ride an in-flight fetch before the throttle: the eager `blocked` stamp
        // below is already set for that attempt, and a merge must win over it.
        const existing = this.inflight.get(route);
        if (existing !== undefined)
            return existing;
        const blockedUntil = this.blocked.get(route);
        if (blockedUntil !== undefined) {
            if (now < blockedUntil) {
                // A fresh cached value stays fresh: the throttle only says "no new
                // fetch", not "the data is old". Only a retained value past the TTL
                // is genuinely stale.
                if (cached !== undefined && now - cached.at < CACHE_TTL_MS)
                    return Promise.resolve(cached.value);
                return Promise.resolve(cached !== undefined ? { ...cached.value, stale: true } : empty);
            }
            this.blocked.delete(route);
        }
        const profile = profileOf(this.ctx, route);
        const promise = this.fetchQuota(route, profile)
            .then((outcome) => {
            if (outcome.kind === 'ok') {
                this.cache.set(route, { value: { windows: outcome.windows }, at: Date.now() });
                return { windows: outcome.windows };
            }
            this.blocked.set(route, Date.now() + THROTTLE_MS);
            if (outcome.kind === 'terminal') {
                // Subscription cancelled or key removed: the old value is wrong now.
                this.cache.delete(route);
                return empty;
            }
            // Transient: keep the last good value, marked stale.
            if (cached !== undefined)
                return { ...cached.value, stale: true };
            return empty;
        })
            .catch(() => {
            this.blocked.set(route, Date.now() + THROTTLE_MS);
            return cached !== undefined ? { ...cached.value, stale: true } : empty;
        })
            .finally(() => {
            if (this.inflight.get(route) === promise)
                this.inflight.delete(route);
        });
        this.inflight.set(route, promise);
        // Open the throttle window immediately for this attempt: a second call
        // (even forced) before the fetch settles rides the inflight merge now,
        // and after it settles answers from `blocked` for the rest of the minute.
        this.blocked.set(route, now + THROTTLE_MS);
        return promise;
    }
}
let clientRequestSchemaPromise;
function loadClientRequestSchema() {
    clientRequestSchemaPromise ??= import('@deepseek-ai/dsh-client-connection')
        .then(module => module.clientRequestSchema)
        .catch((error) => {
        clientRequestSchemaPromise = undefined;
        throw error;
    });
    return clientRequestSchemaPromise;
}
/** Structural equivalent used when the optional host schema package is not resolvable. */
export function parseClientRequestFallback(raw, expectedMethod) {
    if (!isRecord(raw) || raw.type !== 'client-request' || typeof raw.rpcId !== 'string' || raw.rpcId.trim() === '') {
        return { success: false };
    }
    if (typeof raw.method !== 'string' || raw.method !== expectedMethod)
        return { success: false };
    return {
        success: true,
        data: { type: 'client-request', rpcId: raw.rpcId, method: raw.method, payload: raw.payload },
    };
}
export async function parseClientRequest(raw, expectedMethod) {
    let schema;
    try {
        schema = await loadClientRequestSchema();
    }
    catch {
        return parseClientRequestFallback(raw, expectedMethod);
    }
    return schema.safeParse(raw);
}
class QuotaRpcError extends Error {
    code;
    constructor(code, message) {
        super(message);
        this.name = 'QuotaRpcError';
        this.code = code;
    }
}
/** The endpoint's payload: one non-empty `route` string, plus optional `force: boolean`. */
function routeOfPayload(payload) {
    if (!isRecord(payload))
        throw new QuotaRpcError('invalid_input', 'payload 必须是对象');
    for (const key of Object.keys(payload)) {
        if (key !== 'route' && key !== 'force')
            throw new QuotaRpcError('invalid_input', `未知参数：${key}`);
    }
    const route = payload.route;
    if (typeof route !== 'string' || route.trim() === '') {
        throw new QuotaRpcError('invalid_input', 'route 必须是非空字符串');
    }
    const force = payload.force;
    if (force !== undefined && typeof force !== 'boolean') {
        throw new QuotaRpcError('invalid_input', 'force 必须是布尔值');
    }
    return { route: route.trim(), force: force === true };
}
/**
 * Register the quota route. Fired through `ctx.inject(['connection'])` in
 * index.ts. A seam-less context skips registration; every failure inside the
 * handler answers as a structured error envelope instead of throwing.
 */
export function registerQuotaRpc(ctx, service) {
    const connection = ctx.connection;
    if (connection?.fetch?.register === undefined)
        return;
    connection.fetch.register({
        path: QUOTA_API_PATH,
        methods: ['POST'],
        requestBody: 'buffered',
        async fetch(request) {
            if (request.headers.get('content-type')?.split(';', 1)[0]?.trim().toLowerCase() !== 'application/json') {
                return Response.json({ error: 'unsupported_media_type' }, { status: 415 });
            }
            let raw;
            try {
                raw = await request.json();
            }
            catch {
                return Response.json({ error: 'invalid_json' }, { status: 400 });
            }
            let rpcId = isRecord(raw) && typeof raw.rpcId === 'string' ? raw.rpcId : undefined;
            try {
                const envelope = await parseClientRequest(raw, METHOD);
                if (!envelope.success || envelope.data.method !== METHOD) {
                    return Response.json({ error: 'invalid_rpc_envelope' }, { status: 400 });
                }
                rpcId = envelope.data.rpcId;
                request.signal.throwIfAborted();
                const { route, force } = routeOfPayload(envelope.data.payload);
                const value = await service.quotaFor(route, { force });
                return Response.json({ type: 'server-response', rpcId, result: { ok: true, value } });
            }
            catch (error) {
                const code = error instanceof QuotaRpcError ? error.code : 'io_error';
                const message = error instanceof Error ? error.message : String(error);
                return Response.json({
                    type: 'server-response',
                    rpcId,
                    result: { ok: false, error: { code, message, details: {} } },
                });
            }
        },
    });
}
