# Contributing

This repo is worked on by humans and AI agents. Read this before your first
change; skim **Invariants** and **File-to-consequence** before every change.

## Quick reference

| Goal | Command |
| --- | --- |
| Regenerate all outputs | `npm run build` |
| Homepage log + post pages only | `node scripts/build.js` |
| RSS feed only | `node scripts/generate-rss.js` |
| Regenerate resume PDF | see Workflows, section 3 |
| Check working tree | `git status --short` |
| Preview locally | `python3 -m http.server 8000` |

## Audience

- **Humans**: read Workflows, then whichever section matches the file you
  are touching.
- **AI agents**: read Invariants and File-to-consequence first. Both are
  checklists, not suggestions. Do not skip the verify step in any workflow.

## Invariants

Must hold after every commit to `main`. If any is false, the commit is broken
even if nothing visibly failed.

1. **Generated output matches source.** On a clean tree, `npm run build`
   produces zero diff against committed files.

2. **`rss.xml` is idempotent.** Two consecutive builds produce byte-identical
   output. `<lastBuildDate>` derives from the newest post's date, not
   wall-clock time.

3. **No orphan post directories.** Every directory under `post/` has a
   matching slug in `content/posts/manifest.json`. `build.js` prunes
   orphans automatically; do not commit one.

4. **`bodyExcerpt` has one implementation.** `scripts/lib/excerpt.js` is the
   only copy. If the rule changes, change it there.

5. **Zero npm dependencies.** `package.json` may declare `scripts` and
   `engines`, nothing else. No `dependencies`, no `devDependencies`.

6. **No JavaScript on any rendered page.** `index.html`,
   `post/*/index.html`, and `404.html` must not reference any `.js`. Build
   scripts run at commit time, not in the browser.

7. **Pre-commit hook stays enabled.** Never `git commit --no-verify`.
   Never clear `core.hooksPath`. If the hook blocks you, fix the cause.

8. **Site stays lowercase.** Body copy is `text-transform: lowercase`. The
   `formal-resume` branch is the only exception and it never merges into
   `main`.

9. **`npm run build` and manual `node scripts/*.js` are equivalent.**
   `package.json` is a convenience wrapper, not a behavior change.

## File-to-consequence

Change -> what must follow, in the same commit.

| You changed | Must also | Verify with |
| --- | --- | --- |
| `content/posts/<slug>/index.md` | nothing manual; hook rebuilds | hook prints `content or generator changed - rebuilding` |
| `content/posts/manifest.json` | nothing manual; hook rebuilds and prunes | `git status` shows no `post/*` orphans |
| `scripts/build.js` | nothing manual; hook rebuilds | `npm run build`, zero diff on generated |
| `scripts/generate-rss.js` | nothing manual; hook rebuilds | same |
| `scripts/lib/*.js` | nothing manual; hook rebuilds | same |
| `.githooks/pre-commit` | test both branches manually | see Workflows, section 4 |
| `design/resume.html` | regenerate `kelvin-watse-resume.pdf` | `pdftotext` reads correctly |
| `css/style.css` | nothing (hook skips) | visual check |
| `index.html` hand-written sections | nothing (hook skips) | visual check |
| `README.md`, `CONTRIBUTING.md`, `docs/*` | nothing | none |
| `package.json` | nothing | `npm run build` still works |

## Workflows

### 1. Adding a post

Full detail in `docs/adding-posts.md`. Short form:

1. Create `content/posts/<slug>/index.md` with `title:` and `date:`.
2. Add `{ "slug": "<slug>", "entry": "<slug>/index.md" }` to
   `content/posts/manifest.json`.
3. `git add` both files and `git commit`. The hook rebuilds and stages
   `index.html`, `post/<slug>/index.html`, and `rss.xml`.

### 2. Modifying the build scripts

1. Edit `scripts/build.js`, `scripts/generate-rss.js`, or `scripts/lib/*.js`.
2. On a clean tree, run `npm run build`.
3. **Confirm zero diff on generated files.** Existing content must not
   change output unless the behavior change is the point. If it is, say so
   in the commit message.
4. Commit. The hook fires and stages regenerated outputs.

### 3. Regenerating the resume PDF

`kelvin-watse-resume.pdf` is a rendered artifact. Its source is
`design/resume.html`.

    google-chrome --headless --disable-gpu --no-sandbox --no-pdf-header-footer \
      --virtual-time-budget=2000 \
      --print-to-pdf="$PWD/kelvin-watse-resume.pdf" \
      "file://$PWD/design/resume.html"
    pdftotext kelvin-watse-resume.pdf -

Read the extracted text before committing. Font substitutions, encoding
drift, and layout overflow show up here before they show up in a browser.

The `formal-resume` branch is **not** part of this workflow. It is a
one-off personal artifact and does not merge into `main`.

### 4. Testing the hook

The hook has two branches: rebuild (when `content/posts/` or `scripts/`
changed) and skip (anything else). Both are exercised by normal usage, but
to test the rebuild branch:

1. `mkdir -p post/zz-test-orphan && echo x > post/zz-test-orphan/index.html`
2. `touch scripts/build.js`
3. `git add scripts/build.js`
4. Attempt a commit; expect `content or generator changed - rebuilding`
   and the orphan being pruned.
5. `git reset HEAD scripts/build.js` to abort.
6. Confirm `post/zz-test-orphan` is gone.

### 5. Rolling back

`git revert <sha>` for a committed change. Reverts that touch
`content/posts/` or `scripts/` will trigger the hook and rebuild.

Do not `git reset --hard` on shared branches. Do not force-push `main`.

## AI agents

Machine-consumable rules for agents making changes to this repo. Following
these is not optional; they encode lessons learned the hard way.

### Before you start

- Run `git status --short`. If the tree is dirty, ask before proceeding.
- Run `git branch --show-current`. Confirm you are on `main` (or a named
  feature branch), not `formal-resume`.
- Read the file you are about to change. Do not edit blind.

### While editing

- Prefer `python3 - << 'PY'` with exact-string replacement over `sed`. `sed`
  silently no-ops on a whitespace mismatch; Python can assert and fail
  loudly.
- Assert the expected string exists before replacing it. If it does not,
  stop.
- Never use `set -e` at the top of a command you hand to the user for
  pasting. It closes their terminal tab on any non-zero return. Use `&&`
  chains instead.
- Never run destructive commands (`rm -rf`, `git reset --hard`,
  `git clean -fd`) without stating the blast radius first.
- Keep single pastes under ~4 KB. Longer pastes can be truncated by the
  user's terminal or SSH client, leaving a half-written heredoc.

### After editing

- If you touched anything under `scripts/` or `content/posts/`, run
  `npm run build` and confirm `git status --short` shows no drift on
  `index.html`, `post/*`, or `rss.xml` unless the change was intended to
  alter them.
- If you touched `design/resume.html`, regenerate the PDF and verify with
  `pdftotext`.
- If you touched `.githooks/pre-commit`, test both branches.

### Never

- Never `git commit --no-verify`.
- Never `git add -A` without inspecting `git status --short` first.
- Never merge `formal-resume` into `main`.
- Never introduce npm dependencies. `package.json` is a task runner only.
- Never add runtime JavaScript to any page.
- Never assume build output is correct. Always `git status` after a build.
- Never `git push --force` to `main`.

### When in doubt

Ask. The blast radius of a bad commit here is small. The blast radius of
"helpfully" rewriting generated files is that the next build silently
reverts them and nobody notices until deploy.

## Commit conventions

Prefix, lowercase, present tense, descriptive.

    <type>: <what changed>
    <type>(<scope>): <what changed>

Types in use:

- `content:` new or edited posts
- `docs:` documentation
- `fix:` bug fix
- `build:` build script change
- `refactor:` restructure without behavior change
- `chore:` tooling, `package.json`, config
- `style:` CSS / visual
- `resume:` resume HTML or PDF

Scope is optional and usually names the subsystem: `fix(rss):`,
`fix(build):`. The commit body explains *why* when the *what* is not
self-explanatory.
