"""Local web panel for lead-agent runs. Reads agent logs, never writes to them.

Python 3.9+, standard library only. Works on macOS, Linux and Windows.
"""
import argparse
import base64
import datetime
import hashlib
import hmac
import json
import os
import re
import secrets
import shlex
import socket
import socketserver
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.request
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

PAGE = Path(__file__).resolve().parent.parent / "assets" / "monitor.html"
LANGUAGES = PAGE.with_name("languages.json")
PORT = 47615
HISTORY = 7 * 86400          # runs older than this are not listed
QUIET = 30 * 60              # a log without new lines for this long counts as stopped
IDLE_EXIT = 3 * 3600         # a background server without viewers stops after this
STATE_REPLACE_SECONDS = 2.0
PORT_RELEASE_SECONDS = 5.0
START_BIND_FAILED = 2
START_STATE_FAILED = 3
START_INIT_FAILED = 4
STATUSES = {"queued", "running", "review", "accepted", "blocked", "retired"}
ROW = re.compile(r"(?:^[+\s]*|['\"`])\|((?:[^|\n]{0,600}\|){7})", re.M)
REPORT = re.compile(r"^[\s*#-]*(Result|Files|Checks|Open)[*\s]*:[*\s]*(.*)$", re.I)
LOOSE_REPORT = re.compile(r"^[\s*#-]*(Result|Files|Checks|Open)\b[*\s]*(.*)$")     # the colon was forgotten
JS_STRING = re.compile(r'"(?:\\.|[^"\\])*"')
SHELL_WRITE = re.compile(r"\b(?:cat|tee)\s*>{0,2}\s*([\w./~-]+)\s*<<")     # cat > file <<EOF


def home(variable, folder):
    return Path(os.environ.get(variable) or Path.home() / folder)


def state_dir():
    return home("LEAD_AGENT_HOME", ".lead-agent")


def millis(stamp):
    if not isinstance(stamp, str):
        return None
    try:
        return int(datetime.datetime.fromisoformat(stamp.replace("Z", "+00:00")).timestamp() * 1000)
    except ValueError:
        return None


def clip(text, size=300):
    text = " ".join(str(text or "").split())
    return text if len(text) <= size else text[: size - 1] + "…"


def tidy(path):
    path = str(path).replace("\\", "/")
    return path[8:] if path.startswith("/private/") else path


def relative(path, root):
    path, root = tidy(path), tidy(root or "").rstrip("/")
    return path[len(root) + 1:] if root and path.lower().startswith(root.lower() + "/") else path


def model_name(model):
    match = re.match(r"claude-([a-z]+)-(\d+)(?:-(\d{1,2}))?(?:-|$)", model or "")
    if not match:
        return model
    return match[1].capitalize() + " " + match[2] + ("." + match[3] if match[3] else "")


def parse_report(text):
    text = re.sub(r"\[([^\]\n]+)\]\([^)\n]*\)", r"\1", text or "").replace("`", "")
    lines, report, key = text.splitlines(), {}, None
    pattern = REPORT if any(REPORT.match(line) for line in lines) else LOOSE_REPORT
    if sum(bool(pattern.match(line)) for line in lines) < (1 if pattern is REPORT else 2):
        return dict(result=clip(text, 900)) if text else None
    for line in lines:
        match = pattern.match(line)
        if match:
            key = match[1].lower()
            report[key] = match[2].strip()
        elif key and line.strip():
            report[key] += " " + line.strip()
    return {name: clip(value, 900) for name, value in report.items()}


class Tail:
    """Returns the complete lines added to a file since the last read."""

    def __init__(self, path):
        self.path, self.offset, self.rest, self.changed = path, 0, b"", 0.0

    def lines(self):
        try:
            info = os.stat(self.path)
            if info.st_size < self.offset:
                self.offset, self.rest = 0, b""
            self.changed = info.st_mtime
            if info.st_size == self.offset:
                return []
            with open(self.path, "rb") as file:
                file.seek(self.offset)
                data = file.read()
        except OSError:
            return []
        self.offset += len(data)
        parts = (self.rest + data).split(b"\n")
        self.rest = parts.pop()
        return parts


class Ledger:
    """Ledger rows in the order the lead wrote them."""

    def __init__(self):
        self.title, self.lang, self.window, self.rows, self.history = None, None, None, {}, {}

    def feed(self, text, now):
        match = re.search(r"(?:^[+\s]*|['\"])Run:[ \t]*([^\n'\"<]+)", text, re.M)
        if match:
            self.title = clip(match[1], 90)
        match = re.search(r"(?:^[+\s]*|['\"])Language:[ \t]*([A-Za-z]{2})(?![A-Za-z])", text, re.M)
        if match:
            self.lang = match[1].lower()
        if re.search(r"\|\s*Project\s*\|\s*Task\s*\|", text):     # the whole table is written anew, with its queue
            self.rows = {key: row for key, row in self.rows.items() if row["agent"]}
        match = re.search(r"context window[ :]*([\d][\d,_ ]*)", text)
        if match:
            self.window = int(re.sub(r"\D", "", match[1])) or None
        for match in ROW.finditer(text):
            _, task, agent, status, revisions, context, result = [cell.strip().strip("`") for cell in match[1].split("|")[:7]]
            status = status.lower()
            if status not in STATUSES or not task:
                continue
            named = agent.lower() not in ("", "-", "—", "none", "tbd", "pending")
            key = agent if named else "task:" + task.lower()
            if named:
                self.rows.pop("task:" + task.lower(), None)
            count = re.match(r"\d+", revisions)
            percent = re.match(r"(\d+(?:\.\d+)?)\s*%", context)
            row = dict(task=clip(task, 160), agent=agent if named else None, status=status, result=clip(result),
                       revisions=int(count[0]) if count else 0, context=round(float(percent[1])) if percent else None)
            self.rows[key] = row
            self.history.setdefault(key, []).append((now, status, row["result"]))


class Agent:
    """One subagent, filled from its own log."""

    def __init__(self, key, name, task, tail=None, root=""):
        self.key, self.name, self.task, self.tail, self.root = key, name, task, tail, root
        self.model = self.effort = self.used = self.window = self.report = None
        self.spans, self.acts, self.files, self.compacted, self.text = [], [], [], False, ""

    def begin(self, now):
        if now and (not self.spans or self.spans[-1][1]):
            self.spans.append([now, None])

    def end(self, now, text):
        if self.spans and not self.spans[-1][1]:
            self.spans[-1][1] = now
            self.report = parse_report(text)

    def act(self, now, kind, text):
        text = relative(text, self.root) if kind in ("edit", "read") else clip(text, 200)
        if kind == "edit" and text not in self.files:
            self.files.append(text)
        self.acts = (self.acts + [dict(t=now, kind=kind, text=text)])[-12:]

    def update(self):
        for line in self.tail.lines() if self.tail else ():
            try:
                self.feed(json.loads(line))
            except (ValueError, KeyError, TypeError, AttributeError):
                continue


class ClaudeAgent(Agent):
    def feed(self, entry):
        now, message = millis(entry.get("timestamp")), entry.get("message")
        if entry.get("subtype") == "compact_boundary":
            self.compacted = True
        if entry.get("type") == "user" and isinstance(message, dict):
            content = message.get("content")
            result = isinstance(content, list) and any(block.get("type") == "tool_result" for block in content)
            if not result and (not entry.get("isMeta") or entry.get("origin")):
                self.begin(now)
        if entry.get("type") != "assistant" or not isinstance(message, dict):
            return
        if message.get("model") and message["model"] != "<synthetic>":
            self.model = message["model"]
        self.effort = entry.get("effort") or self.effort
        usage = message.get("usage")
        if usage:
            self.used = sum(usage.get(name) or 0 for name in (
                "input_tokens", "cache_creation_input_tokens", "cache_read_input_tokens", "output_tokens"))
        for block in message.get("content") or ():
            if block.get("type") == "text":
                self.text = block["text"]
                if message.get("stop_reason") == "end_turn":
                    self.end(now, self.text)
            elif block.get("type") == "tool_use":
                self.tool(now, block["name"].rsplit("_", 1)[-1], block.get("input") or {})

    def tool(self, now, name, data):
        if name == "SubagentHandback":
            self.end(now, data.get("message"))
        elif name in ("Edit", "Write", "MultiEdit", "NotebookEdit"):
            self.act(now, "edit", data.get("file_path") or data.get("notebook_path") or "")
        elif name == "Read":
            self.act(now, "read", data.get("file_path") or "")
        elif name in ("Bash", "PowerShell"):
            self.act(now, "run", data.get("command"))
        elif name in ("Grep", "Glob", "WebSearch", "WebFetch"):
            self.act(now, "search", data.get("pattern") or data.get("query") or data.get("url"))
        elif name not in ("ToolSearch", "SendMessage", "TodoWrite"):
            self.act(now, "tool", name)


class CodexAgent(Agent):
    def feed(self, entry):
        now, data = millis(entry.get("timestamp")), entry.get("payload") or {}
        kind = data.get("type")
        if entry.get("type") == "compacted" or kind == "context_compacted":
            self.compacted = True
        if entry.get("type") == "turn_context":
            self.model, self.effort = data.get("model") or self.model, data.get("effort") or self.effort
        elif kind == "task_started":
            self.begin(now)
        elif kind in ("task_complete", "turn_aborted"):
            self.end(now, data.get("last_agent_message"))
        elif kind == "token_count" and data.get("info"):
            self.used = data["info"]["last_token_usage"]["total_tokens"]
            self.window = data["info"].get("model_context_window") or self.window
        elif kind == "item_completed" and data["item"].get("type") == "FileChange":
            for path in data["item"].get("changes") or ():
                self.act(now, "edit", path)
        elif kind in ("custom_tool_call", "function_call"):
            commands = codex_strings(data)
            written = SHELL_WRITE.search(commands[0]) if commands else None
            if written:
                self.act(now, "edit", written[1])
            elif commands and "*** Begin Patch" not in commands[0]:
                self.act(now, "run", commands[0])


def codex_strings(data):
    """Commands inside a Codex tool call, whichever of its formats was used."""
    if data["type"] == "function_call":
        if data.get("name") not in ("exec_command", "shell", "shell_command", "local_shell"):
            return []
        arguments = json.loads(data.get("arguments") or "{}")
        command = arguments.get("cmd") or arguments.get("command") or ""
        return [command[-1] if isinstance(command, list) else command]
    source = data.get("input") or ""
    if data.get("name") == "apply_patch":
        return [source]
    return [json.loads(match[1]) for match in re.finditer(r"\bcmd[\"']?\s*:\s*(" + JS_STRING.pattern + ")", source)] or (
        ["*** Begin Patch"] if "*** Begin Patch" in source else [])


class Session:
    """The main session of a lead and its subagents."""

    host = None

    def __init__(self, path, identity):
        self.tail, self.id, self.ledger, self.agents = Tail(path), identity, Ledger(), {}
        self.start = self.model = self.effort = self.root = None
        self.ask = self.prompt = ""
        self.marked, self.waiting = False, []

    def mark(self, now, ask):
        self.start, self.marked = self.start or now, True
        self.ask = clip(re.sub(r"(?i)^\s*(\w+\s+)?[$/]([\w-]+:)?lead-agent\b[\s.,:]*", "", ask or ""), 500) or self.ask

    def update(self):
        for line in self.tail.lines():
            if not self.marked and not self.early(line):
                continue
            try:
                self.feed(json.loads(line), b"lead-agent" in line or self.marked)
            except (ValueError, KeyError, TypeError, AttributeError):
                continue

    def write(self, text, now):
        """Take ledger rows out of anything the lead wrote."""
        if isinstance(text, str) and ("|" in text or "Run:" in text or "Language:" in text):
            self.ledger.feed(text, now)
            self.start = self.start or now

    @property
    def active(self):
        return self.marked or any(key in self.ledger.rows for key in self.agents)


class ClaudeSession(Session):
    host = "claude"
    command = re.compile(r"<command-name>/(?:[\w-]+:)?lead-agent</command-name>")

    @staticmethod
    def early(line):
        return b"lead-agent" in line or (b'"type":"user"' in line and b"tool_result" not in line)

    def feed(self, entry, related):
        now, message = millis(entry.get("timestamp")), entry.get("message")
        self.root = entry.get("cwd") if self.root is None else self.root
        if not isinstance(message, dict) or entry.get("isSidechain"):
            return
        content = message.get("content")
        if entry.get("type") == "user":
            text = content if isinstance(content, str) else "\n".join(
                block.get("text", "") for block in content or () if block.get("type") == "text")
            if self.command.search(text):
                arguments = re.search(r"<command-args>(.*?)</command-args>", text, re.S)
                self.mark(now, arguments[1] if arguments else "")
            elif text and not entry.get("isMeta") and not text.lstrip().startswith("<"):
                self.prompt = text
        if entry.get("type") != "assistant":
            return
        if message.get("model") and message["model"] != "<synthetic>":
            self.model, self.effort = message["model"], entry.get("effort") or self.effort
        for block in content or ():
            if block.get("type") != "tool_use":
                continue
            data = block.get("input") or {}
            if block["name"].endswith("Skill") and str(data.get("skill", "")).split(":")[-1] == "lead-agent":
                self.mark(now, data.get("args") or self.prompt)
            if related:
                for name in ("content", "new_string", "command"):
                    self.write(data.get(name), now)

    def find_agents(self):
        folder = Path(self.tail.path).with_suffix("") / "subagents"
        for path in sorted(folder.glob("agent-*.jsonl")) if folder.is_dir() else ():
            key = path.stem[6:]
            if key in self.agents:
                continue
            try:
                meta = json.loads(path.with_suffix(".meta.json").read_text(encoding="utf-8"))
            except (OSError, ValueError):
                meta = {}
            if meta.get("spawnDepth", 1) != 1:
                continue
            agent = ClaudeAgent(key, key[:5], meta.get("description") or key[:5], Tail(path), self.root)
            agent.model, agent.effort = meta.get("model"), meta.get("effort")
            self.agents[key] = agent


class CodexSession(Session):
    host = "codex"

    @staticmethod
    def early(line):
        return b"lead-agent" in line or b'"role":"user"' in line or b'"turn_context"' in line

    def feed(self, entry, related):
        now, data = millis(entry.get("timestamp")), entry.get("payload") or {}
        kind = data.get("type")
        if entry.get("type") == "turn_context":
            self.model, self.effort = data.get("model") or self.model, data.get("effort") or self.effort
        elif kind == "message" and data.get("role") == "user":
            for block in data.get("content") or ():
                text = block.get("text") or ""
                if text.startswith("<skill>") and "<name>lead-agent</name>" in text[:200]:
                    self.mark(now, self.prompt)
                elif text and not text.startswith(("<", "# AGENTS.md")):
                    self.prompt = text
        elif kind == "item_completed" and related:
            item = data["item"]
            if item.get("type") == "CommandExecution":
                self.write(item["command"][-1] if isinstance(item["command"], list) else item["command"], now)
            elif item.get("type") == "FileChange":
                for change in (item.get("changes") or {}).values():
                    added = "\n".join(line for line in (change.get("unified_diff") or "").splitlines() if line.startswith("+"))
                    self.write(change.get("content") or added, now)

    def find_agents(self):
        for key, path in self.waiting:
            self.agents.setdefault(key, CodexAgent(key, key.rsplit("/", 1)[-1], key.rsplit("/", 1)[-1], Tail(path), self.root))
        self.waiting = []


class FileSession(Session):
    """A run known only from its ledger file, for agents whose logs the panel cannot read."""

    marked = True

    def __init__(self, root, host):
        super().__init__(Path(root) / ".agents" / "lead-agent.md", "file-" + hashlib.sha256(root.encode()).hexdigest()[:12])
        self.host, self.root, self.marked = host, root, True

    def update(self):
        before = self.tail.changed
        try:
            changed = os.stat(self.tail.path).st_mtime
            if changed == before:
                return
            text = Path(self.tail.path).read_text(encoding="utf-8", errors="replace")
        except OSError:
            return
        self.tail.changed, now = changed, int(changed * 1000)
        self.start = self.start or now
        self.ledger.rows = {}
        self.ledger.feed(text, now)
        for key, row in self.ledger.rows.items():
            if row["agent"] and key not in self.agents:
                self.agents[key] = Agent(key, clip(key.rsplit("/", 1)[-1], 24), row["task"])

    def find_agents(self):
        pass


def describe(session, now):
    """The state of one run as the page shows it."""
    ledger, agents, events, taken = session.ledger, [], [], {}
    latest = session.tail.changed * 1000
    order = sorted(session.agents.values(), key=lambda a: a.spans[0][0] if a.spans else now)
    for agent in order:
        row = ledger.rows.get(agent.key) or {}
        history = ledger.history.get(agent.key, [])
        spans = [list(span) for span in agent.spans]
        if not agent.tail:      # no log: working time comes from the ledger
            for stamp, status, _ in history:
                if status == "running" and (not spans or spans[-1][1]):
                    spans.append([stamp, None])
                elif status != "running" and spans and not spans[-1][1]:
                    spans[-1][1] = stamp
        if not spans or (session.start and spans[-1][1] and spans[-1][1] < session.start):
            continue
        changed = agent.tail.changed * 1000 if agent.tail else latest
        latest = max(latest, changed)
        task = row.get("task") or agent.task
        verdicts = [item for item in history if item[1] in ("accepted", "blocked", "retired")]
        previous = taken.get(task.lower())
        segments, status, passed = [], "running", False
        for index, (begin, end) in enumerate(spans):
            following = spans[index + 1][0] if index + 1 < len(spans) else None
            if index == 0:
                events.append(dict(t=begin, id=agent.key, kind="replace" if previous else "start", other=previous and previous["name"]))
            else:
                events.append(dict(t=begin, id=agent.key, kind="revision", n=index))
            segments.append([begin, end, "run"])
            if not end:
                continue
            events.append(dict(t=end, id=agent.key, kind="report"))
            status, since, passed = "review", end, False
            for stamp, verdict, note in verdicts:
                if stamp >= end - 2000 and (not following or stamp < following) and verdict != status:
                    if stamp > since and status in ("review", "blocked"):
                        segments.append([since, stamp, status])
                    status, since, passed = verdict, stamp, passed or verdict == "accepted"
                    events.append(dict(t=stamp, id=agent.key, kind=verdict, note=note))
            if status in ("review", "blocked"):
                segments.append([since, following, status])
            if following:
                status = "running"
        if status == "running" and now - changed > QUIET * 1000:
            status, segments[-1][1] = "stopped", int(changed)
        window = agent.window or ledger.window or 200000
        if agent.used and agent.used > window:
            window = 1000000
        context = round(agent.used * 100 / window) if agent.used else row.get("context")
        view = dict(id=agent.key, name=agent.name, task=task, status=status, model=model_name(agent.model), effort=agent.effort,
                    context=context, compacted=agent.compacted, revisions=max(row.get("revisions", 0), len(spans) - 1),
                    files=len(agent.files) if agent.tail else None, segments=segments, report=agent.report, acts=agent.acts[::-1],
                    note=row.get("result") if status in ("blocked", "retired") or not agent.tail else None,
                    passed=passed, after=None, next=None)
        if previous:
            view["after"], previous["next"] = previous["id"], agent.key
            del taken[task.lower()]
        if status == "retired":
            taken[task.lower()] = view
        agents.append(view)
    for view in agents:     # retired after its work was accepted, and nobody had to take over
        if view.pop("passed") and view["status"] == "retired" and not view["next"]:
            view["status"] = "accepted"
            events = [event for event in events if event["id"] != view["id"] or event["kind"] != "retired"]
    # a replacement is drawn right under the subagent it replaced
    chain = [view for view in agents if not view["after"]]
    for view in agents:
        if view["after"]:
            chain.insert(next(i for i, item in enumerate(chain) if item["id"] == view["after"]) + 1, view)
    known = {view["task"].lower() for view in agents}
    queued = [row["task"] for row in ledger.rows.values()
              if row["status"] == "queued" and not row["agent"] and row["task"].lower() not in known]
    # a subagent that the ledger does not name yet has taken one of the queued tasks
    queued = queued[sum(view["id"] not in ledger.rows for view in agents):]
    states = {view["status"] for view in agents}
    quiet = now - latest > QUIET * 1000
    if agents and not queued and states <= {"accepted", "retired"}:
        mark = "accepted"
    elif quiet:
        mark = "stopped"
    else:
        mark = "blocked" if "blocked" in states else "review" if "review" in states and "running" not in states else "running"
    events.sort(key=lambda event: event["t"], reverse=True)
    root = tidy(session.root or "").rstrip("/")
    title = ledger.title or clip(re.split(r"(?<=[.!?])\s|\n", session.ask)[0], 80)
    finished = max([segment[1] or now for view in agents for segment in view["segments"]] or [latest])
    return dict(id=session.id, host=session.host, project=root.rsplit("/", 1)[-1] or "?", title=title, lang=ledger.lang, ask=session.ask, mark=mark,
                start=session.start, end=int(finished if mark == "accepted" else latest) if mark in ("accepted", "stopped") else None,
                last=int(latest), model=model_name(session.model), effort=session.effort, agents=chain, queued=queued, events=events[:300])


class Watcher:
    """Finds lead sessions and keeps their state up to date."""

    def __init__(self):
        self.lock, self.sessions, self.skipped, self.looked = threading.RLock(), {}, set(), 0.0

    def discover(self):
        limit = time.time() - HISTORY
        projects = home("CLAUDE_CONFIG_DIR", ".claude") / "projects"
        for path in projects.glob("*/*.jsonl") if projects.is_dir() else ():
            if path not in self.sessions and fresh(path, limit):
                self.sessions[path] = ClaudeSession(path, path.stem)
        for path in codex_logs(int(HISTORY / 86400) + 1):
            if path in self.sessions or path in self.skipped or not fresh(path, limit):
                continue
            head = codex_head(path)
            if head is None:
                continue
            parent = codex_parent(head)
            if parent:
                lead = next((s for s in self.sessions.values() if s.id == parent[0]), None)
                if lead:
                    lead.waiting.append((parent[1], path))
                    self.skipped.add(path)
            elif isinstance(head.get("source"), dict):
                self.skipped.add(path)
            else:
                session = self.sessions[path] = CodexSession(path, head["id"])
                session.root = head.get("cwd")
        for root, host in registered().items():
            if root not in self.sessions:
                self.sessions[root] = FileSession(root, host)

    def refresh(self):
        with self.lock:
            if time.time() - self.looked > 2:
                self.discover()
                self.looked = time.time()
            for session in self.sessions.values():
                session.update()
                if session.marked or session.waiting:
                    session.find_agents()
                if session.active:
                    for agent in session.agents.values():
                        agent.update()

    def runs(self):
        now = int(time.time() * 1000)
        with self.lock:
            runs = [describe(s, now) for s in self.sessions.values() if s.active and s.start and s.tail.changed]
        runs = [run for run in runs if now - run["last"] < HISTORY * 1000]
        return sorted(runs, key=lambda run: (run["mark"] in ("accepted", "stopped"), -run["last"]))


def fresh(path, limit):
    try:
        return os.stat(path).st_mtime > limit
    except OSError:
        return False


def codex_logs(days):
    root, today = home("CODEX_HOME", ".codex") / "sessions", datetime.date.today()
    # one day ahead covers logs named in a time zone east of this one
    for back in range(-1, days + 1):
        folder = root / (today - datetime.timedelta(days=back)).strftime("%Y/%m/%d")
        if folder.is_dir():
            yield from sorted(folder.glob("rollout-*.jsonl"))


def codex_head(path):
    try:
        with open(path, "rb") as file:
            line = file.readline()
        return json.loads(line)["payload"] if line.endswith(b"\n") else None
    except (OSError, ValueError, KeyError):
        return None


def codex_parent(head):
    source = head.get("source")
    spawn = (source.get("subagent") if isinstance(source, dict) else None) or {}
    spawn = spawn.get("thread_spawn") if isinstance(spawn, dict) else None
    if not spawn:
        return None
    return spawn["parent_thread_id"], spawn.get("agent_path") or head.get("agent_path") or head["id"]


# Saved state: the access key, the server address, and projects known only by their ledger

def load_state(name, default):
    try:
        return json.loads((state_dir() / name).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return default


def save_state(name, value):
    folder = state_dir()
    folder.mkdir(mode=0o700, parents=True, exist_ok=True)
    temporary = folder / (name + "." + secrets.token_hex(4))
    # Windows readers can temporarily deny replacement of an existing state
    # file. Keep the old state intact and retry only a bounded sharing failure.
    descriptor = os.open(temporary, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    try:
        with open(descriptor, "w", encoding="utf-8") as file:
            json.dump(value, file)
        deadline = time.monotonic() + STATE_REPLACE_SECONDS
        while True:
            try:
                os.replace(temporary, folder / name)
                return
            except PermissionError as error:
                if getattr(error, "winerror", None) not in (5, 32, 33):
                    raise
                remaining = deadline - time.monotonic()
                if remaining <= 0:
                    raise
                time.sleep(min(0.025, remaining))
    finally:
        try:
            temporary.unlink(missing_ok=True)
        except OSError:
            # Preserve the actual write/replace error if the filesystem also
            # temporarily refuses to remove this private scratch file.
            pass


def registered():
    projects = load_state("projects.json", {})
    return {root: host for root, host in projects.items() if isinstance(host, str)} if isinstance(projects, dict) else {}


def register():
    """Agents without readable logs are followed through the ledger in the current directory."""
    if os.environ.get("CLAUDECODE") or os.environ.get("CODEX_THREAD_ID"):
        return
    host = "cursor" if os.environ.get("CURSOR_AGENT") or os.environ.get("CURSOR_TRACE_ID") else "other"
    root = os.getcwd()
    if host == "cursor" or os.path.exists(os.path.join(root, ".agents", "lead-agent.md")):
        save_state("projects.json", {**registered(), root: host})


def build_id():
    digest = hashlib.sha256(Path(__file__).read_bytes())
    digest.update(PAGE.read_bytes() + LANGUAGES.read_bytes())
    return digest.hexdigest()[:16]


class PanelBindError(OSError):
    pass


class PanelInitializationError(OSError):
    pass


class Server(ThreadingHTTPServer):
    daemon_threads = True
    # on Windows this option would let two servers share the port
    allow_reuse_address = os.name != "nt"

    def __init__(self, port, key):
        try:
            super().__init__(("127.0.0.1", port), Handler)
        except OSError as error:
            raise PanelBindError("Could not bind the local panel listener.") from error
        try:
            self.key, self.build, self.watcher = key, build_id(), Watcher()
            # the strings go into the page as data, "<" is escaped so that they cannot close the tag
            strings = json.dumps(json.loads(LANGUAGES.read_text(encoding="utf-8")), ensure_ascii=False).replace("<", "\\u003c")
            self.page = PAGE.read_bytes().replace(b'id="languages">{}<', f'id="languages">{strings}<'.encode())
            script = re.search(rb"<script>(.*?)</script>", self.page, re.S)[1]
            self.script_hash = base64.b64encode(hashlib.sha256(script).digest()).decode()
            self.viewers, self.seen, self.closing = 0, time.time(), False
        except Exception as error:
            self.server_close()
            raise PanelInitializationError("Could not initialize the local panel.") from error

    def server_bind(self):
        socketserver.TCPServer.server_bind(self)    # skips a slow host name lookup
        self.server_name, self.server_port = self.server_address[:2]

    def handle_error(self, request, client_address):
        if not isinstance(sys.exc_info()[1], (ConnectionError, TimeoutError)):
            super().handle_error(request, client_address)


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def send(self, status, body=b"", kind="text/plain", **headers):
        self.send_response(status)
        self.send_header("Content-Type", kind + "; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Content-Security-Policy", "default-src 'none'; connect-src 'self'; img-src data:; style-src 'unsafe-inline'; "
                         f"script-src 'sha256-{self.server.script_hash}'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
        for name, value in headers.items():
            self.send_header(name.replace("_", "-"), value)
        self.end_headers()
        self.wfile.write(body)

    def allowed(self, given):
        return hmac.compare_digest((given or "").encode(), self.server.key.encode())

    def local(self):
        port = self.server.server_port
        return self.headers.get("Host") in (f"127.0.0.1:{port}", f"localhost:{port}")

    def do_GET(self):
        url = urlsplit(self.path)
        query = parse_qs(url.query)
        if not self.local():
            return self.send(403, b"Forbidden")
        if url.path == "/" and "key" in query and self.allowed(query["key"][0]):
            return self.send(303, Location="/", Set_Cookie=(
                f"lead_agent_key={self.server.key}; Path=/; HttpOnly; SameSite=Strict; Max-Age=31536000"))
        cookies = dict(part.strip().partition("=")[::2] for part in (self.headers.get("Cookie") or "").split(";"))
        if not self.allowed(cookies.get("lead_agent_key") or self.headers.get("X-Lead-Agent-Key")):
            return self.send(403, b"Open the panel with the link printed by: monitor.py start")
        if url.path == "/":
            return self.send(200, self.server.page, "text/html")
        if url.path == "/health":
            return self.send(200, self.server.build.encode())
        if url.path == "/events":
            return self.stream(query.get("run", [""])[0])
        self.send(404, b"Not found")

    def do_POST(self):
        if not self.local() or not self.allowed(self.headers.get("X-Lead-Agent-Key")):
            return self.send(403, b"Forbidden")
        if self.path != "/stop":
            return self.send(404, b"Not found")
        self.send(200, b"stopping")
        self.server.closing = True
        threading.Thread(target=self.server.shutdown, daemon=True).start()

    def stream(self, wanted):
        server = self.server
        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.close_connection = True
        server.viewers += 1
        sent, beat = None, time.time()
        try:
            while not server.closing:
                server.watcher.refresh()
                runs = server.watcher.runs()
                run = next((item for item in runs if item["id"] == wanted), runs[0] if runs else None)
                short = [{name: item[name] for name in ("id", "host", "project", "title", "mark", "last")} for item in runs[:20]]
                # "last" changes with every log line, so it is not a reason to send
                state = json.dumps([[{**item, "last": 0} for item in short], run and {**run, "last": 0}], ensure_ascii=False)
                if state != sent:
                    data = json.dumps(dict(now=int(time.time() * 1000), runs=short, run=run), ensure_ascii=False)
                    self.wfile.write(b"data: " + data.encode("utf-8", "replace") + b"\n\n")
                    self.wfile.flush()
                    sent, beat = state, time.time()
                elif time.time() - beat > 10:
                    self.wfile.write(b": still here\n\n")
                    self.wfile.flush()
                    beat = time.time()
                time.sleep(1)
        except OSError:
            pass
        finally:
            server.viewers -= 1
            server.seen = time.time()


def ask_server(state, path="/health", method="GET"):
    request = urllib.request.Request(f"http://127.0.0.1:{state['port']}{path}", method=method, headers={"X-Lead-Agent-Key": state["key"]})
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    try:
        with opener.open(request, timeout=2) as reply:
            return reply.read().decode()
    except (OSError, urllib.error.URLError, ValueError):
        return None


def port_available(port):
    """Prove the port can actually be bound and listened on with the panel's socket policy."""
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as probe:
            if Server.allow_reuse_address:
                probe.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
            probe.bind(("127.0.0.1", port))
            probe.listen(1)
        return True
    except OSError:
        return False


def panel_health(state):
    reply = ask_server(state)
    return reply if isinstance(reply, str) and re.fullmatch(r"[0-9a-f]{16}", reply) else None


def halt(state):
    """Return None for no authenticated server, False for a release timeout, or True when reusable."""
    if not panel_health(state) or ask_server(state, "/stop", "POST") != "stopping":
        # An unauthenticated or unresponsive listener is not ours to stop.
        # Never report "not running" while its recorded port remains occupied.
        return None if port_available(state["port"]) else False
    deadline = time.monotonic() + PORT_RELEASE_SECONDS
    while True:
        if port_available(state["port"]):
            return True
        remaining = deadline - time.monotonic()
        if remaining <= 0:
            return False
        time.sleep(min(0.1, remaining))


def address(state):
    return f"http://127.0.0.1:{state['port']}/?key={state['key']}"


def serve(port, background):
    key = load_state("server.json", {}).get("key") or secrets.token_urlsafe(24)
    try:
        try:
            server = Server(port, key)
        except PanelBindError:
            server = Server(0, key)     # the usual port is taken
    except PanelBindError:
        print("Could not bind the local panel listener.", file=sys.stderr)
        return START_BIND_FAILED
    except PanelInitializationError:
        print("Could not initialize the local panel.", file=sys.stderr)
        return START_INIT_FAILED
    state = dict(port=server.server_port, key=key, launch=os.environ.get("LEAD_AGENT_LAUNCH"))
    try:
        save_state("server.json", state)
    except OSError:
        server.server_close()
        print("Could not publish the local panel state.", file=sys.stderr)
        return START_STATE_FAILED

    def housekeeping():
        while not server.closing:
            time.sleep(5)
            if not server.viewers:      # ledger files keep no history, so follow them without viewers too
                with server.watcher.lock:
                    for session in server.watcher.sessions.values():
                        if isinstance(session, FileSession):
                            session.update()
                if background and time.time() - server.seen > IDLE_EXIT:
                    server.closing = True
                    server.shutdown()

    threading.Thread(target=housekeeping, daemon=True).start()
    if not background:
        print(address(state), flush=True)
        print("Press Ctrl+C to stop", flush=True)
    try:
        server.serve_forever(poll_interval=0.2)
    except KeyboardInterrupt:
        pass
    finally:
        server.closing = True
        server.server_close()


def launch(port, mark):
    command = [sys.executable, "-B", str(Path(__file__).resolve()), "serve", "--background", "--port", str(port)]
    options = dict(stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, close_fds=True,
                   cwd=str(state_dir()), env={**os.environ, "LEAD_AGENT_LAUNCH": mark})
    if os.name != "nt":
        return subprocess.Popen(command, start_new_session=True, **options)
    flags = subprocess.CREATE_NEW_PROCESS_GROUP | subprocess.CREATE_NO_WINDOW
    try:    # leave the job of the agent's shell, otherwise the server ends together with it
        return subprocess.Popen(command, creationflags=flags | subprocess.CREATE_BREAKAWAY_FROM_JOB, **options)
    except OSError:
        return subprocess.Popen(command, creationflags=flags, **options)


def start(port, show):
    state = load_state("server.json", {})
    running = panel_health(state) if state.get("port") else None
    try:
        register()
        if running and running != build_id():       # the skill was updated
            if halt(state) is False:
                raise OSError("the previous panel did not release its port")
            running = None
        if not running:
            if state.get("port") and not port_available(state["port"]):
                raise OSError("the recorded panel port is occupied but its server could not be authenticated")
            state_dir().mkdir(mode=0o700, parents=True, exist_ok=True)
            mark = secrets.token_hex(8)     # not the process ID: a virtual environment on Windows starts Python through another process
            process = launch(port, mark)
            for _ in range(50):
                time.sleep(0.2)
                state = load_state("server.json", {})
                if state.get("launch") == mark and panel_health(state):
                    break
                code = process.poll()
                if code is not None:
                    reason = {
                        START_BIND_FAILED: "the server could not bind its loopback listener",
                        START_STATE_FAILED: "the server could not publish its local state",
                        START_INIT_FAILED: "the server could not initialize its local panel",
                    }.get(code, f"the server exited (code {code})")
                    raise OSError(reason)
            else:
                raise OSError("the server did not answer")
    except OSError as error:
        print(f"Could not start the panel from here ({error}).", file=sys.stderr)
        command = [sys.executable, str(Path(__file__).resolve()), "start"]
        command = subprocess.list2cmdline(command) if os.name == "nt" else shlex.join(command)
        print("If it is not open yet, run this in your own terminal:\n" + command, file=sys.stderr)
        return 1
    print(address(state))
    if show and not running:
        webbrowser.open(address(state))
    return 0


def stop():
    state = load_state("server.json", {})
    result = halt(state) if state.get("port") else None
    if result is None:
        print("The panel is not running")
    elif result:
        print("The panel is stopped")
    else:
        print("Could not confirm that the recorded panel port is free.", file=sys.stderr)
        return 1
    return 0


def context(key, window):
    """Print how full a subagent's context is."""
    agent = None
    if key.startswith("/"):
        thread = os.environ.get("CODEX_THREAD_ID")
        for path in codex_logs(3):
            if codex_parent(codex_head(path) or {}) == (thread, key):
                agent = CodexAgent(key, key, key, Tail(path))
    elif re.fullmatch(r"[\w-]+", key):
        for path in (home("CLAUDE_CONFIG_DIR", ".claude") / "projects").glob(f"*/*/subagents/agent-{key}.jsonl"):
            agent = ClaudeAgent(key, key, key, Tail(path))
    if agent:
        agent.update()
    if not agent or not agent.used:
        print("unknown")
        return 1
    size = agent.window or window
    print(f"{agent.used * 100 / size:.0f}% ({agent.used} of {size} tokens)" + (", compacted" if agent.compacted else ""))
    return 0


def main():
    parser = argparse.ArgumentParser(description="Web panel for lead-agent runs")
    commands = parser.add_subparsers(dest="command", required=True)
    for name, text in (("start", "start the panel in the background and open it"), ("serve", "run the panel in this terminal")):
        command = commands.add_parser(name, help=text)
        command.add_argument("--port", type=int, default=PORT)
        command.add_argument(*(["--no-open"] if name == "start" else ["--background"]), action="store_true")
    commands.add_parser("stop", help="stop the panel")
    command = commands.add_parser("context", help="show how full a subagent's context is")
    command.add_argument("agent")
    command.add_argument("--window", type=int, default=200000, help="context window when the log does not state it")
    options = parser.parse_args()
    if options.command == "start":
        return start(options.port, not options.no_open)
    if options.command == "serve":
        return serve(options.port, options.background)
    return stop() if options.command == "stop" else context(options.agent, options.window)


if __name__ == "__main__":
    sys.exit(main())
