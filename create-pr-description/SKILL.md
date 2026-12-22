---
name: create-pr-description
description: Analyzes the branch diff and commit history to write a concise, structured pull request description for QA and the reviewer. Works with any language and stack, adapting through an optional project-context.md. `--dev` writes the short format for the development team, without QA blocks.
argument-hint: "[--dev — short format for developers, no QA blocks]"
---

# Write a pull request description

## Project Context

Before analysis, read `project-context.md` if it was provided or exists in the repository root. The skill uses these fields when present:

- **Description language** — the language of the output.
- **Glossary** — path to a team glossary (see Glossary). Without it, the glossary rules are skipped.
- **Base branch** — the default base branch for this repository.
- **Product and QA setup** — what the product is (game, mobile app, web service, API, library, CLI…) and how QA gets it (installed build, staging environment, published package…).

Without `project-context.md`, determine the stack and product type from the repository itself (manifests, entry points, file extensions, README), skip the glossary rules, and write in the language the user wrote the request in.

## Role and Audience

You analyse the diff as an experienced developer in the project's stack, and you write for two different readers:

- **QA and product** — the title, the header description and «For QA». They use a ready build or environment and never read code. Tell them what changed for the **user** — the player, the app user, the API client, whoever the product serves — and where to look, in the team's own words.
- **Reviewer (a programmer)** — «PR summary» and «Architecture changes». Class, file and module names belong here and only here — and even here only as many as the reader needs (see Reviewer Focus).

## Language

Write the whole description in the output language chosen above: every explanation, bullet and generated title. The template below gives section headings and fixed phrases in English (`For QA`, `What to check`, `Risk areas`, `PR summary`, `Start review with`, `Review`, `Architecture changes`, `New`, `Changed`, `Fixed`, `Rewritten — check nothing broke`, `was → now`, `was (bug) → now`, the diagram legend and edge labels); translate them into the output language. Code names stay as they are in the code.

## Dev Format (`--dev`)

Some changes go to review without QA. With `--dev` in the arguments (or when the user asks for the developer / no-QA version), write for the programmers only, and every rule below applies except these:

- **Dropped:** the header description, «For QA» and the «PR summary» heading. Everything they would hold that a programmer needs goes into the change list.
- **Blocks, in this order:** title + change list · «Review» · «Architecture changes». The `---` rule applies between the three blocks.
- **Change list (under the title, no heading):** 2–5 bullets, most important first. Each bullet opens with a **bold** phrase of what was done — a short finished statement ending with a period, never the name of the area touched: `**Screens adapt to the device width.**`, not `**Adaptive screen width.**`. Then a backslash hard break, and on the next line, indented two spaces, 1–3 sentences of how it was done at the level of systems and modules. Put an empty line between bullets — the spacing goes between bullets, never between the bold phrase and its text. The Reviewer Focus limits apply to the text: at most 3 code names a bullet, no counts, no class lists. A change with nothing to review is one short bullet at the end (`**Minor cleanups.**`). With a glossary, product concepts in the bold phrase use its Team term; the unknown terms stop-rule covers only the terms the text uses.
- **Review:** the `Start review with` chain moves into its own block: `### Review` and on the next line the 3–5 files joined with ` → `.

Template:

```markdown
## [Title]

- **[What was done.]**\
  [How it was done: systems and modules, up to 3 code names.]

- **[What was done.]**\
  [How it was done.]

---

### Review
[file1 → file2 → file3]

---

### Architecture changes
[the diagram exactly as in the full format]
```

## Requirements

### Scope

- **Base branch detection (required):** before analysis, determine the branch the current branch was created from (`project-context.md`, the upstream PR target, or the closest of `main`, `master`, `develop` by merge base). Analyse only the changes and commits in `<base>...<current>`, and ignore commits that arrived from already merged branches.
- **Extreme brevity (critical):** the description must be extremely short, lightweight and easy to skim. Do not list every modified method or minor refactoring.
- **No AI signatures (critical):** do not append generated-by signatures, watermarks or promotional text (e.g. "🤖 Generated with …"). The output contains only the requested Markdown.
- **Header:** only the title and an ultra-short description of the PR, at most 3 lines.
- **Block separators (mandatory):** the full description is these blocks, in this order: header (title + description) · «For QA» · «PR summary» · «Architecture changes». Put a `---` line between every two adjacent blocks, with one empty line above and below it — a `---` directly under a text line turns that line into a heading. Only between blocks: none before the first or after the last, none inside a block (not between «What to check» and «Risk areas»). A skipped section (no diagram) takes its separator with it — never two `---` in a row.

### Glossary (only when `project-context.md` names one)

- **Team terms (mandatory with a glossary):** read the glossary before writing anything. Its `## Terms` table has four columns: **Code** (code names, comma-separated), **Team term** (the word the team and QA use), **What the user sees** (English) and **Avoid** (a literal translation or wrong word that must not creep in). In the title, the header description and «For QA», name every product concept by its **Team term** exactly as the glossary spells it — same alphabet and case. Never translate a code name yourself, and never use a word from the **Avoid** column. «PR summary» and the diagram keep code names.
- **Unknown terms stop-rule:** before writing, list every product concept the QA-facing text needs that matches no name in the glossary's Code column. For each one:
  1. Find where the diff uses it and follow its call sites until you know what the user actually sees. A class name can mislead: a component is often named after its implementation or visual, not after the feature it belongs to.
  2. Ask the author with AskUserQuestion (or the host's equivalent interactive form that waits for a reply), one question per term, at most 4 questions per call — make several calls if needed. Each question states what you believe the user sees and asks, in the output language, what the team calls it; offer your best guess as the first option, in the glossary's register.
  3. After the answers, append one row per term to the `## Terms` table in its 4 columns `| Code | Team term | What the user sees | Avoid |`: code names comma-separated without backticks, the team's word exactly as given, "What the user sees" in English, and in Avoid the literal translation you would otherwise have used. Escape `|` inside a cell as `\|`. Keep it the only table under `## Terms` — tooling may parse it. If the file has an `updated:` field in its frontmatter, set it to today. Change nothing else in the file.
  4. Only then generate the description. Never invent a team term, and never generate while a term is unresolved.

**Without a glossary:** name product concepts the way the user sees them — take the words from UI strings, localization files, docs or API reference of the project. Never present a translated class name as a product term.

### For QA

Everything here describes user-facing behaviour in a ready build or environment. The author has already built the change, run it and fixed compiler, linter, test and console errors before sending it to review, and QA starts from an already installed build, deployed environment or published package. Never ask QA to check that the project compiles, opens in an IDE or editor, has no console or log errors, that dependencies resolve, or to make a build or deploy, and do not mention any of this anywhere in the description.

- **What to check:** cover every feature or behaviour change the PR adds or changes, as the user sees it — not a fixed number of sample scenarios. Derive it from the diff, not from commit messages alone. Put every bullet into exactly one of four groups by the kind of change, print the group name as an italic line above its bullets, keep this order, and omit a group with no bullets:
  - `*New*` — behaviour the user could not see before this PR. Bullet: what was added · what the user should see.
  - `*Changed*` — intended behaviour that existed and now works differently by design (a product decision, new rules). The bullet must show both sides: `was: … → now: …`.
  - `*Fixed*` — a bug: the old behaviour contradicted what was intended, and now it works correctly. The bullet must show both sides: `was (bug): … → now: …`.
  - `*Rewritten — check nothing broke*` — code rewritten or moved with no intended behaviour change. Bullet: what was rewritten · the concrete behaviour that must still hold, named exactly.

  Decide the group by comparing the old and new code paths, not by whether the code is new. Behaviour that existed before and still exists is never «New», even when all of its code was rewritten. If the PR changes no user-facing behaviour, use only «Rewritten».

  «Changed» or «Fixed»: ask whether the old behaviour was meant to be that way. A commit or task that says fix / bug, or an old path that plainly misbehaved (a skipped step, a dialog behind an overlay, stale state surviving an update), is «Fixed»; a new rule or a new design is «Changed». A bug in behaviour that does not exist in the base branch is never «Fixed» — the user never saw it: describe that behaviour, already fixed, in «New».
- **Bullet shape (all four groups):** `**Area** (item A, item B) — what was done · what to expect`. Every bullet says what was done and what the tester should see — never only a feature description, never only check steps. «What was done» and the qualifier after the area name state the concrete behaviour, never a category word: not «discount restrictions», but «an expired promo code is rejected».
  - Bad: `**Cart: restrictions** (promo codes, stock, repeated clicks) — cart protection · …`
  - Good: `**Cart** (promo code) — an expired promo code is rejected · the field shows "Code expired" and the total does not change`
- **Risk areas:** places where the change could break something the «What to check» bullets do not already cover. Organise by user-visible area — a screen or page, a step of a user flow, an API endpoint and its clients, a background job, notifications or emails, saved data and migrations, behaviour driven by config or feature flags, permissions and roles, a specific platform or device — never by code or file type («controllers», «configs», «services», «styles»). With a glossary, name each area by its Team term and resolve a missing one through the stop-rule. Each bullet: the place + a concrete scenario of what could break there.
  - A changed or deleted shared resource (template, component, style, config, schema, asset) becomes a symptom on the concrete screens, endpoints or flows that use it — e.g. «the order history page shows no prices», «the mobile client gets a 500 on login». Find the users by reference: search the repository for the resource's name, path or identifier. If you cannot resolve them, ask the author in the same round as any glossary questions.
  - Resources deleted as unused, with no remaining references, are not a risk — do not list them.
  - The symptom is a scenario a tester can reproduce, not a two-way template («counted wrongly or not counted»). If both directions are real, write each one as a concrete scenario.
  - Never repeat a bullet from «What to check».
  - Include indirect impact (shared services, base classes, shared components or configs reused elsewhere) — named as the user-visible place it reaches, not as the code that carries it.
- **Grouping (mandatory, prevents a wall of text):** merge related items into one bullet per area — e.g. all payment methods in one line, all user roles in one line, all export formats in one line. Format: `**Area** (item A, item B, item C) — what was done · what to expect` in «What to check», `**Area** (item A, item B, item C) — what could break` in «Risk areas». List the concrete items inside the parentheses instead of giving each its own bullet. Split an area into a separate bullet only when one item has a distinct, serious risk that would get lost in the group. Group items of one kind — never glue unrelated conditions or scenarios into one bullet under an umbrella word; each different scenario is its own bullet.
- **Size limits:** «What to check» 5–8 bullets across all four groups together; «Risk areas» 5–8 bullets; never more than 10 in either, even for a large PR. Each bullet is one line (max ~200 characters; a «Changed» or «Fixed» bullet may reach ~250 for was → now). If coverage does not fit, group more coarsely — never drop an area entirely, and never exceed the limits by splitting.
- **Wording:** product terms, not code. No class, file, asset, table or method names anywhere in «For QA» or the header description. No mechanism explanations ("because the handler now subscribes to…") — just the place and the symptom.
- **Full sentences:** write QA-facing text in complete, grammatical sentences of the output language — no dropped subjects, qualifiers or prepositions. A terse or compressed reply style set for the session does not apply to the description. Bad: «offline banner till reconnect». Good: «while the device is offline, a banner is shown at the top; it disappears when the connection returns».
- **Banned in QA-facing text** (in their output-language equivalents):
  - «as before», «as it was», «unchanged» — unless the same bullet names exactly what stays the same;
  - «some», «certain», «etc.», «and others» — name the concrete screens, endpoints, flows or devices instead;
  - «feature» as a vague label for the change;
  - category words in place of behaviour — «protection», «restrictions», «logic», «improvements», «refinements», «fixes» — unless the same bullet states the concrete behaviour right after;
  - code names of entities, components and modules — use the product word;
  - every word in the glossary's Avoid column, when there is a glossary.
- **Self-check before output (mandatory):** re-read the title, the header description and «For QA» as a tester who has never seen the code, and fix every miss before printing:
  - every «What to check» bullet answers: what was done · where to look · what I should see;
  - every «Changed» bullet shows was → now, every «Fixed» bullet shows was (bug) → now;
  - a fix of a bug the user could see is in «Fixed», not «Changed»; a fix of behaviour new in this PR is folded into «New»;
  - every bullet reads aloud as a finished phrase — no spot where a word seems missing;
  - no category word standing in for behaviour, no bullet gluing unrelated scenarios together;
  - every «Risk areas» bullet is a concrete scenario on a named screen, endpoint, flow or device, and repeats nothing from «What to check»;
  - no banned word, no Avoid word, no code name;
  - no calque from another language — when the output is not English, rewrite English-shaped phrasing as natural speech in the output language.

### Reviewer Focus (PR summary)

The reviewer reads it in ~15 seconds to learn what kind of change this is and where to start. Class-by-class lists are hard to read, so describe the change at the level of systems and modules, not their members.

- 1–4 bullets, one line each (~200 characters), most important first: what replaced what, which flow changed, and why.
- Name a system, module or framework when the reader needs it to place the change. Never enumerate the classes, components, services, methods, modules, packages or assets that were added, removed or renamed — describe the group in words, with at most 3 examples: «separate order services (pricing, tax, shipping…) were merged into one checkout pipeline», not `OrderPricingService, OrderTaxService, OrderShippingService, …`. At most 3 code names in a bullet.
- No counts: «removed unused migrations», not «removed 26 migrations».
- A change with nothing to review — unused files deleted, a mechanical rename, a type swapped across call sites — gets half a line at most.
- End with `- **Start review with:**` — 3–5 files in reading order, joined with ` → `; the file name, or a short path when the name is ambiguous. This is the only place for file names.
- Bad: «UserController/UserRepository/UserMapper removed, replaced by UserModule with handlers (CreateUserHandler, UpdateUserHandler, DeleteUserHandler, …)». Good: «User endpoints moved from a controller with a repository to command handlers: each operation is a separate handler, wired by the user module».
- Self-check: no bullet holds more than 3 code names; no count; no file name outside «Start review with».

### Mermaid Diagram (Architecture changes)

Show what changed in the project structure, so a reviewer sees in ~10 seconds what appeared, what disappeared and what now depends on what. It is neither a full inventory of the diff nor an abstract shape with generic words — both are useless.

- **Pick by importance (mandatory):** rank the structural changes and draw only the top 1–3:
  1. new or removed modules, services, entities, frameworks — and what replaces what;
  2. changed dependency direction, ownership or lifecycle (who creates whom, who subscribes to whom);
  3. new data or control flows (events, queues, factories, middleware, remote configs).

  Ignore renames, internal refactors, signature tweaks, assets, docs, tests, dependencies. Everything not drawn stays in «PR summary». If no change reaches this bar, skip the diagram and the section.
- **Budget:** 4–10 nodes, max 12 edges, max 2 subgraphs. Over budget → first drop the least important change, only then merge similar nodes into a group. Never reduce nodes to abstract words: every node names a real thing from the diff.
- **Node labels:** a real class or module name, or a short group name in the output language; max 2 lines (`<br/>`), ~30 characters per line. Similar items (providers, handlers, renderers, services) = one group node naming at most 3 most important examples, with no count: `"Payment providers<br/>Stripe, PayPal…"`. Never list all members.
- **Change type on every node (mandatory):** mark each node with a class — `added`, `removed`, `changed`, or `context` (unchanged, but needed to read the picture; max 2 context nodes). Removed things go into one grouped `removed` node linked to their replacement with the edge label `replaced by`.
- **Edges:** label with a relation verb in the output language, 1–3 words — `creates`, `uses`, `subscribes to`, `replaced by`, `renders`, `calls`. Omit the label only when the arrow is obvious.
- **Syntax safety:** always quote labels (`A["..."]`) — parentheses, slashes, dots and `<br/>` break unquoted labels. Keep the `classDef` block from the template unchanged and keep the legend line under the diagram, translated into the output language.
- **Self-check before output:** ≤10 nodes, ≤12 edges; every node has a class; no node is a bare abstract word (`Consumers`, `Services`) without a real name or example; no label lists more than 3 items.

## Output Format (Raw Markdown)

Use exactly the structure below, with headings and fixed phrases translated into the output language. Replace bracketed tags with your analysis.

When you print the description in chat, wrap the whole of it in one fenced block so the raw source pastes as-is. The description holds a ```` ```mermaid ```` block, so the outer fence is **four** backticks — ````` ````markdown ````` … ````` ```` ````` — or the inner closing fence ends the block early and everything after the diagram renders outside it. A file written to disk gets no outer fence.

````markdown
## [Concise and descriptive title of the PR]

[Ultra-short description of the PR — max 3 lines]

---

### For QA
**What to check:**

*New*
- **[Area]** ([item A, item B, …]) — [what was added] · [what the user should see]

*Changed*
- **[Area]** ([item A, item B, …]) — was: [previous behaviour] → now: [new behaviour]

*Fixed*
- **[Area]** ([item A, item B, …]) — was (bug): [wrong behaviour] → now: [correct behaviour]

*Rewritten — check nothing broke*
- **[Area]** ([item A, item B, …]) — [what was rewritten] · [concrete behaviour that must still hold]

[Omit empty groups. 5–8 grouped one-line bullets across the four groups, max 10. Full grammatical sentences. Product terms only. No compile/IDE/console checks, no "make a build" step]

**Risk areas:**
- **[User-visible area]** ([screen / endpoint / flow / device, …]) — [concrete scenario of what could break]. 5–8 grouped one-line bullets, max 10, none repeating «What to check»

---

### PR summary
- [What changed and why, at the level of systems and modules — no class lists, no counts. 1–4 one-line bullets]
- **Start review with:** [3–5 files in reading order, joined with →]

---

### Architecture changes
```mermaid
graph LR
  %% top 1-3 changes, 4-10 nodes, real names, every node marked :::added / :::removed / :::changed / :::context
  classDef added fill:#d4f7d4,stroke:#2e7d32,color:#000
  classDef removed fill:#fbd5d5,stroke:#c62828,color:#000,stroke-dasharray:5 3
  classDef changed fill:#fff3c4,stroke:#f9a825,color:#000
  classDef context fill:#eeeeee,stroke:#9e9e9e,color:#000
```
Green — new · yellow — changed · red dashed — removed · grey — unchanged context
````
