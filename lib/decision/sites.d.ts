/**
 * The three decision call sites' *content*: the questions each site asks and
 * the wording each site injects. Pure — no I/O, no config, no session. The
 * runtime wrapper that actually calls a model lives in ./caller.ts; keeping the
 * wording here is what makes "what does the planner get injected?" reviewable
 * and unit-testable without a network or a session.
 *
 * Two design rules run through every question set:
 *
 * - **One narrow thing per question.** A decision model is accurate when each
 *   question is specific ("does a criterion reject this report?"), and it
 *   cannot follow a multi-step chain. So verdicts are split into separate
 *   questions rather than compounding them into one.
 * - **Criteria descriptions carry the boundary**, because the criteria are the
 *   only place the model learns the definition at call time. "change" is not
 *   "any new instruction": it is specifically a change to what "done" looks
 *   like (the 2026-12-04 grilling). Implementation detail inside the current
 *   plan is not a change.
 *
 * The questions are deep-frozen: they are constants, and a caller mutating one
 * would silently change every later session's classification. The wire layer
 * deep-clones before sending (jev-core's `buildRequestBody`), so freezing is
 * free.
 *
 * @module decision/sites
 */
import type { JevQuestions } from '@aiwayds/dsh-jev-core';
/** The five kinds of incoming user message (2026-12-04 grilling). */
export declare const CLASSIFY_KINDS: readonly ["request", "change", "unrelated", "status", "cancel"];
export type ClassifyKind = typeof CLASSIFY_KINDS[number];
/** The review verdicts a report can get. */
export declare const REVIEW_VERDICTS: readonly ["accept", "send-back", "user-needed"];
export type ReviewVerdict = typeof REVIEW_VERDICTS[number];
/**
 * Input classification: what kind of turn is this, and does it bundle several
 * unrelated asks? `multi` exists because the kind question is single-choice
 * while one message can carry two jobs ("fix the bug AND also change the goal").
 */
export declare function classifyQuestions(): JevQuestions;
/**
 * Review screening: is the executor's report good enough to accept, does it
 * need another round, or does it need the user?
 */
export declare function reviewQuestions(): JevQuestions;
/**
 * Goal lifecycle: does this session actually need a goal, and does the work
 * look complete enough to consider closing one? The planner still owns both
 * decisions (a goal needs the user's confirmation), so these are hints.
 */
export declare function goalQuestions(): JevQuestions;
/**
 * The notice injected for a classified user turn.
 *
 * The planner still emits its own classification marker line: this is an
 * input to its decision, not a replacement for the machine-checkable output
 * discipline. When the model cannot pick cleanly the notice says so instead of
 * inventing certainty.
 */
export declare function renderClassifyNotice(answers: {
    kind?: {
        value: string;
        confidence?: number;
    };
    multi?: {
        value: number;
    };
} | undefined): string | undefined;
/**
 * The review hint injected into the planner's review prompt. `hint` mode only:
 * the planner still decides, this just tells it what the screener saw.
 */
export declare function renderReviewHint(answers: {
    verdict?: {
        value: string;
        confidence?: number;
    };
    criteria_met?: {
        value: number;
    };
} | undefined): string | undefined;
/** The goal hint appended to the planner's `## Session goal` section on a first pass. */
export declare function renderGoalHint(answers: {
    needs_goal?: {
        value: number;
    };
    looks_complete?: {
        value: number;
    };
} | undefined): string | undefined;
