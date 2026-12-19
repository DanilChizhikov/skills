"""Smoke-test generation, approval, invalidation and the feedback server."""
import json
import tempfile
import threading
import unittest
from http.client import HTTPConnection
from pathlib import Path

from build import KINDS, build, initialize, read, save, encode
from serve import Handler, ThreadingHTTPServer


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
