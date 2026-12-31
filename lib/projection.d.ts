/**
 * Pure fold of the `orchestrator` projection. No runtime dsh imports so the
 * unit tests (`src/test/`) run against the compiled output with `node --test`.
 */
import { z } from 'zod';
import type { ZodType } from 'zod';
import type { SessionEvent, SessionHeader, SessionLogOffset } from '@deepseek-ai/dsh-session';
import type { AskRecordPayload, OrchestratorView, PhaseSealEvent, PhaseTodoItem, Role, RoleActivity, RoleEvent, RoleSelection, RoleUnitState } from './types.js';
export declare const phaseCardSchema: z.ZodObject<{
    openSeq: z.ZodNumber;
    role: z.ZodEnum<{
        planner: "planner";
        executor: "executor";
    }>;
    startedAt: z.ZodNumber;
    latestTool: z.ZodNullable<z.ZodObject<{
        callId: z.ZodString;
        name: z.ZodString;
        content: z.ZodString;
        status: z.ZodEnum<{
            error: "error";
            done: "done";
            running: "running";
        }>;
    }, z.core.$strip>>;
    asks: z.ZodArray<z.ZodObject<{
        callId: z.ZodString;
        items: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            question: z.ZodString;
            answer: z.ZodNullable<z.ZodString>;
            status: z.ZodEnum<{
                error: "error";
                answered: "answered";
                pending: "pending";
                cancelled: "cancelled";
            }>;
        }, z.core.$strip>>;
    }, z.core.$strip>>;
    todos: z.ZodArray<z.ZodObject<{
        no: z.ZodNumber;
        text: z.ZodString;
        status: z.ZodEnum<{
            pending: "pending";
            in_progress: "in_progress";
            completed: "completed";
        }>;
    }, z.core.$strip>>;
    replies: z.ZodArray<z.ZodObject<{
        seq: z.ZodNumber;
        text: z.ZodString;
    }, z.core.$strip>>;
}, z.core.$strip>;
export declare const phaseSealEventSchema: z.ZodObject<{
    openSeq: z.ZodNumber;
    card: z.ZodObject<{
        openSeq: z.ZodNumber;
        role: z.ZodEnum<{
            planner: "planner";
            executor: "executor";
        }>;
        startedAt: z.ZodNumber;
        latestTool: z.ZodNullable<z.ZodObject<{
            callId: z.ZodString;
            name: z.ZodString;
            content: z.ZodString;
            status: z.ZodEnum<{
                error: "error";
                done: "done";
                running: "running";
            }>;
        }, z.core.$strip>>;
        asks: z.ZodArray<z.ZodObject<{
            callId: z.ZodString;
            items: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                question: z.ZodString;
                answer: z.ZodNullable<z.ZodString>;
                status: z.ZodEnum<{
                    error: "error";
                    answered: "answered";
                    pending: "pending";
                    cancelled: "cancelled";
                }>;
            }, z.core.$strip>>;
        }, z.core.$strip>>;
        todos: z.ZodArray<z.ZodObject<{
            no: z.ZodNumber;
            text: z.ZodString;
            status: z.ZodEnum<{
                pending: "pending";
                in_progress: "in_progress";
                completed: "completed";
            }>;
        }, z.core.$strip>>;
        replies: z.ZodArray<z.ZodObject<{
            seq: z.ZodNumber;
            text: z.ZodString;
        }, z.core.$strip>>;
    }, z.core.$strip>;
}, z.core.$strip>;
/** Wire schema of an `plugin:dsh-orchestrator/ask` payload (owner-validated on restore). */
export declare const askRecordSchema: z.ZodObject<{
    callId: z.ZodString;
    status: z.ZodEnum<{
        error: "error";
        answered: "answered";
        pending: "pending";
        cancelled: "cancelled";
    }>;
    questions: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        question: z.ZodString;
    }, z.core.$strip>>>;
    answers: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
}, z.core.$strip>;
/** An empty activity set (a fresh user turn). */
export declare function emptyActivity(): RoleActivity;
/** Wire schema of the projection state (checkpoint validation). */
export declare const roleUnitStateSchema: ZodType<RoleUnitState>;
/** True when the model selects `left` and `right` as the same route + effort. */
export declare function sameSelection(left: RoleSelection | null | undefined, right: RoleSelection | null | undefined): boolean;
/**
 * Whether a `tool/result` event counts as an executor failure: `isError`
 * outside the non-failure set, or a bash result whose text carries a non-zero
 * exit code. Pruner replacement ops are ignored (only `append` counts).
 */
export declare function isExecutorFailure(event: SessionEvent & {
    type: 'tool/result';
}, bashCallIds: readonly string[]): boolean;
/**
 * Whether an event is a fresh outcome rather than a pruner/compaction
 * replacement. `tool/call` and `tool/result` carry the surface op as a
 * string; `assistant/message` does too, but a call event appends to the log
 * without an explicit op, so an absent op counts as an append.
 */
export declare function isAppendOp(event: SessionEvent): boolean;
/** `type === 'reasoning'` blocks inside an `assistant/message` payload. */
export declare function reasoningBlocksOf(event: SessionEvent & {
    type: 'assistant/message';
}): number;
/** `type === 'text'` blocks inside an `assistant/message` payload, joined and trimmed. */
export declare function assistantTextOf(event: SessionEvent & {
    type: 'assistant/message';
}): string;
/** Parse numbered `## Steps` items out of a plan markdown document. */
export declare function planTodosOf(plan: string | null): PhaseTodoItem[];
/** Produce a compact single-line summary of one tool call's arguments. */
export declare function summarizeToolCall(name: string, argsRaw: string): string;
/** Next activity after one tool call: total and per-name. */
export declare function addToolCall(activity: RoleActivity, name: string): RoleActivity;
/** Next `reviewRound` for a handoff from `state`: +1 once a plan already exists. */
export declare function nextReviewRound(state: RoleUnitState): number;
/**
 * Wire schema of the client view: the state without the host-only
 * `bashCallIds`. Registered as the definition's `wire.viewSchema`, so a payload
 * that drifts from the dock's contract fails on the host rather than rendering
 * an empty bar.
 */
export declare const orchestratorViewSchema: ZodType<OrchestratorView>;
export declare function orchestratorView(state: RoleUnitState): OrchestratorView;
export declare const roleProjectionDefinition: {
    key: "orchestrator";
    stateVersion: number;
    stateSchema: z.ZodType<RoleUnitState, unknown, z.core.$ZodTypeInternals<RoleUnitState, unknown>>;
    /**
     * Publish the fold to the client. Without `wire` the unit is host-only: the
     * conversation dock's `useProjection('orchestrator')` then resolves to
     * undefined and the dock renders nothing at all.
     */
    wire: {
        viewSchema: z.ZodType<OrchestratorView, unknown, z.core.$ZodTypeInternals<OrchestratorView, unknown>>;
        view: typeof orchestratorView;
        summary: false;
    };
    init: (_header: SessionHeader, _inheritedEventCount: SessionLogOffset) => RoleUnitState;
    apply: (state: RoleUnitState, event: SessionEvent) => RoleUnitState;
};
/** Wire schema of one role record payload (an owner-validated plugin record). */
export declare const roleEventSchema: z.ZodObject<{
    role: z.ZodNullable<z.ZodEnum<{
        planner: "planner";
        executor: "executor";
    }>>;
    reason: z.ZodEnum<{
        off: "off";
        review: "review";
        activate: "activate";
        handoff: "handoff";
        progress: "progress";
        "tool-failures": "tool-failures";
        user: "user";
        "model-changed": "model-changed";
        done: "done";
    }>;
    plan: z.ZodNullable<z.ZodString>;
    planTruncated: z.ZodOptional<z.ZodBoolean>;
    notes: z.ZodNullable<z.ZodString>;
    reviewRound: z.ZodNumber;
    prev: z.ZodNullable<z.ZodEnum<{
        planner: "planner";
        executor: "executor";
    }>>;
    selection: z.ZodNullable<z.ZodObject<{
        provider: z.ZodString;
        model: z.ZodString;
        reasoningEffort: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>>;
    restore: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        provider: z.ZodString;
        model: z.ZodString;
        reasoningEffort: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>>>;
    phase: z.ZodOptional<z.ZodObject<{
        toolCalls: z.ZodNumber;
        toolFailures: z.ZodNumber;
        reasoningBlocks: z.ZodNumber;
        byTool: z.ZodRecord<z.ZodString, z.ZodNumber>;
    }, z.core.$strip>>;
    phaseSteps: z.ZodOptional<z.ZodNumber>;
    summary: z.ZodOptional<z.ZodString>;
    direct: z.ZodOptional<z.ZodLiteral<true>>;
    closedCard: z.ZodOptional<z.ZodObject<{
        openSeq: z.ZodNumber;
        role: z.ZodEnum<{
            planner: "planner";
            executor: "executor";
        }>;
        startedAt: z.ZodNumber;
        latestTool: z.ZodNullable<z.ZodObject<{
            callId: z.ZodString;
            name: z.ZodString;
            content: z.ZodString;
            status: z.ZodEnum<{
                error: "error";
                done: "done";
                running: "running";
            }>;
        }, z.core.$strip>>;
        asks: z.ZodArray<z.ZodObject<{
            callId: z.ZodString;
            items: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                question: z.ZodString;
                answer: z.ZodNullable<z.ZodString>;
                status: z.ZodEnum<{
                    error: "error";
                    answered: "answered";
                    pending: "pending";
                    cancelled: "cancelled";
                }>;
            }, z.core.$strip>>;
        }, z.core.$strip>>;
        todos: z.ZodArray<z.ZodObject<{
            no: z.ZodNumber;
            text: z.ZodString;
            status: z.ZodEnum<{
                pending: "pending";
                in_progress: "in_progress";
                completed: "completed";
            }>;
        }, z.core.$strip>>;
        replies: z.ZodArray<z.ZodObject<{
            seq: z.ZodNumber;
            text: z.ZodString;
        }, z.core.$strip>>;
    }, z.core.$strip>>;
}, z.core.$strip>;
/**
 * The role payload of a `plugin:dsh-orchestrator/role` record, or undefined.
 * Plugin records are skipped by readers that do not know the type, so a
 * restored record may carry any JSON: validate before use and ignore the bad
 * ones instead of folding garbage into the projection.
 */
export declare function roleDataOf(event: SessionEvent): RoleEvent | undefined;
/** The seal payload of a `plugin:dsh-orchestrator/phase` record, or undefined. */
export declare function phaseDataOf(event: SessionEvent): PhaseSealEvent | undefined;
/** The payload of a `plugin:dsh-orchestrator/ask` record, or undefined. */
export declare function askDataOf(event: SessionEvent): AskRecordPayload | undefined;
/** Build the event for a role transition. */
export declare function roleEvent(state: RoleUnitState, role: Role | null, reason: RoleEvent['reason'], patch?: Partial<Pick<RoleEvent, 'plan' | 'planTruncated' | 'notes' | 'selection' | 'restore' | 'summary' | 'direct' | 'reviewRound'>>): RoleEvent;
