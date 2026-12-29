# Changelog

## [0.2.1]

### Fixed

- The `lead-agent` panel now retries transient Windows sharing violations when atomically saving its connection state, preserving the previous state until publication succeeds.
- Stopping or restarting the panel waits for its local port to become reusable and reports a failure if the port remains occupied. A recorded but unresponsive panel is not replaced automatically.
- Panel startup distinguishes listener binding, local asset initialization, and state publication failures, with clearer diagnostics.

## [0.2.0]

### Added

- `lead-agent` turns the main session into a lead that only manages subagents: it hands out tasks, checks results, and returns work for revision, without editing project files itself. It works in Claude Code, Codex, Cursor, and other agents that can run subagents. The skill asks for the subagents' model and effort when the request does not name them, and hands further work to a new subagent once the current one's context is more than 70% full. Messages, the ledger, and reports follow the language the user writes in, English by default; the output language can be set through `project-context.md`.
- `lead-agent` has a live panel in the browser for macOS, Linux, and Windows. It shows the lead and its subagents with their agent, model, effort, context use, revisions, and reports, as a map and as a timeline, and animates each handover, report, and replacement, with a calmer version for reduced motion. The page follows the language of the run and is available in nine languages. The panel reads the local logs of Claude Code and Codex, runs only on your computer, and needs Python 3.9 or later without packages.

### Changed

- `design-prototype` has a new visual style for all five templates, with light and dark themes, a shared set of components, and real icons. Prototypes made earlier keep their look, version, and approval.
- In the desktop template, the app window can be moved and resized, and the layout adapts to its width.
- The review panel is redesigned. Comments can be edited in place and deleted with undo.

## [0.1.0]

### Added

- `design-prototype` creates interactive HTML prototypes for desktop apps, websites, game interfaces, phones and foldables, and watches.
- Preview prototypes through a local server or share them as standalone HTML. Attach comments to individual elements, revisit the screen and state of a comment, and export feedback as JSON.
- Turn an approved prototype into a `DESIGN.md` implementation specification with matching HTML and JSON snapshots.
- `code-review-unity` and `re-code-review-unity` review C# changes in Unity projects and re-review the fixes.
- `code-review-dotnet` and `re-code-review-dotnet` review C# changes in .NET projects and re-review the fixes. Stack-specific checks for ASP.NET Core, EF Core, workers, desktop UI, libraries, and Native AOT turn on through `project-context.md`.
- `kiss-review` reviews branch changes for unjustified complexity in any language and stack: unnecessary abstractions, premature extensibility, forwarding layers, and mechanisms the framework already provides. Findings are marked PASS, QUESTIONABLE, OVERENGINEERED, or SIMPLIFY, with concrete simpler code and trade-offs. The review language, base branch, stack, performance constraints, and architecture conventions are set through `project-context.md`.
- `create-pr-description` writes a structured pull request description from the branch diff for any language and stack: what QA should check, risk areas, a reviewer summary, and a Mermaid diagram of structural changes. `--dev` writes a short format without the QA part. The output language and an optional team glossary are set through `project-context.md`.
- `architecture-overview` explores a project in any language and stack and writes a self-contained HTML architecture overview: a layer map, key flows, system cards with class graphs, tech stack, build and run, and where the docs disagree with the code. Graphs are interactive, with dragging, zoom, search, layer filters, full screen and a details panel with file paths, in light and dark themes. Flows adapt to the product type. The page is written in the language the user writes in, English by default; the output language, audience, output path, and sections can be set through `project-context.md`.
