"""Smoke-test generation, approval, invalidation and the feedback server."""
import copy
import json
import re
import tempfile
import threading
import unittest
from http.client import HTTPConnection
from pathlib import Path

from build import ASSETS, KINDS, build, encode, initialize, read, save, validate
from serve import Handler, ThreadingHTTPServer


def rgba(value):
    if value.startswith("#"):
        parts = [int(value[i:i + 2], 16) for i in range(1, len(value), 2)]
        return parts[:3] + [parts[3] / 255 if len(parts) == 4 else 1]
    return [float(part) for part in re.findall(r"[0-9.]+", value)]


def contrast(front, back):
    """Contrast of two theme colors. The back color must be opaque."""
    def light(color):
        linear = [c / 255 / 12.92 if c / 255 <= .03928 else ((c / 255 + .055) / 1.055) ** 2.4 for c in color]
        return .2126 * linear[0] + .7152 * linear[1] + .0722 * linear[2]
    front, back = rgba(front), rgba(back)
    alpha = front[3] if len(front) > 3 else 1
    a, b = light([f * alpha + g * (1 - alpha) for f, g in zip(front[:3], back[:3])]), light(back[:3])
    return (max(a, b) + .05) / (min(a, b) + .05)


class PrototypeTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory(prefix="UI test – café ")
        self.addCleanup(temp.cleanup)
        self.out = Path(temp.name)

    def test_lifecycle(self):
        for kind in KINDS:
            with self.subTest(kind=kind):
                out = self.out / kind
                initialize(out, kind)
                with self.assertRaises(ValueError):
                    initialize(out, kind)
                build(out)
                src = out / "src"
                profile = json.loads(read(src / "profile.json"))
                page = out / "prototype.html"
                document = out / "DESIGN.md"
                snapshot = out / "approved/v1"
                self.assertFalse(document.exists())
                self.assertFalse(snapshot.exists())
                self.assertIn('"approved": null', read(page))
                payload = [{"id": "example"}]
                save(out / "feedback.json", encode(payload))
                with self.assertRaises(ValueError):
                    build(out, 2)
                handoff = dict(designVersion=1, typography={"body": 16}, spacing={"base": 8},
                               principles="Prioritize clarity.", layout="Use a single column.",
                               interactions={"screen.0": "Show"},
                               views={n: [f"screen.{i}"] for i,n in enumerate(profile["screens"])},
                               components={f"screen.{i}": dict(description=n, states=["default"])
                                           for i,n in enumerate(profile["screens"])})
                save(src / "handoff.json", encode(handoff))
                save(document, "Existing project design")
                with self.assertRaisesRegex(ValueError, "Preserve existing"):
                    build(out, 1)
                self.assertEqual(read(document), "Existing project design\n")
                document.rename(out / "original.md")
                build(out, 1)
                build(out, 1)
                baseline = read(document)
                self.assertIn("Prioritize clarity.", baseline)
                self.assertIn("approved/v1/prototype.html#screen=", baseline)
                self.assertIn("approved/v1/design.json", baseline)
                self.assertIn("| Role | dark | light |", baseline)
                self.assertEqual(set(json.loads(read(out / "design.json"))["tokens"]), {"dark", "light"})
                original = read(page)
                self.assertEqual(read(snapshot / "prototype.html"), original)
                self.assertEqual(read(snapshot / "design.json"), read(out / "design.json"))
                self.assertEqual(json.loads(read(out / "design.json"))["status"], "approved")
                self.assertIn('"status": "approved"', read(page))
                save(src / "style.css", read(src / "style.css") + "\n.app{color:red}")
                handoff["designVersion"] = 2
                save(src / "handoff.json", encode(handoff))
                with self.assertRaisesRegex(ValueError, "Approval required"):
                    build(out, 2)
                build(out)
                self.assertEqual(json.loads(read(out / "design.json"))["status"], "stale")
                self.assertIn('"approved": null', read(page))
                self.assertEqual(json.loads(read(out / "feedback.json")), payload)
                self.assertEqual(read(document), baseline)
                self.assertEqual(read(snapshot / "prototype.html"), original)
                self.assertEqual(json.loads(read(snapshot / "design.json"))["status"], "approved")
                build(out, 2)
                self.assertIn("approved/v2/prototype.html", read(document))
                self.assertEqual(read(out / "approved/v2/prototype.html"), read(page))
                self.assertEqual(read(snapshot / "prototype.html"), original)

    def test_themes(self):
        initialize(self.out, "desktop")
        good = json.loads(read(self.out / "src/profile.json"))
        validate(good)
        for change in (
            lambda p: p.update(themes=[]),
            lambda p: p["themes"][1].update(id="dark"),
            lambda p: p["themes"][0].update(scheme="dim"),
            lambda p: p["themes"][0]["colors"].pop("surface"),
            lambda p: p["themes"][0]["colors"].update(brand="#112233"),
            lambda p: p["themes"][0]["colors"].update(text="red;background:url(//example.org)"),
            lambda p: p.update(sizes=[[100, 100]]),
        ):
            profile = copy.deepcopy(good)
            change(profile)
            with self.assertRaises(ValueError):
                validate(profile)
        for theme in good["themes"]:
            theme["colors"]["brand"] = "#112233"
        validate(good)

    def test_contrast(self):
        for theme in json.loads(read(ASSETS / "shared/themes.json")):
            colors = theme["colors"]
            pairs = [(text, back) for text in ("text", "muted", "faint") for back in ("frame", "card", "surface", "popover")]
            pairs += [(role, back) for role in colors if role.endswith("-text") for back in ("card", "surface")]
            pairs.append(("on-primary", "primary"))
            for front, back in pairs:
                with self.subTest(theme=theme["id"], front=front, back=back):
                    self.assertGreaterEqual(contrast(colors[front], colors[back]), 4.5)

    def test_templates(self):
        icons = set(re.findall(r'^"([a-z0-9-]+)":', read(ASSETS / "shared/icons.js"), re.M))
        roles = set(json.loads(read(ASSETS / "shared/themes.json"))[0]["colors"])
        shared = "".join(read(ASSETS / "shared" / name) for name in ("kit.css", "style.css", "helpers.js", "review.js"))
        for kind in KINDS:
            text = "".join(read(path) for path in sorted((ASSETS / kind).iterdir()))
            with self.subTest(kind=kind):
                # Real icons and layout gaps, no symbols or wide spaces standing in for them.
                self.assertEqual(re.findall("[\u25a0-\u25ff\u2600-\u27bf\u3000]", text), [])
                self.assertEqual(set(re.findall(r"icon\('([^']+)'", text)) - icons, set())
                self.assertNotRegex(text, r"(?:src|href)=.?https?:|url\(.?https?:|@import|\bfetch\(")
                defined = roles | set(re.findall(r"--([a-z0-9-]+)\s*:", shared + text))
                defined |= {"top", "right", "bottom", "left", "al", "ar", "cl", "cr", "dock", "tab", "mid", "rad"}
                self.assertEqual(set(re.findall(r"var\(--([a-z0-9-]+)\)", shared + text)) - defined, set())
        self.assertIn("Permission to use, copy, modify", read(ASSETS / "shared/icons.js"))

    def test_earlier_prototypes(self):
        """A profile without themes keeps the look, version and approval it had."""
        src = self.out / "src"
        src.mkdir()
        profile = dict(platform="website", brand="Old", screens=["Home"], platforms=["Desktop"], width=1280, height=820,
                       colors=dict(a="#ae4524", bg="#f6f2e9", ink="#302821", paper="#e7ddcb"), itemCount=1, designId="0" * 32)
        save(src / "profile.json", encode(profile))
        save(src / "app.js", "function renderApp(){return title('Home')}\nfunction act(a){}")
        save(src / "style.css", ".website{padding:22px}")
        build(self.out)
        page = read(self.out / "prototype.html")
        self.assertIn(read(ASSETS / "legacy/review.js"), page)
        self.assertNotIn(read(ASSETS / "shared/kit.css"), page)
        build(self.out)
        self.assertEqual(read(self.out / "prototype.html"), page)

    def test_feedback(self):
        initialize(self.out, "mobile")
        build(self.out)
        with ThreadingHTTPServer(("127.0.0.1", 0), Handler) as server:
            server.directory = self.out
            server.design_id = json.loads(read(self.out / "src/profile.json"))["designId"]
            worker = threading.Thread(target=server.serve_forever, daemon=True)
            worker.start()

            def request(path, body=None, origin=None):
                conn = HTTPConnection(*server.server_address, timeout=5)
                headers = {"Content-Type": "application/json"}
                if origin:
                    headers["Origin"] = origin
                try:
                    conn.request("POST" if body else "GET", path, body, headers)
                    response = conn.getresponse()
                    return response.status, response.read()
                finally:
                    conn.close()

            try:
                self.assertEqual(request("/")[0], 200)
                self.assertEqual(request("/src/profile.json")[0], 404)
                path = "/feedback.json"
                data = json.loads(request(path)[1])
                data["comments"].append({"designId": server.design_id, "message": "Hello"})
                payload = encode(data).encode()
                self.assertEqual(request(path, payload, "https://example.org")[0], 403)
                self.assertEqual(request(path, payload)[0], 200)
                self.assertEqual(request(path, payload)[0], 409)
                self.assertEqual(json.loads(request(path)[1])["comments"], data["comments"])
            finally:
                server.shutdown()
                worker.join()


if __name__ == "__main__":
    unittest.main()
