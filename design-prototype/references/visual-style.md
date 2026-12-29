# Visual style

The templates share one style: neutral surfaces, compact controls, thin lines, and color reserved for meaning. Use it when the project has no visual language of its own. When the project has a theme, component library, brand colors, or existing screens, those win: keep the structure and review behavior of the template, and replace colors, type, radii, and density with the project's values.

## Color roles

`profile.themes` holds every color. Each role becomes a CSS variable, for example `var(--surface)`. All themes define the same roles. Write no raw colors in app.js or style.css except in illustrations, avatars, and category colors that stay the same in every theme.

| Roles | Use |
| --- | --- |
| `desk`, `desk-glow`, `frame`, `card`, `surface`, `surface-2`, `raised`, `popover` | Layers from back to front: desktop, app frame, content area, cards, sections, pressed or raised parts, menus and dialogs |
| `frame-hover`, `frame-sel`, `hover`, `press` | Hover and selection |
| `line`, `line-2`, `input`, `window-line` | Dividers, stronger borders, field borders, window edge |
| `text`, `muted`, `faint` | Main text, supporting text, tertiary text. All three stay readable, at least 4.5:1 |
| `primary`, `on-primary`, `ring` | The one main action on a screen, and focus |
| `ok`, `warn`, `attn`, `danger`, `info`, `plan` | Status dots, bars, and tints. For text, use the matching `-text` role |

To apply a brand color, change `primary` and `on-primary` first. Add project roles to every theme when needed. Check both themes on every screen.

## Scale

- Desktop text is 13 px, supporting text 12 to 12.5 px, section headings 13 to 15 px, page titles 20 px. Phone text is 15 to 16 px with 30 px titles. Weights are 400, 500, and 600.
- Controls are 26 or 30 px high on desktop. On touch screens, targets are at least 44 px.
- Radii grow with size: 6 to 8 px for controls, 10 to 12 px for cards and dialogs, 16 px for phone groups.
- Shadows belong to things that float: windows, menus, dialogs, toasts. Cards in a layout use a line.
- Motion takes 120 to 200 ms with `var(--ease)`, explains a change, and respects reduced motion.

## Components

kit.css styles these classes: `btn` with `primary`, `danger`, `quiet`, `sm`, `lg`; `ib` icon button; `seg` segmented control; `inp`, `select`, `sw`, `field`; `tag` with `ok`, `warn`, `attn`, `err`, `info`, `plan`; `dot`, `kbd`, `av`, `bar`; `plist` with `prow` rows; `menu` with `mi`; `scrim` with `dlg`; `banner`, `toast`, `blank`, `skel`. helpers.js has matching functions. Extend them in src/style.css before inventing a parallel set.

`icon(name)` draws an icon from icons.js and stops on an unknown name. To add one, copy icons.js to src/shared and add 24 × 24 stroke paths.

## By platform

- **Desktop.** Title bar, rail, sidebar, content card, optional details panel, status bar. The window moves by its title bar and resizes from edges and corners. As it narrows, the details panel floats over the content and the sidebar hides behind its button.
- **Website.** Larger type and more space than an app, one strong image, one main action. Forms show errors next to the field.
- **Game.** The scene stays dominant. The HUD sits in small translucent panels at the edges, away from the center of attention. Hints match the input: keys, gamepad buttons, or touch.
- **Mobile.** Grouped lists, a bottom tab bar, sheets for short tasks. Each screen returns two parts, which wide and folded devices place side by side.
- **Watch.** One number, one action, and at most two supporting values. Check the edges of the round screen.

## Avoid

- Characters such as ▦, ⚙, or ● instead of icons, and spaces instead of layout gaps.
- The same large radius, shadow, or gradient on everything, and cards inside cards.
- Decorative color, and status shown by color alone.
- Small uppercase labels above headings, and copy that describes the design instead of the product.
- One generic screen for loading, error, and empty. Say what happened, keep the surrounding interface, and offer the next step.
- Placeholder names and numbers that contradict each other between screens.
