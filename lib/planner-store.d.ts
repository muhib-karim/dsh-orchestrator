/**
 * The directory name for one session's planner artifacts. Session ids are
 * host-assigned, but they are not guaranteed to be filesystem-safe (numeric
 * ids, slugs with slashes), so every character outside `A-Za-z0-9._-` collapses
 * to `-`; the mapping is stable so a session always resolves to one directory.
 * The name is then capped at 80 characters: a very long id would otherwise
 * fail every write with ENAMETOOLONG. Truncation can map two distinct long ids
 * to the same directory (no hash suffix by design — accepted collision risk,
 * ids are host-generated and short in practice).
 */
export declare const SESSION_DIR_MAX_CHARS = 80;
export declare function plannerSessionDirName(sessionId: string): string;
/** Root directory of one session's planner artifacts under the session cwd. */
export declare function plannerStoreDir(cwd: string, sessionId: string): string;
/** One plan's numbered subdirectory under the session root. */
export declare function plannerPlanDir(sessionDir: string, seq: number): string;
/** File name of the plan handed off at round `round` of the current plan. */
export declare function planFileName(round: number): string;
/**
 * File name of the review conclusion that judged round `round`'s work.
 * A send-back writes it from the handoff (round = the round that was judged);
 * an accepted round writes it from the completion path with the same number.
 */
export declare function reviewFileName(round: number): string;
/**
 * Sequence number for a session's NEXT plan: the largest purely numeric
 * subdirectory under `sessionDir` plus one, derived by a readdir scan so a
 * restart (no memory of previous plans) still lands on a fresh number. An
 * absent or unreadable session directory yields 0.
 */
export declare function nextPlanSeq(sessionDir: string): number;
/** Result of one best-effort store operation; `error` carries code + message. */
export type PlannerStoreResult<T> = ({
    ok: true;
} & T) | {
    ok: false;
    error: string;
};
/** A plain artifact write: `ok`, or the filesystem reason it failed. */
export type ArtifactWriteResult = {
    ok: true;
} | {
    ok: false;
    error: string;
};
/**
 * Resolve and create the store directory for the session's next plan:
 * `<cwd>/.orchestrator/planner/<session>/<seq>` where `seq` comes from
 * {@link nextPlanSeq}. Fails closed with the filesystem reason when the
 * directory cannot be created, and refuses a directory that resolves outside
 * the workspace root — after mkdir, `realpathSync` resolves any symlink along
 * the path, so a planted `.orchestrator` or session symlink cannot redirect
 * the writes. Also seeds `<session>/.gitignore` (`*`) so the record never
 * pollutes the user's git workspace; that write is best-effort and ignored on
 * failure.
 */
export declare function openPlannerPlanDir(cwd: string, sessionId: string): PlannerStoreResult<{
    dir: string;
    seq: number;
}>;
/**
 * Write one artifact, creating the directory tree as needed. Returns the
 * filesystem reason on failure (`code: message`) instead of throwing — the
 * caller logs and moves on; the loop itself is never interrupted by a failed
 * record.
 */
export declare function writePlannerArtifact(dir: string, file: string, content: string): ArtifactWriteResult;
