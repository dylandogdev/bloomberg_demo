import { duplicatePlaylist, renameTrack } from "./playlistService.js";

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
