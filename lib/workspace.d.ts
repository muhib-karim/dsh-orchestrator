import type { Config as OrchestratorConfig, WorkspaceOverride } from './config.js';
/** The three strings of a route, detached from the volatile refs. */
export interface RouteValues {
    provider: string;
    model: string;
    effort: string;
}
/** A resolved configuration snapshot for one session. */
export interface ConfigValues {
    enabled: boolean;
    planner: RouteValues;
    executor: RouteValues;
    executorStepCap: number;
    toolFailThreshold: number;
    maxReviewRounds: number;
    /** Resolved ask style; `''` still means "neither layer configured it". */
    askStyle: string;
}
/** Trim trailing separators so `/a/b/` and `/a/b` address the same workspace. */
export declare function workspaceKey(cwd: string): string;
/** Whether a model id belongs to this plugin's virtual provider. */
export declare function isVirtualModel(model: string): boolean;
/** The global layer, read through the volatile refs. */
export declare function baseValues(config: OrchestratorConfig): ConfigValues;
/**
 * Routes of a virtual model id. The default combo reads the top-level routes;
 * a named combo reads `combos[name]` but keeps the global switch and limits.
 * `undefined` means the id is not a usable orchestrator model.
 */
export declare function comboValues(config: OrchestratorConfig, model: string): ConfigValues | undefined;
/** Fold one workspace's overrides onto the global values. */
export declare function applyOverride(base: ConfigValues, override: WorkspaceOverride | undefined): ConfigValues;
/** Look up a workspace entry, tolerating a trailing separator in either key. */
export declare function overrideFor(workspaces: Record<string, WorkspaceOverride>, cwd: string): WorkspaceOverride | undefined;
/**
 * The configuration a session runs with: the global values, plus its
 * workspace's overrides when `workspaceScoped` is on and the session has a
 * working directory.
 */
export declare function resolveValues(config: OrchestratorConfig, cwd: string | undefined): ConfigValues;
/** Render a route for command output; `''` when unconfigured. */
export declare function routeLabel(route: RouteValues): string;
