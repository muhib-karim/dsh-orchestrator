/** The planner's machine-readable classification marker, or 'unparsed'. */
export function plannerKindOf(text) {
    const match = /^\s*classification:\s*(request|change|unrelated|status|cancel)\b/im.exec(text);
    return match === null ? 'unparsed' : match[1].toLowerCase();
}
/** Whether a review verdict agrees with the planner's own conclusion. */
export function reviewAgreement(verdict, didHandoff) {
    const value = typeof verdict === 'number' ? String(verdict) : verdict;
    if (value === undefined || value === 'user-needed' || value === '')
        return undefined;
    return (value === 'accept') === !didHandoff;
}
/** Whether a goal suggestion agrees with an actual `create_goal` tool call. */
export function goalAgreement(primary, didCreateGoal) {
    const needsGoal = typeof primary === 'number' ? primary >= 0.5 : String(primary) === 'true';
    return needsGoal === didCreateGoal;
}
/**
 * Tool names observed within one planner step. A fresh scope is created at
 * each executor→planner review transition and at each user turn, so a handoff
 * from the first pass cannot leak into the review step's agreement check.
 */
export class PlannerToolScope {
    names = new Set();
    add(name) { this.names.add(name); }
    has(name) { return this.names.has(name); }
    clear() { this.names.clear(); }
}
/** Whether an outcome kind should be written to the local log at all. */
export function shouldRecord(kind) {
    return kind !== 'off';
}
/** Which decision site the comparison belongs to (kept for call-site symmetry). */
export const COMPARABLE_SITES = ['classify', 'review', 'goal'];
