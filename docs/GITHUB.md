# Publishing to GitHub

Replace the parts in angle brackets with your own values, for example `<your-username>` becomes `janedoe`. Don't type the angle brackets.

**Suggested settings**

- Repository name: `adaptive-iq-trainer`
- Description: *Adaptive IQ-style puzzle trainer: a new test every time across 7 areas, speed score, radar chart, mistake deck with spaced retries and daily challenges. Vanilla JS + FastAPI + SQLite.*
- Topics: `iq-test`, `brain-training`, `cognitive-training`, `puzzle-generator`, `adaptive-testing`, `item-response-theory`, `spaced-repetition`, `javascript`, `vite`, `python`, `fastapi`, `sqlite`, `playwright`, `github-pages`
- License: MIT (already in `LICENSE`)

## 1. Create a new repository on GitHub

1. Sign in at https://github.com (create a free account if you need one).
2. Click **+** (top right) → **New repository**.
3. **Repository name:** `adaptive-iq-trainer`. **Description:** paste the description above.
4. Choose **Public** (needed for free GitHub Pages) or **Private**.
5. **Leave "Add a README", ".gitignore" and "license" unticked.** The project already has them, and an empty repository avoids a merge conflict on the first push.
6. Click **Create repository**. Keep the page open; it shows your repository's address, `https://github.com/<your-username>/adaptive-iq-trainer.git`.

## 2. Add the description and topics

On the repository page, click the ⚙ next to **About**, paste the description, add the topics above, and save. (You can do this any time.)

## 3. Install and configure Git

**macOS:** open Terminal and run `git --version`. If Git isn't installed, macOS offers to install the Command Line Developer Tools; accept, then run `git --version` again.

**Windows:** download Git from https://git-scm.com/download/win and install with the default options (this includes Git Credential Manager, which handles signing in). Reopen PowerShell and run `git --version`.

Then, on either system, tell Git who you are (this is shown on your commits):

```bash
git config --global user.name "<Your Name>"
git config --global user.email "<the email on your GitHub account>"
git config --global init.defaultBranch main
```

## 4. Open the project folder in your terminal

```bash
cd ~/Projects/adaptive-iq-trainer                 # macOS
```

```powershell
cd "$HOME\Projects\adaptive-iq-trainer"           # Windows
```

## 5. Initialise Git

```bash
git init
```

## 6. Stage the files

```bash
git add .
git status
```

`git status` lists the files to be committed. `.gitignore` keeps out `node_modules`, `frontend/dist`, `backend/.venv`, your `.env` and the database, so those shouldn't appear. If `.env` is listed, stop and check `.gitignore` is in the folder.

## 7. Create the first commit

```bash
git commit -m "Initial commit: Adaptive IQ Trainer"
```

## 8. Connect to GitHub

```bash
git remote add origin https://github.com/<your-username>/adaptive-iq-trainer.git
git branch -M main
```

## 9. Push

```bash
git push -u origin main
```

The first push asks you to sign in:

- **Windows:** Git Credential Manager opens a browser window. Sign in to GitHub and approve.
- **macOS:** when asked for a password, GitHub won't accept your account password. Either paste a **personal access token** (GitHub → Settings → Developer settings → Personal access tokens → *Generate new token*, with access to this repository's contents), or install GitHub CLI (https://cli.github.com/), run `gh auth login`, follow the prompts, and push again.

## 10. Check the upload

Refresh your repository page. You should see the README with screenshots, and folders `backend`, `frontend`, `docs`, `scripts`, `e2e` and `.github`. Open the **Actions** tab: the **CI** workflow starts automatically and runs the tests on Linux, macOS and Windows. A green tick means everything passed.

## 11. Make changes and push updates

After editing files:

```bash
git status                       # see what changed
git add .                        # stage everything (or name specific files)
git commit -m "<short description of the change>"
git push
```

To get changes made elsewhere (for example edits on github.com):

```bash
git pull
```
