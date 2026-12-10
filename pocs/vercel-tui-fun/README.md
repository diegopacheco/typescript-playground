<p align="center"><img src="assets/logo.svg" alt="depscope logo" width="560"></p>

# depscope

depscope is a terminal app that opens a `package.json` and shows, for every dependency, the version you asked for, the version installed in `node_modules`, the latest version on npm, and how far behind you are. It is built with [tui](https://www.npmjs.com/package/tui) (`npm install tui`), the TypeScript terminal UI library from Vercel Labs.

The use case: before an upgrade sprint or a security review, you want one screen that answers "what is outdated, what is not installed, and what command fixes it". `npm outdated` prints a flat table and exits. depscope stays open, lets you filter and switch views, shows the package description, license and homepage, and copies the right `npm install` command with one key.

## How it Works

1. `src/main.ts` reads the config, checks that the folder has a `package.json`, and starts the tui app with `runApp`.
2. `src/store.ts` reads `package.json` (all 4 dependency sections) and the installed version of each package from `node_modules/<name>/package.json`.
3. The screen draws at once with every row marked `… checking`.
4. The store asks the npm registry for `/<name>/latest`, 8 requests at a time, and redraws after each answer, so the table fills in as answers arrive.
5. `src/status.ts` compares the installed version (or the lowest version of the range when nothing is installed) with the latest one and labels the row `major`, `minor`, `patch`, `latest`, `missing` or `failed`.
6. `src/view.ts` draws the header, the tabs, the filter input, the table and the detail pane every frame from that state. tui diffs the screen and writes only what changed.

## Architecture

<p align="center"><img src="assets/architecture.svg" alt="depscope architecture" width="860"></p>

## Features

- **4 views as tabs**: All, Outdated, Missing, Failed. You jump straight to the list you need to fix.
- **Filter as you type**: narrows the table by package name, for projects with 100+ dependencies.
- **Installed vs wanted vs latest**: the installed version is what really runs, so it wins over the range.
- **Drift level**: major, minor or patch, so you know which upgrades can break the API.
- **Missing packages**: a prod or dev dependency not in `node_modules` is flagged, the app will not start without it.
- **Failed lookups stay visible**: a private or unpublished package is marked `failed` with the error, the other rows still load.
- **Detail pane**: description, license and homepage of the highlighted package.
- **Copy the fix**: Enter copies `npm install <name>@latest`, with `-D` for dev and `-O` for optional packages.
- **Recheck**: Ctrl+R asks the registry again without restarting.
- **Responsive layout**: under 96 columns the detail pane and the Kind and Wanted columns are dropped, the status stays.
- **Native binary**: `bun build --compile` makes one executable you can drop in your PATH.

## Stack

- **TypeScript 7.0.2**: the Go based compiler, strict mode, used only for type checking.
- **Bun 1.4**: runs the app, runs the tests, and compiles the native binary.
- **tui 0.4.1**: the app loop, the Tabs, Input and Table components, the screen diffing and the `createTestApp` test screen.
- **No other runtime dependency**: version parsing, the HTTP client and the logger are small local modules.

## Contracts

### CLI

```
depscope [project-dir]
```

`project-dir` defaults to the current folder. Exit codes: `0` normal quit, `1` no `package.json` or a load error, `130` Ctrl+C.

| Env var | Default | What it does |
|---|---|---|
| `DEPSCOPE_REGISTRY` | `https://registry.npmjs.org` | Registry base URL, for a mirror or a private registry |
| `DEPSCOPE_CONCURRENCY` | `8` | Registry requests in flight at once |
| `DEPSCOPE_TIMEOUT_MS` | `8000` | Timeout per registry request |
| `DEPSCOPE_LOG` | `<tmpdir>/depscope.log` | JSON lines log file, the screen is never used for logs |

### npm registry

`GET {registry}/{name}/latest` with `Accept: application/json` and `X-Correlation-Id`. A scoped name keeps its `@` and escapes the slash: `/@types%2Fnode/latest`. depscope reads `version`, `description`, `license` (string or the old `{ type }` object) and `homepage`. An answer without `version` is rejected.

### Keys

| Key | Action |
|---|---|
| Tab / Shift+Tab | Move the focus between tabs, filter and table |
| Left / Right | Switch view when the tabs have the focus |
| Up / Down | Move in the table |
| Enter | Copy the install command of the row |
| Ctrl+R | Ask the registry again |
| Ctrl+C | Quit |

## Design Decisions

- **`Dependency` holds a `Lookup` union** (`loading | ok | failed`): the view can never show a latest version for a lookup that failed, and `switch` over the union is checked by the compiler.
- **Status is derived, never stored**: `statusOf(dep)` runs on every frame, so the status cannot get out of sync with the data.
- **Immutable store updates**: each registry answer replaces the project object, then listeners redraw.
- **Interfaces at the edges**: `Files`, `Registry` and the `fetch` used by `http.ts` are injected, so every test runs with no disk and no network.
- **Bounded concurrency**: 8 lookups at a time by default, to be polite to the registry and fast on big projects.
- **Logs go to a file**: a TUI owns stdout, so the one logger writes JSON lines with a correlation id that is also sent on every HTTP call.
- **No semver library**: only `major.minor.patch` is needed to label drift, about 20 lines.

## How to Run

```bash
./scripts/setup.sh
./scripts/cli.sh                 # this folder
./scripts/cli.sh ../some-project # any folder with a package.json
./scripts/test-all.sh
./scripts/build-all.sh && ./dist/depscope
```

Tests: 34 tests across 6 files. Unit tests cover version drift, status rules, `package.json` parsing, the registry client and the store. TUI tests drive the real screen with tui `createTestApp`: they press keys, type in the filter, read the screen back and check what was copied.

## Printscreens

The printscreens are the real app screen rendered from tui `createTestApp`, with a `storefront` fixture `package.json` and live answers from the npm registry.

### All dependencies

![All view](printscreens/all.png)

The header sums up the project: 13 dependencies, 11 outdated, 1 missing, 1 failed. `react` is highlighted and the detail pane shows its license, homepage, description and the command Enter copies. `dayjs` is declared but not installed, and `@storefront-private/ui-kit` is not on the public registry, so it is marked failed.

### Outdated view

![Outdated view](printscreens/outdated.png)

The Outdated tab hides the rows that need no work and the ones that could not be checked.

### Missing view

![Missing view](printscreens/missing.png)

Only the dependencies that are declared but not in `node_modules`.

### Filter and copy

![Filter and copy](printscreens/filter-copy.png)

Typing `type` in the filter keeps `typescript` and `@types/node`. Enter on `typescript` copied `npm install -D typescript@latest`, with `-D` because it is a dev dependency, and the footer confirms it.

### Narrow terminal

![Narrow terminal](printscreens/narrow.png)

At 84 columns the detail pane and the Kind and Wanted columns are dropped. Package, Installed, Latest and Status stay.

## Scripts

All scripts live in `scripts/` and run from any directory of the repository. depscope is a terminal app with no server, so there is no port, no `start-all.sh`, `stop-all.sh`, `status.sh` or `ui.sh`.

| Script | What it does |
|---|---|
| `./scripts/setup.sh` | Installs dependencies with bun |
| `./scripts/build-all.sh` | Type checks with tsc 7 and compiles `dist/depscope` |
| `./scripts/cli.sh` | Runs depscope, passing every argument through |
| `./scripts/test-all.sh` | Type checks, then runs every test suite |
| `./scripts/unit-test.sh` | Runs the unit tests |
| `./scripts/tui-test.sh` | Runs the TUI tests on the tui test screen |

```bash
./scripts/setup.sh
./scripts/build-all.sh
./scripts/test-all.sh
./scripts/cli.sh
```
