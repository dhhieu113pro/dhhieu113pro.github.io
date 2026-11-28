# Reader dots and next-post removal Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make every published post's navigation dots overlay the bottom of the card image and remove the sticky next-story bar from all posts.

**Architecture:** The dots' position is one shared CSS rule in `assets/style.css`, so a single edit updates every post. The next-post bar is emitted per post by `scripts/sync.js`, so remove it at the generator and regenerate the four published posts from a filtered copy of the local pwterm DB (the DB has a fifth, unpublished story that must stay unpublished). `assets/reader.js` needs no change.

**Tech Stack:** Node built-ins (`node:test`, `node:sqlite`), plain HTML/CSS, generated static site.

**Spec:** `docs/superpowers/specs/2026-11-28-reader-dots-no-next-design.md`

## Global Constraints

- Posts, `index.html`, `tam-su/` and `catalog.json` are generated — never hand-edit them.
- `node scripts/sync.js --db <path> --out <path>` is the supported regeneration entry point.
- The local DB has five stories; only four slugs are published. Do not publish the fifth.
- Dots are 24×24px buttons; `.card-media` occupies the top 46% of an enhanced card.
- Merge gate: `node --test scripts/*.test.js` must be green before push/PR.

## Review Focus

- Single-story site: no next-post link even when only one story exists → Task 2 test `a single story has no next-post link`.
- Multi-story site: no next-post link and no next-story title anywhere → Task 2 rewritten test `post has no next-story link`.
- Mini-player open: no dead `.reader-next-post` offset rule left behind → Task 1 test asserting no `reader-next-post` in CSS.
- Cache bust: generated HTML `?v=` must equal the new `assetVersion()` hash so returning visitors get the moved dots → Task 3 shell check.
- Fifth DB story: regeneration must not create a `posts/chong-muon-on-me-.../` directory → Task 3 shell check.
- No-JS fallback: dots stay hidden when the deck is not enhanced → Task 1 keeps `.reader-dots { display: none; }` assertion.

---

### Task 1: Move dots over the image and delete next-post CSS

**Files:**
- Modify: `assets/style.css:185-200` (dots rule), `:226-256` (next-post block), `:332-336` (fullscreen next-post), `:608` (mini-player next-post)
- Test: `scripts/style.test.js`

**Interfaces:**
- Consumes: nothing from Task 2.
- Produces: CSS rule `.reader-deck.reader-ready .reader-dots` with `top: calc(46% - 24px)`; no `.reader-next-post` selector anywhere in `assets/style.css`.

- [ ] **Step 1: Write the failing tests**

Replace the test `'reader dots sit under the card image, not at the deck bottom'` in `scripts/style.test.js` with `'reader dots overlay the bottom of the card image'` asserting the `.reader-deck.reader-ready .reader-dots` rule matches `/top:\s*calc\(46% - 24px\)/` and does not match `/top:\s*calc\(46% \+ 1px\)/`. Add a test `'reader has no next-post bar styles'` asserting `!/reader-next-post/.test(css)` and `!/next-post-label/.test(css)`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --test scripts/style.test.js`
Expected: FAIL on the two new assertions.

- [ ] **Step 3: Edit `assets/style.css`**

Change the dots rule's `top: calc(46% + 1px)` to `top: calc(46% - 24px)`. Delete the `.reader-next-post`, `.next-post-label`, `.next-post-title`, `.next-post-arrow`, `.reader-next-post:focus-visible` rules, the `body.reader-fullscreen .reader-next-post` rule, and the `:root.has-mini-player .reader-next-post` rule. Keep everything else untouched.

- [ ] **Step 4: Run tests to verify they pass**

Run: `node --test scripts/style.test.js`
Expected: PASS (all style tests).

- [ ] **Step 5: Commit**

```bash
git add assets/style.css scripts/style.test.js
git commit -m "fix(reader): overlay dots on image and drop next-post styles"
```

---

### Task 2: Stop generating the next-post bar

**Files:**
- Modify: `scripts/sync.js:220` (`nextStory` binding), `:288-293` (next-post markup)
- Test: `scripts/sync.test.js:115-139`

**Interfaces:**
- Consumes: nothing new.
- Produces: `syncStories()` emits no HTML containing `reader-next-post`, `next-post-label`, or `next-post-title` for any story count.

- [ ] **Step 1: Write the failing tests**

In `scripts/sync.test.js`: change the `dots live inside the deck` test to assert `html.indexOf('class="reader-track"') < html.indexOf('class="reader-dot"')` and to drop its `if (html.includes('class="reader-next-post"'))` clause. Replace `'post links to the next story and wraps'` with `'post has no next-story link'` that still sets up two stories (`newer`, `older`) and asserts both posts `doesNotMatch` on `/reader-next-post/`, `/next-post-label/`, `/next-post-title/`, and `/\.\.\/(older|newer)\//`. Keep `'a single story has no next-post link'`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --test scripts/sync.test.js`
Expected: FAIL in `post has no next-story link` on the multi-story assertions.

- [ ] **Step 3: Edit `scripts/sync.js`**

Delete the `const nextStory = ...` line and the `${nextStory ? ... : ''}` template block from the post `body`. Leave the surrounding `story.source` and `back-link` markup unchanged.

- [ ] **Step 4: Run tests to verify they pass**

Run: `node --test scripts/sync.test.js`
Expected: PASS (all sync tests).

- [ ] **Step 5: Commit**

```bash
git add scripts/sync.js scripts/sync.test.js
git commit -m "fix(sync): stop emitting the next-story bar"
```

---

### Task 3: Regenerate the four published posts

**Files:**
- Generate: `posts/*/index.html`, `index.html`, `tam-su/index.html`, `catalog.json`, `assets/img/*`
- Test: shell checks only (no new Node test — this is a regeneration operation, not new logic)

**Interfaces:**
- Consumes: Task 1 CSS, Task 2 generator.
- Produces: all committed generated pages free of `reader-next-post` and carrying the new CSS hash.

- [ ] **Step 1: Make a filtered DB copy beside the story image folders**

```bash
DB_DIR="$HOME/.pwterm/stories"
TMP_DB="$DB_DIR/stories.published-only.sqlite"
cp "$DB_DIR/stories.sqlite" "$TMP_DB"
node -e "const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync(process.argv[1]);db.prepare('delete from stories where slug = ?').run('chong-muon-on-me-len-song-chung-du-chung-toi-ang-thue-nha');db.close()" "$TMP_DB"
ls "$DB_DIR" | grep -F 'chong-muon-on-me'   # image folder stays; only the DB row is removed
```

Expected: one line of output — the image folder name.

- [ ] **Step 2: Regenerate in the worktree**

```bash
node scripts/sync.js --db "$TMP_DB" --out .
rm "$TMP_DB"
```

Expected: `Synced 4 story(ies) into .` and `git status --short` shows only regenerated files.

- [ ] **Step 3: Verify the generated tree**

```bash
grep -rl 'reader-next-post' posts index.html tam-su || echo CLEAN
ls posts
node -e "const fs=require('fs'),c=require('crypto');const h=c.createHash('sha1');for(const f of ['style.css','reader.js','home.js','theme.js','app.js','logo.png'])h.update(fs.readFileSync('assets/'+f));const v=h.digest('hex').slice(0,8);const files=['index.html','tam-su/index.html',...fs.readdirSync('posts').map(s=>'posts/'+s+'/index.html')];const bad=files.filter(f=>!fs.readFileSync(f,'utf8').includes('style.css?v='+v));console.log(bad.length?('STALE '+bad.join(',')):('HASH '+v+' OK'))"
```

Expected: `CLEAN`, exactly the four known post folders, and `HASH <value> OK`.

- [ ] **Step 4: Run the full test suite**

Run: `node --test scripts/*.test.js`
Expected: all tests PASS.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "posts: regenerate without next-story bars"
```

Note: `git add -A` in the worktree must not pick up any scratch DB — Step 2 deletes it. Verify with `git status --short` before committing.
