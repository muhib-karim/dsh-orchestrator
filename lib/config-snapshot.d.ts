import type { Config as OrchestratorConfig } from './config.js';
/** Snapshot filename inside the active profile directory. */
export declare const SNAPSHOT_FILENAME = "dsh-orchestrator.config.json";
/** Namespace of this plugin's config entry (matches `name` in index.ts). */
export declare const CONFIG_NAMESPACE = "dsh-orchestrator";
/** Only model-related fields are snapshotted; behavior switches are not. */
export interface ConfigSnapshot {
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
    executorStepCap: number;
    toolFailThreshold: number;
    maxReviewRounds: number;
    workspaceScoped: boolean;
    workspaces: Record<string, unknown>;
    plannerSkills: readonly string[];
}
export interface SettingsMutate {
    mutate(ns: string, ops: readonly {
        op: 'set';
        path: readonly string[];
        value: unknown;
    }[]): Promise<void>;
}
export interface SnapshotContext {
    /** Host service; `undefined` when not running in a dsh profile. */
    get(name: 'profileContext'): {
        dir: string;
        name: string;
    } | undefined;
    get(name: 'settings'): SettingsMutate | undefined;
    get(name: string): unknown;
    logger?: {
        info?: (format: string, ...args: unknown[]) => void;
        warn?: (format: string, ...args: unknown[]) => void;
    };
}
/** Restore result: the path when a write happened, otherwise undefined. */
export interface RestoreResult {
    path?: string;
    error?: string;
}
/**
 * The full boot restore: resolve the snapshot, check the live config is
 * completely unconfigured, and write all model fields back with one mutate.
 * Exported so the real restore path is driven directly by tests.
 */
export declare function restoreConfigSnapshot(ctx: SnapshotContext, config: OrchestratorConfig): Promise<RestoreResult>;
/** Absolute snapshot path for a profile directory. */
export declare function snapshotPathOf(profileDir: string): string;
/** Resolve the snapshot path from the host context, or undefined when unavailable. */
export declare function snapshotPath(ctx: SnapshotContext): string | undefined;
/** Extract the model-related fields from a live Config (Volatile leaves via .get()). */
export declare function snapshotFromConfig(config: OrchestratorConfig): ConfigSnapshot;
/**
 * True when the config is completely unconfigured: no planner route, no
 * executor route, no named combos. Any other state is left untouched.
 */
export declare function isUnconfigured(config: OrchestratorConfig): boolean;
/**
 * Convert a snapshot to path-addressed settings ops for one `settings.mutate` call.
 * `workspaces` is only restored when the live config has no workspace overrides:
 * a user who cleared the global route but kept a workspace override must not
 * have that override replaced by an older snapshot.
 */
export declare function opsFromSnapshot(snapshot: ConfigSnapshot, config: OrchestratorConfig): Array<{
    op: 'set';
    path: string[];
    value: unknown;
}>;
/** Read a snapshot; malformed JSON or a non-object is ignored (returns undefined). */
export declare function readSnapshot(path: string): ConfigSnapshot | undefined;
/** Atomic write: random-suffix temp in the same directory, then rename. */
export declare function writeSnapshot(path: string, snapshot: ConfigSnapshot): void;
/** Stable JSON for de-dup: identical snapshots must not rewrite the file. */
export declare function snapshotFingerprint(snapshot: ConfigSnapshot): string;
/**
 * A de-duping saver for the document-updated hook. Returns whether a write
 * happened (false when the content is unchanged). The `last` fingerprint is
 * passed in and returned via the `SaveState` so callers keep it across calls.
 */
export interface SaveState {
    fingerprint: string;
}
export declare function saveSnapshotIfChanged(path: string, config: OrchestratorConfig, state: SaveState): boolean;
