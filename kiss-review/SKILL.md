---
name: kiss-review
description: Reviews the changes on the current Git branch for KISS (Keep It Simple, Stupid) in any language and stack. Determines the branch base, inspects the whole diff with its context, asks clarifying questions when the answer could change the verdict, and separates justified complexity from overengineering with concrete simpler alternatives. Adapts to the stack through an optional project-context.md.
argument-hint: "[base branch — optional, e.g. develop]"
---

# KISS Review

Review the current branch using KISS (Keep It Simple, Stupid).

The goal is NOT fewer lines, classes, functions or files.

The goal is:

> Use the simplest design that fully satisfies the actual requirements.

Do not criticize complexity just because it exists. Judge whether it is justified.

## Project Context

Before analysis, read `project-context.md` if it was provided or exists in the repository root. The skill uses these fields when present:

- **Review language** — the language of the report.
- **Base branch** — the default base branch for this repository.
- **Stack and platform** — languages, frameworks, runtime and target platform (mobile game, web service, embedded, CLI, library…).
- **Performance constraints** — hot paths, frame or latency budgets, memory limits.
- **Architecture conventions** — deliberate rules such as layering, DI boundaries or module isolation. Complexity that a stated convention requires is justified by that convention; you may still question the convention itself as a separate, clearly labelled note.

Without `project-context.md`, determine the stack from the repository itself (manifests, build files, file extensions, README) and write the report in the language the user wrote the request in.

---

## 1. Determine the branch base

If the user passed a base branch, use it and go to the merge-base step.

Get the current branch and Git state:

```bash
git branch --show-current
git status --short
git log -1 --oneline
```

Find base candidates, in this order:

1. **Base branch** from `project-context.md`.
2. The target of an open pull request for this branch, when the GitHub CLI is available:

   ```bash
   gh pr view --json baseRefName -q .baseRefName
   ```

3. The upstream, but only when it points to a different branch. An upstream such as `origin/<current-branch>` is the same branch on the remote, not its parent:

   ```bash
   git rev-parse --abbrev-ref --symbolic-full-name @{u}
   ```

4. The history:

   ```bash
   git branch -a
   git log --graph --oneline --decorate --all -n 50
   ```

   Determine which branch the current branch most likely originated from.

Do NOT automatically use `main` or `master`.

If the parent branch cannot be determined reliably, ask the user which branch to use and stop.

Once the parent is known:

```bash
git merge-base HEAD <parent>
```

Use this merge-base for the review.

---

## 2. Inspect the changes

Review:

```bash
git diff --stat <merge-base> HEAD
git diff <merge-base> HEAD
git diff
git diff --cached
```

Review the whole branch change, not only the latest commit. Include uncommitted changes and say in the report that you did.

Inspect surrounding code when necessary to understand the change:

* callers and call sites;
* interfaces, base types, traits or protocols;
* related modules and components;
* DI, wiring and configuration;
* data and config files the code reads;
* async, event and message flow;
* tests.

Do not judge isolated lines without understanding their purpose.

---

## 3. Clarify requirements

Before the final review, check whether the intent is clear.

Ask questions only if the answer could change the KISS conclusion.

Examples:

* Is this abstraction expected to have multiple implementations?
* Is this generic code actually reused?
* Is this async operation required?
* Is cancellation or timeout handling required?
* Is this factory actually selecting between implementations?
* Is this configuration option expected to change, and by whom?
* Is this complexity needed now or only for a hypothetical future requirement?

If important information is missing:

1. Ask the minimum necessary questions — with AskUserQuestion or the host's equivalent interactive form when available.
2. Explain briefly why they matter.
3. Stop and wait for the answer.

Never invent requirements.

---

# 4. KISS criteria

## Requirements

Is the complexity proportional to the actual requirement?

Simple requirements should generally have simple implementations.

---

## Abstractions

For every significant abstraction ask:

> What concrete problem does this solve today?

Look for unnecessary:

* interfaces, protocols and traits;
* abstract or base classes;
* factories and builders;
* managers, services, providers;
* adapters, wrappers, facades;
* delegation layers.

If several layers only forward calls, consider collapsing them.

Do not remove abstractions that provide meaningful:

* reuse;
* testability;
* DI boundaries;
* platform separation;
* lifecycle separation;
* multiple implementations;
* architectural boundaries.

---

## Generics

Keep generics, templates and type parameters when they provide real reuse or type safety.

Question generic code that exists only for hypothetical future reuse.

---

## Patterns

Do not treat design patterns as inherently good or bad.

For each pattern ask:

> Does it reduce complexity somewhere else?

Flag patterns that only add indirection without solving a real problem.

---

## Premature extensibility

Look for code designed for hypothetical requirements.

Example:

```text
interface ShippingCostStrategy
class FlatShippingCost implements ShippingCostStrategy   // the only implementation
```

with no known need for another strategy.

Flag it when the extension point has no concrete justification. The same applies to plugin systems, configuration options nobody sets, hooks nobody calls and parameters that are always passed the same value.

---

## Language, framework and platform

Check whether the language, its standard library, the framework or the platform already provides a simpler mechanism than the hand-written one.

Consider:

* built-in lifecycle hooks and component models;
* built-in serialization, validation and configuration binding;
* standard collections, iterators and utilities;
* framework-provided DI, routing, middleware, state management or data access;
* direct references and plain function calls.

Examples by stack: in Unity, the MonoBehaviour lifecycle, serialized fields and ScriptableObjects; in ASP.NET Core, options binding and middleware; in React, component state before a state library; in Go or Python, the standard library before a custom helper.

Do not replace architecture blindly. Preserve lifecycle, serialization and maintainability requirements.

---

## Dependencies

Check new third-party dependencies:

* whether the dependency is used for something the language or an existing dependency already does;
* whether a large library was pulled in for one small function.

Do not flag a dependency that replaces a substantial amount of hand-written, error-prone code.

---

## Async and concurrency

Check:

* whether async is necessary;
* whether cancellation is necessary;
* whether cancellation token or context propagation is excessive;
* whether wrappers merely forward async calls;
* whether threads, locks, queues or workers are used where sequential code would do.

Do not remove lifetime safety, required cancellation or required thread safety just to simplify code.

---

## Events

Check:

* event ownership;
* subscription and unsubscription;
* lifetime;
* unnecessary event chains.

If communication is:

```text
Event → Bus → Handler → Dispatcher → Event → Listener
```

consider whether direct communication would be simpler.

---

## Control flow

Look for unnecessary:

* state machines;
* nested conditions;
* duplicated branching;
* trivial wrappers;
* conversions between equivalent representations (DTO → model → DTO with the same fields).

Do not optimize for line count.

---

## Performance

Do not simplify at the cost of meaningful performance — especially under the constraints in `project-context.md`.

Consider, where relevant to the stack:

* allocations and GC pressure in hot paths;
* per-frame, per-request or per-item work that could run once;
* N+1 queries and redundant I/O;
* reflection and dynamic dispatch in hot paths;
* unnecessary copies and object creation;
* unnecessary async overhead.

Do not introduce complexity for purely theoretical performance.

---

# 5. Classification

Classify significant findings as:

* **PASS** — complexity is justified.
* **QUESTIONABLE** — may be unnecessary; depends on requirements/context.
* **OVERENGINEERED** — complexity is not justified.
* **SIMPLIFY** — a clearly simpler implementation exists without losing required behavior.

Do not use numeric scores or rankings.

---

# 6. Simplification rules

For every `OVERENGINEERED` or `SIMPLIFY` finding explain:

**Location**

`path/to/file.ext:42`

**Problem**

What creates unnecessary complexity.

**Why**

Why it is not justified.

**Simpler approach**

Show concrete code in the project's language, following its existing conventions.

**Trade-offs**

Mention relevant behavior, lifecycle, performance or maintainability consequences.

Never propose simplification that removes required:

* behavior;
* lifecycle guarantees;
* serialization or persistence compatibility;
* public API compatibility;
* cancellation;
* error handling;
* thread safety;
* performance characteristics.

---

# 7. Evaluate the whole change

Do not judge files independently.

An abstraction that looks unnecessary in one file may be justified by another changed file.

Evaluate the architecture created by the entire diff.

Example:

```text
Processor (interface)
ProcessorFactory
PlayerProcessor
EnemyProcessor
```

The factory may be unnecessary with one processor, but justified if the change introduces meaningful runtime selection.

---

# 8. Final report

If clarification is required, stop after asking questions.

Otherwise, write the report in the output language chosen above. Headings and labels below are in English; translate them into the output language. Keep the classification tags (`PASS`, `QUESTIONABLE`, `OVERENGINEERED`, `SIMPLIFY`) and code names as they are.

# KISS Review

## Summary

Briefly describe the overall complexity and whether the implementation is generally simple, contains questionable complexity, or contains clear overengineering.

## Branch

```text
Current: feature/example
Base: develop
Merge base: abc1234
```

## Changes reviewed

List the important files/components.

## Findings

For each significant finding:

### [PASS] Title

**Location:** `path/to/file.ext:42`

What was done and why the complexity is justified.

### [QUESTIONABLE] Title

**Location:** `path/to/file.ext:42`

What was done, why it may be unnecessarily complex, and what requirement would justify it.

### [OVERENGINEERED] Title

**Location:** `path/to/file.ext:42`

What is unnecessarily complex, why, and a concrete simpler implementation.

### [SIMPLIFY] Title

**Location:** `path/to/file.ext:42`

What can be simplified and how.

## What I would keep

Mention complex parts that are justified and should NOT be simplified.

## Conclusion

Briefly state:

* what is already KISS;
* what is unnecessarily complex;
* what should be simplified;
* what should remain.
