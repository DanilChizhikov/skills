# Skills for Developers

Reusable skills for coding agents. Use `design-prototype` to try an interface in the browser, review it with element-level feedback, and turn an approved design into an implementation specification. Use the code review skills to review C# changes in Unity and .NET projects, then re-review the fixes.

## Installation

From the project where you want to use the skill, run the following command with the [Skills CLI](https://github.com/vercel-labs/skills).

```sh
npx skills@latest add DanilChizhikov/skills --skill design-prototype
```

To install the code review skills, pass their names instead.

```sh
npx skills@latest add DanilChizhikov/skills --skill code-review-unity re-code-review-unity
npx skills@latest add DanilChizhikov/skills --skill code-review-dotnet re-code-review-dotnet
```

Choose your agent when prompted. To install from a local checkout, pass the checkout path in place of `DanilChizhikov/skills`. The prototype scripts use Python 3.10+ and require no additional Python packages.

## Available skills

### `design-prototype`

Build an interactive HTML prototype from an existing project or a new idea. The skill includes templates for desktop apps, responsive websites, game interfaces, phones and foldables, and watches.

In Codex, try this from your project directory.

```text
Use $design-prototype to create a mobile prototype for booking an appointment. Include date selection, available time slots, and a confirmation screen.
```

Open the prototype in your browser and use **Add comment** to leave feedback on an element. The local preview saves comments to `feedback.json`. You can also share the standalone `prototype.html` and export comments as JSON. Once you explicitly approve a version, the skill produces `DESIGN.md` and saves the matching HTML and JSON snapshots.

See the [skill instructions](design-prototype/SKILL.md) and [build workflow](design-prototype/references/workflow.md) for the full process.

### Code review

Two pairs of skills review C# diffs and write the review straight into the chat. Each pair has a first review and a re-review. The re-review takes the previous review and the new diff, marks every earlier remark as fixed or not fixed, and lists only new issues. Findings are grouped as Critical, Important, and Style.

| Project | Review | Re-review |
| --- | --- | --- |
| Unity: GC allocations in hot paths, lifecycle, serialization, IL2CPP | [`code-review-unity`](code-review-unity/SKILL.md) | [`re-code-review-unity`](re-code-review-unity/SKILL.md) |
| .NET: async and concurrency, resource leaks, DI lifetimes, data access, security | [`code-review-dotnet`](code-review-dotnet/SKILL.md) | [`re-code-review-dotnet`](re-code-review-dotnet/SKILL.md) |

Without extra context, the skills apply only universal C# rules. To turn on stack-specific checks, add a `project-context.md` to the project describing the project type and platform, async and DI conventions, libraries such as UniTask, Addressables, ASP.NET Core, or EF Core, and the language for the review.

In Codex, try this from your project directory.

```text
Use $code-review-dotnet to review the changes on this branch against master.
```

After you push fixes, pass the previous review to the re-review skill.

```text
Use $re-code-review-dotnet to re-review the latest commits. The previous review is above.
```

## Changelog and license

See the [changelog](CHANGELOG.md) for release notes. This repository is licensed under the [MIT License](LICENSE).
