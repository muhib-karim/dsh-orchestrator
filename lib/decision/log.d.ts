import { z } from 'zod';
/** Event schema. Zod strips unknown keys, so a future field never breaks a reader. */
export declare const DecisionEventSchema: z.ZodObject<{
    ts: z.ZodNumber;
    type: z.ZodUnion<readonly [z.ZodLiteral<"decision">, z.ZodLiteral<"compare">]>;
    eventId: z.ZodString;
    sessionId: z.ZodOptional<z.ZodString>;
    messageId: z.ZodOptional<z.ZodString>;
    site: z.ZodEnum<{
        classify: "classify";
        review: "review";
        goal: "goal";
    }>;
    backend: z.ZodOptional<z.ZodString>;
    model: z.ZodOptional<z.ZodString>;
    kind: z.ZodEnum<{
        off: "off";
        ok: "ok";
        failed: "failed";
    }>;
    code: z.ZodOptional<z.ZodString>;
    primary: z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodNumber]>>;
    confidence: z.ZodOptional<z.ZodNumber>;
    latencyMs: z.ZodOptional<z.ZodNumber>;
    truncated: z.ZodOptional<z.ZodBoolean>;
    gated: z.ZodOptional<z.ZodBoolean>;
    plannerKind: z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodNumber]>>;
    agreed: z.ZodOptional<z.ZodBoolean>;
    note: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export type DecisionEvent = z.infer<typeof DecisionEventSchema>;
/** What the plugin passes to the log for one call result. */
export interface DecisionRecord extends Omit<DecisionEvent, 'ts' | 'type' | 'eventId'> {
}
/** Minimal logger seam; a warn-only logger is all this module needs. */
export interface LogWarn {
    warn?: (format: string, ...args: unknown[]) => void;
}
/** Absolute path of the single append-only log file. */
export declare function decisionsLogPath(env?: NodeJS.ProcessEnv): string;
/** One day in epoch ms. */
export declare const DAY_MS = 86400000;
/** Clamp a configured retention to the supported 1–30 day window. */
export declare function retentionDaysOf(value: number | undefined): number;
/**
 * A file-backed decision log. Writes are serialized through a promise chain so
 * two concurrent tool calls cannot interleave partial lines; `readAll()` waits
 * for that same chain so a caller never sees a half-written event.
 */
export declare class DecisionLog {
    readonly path: string;
    private readonly logger?;
    private readonly now;
    private readonly fs;
    private writes;
    /** Date key of the last successful prune (UTC day), so cleanup runs at most once a day. */
    private lastCleanupDay;
    constructor(path?: string, logger?: LogWarn | undefined, now?: () => number, fs?: LogFs);
    /** Append one decision event; returns the generated event id for later comparison. */
    append(record: DecisionRecord): string;
    /** Append a compare event linked to an earlier decision event. */
    compare(record: DecisionRecord & {
        eventId: string;
    }): void;
    /** Create the parent directory and run a retention sweep (at most once per day). */
    initialize(retentionDays: number): void;
    /** Read and validate every line; malformed lines are skipped with a warning. */
    readAll(): Promise<DecisionEvent[]>;
    /**
     * Remove events older than `retentionDays` by rewriting the file. A failed
     * sweep is only warned about; the original file stays intact because the
     * rewrite goes through a temp file and an atomic rename.
     */
    prune(retentionDays: number): Promise<void>;
    /** Run a prune before the next append (at most once per day). */
    pruneBeforeWrite(retentionDays: number): void;
    private enqueue;
    private appendLine;
    private warn;
}
/** File operations this module uses, injectable for tests. */
export interface LogFs {
    mkdir(path: string, options: {
        recursive: true;
    }): Promise<string | undefined>;
    appendFile(path: string, data: string): Promise<void>;
    readFile(path: string, encoding: 'utf8'): Promise<string>;
    writeFile(path: string, data: string): Promise<void>;
    rename(from: string, to: string): Promise<void>;
}
