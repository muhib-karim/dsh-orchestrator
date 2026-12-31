/**
 * Pure helpers for planner skill matching, deduplication, and `<skill_content>`
 * rendering.
 *
 * Runtime imports from `@deepseek-ai/dsh-skill` are deliberately avoided here
 * (type-only imports only) so Desktop's dual-closure guard never breaks on a
 * nested `@deepseek-ai/*` copy.
 */
import type { UserMessage } from '@deepseek-ai/dsh-llm';
import type { Session } from '@deepseek-ai/dsh-session';
import type { SkillDefinition } from '@deepseek-ai/dsh-skill';
export declare function isSkillName(name: string): boolean;
/**
 * Parse a plan's `## Proof` declaration. `required` counts only as a
 * standalone word inside the section (a template placeholder like
 * `<required | none — …>` does not trigger); the section runs to the next
 * `## ` heading or the end of the plan, never just to the line end.
 */
export declare function parsePlanProof(plan: string): 'required' | 'none';
/** Normalize configured skill names: trim, lowercase, drop invalid entries, deduplicate. */
export declare function normalizeConfiguredSkills(raw: readonly string[] | undefined): string[];
/** Render one loaded skill into the canonical `<skill_content>` wrapper. */
export declare function renderSkillContent(skill: Pick<SkillDefinition, 'name' | 'provider' | 'resourceBase' | 'content'>): string;
/**
 * Match user-only skill mentions in user / steering prose, skipping `/name`
 * slash gestures (which `@deepseek-ai/dsh-tool-skill` already injects).
 */
export declare function matchMentionedUserOnlySkills(messages: readonly UserMessage[], userOnlyNames: readonly string[]): string[];
/** Skill names already injected in the current step's message batch. */
export declare function injectedSkillNamesIn(messages: readonly UserMessage[]): Set<string>;
/**
 * Extract dependent skill names from structured frontmatter metadata
 * (`depends` / `dependencies` / `requires` / `skills`) and prose clauses
 * such as `Call the Skill tool with "grilling".`.
 */
export declare function extractSkillDependencies(skill: Pick<SkillDefinition, 'content' | 'metadata'>): string[];
/** Extract dependent skill names referenced inside already-injected `skill-invocation` messages. */
export declare function extractDependenciesFromInjectedMessages(messages: readonly UserMessage[]): string[];
/** Skill names already present in the visible session surface. */
export declare function visibleSkillInvocationsIn(session: Session): Set<string>;
