<p align="center"><img src="docs/logo.png" width="96" alt="Agentic Paper Tracker logo" /></p>

# Agentic Paper Tracker

A reading tracker for advanced AI agent papers. It suggests what to read next, opens the PDF inside the app, and tracks what you read. It ships with 12 papers, ACE and Freehand plus 10 more on harnesses, context engineering, memory and self-improving agents. The backend is Hono 5 on Bun. The UI uses [Materia UI](https://www.materia-ui.com) (`@bruceblay/materia-ui`), a React library styled like retro JRPG menus.

## How it Works?

1. `backend/src/papers/catalog.ts` holds the 12 papers. Each paper lists the papers it `buildsOn`, which turns the list into a reading path.
2. `backend/src/papers/service.ts` ranks suggestions: papers you are reading first, then papers whose prerequisites you read, newest first, then locked papers.
3. Each suggestion gives a reason, for example "Read Dynamic Cheatsheet, GEPA first."
4. `GET /api/papers/:id/pdf` downloads the PDF from arXiv once, keeps it in memory and serves it inline, so the browser shows it in an iframe.
5. Opening a PDF marks an unread paper as `reading`. The reader has a "Mark as done" button.
6. The frontend changes the status in the TanStack Query cache at once (optimistic UI), rolls back on error and shows a toast.
7. Every request carries an `X-Correlation-Id`, so browser logs and backend JSON logs can be matched.

## Architecture

![Hand-drawn architecture](docs/architecture.png)

The [editable SVG](docs/architecture.svg) shows the request path on the top row and the backend modules below it.

| Location | Responsibility |
|---|---|
| `backend/src/index.ts` | Wires config, repository, service, PDF source and starts `Bun.serve` |
| `backend/src/app.ts` | Hono app, correlation id middleware, request log, error mapping |
| `backend/src/papers/routes.ts` | HTTP routes, query and body validation |
| `backend/src/papers/service.ts` | Suggestion ranking, filters, status changes, stats |
| `backend/src/papers/catalog.ts` | The 12 papers and their prerequisites |
| `backend/src/papers/repository.ts` | Reading status store (in memory) |
| `backend/src/papers/pdf.ts` | arXiv PDF download with a memory cache |
| `backend/src/http.ts`, `logger.ts`, `config.ts`, `errors.ts` | One HTTP client, one logger, one config, one error hierarchy |
| `frontend/src/features/papers/api.ts`, `hooks.ts`, `types.ts` | API calls, query keys and hooks, payload parsers |
| `frontend/src/features/papers/components/` | Header, Next read, All papers, My progress, PDF reader |
| `frontend/src/http.ts`, `logger.ts`, `config.ts`, `toaster.ts` | One HTTP client, one logger, one config, one toaster |

## Features

* Next read: a typewriter dialog box names the next paper and why. Saves you from choosing between 12 PDFs.
* Reading path: a paper is Locked until you read what it builds on, so ACE comes after Dynamic Cheatsheet and GEPA.
* PDF reader: the PDF opens in a dialog inside the app, served through the backend so it is not blocked by the arXiv site.
* All papers: filter by topic menu, by status and by free text. Expand a paper for summary, why read it and prerequisites.
* Prerequisite hover cards: hover a prerequisite to read its summary without leaving the paper.
* My progress: gauges, counters and a per-topic chart show how much of each topic you finished.
* Window color themes and menu sounds from Materia UI, both off the main path and opt in.

## Papers

| Paper | arXiv | Topic | Builds on |
|---|---|---|---|
| ACE: Agentic Context Engineering | [2510.04618](https://arxiv.org/abs/2510.04618) | Context Engineering | Dynamic Cheatsheet, GEPA |
| Freehand: The Bitter Lesson Comes to Agent Harnesses | [2612.02442](https://arxiv.org/abs/2612.02442) | Agent Harness | SWE-agent, CodeAct |
| ReAct | [2210.03629](https://arxiv.org/abs/2210.03629) | Reasoning + Acting | none, start here |
| Reflexion | [2303.11366](https://arxiv.org/abs/2303.11366) | Self Improvement | ReAct |
| Voyager | [2305.16291](https://arxiv.org/abs/2305.16291) | Self Improvement | ReAct |
| CodeAct: Executable Code Actions | [2402.01030](https://arxiv.org/abs/2402.01030) | Tool Use | ReAct |
| SWE-agent | [2405.15793](https://arxiv.org/abs/2405.15793) | Agent Harness | ReAct |
| Agent Workflow Memory | [2409.07429](https://arxiv.org/abs/2409.07429) | Memory | ReAct |
| A-MEM: Agentic Memory | [2502.12110](https://arxiv.org/abs/2502.12110) | Memory | Agent Workflow Memory |
| Dynamic Cheatsheet | [2504.07952](https://arxiv.org/abs/2504.07952) | Context Engineering | Reflexion |
| Darwin Godel Machine | [2505.22954](https://arxiv.org/abs/2505.22954) | Self Improvement | SWE-agent |
| GEPA: Reflective Prompt Evolution | [2507.19457](https://arxiv.org/abs/2507.19457) | Context Engineering | Reflexion |

## Stack

* Bun 1.4: runs the backend TypeScript directly and runs the unit tests.
* Hono 5.0: small web framework built on Web standard Request and Response.
* TypeScript 7 (`tsgo`): fast type check for both parts.
* React 19.3: UI.
* Materia UI 0.1.3: 20+ ready components (Window, Banner, Tabs, Command, Accordion, DialogBox, Dialog, Gauge, Chart, Counter, Toaster and more).
* TanStack Query 5: server state, cache and optimistic updates.
* Vite 8: dev server with the `/api` proxy and the production build.
* Playwright: headless end to end test and the screenshots in this README.

### Materia UI components used

`SoundProvider`, `useSound`, `Banner`, `Window`, `Select`, `Switch`, `Tabs`, `TabsList`, `Tab`, `TabsPanel`, `DialogBox`, `Button`, `ButtonGroup`, `Card`, `Badge`, `Command`, `CommandItem`, `Field`, `FieldLabel`, `Input`, `RadioGroup`, `Accordion`, `HoverCard`, `Dialog`, `Gauge`, `Counter`, `Chart`, `Skeleton`, `Alert`, `Toaster`.

## API

Base path: `/api`. Errors come back as `{ "error": "message" }` with status 400, 404, 502 or 500.

| Method | Path | What it does |
|---|---|---|
| GET | `/api/health` | `{ "status": "ok" }` |
| GET | `/api/topics` | The 6 topic ids |
| GET | `/api/papers?topic=&status=&q=` | Papers with their status, all filters optional |
| GET | `/api/papers/:id` | One paper by arXiv id |
| PUT | `/api/papers/:id/status` | Body `{ "status": "unread" \| "reading" \| "read" }` |
| GET | `/api/papers/:id/pdf` | The PDF, inline, cached in memory after the first download |
| GET | `/api/suggestions?limit=3` | Ranked suggestions with `reason` and `ready`, limit 1 to 20 |
| GET | `/api/stats` | Counts per status and per topic |

## Data structures and design decisions

* `Paper.buildsOn: string[]` makes the catalog a small dependency graph. The suggestion rank is: reading (0), ready (1), locked (2), then newest first.
* `Topic` and `Status` are `as const` tuples with type guards, so bad query params and bodies fail with 400 at the boundary.
* `StatusRepository` and `PdfSource` are interfaces injected into the app, so tests swap them for fakes and never hit arXiv.
* The PDF goes through the backend because arXiv can refuse to be framed and so the app can cache it.
* Status is kept in memory. A restart clears your progress. This keeps the app free of a database for now.
* The frontend parses every payload with type guards instead of casting, so a bad payload shows an error instead of a broken screen.

## How to run

```bash
./scripts/setup.sh
./scripts/start-all.sh
./scripts/ui.sh
```

Tests:

```bash
./scripts/test-all.sh
```

`unit-test.sh` runs 18 backend tests (suggestion rules, status, filters, HTTP routes, logging) and 6 frontend tests (payload parsers, optimistic update). `e2e-test.sh` starts its own backend and frontend on spare ports and runs the main flow in headless Chromium.

## Printscreens

### Next read
![Next read](printscreens/01-next-read.png)

A new reader is sent to ReAct because it needs no other paper. The cards below are the next suggestions. They are Locked and each one says what to read first.

### All papers
![All papers](printscreens/02-all-papers.png)

The topic menu on the left filters by topic and shows the count per topic. The search box and status radio filter the list. ACE is expanded and shows authors, date, summary, why to read it, the papers it builds on, the status picker and the PDF buttons.

### PDF reader
![PDF reader](printscreens/03-pdf-reader.png)

The reader dialog for ACE. In a normal browser the PDF shows inside the white frame. The headless browser that takes these screenshots has no PDF viewer, so the frame is empty here. The test still checks that the backend served `application/pdf`.

### My progress
![My progress](printscreens/04-my-progress.png)

After marking ReAct and ACE as done: 2 of 12 papers done, counters per status and the per-topic chart.

## Scripts

All scripts live in `scripts/` and run from any directory of the repository.

| Script | What it does |
|---|---|
| `./scripts/setup.sh` | Installs dependencies and the Playwright Chromium |
| `./scripts/build-all.sh` | Builds every part of the app |
| `./scripts/build-backend.sh` | Type checks the backend |
| `./scripts/build-frontend.sh` | Type checks and builds the frontend |
| `./scripts/start-all.sh` | Starts every service and prints the full link of each one |
| `./scripts/status.sh` | Shows every service port as UP or DOWN |
| `./scripts/test-all.sh` | Runs every test suite |
| `./scripts/unit-test.sh` | Runs the backend and frontend unit tests |
| `./scripts/e2e-test.sh` | Runs the Playwright end to end test |
| `./scripts/ui.sh` | Opens the UI in the browser |
| `./scripts/stop-all.sh` | Stops every service this app started |

Ports are declared in `scripts/ports.env`: backend `http://localhost:3001/api`, frontend `http://localhost:5191`.

```bash
./scripts/setup.sh
./scripts/build-all.sh
./scripts/start-all.sh
./scripts/status.sh
./scripts/ui.sh
./scripts/stop-all.sh
```

## Disclaimer

Materia UI is an unofficial fan project. The paper summaries in `catalog.ts` are short paraphrases. Read the PDFs for the real content.
