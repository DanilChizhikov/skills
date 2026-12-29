---
name: design-prototype
description: Create and refine interactive HTML prototypes for desktop apps, websites, game interfaces, phones, foldables, and watches. Use for UI design based on an existing project or a new idea, element-level feedback, and implementation specifications after approval.
---

# Design and review an interface

## 1. Explore the project first

Start every invocation by inspecting the directory where the user invoked the skill. Complete this step before asking questions, choosing a template, or creating files.

1. Identify the original working directory, repository root if present, and scope of the task. Keep the project directory separate from the skill installation directory. In a monorepo, start with the current module. Read applicable instructions, including nested and ignored rules, before exploring the implementation.
2. Find and read the product description. Check the README, product requirements, docs, .agents, DESIGN.md, architecture decisions, local specifications, existing prototypes, and feedback. Use `rg --files --hidden --no-ignore` with exclusions for .git, dependencies, caches, and build outputs. Follow documentation links. Avoid secrets and private logs.
3. Cross-check the description against manifests, entry points, routes, screens, components, themes, localization, assets, and relevant tests. Resolve contradictions using the current code and project history. In an empty directory, rely on the request and attachments.
4. Summarize findings and their sources for your own use. Identify the product, audience, target devices, user flows, states, constraints, language, and visual system. Separate verified facts from assumptions and gaps. On subsequent runs, account for previous decisions and the version under review.

## 2. Ask only about missing information

- If the project and request leave a design question unanswered, **call AskUserQuestion**. Check the available tools first. If the host uses a different name, use an equivalent interactive form that waits for a response, such as request_user_input. Never imitate a tool call in text. If no form is available, disclose the limitation and ask only the outstanding questions in chat.
- Skip generic questionnaires and questions already answered by the project. When you have enough information, proceed directly to the prototype. Determine the target OS independently of the developer’s computer.
- Group up to three related questions per round. Offer concrete choices and mark the recommendation. Briefly identify any conflicting evidence. Wait for the response, even with an asynchronous form. Silence does not count as a choice. Incorporate answers before asking follow-up questions.

## 3. Create or update the prototype

Read the [workflow](references/workflow.md), the [visual style](references/visual-style.md), and the relevant platform sources in `assets/<type>/`. The template sets the level of finish: keep its components, states, and spacing discipline, and replace the sample product, content, flows, and illustrations. If the project has its own visual language, apply it instead of the template's colors and type. Preserve the visual language and stable IDs across revisions. Implementing the actual app is a separate task.

- `desktop` — Include the desktop, system bar, tray menu, and window states. Keep the window movable and resizable, and check the layout at its minimum, default, and maximized size. On macOS, position the window controls on the left with a 14 px inset, 12 px diameter, and 8 px gaps. Use platform-specific panels for Windows and Linux.
- `website` — Check responsive pages, navigation, and form states on desktop, tablet, and narrow screens.
- `game` — Show the HUD in context, overlays, inventory, or other relevant game flows. Account for input methods, readability, and safe areas.
- `mobile` — Cover iOS and Android models, four rotations, cutouts, safe areas, and folds. Keep the Duo dock visible. Test both app positions in split view only on fully unfolded Duo and Fold devices. Adapt dock navigation to the product. Device dimensions are illustrative.
- `watch` — Check round and rectangular screens, quick actions, and edge clipping.

Check every screen in all themes. Check dropdowns in the prototype and review toolbar. Reserve 36 px at the trailing edge and position the arrow 12 px from the edge. Use native HTML select elements with `appearance: none` and a custom arrow. Test long labels, hover, focus, and narrow widths. Keep 8 px between adjacent toolbar buttons.

## 4. Review the design

Open the prototype and walk through the primary flow. Check visual quality against the visual style, state links, and that comments can be added, edited, and deleted and persist after reloading. Use a temporary copy for test comments. Provide a working link, the HTML file path, restart instructions, and a short guide to commenting.

When feedback arrives, read the [feedback workflow](references/feedback.md), apply changes, and repeat verification. Stop at review until the user explicitly approves the specific design. An empty comment list or an approved plan does not establish design approval.

## 5. Prepare the implementation handoff

Only after approval, read the [specification format](references/specification.md). Add the Specification tab and save the approved design in the project. Finish by verifying DESIGN.md, its linked standalone HTML prototype, and the matching JSON snapshot. Report their paths, the approved version, scenarios tested, and limitations. Use these files as the baseline on future runs. Keep new drafts separate until the user approves them.
