# Changelog

## [0.1.0]

### Added

- `design-prototype` creates interactive HTML prototypes for desktop apps, websites, game interfaces, phones and foldables, and watches.
- Preview prototypes through a local server or share them as standalone HTML. Attach comments to individual elements, revisit the screen and state of a comment, and export feedback as JSON.
- Turn an approved prototype into a `DESIGN.md` implementation specification with matching HTML and JSON snapshots.
- `create-pr-description` writes a structured pull request description from the branch diff for any language and stack: what QA should check, risk areas, a reviewer summary, and a Mermaid diagram of structural changes. `--dev` writes a short format without the QA part. The output language and an optional team glossary are set through `project-context.md`.
