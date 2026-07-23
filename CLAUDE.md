# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A live-demo teaching app for a talk on mutability vs. immutability bugs. It's a mixtape/playlist manager where "duplicating" a mixtape can be done via a shallow copy (buggy) or a deep copy (fixed), toggled live on stage. The presenter duplicates a playlist, then mutates a track in the copy to show the corruption bleed into the original — then flips to fixed mode to show it disappear. Two-package layout: `server/` (Express API + flat-file store) and `client/` (Vite + React UI). There is no root `package.json`; each side is installed and run independently.

## Commands

```bash
# Backend (server/)
npm install         # install deps
npm run dev          # node --watch index.js, http://localhost:3001
npm start            # node index.js (no watch)
npm test             # run the Jest suite (playlistService.test.js)

# Frontend (client/)
npm install
npm run dev          # vite dev server, http://localhost:5173, proxies /api -> :3001
npm run build        # vite build
```

Run a single test: `npx jest -t "renameTrack"` from `server/` (Jest matches on test name substring).

Both dev servers must be running for the UI to work end-to-end — the Vite proxy in `client/vite.config.js` forwards `/api/*` to `localhost:3001`.

## Architecture

### The bug, precisely

`server/playlistService.js` has both a buggy and a fixed duplicate function, kept side by side on purpose (never delete the buggy one — the presenter toggles between them live via `?mode=buggy|fixed` on the duplicate/generate-duplicates routes):

- `duplicatePlaylistBuggy` — `tracks: [...originalPlaylist.tracks]`. New **array**, same **track object references**.
- `duplicatePlaylistFixed` — `tracks: originalPlaylist.tracks.map(t => ({...t}))`. New array *and* new track objects.

The critical, non-obvious consequence: only a mutation of a track object's *own field* (e.g. renaming its title) can propagate across playlists that share that object. Reordering an array or deleting an element from it never propagates, because those operations change which objects an array points to / contains, not the objects themselves. This is exactly what `playlistService.test.js` asserts (see the "array independence" test) and it's why the frontend needs a rename action, not just reorder/delete, to actually trigger the corruption on stage.

### In-memory cache is what makes the bug observable across requests

`server/db.js` loads `data/playlists.json` **once** at process startup into a module-level variable and mutates that same array in place for the life of the process; every write also persists to disk, but reads never re-parse the file. This is deliberate and load-bearing: `JSON.parse` always manufactures brand-new objects, so if every request re-read the file, the shared-object-reference bug would vanish the instant a second request touched it — the exact failure mode the original design doc worried real databases would cause, except a naive read-every-request JSON file has the identical problem. Do not "simplify" `db.js` back to reading the file per-request; that silently breaks the demo.

For the same reason, `setPlaylistTracks` (the drag-and-drop reorder route) rebuilds the reordered array from the server's *existing* cached track objects rather than trusting the objects the client PUT over the wire — client-supplied JSON is always freshly parsed and would otherwise quietly sever the sharing every time someone reorders a playlist.

### Route -> service mapping (`server/index.js` -> `server/playlistService.js`)

- `POST /api/playlists/:id/duplicate?mode=buggy|fixed` and `POST /api/playlists/:id/generate-duplicates` (body `{count, mode}`) both call into the buggy/fixed pair above. `generate-duplicates` is the "scale" finale — spawns many duplicates from one template to show corruption fan out.
- `PUT /api/playlists/:id/tracks/:trackId/title` (body `{title}`) → `renameTrack` — mutates the track object's `.title` in place. **This is the actual on-stage corruption trigger.**
- `PUT /api/playlists/:id/tracks` (body `{tracks}`) → `setPlaylistTracks` — drag-and-drop reorder.
- `DELETE /api/playlists/:id/tracks/:trackId` → `deleteTrackFromPlaylist` — array-level removal only, intentionally does not propagate.

### Frontend data flow (`client/src/`)

`App.jsx` holds all state (`playlists`, `mode`, `scalePlaylistIds`) and is the only place that calls `fetch`; every mutation handler re-fetches the full playlist list afterward rather than patching local state, since re-fetch is what proves (or disproves) cross-playlist corruption. `App.jsx` also computes `sharedTrackIds` (any track id appearing in more than one loaded playlist) and only surfaces that highlighting while `mode === "buggy"` — fixed-mode duplicates keep the same track ids too, just not the same object references, so highlighting them in fixed mode would send a false signal.

Playlists created via `generate-duplicates` are tracked separately (`scalePlaylistIds`) and rendered in `ScaleDemoPanel`'s compact badge grid instead of as full cards in `PlaylistBoard`, so generating 100 duplicates doesn't blow up the main board.

`PlaylistCard.jsx` makes a track's title double-click-to-edit (this is what calls the rename route); the delete `×` button and `@hello-pangea/dnd` drag handle live on the same row.

## Guardrails (carried over from the original design spec)

- No TypeScript, no linter config, no CI. Plain JS, `"type": "module"` everywhere, ESM `import`/`export` only.
- No ORM/database (`lowdb`, `better-sqlite3`, Prisma, Mongoose, etc.) — the flat `data/playlists.json` file plus the in-memory cache in `db.js` *is* the persistence layer, deliberately.
- No state management library, no CSS framework, no React Router — plain `useState`/`useEffect` and a single `App.css`.
- Track objects stay denormalized (embedded directly in each playlist's `tracks` array). Do not normalize into a separate collection with foreign keys — that would make the bug impossible to represent.
- Keep both `duplicatePlaylistBuggy` and `duplicatePlaylistFixed` — never delete the buggy path once the fix exists.
