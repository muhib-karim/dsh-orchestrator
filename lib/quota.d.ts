/**
 * Provider quota parsing — pure functions, no dsh runtime imports (the unit
 * tests in `src/test/` run against the compiled output with `node --test`).
 *
 * Three providers expose plan-usage endpoints that accept the same reasoning
 * API key the route already uses:
 * - opencode go  GET https://opencode.ai/inference/go/v1/usage
 * - zai          GET {https://open.bigmodel.cn | https://api.z.ai}/api/monitor/usage/quota/limit
 * - minimax      GET {https://www.minimax.cn | https://www.minimax.io}/v1/token_plan/remains
 *
 * The other requested providers (bailian/qwen, Volcano, mimo) expose no
 * reasoning-key quota API — they need console credentials — so they are simply
 * absent from the directory and never queried.
 *
 * Provider identification is baseURL-first: a route that declares a
 * `baseURL` is classified by its hostname alone, and only a provider's
 * official hosts qualify — a proxy, gateway or localhost baseURL makes the
 * route unsupported, so its key is never sent to a provider's usage
 * endpoint. The installed pi-ai catalog serves `opencode-go` /
 * `zai-coding-cn` without a stored baseURL; those built-in routes are the
 * only ones identified by route id, matched on separator boundaries.
 */
export type QuotaProvider = 'opencode' | 'zai' | 'minimax';
/** One usage window. `remainingPct` is percent *remaining* (opencode/zai's used is inverted at parse). */
export interface QuotaWindow {
    /** Stable window key: `5h` (short rolling), `w` (weekly), `m` (monthly). */
    key: '5h' | 'w' | 'm';
    /** Percent remaining, 0–100. */
    remainingPct: number;
    /** Epoch ms when the window resets, when the provider discloses one. */
    resetsAt?: number;
}
/** Outcome of parsing one provider's usage body. */
export interface QuotaParse {
    windows: QuotaWindow[];
    /** Machine-readable reason when the body is unusable (no windows are emitted then). */
    error?: string;
}
/**
 * Identify the quota provider behind one route. A declared `baseURL` is
 * authoritative: its hostname must be one of the provider's official hosts,
 * otherwise the route is unsupported (a proxy or gateway key must never be
 * sent to a provider). Only a route without a baseURL is identified by its
 * id, for the built-in pi-ai catalog routes. Returns `undefined` for routes
 * outside the three supported providers — the caller must not query them.
 */
export declare function identifyProvider(routeId: string, baseURL: string | undefined): QuotaProvider | undefined;
/**
 * Whether a zai/minimax route points at the China endpoint. A declared
 * `baseURL` decides by hostname (its `minimaxi.com` host counts as China);
 * a built-in route without one is read from its id on separator boundaries
 * (`-cn` / `_cn` segments), never from a bare `cn` substring.
 */
export declare function isChinaRoute(routeId: string, baseURL: string | undefined): boolean;
/**
 * opencode go usage: `{ rolling: {...}, weekly: ..., monthly: ... }` optionally
 * wrapped in a `usage` envelope (live 2026-12-04 response). Each window is
 * `{status, percent, resetsAt}`, all *percent used*.
 * `status: 'ok' | 'rate_limited' | ...`; 403 (no Go subscription) is handled
 * by the caller, not here.
 */
export declare function parseOpencodeUsage(body: unknown): QuotaParse;
/**
 * zai usage limit: `{ limits: [...] }`, optionally wrapped in a `{ data: ... }`
 * envelope (live 2026-12-04 response). Rows carry `kind|type` and a percent in
 * `percent|usagePercent|percentUsed|usedPercent|percentage`, reset in
 * `resetTime|resetAt|resetsAt|nextResetTime`. Percent fields are *used*.
 * `unit=3, number=5` = 5h; `unit=6, number=1` = weekly; `TIME_LIMIT` = monthly
 * MCP. Pro-protocol bodies carry no monthly row — only present windows show.
 */
export declare function parseZaiLimit(body: unknown): QuotaParse;
/**
 * minimax token plan remains: `{ detail: [{ model_name: 'general', five_hour_remains_percent,
 * five_hour_status, week_remains_percent, week_status, month_remains_percent, month_status, ...reset times }] }`.
 * Values are *remaining* percent — kept as-is, like every window now.
 * `*_status === 3` means the window is exhausted/irrelevant and is hidden
 * (the API reports a meaningless 100% for it); `plan not found` bodies yield
 * an error so the chip disappears entirely.
 */
export declare function parseMinimaxRemains(body: unknown): QuotaParse;
/** Parse one provider's body with the right parser. Unknown providers yield an error. */
export declare function parseQuotaBody(provider: QuotaProvider, body: unknown): QuotaParse;
/** The dock chip's text: `5h 70% | W 9%` (`| M 3%` when only a monthly window exists). */
export declare function formatQuota(windows: readonly QuotaWindow[]): string;
/**
 * The dock chip's level by remaining, worst window wins:
 * `err` below 10 (red), `warn` at 10–20 (yellow), else `ok` (green).
 */
export declare function quotaLevel(windows: readonly QuotaWindow[]): 'ok' | 'warn' | 'err';
