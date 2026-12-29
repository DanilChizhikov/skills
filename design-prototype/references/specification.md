# Approved version

After explicit approval of version N, prepare src/handoff.json from the actual screens, styles, and behavior. Verify browser-computed dimensions at 100% scale, all themes, and variants. Preserve the approved appearance while documenting it. This example covers one screen.

```json
{
  "designVersion": 1,
  "principles": "Keep the primary action visible while the user edits the profile.",
  "layout": "Use a single column with 16 px margins. Pin Save above the keyboard.",
  "input": "Tab follows field order. Enter submits a valid form.",
  "implementation": "Reuse the project’s form controls and validation messages.",
  "scenarios": "Edit the display name, submit it, and check the retry state.",
  "typography": {"button": {"family": "system-ui", "sizePx": 16, "weight": 600}},
  "spacing": {"unitPx": 4, "panelPaddingPx": 16},
  "views": {"Profile": ["profile.save"]},
  "components": {
    "profile.save": {
      "description": "Saves profile changes",
      "parent": "screen.0",
      "size": {"heightPx": 44, "width": "fill"},
      "states": {"default": {"background": "primary", "color": "on-primary"}, "disabled": {"opacity": 0.45}},
      "typography": "button"
    }
  },
  "interactions": {"profile.save": "Close the form on success. Preserve input on failure."},
  "assets": {}
}
```

List every screen from profile.screens and its component IDs in views. For each ID, document purpose, hierarchy, dimensions, constraints, spacing, typography, colors, borders, effects, applicable states, and variants. Include responsive behavior, animations, transitions, and asset references. Refer to colors by role. The roles and their values in every theme come from profile.themes and are added to design.json and DESIGN.md automatically. Document additional tokens separately in handoff.json.

```sh
python3 "SKILL/scripts/build.py" approve --version N --out ".agents/design"
```

Check the version in the toolbar and build output. If the sources changed, rebuild and present the new version for approval. Never carry approval forward automatically. The command creates design.json, embeds the same data in prototype.html, and enables the inspector and gallery. Browser export adds preview measurements for the selected device. Verify that IDs, states, typography, and dimensions match the prototype. After edits, build sets status=stale and hides the tab until the next approval.

## Save the approved design

Before running approve, include project-specific Markdown in `principles`, `layout`, `input`, `implementation` and `scenarios`. Explain UI language, sample data, themes, responsive constraints, shortcuts or gestures, and how to map the design to the target framework. Include `overlays` and `changes` when relevant. Use concrete measurements and actual component names. Reference any approved visual sources. Describe all important interactions, variants, and failure states. Do not copy the example text into a real project.

The approve command writes `DESIGN.md` in the output directory, with relative links to `approved/vN/prototype.html` and `approved/vN/design.json`. Open the saved HTML directly, follow the screen links, and verify the Specification tab and version against the saved JSON. Keep the document and its linked directory together. Share these paths with the user. Never include private feedback in the handoff.

Subsequent builds change only the working files. After a new approval, DESIGN.md points to the new snapshot and earlier snapshots remain available. Treat snapshots as immutable. If Python is unavailable, save the same files manually and verify their relative links before reporting completion.
