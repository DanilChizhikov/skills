# Sources format

An overview has two sources in `<out>/src/`. `scripts/build.py build` checks both and writes one self-contained HTML file with the styles, the graph renderer and Cytoscape.js inlined.

- `content.html` — the page body: header, table of contents, sections with text and tables, and empty boxes where graphs go.
- `data.json` — the graphs, the system cards, the page language and title.

## content.html

A fragment, not a full document: no `<html>`, `<head>`, `<body>`, `<script>`, `<style>`, `<link>`, inline event handlers or external `src`. The build adds the document shell, styles and scripts.

| Markup | Renders |
| --- | --- |
| `<header class="hero"><div class="hero-inner"><h1>…</h1><p>…</p><div class="badges"><span class="badge">…</span></div></div></header>` | Header with the project name, one sentence and a row of quiet monospace tags for the stack and versions. The theme toggle is added automatically. |
| `<nav class="toc"><div class="toc-inner"><a href="#id">…</a></div></nav>` | Sticky table of contents. Every `#id` must exist. |
| `<main>` with `<section id="…"><h2>…</h2>…</section>` | Sections. Use `<h3>` inside a section. |
| `<p class="caption">` | Muted note under a graph or table. |
| `<div class="graph-box" data-view="NAME"></div>` | An interactive graph from `graphs.NAME`. Each graph in `data.json` must be shown exactly where it is explained. |
| `<div class="legend" data-legend="NAME other"></div>` | Legend of the node kinds used in the named graphs (all graphs when empty). Put it above the first graph. |
| `<div data-systems></div>` | The system browser built from `systems`: list, filter, card, class graph and class table. Exactly one when `systems` is not empty. |
| `<div class="grid-2"><div class="card"><h3>…</h3><ul>…</ul></div></div>` | Two cards side by side. |
| `<div class="stack"><b>Label:</b><span>A</span><b>→</b><span>B</span></div>` | An inline chain, e.g. UI layers or a pipeline. |
| `<div class="table-wrap"><table>…</table></div>` | A table; add `class="facts"` for a two-column fact sheet with `<th>` row headers. |
| `<section class="mismatch">` with `<ul>` | Docs-versus-code list with comfortable spacing. |
| `<pre><code>…</code></pre>` | Commands. |

Text is plain HTML: escape `<`, `>` and `&`, and wrap code names in `<code>`.

## data.json

```json
{
  "lang": "en",
  "title": "Project — architecture",
  "ui": {},
  "graphs": { "overview": { "view": {}, "nodes": [], "edges": [] } },
  "systemLayers": ["Bootstrap", "Core", "Game"],
  "systems": []
}
```

- `lang` — BCP 47 code of the output language, like `en`, `ru` or `pt-BR`; also sets `<html lang>`. The renderer has built-in interface strings for `en` and `ru`.
- `title` — the browser tab title.
- `ui` — overrides for interface strings, merged over the built-in ones (see below). Required in full for languages other than `en` and `ru`; the build names every missing key.
- `graphs` — named graphs. Names use lowercase letters, digits and dashes; `system` is reserved.
- `systemLayers` — optional order of layer headings in the system list; layers not listed follow in order of appearance.
- `systems` — optional system cards.

In every string, wrap code names in backticks: `` `SaveService` `` renders as code in the details panel and system cards.

### Graph nodes

| Key | Required | Meaning |
| --- | --- | --- |
| `id` | yes | Unique within the graph. |
| `label` | yes | Main line: a code name or a short phrase in the output language. Keep it under ~30 characters. |
| `sub` | no | Second line: interface, role, technology, condition. Under ~34 characters. |
| `kind` | yes | One of the node kinds below, or `group`. |
| `parent` | no | Id of a `group` node that contains this one. Groups may nest. |
| `col`, `row` | for `columns` | Grid cell. `col` is the step along the flow, `row` the lane. |
| `order` | for `loop` | Position on the ring; nodes sharing an `order` with a ring node become its satellites. |
| `path` | no | File or folder, relative to the repository root. Shown with a copy button. |
| `info` | no | One to three sentences: what it does, what is notable. |

Node kinds encode the role, never the technology:

| Kind | Use for | Shape |
| --- | --- | --- |
| `core` | Entry points, composition roots, framework and infrastructure code | rounded box, gray |
| `service` | Domain logic, services, controllers, processing stages | orange |
| `presentation` | UI, screens, views, presenters, renderers | green |
| `config` | Configuration files, settings, feature flags, tunable data | ochre |
| `storage` | Databases, caches, files, saves, persisted state | barrel, steel blue |
| `external` | Third-party SDKs, packages, platform or remote services | cut corners, teal |
| `actor` | The user, a bot, a client app, another system that triggers things | double border, violet |
| `risk` | A component with a known problem, deprecated or contradictory code | thick border, red |
| `group` | A layer, folder, module, container or process that holds other nodes | dashed frame |

### Graph edges

| Key | Required | Meaning |
| --- | --- | --- |
| `from`, `to` | yes | Node ids. |
| `label` | no | What moves along the edge or why it exists: a method, event, data or condition. Short. |
| `dashed` | no | `true` for optional, asynchronous, conditional or not-every-run paths. |

### Graph view

`view` picks the layout and the toolbar. Choose by what the graph shows:

| `layout` | Fits | Node fields it uses |
| --- | --- | --- |
| `grid` | Layer or container maps: groups with members. Add `"alt": "cose"` for a force-layout toggle. | `parent`; `view.rows`, `view.perRow`, `view.subPerRow` |
| `columns` | Flows, pipelines, startup graphs, build chains: left to right by step | `col`, `row` |
| `loop` | Cycles: game loop, session loop, request retry cycle | `order` |
| `levels` | Hierarchies; used automatically for system class graphs | `row`, `col` |
| `cose` | Force-directed layout for loosely structured graphs | — |

Other `view` keys:

- `rows` — for `grid`: top-level node ids per row, e.g. `[["L-app"], ["L-core", "L-external"]]`.
- `perRow` — for `grid`: leaves per row inside a group, by group id. `subPerRow` — nested groups per row. `autoPerRow: true` — one or two columns by member count. `defaultPerRow` — fallback, 3.
- `edgeLabels` — when edge labels show: `always`, `hover` (on node hover; best for dense graphs), `lane` (edges within one `row`), `ring` (edges between ring nodes of a `loop`), `event`.
- `filters: true` — a checkbox per top-level group. `search: true` — a node search box. Use both on large maps.
- `tall: true` — a taller canvas for big graphs.

### Systems

Each system card describes one subsystem at class level.

| Key | Required | Meaning |
| --- | --- | --- |
| `id` | yes | Lowercase slug; the card is reachable at `#sys-<id>`. |
| `layer` | yes | Heading it is listed under, e.g. the top folder. |
| `title` | yes | Human name in the output language. |
| `folders` | no | Folders the system lives in. |
| `links` | no | `[{"graph": "overview", "node": "svc-save"}]` — nodes whose details panel gets an "Open system" button. |
| `summary` | no | What the system owns and how it works. |
| `extend` | no | How to add a new case to it. |
| `others` | no | Notable classes not in the graph, one string each. |
| `graph` | yes | Class graph: `nodes` and `edges` as above, with class kinds and relations. |

Class kinds: `interface`, `abstract`, `class`, `component` (framework component, view or widget), `data`, `config`, `storage`, `external`. Nodes may set `row` (higher is lower on screen; inheritance pushes subclasses below their base automatically) and `col` (order within the row).

Every class edge has `rel`: `implements`, `inherits`, `uses`, `creates`, `event` (subscribes to an event of the target), `contains` (owns the target). `label` is optional.

### Interface strings

Built in for `en` and `ru`. For another language, translate all of them under `ui`; for `en` and `ru`, override single keys only if needed.

```json
{
  "kinds": {"config": "", "storage": "", "service": "", "actor": "", "presentation": "", "core": "", "external": "", "risk": "", "group": ""},
  "classKinds": {"interface": "", "abstract": "", "class": "", "component": "", "data": "", "config": "", "storage": "", "external": ""},
  "relations": {"implements": "", "inherits": "", "uses": "", "creates": "", "event": "", "contains": ""},
  "legendGroup": "", "legendDashed": "",
  "fit": "", "resetLayout": "", "layoutGrid": "", "layoutForce": "", "fullscreen": "",
  "searchPlaceholder": "", "nothingFound": "", "wheelHint": "", "noData": "",
  "incoming": "", "outgoing": "", "inside": "", "openSystem": "", "openNamed": "", "copyPath": "", "close": "",
  "theme": "", "themeNames": {"auto": "", "light": "", "dark": ""},
  "systems": "", "systemFilter": "", "system": "",
  "extend": "", "abstractions": "", "classes": "", "others": "",
  "classColumns": ["", "", "", ""]
}
```

## Build errors

The build lists every problem at once: unknown keys or kinds, an invalid `lang` or missing `ui` translations, duplicate ids, edges to missing nodes, parents that are not groups, graphs without a box or boxes without a graph, broken table-of-contents links, forbidden markup, and leftover `TODO` placeholders. `--draft` skips only the placeholder check.
