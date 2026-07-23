import { duplicatePlaylistBuggy, duplicatePlaylistFixed, renameTrack } from "./playlistService.js";

function makeTemplatePlaylist() {
  return {
    id: "pl_template",
    name: "Road Trip Mix",
    ownerName: "Template",
    tracks: [
      { id: "trk_001", title: "Life in Technicolor", artist: "Coldplay", durationSeconds: 181 },
      { id: "trk_002", title: "Electric Feel", artist: "MGMT", durationSeconds: 229 }
    ]
  };
}

test("duplicatePlaylistBuggy: mutating a track in the duplicate corrupts the original", () => {
  const originalPlaylist = makeTemplatePlaylist();
  const duplicatedPlaylist = duplicatePlaylistBuggy(originalPlaylist, "Alice");

  duplicatedPlaylist.tracks[0].title = "Renamed By Alice";

  // This proves the two playlists are pointing at the same track object —
  // that's the bug.
  expect(originalPlaylist.tracks[0].title).toBe("Renamed By Alice");
});

test("duplicatePlaylistBuggy: the tracks array is new, but its elements are shared", () => {
  const originalPlaylist = makeTemplatePlaylist();
  const duplicatedPlaylist = duplicatePlaylistBuggy(originalPlaylist, "Alice");

  duplicatedPlaylist.tracks.splice(0, 1);

  // This proves the ARRAY itself was copied — deleting from one doesn't
  // change the other's length.
  expect(originalPlaylist.tracks.length).toBe(2);
  // But this proves a remaining track is still the exact same object —
  // only the array was copied, not what's inside it.
  expect(duplicatedPlaylist.tracks[0]).toBe(originalPlaylist.tracks[1]);
});

test("duplicatePlaylistFixed: mutating a track in the duplicate leaves the original untouched", () => {
  const originalPlaylist = makeTemplatePlaylist();
  const duplicatedPlaylist = duplicatePlaylistFixed(originalPlaylist, "Alice");

  duplicatedPlaylist.tracks[0].title = "Renamed By Alice";

  // This proves the duplicate's track is a different object — changing it
  // has no effect on the original. That's the fix.
  expect(originalPlaylist.tracks[0].title).toBe("Life in Technicolor");
});

test("renameTrack: renaming a track on a buggy duplicate corrupts the original", () => {
  const originalPlaylist = makeTemplatePlaylist();
  const duplicatedPlaylist = duplicatePlaylistBuggy(originalPlaylist, "Alice");

  renameTrack(duplicatedPlaylist, "trk_001", "Renamed By Alice");

  // Same proof as the first test, but through the actual mutation the
  // live demo uses on stage: editing a track's title.
  expect(originalPlaylist.tracks[0].title).toBe("Renamed By Alice");
});

test("duplicatePlaylistFixed: no track object is shared between original and duplicate", () => {
  const originalPlaylist = makeTemplatePlaylist();
  const duplicatedPlaylist = duplicatePlaylistFixed(originalPlaylist, "Alice");

  // This proves every track was rebuilt as a brand new object — full
  // reference independence between the two playlists.
  for (const duplicatedTrack of duplicatedPlaylist.tracks) {
    for (const originalTrack of originalPlaylist.tracks) {
      expect(duplicatedTrack).not.toBe(originalTrack);
    }
  }
});
