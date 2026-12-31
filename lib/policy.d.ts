/**
 * What the planner may do while it holds the role (wayfinder ticket 013, after
 * the agy review of 2026-11-30).
 *
 * The boundary is no longer "read-only": the planner reads everything and may
 * write long-term memory, but it must not *run the work*. The rule is a
 * positive allowlist with an optional per-call check — a name that is not
 * listed is denied — because `tools/pre-execute` sees no capability marker,
 * and a name-based blacklist would silently admit the next `run_tests` /
 * `deploy` tool a bundle adds.
 *
 * Every check must stay **pure**: the deny path runs twice per call (the
 * pre-execute listener and the monotonic `tools.guard`), so counters or other
 * state here would double-count.
 */
/**
 * Read-only facts the check needs about the calling session. Assembled in
 * `index.ts` (the only stateful layer) and passed in by value: the check stays
 * pure, and omitting the context keeps every historical two-argument call on
 * the conservative path (denied).
 */
export interface PlannerToolContext {
    /** Session sandbox mode, resolved from the host's sandboxPolicy service. */
    sandboxMode?: 'read-only' | 'workspace-write' | 'danger-full-access';
    /** The exact `cd` target the user already approved through ask_user_question. */
    cdApproved?: string;
}
/** A pure per-call check: a denial detail, or undefined to allow. */
export type PlannerToolCheck = (args: unknown, context?: PlannerToolContext) => string | undefined;
/** Allowed names → per-call check (undefined = allow as-is). */
export declare const PLANNER_ALLOWED: ReadonlyMap<string, PlannerToolCheck | undefined>;
/** The allowed names as a set (tests, prompt rendering). */
export declare const PLANNER_ALLOWED_TOOLS: ReadonlySet<string>;
/** One reason a tool is denied, with the tool names it covers. */
export interface PlannerDenialGroup {
    readonly why: string;
    readonly tools: readonly string[];
}
/** Names grouped by why the planner may not call them. Order is message order. */
export declare const PLANNER_DENIED_GROUPS: readonly PlannerDenialGroup[];
/**
 * Why `name` (called with `args`) is denied for the planner, or undefined.
 *
 * The message stays short: the planner prompt already renders the same
 * allowlist (from this table), so repeating ~50 names on every denial only
 * spends tokens and buries the reason.
 */
export declare function plannerDenialReason(name: string, args?: unknown, context?: PlannerToolContext): string | undefined;
/**
 * Tools only the planner may use to reach the user. The executor works for the
 * planner: every question, clarification or report goes into its final message
 * (a no-tool-call stop), never into a direct user-facing channel.
 *
 * `create_goal` / `update_goal` join it for the same reason: the session goal
 * is the loop's completion contract, agreed with the user by the planner. An
 * executor that could mark the goal complete would sign off its own work
 * without a review.
 */
export declare const EXECUTOR_DENIED: readonly string[];
/**
 * Why `name` is denied for the executor, or undefined. Pure like
 * `plannerDenialReason` (the deny path runs twice per call). The message must
 * route the executor back to the planner: stop and report.
 */
export declare function executorDenialReason(name: string): string | undefined;
