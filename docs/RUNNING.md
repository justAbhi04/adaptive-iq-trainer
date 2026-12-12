# Running Adaptive IQ Trainer on your computer

This guide assumes no prior experience. It covers macOS and Windows separately. Each step says which folder your terminal should be in.

You'll install two free tools once:

- **Python 3.11 or newer** runs the backend (the small server that saves your results).
- **Node.js 22.12 or newer** builds the frontend (the web page).

Git is only needed if you publish to GitHub (see [GITHUB.md](GITHUB.md)).

---

## macOS

### 1. Install Python and Node.js

1. Python: go to https://www.python.org/downloads/, download the latest **Python 3** installer for macOS and run it.
2. Node.js: go to https://nodejs.org/, download the **LTS** installer and run it.
3. Open **Terminal** (press Cmd+Space, type `Terminal`, press Enter) and check both:

   ```bash
   python3 --version
   node --version
   ```

   You should see `Python 3.11` or higher and `v22.12` or higher. If either says "command not found", close Terminal, open it again and retry.

### 2. Extract the ZIP

If the ZIP is in your Downloads folder:

```bash
mkdir -p ~/Projects
unzip ~/Downloads/adaptive-iq-trainer.zip -d ~/Projects
```

(Or double-click the ZIP in Finder and move the `adaptive-iq-trainer` folder to wherever you like.)

### 3. Open the project folder in Terminal

```bash
cd ~/Projects/adaptive-iq-trainer
```

Every command below runs **in this folder** unless it says otherwise. Check with `ls`: you should see `backend`, `frontend`, `scripts` and `README.md`.

### 4. Set up (once)

```bash
./scripts/setup.sh
```

This checks your Python and Node versions, creates `.env` from `.env.example`, creates a Python virtual environment in `backend/.venv`, installs the Python packages, installs the Node packages and builds the frontend. It takes a minute or two.

If you see `permission denied`, run `chmod +x scripts/*.sh` and try again.

### 5. Start the app

```bash
./scripts/start.sh
```

When you see `Uvicorn running on http://127.0.0.1:8000`, open **http://localhost:8000** in your browser. Keep the Terminal window open while you use the app. Press **Ctrl+C** in Terminal to stop it.

### Doing the same steps by hand (optional)

The scripts only run these commands. You can type them yourself instead:

```bash
# in the project folder
cp .env.example .env                               # settings (optional)
python3 -m venv backend/.venv                      # create the virtual environment
source backend/.venv/bin/activate                  # activate it (prompt shows (.venv))
pip install -r backend/requirements-dev.txt        # Python packages
cd frontend && npm ci && npm run build && cd ..    # Node packages + build the frontend

# start the backend (it also serves the built frontend)
cd backend
python -m app                                      # open http://localhost:8000
```

To work on the code with instant reloads, use two Terminal windows, both opened in the project folder:

```bash
# window 1: backend, restarts when Python files change
source backend/.venv/bin/activate
cd backend && IQ_RELOAD=1 python -m app
```

```bash
# window 2: frontend dev server
cd frontend && npm run dev                         # open http://localhost:5173
```

Or run `./scripts/dev.sh`, which starts both in one window.

---

## Windows

### 1. Install Python and Node.js

1. Python: go to https://www.python.org/downloads/ and download the latest **Python 3** installer for Windows. When the installer opens, **tick "Add python.exe to PATH"** at the bottom, then click *Install Now*.
2. Node.js: go to https://nodejs.org/, download the **LTS** installer (`.msi`) and run it with the default options.
3. Open **PowerShell** (press the Windows key, type `PowerShell`, press Enter) and check both:

   ```powershell
   py --version
   node --version
   ```

   You should see `Python 3.11` or higher and `v22.12` or higher. If a command isn't found, close PowerShell, open it again and retry. If `py` isn't found, try `python --version`.

### 2. Extract the ZIP

If the ZIP is in your Downloads folder:

```powershell
New-Item -ItemType Directory -Force "$HOME\Projects" | Out-Null
Expand-Archive "$HOME\Downloads\adaptive-iq-trainer.zip" -DestinationPath "$HOME\Projects"
```

(Or right-click the ZIP in File Explorer, choose *Extract All…*, and pick a folder.)

### 3. Open the project folder in PowerShell

```powershell
cd "$HOME\Projects\adaptive-iq-trainer"
```

Every command below runs **in this folder** unless it says otherwise. Check with `dir`: you should see `backend`, `frontend`, `scripts` and `README.md`.

### 4. Set up (once)

```powershell
powershell -ExecutionPolicy Bypass -File scripts\setup.ps1
```

This checks your Python and Node versions, creates `.env`, creates a Python virtual environment in `backend\.venv`, installs the Python and Node packages and builds the frontend. `-ExecutionPolicy Bypass` lets this one script run without changing any Windows setting.

### 5. Start the app

```powershell
powershell -ExecutionPolicy Bypass -File scripts\start.ps1
```

When you see `Uvicorn running on http://127.0.0.1:8000`, open **http://localhost:8000** in your browser. Keep PowerShell open while you use the app. Press **Ctrl+C** to stop it.

### Doing the same steps by hand (optional)

```powershell
# in the project folder
Copy-Item .env.example .env                          # settings (optional)
py -3 -m venv backend\.venv                          # create the virtual environment
backend\.venv\Scripts\python.exe -m pip install -r backend\requirements-dev.txt
cd frontend; npm ci; npm run build; cd ..            # Node packages + build the frontend

# start the backend (it also serves the built frontend)
cd backend
.\.venv\Scripts\python.exe -m app                    # open http://localhost:8000
```

If you'd rather activate the virtual environment, run `backend\.venv\Scripts\Activate.ps1`. If Windows refuses with "running scripts is disabled", run this once and answer `Y`:

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

For instant reloads while editing code, open two PowerShell windows in the project folder:

```powershell
# window 1: backend
cd backend; $env:IQ_RELOAD = "1"; .\.venv\Scripts\python.exe -m app
```

```powershell
# window 2: frontend dev server
cd frontend; npm run dev                             # open http://localhost:5173
```

Or run `powershell -ExecutionPolicy Bypass -File scripts\dev.ps1`, which starts both.

---

## Settings (environment variables)

The app works without changing anything. To change a setting, edit `.env` in the project folder with any text editor, then restart the server. `.env.example` explains each setting. The most useful ones:

- `PORT=8000`: change this if port 8000 is already used.
- `HOST=0.0.0.0`: lets phones and other computers on your Wi-Fi open the app at `http://<your-computer's-IP>:8000`.
- `VITE_STORAGE=local`: makes the frontend save results only in the browser. Rebuild the frontend after changing any `VITE_` setting (`npm run build` in `frontend`).

## Running the tests

```bash
./scripts/test.sh                                         # macOS
```

```powershell
powershell -ExecutionPolicy Bypass -File scripts\test.ps1  # Windows
```

See the README for the optional browser tests.

## Troubleshooting

| Problem | Fix |
|---|---|
| `python3: command not found` / `py is not recognized` | Install Python from python.org. On Windows, re-run the installer, choose *Modify*, and tick *Add Python to environment variables*. Then reopen the terminal. |
| `Python 3.11 or newer is required` | Install a newer Python. On macOS you can then run `PYTHON=python3.13 ./scripts/setup.sh` to pick a specific version. |
| `Node.js 22.12 or newer is required` | Install the current LTS from nodejs.org and reopen the terminal. |
| `running scripts is disabled on this system` (Windows) | Use the `powershell -ExecutionPolicy Bypass -File …` form shown above. |
| `permission denied: ./scripts/setup.sh` (macOS) | `chmod +x scripts/*.sh` |
| `address already in use` / `error while attempting to bind on address` | Something else uses port 8000. Stop it, or set `PORT=8001` in `.env` and open http://localhost:8001. |
| The browser shows JSON saying the frontend has not been built | Run `npm run build` in the `frontend` folder (or run the setup script again). |
| A blank page when opening `frontend/index.html` or `frontend/dist/index.html` by double-clicking | Browsers block the app's code on `file://` pages. Use `start` and open http://localhost:8000. |
| `npm ci` fails with "package-lock.json" errors | Make sure you're inside the `frontend` folder, or use the setup script. If it still fails, delete `frontend/node_modules` and run `npm ci` again. |
| `pip install` fails behind a company proxy | Ask your IT team for the proxy settings, or try from another network. |
| Progress says "saved in this browser only" while the server runs | You probably opened the Vite dev server without the backend running. Start the backend too (`scripts/dev.*` starts both). |
| Your history disappeared | Results are tied to the browser. Clearing site data, private windows and other browsers start a fresh history. |
