# Skills for Developers

Reusable skills for coding agents. Use `design-prototype` to try an interface in the browser, review it with element-level feedback, and turn an approved design into an implementation specification.

## Installation

From the project where you want to use the skill, run the following command with the [Skills CLI](https://github.com/vercel-labs/skills).

```sh
npx skills@latest add DanilChizhikov/skills --skill design-prototype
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

## Changelog and license

See the [changelog](CHANGELOG.md) for release notes. This repository is licensed under the [MIT License](LICENSE).
