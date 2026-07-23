import { duplicatePlaylist, renameTrack, generateDuplicateBatch } from "./playlistService.js";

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

test("duplicatePlaylist: assigns a new id and the given owner name", () => {
  const originalPlaylist = makeTemplatePlaylist();
  const duplicatedPlaylist = duplicatePlaylist(originalPlaylist, "Alice");

  expect(duplicatedPlaylist.id).not.toBe(originalPlaylist.id);
  expect(duplicatedPlaylist.ownerName).toBe("Alice");
  expect(duplicatedPlaylist.name).toBe(originalPlaylist.name);
});

test("duplicatePlaylist: renaming a track in the duplicate must not change the original", () => {
  const originalPlaylist = makeTemplatePlaylist();
  const duplicatedPlaylist = duplicatePlaylist(originalPlaylist, "Alice");

  renameTrack(duplicatedPlaylist, "trk_001", "Renamed By Alice");

  // If this fails, the duplicate's track and the original's track are the
  // exact same object in memory — mutating one mutates both.
  expect(originalPlaylist.tracks[0].title).toBe("Life in Technicolor");
});

test("duplicatePlaylist: no track object should be shared between original and duplicate", () => {
  const originalPlaylist = makeTemplatePlaylist();
  const duplicatedPlaylist = duplicatePlaylist(originalPlaylist, "Alice");

  // Every track in the duplicate should be its own object, not a
  // reference back into the original playlist's tracks.
  for (const duplicatedTrack of duplicatedPlaylist.tracks) {
    for (const originalTrack of originalPlaylist.tracks) {
      expect(duplicatedTrack).not.toBe(originalTrack);
    }
  }
});

test("generateDuplicateBatch: creates the requested number of duplicates with sequential owner names", () => {
  const originalPlaylist = makeTemplatePlaylist();
  const duplicates = generateDuplicateBatch(originalPlaylist, 3);

  expect(duplicates.length).toBe(3);
  expect(duplicates.map((playlist) => playlist.ownerName)).toEqual(["Friend 1", "Friend 2", "Friend 3"]);
});

test("generateDuplicateBatch: each duplicate must have its own independent tracks array", () => {
  const originalPlaylist = makeTemplatePlaylist();
  const duplicates = generateDuplicateBatch(originalPlaylist, 3);

  // If this fails, every duplicate's `tracks` is literally the same array
  // instance — not just the same track objects, the same array.
  for (let i = 0; i < duplicates.length; i++) {
    for (let j = i + 1; j < duplicates.length; j++) {
      expect(duplicates[i].tracks).not.toBe(duplicates[j].tracks);
    }
  }
});

test("generateDuplicateBatch: removing a track from one duplicate must not affect another", () => {
  const originalPlaylist = makeTemplatePlaylist();
  const duplicates = generateDuplicateBatch(originalPlaylist, 2);

  duplicates[0].tracks.splice(0, 1);

  // If this fails, deleting from one "friend's" copy deleted from every
  // other friend's copy too, because they all share one array.
  expect(duplicates[1].tracks.length).toBe(originalPlaylist.tracks.length);
});
