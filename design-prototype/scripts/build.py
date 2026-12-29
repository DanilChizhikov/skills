"""Generate an offline prototype from the project's editable sources."""
import argparse
import hashlib
import html
import json
import os
from pathlib import Path
import re
import shutil
import tempfile
import uuid
from urllib.parse import quote

ASSETS = Path(__file__).resolve().parents[1] / "assets"
KINDS = ("desktop", "website", "game", "mobile", "watch")
COLOR = re.compile(r"#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{8})|rgba?\([0-9., ]+\)")


def read(path):
    return path.read_text(encoding="utf-8")


def encode(data):
    return json.dumps(data, ensure_ascii=False, indent=2, allow_nan=False)


def save(path, text):
    if path.is_symlink():
        raise ValueError(f"Symbolic link: {path}")
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False, mode="w",
                                     encoding="utf-8", newline="\n") as f:
        f.write(text + "\n")
    try:
        os.replace(f.name, path)
    finally:
        Path(f.name).unlink(missing_ok=True)


def initialize(out, kind):
    if any((out / name).exists() for name in
           ("src", "prototype.html", "feedback.json", "design.json")):
        raise ValueError("This directory already contains a prototype. Review its sources and run build.")
    src = out / "src"
    shutil.copytree(ASSETS / kind, src)
    profile = json.loads(read(src / "profile.json"))
    profile["designId"] = uuid.uuid4().hex
    # A template lists only the colors that differ from the shared themes.
    extra = {theme["id"]: theme for theme in profile.get("themes", [])}
    profile["themes"] = json.loads(read(ASSETS / "shared" / "themes.json"))
    for theme in profile["themes"]:
        theme["colors"].update(extra.get(theme["id"], {}).get("colors", {}))
    save(src / "profile.json", encode(profile))
    save(out / "feedback.json", "[]")


def validate_themes(themes):
    if not isinstance(themes, list) or not themes:
        raise ValueError("themes")
    if len({theme["id"] for theme in themes}) != len(themes):
        raise ValueError("Theme ids must be unique")
    roles = {role for theme in themes for role in theme["colors"]}
    roles |= set(json.loads(read(ASSETS / "shared" / "themes.json"))[0]["colors"])
    for theme in themes:
        if not re.fullmatch("[a-z][a-z0-9-]*", theme["id"]) or not theme["name"]:
            raise ValueError("Check the id and name of each theme")
        if theme["scheme"] not in ("light", "dark"):
            raise ValueError(f'Theme {theme["id"]}: scheme must be light or dark')
        missing = sorted(roles - set(theme["colors"]))
        if missing:
            raise ValueError(f'Theme {theme["id"]} has no color for {", ".join(missing)}')
        for role, value in theme["colors"].items():
            if not re.fullmatch("[a-z][a-z0-9-]*", role) or not COLOR.fullmatch(value):
                raise ValueError(f'Theme {theme["id"]}, color {role}: use #RRGGBB, #RRGGBBAA or rgba()')


def validate(profile, specification=None):
    if profile["platform"] not in KINDS or not re.fullmatch("[0-9a-f]{32}", profile["designId"]):
        raise ValueError("Check platform and designId")
    for key in ("screens", "platforms"):
        names = profile[key]
        if not isinstance(names, list) or not names or len(set(names)) != len(names):
            raise ValueError(key)
    if "themes" in profile:
        validate_themes(profile["themes"])
        sizes = profile.get("sizes")
        if sizes is not None and (len(sizes) != len(profile["platforms"]) or not all(
                len(size) == 2 and all(isinstance(n, int) and 180 <= n <= 4096 for n in size) for size in sizes)):
            raise ValueError("sizes: give [width, height] for each platform, 180 to 4096")
    else:
        for key in ("a", "bg", "ink", "paper"):
            if not re.fullmatch("#[0-9a-fA-F]{6}", profile["colors"][key]):
                raise ValueError(key)
    if specification is None:
        return
    for key in ("components", "views", "typography", "spacing", "interactions"):
        if not isinstance(specification.get(key), dict) or not specification[key]:
            raise ValueError(f"Provide {key} in handoff.json")
    for name in profile["screens"]:
        ids = specification["views"][name]
        if not isinstance(ids, list) or not ids or not all(k in specification["components"] for k in ids):
            raise ValueError(f"Check the components for screen {name}")
    for key, component in specification["components"].items():
        if not component.get("description") or not component.get("states"):
            raise ValueError(f"Provide a description and states for {key}")


def color_table(tokens):
    names = list(tokens)
    lines = ["| Role | " + " | ".join(names) + " |", "| --- |" + " --- |" * len(names)]
    for role in tokens[names[0]]:
        lines.append(f"| `{role}` | " + " | ".join(f"`{tokens[name][role]}`" for name in names) + " |")
    return "\n".join(lines)


def design_document(spec, snapshot):
    """Render the approved handoff as portable Markdown with offline links."""
    version = spec["designVersion"]
    lines = [
        f'# {spec["brand"]} — Approved design',
        f'Version {version} · {", ".join(spec["platforms"])}',
        f"[Interactive prototype]({snapshot}/prototype.html) · "
        f"[Machine-readable specification]({snapshot}/design.json)",
    ]
    for key, title in (("principles", "Design principles"), ("layout", "Layout")):
        if spec.get(key):
            lines.extend([f"## {title}", spec[key]])
    for key, title in (("tokens", "Colors"), ("typography", "Typography"),
                       ("spacing", "Spacing"), ("assets", "Assets")):
        if spec.get(key):
            lines.append(f"## {title}")
            if key == "tokens" and all(isinstance(value, dict) for value in spec[key].values()):
                lines.append(color_table(spec[key]))
                continue
            entries = []
            for name, value in spec[key].items():
                text = value if isinstance(value, str) else json.dumps(value, ensure_ascii=False)
                entries.append(f"- `{name}` — {text}")
            lines.append("\n".join(entries))
    lines.append("## Screens")
    for screen, ids in spec["views"].items():
        lines.append(f"### [{screen}]({snapshot}/prototype.html#screen={quote(screen, safe='')})")
        lines.append("\n".join(
            f'- `{key}` — {spec["components"][key]["description"]}' for key in ids))
    lines.append("## Interactions")
    lines.extend(f"**{name}** — {behavior}" for name, behavior in spec["interactions"].items())
    for key, title in (("overlays", "Overlays"), ("input", "Input and accessibility"),
                       ("changes", "Changes from the current UI"), ("implementation", "Implementation"),
                       ("scenarios", "Prototype scenarios")):
        if spec.get(key):
            lines.extend([f"## {title}", spec[key]])
    return "\n\n".join(lines)


def publish(out, spec, page):
    folder = out / "approved"
    snapshot = folder / f'v{spec["designVersion"]}'
    document = out / "DESIGN.md"
    marker = f'<!-- design-prototype {spec["designId"]} -->'
    if document.is_symlink() or (document.exists() and not read(document).startswith(marker)):
        raise ValueError("Preserve existing DESIGN.md. Choose a separate output directory.")
    if folder.is_symlink() or snapshot.is_symlink():
        raise ValueError("Invalid approval directory")
    markdown = marker + "\n" + design_document(spec, snapshot.relative_to(out).as_posix())
    files = {"prototype.html": page, "design.json": encode(spec)}
    if snapshot.exists():
        for name, content in files.items():
            path = snapshot / name
            if path.is_symlink() or read(path) != content + "\n":
                raise ValueError(f"Existing approval differs: {snapshot}")
    else:
        folder.mkdir(exist_ok=True)
        with tempfile.TemporaryDirectory(dir=folder) as temp:
            staged = Path(temp) / "snapshot"
            staged.mkdir()
            for name, content in files.items():
                save(staged / name, content)
            staged.rename(snapshot)
    save(document, markdown)


def build(out, approve=None):
    src = out / "src"
    profile = json.loads(read(src / "profile.json"))
    validate(profile)
    # Prototypes made before themes keep their original look, version and approval.
    themed = "themes" in profile
    shared = ASSETS / ("shared" if themed else "legacy")
    def shared_text(name):
        local = src / "shared" / name
        return read(local if local.is_file() else shared / name)

    shell = shared_text("shell.html")
    if themed:
        devices = profile["platform"] == "mobile"
        styles = [shared_text("kit.css"), shared_text("style.css")]
        scripts = [shared_text("icons.js"), shared_text("helpers.js")]
        if devices:
            styles.append(read(src / "devices.css"))
            scripts.append(read(src / "devices.js"))
        style = "\n".join(styles + [read(src / "style.css")])
        app = "\n".join(scripts + [read(src / "app.js")])
    else:
        style = shared_text("style.css") + "\n" + read(src / "style.css")
        app = shared_text("helpers.js") + "\n" + read(src / "app.js")
        if profile["platform"] == "mobile":
            style += "\n" + read(src / "devices.css")
            app += "\n" + read(src / "devices.js")
    review = shared_text("review.js")
    digest = hashlib.sha256(encode([profile, shell, style, app, review]).encode()).hexdigest()
    page = out / "prototype.html"
    version = 1
    if page.exists():
        previous = re.search(r'<!-- prototype (\w+) (\d+) (\w+) -->', read(page))
        if not previous or previous[1] != profile["designId"]:
            raise ValueError("Unrelated file prototype.html")
        version = int(previous[2]) + int(previous[3] != digest)
    meta = dict(schemaVersion=1, designVersion=version, sourceHash=digest,
                designId=profile["designId"], platform=profile["platform"],
                brand=profile["brand"],
                tokens={theme["id"]: theme["colors"] for theme in profile["themes"]}
                if themed else profile["colors"],
                screens=profile["screens"], platforms=profile["platforms"])
    target = out / "design.json"
    spec = json.loads(read(target)) if target.exists() else None
    if spec and spec.get("designId") != profile["designId"]:
        raise ValueError("Unrelated file design.json")
    if approve is not None:
        if not page.exists() or approve != version or previous[3] != digest:
            raise ValueError(f"Approval required for version {version}")
        handoff = json.loads(read(src / "handoff.json"))
        if handoff["designVersion"] != version:
            raise ValueError("Outdated version of handoff.json")
        validate(profile, handoff)
        spec = {**handoff, **meta, "status": "approved"}
    elif spec and (spec.get("sourceHash") != digest or spec.get("designVersion") != version):
        spec["status"] = "stale"
    approved = spec if spec and spec["status"] == "approved" else None
    cfg = encode(dict(profile=profile, version=version, approved=approved)).replace("<", "\\u003c")
    parts = dict(NAME=html.escape(profile["brand"]), STYLE=style, APP=app,
                 CONFIG="const {profile,version,approved}="+cfg+";", REVIEW=review)
    result = re.sub("@(NAME|STYLE|CONFIG|APP|REVIEW)", lambda m: parts[m[1]], shell)
    result += f'\n<!-- prototype {profile["designId"]} {version} {digest} -->'
    if approve is not None:
        publish(out, spec, result)
    if spec:
        save(target, encode(spec))
    save(page, result)
    print(page, "v" + str(version), "approved" if approved else "review")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("action", choices=("init", "build", "approve"))
    parser.add_argument("kind", nargs="?", choices=KINDS)
    parser.add_argument("--out", type=Path, default=Path(".agents/design"))
    parser.add_argument("--version", type=int)
    args = parser.parse_args()
    if (args.action == "init") != bool(args.kind) or (args.action == "approve") != (args.version is not None):
        parser.error("init KIND | build | approve --version N")
    try:
        if args.kind:
            initialize(args.out, args.kind)
        else:
            build(args.out, args.version)
    except (OSError, ValueError, KeyError, TypeError) as exc:
        parser.error(str(exc))
