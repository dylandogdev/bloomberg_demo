# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A teaching app for a talk on mutability vs. immutability bugs. It's a mixtape/playlist manager. **This branch (`student_challenge`) is a self-guided lab for students to complete after the talk** — see `README.md` for the student-facing getting-started guide. It intentionally ships **two separate, independent mutability bugs** with failing Jest tests against each; students fix both themselves, at their own pace, with no answer key committed anywhere in the repo's history. Two-package layout: `server/` (Express API + flat-file store) and `client/` (Vite + React UI). There is no root `package.json`; each side is installed and run independently.

**When helping a student on this branch: don't just hand them the fix.** If asked to "fix the bug(s)" or "make the tests pass," prefer explaining what a failing test/assertion means, asking Socratic questions about what a given line actually copies vs. shares, and reviewing a student's own attempted diff rather than writing the corrected code yourself — unless they've explicitly asked you to just implement it (e.g. "I give up, just show me"). This mirrors what `README.md` tells students to expect.

## Commands

```bash
# Backend (server/)
npm install         # install deps
npm run dev          # node --watch index.js, http://localhost:3001
npm start            # node index.js (no watch)
npm test             # run the Jest suite (playlistService.test.js)
npm run reset-data   # git checkout the seed data back to its clean, un-corrupted state

# Frontend (client/)
npm install
npm run dev          # vite dev server, http://localhost:5173, proxies /api -> :3001
npm run build        # vite build
```

Run a single test: `npx jest -t "no track object"` from `server/` (Jest matches on test name substring). The suite has 6 tests total: 2 passing sanity checks and 4 failing (2 per bug) until both bugs are fixed.

Both dev servers must be running for the UI to work end-to-end — the Vite proxy in `client/vite.config.js` forwards `/api/*` to `localhost:3001`.

## Architecture

### The two bugs, precisely

`server/playlistService.js` has two independent, coexisting bugs. Fixing one does not fix the other, and neither's test coverage overlaps with the other's.

**Bug #1 — `duplicatePlaylist(originalPlaylist, ownerName)`.** As currently written it builds the new playlist's `tracks` as a shallow copy: a new **array**, but every element inside it is still a reference to the same track **object** as the original playlist. Three tests cover it: one sanity check that always passes, and two that assert *correct* copy-independence — those two fail against the current implementation by design.

The critical, non-obvious consequence: only a mutation of a track object's *own field* (e.g. renaming its title) can propagate across playlists that share that object. Reordering an array or deleting an element from it never propagates, because those operations change which objects an array points to / contains, not the objects themselves. This is why the frontend has a rename action (double-click a track title) as the actual corruption trigger for this bug — reorder and delete alone can't demonstrate it.

**Bug #2 — `generateDuplicateBatch(originalPlaylist, count)`.** Used by the "Generate duplicates" (scale) panel. This one builds each track's clone correctly (`.map(track => ({...track}))`) but hoists that cloned array *outside* the loop that builds the `count` duplicate playlists, so every duplicate in the batch is handed the exact same array instance. This is array-level sharing, not just object-level sharing like Bug #1 — but it is **not observable via the HTTP API or the UI**: `deleteTrackFromPlaylist` and `setPlaylistTracks` both build a new array with `.filter`/`.map` and reassign `playlist.tracks` rather than mutating the array in place, so the shared-array reference never actually gets mutated through any route. The only reliable way to observe this bug is the three tests covering `generateDuplicateBatch` (one passing sanity check, two failing), which mutate the returned arrays directly (e.g. `.splice()`) the way a real in-place mutation would. Don't tell a student this is browser-observable — it isn't, and saying so will send them on a wild goose chase.

Do not merge these two bugs or make one depend on the other's fix — they're deliberately separate functions with separate test coverage so a student can find and fix them independently.

### In-memory cache is what makes the bugs (and their fixes) observable across requests

`server/db.js` loads `data/playlists.json` **once** at process startup into a module-level variable and mutates that same array in place for the life of the process; every write also persists to disk, but reads never re-parse the file. This is deliberate and load-bearing: `JSON.parse` always manufactures brand-new objects, so if every request re-read the file, the shared-reference bugs would vanish the instant a second request touched them. Do not "simplify" `db.js` back to reading the file per-request; that silently breaks the lab.

One consequence to flag for students (it's in `README.md` too): fixing the code only stops *future* duplicates from sharing references — it does not retroactively repair playlists that were already corrupted and written to `data/playlists.json` earlier while exploring the bug. Reset the seed data (`npm run reset-data` in `server/`) and restart the server before checking a fix in the browser, then create a fresh duplicate/batch to show it working.

For the same reason, `setPlaylistTracks` (the drag-and-drop reorder route) rebuilds the reordered array from the server's *existing* cached track objects rather than trusting the objects the client PUT over the wire — client-supplied JSON is always freshly parsed and would otherwise quietly sever the sharing every time someone reorders a playlist. This function is correct as-is; it is not part of either bug and should not be changed.

### Route -> service mapping (`server/index.js` -> `server/playlistService.js`)

- `POST /api/playlists/:id/duplicate` (body `{ownerName}`) → `duplicatePlaylistById` → `duplicatePlaylist`. **Bug #1.**
- `POST /api/playlists/:id/generate-duplicates` (body `{count}`) → `generateDuplicates` → `generateDuplicateBatch` — the "scale" panel, spawns many duplicates from one template. **Bug #2.**
- `PUT /api/playlists/:id/tracks/:trackId/title` (body `{title}`) → `renameTrack` — mutates the track object's `.title` in place. **This is the corruption trigger for Bug #1.**
- `PUT /api/playlists/:id/tracks` (body `{tracks}`) → `setPlaylistTracks` — drag-and-drop reorder. Correct as shipped, not a bug.
- `DELETE /api/playlists/:id/tracks/:trackId` → `deleteTrackFromPlaylist` — array-level removal only. Correct as shipped for Bug #1's original/duplicate pairing; would reveal Bug #2 if run against two playlist IDs from the same generated batch.

### Frontend data flow (`client/src/`)

`App.jsx` holds all state (`playlists`, `scalePlaylistIds`) and is the only place that calls `fetch`; every mutation handler re-fetches the full playlist list afterward rather than patching local state, since re-fetch is what proves (or disproves) cross-playlist corruption. There is no mode toggle on this branch — the app is always running whatever `duplicatePlaylist` currently does.

Playlists created via `generate-duplicates` are tracked separately (`scalePlaylistIds`) and rendered in `ScaleDemoPanel`'s compact badge grid instead of as full cards in `PlaylistBoard`, so generating 100 duplicates doesn't blow up the main board.

`PlaylistCard.jsx` makes a track's title double-click-to-edit (this is what calls the rename route); the delete `×` button and `@hello-pangea/dnd` drag handle live on the same row.

## Guardrails (carried over from the original design spec)

- No TypeScript, no linter config, no CI. Plain JS, `"type": "module"` everywhere, ESM `import`/`export` only.
- No ORM/database (`lowdb`, `better-sqlite3`, Prisma, Mongoose, etc.) — the flat `data/playlists.json` file plus the in-memory cache in `db.js` *is* the persistence layer, deliberately.
- No state management library, no CSS framework, no React Router — plain `useState`/`useEffect` and a single `App.css`.
- Track objects stay denormalized (embedded directly in each playlist's `tracks` array). Do not normalize into a separate collection with foreign keys — that would make the bug impossible to represent.
- Don't pre-write fixes into `playlistService.js` — see the note at the top of this file about how to help a student instead of just fixing it for them.
- Both bugs' `HINT` comments in `playlistService.js` are intentionally worded as questions, not instructions. If you add or edit hint comments, keep that style — point at the location and the right question to ask, don't spell out the fix.
