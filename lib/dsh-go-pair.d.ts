/**
 * DSH Go native panel: a two-column Planner | Executor picker.
 *
 * Registered only when the host carries the `dshGo` service (the DSH Go
 * bridge). The app shows the panel from the "AI Pair" composer capsule or from
 * the chat plugin sheet. Every pick writes the same config section the
 * `/orchestrator config` wizard writes (`settings.mutate`), so provider, model
 * and thinking level can be changed live on the phone — and on a VM host that
 * is viewed through DSH Go as well.
 *
 * The view shape follows DSH Go's native plugin view protocol: v2 dropdowns
 * when the app advertises them (`caps.components`), a v1 text + buttons
 * fallback otherwise.
 */
import type { LlmModelInfo, LlmProviderInfo } from '@deepseek-ai/dsh-llm';
export type SettingsOp = {
    op: 'set';
    path: readonly string[];
    value: unknown;
};
export interface PairPanelHost {
    /** Real providers only; the orchestrator's own virtual provider is filtered here. */
    listProviders(): LlmProviderInfo[];
    listModels(provider: string): Promise<readonly LlmModelInfo[]>;
    config(): {
        planner: {
            provider: string;
            model: string;
            effort: string;
        };
        executor: {
            provider: string;
            model: string;
            effort: string;
        };
        enabled: boolean;
        /** Saved named combos, keyed by bare name, with their routes. */
        combos: Record<string, {
            planner: {
                provider: string;
                model: string;
                effort: string;
            };
            executor: {
                provider: string;
                model: string;
                effort: string;
            };
        }>;
    };
    mutate(ops: SettingsOp[]): Promise<void>;
}
/**
 * Short, single-line picker label: drop price parentheticals such as
 * "(Vultr $0.15/$0.6)" and cap the length, so the dropdown does not wrap
 * into a tall box on a narrow phone.
 */
export declare function cleanLabel(name: string, fallback: string): string;
/** DSH Go view (v2) when the app advertises the v2 inputs, a v1 summary otherwise. */
export declare function pairView(_scope: unknown, caps: {
    components?: string[];
} | undefined): Record<string, unknown>;
/**
 * Register the DSH Go panel. `goCtx` is a Cordis context that has the `dshGo`
 * service (the DSH Go bridge); this returns false when that service is absent.
 */
export declare function registerDshGoPair(goCtx: unknown, host: PairPanelHost): boolean;
