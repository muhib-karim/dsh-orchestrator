export declare function staticOrchestratorPrompt(): string;
/** What the planner state notice needs beyond the plan text. */
export interface PlannerView {
    plan: string | null;
    reviewRound: number;
    maxReviewRounds: number;
    /** The user interrupted the executor; the plan was dropped. */
    interrupted: boolean;
    planTruncated: boolean;
    /**
     * A session goal exists and is not complete. The goal is the loop's
     * completion contract, so the planner may not end the round while it is open.
     * Defaults to false so callers that predate goals keep the old wording.
     */
    goalActive?: boolean;
    /**
     * The decision layer's read of the executor's report (hint mode). Advisory
     * only: the planner still decides, and the absence of this field is the
     * pre-decision-layer behaviour verbatim.
     */
    reviewHint?: string;
    /**
     * The session's decision style: which decision categories need the user's
     * sign-off, as decided by the first-ask panel at goal setting (or its
     * degrade / a planner re-ask / a late user-question-reply). Absent before
     * that ask happened, which renders nothing — the pre-gate behaviour
     * verbatim.
     */
    decisionStyleText?: string;
}
/** Tail notice injected when entering or returning to the PLANNER role. */
export declare function plannerStateNotice(view: PlannerView, lead?: string): string;
/** Tail notice injected when handing off or resuming the EXECUTOR role. */
export declare function executorStateNotice(lead: string, plan: string, notes: string | null, planTruncated: boolean): string;
/** Tail notice injected when session decision style is updated while already in PLANNER. */
export declare function decisionStyleStateNotice(styleText: string): string;
/** Tail notice injected when open goal status changes while already in PLANNER. */
export declare function goalStatusStateNotice(goalActive: boolean): string;
/** One-line notices injected as user-role messages with a plugin source. */
export declare const NOTICES: {
    readonly handoff: "Handoff accepted — you are the executor now. Carry out the plan above, step by step, and report back with no tool call when it is done. Do not re-summarize the planner's steps.";
    readonly review: "Executor stopped. Review what it did against the plan: hand back with notes (orchestrator_handoff) or report to the user.";
    readonly progress: (steps: number) => string;
    readonly failures: (count: number) => string;
    readonly modelChanged: "Orchestrator off: the model was switched by hand.";
    readonly notConfigured: "Orchestrator not activated: no executor model is configured (run /orchestrator config). Running as the planner model only.";
    readonly comboNotConfigured: "Orchestrator not activated: the selected combination has no complete planner and executor routes. Running as the planner model only.";
    readonly sameModel: "Orchestrator not activated: planner and executor are the same model. Running as the planner model only.";
    readonly unknownCombo: (names: readonly string[]) => string;
    /** Completion card summary when the planner's final reply was cut off by an abort during review. */
    readonly abortedSummary: "本轮编排已完成：执行者已交付并通过复核，最终答复在整理时被中断。";
    /** Steered back to the executor when a review reply ended with neither a handoff nor a delivery. */
    readonly resume: "Resume notice: the planner's last reply ended without a handoff and without stating a delivery, so the loop is continuing instead of stopping. Carry on from the first todo that is not `completed`. If the work is now truly finished, report it with explicit delivery wording (what changed, how it was verified) — the planner reviews that report.";
    /** Steered back to the planner when it wrote its questions into the reply body. */
    readonly interceptQuestions: "Your reply wrote the questions into the body instead of asking them. Re-ask them now with a single `ask_user_question` call carrying the whole batch, then wait for the answers. Do not write them into prose again.";
};
