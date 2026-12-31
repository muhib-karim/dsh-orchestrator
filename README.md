# @muhib-karim/dsh-orchestrator

A **planner → executor → review** loop for DeepSeek Harness (DSH): a strong model plans and reviews, a cheaper model does the work. Every plan is reviewed before it is accepted, so the expensive model spends its turns thinking while the cheap one spends its turns typing.

This is a fork of [fan56/dsh-orchestrator](https://github.com/fan56/dsh-orchestrator) (v1.6.1, Apache-2.0), adapted for **DSH Go on Android**: the planner and executor models and their thinking levels can now be picked from the phone app's native settings form.

## What this fork adds

- **Native DSH Go model picker.** The planner and executor `model` fields carry the DSH Go schema metadata `dsh-go/model` (`providerField: provider`), so the app's plugin settings form shows a **Model** row that opens the native model sheet (pick provider → model). The plain provider/model text fields stay editable.
- **Thinking level as a choice field.** `effort` is a fixed set (`Model default`, `Off`, `Minimal`, `Low`, `Medium`, `High`, `Extra high`, `Max`) so the phone shows a picker sheet instead of a text field.
- **English-first docs and package name** (`@muhib-karim/dsh-orchestrator`), built `lib/` committed so the plugin installs straight from GitHub.
- **Native DSH Go Planner | Executor panel (`dshGo` manifest + `ctx.dshGo`)** — an **AI Pair** capsule above the composer opens a native sheet with two columns: left **Planner**, right **Executor**. Each column has a **Provider** dropdown, a **Model** dropdown (all models of the host catalog for that provider) and a **Thinking level** dropdown (`Model default`, `Off`, `Minimal`, `Low`, `Medium`, `High`, `Extra high`, `Max`). Picks write the orchestrator config live through `settings.mutate` — no restart, no YAML. A **Refresh** button reloads the catalog; the panel also appears in the chat plugin sheet (`Planner & Exec`). Hosts without the dsh-go bridge simply skip this part.

- **Save as combo** in the AI Pair panel: type a combo name and tap *Save as combo* — the current planner/executor pair is stored in `config.combos.<name>` and appears in the DSH Go model picker as **Orchestrator · <name>** (same as `/orchestrator on <name>`).

## Install

```bash
# session host profile (DSH Web / DSH Go local engine / VM)
dsh plugin --profile web add github:muhib-karim/dsh-orchestrator
```

Restart the engine after installing. In DSH Go the plugin's settings live under **Settings › Engine parameters › Plugins › Orchestrator**.

## Use

Turn it on in one of three ways:

- open the model picker and pick **Orchestrator** (or a named combo `Orchestrator · <name>`);
- run `/orchestrator on` (or `/orchestrator on <name>` for a named combination);
- tick **Enable Orchestrator** in the session's model menu.

A round looks like this: you describe the task → the planner writes a plan (asking questions first if the requirement is unclear) → the executor carries the plan out → the planner reviews the result → pass, it is delivered; fail, it goes back for another round.

| Command | Effect |
|---|---|
| `/orchestrator on [name]` | activate at the next accepted step; pick a named combination |
| `/orchestrator off` | deactivate; the model is left alone |
| `/orchestrator status` | role, executor steps, failures, current combo |
| `/orchestrator config` | configuration wizard |

### Models and thinking levels

Two routes, each `{ provider, model, effort }`:

| Field | Meaning |
|---|---|
| `planner` | model that reads, plans and reviews; it does not run commands or write files |
| `executor` | model that does every write, command and test |
| `effort` | thinking level, passed as the reasoning effort. Empty = the model's own default. Not every model accepts every level: GPT-6 (Astra) supports `low`…`max`, DeepSeek V4.1 / GLM 5.3 support `off`…`max` |
| `enabled` | master switch; off makes the plugin inert |
| `combos` | extra named pairs, shown in the picker as `Orchestrator · <name>` |

YAML form (profile `cordis.patch.yml`):

```yaml
- id: dsh-orchestrator
  name: '@muhib-karim/dsh-orchestrator'
  config:
    enabled: true
    planner:  { provider: codex-chatgpt, model: gpt-6.3-astra, effort: high }
    executor: { provider: vultr, model: deepseek-v4.1-flash-1214, effort: low }
    combos:
      astra-max:
        planner:  { provider: codex-chatgpt, model: gpt-6.3-astra, effort: max }
        executor: { provider: vultr, model: deepseek-v4.1-flash-1214, effort: low }
```

## Notes

- The planner only reads, asks, writes the plan and reviews; the executor reports back instead of asking.
- Only two roles: the planner is also the reviewer; there are no parallel executors.
- Each DSH profile (web / desktop / VM) needs its own install and config.
- Restart the engine after changing this plugin's schema-level settings (provider/model/effort changes made from the settings form are live).

## Credits and license

Based on [fan56/dsh-orchestrator](https://github.com/fan56/dsh-orchestrator) by fliu56, Apache-2.0. Original README and docs remain in this repository's `docs/`.
