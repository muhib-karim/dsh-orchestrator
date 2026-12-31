/**
 * Per-site aggregation of the decision log for the settings page.
 *
 * Latency percentiles are computed over successful calls only (`failed` has no
 * latency, `off` never reached the wire). Agreement is computed over `compare`
 * events that carry a boolean `agreed`; a decision without a compare is
 * "uncompared" and never counted as a disagreement.
 *
 * @module decision-stats
 */
import type { DecisionSite } from './decision/caller.js';
import type { DecisionEvent } from './decision/log.js';
/** One row of the settings table. */
export interface DecisionSiteStats {
    calls: number;
    failures: number;
    p50: number | undefined;
    p95: number | undefined;
    compared: number;
    agreed: number;
}
/** The full stats reply. */
export interface DecisionStatsReply {
    /** False means the decision layer is off; the table shows a disabled notice. */
    enabled: boolean;
    sites: Record<DecisionSite, DecisionSiteStats>;
    window: {
        from: number | undefined;
        to: number | undefined;
        events: number;
    };
}
/** Nearest-rank percentile; undefined on an empty sample. */
export declare function percentileOf(samples: readonly number[], p: number): number | undefined;
/** Aggregate one log snapshot. A fresh (empty) log answers all zeros. */
export declare function decisionStatsOf(events: readonly DecisionEvent[]): DecisionStatsReply;
/** Retention text shown under the table. */
export declare function retentionText(days: number | undefined): string;
