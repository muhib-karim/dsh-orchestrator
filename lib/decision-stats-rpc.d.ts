import type { Context } from '@deepseek-ai/cordis';
import type { DecisionEvent } from './decision/log.js';
/** Exact path of the stats endpoint. */
export declare const DECISION_STATS_API_PATH = "/api/dsh-orchestrator/decision-stats";
/** What the route needs from the log: a read of already-validated events. */
export interface DecisionStatsSource {
    readAll(): Promise<DecisionEvent[]>;
    /** Live master switch; off answers zeros without touching the file. */
    isEnabled(): boolean;
}
/** Register the stats route. A seam-less context skips registration. */
export declare function registerDecisionStatsRpc(ctx: Context, source: DecisionStatsSource): void;
