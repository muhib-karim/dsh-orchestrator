/**
 * Pure comparison rules for decision telemetry.
 *
 * These are deliberately free of I/O and session state: the agreement numbers
 * must be unit-testable without booting a loop. `index.ts` only collects the
 * facts (the planner's marker line, whether a handoff/create_goal tool was
 * called) and feeds them to these functions.
 *
 * @module decision/compare
 */
import type { DecisionSite } from './caller.js';
/** The planner's machine-readable classification marker, or 'unparsed'. */
export declare function plannerKindOf(text: string): string;
/** Whether a review verdict agrees with the planner's own conclusion. */
export declare function reviewAgreement(verdict: string | number | undefined, didHandoff: boolean): boolean | undefined;
/** Whether a goal suggestion agrees with an actual `create_goal` tool call. */
export declare function goalAgreement(primary: string | number | undefined, didCreateGoal: boolean): boolean;
/**
 * Tool names observed within one planner step. A fresh scope is created at
 * each executor→planner review transition and at each user turn, so a handoff
 * from the first pass cannot leak into the review step's agreement check.
 */
export declare class PlannerToolScope {
    private readonly names;
    add(name: string): void;
    has(name: string): boolean;
    clear(): void;
}
/** Whether an outcome kind should be written to the local log at all. */
export declare function shouldRecord(kind: 'ok' | 'failed' | 'off'): boolean;
/** Which decision site the comparison belongs to (kept for call-site symmetry). */
export declare const COMPARABLE_SITES: readonly DecisionSite[];
