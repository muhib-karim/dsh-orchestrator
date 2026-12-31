/**
 * User-editable configuration for the orchestrator virtual provider.
 *
 * Every leaf field is `.volatile()`: dsh-settings projects the static schema
 * into the entry's settings form, and volatile-only edits swap the live
 * references in place (no plugin remount). Values are read through `.get()`.
 *
 * Empty provider/model/effort strings are sentinels: the actual planner and
 * executor routes are chosen on the settings page before the virtual model is
 * useful. The numeric limits are scaffolding for the future orchestration loop.
 *
 * Two layers, both persisted in the profile's cordis patch file:
 *
 * - the top-level fields are the **global** values and the first (default)
 *   combination, whose virtual model id is `orchestrator`;
 * - `combos` holds additional named combinations, exposed as virtual models
 *   `orchestrator-<name>`. A combination is just a planner/executor route pair;
 *   the enable switch and loop thresholds stay global across combinations;
 * - `workspaces` holds per-workspace overrides keyed by the session's absolute
 *   working directory, and `workspaceScoped` (default on) decides whether the
 *   overrides apply at all. They only affect the default combination.
 *
 * The loop resolves one combination's routes plus `workspaces[cwd]` for the
 * default combination per session, so two workspaces can run the same plugin
 * with different planner/executor routes. Keeping the overrides inside this
 * entry (rather than in files of their own) is what lets the settings form stay
 * the only writer: the profile patch already is a file, and it is the one
 * document the config editor validates and reloads.
 */
import z from '@deepseek-ai/schemastery';
/** Prefix of every non-default virtual model id. */
export const COMBO_PREFIX = 'orchestrator-';
/** Virtual model id of the first, fixed combination (the top-level routes). */
export const DEFAULT_COMBO = 'orchestrator';
/** A partial route inside a workspace override: every key optional, no defaults. */
const OverrideRoute = z.object({
    provider: z.string(),
    model: z.string(),
    effort: z.string(),
});
/**
 * DSH Go native settings: a model id field carrying this `extra` metadata gets
 * a model picker row next to its sibling provider field, opening the app's
 * native model sheet. The plain text fields stay editable.
 */
const DSH_GO_MODEL_META = { 'dsh-go/model': { providerField: 'provider' } };
/**
 * Thinking levels offered for a route. The allowed ids differ per model
 * (for example DeepSeek V4.1 accepts `off`..`max`, GPT-6 starts at `low`);
 * an unsupported level is rejected by the provider when the step runs.
 * The empty value keeps the model's own default.
 */
const EFFORT_CHOICES = ['', 'off', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max'];
const EFFORT_LABELS = {
    '': 'Model default',
    off: 'Off',
    minimal: 'Minimal',
    low: 'Low',
    medium: 'Medium',
    high: 'High',
    xhigh: 'Extra high',
    max: 'Max',
};
const EffortUnion = z.union(EFFORT_CHOICES.map(value => z.const(value).description(EFFORT_LABELS[value])));
// Typed as a plain string so existing RouteConfig / ComboConfig code keeps compiling.
const EffortSchema = EffortUnion;
/** Route schema shared by the top-level default combo and named combos. */
const RouteSchema = z.object({
    provider: z.string().default('').description('Provider').volatile(),
    model: z.string().default('').description('Model').extra('extra', DSH_GO_MODEL_META).volatile(),
    effort: EffortSchema.default('').description('Thinking level').volatile(),
});
/** Plain fields: the enclosing `combos` dict is already volatile. */
const ComboRouteSchema = z.object({
    provider: z.string().default('').description('Provider'),
    model: z.string().default('').description('Model').extra('extra', DSH_GO_MODEL_META),
    effort: EffortSchema.default('').description('Thinking level'),
});
const ComboSchema = z.object({
    planner: ComboRouteSchema,
    executor: ComboRouteSchema,
});
const WorkspaceOverrideConfig = z.object({
    planner: OverrideRoute,
    executor: OverrideRoute,
    enabled: z.boolean(),
    executorStepCap: z.number(),
    toolFailThreshold: z.number(),
    maxReviewRounds: z.number(),
    // Same sentinel as the global field: '' = inherit the global ask style.
    askStyle: z.string().default(''),
});
export const Config = z.object({
    planner: RouteSchema,
    executor: RouteSchema,
    combos: z.dict(ComboSchema).default({}).volatile(),
    enabled: z.boolean().default(false).volatile(),
    executorStepCap: z.number().default(0).volatile(),
    toolFailThreshold: z.number().default(2).volatile(),
    maxReviewRounds: z.number().default(10).volatile(),
    workspaceScoped: z.boolean().default(true).volatile(),
    workspaces: z.dict(WorkspaceOverrideConfig).default({}).volatile(),
    plannerSkills: z.array(z.string()).default([]).volatile(),
    quotaEnabled: z.boolean().default(false).volatile(),
    decisionEnabled: z.boolean().default(false).volatile(),
    decisionClassify: z.boolean().default(false).volatile(),
    decisionReview: z.boolean().default(false).volatile(),
    decisionGoal: z.boolean().default(false).volatile(),
    // `zen` is deliberately absent: it is declared in the backend table but
    // reserved, so it cannot be selected until that release lands.
    decisionBackend: z.union([z.const('native'), z.const('go')]).default('native').volatile(),
    // A closed set, not a free string. Two things go wrong with an arbitrary id:
    // `gemini-decision-1` rides the Go gateway (its wire shape and `x-goog-api-key`
    // header are gateway-specific), so pairing it with `native` would ship the
    // TypeSafe key to `api.typesafe.ai` under two headers and fail open forever;
    // and a floating alias (`jev-latest`) silently changes the model under a
    // deployed config. The empty default means "use the backend's pinned default".
    decisionModel: z.union([
        z.const(''),
        z.const('jev-1.13.0'),
        z.const('jev-1.14'),
        z.const('gemini-decision-1'),
    ]).default('').volatile(),
    decisionTimeoutMs: z.number().default(3000).volatile(),
    decisionReviewMode: z.union([z.const('hint'), z.const('gate')]).default('hint').volatile(),
    decisionReviewThreshold: z.number().default(0.7).volatile(),
    // schemastery has no integer/range chain: the client form validates 1–30,
    // and the log clamps on read so a hand-edited patch cannot widen retention.
    decisionLogRetentionDays: z.number().default(7).volatile(),
    askStyle: z.string().default('').volatile(),
});
