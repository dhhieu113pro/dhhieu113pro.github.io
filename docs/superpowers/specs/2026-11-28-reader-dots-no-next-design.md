# Reader detail view: dots over image, no next post

Date: 2026-11-28

## Intent

On every story detail page, the page navigation dots should sit over the bottom
of the current card's image, and the sticky "Tiếp theo" bar linking to the next
story should be gone. The change must apply to all published posts, not just
the story that prompted the request.

## Current state

- `scripts/sync.js` generates each post's HTML from the pwterm SQLite DB. It
  emits `.reader-dots` after `.reader-track` and, when more than one story
  exists, a sticky `<a class="reader-next-post">` bar which wraps last→first.
- `assets/style.css` pins the enhanced dots at `top: calc(46% + 1px)` — just
  below the image, since `.card-media` occupies the top 46% of the card. The
  `.reader-next-post` block and its fullscreen/mini-player adjustments live in
  the same stylesheet.
- `assets/reader.js` only wires up the dots; it does not touch the next-post
  bar, so no JS change is needed.
- Posts, `index.html`, `tam-su/` and `catalog.json` are generated; README says
  never hand-edit them. The local DB holds five stories but only four are
  published, so a plain `node scripts/sync.js` would publish an unrelated fifth
  story.

## Goals / non-goals

- Goals: dots overlay the image's bottom edge; no next-story link in any post;
  all four published posts updated; future syncs reproduce the same output.
- Non-goals: changing swipe/dot navigation, audio/mini-player behavior, the
  home cover feed, or publishing the fifth story.

## Approaches

1. **Generator + shared CSS, then regenerate (chosen).** Delete the next-post
   markup from `sync.js`, move the dots rule to the image's bottom edge in
   `style.css`, drop the now-dead next-post CSS, update the tests, and rerun
   sync against a filtered DB copy containing only the four published stories.
   One source of truth; future syncs stay correct; cache-bust hashes refresh.
2. **Hand-edit the four generated HTML files.** Smaller diff now, but the next
   sync resurrects the links — rejected.
3. **Hide the bar with CSS only.** Leaves a navigation link in every page's
   markup (crawlers, keyboard focus, no-JS users) — rejected.

## Design (my call, no approval pause)

- Dots: `top: calc(46% - 24px)` in `.reader-deck.reader-ready .reader-dots`
  (24px is the dot button height), keeping the existing gradient for contrast.
- Remove the entire `.reader-next-post` markup block from `sync.js` and its
  CSS rules (base, fullscreen, mini-player override).
- Update `scripts/style.test.js` and `scripts/sync.test.js` to pin the new
  behavior.
- Regenerate with `node scripts/sync.js --db <filtered-copy> --out <repo>`
  where the filtered copy sits beside the story image folders and has the
  unpublished slug removed, so no fifth story is published.

## Builder check

Small change — self-checked against the repo as the builder; no subagents.
