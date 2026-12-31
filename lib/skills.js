const SKILL_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export function isSkillName(name) {
    return SKILL_NAME.test(name);
}
/**
 * Parse a plan's `## Proof` declaration. `required` counts only as a
 * standalone word inside the section (a template placeholder like
 * `<required | none — …>` does not trigger); the section runs to the next
 * `## ` heading or the end of the plan, never just to the line end.
 */
export function parsePlanProof(plan) {
    // A template placeholder line (`<required | none — …>`) never triggers, even
    // though its explanation text contains a standalone `required`.
    const isPlaceholderLine = (text) => text.split('\n').some(line => /^\s*</.test(line) && /required/im.test(line));
    // Single-line form first: `## Proof: required` / `## Proof — none`.
    const inline = /^##\s*Proof\s*[:\u2014-]\s*(.+)$/im.exec(plan);
    if (inline !== null)
        return !isPlaceholderLine(inline[1]) && /(?<![\w<-])required(?![\w-])/im.test(inline[1]) ? 'required' : 'none';
    const heading = /^##\s*Proof\s*$/im.exec(plan);
    if (heading === undefined || heading === null)
        return 'none';
    const rest = plan.slice(heading.index + heading[0].length);
    const next = /^##\s/im.exec(rest);
    const section = next === null ? rest : rest.slice(0, next.index);
    if (isPlaceholderLine(section))
        return 'none';
    return /(?<![\w<-])required(?![\w-])/im.test(section) ? 'required' : 'none';
}
/** Normalize configured skill names: trim, lowercase, drop invalid entries, deduplicate. */
export function normalizeConfiguredSkills(raw) {
    if (!Array.isArray(raw))
        return [];
    const seen = new Set();
    const out = [];
    for (const item of raw) {
        if (typeof item !== 'string')
            continue;
        const normalized = item.trim().toLowerCase();
        if (!isSkillName(normalized) || seen.has(normalized))
            continue;
        seen.add(normalized);
        out.push(normalized);
    }
    return out;
}
function escapeAttr(value) {
    return value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
}
function escapeText(value) {
    return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}
function renderResourceHint(skill) {
    const base = skill.resourceBase;
    if (base === undefined) {
        return [
            `Resources for this skill are managed by provider "${escapeText(skill.provider)}".`,
            'Load referenced resources only as needed.',
        ];
    }
    switch (base.kind) {
        case 'directory':
            return [
                `Base directory for this skill: ${escapeText(base.path)}`,
                'Resolve relative paths mentioned by this skill against the base directory before using them. Load referenced resources only as needed.',
            ];
        case 'url':
            return [
                `Base URL for this skill: ${escapeText(base.url)}`,
                'Resolve relative URLs mentioned by this skill against the base URL before using them. Load referenced resources only as needed.',
            ];
        case 'opaque':
            return [
                `Resources for this skill: ${escapeText(base.description)}`,
                'Load referenced resources only as needed.',
            ];
    }
}
/** Render one loaded skill into the canonical `<skill_content>` wrapper. */
export function renderSkillContent(skill) {
    const resourceHint = renderResourceHint(skill);
    return [
        `<skill_content name="${escapeAttr(skill.name)}">`,
        '<skill_resources>',
        ...resourceHint,
        '</skill_resources>',
        '',
        '<skill_instructions>',
        skill.content,
        '</skill_instructions>',
        '</skill_content>',
    ].join('\n');
}
function escapeRegex(raw) {
    return raw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
function mentionPatternsFor(name) {
    if (name.includes('-')) {
        const joined = name.split('-').map(escapeRegex).join('(?:-|\\s+)');
        return [new RegExp(`(?<![a-z0-9_/-])${joined}(?![a-z0-9_-])`, 'i')];
    }
    const escaped = escapeRegex(name);
    return [
        new RegExp(`\`${escaped}\``, 'i'),
        new RegExp(`(?<![a-z0-9_/-])${escaped}\\s*(?:skill|技能)(?![a-z0-9_-])`, 'i'),
        new RegExp(`(?:用|使用|调用|加载|启用|按照?|跑(?:一下|下)?|走(?:一下|下)?)\\s*(?:一下\\s*|下\\s*)?(?:[a-z0-9_\`-]+(?:\\s+[a-z0-9_\`-]+){0,3}\\s*(?:[、,，]|和|与|及|跟)\\s*){0,4}(?:the\\s+)?(?<!/)${escaped}(?![a-z0-9_-])`, 'i'),
        new RegExp(`(?<![a-z0-9_-])(?:use|run|load|invoke|call)\\s+(?:the\\s+)?(?<!/)${escaped}\\s+skill(?![a-z0-9_-])`, 'i'),
    ];
}
/**
 * Match user-only skill mentions in user / steering prose, skipping `/name`
 * slash gestures (which `@deepseek-ai/dsh-tool-skill` already injects).
 */
export function matchMentionedUserOnlySkills(messages, userOnlyNames) {
    const texts = [];
    for (const message of messages) {
        const kind = message.source?.kind;
        if (kind !== 'user' && kind !== 'steering')
            continue;
        for (const block of message.content ?? []) {
            if (block.type === 'text' && typeof block.text === 'string' && block.text !== '') {
                texts.push(block.text);
            }
        }
    }
    if (texts.length === 0)
        return [];
    const combined = texts.join('\n');
    const matched = [];
    const seen = new Set();
    for (const rawName of userOnlyNames) {
        const name = rawName.trim().toLowerCase();
        if (!isSkillName(name) || seen.has(name))
            continue;
        seen.add(name);
        if (mentionPatternsFor(name).some(re => re.test(combined))) {
            matched.push(name);
        }
    }
    return matched;
}
/** Skill names already injected in the current step's message batch. */
export function injectedSkillNamesIn(messages) {
    const names = new Set();
    for (const message of messages) {
        const source = message.source;
        if (source?.kind === 'skill-invocation' && typeof source.name === 'string') {
            names.add(source.name);
        }
    }
    return names;
}
const DEPENDENCY_METADATA_KEYS = ['depends', 'dependencies', 'requires', 'skills'];
const SKILL_TOOL_CLAUSE = /call(?:s|ing)?\s+the\s+skill\s+tool\b[^.\n;]*/gi;
const QUOTED_SKILL_NAME = /["'`]([a-z0-9]+(?:-[a-z0-9]+)*)["'`]/gi;
/**
 * Extract dependent skill names from structured frontmatter metadata
 * (`depends` / `dependencies` / `requires` / `skills`) and prose clauses
 * such as `Call the Skill tool with "grilling".`.
 */
export function extractSkillDependencies(skill) {
    const deps = [];
    const seen = new Set();
    const add = (raw) => {
        const normalized = raw.trim().toLowerCase();
        if (!isSkillName(normalized) || seen.has(normalized))
            return;
        seen.add(normalized);
        deps.push(normalized);
    };
    if (typeof skill.metadata === 'object' && skill.metadata !== null) {
        for (const key of DEPENDENCY_METADATA_KEYS) {
            const value = skill.metadata[key];
            if (typeof value === 'string') {
                add(value);
            }
            else if (Array.isArray(value)) {
                for (const item of value) {
                    if (typeof item === 'string')
                        add(item);
                }
            }
        }
    }
    if (typeof skill.content === 'string' && skill.content !== '') {
        for (const clauseMatch of skill.content.matchAll(SKILL_TOOL_CLAUSE)) {
            for (const quotedMatch of clauseMatch[0].matchAll(QUOTED_SKILL_NAME)) {
                const candidate = quotedMatch[1];
                if (candidate !== undefined)
                    add(candidate);
            }
        }
    }
    return deps;
}
/** Extract dependent skill names referenced inside already-injected `skill-invocation` messages. */
export function extractDependenciesFromInjectedMessages(messages) {
    const deps = [];
    const seen = new Set();
    for (const message of messages) {
        const source = message.source;
        if (source?.kind !== 'skill-invocation')
            continue;
        for (const block of message.content ?? []) {
            if (block.type !== 'text' || typeof block.text !== 'string')
                continue;
            for (const dep of extractSkillDependencies({ content: block.text })) {
                if (!seen.has(dep)) {
                    seen.add(dep);
                    deps.push(dep);
                }
            }
        }
    }
    return deps;
}
/** Skill names already present in the visible session surface. */
export function visibleSkillInvocationsIn(session) {
    const names = new Set();
    const nodes = session.surface?.nodes;
    if (nodes === undefined || typeof session.eventAt !== 'function')
        return names;
    for (const seq of nodes) {
        const event = session.eventAt(seq);
        if (event === undefined || event.type !== 'user/message')
            continue;
        const source = event.data?.source;
        if (source?.kind === 'skill-invocation' && typeof source.name === 'string') {
            names.add(source.name);
        }
    }
    return names;
}
