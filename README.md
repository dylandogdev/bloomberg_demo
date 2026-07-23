# Mixtape Copy Bug Demo — Instructor Guide

A live-coding demo for a talk on mutability vs. immutability. The app ships with a real bug and two failing tests. On stage, you diagnose the failing tests, fix the bug yourself in front of the audience, rerun the tests to green, and show the app behaving correctly.

This branch has **no buggy/fixed toggle** — there's only one code path, and it's broken until you fix it.

## One-time setup

```bash
cd server && npm install
cd ../client && npm install
```

## Before you go on stage (rehearse this once)

1. In one terminal: `cd server && npm run dev` (starts the API on `http://localhost:3001`, auto-restarts on save).
2. In another terminal: `cd client && npm run dev` (starts the UI on `http://localhost:5173`).
3. Open `http://localhost:5173` in a browser.
4. In a third terminal, from `server/`, run `npm test`. Confirm you see **1 passing, 2 failing** tests. If all 3 pass, someone already fixed the bug — run `git checkout -- playlistService.js` to restore it.

---

## Part 1 — Show the bug

**In the browser:**

1. Click **"Duplicate for a friend"** on the "Road Trip Mix" card, enter a name (e.g. "Bob").
2. A second card appears with identical tracks.
3. Double-click any track title in **Bob's** card and type a new title, then press Enter.
4. Point at the **original "Road Trip Mix" card** — the same track title changed there too, even though you only edited Bob's copy.

This is the bug: duplicating didn't give Bob his own independent data.

**In the terminal, from `server/`:**

5. Run `npm test`.
6. Walk through the two failing tests with the audience:
   - `duplicatePlaylist: renaming a track in the duplicate must not change the original` — fails because it does.
   - `duplicatePlaylist: no track object should be shared between original and duplicate` — fails because tracks are shared.
   - Point out the third test (`assigns a new id and the given owner name`) passes — duplicating "mostly" works, this is a narrow, specific bug.

---

## Part 2 — Live-code the fix

**Do not paste in a fix — code it live.** Here's where to go and what's wrong, in plain terms:

1. Open `server/playlistService.js`.
2. Find the function `duplicatePlaylist` near the top of the file — it's the only function that builds a new playlist from an existing one.
3. Look at how it builds the new playlist's `tracks`. Ask the audience: what does copying an array actually copy? It copies the array itself — the list of slots — but each slot still holds the exact same object reference it held before. Nothing about copying the array touches what's *inside* each slot.
4. That's the whole bug: the new playlist gets its own array, but every track inside that array is still literally the same object in memory as the corresponding track in the original playlist. Mutating a track's field (like its title) through either playlist's array mutates the one shared object, so both playlists "see" the change.
5. The fix: instead of copying the array as-is, build a **new array where every individual track is also rebuilt as its own new object** — same field values, but a distinct object in memory. Once every track has its own copy, mutating a track through one playlist can never affect the other.
6. There's a well-known array method for "transform every element into something new and collect the results into a new array" — that's the tool for this job. Apply it to the tracks, and for each track, produce a new object carrying that track's same fields.
7. Save the file. `npm run dev` (via `node --watch`) will restart the server automatically.

---

## Part 3 — Prove the fix

**In the terminal, from `server/`:**

1. Run `npm test` again. All **3 tests** should now pass. If any still fail, re-read step 5 above — the most common miss is copying the array but forgetting to rebuild each element inside it.

**Reset the corrupted demo data before showing the UI again** — fixing the code stops *future* duplicates from sharing data, but it does not repair the "Road Trip Mix" / "Bob" data you already corrupted in Part 1, since that corruption was already written to disk:

2. Stop the server (`Ctrl+C` in its terminal).
3. `npm run reset-data` (restores `server/data/playlists.json` to its clean, un-corrupted state).
4. `npm run dev` again to restart with the clean data loaded.

**Back in the browser:**

5. Refresh `http://localhost:5173`. You should see only the original "Road Trip Mix" card.
6. Click **"Duplicate for a friend"** again, enter a new name (e.g. "Carol").
7. Double-click a track title in Carol's card, rename it, press Enter.
8. Point at the original card — **unchanged this time.** That's the fix, live.

**Optional finale — show it at scale:**

9. Use the "Generate duplicates" panel to spin up 100 copies of the template.
10. Rename a track in the template card. Every badge in the grid still shows the *old* title, since — post-fix — none of the 100 copies share a single object with the template anymore.

---

## Resetting between rehearsals or after the live demo

```bash
cd server
git checkout -- playlistService.js   # restores the bug for next time
npm run reset-data                    # restores clean seed data
```

Restart both dev servers after resetting.
