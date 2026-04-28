# SketchyBar Configurator

A visual editor for [SketchyBar](https://github.com/FelixKratz/SketchyBar) — the gorgeous, scriptable macOS status bar replacement by Felix Kratz. SketchyBar is enormously powerful, but its config lives in a shell script with dozens of flags and a fan-out of plugin scripts. Discoverability is rough. Iteration is rougher.

This tool flips the workflow: drag items onto a live preview, tune them in an inspector, browse a gallery of themes, and export a working `sketchybarrc` plus all its plugin scripts as a ZIP — ready to drop into `~/.config/sketchybar/`.

![SketchyBar Configurator running locally](docs/screenshot.png)

## What you can do with it

- **Design a bar visually.** Three-pane editor: items list on the left, live preview in the centre, full inspector on the right. The preview renders against switchable wallpapers (light, dark, Mojave-, Sequoia-style, grid, mesh) with optional mock app windows and notch — so you can see how your bar feels against a real-looking desktop.
- **Pick from 12 presets.** Browse a gallery of starting points: FelixKratz default, Minimal, Josean Teal, Floating Pill, Catppuccin, Tokyo Night, Gruvbox, Monochrome, Neon, Nord, Rosé Pine, Blank. Click one and the whole bar reconfigures. Tweak from there.
- **Add any item type SketchyBar supports.** Clock, battery, wifi, volume, CPU, memory, spaces/workspaces indicator, front-app, media (now playing), calendar event, custom-script item, static label/icon, separator. Drag from the palette into the bar's left/centre/right zone, or click to add.
- **Tune everything in the inspector.** Bar geometry (height, position, padding, corner radius, blur, margin, y-offset, border), default fonts and colours, defaults for backgrounds and padding. Per-item: name, type, position, icon, label, colours, background, padding, update frequency, subscribed events, and the plugin script body. The inspector controls switch between three modes — Stepper, Slider, Input — so you can pick whichever feels right for the value you're editing.
- **Reorder by drag-and-drop.** Reorder items inside a position group, or drag an item between groups (left → centre → right) directly on the preview.
- **Export to a real config.** Generates a valid, syntax-highlighted `sketchybarrc` plus a `plugins/<item>.sh` for every scripted item. Copy the rc to clipboard, or download the whole tree as `sketchybar.zip` (built in-browser, no server). Bundled tabs walk you through the install steps.
- **Import an existing config.** Paste your current `sketchybarrc` and the configurator parses bar properties, defaults, and items back into the UI so you can start from where you already are. (Best-effort: handles the common forms, not bracket groups or graph components.)
- **Keyboard shortcuts.** `⌘D` duplicates the selected item, `Backspace` deletes it, `⌘E` opens the export modal.

## The stack

- **[Vite 5](https://vitejs.dev/)** — build tool. Configured with `base: './'` so the production bundle works at the host root or under any subpath.
- **[React 18](https://react.dev/)** — UI, with `createRoot` and the automatic JSX runtime.
- **Plain CSS** — no framework, no preprocessor. One stylesheet, design-token CSS variables.
- **No backend.** The whole app runs in the browser. ZIP files are constructed on the fly using a hand-rolled PKZIP store-mode encoder (`src/lib/zip.js`) — no JSZip dependency, no server round-trip.
- **[Vitest 2](https://vitest.dev/) + [React Testing Library](https://testing-library.com/)** — test runner with jsdom, jest-dom matchers, user-event. 96 tests covering library helpers, every component, and App-level integration flows.
- **[ESLint 9](https://eslint.org/)** flat config with `eslint-plugin-react`, `eslint-plugin-react-hooks`, and `eslint-plugin-jsx-a11y`.

The app is genuinely a single static bundle: HTML + a single CSS file + a single JS file. ~16 kB of CSS and ~212 kB of JS (gzipped: ~4 kB and ~65 kB) once built.

## Project layout

```
sketchybar-configurator/
├── index.html                       Vite entry, fonts, root div
├── vite.config.js                   Vite + Vitest, base: './'
├── eslint.config.js                 Flat config
├── package.json
├── src/
│   ├── main.jsx                     createRoot mount
│   ├── App.jsx                      Top-level App + ItemsList, BarInspector,
│   │                                ItemInspector, MockDesktop, PresetGallery,
│   │                                ExportModal, ImportModal
│   ├── styles.css                   All styles, design tokens
│   ├── components/
│   │   ├── BarPreview.jsx           BarPreview, BarItemView, ItemTypeIcon
│   │   ├── InspectorControls.jsx    NumField, TextField, ColorField, ToggleField,
│   │   │                            SegmentedField, SelectField, FontField,
│   │   │                            InspectorSection
│   │   └── TweaksPanel.jsx          TweaksPanel, TweakRadio/Select/Toggle/Button,
│   │                                useTweaks hook
│   ├── lib/
│   │   ├── sb-types.js              TYPES catalog, generateConfig, parseConfig,
│   │   │                            argbHexToCss + colour helpers
│   │   ├── sb-presets.js            12 preset builders
│   │   └── zip.js                   In-browser PKZIP store-mode encoder + crc32
│   ├── test/
│   │   └── setup.js                 jest-dom matchers
│   └── __tests__/
│       ├── App.test.jsx             Integration: render, select, drag, shortcuts,
│       │                            copy, export, wallpaper, position, import
│       ├── components/              One file per component
│       └── lib/                     One file per lib module
└── docs/
    └── screenshot.png               README screenshot
```

## Run it locally

You'll need **Node 18+** and **npm**.

```bash
git clone <this repo>
cd sketchybar-configurator
npm install
npm run dev
```

Open <http://localhost:5173>. Hot reload is on — edit any `src/` file and the browser refreshes.

### Other scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the Vite dev server with HMR. |
| `npm run build` | Production build to `dist/`. Static, deployable anywhere. |
| `npm run preview` | Serve the production build locally to sanity-check the bundle. |
| `npm test` | Run the Vitest suite once (CI mode). |
| `npm run test:watch` | Vitest in watch mode. |
| `npm run lint` | ESLint over the whole tree. |

## How to develop

The codebase is small enough to read in a sitting — start with `src/App.jsx` and follow the imports.

**Adding a new item type.** Open `src/lib/sb-types.js` and add an entry to the `TYPES` table: a label, a `defaults()` factory returning the SketchyBar properties for a fresh instance (name, icon, label, script, update_freq, subscribe events), and any custom render hint. Add an icon glyph to `ItemTypeIcon` in `src/components/BarPreview.jsx`. The palette and inspector pick it up automatically. Add a one-liner to `paletteDesc` in `App.jsx` if you want a tooltip-style description in the palette tile.

**Adding a preset.** Edit `src/lib/sb-presets.js`. A preset is `{ id, name, desc, build() }` where `build()` returns `{ bar, defaults, items }`. The test suite (`src/__tests__/lib/sb-presets.test.js`) iterates over every preset, so adding a broken one will fail its own row — no extra wiring needed.

**Tweaking inspector controls.** `src/components/InspectorControls.jsx` exports an `Inspector` namespace. Each field component (NumField, ColorField, etc.) is a few lines. Numeric fields read `window.__INSPECTOR_STYLE` to switch between Stepper / Slider / Input — that global is set by `App.jsx` from the `tweaks` object. It's a deliberate cross-cutting channel; don't refactor it without a reason.

**Changing how the rc gets generated.** `generateConfig(state)` in `src/lib/sb-types.js` is the single source of truth for the export. The matching `parseConfig(text)` round-trips it. There's a test that runs `generateConfig` → `parseConfig` and asserts items survive the round trip; if you change one, keep that test green.

**Styling.** All styles are in `src/styles.css`. Design tokens live at the top as CSS variables (`--bg`, `--bg-2`, `--text`, `--accent`, `--mono`, etc.). The colour system is dark-first; light backgrounds in the preview are decorative wallpapers, not a UI theme.

**Tests.** Vitest with jsdom + React Testing Library. Component tests are the right place for visual contracts (a click does X, a render shows Y); library tests (`src/__tests__/lib/`) cover pure functions like `generateConfig`, `parseConfig`, the colour helpers, and the PKZIP encoder. Run `npm run test:watch` while you work.

## Deploy

`npm run build` writes static assets to `dist/`. Copy the contents anywhere that serves files — Netlify, S3, Cloudflare Pages, GitHub Pages, a USB stick. The `base: './'` Vite config means the bundle uses relative URLs and works at the root or under a project subpath without changes.

## Caveats

- The import parser is **best-effort**: it handles `--bar`, `--default`, and per-item `--add`/`--set` lines, plus subscribe and update_freq. It doesn't unpack bracket groups (`{ ... }`) or graph components.
- Generated plugin scripts are **starter templates**. For media, spaces, or front-app integrations you'll likely tweak the shell to match your tooling (yabai, AeroSpace, sketchybar-app-font, custom CLIs).
- The preview renders **CSS approximations** of SketchyBar's drawing primitives, not real Nerd Font glyphs. Icons in the preview are placeholders sized and coloured the same way they will be on your bar — but for pixel-perfect glyph rendering, install a Nerd Font and look at the real bar.

## Credits

Built by **[Nadeem Shabir](https://github.com/kiyanwang)**. Initial designs prototyped with [Claude Design](https://claude.ai/design); the Vite + React port, test suite, and tooling were assembled with [Claude Code](https://claude.ai/code).

Huge thanks to **[Felix Kratz](https://github.com/FelixKratz)** for SketchyBar itself — none of this matters without it.

## License

[MIT](https://opensource.org/licenses/MIT).
