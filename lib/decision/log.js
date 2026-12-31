/**
 * Local-only decision telemetry.
 *
 * Every decision call appends one `decision` line immediately. When the host
 * later reveals what the planner actually did, a second `compare` line carrying
 * the same `eventId` is appended. Nothing here throws into the caller: the
 * telemetry is advisory, so a full disk, a bad line, or a rename race only
 * produces a `warn` on the plugin logger.
 *
 * The file contains labels, confidences, ids and timings — never message text.
 * Its default home is `~/.dsh/orchestrator/decisions.jsonl`; `DSH_HOME` (when
 * set) replaces `~/.dsh`.
 *
 * @module decision/log
 */
import { appendFile, mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { homedir } from 'node:os';
import { z } from 'zod';
/** Event schema. Zod strips unknown keys, so a future field never breaks a reader. */
export const DecisionEventSchema = z.object({
    ts: z.number().int(),
    type: z.union([z.literal('decision'), z.literal('compare')]),
    eventId: z.string().min(1),
    sessionId: z.string().optional(),
    /** The user message id that triggered the call (classify / goal). */
    messageId: z.string().optional(),
    site: z.enum(['classify', 'review', 'goal']),
    backend: z.string().optional(),
    model: z.string().optional(),
    kind: z.enum(['ok', 'failed', 'off']),
    code: z.string().optional(),
    /** Primary decision label: classify kind / review verdict / goal needs_goal (0|1). */
    primary: z.union([z.string(), z.number()]).optional(),
    confidence: z.number().optional(),
    latencyMs: z.number().optional(),
    truncated: z.boolean().optional(),
    gated: z.boolean().optional(),
    /** compare-only: the planner's label parsed from its own output. */
    plannerKind: z.union([z.string(), z.number()]).optional(),
    agreed: z.boolean().optional(),
    note: z.string().optional(),
});
/** Absolute path of the single append-only log file. */
export function decisionsLogPath(env = process.env) {
    const base = env.DSH_HOME?.trim() !== '' && env.DSH_HOME !== undefined ? env.DSH_HOME : join(homedir(), '.dsh');
    return join(base, 'orchestrator', 'decisions.jsonl');
}
/** One day in epoch ms. */
export const DAY_MS = 86_400_000;
/** Clamp a configured retention to the supported 1–30 day window. */
export function retentionDaysOf(value) {
    return value !== undefined && Number.isFinite(value) ? Math.min(30, Math.max(1, Math.trunc(value))) : 7;
}
/**
 * A file-backed decision log. Writes are serialized through a promise chain so
 * two concurrent tool calls cannot interleave partial lines; `readAll()` waits
 * for that same chain so a caller never sees a half-written event.
 */
export class DecisionLog {
    path;
    logger;
    now;
    fs;
    writes = Promise.resolve();
    /** Date key of the last successful prune (UTC day), so cleanup runs at most once a day. */
    lastCleanupDay;
    constructor(path = decisionsLogPath(), logger, now = Date.now, fs = nodeFs) {
        this.path = path;
        this.logger = logger;
        this.now = now;
        this.fs = fs;
    }
    /** Append one decision event; returns the generated event id for later comparison. */
    append(record) {
        const eventId = `${this.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
        const event = { ...record, ts: this.now(), type: 'decision', eventId };
        this.enqueue(() => this.appendLine(event));
        return eventId;
    }
    /** Append a compare event linked to an earlier decision event. */
    compare(record) {
        const event = { ...record, ts: this.now(), type: 'compare' };
        this.enqueue(() => this.appendLine(event));
    }
    /** Create the parent directory and run a retention sweep (at most once per day). */
    initialize(retentionDays) {
        this.enqueue(async () => {
            await this.fs.mkdir(dirname(this.path), { recursive: true });
            await this.prune(retentionDays);
        });
    }
    /** Read and validate every line; malformed lines are skipped with a warning. */
    async readAll() {
        await this.writes;
        let text;
        try {
            text = await this.fs.readFile(this.path, 'utf8');
        }
        catch (error) {
            if (isNotFound(error))
                return [];
            this.warn('reading decision log failed: %o', error);
            return [];
        }
        const events = [];
        for (const line of text.split('\n')) {
            if (line.trim() === '')
                continue;
            try {
                events.push(DecisionEventSchema.parse(JSON.parse(line)));
            }
            catch (error) {
                this.warn('skipping malformed decision log line: %o', error);
            }
        }
        return events;
    }
    /**
     * Remove events older than `retentionDays` by rewriting the file. A failed
     * sweep is only warned about; the original file stays intact because the
     * rewrite goes through a temp file and an atomic rename.
     */
    async prune(retentionDays) {
        const day = new Date(this.now()).toISOString().slice(0, 10);
        if (this.lastCleanupDay === day)
            return;
        const days = retentionDaysOf(retentionDays);
        let lines;
        let original;
        try {
            original = await this.fs.readFile(this.path, 'utf8');
            lines = original.split('\n').filter(line => line.trim() !== '');
        }
        catch (error) {
            if (!isNotFound(error))
                this.warn('decision log cleanup read failed: %o', error);
            this.lastCleanupDay = day;
            return;
        }
        const cutoff = this.now() - days * DAY_MS;
        const kept = lines.filter(line => {
            try {
                const parsed = z.object({ ts: z.number() }).safeParse(JSON.parse(line));
                return !parsed.success || parsed.data.ts >= cutoff;
            }
            catch {
                // An unparseable line is not evidence of age: keep it so the report
                // script can show it rather than silently losing data.
                return true;
            }
        });
        if (kept.length === lines.length) {
            this.lastCleanupDay = day;
            return;
        }
        try {
            // Another profile may have appended between our read and the rewrite.
            // If the file changed, skip this cycle: append is atomic, rename is not,
            // and losing one event is worse than pruning a day late.
            const current = await this.fs.readFile(this.path, 'utf8');
            if (current !== original)
                return;
            const temp = `${this.path}.${process.pid}.tmp`;
            await this.fs.writeFile(temp, kept.length === 0 ? '' : `${kept.join('\n')}\n`);
            await this.fs.rename(temp, this.path);
            this.lastCleanupDay = day;
        }
        catch (error) {
            this.warn('decision log cleanup rewrite failed: %o', error);
        }
    }
    /** Run a prune before the next append (at most once per day). */
    pruneBeforeWrite(retentionDays) {
        this.enqueue(() => this.prune(retentionDays));
    }
    enqueue(task) {
        this.writes = this.writes.then(task).catch((error) => {
            this.warn('decision log write failed: %o', error);
        });
    }
    async appendLine(event) {
        const parsed = DecisionEventSchema.safeParse(event);
        if (!parsed.success) {
            this.warn('dropping invalid decision event: %o', parsed.error);
            return;
        }
        await this.fs.mkdir(dirname(this.path), { recursive: true });
        await this.fs.appendFile(this.path, `${JSON.stringify(parsed.data)}\n`);
    }
    warn(format, ...args) {
        this.logger?.warn?.(format, ...args);
    }
}
const nodeFs = {
    mkdir: (path, options) => mkdir(path, options),
    appendFile: async (path, data) => { await appendFile(path, data); },
    readFile: async (path, encoding) => readFile(path, encoding),
    writeFile: async (path, data) => { await writeFile(path, data); },
    rename: async (from, to) => { await rename(from, to); },
};
function isNotFound(error) {
    return error instanceof Error && error.code === 'ENOENT';
}
