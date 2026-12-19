# Build workflow

Work from the user’s original directory. Check git status and read existing files before editing. Follow project conventions for output locations, defaulting to .agents/design. Give each independent prototype its own subdirectory. Leave the installed skill unchanged.

If the workspace organizes designs under `.agents/projects/<project>/design/`, use that path consistently for --out. Read the existing DESIGN.md and linked mockup first. If the directory already contains a hand-written design, keep it intact and use a dedicated subdirectory for the generated files. Check whether Git ignores the output directory. Report local-only storage and do not force-add ignored files.

Replace SKILL with the absolute path to the directory containing SKILL.md. Set TYPE to desktop, website, game, mobile, or watch. Use an available Python 3.10+ interpreter (python3, py -3, or python). No extra packages are required.

```sh
python3 "SKILL/scripts/build.py" init TYPE --out ".agents/design"
python3 "SKILL/scripts/build.py" build --out ".agents/design"
python3 "SKILL/scripts/serve.py" --out ".agents/design"
```

1. Run init only for new prototypes. If the project uses another format, inspect it and preserve existing materials. Avoid overwriting other people’s files. In an initialized directory, proceed directly to editing src.
2. Between init and build, customize src/profile.json, app.js, style.css, and, where needed, devices.js and devices.css. Keep designId stable. Set the brand, screens, platforms, dimensions, #RRGGBB colors, and itemCount (exclusive upper bound for item indices) in the profile. Platform presets depend on the order of platforms.
3. Implement renderApp() and act(action) using representative project data. Update s after each action and call render(). Use btn(key, text, action, className, label) for buttons and id(key, label) for containers. Keys must be unique within a screen and use ASCII letters, digits, periods, hyphens, or underscores. Link repeated items to stable entity keys. Use s.page for navigation. Available fields include s.item, s.flag, s.done, s.count, and s.cart. When extending state, add defaults and input validation to a local copy of review.js as described below.
4. Check system menus, the companion app, routes, typography, and the alternate theme. To customize shared logic, first copy the relevant file from assets/shared to src/shared and edit the local copy. Replace all demo names and actions. Embed assets using SVG or data URIs. Avoid CDNs and private data. Escape dynamic text with esc(). Validate URL and imported state before use.
5. The build command generates prototype.html and preserves feedback.json. Make changes in the source files. Verify the generated page in a browser. If Python is unavailable, assemble shell.html manually from local parts following build.py, preserve offline export, and disclose that the server is offline.
6. The server in serve.py binds only to 127.0.0.1 and opens the browser. Use --no-browser for background runs. The port is selected automatically. Use --preferred-port N to request a stable address. Verify HTTP 200 and open the page. If processes end with the session, use a separate user terminal when authorized. Always provide the restart command and direct HTML path. Report when the server is offline. Stop with Ctrl+C.

Verify navigation, loading, error and empty states, platform switches, layout, unique IDs, nested element selection, saving and restoring comments, and the absence of the Specification tab before approval. Confirm that earlier comments remain available after rebuilding.
