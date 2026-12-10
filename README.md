# watse.site

my personal website.

## What this is

A single-page personal site plus a small log of longer posts. Static HTML,
one stylesheet, two self-hosted fonts. No JavaScript on any page, no npm
dependencies, no bundler.

## Structure

    index.html                      homepage: bio, works, log
    404.html                        not-found page
    rss.xml                         generated RSS feed
    kelvin-watse-resume.pdf         rendered from design/resume.html
    post/<slug>/index.html          one directory per post, generated
    content/posts/<slug>/index.md   authored post markdown
    content/posts/manifest.json     list of posts
    css/style.css                   all styling
    assets/fonts/                   IBM Plex Mono (woff2)
    assets/og/default-og.png        single social card image
    scripts/build.js                generates homepage log + post pages
    scripts/generate-rss.js         generates rss.xml
    docs/adding-posts.md            how to publish a post
    docs/architecture.md            how the build works

The homepage is hand-written except for the log section, which is generated
from `content/posts/manifest.json` between two marker comments.

Post pages are generated one per post from markdown files. There is no
runtime content engine; everything is plain HTML at request time.

## Adding a post

1. Create `content/posts/<slug>/index.md` with frontmatter and body.
2. Add an entry to `content/posts/manifest.json`.
3. Run `node scripts/build.js`.
4. Run `node scripts/generate-rss.js`.
5. Commit.

The pre-commit hook runs steps 3-4 automatically when the commit touches
`content/posts/` or either of `scripts/build.js` / `scripts/generate-rss.js`,
and aborts the commit if the build fails. See `docs/adding-posts.md` for the
full workflow.

## Build commands

Regenerate everything with one command:

    npm run build

Or run each script individually:

    node scripts/build.js          # regenerate homepage log + post pages
    node scripts/generate-rss.js   # regenerate rss.xml

Both are idempotent. Both use only Node built-ins. `npm` is a convenience
wrapper here - `package.json` declares zero dependencies, and every command
can be run directly with `node`.

## Setup

Enable the version-controlled pre-commit hook once per clone:

    git config core.hooksPath .githooks

The hook lives at `.githooks/pre-commit` and is tracked in the repo. Without
this one-time config, `git config` is unaware of it and commits will not
trigger a rebuild.

## Dependencies

None. Node is required to run the build scripts, but the site ships as
plain HTML + CSS + woff2 + PDF and works without any toolchain.
`package.json` exists only so `npm run build` works; it has no
dependencies and installs nothing.

## Contributing

Read `CONTRIBUTING.md` before making changes. It documents the invariants
that must hold after every commit, the file-to-consequence map (what to
verify when you change which file), and the workflow rules shared between
humans and AI agents.

## Website purpose

A personal site and portfolio in one place. Works and posts live on the
homepage; individual posts are reachable at their own URLs.
