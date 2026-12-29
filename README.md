# Skills for Developers

Prototype a UI, review a branch, write a pull request description, or give a teammate an interactive map of your codebase.

## Quick start

From your project directory, run the following command and choose the skills you want to install. The [Skills CLI](https://github.com/vercel-labs/skills) requires Node.js 22.20.0 or later and supports [Codex, Claude Code, Cursor, and other agents](https://github.com/vercel-labs/skills/blob/main/docs/agents.md).

```sh
npx skills@latest add DanilChizhikov/skills
```

To install a specific skill from a tagged release, pass the tag and the skill name.

```sh
npx skills@latest add DanilChizhikov/skills@v0.1.0 --skill design-prototype
```

Add `--list` to see the available skills without installing them. To use a local checkout, pass its path as the source. Running the `design-prototype` and `architecture-overview` scripts requires Python 3.10 or later, and the `lead-agent` panel requires Python 3.9 or later. All of them use only the standard library.

## Find a skill

| What you want to do | Skill | What you get |
| --- | --- | --- |
| Try a UI before implementing it | [`design-prototype`](design-prototype/SKILL.md) | An interactive HTML prototype with element-level comments and a `DESIGN.md` specification after approval |
| Review Unity C# changes and check the fixes | [`code-review-unity`](code-review-unity/SKILL.md), [`re-code-review-unity`](re-code-review-unity/SKILL.md) | Findings on lifecycle, allocations, serialization, and IL2CPP, plus a follow-up review |
| Review .NET C# changes and check the fixes | [`code-review-dotnet`](code-review-dotnet/SKILL.md), [`re-code-review-dotnet`](re-code-review-dotnet/SKILL.md) | Findings on async, concurrency, resource lifetimes, and data access, plus a follow-up review |
| Find unnecessary complexity in a branch | [`kiss-review`](kiss-review/SKILL.md) | Concrete simplifications and trade-offs |
| Prepare a pull request for QA and reviewers | [`create-pr-description`](create-pr-description/SKILL.md) | A QA checklist, risk areas, a reviewer summary, and a Mermaid diagram |
| Help someone navigate an unfamiliar codebase | [`architecture-overview`](architecture-overview/SKILL.md) | A standalone HTML overview with interactive graphs and source file paths |
| Hand work to subagents and stay free to steer it | [`lead-agent`](lead-agent/SKILL.md) | A main session that only manages: it hands out tasks, checks results, and returns work for revision, with a live panel in the browser |

## Usage examples

### `design-prototype`

Build an interactive HTML prototype from an existing project or a new idea. The skill includes templates for desktop apps, responsive websites, game interfaces, phones and foldables, and watches. They share one visual style with light and dark themes, which gives way to the project's own design when it has one.

In Codex, try this from your project directory.

```text
Use $design-prototype to create a mobile prototype for booking an appointment. Include date selection, available time slots, and a confirmation screen.
```

Open the prototype in your browser and use **Comment** to leave feedback on an element. You can edit or delete comments later. The local preview saves them to `feedback.json`. You can also share the standalone `prototype.html` and export comments as JSON. Once you explicitly approve a version, the skill produces `DESIGN.md` and saves the matching HTML and JSON snapshots.

See the [skill instructions](design-prototype/SKILL.md) and [build workflow](design-prototype/references/workflow.md) for the full process.

### Code review

Two pairs of skills review C# diffs and write the review straight into the chat. Each pair has a first review and a re-review. The re-review takes the previous review and the new diff, marks every earlier remark as fixed or not fixed, and lists only new issues. Findings are grouped as Critical, Important, and Style.

| Project | Review | Re-review |
| --- | --- | --- |
| Unity: GC allocations in hot paths, lifecycle, serialization, IL2CPP | [`code-review-unity`](code-review-unity/SKILL.md) | [`re-code-review-unity`](re-code-review-unity/SKILL.md) |
| .NET: async and concurrency, resource leaks, DI lifetimes, data access, security | [`code-review-dotnet`](code-review-dotnet/SKILL.md) | [`re-code-review-dotnet`](re-code-review-dotnet/SKILL.md) |

Without extra context, the skills apply only universal C# rules. To turn on stack-specific checks, add a `project-context.md` to the project describing the project type and platform, async and DI conventions, libraries such as UniTask, Addressables, ASP.NET Core, or EF Core, and the language for the review.

In Codex, try this from your project directory.

```text
Use $code-review-dotnet to review the changes on this branch against master.
```

After you push fixes, pass the previous review to the re-review skill.

```text
Use $re-code-review-dotnet to re-review the latest commits. The previous review is above.
```

### `kiss-review`

Review the changes on the current branch for KISS: whether the complexity in the diff is justified by the actual requirements. The skill works with any language and stack. It determines the base branch, reads the whole change with its callers and configuration, and asks you about intent when the answer could change the verdict. Each finding is marked as PASS, QUESTIONABLE, OVERENGINEERED, or SIMPLIFY, and every proposed simplification comes with code in the project's language and its trade-offs. The report also lists the complex parts that should stay.

Without extra context, the skill detects the stack from the repository and writes in the language of your request. To configure it, add a `project-context.md` to the project with the review language, the default base branch, the stack and platform, performance constraints, and deliberate architecture conventions such as layering or DI boundaries.

In Codex, try this from your project directory.

```text
Use $kiss-review to review the changes on this branch against develop.
```

See the [skill instructions](kiss-review/SKILL.md) for the full criteria.

### `create-pr-description`

Write a pull request description from the changes and commits on the current branch. The skill works with any language and stack. The description has a part for QA that lists what to check, grouped as new, changed, fixed, and rewritten behaviour, plus risk areas written in product terms rather than code. It also has a short summary for the reviewer with the files to start from, and a Mermaid diagram of the structural changes. Pass `--dev` for a shorter format without the QA part, for changes that go to review without testing.

Without extra context, the skill detects the stack from the repository and writes in the language of your request. To configure it, add a `project-context.md` to the project with the description language, the default base branch, how QA receives builds, and an optional path to a team glossary. With a glossary, the skill uses the team's terms in QA-facing text, asks you about concepts the glossary is missing, and appends your answers to it.

In Codex, try this from your project directory.

```text
Use $create-pr-description to write a pull request description for this branch.
```

See the [skill instructions](create-pr-description/SKILL.md) for the full format.

### `architecture-overview`

Explore a project and write a single self-contained HTML page that explains its architecture: a map of layers and modules, key flows, cards for each subsystem with a class graph and how to extend it, the tech stack, how to build and run it, and where the docs disagree with the code. The graphs are interactive: drag nodes, zoom, search, filter layers, open a graph full screen, and click a node to see its description, file path and connections. Colour shows the role of each component, such as logic, UI, storage, configuration, or an external SDK. The page has light and dark themes and works offline, with [Cytoscape.js](https://js.cytoscape.org/) (MIT) built in.

The skill works with any language and stack. It picks the flows to draw by product type, including backend services, web, mobile and desktop apps, games, libraries, CLIs, and data pipelines. Everything on the page comes from the code and docs, and facts the skill inferred rather than verified are listed in its report. The agent writes the page text and the graph data, and a build script checks them and assembles the HTML.

Without extra context, the skill writes the page in the language you write to the agent in, or in English when there is nothing to go by, for engineers, to `.agents/architecture/architecture.html`, and keeps the editable sources next to it. To configure it, add a `project-context.md` with the output language, the audience (`engineers`, `onboarding`, or `stakeholders`), the output path, and sections to always include or skip.

In Codex, try this from your project directory.

```text
Use $architecture-overview to create an architecture overview of this project.
```

See the [skill instructions](architecture-overview/SKILL.md) and [sources format](architecture-overview/references/data-format.md) for the full process.

### `lead-agent`

Turn the main session into a lead that only manages subagents. It splits your request into tasks, runs them in background subagents, checks each result against the brief and the diff, and sends weak work back. It never edits project files itself, so you can keep talking to it while the work runs.

If your request does not name a model and effort for the subagents, the skill asks once per session. It also watches how full each subagent's context is. Above 70%, a subagent finishes its current task, and a new one takes over further revisions and tasks. After three revisions of the same task, the lead rethinks the approach or asks you. Progress is kept in `.agents/lead-agent.md`, or in the system temporary directory when the sandbox does not allow writing to `.agents`, as in Codex.

Without extra context, the lead writes to you, keeps the ledger, and asks for reports in the language of your request, or in English when there is nothing to go by. To set another language, add a `project-context.md` with the output language. Code comments, docs, and commit messages keep the language the project already uses.

The skill works in Claude Code, Codex, Cursor, and other agents that can run subagents. In Codex, try this from your project directory.

```text
Use $lead-agent to fix the failing tests and update the API docs in parallel.
```

#### Live panel

The skill comes with a local web page that shows each run as it happens: who is working on what, the agent and model behind each subagent, how full its context is, revisions, reports, and a timeline. Changes are animated, so you can see a task go to a subagent, a report come back, and a new subagent take over at the context limit. When your system asks for reduced motion, only colors and opacity change. The page has dark and light themes and is in the language of the run it shows: English, Russian, Ukrainian, German, Spanish, French, Portuguese, Chinese, or Japanese, and English for any other. The strings are in [`languages.json`](lead-agent/assets/languages.json), where you can add a language. The lead opens it at the start of a run. To open it yourself, run the script from the installed skill directory:

```sh
python3 lead-agent/scripts/monitor.py start
```

On Windows, use `py -3` instead of `python3`. `monitor.py stop` closes the panel, and `monitor.py serve` runs it in the current terminal. A panel started in the background stops by itself after three hours without an open page.

- **Codex.** Its sandbox does not let the lead start the panel, so run the command above in your own terminal. The panel then finds Codex runs by itself.
- **Data.** The panel reads the logs that Claude Code and Codex keep on your computer, from the last seven days, and never changes them. For other agents, including Cursor, it shows only what the lead writes to `.agents/lead-agent.md`.
- **Access.** The page is available only from your computer and only through the link with a key that the command prints. Nothing is sent to the network. The key and the port are stored in `~/.lead-agent`.

See the [skill instructions](lead-agent/SKILL.md) for the full process.

## Changelog and license

See the [changelog](CHANGELOG.md) for release notes. This repository is licensed under the [MIT License](LICENSE).
