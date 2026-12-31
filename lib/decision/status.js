/**
 * The `/orchestrator status` decision line, as a pure function.
 *
 * Extracted so the wording is unit-testable without booting a session: the
 * host harness gives a command handler a live `Agent`, and the only thing
 * worth asserting here is the text. The index composes it with
 * `isDecisionConfigured()`, whose answer is cached per plugin instance (a
 * `security` fork+exec per status call would be silly).
 *
 * @module decision/status
 */
import { modelFor, resolveBackend } from './backends.js';
function onOff(value) {
    return value ? 'on' : 'off';
}
/**
 * Render the decision line.
 *
 * - master switch off → `decision: off` (no key probe was run).
 * - on → `decision: on (<backend>/<model>, classify=… review=… goal=…, key=ok|missing)`.
 */
export function decisionStatusText(view) {
    if (!view.enabled)
        return 'decision: off';
    const switches = [
        `classify=${onOff(view.classify)}`,
        `review=${onOff(view.review)}`,
        `goal=${onOff(view.goal)}`,
    ].join(' ');
    // `skip=` only appears once something was actually skipped: with a working
    // key the common line stays exactly as it was, so the acceptance screenshot
    // and the doc snippet do not drift.
    const stats = view.calls === undefined
        ? ''
        : ` calls=${view.calls} fail=${view.failures ?? 0}`
            + ((view.skipped ?? 0) > 0 ? ` skip=${view.skipped ?? 0}` : '');
    return `decision: on (${view.backend}/${view.model}, ${switches}, key=${view.keyOk ? 'ok' : 'missing'}${stats})`;
}
/** How long a *miss* is cached before the key probe runs again. */
export const DECISION_KEY_MISS_TTL_MS = 60_000;
/**
 * Resolve the configured backend/model pair into display labels.
 *
 * `/orchestrator status` is usually asked for *because* something looks wrong,
 * so a bad `decisionBackend`/`decisionModel` must not take the whole report
 * down: the offending value is echoed with `✗` and the layer keeps failing open
 * (the caller re-runs these same resolvers and turns a throw into a skipped
 * attempt). Kept here rather than in `index.ts` so the wording is testable
 * without mounting a session.
 */
export function decisionRouteLabels(configuredBackend, configuredModel) {
    const backendName = configuredBackend?.trim() ?? '';
    const modelName = configuredModel?.trim() ?? '';
    let backend;
    try {
        backend = resolveBackend(backendName);
    }
    catch (error) {
        // The backend itself is unusable, so there is no model in effect to name.
        return {
            backend: undefined,
            // `resolveBackend('')` falls back to native and does not throw, so a
            // throwing backend name is always non-empty here.
            backendLabel: `${backendName} ✗`,
            modelLabel: modelName === '' ? 'model ✗' : `${modelName} ✗`,
            error: error instanceof Error ? error.message : String(error),
        };
    }
    try {
        return { backend, backendLabel: backend.name, modelLabel: modelFor(backend, configuredModel) };
    }
    catch (error) {
        // The backend is fine; only the pin is unservable. Naming the model with a
        // cross says which half of the pair to fix.
        return {
            backend,
            backendLabel: backend.name,
            modelLabel: modelName === '' ? 'model ✗' : `${modelName} ✗`,
            error: error instanceof Error ? error.message : String(error),
        };
    }
}
