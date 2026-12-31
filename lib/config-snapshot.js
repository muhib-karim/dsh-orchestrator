/**
 * Local snapshot of the orchestrator's *model* configuration so that removing
 * and reinstalling the plugin does not lose the planner/executor routes.
 *
 * The plugin's live config lives in the profile's `cordis.patch.yml`, which
 * the host owns: uninstalling the plugin drops the entry with its config. This
 * module keeps a second, plugin-owned copy in the profile directory and
 * restores it on boot only when the entry is *completely unconfigured*
 * (both routes empty and no named combos) — so a patch that already carries
 * any configuration is never overwritten.
 *
 * Profile location is not guessed: the host exposes `profileContext.dir`
 * (a `@deepseek-ai/dsh-app-boot` service, present only in a dsh-launched
 * profile). Without it the feature is silently off — no file is read or
 * written. Snapshot writes are atomic (random-suffix temp + rename).
 */
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
/** Snapshot filename inside the active profile directory. */
export const SNAPSHOT_FILENAME = 'dsh-orchestrator.config.json';
/** Namespace of this plugin's config entry (matches `name` in index.ts). */
export const CONFIG_NAMESPACE = 'dsh-orchestrator';
/**
 * The full boot restore: resolve the snapshot, check the live config is
 * completely unconfigured, and write all model fields back with one mutate.
 * Exported so the real restore path is driven directly by tests.
 */
export async function restoreConfigSnapshot(ctx, config) {
    const path = snapshotPath(ctx);
    if (path === undefined)
        return {};
    if (!isUnconfigured(config))
        return {};
    const snapshot = readSnapshot(path);
    if (snapshot === undefined)
        return {};
    const settings = ctx.get('settings');
    if (settings === undefined)
        return {};
    try {
        await settings.mutate(CONFIG_NAMESPACE, opsFromSnapshot(snapshot, config));
        return { path };
    }
    catch (error) {
        return { error: error instanceof Error ? error.message : String(error) };
    }
}
function isRecord(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}
/** Absolute snapshot path for a profile directory. */
export function snapshotPathOf(profileDir) {
    return join(profileDir, SNAPSHOT_FILENAME);
}
/** Resolve the snapshot path from the host context, or undefined when unavailable. */
export function snapshotPath(ctx) {
    const profile = ctx.get('profileContext');
    if (profile === undefined || typeof profile.dir !== 'string' || profile.dir === '') {
        ctx.logger?.info?.('dsh-orchestrator: no profileContext; config snapshot disabled');
        return undefined;
    }
    return snapshotPathOf(profile.dir);
}
/** Extract the model-related fields from a live Config (Volatile leaves via .get()). */
export function snapshotFromConfig(config) {
    const route = (r) => ({
        provider: r.provider.get(), model: r.model.get(), effort: r.effort.get(),
    });
    return {
        planner: route(config.planner),
        executor: route(config.executor),
        combos: config.combos.get(),
        executorStepCap: config.executorStepCap.get(),
        toolFailThreshold: config.toolFailThreshold.get(),
        maxReviewRounds: config.maxReviewRounds.get(),
        workspaceScoped: config.workspaceScoped.get(),
        workspaces: config.workspaces.get(),
        plannerSkills: config.plannerSkills.get(),
    };
}
/**
 * True when the config is completely unconfigured: no planner route, no
 * executor route, no named combos. Any other state is left untouched.
 */
export function isUnconfigured(config) {
    const noRoute = (r) => r.provider.get().trim() === '' && r.model.get().trim() === '';
    const combos = config.combos.get();
    const noCombos = combos === undefined || (isRecord(combos) && Object.keys(combos).length === 0);
    return noRoute(config.planner) && noRoute(config.executor) && noCombos;
}
/**
 * Convert a snapshot to path-addressed settings ops for one `settings.mutate` call.
 * `workspaces` is only restored when the live config has no workspace overrides:
 * a user who cleared the global route but kept a workspace override must not
 * have that override replaced by an older snapshot.
 */
export function opsFromSnapshot(snapshot, config) {
    const ops = [];
    const set = (path, value) => ops.push({ op: 'set', path, value });
    for (const role of ['planner', 'executor']) {
        const r = snapshot[role];
        for (const field of ['provider', 'model', 'effort'])
            set([role, field], r[field]);
    }
    set(['combos'], snapshot.combos ?? {});
    const fields = ['executorStepCap', 'toolFailThreshold', 'maxReviewRounds', 'workspaceScoped', 'plannerSkills'];
    for (const field of fields)
        set([field], snapshot[field]);
    const currentWorkspaces = config.workspaces.get();
    if (isRecord(currentWorkspaces) && Object.keys(currentWorkspaces).length > 0) {
        // Leave non-empty workspace overrides untouched.
    }
    else {
        set(['workspaces'], snapshot.workspaces ?? {});
    }
    return ops;
}
/** Read a snapshot; malformed JSON or a non-object is ignored (returns undefined). */
export function readSnapshot(path) {
    if (!existsSync(path))
        return undefined;
    try {
        const parsed = JSON.parse(readFileSync(path, 'utf8'));
        return isRecord(parsed) ? parsed : undefined;
    }
    catch {
        return undefined;
    }
}
/** Atomic write: random-suffix temp in the same directory, then rename. */
export function writeSnapshot(path, snapshot) {
    const temp = `${path}.${process.pid}.${Date.now()}.tmp`;
    writeFileSync(temp, JSON.stringify(snapshot, null, 2) + '\n', 'utf8');
    renameSync(temp, path);
}
/** Stable JSON for de-dup: identical snapshots must not rewrite the file. */
export function snapshotFingerprint(snapshot) {
    return JSON.stringify(snapshot);
}
export function saveSnapshotIfChanged(path, config, state) {
    // An empty config must never overwrite a real snapshot: at boot the host
    // emits a document-updated event before restore, while this.config is still
    // empty. Writing then would clobber the saved routes before we read them.
    if (isUnconfigured(config))
        return false;
    const fingerprint = snapshotFingerprint(snapshotFromConfig(config));
    if (fingerprint === state.fingerprint)
        return false;
    writeSnapshot(path, snapshotFromConfig(config));
    state.fingerprint = fingerprint;
    return true;
}
