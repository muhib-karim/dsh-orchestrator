/**
 * Decision style (plan-execution gate): before a session's first plan is
 * written, the loop asks the user once — a multi-select panel — which
 * categories of decisions need their explicit sign-off. Checked categories
 * need the user (the planner must carry such decisions to
 * `ask_user_question`); unchecked categories the planner / plan decides on
 * its own. The ask rides the session's goal-setting moment (the `create_goal`
 * entry, i.e. before the goal is accepted and the planner starts producing
 * the plan); a session that never sets a goal is asked before its first plan
 * commits at the handoff. The answer lasts the whole session and lives in
 * plugin memory only.
 *
 * Pure parts here so the fold from the panel answer to the session style is
 * unit-tested; `index.ts` supplies the live ask service and the per-session
 * storage. The planner re-asks with the SAME question id to overwrite the
 * selection when the user explicitly requests it, and a late answer through
 * the host's `user-question-reply` channel updates the selection too.
 *
 * Since 1.3.0 the style is a CONFIG value first: `askStyle` in the plugin
 * config (workspace override → global) is parsed by {@link styleFromAskStyle}
 * and short-circuits the panel entirely. The panel survives only as the
 * first-time fallback when neither layer is configured, and its answer is
 * written back to the GLOBAL `askStyle`, so later sessions never ask again.
 *
 * @module decision-style
 */
import type { AskUserQuestionItem, AskUserQuestionAnswerItem } from '@deepseek-ai/dsh-user-questions';
/** The panel's question id. The planner's re-ask uses the SAME id to overwrite. */
export declare const DECISION_STYLE_ID = "decision-style";
/** The fixed categories offered by the panel; anything else arrives as the answer's free text. */
export declare const DECISION_STYLE_CATEGORIES: readonly ["技术问题", "安全问题", "需求变化"];
/**
 * How long the first-ask panel waits unattended before it gives up and the
 * loop degrades to all-agent decisions (5 minutes). Tests inject a shorter
 * deadline through the orchestrator's `decisionStyleAskDeadlineMs` seam.
 */
export declare const DECISION_STYLE_ASK_TIMEOUT_MS: number;
/** One session's recorded style. Absent from the store = the ask has not happened yet. */
export interface DecisionStyle {
    /** The first-plan ask already happened — answered, or degraded to unanswered. */
    asked: boolean;
    /** A real answer landed (the first-plan panel, or a planner re-ask). */
    answered: boolean;
    /** Categories that need the user's sign-off; empty = every category is agent-decided. */
    categories: string[];
}
/** The multi-select panel shown once per session, at goal setting (before the first plan is written). */
export declare function decisionStyleQuestion(): AskUserQuestionItem;
/**
 * Fold one answer batch into a style; `undefined` when the batch carries no
 * `decision-style` answer (an unrelated ask must not touch the style).
 * Selected labels and typed free text both become categories, deduplicated
 * after trimming; a present item with an empty selection is an EXPLICIT
 * "check nothing" and folds to `answered: true, categories: []`.
 */
export declare function styleFromAnswers(answers: AskUserQuestionAnswerItem[] | undefined): DecisionStyle | undefined;
/**
 * Fold the FIRST-ASK panel's response. Two degrade classes, deliberately kept
 * apart (see decisionStyleText):
 * - The panel was really shown and returned — ANY array response counts as a
 *   real user pass over the panel: a present `decision-style` item folds
 *   through `styleFromAnswers` (an empty selection is an explicit "check
 *   nothing", `answered: true`), and an empty / unrelated batch is the skip
 *   path with the same explicit `answered: true, categories: []`.
 * - The ask threw, timed out, or there is no question UI at all: the panel was
 *   never really answered — that degrade is `decisionStyleUnanswered()`
 *   (`answered: false`), produced by the caller, never here.
 * `undefined` = the ask service returned no answer batch at all (not a real
 * response); the caller records the no-response degrade.
 */
export declare function styleFromFirstAsk(answers: unknown): DecisionStyle | undefined;
/** The no-response degrade: the ask happened, nothing was answered, every category stays agent-decided. */
export declare function decisionStyleUnanswered(): DecisionStyle;
/**
 * The planner-visible rendering. `''` before the first-plan ask happened, so
 * the prompt section stays free of the gate until it is in effect.
 */
export declare function decisionStyleText(style: DecisionStyle | undefined): string;
/** The one category list that means "explicitly nothing needs the user". */
export declare const ASK_STYLE_NONE = "none";
/**
 * Parse a configured `askStyle` string into a session style.
 *
 * - `''` / whitespace → `undefined`: NOT configured. The caller keeps looking
 *   (workspace → global) and asks the user once when both are empty.
 * - `'none'` → an explicit, answered "check nothing": `categories: []`.
 * - a list → the trimmed, de-duplicated categories.
 *
 * `undefined` is the only "not configured" signal, so an empty selection can
 * never be confused with an absent setting.
 */
export declare function styleFromAskStyle(raw: string | undefined): DecisionStyle | undefined;
/**
 * Encode one answer into the `askStyle` config value written to the GLOBAL
 * layer after the one-time ask. `categories: []` is the explicit "check
 * nothing" and encodes as `'none'` — never as `''`, which would mean "not
 * configured" and make the next session ask all over again.
 */
export declare function askStyleFromCategories(categories: readonly string[]): string;
