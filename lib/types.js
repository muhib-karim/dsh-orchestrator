/** Record type of the role state event, in the `plugin:` namespace. */
export const ROLE_RECORD = 'plugin:dsh-orchestrator/role';
/** Record type sealing an open Planner/Executor phase card at turn stop when no role transition occurred. */
export const PHASE_RECORD = 'plugin:dsh-orchestrator/phase';
/** Record type reporting one ask's open/settlement inside the active phase card. */
export const ASK_RECORD = 'plugin:dsh-orchestrator/ask';
/** Plan text longer than this is cut (the executor gets the head). */
export const PLAN_MAX_CHARS = 8000;
/** Final summary text longer than this is cut when frozen into a `'done'` record. */
export const SUMMARY_MAX_CHARS = 4000;
/** Maximum single-line summary chars for `latestTool.content`. */
export const TOOL_CONTENT_MAX_CHARS = 240;
/** Maximum reply text chars retained per phase reply entry. */
export const REPLY_MAX_CHARS = 4000;
/** Maximum replies retained per phase card. */
export const PHASE_REPLIES_CAP = 12;
/**
 * The planner's tool policy lives in `policy.ts` (ticket 013). The boundary is
 * no longer "read-only": the planner reads everything and may write long-term
 * memory, but must not run the work (shell, file edits, other agents).
 */
