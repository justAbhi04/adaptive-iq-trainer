# Deployment

| Option | Cost | What you get | Where results are saved |
|---|---|---|---|
| **GitHub Pages** (recommended live demo) | Free | Static site, always on | In each visitor's browser |
| **Render** | Free plan available | Full app: backend + frontend | On the server, but lost on restart while on the free plan |
| **Docker** on any host | Depends on host | Full app | In the `/data` volume |

## GitHub Pages (recommended for a free live demo)

The frontend works without a server, saving each visitor's results in their own browser. `.github/workflows/pages.yml` builds it with `VITE_STORAGE=local` and publishes it on every push to `main`.

1. Push the project to GitHub (see [GITHUB.md](GITHUB.md)). The repository must be public on a free account.
2. On GitHub, open the repository → **Settings** → **Pages**.
3. Under **Build and deployment → Source**, choose **GitHub Actions**.
4. Open the **Actions** tab. If **Deploy to GitHub Pages** didn't run yet, open it and click **Run workflow**.
5. When it finishes, the address appears in the workflow summary and under Settings → Pages: `https://<your-username>.github.io/adaptive-iq-trainer/`.
6. Add that address to the repository's **About** box as the website.

The build uses relative paths, so it works under `/adaptive-iq-trainer/` or at a custom domain without changes.

## Render (full app with the server)

`render.yaml` describes one web service built from the `Dockerfile`. Render sets the `PORT` environment variable and the container listens on it.

1. Push the project to GitHub.
2. Sign in at https://render.com with your GitHub account.
3. Click **New** → **Blueprint**, choose your `adaptive-iq-trainer` repository and click **Apply**.
4. Wait for the first build (several minutes). Render shows the address, ending in `.onrender.com`.
5. Open the address. Progress should say results are saved on the server.

**Free plan limits (from Render's documentation):** a free web service spins down after 15 minutes without traffic and takes up to about a minute to wake up. Its filesystem is temporary, so the SQLite database, and every saved result, is lost whenever the service redeploys, restarts or spins down. Free services can't attach a persistent disk. To keep data on Render, either use a paid instance with a persistent disk mounted at `/data`, or treat the free deployment as a demo.

Because there are no accounts, anyone who can reach a public deployment can save results under their own anonymous id. Records are kept apart per browser, but they aren't protected by a password.

## Docker (any host or your own computer)

Requires Docker Desktop (macOS, Windows) or Docker Engine (Linux).

```bash
docker build -t adaptive-iq-trainer .
docker run -p 8000:8000 -v iq-data:/data adaptive-iq-trainer
```

Open http://localhost:8000. The named volume `iq-data` keeps the database between runs. Change settings with `-e`, for example `-e IQ_MAX_RECORDS_PER_CLIENT=10000`.

> The Dockerfile and `render.yaml` were written for this project but couldn't be built in the development environment, which had no access to Docker Hub. The commands inside them match the local setup, which was tested. If a build fails, please open an issue with the error output.

## Hosting the frontend and backend separately

To serve the frontend from one place (for example Netlify or Vercel) and the backend from another:

1. Build the frontend with the backend's address:
   - macOS / Linux: `cd frontend && VITE_API_BASE=https://<your-backend-address> npm run build`
   - Windows PowerShell: `cd frontend; $env:VITE_API_BASE="https://<your-backend-address>"; npm run build`
2. Upload `frontend/dist`.
3. On the backend, set `IQ_ALLOWED_ORIGINS` to the frontend's address, for example `https://<your-frontend-address>`.

## Continuous integration

`.github/workflows/ci.yml` runs on every push and pull request:

- the frontend and backend tests on Ubuntu, macOS and Windows;
- `scripts/setup.sh` (Ubuntu, macOS) and `scripts/setup.ps1` (Windows), then starts the server and checks that the API and page answer;
- the Playwright browser tests on Ubuntu.

The setup scripts for macOS and Windows were written for this project but have only been run on Linux during development, so this workflow is the first check on those systems.
