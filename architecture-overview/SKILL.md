---
name: architecture-overview
description: Explores a project and writes a single self-contained HTML architecture overview with interactive graphs — a layer map, key flows, system cards with class graphs, tech stack, build and run, and where the docs disagree with the code. Nodes can be dragged, searched and clicked for details and file paths; light and dark themes. Works with any language, stack and product type (backend service, web/mobile/desktop app, game, library, CLI, data pipeline), adapting through an optional project-context.md. Use for architecture diagrams, high-level overviews, onboarding docs, or system documentation.
argument-hint: "[path to a module or subproject — defaults to the current project]"
---

# Create an architecture overview

The result is one HTML file that opens offline in any browser and explains how the system is built. Every statement in it comes from the project itself. A smaller, accurate overview beats a complete-looking one with invented content.

You write two sources — `content.html` with the page text and `data.json` with the graphs — and `scripts/build.py` checks them and assembles the page with the styles, the graph renderer and Cytoscape.js inlined. Read [the sources format](references/data-format.md) before writing them.

## 1. Explore the project first

Complete this step before choosing sections or writing any file.

1. **Scope.** Use the path from the arguments if given; otherwise the directory where the skill was invoked. In a monorepo, cover the current module and show its siblings only as neighbours. Keep the project directory separate from the skill installation directory. Read applicable agent instructions (CLAUDE.md, AGENTS.md, .agents) first.
2. **Documentation.** Read the README, docs, architecture decision records, existing diagrams, and any previous overview this skill produced. Use `rg --files --hidden` with exclusions for .git, dependencies, caches and build outputs. Follow documentation links inside the repository.
3. **Code and configuration.** Cross-check the documentation against what actually exists:
   - manifests of any ecosystem — `package.json`, `*.csproj`/`*.sln`, `go.mod`, `Cargo.toml`, `pyproject.toml`/`requirements.txt`, `pom.xml`/`build.gradle`, `Package.swift`, `pubspec.yaml`, `CMakeLists.txt`, `composer.json`, `Gemfile`, game engine project settings;
   - entry points — `main` functions, server bootstrap, app delegates, scenes, CLI command definitions, exported package API;
   - module and layer boundaries — top-level folders, assemblies, packages, namespaces, and who imports whom;
   - composition — DI containers and registrations, plugin loading, process or service boundaries;
   - external calls — HTTP clients, SDKs, database drivers and ORMs, message queues, caches, file and cloud storage;
   - configuration and delivery — environment files (names of variables only), Dockerfiles, compose files, IaC, CI/CD pipelines, store and release configs.
4. **Findings.** Summarise for your own use: product type, purpose, users, layers, components, flows, stack, deployment. Mark each item as **verified** (seen in code or config), **documented** (stated in docs only) or **assumed**. When docs and code disagree, the current code wins; record the discrepancy with the document name for the docs-versus-code section.

Never read or reproduce secrets: skip key files and credential stores, and show environment variables by name only. If credentials are committed in plain text, report that they exist and where, never their values.

If the scope is ambiguous (several apps in one repository, no clear entry point) or a key fact cannot be found and changes the picture, ask the user with AskUserQuestion — or the host's equivalent interactive form that waits for a reply. Ask at most three questions in one round, offer concrete choices, and mark your recommendation. Otherwise proceed without asking.

## 2. Project Context

Read `project-context.md` if it was provided or exists in the project root. The skill uses these fields when present:

- **Output language** — the language of all text in the overview; overrides the default from step 5.
- **Audience** — `engineers` (default: everything, including system cards), `onboarding` (more context and how to run it locally, fewer class details), or `stakeholders` (purpose, users, the layer map and key flows; no system cards).
- **Output path** — where to write the HTML file.
- **Sections** — sections to always include or always skip.

Without `project-context.md`: write for engineers, in the language chosen in step 5. Keep the sources in `.agents/architecture/src/` and write `.agents/architecture/architecture.html`, unless the project already keeps generated docs elsewhere. If an overview exists, update its sources in place and keep what is still true. Check whether Git ignores the output directory and say so in the report; do not force-add ignored files.

## 3. Choose sections by product type

Every overview has, in this order:

1. **Header** — project name, one sentence on what it is, branch, commit and date, and badges for the main stack with versions from the manifests.
2. **Overview** — a `grid` graph of the layers or modules as groups with their main members, the dependencies between them, and the external packages. Add `filters` and `search` once it has more than ~20 nodes.
3. **Context** — purpose, who uses it, who changes it, as far as the project documents it. If nothing is documented, keep only what the code makes obvious and say so.
4. **Key flows** — one to three graphs of the most important paths (see the table below), each with a paragraph on what triggers it and where it ends.
5. **Tech stack** — languages, frameworks, major libraries and infrastructure, with versions when the manifests pin them.
6. **Build, deploy and run** — how it is built, where it runs or how it ships, platforms, configuration switches, CI, tests, and the commands to run it locally.
7. **Where the docs disagree with the code** — each item names the document and states what the code actually does; then risks and open questions found during exploration. Drop the section only if there is truly nothing.

Then add what fits the product type. A project can match several rows.

| Product type | Key flows and extra sections |
| --- | --- |
| Backend service / API | Request flow from client to storage; async jobs and queues; data stores and what each holds; external integrations |
| Web, mobile or desktop app | App startup; navigation between top-level screens; client ↔ backend communication; local storage and sync |
| Game | App startup; core game loop (`loop` layout); a session or match from start to result; scenes and their containers; asset pipeline |
| Library / SDK | Public API surface; extension points; internal layers; supported runtimes |
| CLI / developer tool | Command flow from input to output; configuration sources; files and services it touches |
| Data / ETL / ML pipeline | Sources → stages → outputs; scheduling and orchestration; data stores |
| Monorepo / platform | Map of packages or services and their dependencies; shared libraries; how they deploy together |

Optional sections when the project has them: **Composition** — DI containers, processes or deployable units and what each holds, as a `grid` graph; **Screens** — a table of screens with who opens them; **Data flow** — where configuration, saves and remote data enter and leave.

**Systems and classes** (for `engineers` and `onboarding`): a card per subsystem with its base abstractions, main types and a class graph, plus how to extend it. Cover the systems a newcomer meets first and those that carry the core logic. Link each card from its node on the overview with `links`.

Apply the **Sections** field from `project-context.md` last.

## 4. Write the sources

1. Initialise once, then edit the copied files: `python3 SKILL/scripts/build.py init --out OUT`, where `SKILL` is the directory containing this file and `OUT` the output directory. Use any Python 3.10+ (`python3`, `py -3` or `python`); no packages are needed.
2. Replace every `TODO` in `OUT/src/content.html` and `OUT/src/data.json`. Delete starter sections and graphs that do not apply; add the ones you chose. The starter shows each building block once.
3. Follow [the sources format](references/data-format.md) for markup, node kinds, layouts and system cards.

Graph rules:

- **Real names.** Labels use the names from the code. Each node that maps to a file or folder has its `path`, and an `info` of one to three sentences with code names in backticks.
- **Roles, not technologies.** Pick the node `kind` by what the component does. Use `risk` for parts with known problems.
- **Edges say what moves.** Label an edge with the method, event, data or condition behind it. Dash optional, asynchronous and conditional edges.
- **Size.** Overview up to ~70 nodes with filters and search; flow graphs up to ~25; class graphs up to ~15 nodes. Split anything larger.
- **No invented facts.** Every count, version, integration and relationship traces back to something found in step 1. Never invent SLAs, traffic, user numbers or business figures.

## 5. Language

The page is written in the language the user writes to you in: the language of their messages in this conversation, not of the project's docs, code comments or commit history. If there is nothing to go by — the skill was invoked without a request, or the request is only a path or a command — write in English. `Output language` in `project-context.md` overrides both.

Write every heading, paragraph, label, `info`, table cell and system card in that language, and set `lang` in `data.json` to its code (`en`, `ru`, `de`, `pt-BR`). The starter text is English; translate the parts you keep. The renderer has interface strings for English and Russian; for any other language, translate the full `ui` dictionary from the format reference, and the build lists every key still missing. Code names, file paths, commands and product names stay as they are.

## 6. Build and verify

Run `python3 SKILL/scripts/build.py build --out OUT`, adding `--output PATH` when the project context sets the output path. The build lists every problem at once; fix them all and run it again. `--draft` skips only the `TODO` check and is for previews.

Then check the page:

- Open the file in a browser, or take a headless screenshot, with `?debug` appended to the URL. The console logs node and edge counts per graph; a `dropped:` warning means a broken reference.
- Look at every graph: nodes do not pile up, labels are readable, groups make sense. Adjust `col`, `row`, `order` and `view` until they do.
- Check the light and dark themes with `?theme=light` and `?theme=dark`, and a narrow window.
- Click a few nodes: the details panel shows the right description and path, and "Open system" leads to the card.

## 7. Report

- the HTML path, the sources path, and whether Git ignores them;
- the product type you chose and the sections and graphs included;
- the facts you inferred rather than verified, and anything you could not determine;
- the main discrepancies between the docs and the code.
