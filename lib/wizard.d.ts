/**
 * `/orchestrator config` wizard (wayfinder ticket 010): two ask_user_question
 * panels (routes → models + limits), then one `settings.mutate` write. The
 * pure parts live here so the fold from catalog/answers to settings ops is
 * unit-tested; `index.ts` supplies the live services.
 *
 * A skipped (empty) item keeps the current value; the whole write happens
 * only after both panels, so quitting midway leaves the config untouched.
 */
import type { AskUserQuestionItem, AskUserQuestionAnswerItem } from '@deepseek-ai/dsh-user-questions';
export interface ModelEntry {
    id: string;
    name: string;
    efforts: readonly string[];
    defaultEffort: string;
}
/** Minimal view over `ctx.llm` the wizard needs. */
export interface LlmCatalog {
    providers(): string[];
    models(provider: string): Promise<ModelEntry[]>;
}
export interface RouteValues {
    provider: string;
    model: string;
    effort: string;
}
export interface WizardValues {
    planner: RouteValues;
    executor: RouteValues;
    executorStepCap: number;
    toolFailThreshold: number;
    maxReviewRounds: number;
}
export type SettingsOp = {
    op: 'set';
    path: readonly string[];
    value: unknown;
};
/** Custom input wins over a selected option; empty = skipped. */
export declare function pick(answer: AskUserQuestionAnswerItem | undefined): string;
/** A panel-1 pick: a provider id, or `provider/model` typed as custom (the model is then fixed unless panel 2 overrides it). */
export declare function parseRoutePick(text: string): {
    provider: string;
    model?: string;
} | {
    error: string;
};
/** Panel 1: which provider serves each role (options = live provider ids). */
export declare function routeQuestions(catalog: LlmCatalog, current: WizardValues, header: string): AskUserQuestionItem[];
/**
 * Panel 2: model + effort per role (options from the chosen provider's
 * catalog) and the three limits. Providers the catalog cannot list fall
 * back to free text.
 */
export declare function modelQuestions(catalog: LlmCatalog, current: WizardValues, routes: {
    planner: {
        provider: string;
        model?: string;
    } | {
        error: string;
    };
    executor: {
        provider: string;
        model?: string;
    } | {
        error: string;
    };
}, header: string): Promise<{
    questions: AskUserQuestionItem[];
    models: {
        planner: ModelEntry[];
        executor: ModelEntry[];
    };
}>;
/** Panel answers → the full set of ops, or the first error. Empty picks keep the current value. */
export declare function opsFromAnswers(current: WizardValues, routeAnswers: AskUserQuestionAnswerItem[], modelAnswers: AskUserQuestionAnswerItem[]): {
    ops: SettingsOp[];
    summary: string[];
} | {
    error: string;
};
