/**
 * Pure predicates behind the loop's stop guards (0.5.2).
 *
 * Two failure modes motivated them, both observed in real sessions:
 *
 *  - a review-round planner concluding "review passed, continue" and ending
 *    the turn with plain prose. A reply with no tool call is the loop's only
 *    "end of round" signal, so the loop stopped with the plan unfinished;
 *  - a planner following a grilling/wayfinder skill writing its questions
 *    into the reply body (`❓ **Q1** …`) instead of calling
 *    `ask_user_question`, so the user was never actually asked.
 *
 * Everything here is pure and synchronous: the turn-stopping hook calls these
 * once per turn, and the unit tests drive them directly.
 */
import type { PhaseTodoItem } from './types.js';
/** Does this planner text read as a delivery report rather than a mid-plan remark? */
export declare function looksDelivered(text: string): boolean;
/** Every todo finished — the structured half of "the plan is done". */
export declare function allTodosCompleted(todos: readonly PhaseTodoItem[]): boolean;
/** Did the planner write questions into its reply body instead of asking them? */
export declare function hasInlineQuestions(text: string): boolean;
