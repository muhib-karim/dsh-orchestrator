import type { Context } from '@deepseek-ai/cordis';
/** Exact path of the upgrade endpoint. */
export declare const UPGRADE_API_PATH = "/api/dsh-orchestrator/upgrade";
/** What `check` answers: the installed version, npmjs latest, and the comparison. */
export interface UpgradeCheckReply {
    current: string;
    latest: string;
    updateAvailable: boolean;
}
/** What `run` answers after a successful upgrade. */
export interface UpgradeRunReply {
    version: string;
}
/**
 * Numeric-triple semver comparison: every numeric part must be greater; on an
 * equal triple a prerelease ranks below the release, and two prereleases
 * compare by dot-separated identifiers (numeric ones numerically and below
 * alphanumeric ones). Malformed input is never "newer".
 */
export declare function isNewerVersion(candidate: string, installed: string): boolean;
/** This package's installed version, read from the package.json one level above lib/. */
export declare function installedVersionOf(moduleUrl: string): string;
/** The context slice this module reads; every service is optional. */
export interface UpgradeContext {
    get(name: 'profileContext'): {
        dir?: unknown;
    } | undefined;
    get(name: string): unknown;
    logger?: {
        warn?: (format: string, ...args: unknown[]) => void;
    };
}
/** Minimal spawn result the service drains; matches child_process.SpawnProcess closely enough to stub. */
export interface SpawnedProcess {
    stdout: {
        on(event: 'data', listener: (chunk: Buffer | string) => void): void;
    };
    stderr: {
        on(event: 'data', listener: (chunk: Buffer | string) => void): void;
    };
    once(event: 'error', listener: (error: Error) => void): void;
    on(event: 'close', listener: (code: number | null, signal: NodeJS.Signals | null) => void): void;
    kill(signal?: NodeJS.Signals | number): boolean;
}
export type SpawnLike = (command: string, args: readonly string[], options: {
    cwd: string;
}) => SpawnedProcess;
/**
 * The service behind the upgrade endpoint. Plain class (not a cordis
 * Service): the route registration owns the lifetime, and every ambient
 * dependency (fetch, spawn, existsSync) arrives through the constructor so
 * tests can stub them. Never throws from `check`/`run` — failures surface as
 * UpgradeRpcError, which the route handler wraps into the error envelope.
 */
export declare class UpgradeService {
    private readonly ctx;
    private readonly fetchImpl;
    private readonly spawnImpl;
    private readonly existsImpl;
    private readonly env;
    private readonly moduleUrl;
    private readonly options;
    /** One upgrade at a time, process-wide. */
    private running;
    constructor(ctx: UpgradeContext, fetchImpl?: typeof fetch, spawnImpl?: SpawnLike, existsImpl?: (path: string) => boolean, env?: NodeJS.ProcessEnv, moduleUrl?: string, options?: {
        checkTimeoutMs?: number;
        runTimeoutMs?: number;
    });
    /** Compare the installed version with npmjs `latest`. Throws on network failure. */
    check(): Promise<UpgradeCheckReply>;
    /** Guarded upgrade of this package inside the profile directory. */
    run(target: string): Promise<UpgradeRunReply>;
    /** Spawn pnpm add and settle with the exit code; 10 minutes, then SIGTERM. */
    private execPnpm;
}
/** `{ "packageManager": "pnpm@10.33.0" }` out of .modules.yaml's JSON-flavoured text. */
export declare function packageManagerOf(text: string): string;
/** PNPM_PATH → /opt/homebrew/bin/pnpm → bare `pnpm` (resolved by spawn over PATH). */
export declare function resolvePnpmCommand(env?: NodeJS.ProcessEnv, exists?: (path: string) => boolean): string;
/**
 * Register the upgrade route. Fired through `ctx.inject(['connection'])` in
 * index.ts. A seam-less context skips registration; every failure inside the
 * handler answers as a structured error envelope instead of throwing.
 */
export declare function registerUpgradeRpc(ctx: Context, service: UpgradeService): void;
