/**
 * Wording a planner uses when it is genuinely reporting a delivery. Deliberately
 * narrow: "review passed" or "looks good" must NOT count, because those are the
 * exact phrasings that used to end a round mid-plan. Both languages are matched
 * because the role prompts tell the planner to write in the user's language.
 */
const DELIVERY_PATTERNS = [
    /已完成/,
    /已交付/,
    /交付完成/,
    /全部通过/,
    /已验证/,
    /验收通过/,
    /\bAccept(?:ed)?\b/i,
    /\bDone\b/i,
    /\bcomplete(?:d)?\b/i,
    /\bshipped\b/i,
];
/** Does this planner text read as a delivery report rather than a mid-plan remark? */
export function looksDelivered(text) {
    if (text.trim() === '')
        return false;
    return DELIVERY_PATTERNS.some(pattern => pattern.test(text));
}
/** Every todo finished — the structured half of "the plan is done". */
export function allTodosCompleted(todos) {
    return todos.length > 0 && todos.every(todo => todo.status === 'completed');
}
/**
 * A grilling round written as prose: `❓ **Q1** …` (the skill's own format) or a
 * bare `Q1 - …` / `Q1: …` line. Either shape means the questions never reached
 * `ask_user_question`.
 */
const INLINE_QUESTION_PATTERNS = [
    /❓\s*\*\*Q\d+/,
    /^\s*Q\d+\s*[-—:]/m,
];
/** Did the planner write questions into its reply body instead of asking them? */
export function hasInlineQuestions(text) {
    if (text.trim() === '')
        return false;
    return INLINE_QUESTION_PATTERNS.some(pattern => pattern.test(text));
}
