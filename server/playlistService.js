import crypto from "crypto";
import { readPlaylists, writePlaylists } from "./db.js";

export function generateId(prefix) {
  const randomSuffix = crypto.randomUUID().slice(0, 8);
  return `${prefix}_${randomSuffix}`;
}

export function findPlaylistById(playlists, playlistId) {
  return playlists.find((playlist) => playlist.id === playlistId);
}

// BUG #1 — HINT: this only copies the *array*. Look closely at what ends
// up inside each slot of that new array — is it really independent from
// the original, or still pointing at the same thing? The two failing
// tests in playlistService.test.js pin down exactly what "independent"
// should mean here.
export function duplicatePlaylist(originalPlaylist, ownerName) {
  return {
    id: generateId("pl"),
    name: originalPlaylist.name,
    ownerName,
    tracks: [...originalPlaylist.tracks] // shallow copy of the array only
  };
}

export function createPlaylist(name, ownerName, tracks) {
  const playlists = readPlaylists();
  const newPlaylist = {
    id: generateId("pl"),
    name,
    ownerName,
    tracks
  };
  playlists.push(newPlaylist);
  writePlaylists(playlists);
  return newPlaylist;
}

export function duplicatePlaylistById(originalPlaylistId, ownerName) {
  const playlists = readPlaylists();
  const originalPlaylist = findPlaylistById(playlists, originalPlaylistId);
  if (!originalPlaylist) {
    throw new Error(`Playlist not found: ${originalPlaylistId}`);
  }

  const duplicatedPlaylist = duplicatePlaylist(originalPlaylist, ownerName);

  playlists.push(duplicatedPlaylist);
  writePlaylists(playlists);
  return duplicatedPlaylist;
}

// BUG #2 — HINT: `clonedTracks` is built once, above the loop, "so we're
// not redoing the same work for every friend." Every duplicate pushed
// below gets handed that same value. Is "built once and reused" the same
// thing as "each duplicate gets its own"? Try comparing the `tracks`
// property across a couple of the returned duplicates — and note that
// this bug is independent of duplicatePlaylist above; even a correct
// duplicatePlaylist wouldn't save you here, since this function doesn't
// call it.
export function generateDuplicateBatch(originalPlaylist, count) {
  const clonedTracks = originalPlaylist.tracks.map((track) => ({ ...track }));

  const newPlaylists = [];
  for (let i = 1; i <= count; i++) {
    newPlaylists.push({
      id: generateId("pl"),
      name: originalPlaylist.name,
      ownerName: `Friend ${i}`,
      tracks: clonedTracks
    });
  }
  return newPlaylists;
}

export function generateDuplicates(originalPlaylistId, count) {
  const playlists = readPlaylists();
  const originalPlaylist = findPlaylistById(playlists, originalPlaylistId);
  if (!originalPlaylist) {
    throw new Error(`Playlist not found: ${originalPlaylistId}`);
  }

  const newPlaylists = generateDuplicateBatch(originalPlaylist, count);

  const updatedPlaylists = [...playlists, ...newPlaylists];
  writePlaylists(updatedPlaylists);
  return newPlaylists;
}

// Mutates the track object's own field in place. If the duplicate still
// shares this exact object with another playlist, that playlist's
// matching track changes too — this is how Bug #1's corruption actually
// becomes visible (the two failing tests above already prove it exists).
export function renameTrack(playlist, trackId, newTitle) {
  const track = playlist.tracks.find((candidateTrack) => candidateTrack.id === trackId);
  if (!track) {
    throw new Error(`Track not found: ${trackId}`);
  }
  track.title = newTitle;
  return playlist;
}

export function renameTrackInPlaylist(playlistId, trackId, newTitle) {
  const playlists = readPlaylists();
  const playlist = findPlaylistById(playlists, playlistId);
  if (!playlist) {
    throw new Error(`Playlist not found: ${playlistId}`);
  }
  renameTrack(playlist, trackId, newTitle);
  writePlaylists(playlists);
  return playlist;
}

export function setPlaylistTracks(playlistId, reorderedTracks) {
  const playlists = readPlaylists();
  const playlist = findPlaylistById(playlists, playlistId);
  if (!playlist) {
    throw new Error(`Playlist not found: ${playlistId}`);
  }

  // reorderedTracks came from the client as plain JSON, so its objects are
  // brand new — never the same instances a duplicate might still be
  // sharing. Reorder the SERVER's existing track objects instead of
  // replacing them, so a reorder can't accidentally erase the sharing.
  const existingTracksById = new Map(playlist.tracks.map((track) => [track.id, track]));
  playlist.tracks = reorderedTracks.map((track) => existingTracksById.get(track.id));

  writePlaylists(playlists);
  return playlist;
}

export function deleteTrackFromPlaylist(playlistId, trackId) {
  const playlists = readPlaylists();
  const playlist = findPlaylistById(playlists, playlistId);
  if (!playlist) {
    throw new Error(`Playlist not found: ${playlistId}`);
  }

  playlist.tracks = playlist.tracks.filter((track) => track.id !== trackId);
  writePlaylists(playlists);
  return playlist;
}
