export declare const GIT_INSPECT = "git_inspect";
export interface GitInspectArgs {
    args: string[];
    cwd?: string;
    timeoutMs?: number;
}
export interface GitInspectResult {
    exitCode: number;
    stdout: string;
    stderr: string;
    truncated: boolean;
    timedOut: boolean;
}
/** Validate the git arguments; returns a denial reason or undefined. */
export declare function validateGitArgs(args: readonly string[]): string | undefined;
/** Resolve `cwd` and require it to stay inside `root` (the workspace). */
export declare function insideWorkspace(root: string, cwd: string | undefined): Promise<string>;
/** Run one validated git invocation with the hardened environment. */
export declare function runGitInspect(args: GitInspectArgs, root: string): Promise<GitInspectResult>;
/** The tool definition; registered whenever the orchestrator is active. */
export declare const gitInspectTool: import("@deepseek-ai/dsh-tools").ToolDefinition;
