import { parseClientRequest } from './quota-rpc.js';
import { decisionStatsOf } from './decision-stats.js';
/** Exact path of the stats endpoint. */
export const DECISION_STATS_API_PATH = '/api/dsh-orchestrator/decision-stats';
const METHOD = DECISION_STATS_API_PATH.slice('/api/'.length);
const EMPTY = {
    enabled: false,
    sites: {
        classify: { calls: 0, failures: 0, p50: undefined, p95: undefined, compared: 0, agreed: 0 },
        review: { calls: 0, failures: 0, p50: undefined, p95: undefined, compared: 0, agreed: 0 },
        goal: { calls: 0, failures: 0, p50: undefined, p95: undefined, compared: 0, agreed: 0 },
    },
    window: { from: undefined, to: undefined, events: 0 },
};
function isRecord(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}
/** Register the stats route. A seam-less context skips registration. */
export function registerDecisionStatsRpc(ctx, source) {
    const connection = ctx.connection;
    if (connection?.fetch?.register === undefined)
        return;
    connection.fetch.register({
        path: DECISION_STATS_API_PATH,
        methods: ['POST'],
        requestBody: 'buffered',
        async fetch(request) {
            if (request.headers.get('content-type')?.split(';', 1)[0]?.trim().toLowerCase() !== 'application/json') {
                return Response.json({ error: 'unsupported_media_type' }, { status: 415 });
            }
            let raw;
            try {
                raw = await request.json();
            }
            catch {
                return Response.json({ error: 'invalid_json' }, { status: 400 });
            }
            let rpcId = isRecord(raw) && typeof raw.rpcId === 'string' ? raw.rpcId : undefined;
            try {
                const envelope = await parseClientRequest(raw, METHOD);
                if (!envelope.success || envelope.data.method !== METHOD) {
                    return Response.json({ error: 'invalid_rpc_envelope' }, { status: 400 });
                }
                rpcId = envelope.data.rpcId;
                request.signal.throwIfAborted();
                if (!isRecord(envelope.data.payload) || Object.keys(envelope.data.payload).length > 0) {
                    return Response.json({ type: 'server-response', rpcId, result: { ok: false, error: { code: 'invalid_input', message: 'payload must be {}', details: {} } } });
                }
                const value = source.isEnabled() ? decisionStatsOf(await source.readAll()) : { ...EMPTY, enabled: false };
                return Response.json({ type: 'server-response', rpcId, result: { ok: true, value } });
            }
            catch (error) {
                return Response.json({
                    type: 'server-response',
                    rpcId,
                    result: { ok: false, error: { code: 'io_error', message: error instanceof Error ? error.message : String(error), details: {} } },
                });
            }
        },
    });
}
