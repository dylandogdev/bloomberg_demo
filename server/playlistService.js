import crypto from "crypto";
import { readPlaylists, writePlaylists } from "./db.js";

export function generateId(prefix) {
  const randomSuffix = crypto.randomUUID().slice(0, 8);
  return `${prefix}_${randomSuffix}`;
}

export function findPlaylistById(playlists, playlistId) {
  return playlists.find((playlist) => playlist.id === playlistId);
}

// BUG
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

export function generateDuplicates(originalPlaylistId, count) {
  const playlists = readPlaylists();
  const originalPlaylist = findPlaylistById(playlists, originalPlaylistId);
  if (!originalPlaylist) {
    throw new Error(`Playlist not found: ${originalPlaylistId}`);
  }

  const newPlaylists = [];
  for (let i = 1; i <= count; i++) {
    const ownerName = `Friend ${i}`;
    newPlaylists.push(duplicatePlaylist(originalPlaylist, ownerName));
  }

  const updatedPlaylists = [...playlists, ...newPlaylists];
  writePlaylists(updatedPlaylists);
  return newPlaylists;
}

// Mutates the track object's own field in place. If the duplicate still
// shares this exact object with another playlist, that playlist's
// matching track changes too — this is the on-stage trigger for the
// corruption the Jest tests above already prove.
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

// Mirrors renameTrack, but for the artist field. Kept as its own function
// (rather than folding into renameTrack) so the on-stage title-rename
// trigger stays exactly as-is.
export function renameTrackArtist(playlist, trackId, newArtist) {
  const track = playlist.tracks.find((candidateTrack) => candidateTrack.id === trackId);
  if (!track) {
    throw new Error(`Track not found: ${trackId}`);
  }
  track.artist = newArtist;
  return playlist;
}

export function renameTrackArtistInPlaylist(playlistId, trackId, newArtist) {
  const playlists = readPlaylists();
  const playlist = findPlaylistById(playlists, playlistId);
  if (!playlist) {
    throw new Error(`Playlist not found: ${playlistId}`);
  }
  renameTrackArtist(playlist, trackId, newArtist);
  writePlaylists(playlists);
  return playlist;
}

export function renamePlaylist(playlistId, newName) {
  const playlists = readPlaylists();
  const playlist = findPlaylistById(playlists, playlistId);
  if (!playlist) {
    throw new Error(`Playlist not found: ${playlistId}`);
  }
  playlist.name = newName;
  writePlaylists(playlists);
  return playlist;
}

export function addTrackToPlaylist(playlistId, title, artist, durationSeconds) {
  const playlists = readPlaylists();
  const playlist = findPlaylistById(playlists, playlistId);
  if (!playlist) {
    throw new Error(`Playlist not found: ${playlistId}`);
  }
  const newTrack = { id: generateId("trk"), title, artist, durationSeconds };
  playlist.tracks.push(newTrack);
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
