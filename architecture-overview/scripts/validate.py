"""Smoke-test init, the data and content checks, and the assembled page."""
import json
import re
import tempfile
import unittest
from pathlib import Path

from build import ASSETS, UI_GROUPS, UI_LANGS, UI_TEXT, build, initialize, read, save


def filled(text):
    return re.sub(r"\bTODO\b", "Example", text)


class OverviewTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory(prefix="architecture test – café ")
        self.addCleanup(temp.cleanup)
        self.out = Path(temp.name)
        initialize(self.out)
        self.src = self.out / "src"

    def data(self):
        return json.loads(read(self.src / "data.json"))

    def write(self, data=None, content=None):
        if data is not None:
            save(self.src / "data.json", json.dumps(data, ensure_ascii=False))
        if content is not None:
            save(self.src / "content.html", content)

    def fill(self):
        self.write(json.loads(filled(read(self.src / "data.json"))), filled(read(self.src / "content.html")))

    def assertBuildFails(self, fragment):
        with self.assertRaises(ValueError) as caught:
            build(self.out)
        self.assertIn(fragment, str(caught.exception))

    def test_init_refuses_existing_sources(self):
        with self.assertRaises(ValueError):
            initialize(self.out)

    def test_starter_builds_as_draft_only(self):
        page = build(self.out, draft=True)
        self.assertTrue(page.exists())
        self.assertBuildFails("placeholder left")

    def test_page_is_self_contained(self):
        self.fill()
        data = self.data()
        data["graphs"]["overview"]["nodes"][3]["info"] = "Breaks </script><!-- out"
        self.write(data)
        text = read(build(self.out))
        self.assertEqual(text.count("</script>"), 3)
        self.assertIn("window.DATA = ", text)
        self.assertIn("cytoscape", text)
        self.assertNotRegex(text, r"""(src|href)=["']https?://""")
        self.assertIn('<html lang="en">', text)

    def test_custom_output_path(self):
        self.fill()
        target = self.out / "nested" / "overview.html"
        self.assertEqual(build(self.out, target), target)
        self.assertTrue(target.exists())

    def test_rejects_unknown_kind(self):
        self.fill()
        data = self.data()
        data["graphs"]["overview"]["nodes"][3]["kind"] = "ai"
        self.write(data)
        self.assertBuildFails("kind 'ai'")

    def test_rejects_missing_edge_target(self):
        self.fill()
        data = self.data()
        data["graphs"]["main-flow"]["edges"][0]["to"] = "nowhere"
        self.write(data)
        self.assertBuildFails("missing node 'nowhere'")

    def test_rejects_duplicate_node(self):
        self.fill()
        data = self.data()
        nodes = data["graphs"]["main-flow"]["nodes"]
        nodes.append(dict(nodes[0]))
        self.write(data)
        self.assertBuildFails("duplicate id")

    def test_rejects_bad_relation_and_link(self):
        self.fill()
        data = self.data()
        data["systems"][0]["graph"]["edges"][0]["rel"] = "knows"
        data["systems"][0]["links"] = [{"graph": "overview", "node": "nope"}]
        self.write(data)
        self.assertBuildFails("rel 'knows'")
        self.assertBuildFails("does not point")

    def test_rejects_graph_without_box(self):
        self.fill()
        content = read(self.src / "content.html").replace('data-view="main-flow"', 'data-view="other"')
        self.write(content=content)
        self.assertBuildFails('data-view="other" has no graph')

    def test_rejects_scripts_and_external_sources(self):
        self.fill()
        content = read(self.src / "content.html")
        self.write(content=content.replace("</main>", '<script>alert(1)</script><img src="https://x.test/a.png"></main>'))
        self.assertBuildFails("<script>")
        self.assertBuildFails("external src")

    def test_rejects_broken_anchor(self):
        self.fill()
        content = read(self.src / "content.html").replace('href="#stack"', 'href="#missing"')
        self.write(content=content)
        self.assertBuildFails("'#missing' has no target")

    def test_systems_need_a_host(self):
        self.fill()
        content = read(self.src / "content.html").replace("<div data-systems></div>", "")
        self.write(content=content)
        self.assertBuildFails("data-systems")

    def test_ui_keys_match_renderer(self):
        renderer = read(ASSETS / "renderer.js")
        start = renderer.index("const UI_BASE = {")
        end = renderer.index("};", start)
        for lang in sorted(UI_LANGS):
            block = re.search(r"\n\t\t" + lang + r": \{(.*?)\n\t\t\}", renderer[start:end], re.S).group(1)
            top = set(re.findall(r"^\t\t\t(\w+):", block, re.M))
            self.assertEqual(top, set(UI_TEXT) | set(UI_GROUPS) | {"classColumns"}, lang)
            for group, keys in UI_GROUPS.items():
                inner = re.search(r"\t\t\t" + group + r": \{(.*?)\}", block, re.S).group(1)
                self.assertEqual(set(re.findall(r"(\w+):", inner)), set(keys), f"{lang}.{group}")

    def test_other_language_needs_ui_strings(self):
        self.fill()
        data = self.data()
        data["lang"] = "de"
        self.write(data)
        self.assertBuildFails("for lang 'de' translate these 'ui' keys")
        data["ui"] = {key: "x" for key in UI_TEXT}
        data["ui"].update({group: {k: "x" for k in keys} for group, keys in UI_GROUPS.items()})
        data["ui"]["classColumns"] = ["a", "b", "c", "d"]
        self.write(data)
        self.assertIn('<html lang="de">', read(build(self.out)))

    def test_rejects_bad_ui_and_lang(self):
        self.fill()
        data = self.data()
        data["lang"] = "english"
        data["ui"] = {"serch": "Find", "kinds": {"ai": "AI"}}
        self.write(data)
        self.assertBuildFails("not a language code")
        self.assertBuildFails("unknown key 'serch'")
        self.assertBuildFails("ui.kinds: unknown key 'ai'")


if __name__ == "__main__":
    unittest.main()
