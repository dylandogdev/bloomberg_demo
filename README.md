# Mixtape Copy Bug Lab — Student Guide

This is a small mixtape/playlist manager with **two intentional bugs**,
both about the same underlying idea: the difference between copying a
*reference* to something and copying the *thing itself* (mutability vs.
immutability). You saw a version of this live in the talk — this repo is
yours to poke at afterward, at your own pace.

There's no "fixed" branch to peek at and no answer key checked in
anywhere in this repo's history. You fix it by reading the code, reading
the failing tests, and reasoning about what a copy actually copies.

## What you'll need

- Node.js (18+ is safe; anything reasonably recent works)
- A terminal
- An editor — [VS Code](#optional-set-up-vs-code--claude-code-like-in-the-talk) is what was used in the talk, but any editor is fine

## Install

```bash
cd server && npm install
cd ../client && npm install
```

## Run it

You need **two terminals**, one per package — both need to stay running.

**Terminal 1 — backend:**
```bash
cd server
npm run dev
```
Starts the API on `http://localhost:3001` and restarts automatically
whenever you save a file (`node --watch`).

**Terminal 2 — frontend:**
```bash
cd client
npm run dev
```
Starts the UI on `http://localhost:5173`. The dev server proxies
`/api/*` requests to the backend, so both need to be running for the app
to actually work.

Open **http://localhost:5173** in a browser once both are up.

## The app, briefly

It's a mixtape manager. There's one seeded playlist ("Road Trip Mix").
You can:
- **Duplicate for a friend** — makes a copy of a playlist under a new owner name.
- Double-click a track title to **rename** it.
- **Drag to reorder** tracks, or click **×** to delete one.
- Use the **Generate duplicates** panel to stamp out many copies at once (the "at scale" panel at the top).

Every action re-fetches the full playlist list from the server afterward
— that's deliberate, and it's how the bugs below become visible: if
duplicating "really" gave you an independent copy, nothing you do to one
playlist should ever be visible in another.

## The bugs

Both bugs live in **`server/playlistService.js`**. Both are already
flagged with a `HINT` comment at the point where they happen — the
comments ask a question, they don't hand you the fix. There are also
failing Jest tests describing the exact behavior each bug violates; read
the test names and assertions, they're written to be diagnostic.

**Bug #1 — `duplicatePlaylist`.** Duplicate a playlist, then rename a
track *in the duplicate*. Watch the original playlist's card. Something
happens that shouldn't.

**Bug #2 — `generateDuplicateBatch`** (used by the "Generate duplicates"
panel). This one is a related idea but a genuinely different mechanism
from Bug #1 — fixing Bug #1 will not fix Bug #2, and vice versa. You
won't be able to see this one through the browser or even through
`curl`: every route that touches a playlist's tracks (delete, reorder)
builds a *new* array and reassigns it rather than mutating the existing
array in place, so the sharing never gets triggered through the API,
even though it's really there. The tests are the reliable way to see
this bug — they mutate the returned data directly (the same way, e.g.,
`Array.prototype.splice` would), which is exactly the scenario the array
sharing bites you on.

You do not need to know JavaScript arcana to find these — you need to
ask, for each line that builds a "copy," *what exactly does this line
copy, and what does it leave shared?*

## Running the tests

From `server/`:

```bash
npm test
```

Right now you should see **2 passing, 4 failing**. That's the starting
state — two bugs, two tests each proving the bug exists, plus two
sanity-check tests that already pass (duplicating "mostly" works; these
are narrow, specific bugs, not everything-is-broken bugs).

Run a single test by name (handy while you're focused on one bug):

```bash
npx jest -t "no track object"
```

When both bugs are fixed, all **6** tests should pass. That's your
signal you're done — not "the UI looks right," the test suite.

## Trying your fix in the browser

Fixing the code only stops *future* duplicates from sharing data — it
does **not** retroactively repair playlists you already corrupted and
that got written to `server/data/playlists.json` while you were
exploring the bug. Before demoing your fix to yourself in the browser:

```bash
# stop the server (Ctrl+C in its terminal), then:
cd server
npm run reset-data   # restores data/playlists.json to its clean seed state
npm run dev          # restart with clean data loaded
```

Then refresh the browser, make a fresh duplicate, and confirm renaming,
reordering, and deleting in the copy no longer touches the original.

## Troubleshooting, if you're stuck

Work roughly in this order:

1. **Read the failing test's assertion, not just its name.** Jest prints
   what it expected vs. what it got. For an object-identity bug like
   these, that diff often looks confusingly "equal" — because the two
   objects being compared for `.not.toBe()` really do have identical
   *contents*. That's the whole point: `toBe` checks whether it's the
   *same object in memory*, not whether the contents match. Two separate
   objects can have equal content and still fail a `.not.toBe()` check
   for the opposite reason you'd expect.
2. **Find the exact line that's supposed to produce a "copy."** For each
   one, ask: does this copy the container (array/object), the contents,
   both, or neither? `[...array]` and `{...object}` only copy one level
   deep — whatever's nested inside stays shared.
3. **Use `===` (or Jest's `toBe`) yourself** to check your assumptions
   while you work — a quick `console.log(a === b)` comparing two things
   you *think* are independent copies will tell you immediately whether
   they are.
4. **Re-read the `HINT` comment above each bug** in
   `server/playlistService.js` — it's phrased as a question on purpose.
5. Still stuck? See the Claude Code prompts below — lean on them for a
   nudge, not a fix.

## Optional: set up VS Code + Claude Code, like in the talk

This is completely optional, but if you want to work the way the
presenter did:

1. Install [VS Code](https://code.visualstudio.com/).
2. Install [Claude Code](https://claude.com/claude-code) — the CLI:
   ```bash
   npm install -g @anthropic-ai/claude-code
   ```
3. From this project's root directory, run:
   ```bash
   claude
   ```
   and follow the prompt to log in with your Claude.ai or Anthropic
   Console account.
4. Running `claude` from VS Code's integrated terminal lets it offer to
   install a companion VS Code extension, which gives you inline diffs
   and file context as you work. You can also search "Claude Code"
   directly in the VS Code Extensions panel.
5. Full setup and usage docs: [docs.claude.com](https://docs.claude.com).

### Prompts to try if you get stuck

The most useful thing Claude Code can do for this lab is **explain,
not fix** — you'll get more out of the exercise, and out of any
follow-up discussion about it, if you understand *why* each bug
happens rather than pasting in a working diff. Try prompts like:

- "I'm looking at `duplicatePlaylist` in `server/playlistService.js`.
  Without changing any code, can you explain what the spread operator
  `[...array]` actually copies, and what it doesn't?"
- "The test '`no track object should be shared between original and
  duplicate`' is failing — can you explain what this test is checking
  and why, without writing the fix for me?"
- "Can you explain the difference between reference equality and value
  equality in JavaScript, using two objects from this codebase as the
  example?"
- "I think I understand Bug #1 now. Without telling me the fix for Bug
  #2, can you tell me whether it's the same underlying mistake or a
  different one?"
- "Here's the change I made to fix Bug #1 (paste your diff). Can you
  review it and tell me whether it actually fixes the underlying
  problem, or just happens to make the test pass?"

If you ask it to just fix the bug outright, it will probably decline
and point you back here — that's intentional, not a bug in the AI.
