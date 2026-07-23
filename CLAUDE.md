# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A live-demo teaching app for a talk on mutability vs. immutability bugs. It's a mixtape/playlist manager. This branch intentionally ships **only the buggy version** of the duplicate feature, with two Jest tests failing against it — the presenter live-codes the fix on stage (see `README.md` for the instructor's run-of-show), reruns the tests to green, restarts the server, and demonstrates the fixed behavior in the browser. Two-package layout: `server/` (Express API + flat-file store) and `client/` (Vite + React UI). There is no root `package.json`; each side is installed and run independently.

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

Run a single test: `npx jest -t "no track object"` from `server/` (Jest matches on test name substring).

Both dev servers must be running for the UI to work end-to-end — the Vite proxy in `client/vite.config.js` forwards `/api/*` to `localhost:3001`.

## Architecture

### The bug, precisely

`server/playlistService.js` exports one `duplicatePlaylist(originalPlaylist, ownerName)` function. As currently written it builds the new playlist's `tracks` as a shallow copy: a new **array**, but every element inside it is still a reference to the same track **object** as the original playlist. `playlistService.test.js` has three tests: one sanity check that always passes, and two that assert *correct* copy-independence — those two fail against the current implementation by design.

The critical, non-obvious consequence for the live fix: only a mutation of a track object's *own field* (e.g. renaming its title) can propagate across playlists that share that object. Reordering an array or deleting an element from it never propagates, because those operations change which objects an array points to / contains, not the objects themselves. This is why the frontend has a rename action (double-click a track title) as the actual on-stage corruption trigger — reorder and delete alone can't demonstrate the bug.

### In-memory cache is what makes the bug (and the fix) observable across requests

`server/db.js` loads `data/playlists.json` **once** at process startup into a module-level variable and mutates that same array in place for the life of the process; every write also persists to disk, but reads never re-parse the file. This is deliberate and load-bearing: `JSON.parse` always manufactures brand-new objects, so if every request re-read the file, the shared-object-reference bug would vanish the instant a second request touched it. Do not "simplify" `db.js` back to reading the file per-request; that silently breaks the demo.

One consequence to flag for the instructor: fixing the code only stops *future* duplicates from sharing references — it does not retroactively repair playlists that were already corrupted and written to `data/playlists.json` earlier in the demo. Reset the seed data (`npm run reset-data` in `server/`) and restart the server before demonstrating the fix, then create a fresh duplicate to show it working. See `README.md`.

For the same reason, `setPlaylistTracks` (the drag-and-drop reorder route) rebuilds the reordered array from the server's *existing* cached track objects rather than trusting the objects the client PUT over the wire — client-supplied JSON is always freshly parsed and would otherwise quietly sever the sharing every time someone reorders a playlist.

### Route -> service mapping (`server/index.js` -> `server/playlistService.js`)

- `POST /api/playlists/:id/duplicate` (body `{ownerName}`) → `duplicatePlaylistById` → `duplicatePlaylist`.
- `POST /api/playlists/:id/generate-duplicates` (body `{count}`) → `generateDuplicates` — the "scale" finale, spawns many duplicates from one template to show corruption fan out.
- `PUT /api/playlists/:id/tracks/:trackId/title` (body `{title}`) → `renameTrack` — mutates the track object's `.title` in place. **This is the actual on-stage corruption trigger.**
- `PUT /api/playlists/:id/tracks` (body `{tracks}`) → `setPlaylistTracks` — drag-and-drop reorder.
- `DELETE /api/playlists/:id/tracks/:trackId` → `deleteTrackFromPlaylist` — array-level removal only, intentionally does not propagate.

### Frontend data flow (`client/src/`)

`App.jsx` holds all state (`playlists`, `scalePlaylistIds`) and is the only place that calls `fetch`; every mutation handler re-fetches the full playlist list afterward rather than patching local state, since re-fetch is what proves (or disproves) cross-playlist corruption. There is no mode toggle on this branch — the app is always running whatever `duplicatePlaylist` currently does.

Playlists created via `generate-duplicates` are tracked separately (`scalePlaylistIds`) and rendered in `ScaleDemoPanel`'s compact badge grid instead of as full cards in `PlaylistBoard`, so generating 100 duplicates doesn't blow up the main board.

`PlaylistCard.jsx` makes a track's title double-click-to-edit (this is what calls the rename route); the delete `×` button and `@hello-pangea/dnd` drag handle live on the same row.

## Guardrails (carried over from the original design spec)

- No TypeScript, no linter config, no CI. Plain JS, `"type": "module"` everywhere, ESM `import`/`export` only.
- No ORM/database (`lowdb`, `better-sqlite3`, Prisma, Mongoose, etc.) — the flat `data/playlists.json` file plus the in-memory cache in `db.js` *is* the persistence layer, deliberately.
- No state management library, no CSS framework, no React Router — plain `useState`/`useEffect` and a single `App.css`.
- Track objects stay denormalized (embedded directly in each playlist's `tracks` array). Do not normalize into a separate collection with foreign keys — that would make the bug impossible to represent.
- Don't pre-write the fix into `playlistService.js` — the instructor codes it live. If asked to "fix the bug" on this branch, point to `README.md`'s instructor guide instead of writing the fix yourself, unless explicitly asked to actually implement it.
