"""Test the log readers, the run state, and the panel server end to end."""
import datetime
import errno
import http.client
import json
import os
import re
import socket
import subprocess
import sys
import tempfile
import time
import unittest
from pathlib import Path
from unittest import mock

import monitor

SCRIPT = Path(monitor.__file__).resolve()
NOW = int(time.time())
HEADER = ("Run: Email login\nLanguage: de\nSubagents: model sonnet, effort medium, context window 200000\n\n"
          "| Project | Task | Agent | Status | Revisions | Context | Result |\n| --- | --- | --- | --- | --- | --- | --- |\n")


def stamp(seconds):
    """A log time that many seconds after the run started, ten minutes ago."""
    moment = datetime.datetime.fromtimestamp(NOW - 600 + seconds, datetime.timezone.utc)
    return moment.strftime("%Y-%m-%dT%H:%M:%S.000Z")


def row(task, agent, status, revisions=0, context="-", result=""):
    return f"| shop | {task} | {agent} | {status} | {revisions}/3 | {context} | {result} |\n"


def append(path, *entries):
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "a", encoding="utf-8", newline="\n") as file:
        for entry in entries:
            file.write(json.dumps(entry, ensure_ascii=False, separators=(",", ":")) + "\n")


def user(at, text, **more):
    return dict(type="user", timestamp=stamp(at), message=dict(role="user", content=text), **more)


def assistant(at, *blocks, stop="tool_use", tokens=1000, model="claude-sonnet-5-6", **more):
    usage = dict(input_tokens=2, cache_creation_input_tokens=0, cache_read_input_tokens=tokens - 2, output_tokens=0)
    return dict(type="assistant", timestamp=stamp(at), effort="medium", **more,
                message=dict(model=model, content=list(blocks), stop_reason=stop, usage=usage))


def tool(name, **data):
    return dict(type="tool_use", name=name, input=data)


def said(text):
    return dict(type="text", text=text)


def codex(at, kind, entry="event_msg", **data):
    return dict(timestamp=stamp(at), type=entry, payload=dict(type=kind, **data))


class Case(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory(prefix="lead agent – тест ", ignore_cleanup_errors=True) \
            if sys.version_info >= (3, 10) else tempfile.TemporaryDirectory(prefix="lead agent – тест ")
        self.addCleanup(temporary.cleanup)
        self.home = Path(temporary.name)
        self.variables = dict(CLAUDE_CONFIG_DIR=str(self.home / "claude"), CODEX_HOME=str(self.home / "codex"),
                              LEAD_AGENT_HOME=str(self.home / "state"))
        patch = mock.patch.dict(os.environ, self.variables)
        patch.start()
        self.addCleanup(patch.stop)
        self.main = self.home / "claude" / "projects" / "-work-shop" / "session-1.jsonl"
        self.watcher = monitor.Watcher()

    def runs(self):
        self.watcher.looked = 0
        self.watcher.refresh()
        return self.watcher.runs()

    # Claude Code fixtures

    def lead(self, at, *blocks):
        append(self.main, assistant(at, *blocks, model="claude-opus-5-6"))

    def ledger(self, at, *rows):
        self.lead(at, tool("Write", file_path="/work/shop/.agents/lead-agent.md", content=HEADER + "".join(rows)))

    def begin(self):
        append(self.main, user(0, "<command-name>/lead-agent</command-name>\n<command-args>Add email login. Test it.</command-args>",
                               cwd="/work/shop"))

    def log(self, key, *entries, **meta):
        path = self.main.with_suffix("") / "subagents" / f"agent-{key}.jsonl"
        if meta:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.with_suffix(".meta.json").write_text(json.dumps(dict(spawnDepth=1, model="sonnet", **meta)), encoding="utf-8")
        append(path, *entries)
        return path


class ClaudeTests(Case):
    def test_run_with_revision_replacement_and_queue(self):
        self.begin()
        self.log("a1", user(10, "Brief"), assistant(20, tool("Edit", file_path="/work/shop/src/form.tsx"), tokens=152000),
                 assistant(30, said("Result: Form works\nFiles: src/form.tsx\nChecks: 1 of 9 failed\nOpen: None"), stop="end_turn", tokens=152000),
                 description="Build the form")
        self.ledger(12, row("Login form", "a1", "running"), row("Check login", "-", "queued"))
        self.ledger(40, row("Login form", "a1", "retired", 1, "76%"), row("Check login", "-", "queued"))
        self.log("a2", user(50, "Brief"), assistant(55, tool("mcp__x__menu_Bash", command="npm test -- login"), tokens=36000), description="Fix the form")
        self.ledger(52, row("Login form", "a2", "running", 1), row("Check login", "-", "queued"))
        run, = self.runs()
        self.assertEqual((run["host"], run["project"], run["title"], run["ask"]), ("claude", "shop", "Email login", "Add email login. Test it."))
        self.assertEqual((run["model"], run["effort"], run["mark"], run["queued"]), ("Opus 5.6", "medium", "running", ["Check login"]))
        old, new = run["agents"]
        self.assertEqual((old["status"], old["context"], old["next"], old["files"]), ("retired", 76, "a2", 1))
        self.assertEqual(old["report"], dict(result="Form works", files="src/form.tsx", checks="1 of 9 failed", open="None"))
        self.assertEqual((new["status"], new["after"], new["task"], new["model"], new["revisions"], new["context"]),
                         ("running", "a1", "Login form", "Sonnet 5.6", 1, 18))
        self.assertEqual((new["acts"][0]["kind"], new["acts"][0]["text"]), ("run", "npm test -- login"))
        self.assertEqual([event["kind"] for event in run["events"]], ["replace", "retired", "report", "start"])

    def test_same_agent_gets_a_revision_and_is_accepted(self):
        self.begin()
        path = self.log("a1", user(10, "Brief"), assistant(20, tool("SubagentHandback", message="Result: First try")), description="Task")
        self.ledger(25, row("Task", "a1", "review"))
        self.assertEqual(self.runs()[0]["agents"][0]["status"], "review")
        append(path, user(21, [dict(type="tool_result", content="ok")]), user(22, "<system-reminder>note</system-reminder>", isMeta=True))
        self.assertEqual(len(self.runs()[0]["agents"][0]["segments"]), 2)
        append(path, user(40, "Revision", isMeta=True, origin=dict(kind="peer")))
        self.assertEqual(self.runs()[0]["agents"][0]["status"], "running")
        append(path, assistant(50, said("Result: Second try"), stop="end_turn"))
        self.lead(60, tool("Edit", file_path="lead-agent.md", old_string="", new_string=row("Task", "a1", "accepted", 1)))
        run, = self.runs()
        view, = run["agents"]
        self.assertEqual((view["status"], view["revisions"], view["report"]["result"], run["mark"]), ("accepted", 1, "Second try", "accepted"))
        self.assertEqual([segment[2] for segment in view["segments"]], ["run", "review", "run", "review"])
        self.assertEqual([event["kind"] for event in run["events"]], ["accepted", "report", "revision", "report", "start"])

    def test_question_for_the_user(self):
        self.begin()
        self.log("a1", user(10, "Brief"), assistant(20, said("Open: Which iOS version?"), stop="end_turn"), description="Task")
        self.ledger(30, row("Task", "a1", "blocked", result="Which iOS version?"))
        run, = self.runs()
        self.assertEqual((run["mark"], run["agents"][0]["status"], run["agents"][0]["note"]), ("blocked", "blocked", "Which iOS version?"))

    def test_retired_after_acceptance_stays_accepted(self):
        self.begin()
        self.log("a1", user(10, "Brief"), assistant(20, said("Result: Done"), stop="end_turn"), description="Task")
        self.ledger(30, row("Task", "a1", "accepted"))
        self.ledger(31, row("Task", "a1", "retired"))
        run, = self.runs()
        self.assertEqual((run["mark"], run["agents"][0]["status"]), ("accepted", "accepted"))

    def test_task_is_not_shown_twice_before_the_ledger_names_the_agent(self):
        self.begin()
        self.ledger(5, row("One", "-", "queued"), row("Two", "-", "queued"))
        self.log("a1", user(10, "Brief"), description="One")
        self.log("a2", user(11, "Brief"), description="Something else")
        self.assertEqual(self.runs()[0]["queued"], [])

    def test_rewritten_ledger_replaces_the_queue(self):
        self.begin()
        self.ledger(5, row("Fix cart", "-", "queued"), row("Docs", "-", "queued"))
        self.log("a1", user(10, "Brief"), assistant(20, said("Result: Done"), stop="end_turn"), description="Fix")
        self.ledger(30, row("Fix cart and check it", "a1", "accepted"), row("Docs", "-", "queued"))
        self.assertEqual(self.runs()[0]["queued"], ["Docs"])
        self.ledger(40, row("Fix cart and check it", "a1", "accepted"))
        self.assertEqual((self.runs()[0]["queued"], self.runs()[0]["mark"]), ([], "accepted"))

    def test_language_of_the_run(self):
        self.begin()
        self.lead(1, tool("Bash", command="cat lead-agent/SKILL.md"))
        self.assertIsNone(self.runs()[0]["lang"])
        for written, code in (("Language: <two-letter code>", None), ("Language: Russian", None), ("Language: pt-BR", "pt"), ("+Language: ru", "ru")):
            self.lead(2, tool("Write", content="Run: X\n" + written))
            self.assertEqual(self.runs()[0]["lang"], code)
        self.lead(3, tool("Bash", command="printf '%s\\n' 'Run: Y' 'Language: ja' > lead-agent.md"))
        self.assertEqual((self.runs()[0]["lang"], self.runs()[0]["title"]), ("ja", "Y"))

    def test_skill_tool_starts_a_run_and_other_sessions_do_not(self):
        append(self.main.with_name("other.jsonl"), user(0, "Edit lead-agent/SKILL.md", cwd="/work/shop"),
               assistant(1, tool("Bash", command="cat lead-agent/SKILL.md | head")))
        append(self.main, user(0, "Do it in parallel", cwd="C:\\work\\shop"), assistant(1, tool("Skill", skill="tools:lead-agent")))
        run, = self.runs()
        self.assertEqual((run["project"], run["ask"], run["agents"]), ("shop", "Do it in parallel", []))

    def test_half_written_and_broken_lines(self):
        self.begin()
        path = self.log("a1", user(10, "Brief"), description="Задача")
        line = json.dumps(assistant(20, said("Result: Готово"), stop="end_turn"), ensure_ascii=False).encode()
        with open(path, "ab") as file:
            file.write(b"not json\n" + line[:-9])
        self.assertEqual(self.runs()[0]["agents"][0]["status"], "running")
        with open(path, "ab") as file:
            file.write(line[-9:] + b"\n")
        self.assertEqual(self.runs()[0]["agents"][0]["report"]["result"], "Готово")

    def test_silent_agent_is_shown_as_stopped(self):
        self.begin()
        path = self.log("a1", user(10, "Brief"), description="Task")
        for item in (path, self.main):
            os.utime(item, (NOW - 3600, NOW - 3600))
        run, = self.runs()
        self.assertEqual((run["mark"], run["agents"][0]["status"]), ("stopped", "stopped"))


class CodexTests(Case):
    def path(self, name):
        return self.home / "codex" / "sessions" / datetime.date.today().strftime("%Y/%m/%d") / f"rollout-{name}.jsonl"

    def fill(self):
        table = HEADER + row("Rounding", "/root/fix_rounding", "accepted", 0, "22%") + row("Totals", "-", "queued")
        append(self.path("1-lead"), codex(0, None, "session_meta", id="lead", cwd="/work/billing", source="exec"),
               codex(1, "message", "response_item", role="user", content=[dict(type="input_text", text="Use $lead-agent. Fix the tests")]),
               codex(1, "message", "response_item", role="user", content=[dict(type="input_text", text="<skill>\n<name>lead-agent</name>\n...")]),
               codex(1, None, "turn_context", model="gpt-lead", effort="medium"),
               codex(60, "item_completed", item=dict(type="CommandExecution", command=["sh", "-lc", f"cat > lead-agent.md <<'EOF'\n{table}EOF"])))
        spawn = dict(subagent=dict(thread_spawn=dict(parent_thread_id="lead", depth=1, agent_path="/root/fix_rounding")))
        usage = dict(total_token_usage=dict(total_tokens=999999), last_token_usage=dict(total_tokens=56848), model_context_window=258400)
        append(self.path("2-sub"), codex(5, None, "session_meta", id="sub", cwd="/work/billing", source=spawn), codex(5, "task_started"),
               codex(6, None, "turn_context", model="gpt-small", effort="low"),
               codex(7, "custom_tool_call", "response_item", name="exec", input='const r = await tools.exec_command({cmd:"pytest \\"tests\\"",workdir:"/w"});'),
               codex(8, "item_completed", item=dict(type="FileChange", changes={"/work/billing/invoice.py": dict(type="update")})),
               codex(9, "function_call", "response_item", name="exec_command", arguments=json.dumps(dict(cmd="cat > docs/a.md <<'EOF'\nx\nEOF"))),
               codex(9, "token_count", info=usage), codex(50, "task_complete", last_agent_message="**Result:** Fixed\n**Checks:** 11 passed"))
        append(self.path("3-other"), codex(0, None, "session_meta", id="other", cwd="/work/x", source=dict(subagent=dict(other="guardian"))))

    def test_run(self):
        self.fill()
        run, = self.runs()
        self.assertEqual((run["host"], run["project"], run["title"], run["ask"], run["model"], run["queued"]),
                         ("codex", "billing", "Email login", "Fix the tests", "gpt-lead", ["Totals"]))
        view, = run["agents"]
        self.assertEqual((view["name"], view["task"], view["status"], view["model"], view["effort"], view["context"], view["files"]),
                         ("fix_rounding", "Rounding", "accepted", "gpt-small", "low", 22, 2))
        self.assertEqual([act["text"] for act in view["acts"]], ["docs/a.md", "invoice.py", 'pytest "tests"'])
        self.assertEqual(view["report"], dict(result="Fixed", checks="11 passed"))

    def test_context_command(self):
        self.fill()
        self.log("a1", user(1, "Brief"), assistant(2, said("x"), tokens=84000), dict(type="system", subtype="compact_boundary"), description="Task")

        def ask(*arguments):
            command = [sys.executable, "-B", str(SCRIPT), "context", *arguments]
            return subprocess.run(command, capture_output=True, text=True, env={**os.environ, "CODEX_THREAD_ID": "lead"}).stdout.strip()

        self.assertEqual(ask("/root/fix_rounding"), "22% (56848 of 258400 tokens)")
        self.assertEqual(ask("a1"), "42% (84000 of 200000 tokens), compacted")
        self.assertEqual(ask("a1", "--window", "1000000"), "8% (84000 of 1000000 tokens), compacted")
        self.assertEqual(ask("../a1"), "unknown")


class LedgerFileTests(Case):
    def test_agent_without_logs(self):
        project = self.home / "game"
        path = project / ".agents" / "lead-agent.md"
        path.parent.mkdir(parents=True)
        monitor.save_state("projects.json", {str(project): "cursor"})
        path.write_text(HEADER + row("Menu", "x1", "running", context="unknown"), encoding="utf-8")
        os.utime(path, (NOW - 60, NOW - 60))
        self.assertEqual(self.runs()[0]["agents"][0]["status"], "running")
        path.write_text(HEADER + row("Menu", "x1", "accepted", 1, "35%", "Works"), encoding="utf-8")
        os.utime(path, (NOW, NOW))
        run, = self.runs()
        view, = run["agents"]
        self.assertEqual((run["host"], run["project"], run["title"], view["status"], view["context"], view["revisions"], view["files"]),
                         ("cursor", "game", "Email login", "accepted", 35, 1, None))


class StateAndRestartTests(Case):
    def test_atomic_state_publish_retries_only_transient_sharing_failure(self):
        old = {"port": 42, "key": "old"}
        new = {"port": 42, "key": "old", "launch": "new"}
        monitor.save_state("server.json", old)
        replace = os.replace
        error = PermissionError(errno.EACCES, "synthetic sharing violation")
        error.winerror = 32

        def retry(source, destination):
            self.assertEqual(monitor.load_state("server.json", {}), old)
            if attempts.call_count == 1:
                raise error
            return replace(source, destination)

        with mock.patch.object(monitor.os, "replace", side_effect=retry) as attempts:
            monitor.save_state("server.json", new)
        self.assertEqual(attempts.call_count, 2)
        self.assertEqual(monitor.load_state("server.json", {}), new)
        self.assertEqual(list(monitor.state_dir().glob("server.json.*")), [])

    def test_atomic_state_publish_timeout_leaves_previous_state_and_no_temp(self):
        old = {"port": 42, "key": "old"}
        monitor.save_state("server.json", old)
        error = PermissionError(errno.EACCES, "synthetic persistent sharing violation")
        error.winerror = 32
        with mock.patch.object(monitor.os, "replace", side_effect=error) as attempts, \
                mock.patch.object(monitor.time, "monotonic", side_effect=[0.0, monitor.STATE_REPLACE_SECONDS]):
            with self.assertRaises(PermissionError):
                monitor.save_state("server.json", {"port": 42, "key": "new"})
        self.assertEqual(attempts.call_count, 1)
        self.assertEqual(monitor.load_state("server.json", {}), old)
        self.assertEqual(list(monitor.state_dir().glob("server.json.*")), [])

    def test_unrelated_state_publish_failure_is_not_retried(self):
        monitor.save_state("server.json", {"key": "old"})
        error = PermissionError(errno.EACCES, "synthetic unrelated failure")
        with mock.patch.object(monitor.os, "replace", side_effect=error) as attempts:
            with self.assertRaises(PermissionError):
                monitor.save_state("server.json", {"key": "new"})
        self.assertEqual(attempts.call_count, 1)
        self.assertEqual(monitor.load_state("server.json", {}), {"key": "old"})
        self.assertEqual(list(monitor.state_dir().glob("server.json.*")), [])

    def test_port_probe_requires_bind_and_listen_not_only_connection_refused(self):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as listener:
            listener.bind(("127.0.0.1", 0))
            port = listener.getsockname()[1]
            listener.listen(1)
            self.assertFalse(monitor.port_available(port))
        self.assertTrue(monitor.port_available(port))

    def test_halt_waits_for_real_port_readiness_and_reports_timeout(self):
        state = {"port": 42, "key": "synthetic"}
        with mock.patch.object(monitor, "ask_server", side_effect=["0" * 16, "stopping"]), \
                mock.patch.object(monitor, "port_available", side_effect=[False, True]) as probe, \
                mock.patch.object(monitor.time, "sleep"):
            self.assertIs(monitor.halt(state), True)
            self.assertEqual(probe.call_count, 2)
        with mock.patch.object(monitor, "ask_server", side_effect=["0" * 16, "stopping"]), \
                mock.patch.object(monitor, "port_available", return_value=False) as probe, \
                mock.patch.object(monitor.time, "monotonic", side_effect=[0.0, monitor.PORT_RELEASE_SECONDS]):
            self.assertIs(monitor.halt(state), False)
            self.assertEqual(probe.call_count, 1)
        with mock.patch.object(monitor, "ask_server", return_value=None), \
                mock.patch.object(monitor, "port_available", return_value=True):
            self.assertIsNone(monitor.halt(state))
        with mock.patch.object(monitor, "ask_server", return_value=None) as ask, \
                mock.patch.object(monitor, "port_available", return_value=False):
            self.assertIs(monitor.halt(state), False)
            ask.assert_called_once_with(state)

    def test_start_refuses_to_launch_replacement_if_previous_port_stays_owned(self):
        state = {"port": 42, "key": "synthetic"}
        with mock.patch.object(monitor, "load_state", return_value=state), \
                mock.patch.object(monitor, "ask_server", return_value="0" * 16), \
                mock.patch.object(monitor, "build_id", return_value="1" * 16), \
                mock.patch.object(monitor, "halt", return_value=False), \
                mock.patch.object(monitor, "register"), \
                mock.patch.object(monitor, "launch") as launch, \
                mock.patch("sys.stderr") as errors:
            self.assertEqual(monitor.start(42, False), 1)
            launch.assert_not_called()
            self.assertIn("previous panel did not release", "".join(call.args[0] for call in errors.write.call_args_list))


    def test_unresponsive_recorded_port_refuses_new_panel_and_preserves_state(self):
        state = {"port": 42, "key": "synthetic"}
        monitor.save_state("server.json", state)
        with mock.patch.object(monitor, "ask_server", return_value=None), \
                mock.patch.object(monitor, "port_available", return_value=False), \
                mock.patch.object(monitor, "register"), \
                mock.patch.object(monitor, "launch") as launch, \
                mock.patch("sys.stderr") as errors:
            self.assertEqual(monitor.start(42, False), 1)
            launch.assert_not_called()
            self.assertIn("could not be authenticated", "".join(call.args[0] for call in errors.write.call_args_list))
        self.assertEqual(monitor.load_state("server.json", {}), state)

    def test_failed_asset_initialization_closes_listener_and_does_not_retry_bind(self):
        closed = []
        original_close = monitor.Server.server_close

        def close(server):
            original_close(server)
            closed.append(server.socket.fileno())

        with mock.patch.object(monitor.Server, "server_close", close), \
                mock.patch.object(monitor, "build_id", side_effect=OSError("synthetic asset read failure")) as build, \
                mock.patch("sys.stderr") as errors:
            self.assertEqual(monitor.serve(0, True), monitor.START_INIT_FAILED)
            self.assertEqual(build.call_count, 1)
            self.assertEqual(closed, [-1])
            self.assertIn("Could not initialize", "".join(call.args[0] for call in errors.write.call_args_list))
        self.assertIsNone(monitor.load_state("server.json", None))


class ServerTests(Case):
    def request(self, state, path, method="GET", **headers):
        connection = http.client.HTTPConnection("127.0.0.1", state["port"], timeout=10)
        self.addCleanup(connection.close)
        connection.request(method, path, headers={name.replace("_", "-"): value for name, value in headers.items()})
        return connection.getresponse()

    def command(self, *arguments):
        environment = {name: value for name, value in os.environ.items() if name not in ("CLAUDECODE", "CODEX_THREAD_ID")}
        return subprocess.run([sys.executable, "-B", str(SCRIPT), *arguments], capture_output=True, text=True, timeout=60,
                              env=environment, cwd=str(self.home))

    def test_start_watch_and_stop(self):
        self.begin()
        path = self.log("a1", user(10, "Brief <b>"), description="<img src=x onerror=alert(1)>")
        # another program may hold the usual port, so any free one will do
        first = self.command("start", "--no-open", "--port", "0")
        self.addCleanup(self.command, "stop")
        self.assertEqual(first.returncode, 0, first.stderr)
        link = first.stdout.strip()
        state = json.loads((self.home / "state" / "server.json").read_text(encoding="utf-8"))
        self.assertEqual(link, f"http://127.0.0.1:{state['port']}/?key={state['key']}")
        self.assertEqual(self.command("start", "--no-open").stdout.strip(), link)
        if os.name != "nt":
            self.assertEqual((self.home / "state" / "server.json").stat().st_mode & 0o077, 0)

        key = dict(X_Lead_Agent_Key=state["key"])
        self.assertEqual(self.request(state, "/").status, 403)
        self.assertEqual(self.request(state, "/?key=wrong").status, 403)
        self.assertEqual(self.request(state, "/events").status, 403)
        self.assertEqual(self.request(state, "/", Host="evil.example", **key).status, 403)
        self.assertEqual(self.request(state, "/stop", "POST").status, 403)
        self.assertEqual(self.request(state, "/../SKILL.md", **key).status, 404)
        login = self.request(state, f"/?key={state['key']}")
        self.assertEqual((login.status, login.getheader("Location")), (303, "/"))
        cookie = login.getheader("Set-Cookie")
        self.assertIn("HttpOnly; SameSite=Strict", cookie)
        page = self.request(state, "/", Cookie=cookie.split(";")[0])
        self.assertEqual(page.status, 200)
        self.assertIn("script-src 'sha256-", page.getheader("Content-Security-Policy"))
        body = page.read().decode("utf-8")
        self.assertIn("EventSource", body)
        strings = re.search(r'id="languages">(.*?)</script>', body, re.S)[1]
        self.assertEqual(json.loads(strings), json.loads(monitor.LANGUAGES.read_text(encoding="utf-8")))

        events = self.request(state, "/events", Cookie=cookie.split(";")[0])
        self.assertEqual(self.message(events)["run"]["agents"][0]["status"], "running")
        append(path, assistant(20, said("Result: Done"), stop="end_turn"))
        self.assertEqual(self.message(events)["run"]["agents"][0]["status"], "review")

        # a restart keeps the port, even with a page still connected
        stopped = self.command("stop")
        self.assertEqual(stopped.returncode, 0, stopped.stderr)
        self.assertIn("stopped", stopped.stdout)
        restarted = self.command("start", "--no-open", "--port", str(state["port"]))
        self.assertEqual(restarted.returncode, 0, restarted.stderr)
        self.assertEqual(restarted.stdout.strip(), link)
        self.assertIn("stopped", self.command("stop").stdout)
        self.assertIn("not running", self.command("stop").stdout)

    def message(self, events):
        while True:
            line = events.readline()
            self.assertTrue(line, "the stream ended")
            if line.startswith(b"data: "):
                return json.loads(line[6:])


class SkillTests(unittest.TestCase):
    def test_skill_and_panel_agree_on_the_format(self):
        skill = (SCRIPT.parent.parent / "SKILL.md").read_text(encoding="utf-8")
        statuses = re.search(r"^Statuses: (.*?)\. ", skill, re.M)[1]
        self.assertEqual(set(re.findall(r"`(\w+)`", statuses)), monitor.STATUSES)
        example = re.search(r"```markdown\n(Run: .*?)```", skill, re.S)[1].replace("<agent ID or path>", "a1").replace("<task>", "Починить корзину")
        ledger = monitor.Ledger()
        ledger.feed(example.replace("<what", "Корзина <what").replace("<tokens>", "200000").replace("<two-letter code of the output language>", "ru"), 0)
        self.assertEqual((ledger.lang, ledger.title, ledger.window, ledger.rows["a1"]["task"], ledger.rows["a1"]["status"]),
                         ("ru", "Корзина", 200000, "Починить корзину", "running"))
        labels = re.findall(r"^(\w+): ", re.search(r"```text\n(Result: .*?)```", skill, re.S)[1], re.M)
        report = monitor.parse_report("\n".join(f"{label}: готово" for label in labels))
        self.assertEqual(report, dict(result="готово", files="готово", checks="готово", open="готово"))


class PageTests(unittest.TestCase):
    def test_report_formats(self):
        parse = monitor.parse_report
        self.assertEqual(parse("Result: Fixed `total`\nand more\nFiles: [a.py](/x/a.py:2)"), dict(result="Fixed total and more", files="a.py"))
        self.assertEqual(parse("Result Fixed\nChecks passed"), dict(result="Fixed", checks="passed"))
        self.assertEqual(parse("Open the panel to see it"), dict(result="Open the panel to see it"))
        self.assertIsNone(parse(None))

    def test_page_is_self_contained(self):
        page = monitor.PAGE.read_text(encoding="utf-8")
        self.assertEqual(page.count("<script>"), 1)
        self.assertNotRegex(page, r"""(src|href)=["']https?://|@import|url\(\s*["']?http""")
        symbols = set(re.findall(r'<symbol id="([\w-]+)"', page))
        self.assertLessEqual({"m-" + name for name in monitor.STATUSES} | {"a-claude", "a-codex", "a-cursor"}, symbols)

    def test_every_language_has_every_string(self):
        def flat(value, name=""):
            if isinstance(value, dict):
                return {key: text for part, item in value.items() for key, text in flat(item, f"{name}.{part}").items()}
            return {name: value}

        languages = {code: flat(strings) for code, strings in json.loads(monitor.LANGUAGES.read_text(encoding="utf-8")).items()}
        self.assertIn("ru", languages)
        for code, strings in languages.items():
            self.assertEqual(list(strings), list(languages["en"]), code)
            for name, text in strings.items():
                self.assertTrue(text.strip(), (code, name))
                self.assertEqual(set(re.findall(r"{\w+}", text)), set(re.findall(r"{\w+}", languages["en"][name])), (code, name))

    def test_motion_is_cheap_and_can_be_reduced(self):
        page = monitor.PAGE.read_text(encoding="utf-8")
        self.assertIn("prefers-reduced-motion:reduce", page)
        moved = {part.split()[0] for rule in re.findall(r"transition:([^;}]+)", page) for part in re.sub(r"\([^)]*\)", "", rule).split(",")}
        self.assertLessEqual(moved, {"transform", "opacity", "clip-path", "visibility", "color", "background-color", "border-color", "stroke", "none"})


if __name__ == "__main__":
    unittest.main()
