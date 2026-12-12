# Adaptive IQ Trainer

An adaptive IQ-style test and practice app that runs in your browser. Every test is generated fresh: 28 puzzles across seven areas, with questions that get harder or easier as you answer. Results show an estimated score, an eight-sided ability chart and your pace, and every missed question goes into a mistake deck for spaced retries.

It runs on your own computer with a small Python server, or as a static site with no server at all (for example on GitHub Pages).

> **Just for fun, not a diagnosis.** The scores are rough estimates from a short test whose question difficulties are assumptions, not values measured on real test-takers. See [Known limitations](#known-limitations).

![Results screen with the overall score, bell curve and eight-sided ability chart](docs/screenshots/results.png)

## Contents

- [Why this project exists](#why-this-project-exists)
- [Features](#features)
- [Screenshots](#screenshots)
- [Technology stack](#technology-stack)
- [How it works](#how-it-works)
- [Directory structure](#directory-structure)
- [Quick start](#quick-start)
- [Usage](#usage)
- [Configuration](#configuration)
- [Running the tests](#running-the-tests)
- [Deployment](#deployment)
- [Known limitations](#known-limitations)
- [Future development](#future-development)
- [License](#license)

## Why this project exists

Most online "IQ tests" show the same fixed set of questions, so retaking them mostly measures memory. This project generates every question from code, adapts difficulty to the person answering, and turns results into something you can train with: coaching for the weakest area, practice drills with hints, a mistake deck and a daily challenge. It started as a single-page prototype and was rebuilt as a standalone project with separate modules, tests and deployment options.

## Features

**Test**
- A new 28-question test each time: four questions in each of Pattern, Spatial, Sequences, Verbal, Logic, Math and Memory, with a 25-minute timer.
- Adaptive difficulty: each area starts at medium; a right answer makes the next question in that area harder, a miss makes it easier. Answers are final once you move on.
- Question types include matrix puzzles, turning and mirroring shapes, cube nets, filling a gap, paper folding with a hole punch, counting cubes in a stack, shape analogies, number and letter series, analogies, synonyms, opposites, odd-one-out, compound words, orderings, syllogisms with made-up words, if-then reasoning, letter codes, calendar and family puzzles, word problems with classic traps, and memory items (digit spans forwards and backwards, lit grids, order of shapes) that disappear after a few seconds.
- Keyboard support: 1–6 or A–F to answer, Enter to move on.
- An unfinished test survives a page reload.

**Results**
- Estimated overall score on a bell curve, using a three-parameter item response model, so harder questions count for more.
- An eight-sided radar chart with a score for each area plus a speed score, compared with your previous test.
- Pace analysis: time per area against typical times, your slowest questions, and whether quick answers were less accurate.
- "Work on next" coaching for your lowest area, and a full answer review with explanations.

**Practice**
- Daily challenge: seven questions (one per area) in five minutes, the same set for everyone on a given date, with a streak counter.
- Mistake deck: every missed question returns the next day; get it right and it returns in three days; get it right again and it's mastered.
- Six-question drills for any area, generated fresh, with an optional hint before you answer.

**Progress**
- Latest and best scores, change since your first test, streak and deck status.
- Score over time, ability profile (first test vs latest), a trend line for each area, pace by area and practice accuracy.
- Full history with review, single delete, multi-select delete and undo.

**General**
- Light, dark and automatic themes; responsive layout for phones.
- Results saved on the server (SQLite) under an anonymous per-browser id, or in the browser's localStorage when no server is available.

## Screenshots

These come from an automated run (`e2e/screenshots.py`): a script took four tests, answering roughly 55–75% of questions correctly with simulated answer times, then a daily challenge and a drill.

| | |
|---|---|
| ![Start screen](docs/screenshots/intro.png) Start screen | ![A shape-analogy question with the answer sheet](docs/screenshots/spatial-question.png) Spatial question and answer sheet |
| ![A pattern matrix question](docs/screenshots/pattern-question.png) Pattern question | ![A memory question during its display time](docs/screenshots/memory-question.png) Memory question while it's shown |
| ![Coaching for the weakest area](docs/screenshots/coaching.png) Coaching after a test | ![Pace analysis](docs/screenshots/pace.png) Pace analysis |
| ![Practice hub with daily challenge and mistake deck](docs/screenshots/practice.png) Practice hub | ![A drill question answered with a hint](docs/screenshots/drill-hint.png) Drill with a hint |
| ![Progress page](docs/screenshots/progress.png) Progress | ![Results in dark theme](docs/screenshots/results-dark.png) Dark theme |

<img src="docs/screenshots/phone-question.png" alt="A question on a phone-sized screen" width="280">

## Technology stack

| Part | Technology | Why |
|---|---|---|
| Frontend | Vanilla JavaScript (ES modules), HTML, CSS | The app renders SVG and HTML strings directly; a framework such as React would add weight without adding anything here. |
| Frontend tooling | [Vite](https://vite.dev/) | Dev server with instant reloads, production build, and a proxy to the backend during development. |
| Fonts | [@fontsource/archivo](https://fontsource.org/) | Self-hosted, so the app needs no external font service. |
| Backend | Python 3.11+, [FastAPI](https://fastapi.tiangolo.com/), [Uvicorn](https://www.uvicorn.org/) | A small JSON API for saving results, and it serves the built frontend from the same address. |
| Database | SQLite (Python standard library) | No database server to install; one file. |
| Tests | [Vitest](https://vitest.dev/), [pytest](https://pytest.org/), [Playwright](https://playwright.dev/python/) | Unit tests for generators, scoring and storage; API tests; real-browser end-to-end tests. |
| Deployment | GitHub Pages, Docker, Render | Free static demo, or the full app in a container. |

No Java code: nothing in this project benefits from it, so it isn't used.

## How it works

```mermaid
flowchart LR
  subgraph Browser
    UI["main.js<br/>screens, state, events"] --> GEN["generators/<br/>question builders"]
    UI --> SC["scoring.js<br/>ability model, speed"]
    UI --> CH["charts.js<br/>radar, curve, trends"]
    UI --> ST["storage.js"]
    ST -- "local mode" --> LS[("localStorage")]
  end
  ST -- "api mode: fetch + X-Client-Id" --> API["FastAPI<br/>backend/app/main.py"]
  API --> DB[("SQLite")]
  API -- "serves" --> DIST["frontend/dist"]
```

- **Questions are rebuilt from seeds.** A question is described by `{ a: area, l: level, s: seed }`. `genQ()` runs the area's generator with a seeded random number generator, so the same meta always rebuilds the same question. Tests, daily challenges and mistake-deck cards store only these small metas.
- **Scoring.** Each level has an assumed difficulty (easy −1, medium 0, hard +1 on the ability scale). The score is the posterior mean of ability under a three-parameter logistic model with a standard normal prior and a guessing rate of 1 ÷ number of options, mapped to 100 + 15 × ability and clamped to 55–145. Speed compares your time on correct answers with a typical time for that area and level: twice as fast scores 125, twice as slow scores 75.
- **Storage.** On start-up the frontend calls `GET /api/health`. If the backend answers, results are saved through the API under an anonymous id the browser keeps in localStorage (sent as the `X-Client-Id` header). Otherwise everything is saved in localStorage. Writes to the server are queued and retried if the network drops.
- **API.** `GET /api/health`, `GET /api/records`, `PUT /api/records/{id}`, `DELETE /api/records/{id}`. Interactive docs are at `http://localhost:8000/docs` while the server runs.

## Directory structure

```
adaptive-iq-trainer/
├── .github/workflows/
│   ├── ci.yml                 # tests on Linux, macOS and Windows
│   └── pages.yml              # deploys the live demo to GitHub Pages
├── backend/
│   ├── app/
│   │   ├── __main__.py        # `python -m app` starts the server
│   │   ├── config.py          # settings from environment variables and .env
│   │   ├── database.py        # SQLite record store
│   │   └── main.py            # FastAPI app: /api routes + serves the built frontend
│   ├── data/                  # the SQLite database is created here
│   ├── tests/                 # API tests (pytest)
│   ├── requirements.txt       # runtime Python packages
│   └── requirements-dev.txt   # + test packages
├── docs/
│   ├── RUNNING.md             # step-by-step setup for macOS and Windows
│   ├── GITHUB.md              # publishing to GitHub
│   ├── DEPLOYMENT.md          # GitHub Pages, Render, Docker
│   └── screenshots/
├── e2e/                       # browser tests (Playwright) and the screenshot script
├── frontend/
│   ├── public/favicon.svg
│   ├── src/
│   │   ├── content/           # coaching tips, names for word problems
│   │   ├── generators/        # one module per area + index.js (genQ)
│   │   ├── lib/               # seeded random numbers, shape geometry, SVG helpers
│   │   ├── charts.js          # radar chart, bell curve, score chart
│   │   ├── main.js            # user interface: screens, state, events
│   │   ├── records.js         # validation for saved records
│   │   ├── scoring.js         # ability model, speed score
│   │   ├── storage.js         # server API or browser localStorage
│   │   └── styles.css         # all styles, light and dark
│   ├── tests/                 # Vitest unit tests
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── scripts/                   # setup / start / dev / test (.sh for macOS-Linux, .ps1 for Windows)
├── .env.example               # every setting, documented
├── Dockerfile
├── render.yaml
├── LICENSE
└── README.md
```

## Quick start

You need **Python 3.11 or newer** and **Node.js 22.12 or newer** (the current LTS from [nodejs.org](https://nodejs.org/) is fine). Step-by-step instructions for beginners, including installing those, are in [docs/RUNNING.md](docs/RUNNING.md).

**macOS / Linux**, in a terminal opened in the project folder:

```bash
./scripts/setup.sh     # once: virtual environment, packages, .env, frontend build
./scripts/start.sh     # then open http://localhost:8000
```

**Windows**, in PowerShell opened in the project folder:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\setup.ps1
powershell -ExecutionPolicy Bypass -File scripts\start.ps1
# then open http://localhost:8000
```

Stop the server with Ctrl+C.

## Usage

- **Test tab:** press *Start a new test*. Memory questions show something for a few seconds; press *I'm ready* to move on sooner. *Hand in* finishes early.
- **Results:** scroll for coaching, pace and the answer review. *Practise …* starts a drill for your weakest area.
- **Practice tab:** the daily challenge, your mistake deck (the tab shows how many are due), and drills for any area.
- **Progress tab:** charts and history. Tick rows to delete several attempts; *Undo* appears for a few seconds.
- **Theme:** the *Theme* button cycles Auto → Light → Dark.

For development with instant reloads, run `./scripts/dev.sh` (or `scripts\dev.ps1`) and open http://localhost:5173.

## Configuration

Copy `.env.example` to `.env` (the setup scripts do this). Every setting has a default, so `.env` is optional.

| Variable | Default | Purpose |
|---|---|---|
| `IQ_DATABASE_PATH` | `backend/data/iq_trainer.db` | SQLite file (relative paths start at the project folder) |
| `IQ_FRONTEND_DIST` | `frontend/dist` | Built frontend the backend serves |
| `IQ_ALLOWED_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Origins allowed to call the API from another address |
| `IQ_MAX_RECORDS_PER_CLIENT` | `5000` | Records one browser may store |
| `IQ_MAX_RECORD_BYTES` | `65536` | Largest single record |
| `HOST` / `PORT` | `127.0.0.1` / `8000` | Where `python -m app` listens |
| `VITE_STORAGE` | `auto` | `auto`: use the server if it answers, else the browser. `local`: browser only |
| `VITE_API_BASE` | empty | Full URL of the backend if the frontend is hosted somewhere else |

`VITE_` variables are read when the frontend is built, so rebuild after changing them. No secrets or API keys are needed.

## Running the tests

```bash
./scripts/test.sh            # macOS / Linux
scripts\test.ps1             # Windows (through powershell -ExecutionPolicy Bypass -File)
```

This runs the frontend unit tests (Vitest) and the backend API tests (pytest). To include the browser tests:

```bash
backend/.venv/bin/pip install -r e2e/requirements.txt
backend/.venv/bin/python -m playwright install chromium
./scripts/test.sh
```

| Suite | What it covers |
|---|---|
| `frontend/tests` (49 tests) | 8,400 generated questions per run (every area at every level) checked for valid answers, unique options, hints and explanations; seeds rebuild identical questions; the cube-net checker finds exactly the 11 nets among the 35 hexominoes; scoring and speed; record validation; storage in browser and API modes, including retry after a network failure |
| `backend/tests` (10 tests) | Health, client-id checks, save/list/update/delete, separation between clients, validation, size and count limits, persistence across restarts, CORS, serving the frontend |
| `e2e` (10 tests, Chromium) | A perfect test (score, adaptive levels, radar, saved record), an all-wrong test (mistake deck), daily challenge, drill with hint, reload during a test, keyboard answers, delete and undo, theme, phone layout without sideways scrolling, and browser-only mode on a plain static server |

`python e2e/screenshots.py` regenerates the screenshots in `docs/screenshots/`.

## Deployment

Full instructions are in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

- **GitHub Pages (free live demo):** `.github/workflows/pages.yml` builds the frontend in browser-only mode and publishes it on every push to `main`. Turn it on under *Settings → Pages → Source: GitHub Actions*. Each visitor's results stay in their own browser.
- **Render (full app with the server):** `render.yaml` deploys the Dockerfile. On Render's free plan, the filesystem is temporary, so server-saved results are lost when the service restarts, redeploys or sleeps after 15 minutes without traffic.
- **Docker (anywhere):** `docker build -t adaptive-iq-trainer .` then `docker run -p 8000:8000 -v iq-data:/data adaptive-iq-trainer`.

## Known limitations

- **Not a validated IQ test.** Question difficulties are assumed, not measured on real test-takers, and the test has never been normed against a population. Area scores rest on four questions each.
- **Generated questions vary in difficulty** within each level, so scores from two tests aren't perfectly comparable. Look at trends over several tests.
- **No accounts or sign-in.** The server separates results by an anonymous id stored in the browser. Clearing site data, or switching browser or device, starts a new history. Anyone who knows an id could read or change that id's records, so don't host it publicly for data you care about.
- **No sync between modes.** Results saved in browser-only mode (for example on GitHub Pages, or while the server was down) aren't copied to the server later.
- **Reviews depend on generator code.** Each saved test records a generator version. If question generators change in a future version, older tests keep their scores, but their questions can no longer be re-created for review.
- **Daily challenge dates use each device's local time zone.**
- **English only**, and no formal accessibility audit has been done (there are keyboard controls, labels and a reduced-motion setting).
- **Browser support:** current Chrome, Edge, Firefox and Safari. Very old browsers lacking modern JavaScript (such as `Array.prototype.at`) won't work.
- **Docker image not built during development.** The development environment couldn't reach Docker Hub, so the Dockerfile and Render blueprint haven't been run. The scripts and CI workflow for macOS and Windows also haven't been run on those systems yet (see docs/DEPLOYMENT.md for how CI checks them).

## Future development

- Accounts and cross-device sync, with proper authentication.
- Export and import of history (JSON or CSV).
- Calibrating question difficulties from anonymised answer data instead of assumptions.
- More question types and a larger verbal word bank; other languages.
- An installable offline app (PWA).
- An optional PostgreSQL backend for hosts without persistent disks.
- An accessibility audit and screen-reader testing.

## License

[MIT](LICENSE). You may use, change and share the code; keep the license notice.
