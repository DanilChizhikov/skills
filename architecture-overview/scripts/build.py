"""Build a self-contained architecture overview from content.html and data.json."""
import argparse
from html.parser import HTMLParser
import html
import json
import os
from pathlib import Path
import re
import shutil
import sys
import tempfile

ASSETS = Path(__file__).resolve().parents[1] / "assets"
KINDS = {"config", "storage", "service", "actor", "presentation", "core", "external", "risk"}
CLASS_KINDS = {"interface", "abstract", "class", "component", "data", "config", "storage", "external"}
RELATIONS = {"implements", "inherits", "uses", "creates", "event", "contains"}
LAYOUTS = {"columns", "grid", "loop", "levels", "cose"}
EDGE_LABELS = {"always", "hover", "lane", "ring", "event"}
VIEW_KEYS = {"layout", "alt", "rows", "perRow", "subPerRow", "autoPerRow", "defaultPerRow",
             "edgeLabels", "filters", "search", "tall"}
NODE_KEYS = {"id", "label", "sub", "kind", "parent", "col", "row", "order", "path", "info"}
EDGE_KEYS = {"from", "to", "label", "dashed", "rel"}
SYSTEM_KEYS = {"id", "layer", "title", "folders", "links", "summary", "extend", "others", "graph"}
TOP_KEYS = {"lang", "title", "ui", "graphs", "systemLayers", "systems"}
SLUG = re.compile(r"[a-z0-9][a-z0-9-]*")
LANG = re.compile(r"[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*")
UI_LANGS = {"en", "ru"}
UI_TEXT = ("legendGroup", "legendDashed", "fit", "resetLayout", "layoutGrid", "layoutForce",
           "fullscreen", "searchPlaceholder", "nothingFound", "wheelHint", "noData", "incoming",
           "outgoing", "inside", "openSystem", "openNamed", "copyPath", "close", "theme", "systems",
           "systemFilter", "system", "extend", "abstractions", "classes", "others")
UI_GROUPS = {
    "kinds": tuple(sorted(KINDS | {"group"})),
    "classKinds": tuple(sorted(CLASS_KINDS)),
    "relations": tuple(sorted(RELATIONS)),
    "themeNames": ("auto", "light", "dark"),
}
UI_COLUMNS = 4
PLACEHOLDER = re.compile(r"\bTODO\b")


def read(path):
    return path.read_text(encoding="utf-8")


def save(path, text):
    if path.is_symlink():
        raise ValueError(f"Symbolic link: {path}")
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False, mode="w",
                                     encoding="utf-8", newline="\n") as f:
        f.write(text)
    try:
        os.replace(f.name, path)
    finally:
        Path(f.name).unlink(missing_ok=True)


def initialize(out):
    src = out / "src"
    if src.exists():
        raise ValueError(f"{src} already exists. Edit its files and run build.")
    shutil.copytree(ASSETS / "starter", src)


def is_number(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool)


def check_graph(where, graph, node_kinds, errors, edge_rel=False):
    if not isinstance(graph, dict) or not isinstance(graph.get("nodes"), list) \
            or not isinstance(graph.get("edges"), list):
        errors.append(f"{where}: needs 'nodes' and 'edges' lists")
        return set()
    ids = set()
    for i, node in enumerate(graph["nodes"]):
        at = f"{where}.nodes[{i}]"
        if not isinstance(node, dict):
            errors.append(f"{at}: not an object")
            continue
        for key in set(node) - NODE_KEYS:
            errors.append(f"{at}: unknown key '{key}'")
        nid = node.get("id")
        if not isinstance(nid, str) or not nid:
            errors.append(f"{at}: 'id' must be a non-empty string")
            continue
        at = f"{where} node '{nid}'"
        if nid in ids:
            errors.append(f"{at}: duplicate id")
        ids.add(nid)
        if not isinstance(node.get("label"), str) or not node["label"].strip():
            errors.append(f"{at}: 'label' must be a non-empty string")
        if node.get("kind") not in node_kinds:
            errors.append(f"{at}: kind '{node.get('kind')}' is not one of {sorted(node_kinds)}")
        for key in ("sub", "path", "info", "parent"):
            if key in node and not isinstance(node[key], str):
                errors.append(f"{at}: '{key}' must be a string")
        for key in ("col", "row", "order"):
            if key in node and not is_number(node[key]):
                errors.append(f"{at}: '{key}' must be a number")
    kinds = {n.get("id"): n.get("kind") for n in graph["nodes"] if isinstance(n, dict)}
    for node in graph["nodes"]:
        if isinstance(node, dict) and node.get("parent") is not None:
            if node["parent"] not in ids:
                errors.append(f"{where} node '{node.get('id')}': parent '{node['parent']}' does not exist")
            elif kinds[node["parent"]] != "group":
                errors.append(f"{where} node '{node.get('id')}': parent '{node['parent']}' is not a group")
    for i, edge in enumerate(graph["edges"]):
        at = f"{where}.edges[{i}]"
        if not isinstance(edge, dict):
            errors.append(f"{at}: not an object")
            continue
        for key in set(edge) - EDGE_KEYS:
            errors.append(f"{at}: unknown key '{key}'")
        for key in ("from", "to"):
            if edge.get(key) not in ids:
                errors.append(f"{at}: '{key}' references missing node '{edge.get(key)}'")
        if "label" in edge and not isinstance(edge["label"], str):
            errors.append(f"{at}: 'label' must be a string")
        if "dashed" in edge and not isinstance(edge["dashed"], bool):
            errors.append(f"{at}: 'dashed' must be true or false")
        if edge_rel:
            if edge.get("rel") not in RELATIONS:
                errors.append(f"{at}: rel '{edge.get('rel')}' is not one of {sorted(RELATIONS)}")
        elif "rel" in edge:
            errors.append(f"{at}: 'rel' is only for system class graphs")
    return ids


def check_view(where, view, graph, errors):
    if not isinstance(view, dict):
        errors.append(f"{where}.view: must be an object")
        return
    for key in set(view) - VIEW_KEYS:
        errors.append(f"{where}.view: unknown key '{key}'")
    for key in ("layout", "alt"):
        if key in view and view[key] not in LAYOUTS:
            errors.append(f"{where}.view.{key}: '{view[key]}' is not one of {sorted(LAYOUTS)}")
    if "edgeLabels" in view and view["edgeLabels"] not in EDGE_LABELS:
        errors.append(f"{where}.view.edgeLabels: '{view['edgeLabels']}' is not one of {sorted(EDGE_LABELS)}")
    nodes = {n.get("id"): n for n in graph.get("nodes", []) if isinstance(n, dict)}
    for row in view.get("rows", []):
        for nid in row if isinstance(row, list) else [row]:
            if nid not in nodes or nodes[nid].get("parent"):
                errors.append(f"{where}.view.rows: '{nid}' is not a top-level node")
    for key in ("perRow", "subPerRow"):
        for nid, count in (view.get(key) or {}).items():
            if nid not in nodes or nodes[nid].get("kind") != "group":
                errors.append(f"{where}.view.{key}: '{nid}' is not a group")
            if not isinstance(count, int) or count < 1:
                errors.append(f"{where}.view.{key}.{nid}: must be a positive integer")
    layout = view.get("layout", "columns")
    leaves = [n for n in nodes.values() if n.get("kind") != "group"]
    if layout == "loop" and not any(is_number(n.get("order")) for n in leaves):
        errors.append(f"{where}: layout 'loop' needs 'order' on the ring nodes")
    if layout == "columns" and leaves and not any(is_number(n.get("col")) for n in leaves):
        errors.append(f"{where}: layout 'columns' needs 'col' (and usually 'row') on nodes")


def check_ui(data, errors):
    lang = data.get("lang")
    if isinstance(lang, str) and lang.strip() and not LANG.fullmatch(lang):
        errors.append(f"data.json: lang '{lang}' is not a language code like 'en', 'de' or 'pt-BR'")
    ui = data.get("ui", {})
    if not isinstance(ui, dict):
        errors.append("data.json: 'ui' must be an object")
        return
    missing = []
    for key, value in ui.items():
        if key in UI_GROUPS:
            if not isinstance(value, dict):
                errors.append(f"ui.{key}: must be an object")
                continue
            for sub in set(value) - set(UI_GROUPS[key]):
                errors.append(f"ui.{key}: unknown key '{sub}'")
            for sub, text in value.items():
                if not isinstance(text, str) or not text.strip():
                    errors.append(f"ui.{key}.{sub}: must be a non-empty string")
        elif key == "classColumns":
            if not isinstance(value, list) or len(value) != UI_COLUMNS \
                    or not all(isinstance(t, str) and t.strip() for t in value):
                errors.append(f"ui.classColumns: must be a list of {UI_COLUMNS} non-empty strings")
        elif key in UI_TEXT:
            if not isinstance(value, str) or not value.strip():
                errors.append(f"ui.{key}: must be a non-empty string")
        else:
            errors.append(f"ui: unknown key '{key}'")
    if not isinstance(lang, str) or lang.split("-")[0].lower() in UI_LANGS:
        return
    for key in UI_TEXT:
        if key not in ui:
            missing.append(key)
    for key, subs in UI_GROUPS.items():
        group = ui.get(key) if isinstance(ui.get(key), dict) else {}
        missing += [f"{key}.{sub}" for sub in subs if sub not in group]
    if "classColumns" not in ui:
        missing.append("classColumns")
    if missing:
        errors.append(f"data.json: the renderer has interface strings only for {sorted(UI_LANGS)}; "
                      f"for lang '{lang}' translate these 'ui' keys: {', '.join(missing)}")


def check_data(data):
    errors = []
    if not isinstance(data, dict):
        return ["data.json must be an object"]
    for key in set(data) - TOP_KEYS:
        errors.append(f"data.json: unknown key '{key}'")
    for key in ("lang", "title"):
        if not isinstance(data.get(key), str) or not data[key].strip():
            errors.append(f"data.json: '{key}' must be a non-empty string")
    check_ui(data, errors)
    graphs = data.get("graphs")
    node_ids = {}
    if not isinstance(graphs, dict) or not graphs:
        errors.append("data.json: 'graphs' must be a non-empty object")
        graphs = {}
    for name, graph in graphs.items():
        where = f"graphs.{name}"
        if name == "system" or not SLUG.fullmatch(name):
            errors.append(f"{where}: name must be lowercase letters, digits and dashes, and not 'system'")
        node_ids[name] = check_graph(where, graph, KINDS | {"group"}, errors)
        if isinstance(graph, dict) and "view" in graph:
            check_view(where, graph["view"], graph, errors)
        elif isinstance(graph, dict):
            check_view(where, {}, graph, errors)
    systems = data.get("systems", [])
    if not isinstance(systems, list):
        errors.append("data.json: 'systems' must be a list")
        systems = []
    seen = set()
    for i, system in enumerate(systems):
        where = f"systems[{i}]"
        if not isinstance(system, dict):
            errors.append(f"{where}: not an object")
            continue
        for key in set(system) - SYSTEM_KEYS:
            errors.append(f"{where}: unknown key '{key}'")
        sid = system.get("id")
        if not isinstance(sid, str) or not SLUG.fullmatch(sid):
            errors.append(f"{where}: 'id' must be lowercase letters, digits and dashes")
        elif sid in seen:
            errors.append(f"{where}: duplicate id '{sid}'")
        seen.add(sid)
        where = f"system '{sid}'"
        for key in ("layer", "title"):
            if not isinstance(system.get(key), str) or not system[key].strip():
                errors.append(f"{where}: '{key}' must be a non-empty string")
        for key in ("summary", "extend"):
            if key in system and not isinstance(system[key], str):
                errors.append(f"{where}: '{key}' must be a string")
        for key in ("folders", "others"):
            if key in system and not (isinstance(system[key], list)
                                      and all(isinstance(x, str) for x in system[key])):
                errors.append(f"{where}: '{key}' must be a list of strings")
        for link in system.get("links", []):
            if not isinstance(link, dict) or link.get("graph") not in node_ids \
                    or link.get("node") not in node_ids[link.get("graph")]:
                errors.append(f"{where}: link {link} does not point to a node of an existing graph")
        check_graph(f"{where}.graph", system.get("graph"), CLASS_KINDS, errors, edge_rel=True)
    layers = data.get("systemLayers", [])
    if not (isinstance(layers, list) and all(isinstance(x, str) for x in layers)):
        errors.append("data.json: 'systemLayers' must be a list of strings")
    return errors


class ContentScanner(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.ids = []
        self.anchors = []
        self.views = []
        self.systems = 0
        self.legends = []
        self.forbidden = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag in ("script", "style", "link", "iframe", "html", "head", "body", "meta"):
            self.forbidden.append(f"<{tag}>")
        for key in ("src", "srcset", "poster", "data"):
            if key in a and re.match(r"\s*(https?:)?//", a[key] or ""):
                self.forbidden.append(f"external {key}=\"{a[key]}\"")
        for key in a:
            if key.startswith("on"):
                self.forbidden.append(f"inline handler {key}")
        if "id" in a:
            self.ids.append(a["id"])
        if tag == "a" and (a.get("href") or "").startswith("#"):
            self.anchors.append(a["href"][1:])
        if "data-view" in a:
            self.views.append(a["data-view"])
        if "data-systems" in a:
            self.systems += 1
        if "data-legend" in a:
            self.legends.append(a["data-legend"] or "")


def check_content(content, data):
    errors = []
    scanner = ContentScanner()
    scanner.feed(content)
    scanner.close()
    for item in scanner.forbidden:
        errors.append(f"content.html: remove {item}; the build adds styles and scripts itself")
    dupes = {i for i in scanner.ids if scanner.ids.count(i) > 1}
    for i in sorted(dupes):
        errors.append(f"content.html: duplicate id '{i}'")
    for anchor in scanner.anchors:
        if anchor and anchor not in scanner.ids and not anchor.startswith("sys-"):
            errors.append(f"content.html: link to '#{anchor}' has no target")
    graphs = data.get("graphs") or {}
    for view in scanner.views:
        if view == "system":
            errors.append("content.html: data-view=\"system\" is reserved; use <div data-systems></div>")
        elif view not in graphs:
            errors.append(f"content.html: data-view=\"{view}\" has no graph in data.json")
    for name in graphs:
        if name not in scanner.views:
            errors.append(f"data.json: graph '{name}' is not shown; add <div class=\"graph-box\" data-view=\"{name}\"></div>")
    for legend in scanner.legends:
        for name in legend.replace(",", " ").split():
            if name not in graphs:
                errors.append(f"content.html: data-legend names unknown graph '{name}'")
    if data.get("systems") and scanner.systems != 1:
        errors.append("content.html: systems exist in data.json, add exactly one <div data-systems></div>")
    if not data.get("systems") and scanner.systems:
        errors.append("content.html: <div data-systems> is present but data.json has no systems")
    return errors


def placeholders(content, data):
    found = []
    for n, line in enumerate(content.splitlines(), 1):
        if PLACEHOLDER.search(line):
            found.append(f"content.html:{n}: {line.strip()[:80]}")

    def walk(value, path):
        if isinstance(value, dict):
            for k, v in value.items():
                walk(v, f"{path}.{k}")
        elif isinstance(value, list):
            for i, v in enumerate(value):
                walk(v, f"{path}[{i}]")
        elif isinstance(value, str) and PLACEHOLDER.search(value):
            found.append(f"data.json{path}: {value[:80]}")

    walk(data, "")
    return found


def script_json(data):
    text = json.dumps(data, ensure_ascii=False, indent=1, allow_nan=False)
    return (text.replace("</", "<\\/").replace("<!--", "<\\!--")
            .replace("\u2028", "\\u2028").replace("\u2029", "\\u2029"))


def assemble(content, data):
    return "\n".join([
        "<!doctype html>",
        f'<html lang="{html.escape(data["lang"], quote=True)}">',
        "<head>",
        '<meta charset="utf-8">',
        '<meta name="viewport" content="width=device-width, initial-scale=1">',
        f"<title>{html.escape(data['title'])}</title>",
        "<style>",
        read(ASSETS / "style.css").strip(),
        "</style>",
        "</head>",
        "<body>",
        content.strip(),
        "<script>",
        f"window.DATA = {script_json(data)};",
        "</script>",
        "<script>",
        read(ASSETS / "renderer.js").strip(),
        "</script>",
        "<script>",
        read(ASSETS / "vendor" / "cytoscape.min.js").strip(),
        "</script>",
        "</body>",
        "</html>",
        "",
    ])


def build(out, output=None, draft=False):
    src = out / "src"
    content = read(src / "content.html")
    try:
        data = json.loads(read(src / "data.json"))
    except json.JSONDecodeError as error:
        raise ValueError(f"data.json: {error}") from None
    errors = check_data(data)
    if not errors:
        errors = check_content(content, data)
    if not errors and not draft:
        errors = [f"placeholder left: {p}" for p in placeholders(content, data)]
    if errors:
        raise ValueError("\n".join(errors))
    target = Path(output) if output else out / "architecture.html"
    save(target, assemble(content, data))
    return target


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    init = sub.add_parser("init", help="copy the starter sources into OUT/src")
    init.add_argument("--out", type=Path, required=True)
    make = sub.add_parser("build", help="check OUT/src and write the HTML file")
    make.add_argument("--out", type=Path, required=True)
    make.add_argument("--output", type=Path, help="HTML path, default OUT/architecture.html")
    make.add_argument("--draft", action="store_true", help="allow TODO placeholders")
    args = parser.parse_args()
    try:
        if args.command == "init":
            initialize(args.out)
            print(args.out / "src")
        else:
            print(build(args.out, args.output, args.draft))
    except (OSError, ValueError) as error:
        print(error, file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
