---
name: architecture-overview
description: Explores a project and writes a single self-contained HTML architecture overview with SVG diagrams — context, components and layers, key flows, tech stack, and how to build, deploy and run it. Works with any language, stack and product type (backend service, web/mobile/desktop app, game, library, CLI, data pipeline), adapting through an optional project-context.md. Use for architecture diagrams, high-level overviews, onboarding docs, or system documentation.
argument-hint: "[path to a module or subproject — defaults to the current project]"
---

# Create an architecture overview

The result is one HTML file that a new team member can open in any browser and understand how the system is built. Every statement in it comes from the project itself. A smaller, accurate overview beats a complete-looking one with invented content.

## 1. Explore the project first

Complete this step before choosing sections or writing any HTML.

1. **Scope.** Use the path from the arguments if given; otherwise the directory where the skill was invoked. In a monorepo, cover the current module and show its siblings only as neighbours. Keep the project directory separate from the skill installation directory. Read applicable agent instructions (CLAUDE.md, AGENTS.md, .agents) first.
2. **Documentation.** Read the README, docs, architecture decision records, existing diagrams, and any previous overview this skill produced. Use `rg --files --hidden` with exclusions for .git, dependencies, caches and build outputs. Follow documentation links inside the repository.
3. **Code and configuration.** Cross-check the documentation against what actually exists:
   - manifests of any ecosystem — `package.json`, `*.csproj`/`*.sln`, `go.mod`, `Cargo.toml`, `pyproject.toml`/`requirements.txt`, `pom.xml`/`build.gradle`, `Package.swift`, `pubspec.yaml`, `CMakeLists.txt`, `composer.json`, `Gemfile`, game engine project settings;
   - entry points — `main` functions, server bootstrap, app delegates, scenes, CLI command definitions, exported package API;
   - module and layer boundaries — top-level folders, assemblies, packages, namespaces, and who imports whom;
   - external calls — HTTP clients, SDKs, database drivers and ORMs, message queues, caches, file and cloud storage;
   - configuration and delivery — environment files (names of variables only), Dockerfiles, compose files, IaC, CI/CD pipelines, store and release configs.
4. **Findings.** Summarise for your own use: product type, purpose, users, components, flows, stack, deployment. Mark each item as **verified** (seen in code or config), **documented** (stated in docs only) or **assumed**. When docs and code disagree, the current code wins; note the discrepancy.

Never read or reproduce secrets: skip key files and credential stores, and show environment variables by name only.

If the scope is ambiguous (several apps in one repository, no clear entry point) or a key fact cannot be found and changes the picture, ask the user with AskUserQuestion — or the host's equivalent interactive form that waits for a reply. Ask at most three questions in one round, offer concrete choices, and mark your recommendation. Otherwise proceed without asking.

## 2. Project Context

Read `project-context.md` if it was provided or exists in the project root. The skill uses these fields when present:

- **Output language** — the language of all text in the overview.
- **Audience** — `engineers` (default: components, flows, stack in detail), `onboarding` (more context, how to run it locally), or `stakeholders` (purpose, users, high-level blocks; little stack detail).
- **Output path** — where to write the file.
- **Sections** — sections to always include or always skip.

Without `project-context.md`: write in the language of the user's request, for engineers, to `<project-slug>-architecture.html` in the root of the scope. If that file exists, update it in place and keep what is still true.

## 3. Choose sections by product type

Every overview has these sections, in this order:

1. **Header** — project name and a one-line description.
2. **At a glance** — 3–5 metric cards with countable facts only: modules, services, endpoints, screens, supported platforms, external integrations. Never invent SLAs, traffic, user counts, performance figures or business impact. Drop the row if there is nothing countable worth showing.
3. **Context** — purpose, who uses it, and the problem it solves, as far as the project documents it. If nothing is documented, keep only what the code makes obvious and say so.
4. **System architecture** — an SVG of layers or components and how they depend on each other.
5. **Key flows** — 1–3 SVGs of the most important paths through the system (see the table below).
6. **Tech stack** — languages, frameworks, major libraries, and infrastructure, with versions when the manifests pin them.
7. **Build, deploy and run** — how it is built, where it runs or how it ships, prerequisites, and the commands to run it locally.

Then add the sections that fit the product type. A project can match several rows.

| Product type | Key flows and extra sections |
| --- | --- |
| Backend service / API | Request flow from client to storage; external integrations; data stores and what each holds; async jobs and queues |
| Web, mobile or desktop app | Top-level navigation and screens; client ↔ backend communication; local storage and sync; target platforms |
| Game | Game loop and core systems; scenes or levels and transitions; asset pipeline; target platforms and input methods |
| Library / SDK | Public API surface; extension points; internal layers; dependencies and supported runtimes |
| CLI / developer tool | Command flow from input to output; configuration sources; files and services it touches |
| Data / ETL / ML pipeline | Sources → processing stages → outputs; scheduling and orchestration; data stores |
| Monorepo / platform | Map of packages or services and their dependencies; shared libraries; how they are deployed together |

Add **Quality attributes** (testing, observability, security, performance) only for what the project shows evidence of: test suites, monitoring and logging setup, auth and security configuration, benchmarks. Add **Risks and open questions** when exploration found real gaps, such as contradictions between docs and code, or unclear ownership.

Apply the **Sections** field from `project-context.md` last.

## 4. Diagram conventions

Colour encodes the **role** of a component, never its technology. Use these roles consistently across all diagrams in the file:

| Role | Fill | Stroke | Examples |
| --- | --- | --- | --- |
| Entry point / client | `#4299e1` | `#2b6cb0` | UI, API gateway, CLI commands, public API, scene entry |
| Core logic | `#ed8936` | `#c05621` | domain services, game systems, processing stages |
| External service | `#9f7aea` | `#6b46c1` | third-party APIs, platform services, other teams' systems |
| Storage / state | `#48bb78` | `#2f855a` | databases, caches, files, save data, outputs |
| Configuration | `#f59e0b` | `#d97706` | config files, feature flags, settings |
| Tooling / infrastructure | `#718096` | `#4a5568` | build, CI/CD, hosting, monitoring |
| Risk / warning | `#e53e3e` | `#c53030` | known problems, deprecated parts |

- **Legend:** list only the roles the diagrams actually use.
- **Size:** at most about 12 nodes per diagram. Split anything larger into an overview diagram plus a detailed one.
- **Nodes:** a bold name, the technology on the second line, and 1–3 short facts. Use the names from the code.
- **Arrows:** label each with what moves along it (request, event, file, frame data), not with a verb like "calls". Use solid lines for synchronous calls and dashed lines for async, optional or scheduled paths.
- **Layout:** main flow left to right or top to bottom. Arrows start and end on box edges and do not cross boxes.
- **Text fit:** estimate text width as `0.6 × font-size × characters` and size each box so its text fits with padding. Boxes must not overlap. Fit the `viewBox` to the content instead of leaving large empty areas.
- **Markup:** `<marker>` ids are unique within the page (prefix them per diagram). Every `<svg>` has `role="img"` and a `<title>` describing the diagram.

## 5. Language

Write every heading, label, card and sentence in the output language. The templates use English headings (`At a glance`, `Context`, `System architecture`, `Key flows`, `Tech stack`, `Build, deploy and run`, legend labels); translate them. Set `<html lang>` accordingly. Code names, file paths, commands and product names stay as they are.

## 6. Build the file

1. Start from [assets/template.html](assets/template.html). Fill every `[PLACEHOLDER]`, uncomment the optional sections you chose, and delete everything else.
2. Build diagrams from the snippets in [assets/components.html](assets/components.html). Change coordinates, sizes and text freely; keep the role colours.
3. Keep the file self-contained: inline CSS and SVG only, with no external fonts, scripts, images or CDNs. It must render offline.
4. Escape `<`, `>` and `&` inside text.

## 7. Verify and report

Before reporting, check the file:

- No `[PLACEHOLDER]`, empty section, or leftover template comment remains.
- The legend matches the colours used. Each SVG has a unique set of marker ids.
- Every node lies inside its `viewBox`, no boxes overlap, and no text overflows its box.
- Every metric, version and integration traces back to something you found in step 1.

If a browser or screenshot tool is available, open the file and look at it, including at a narrow width. Fix anything that looks broken.

Report:

- the file path;
- the sections included and the product type you chose;
- the facts you inferred rather than verified, and anything you could not determine.
