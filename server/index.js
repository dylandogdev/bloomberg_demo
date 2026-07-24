import express from "express";
import { readPlaylists } from "./db.js";
import {
  createPlaylist,
  duplicatePlaylistById,
  generateDuplicates,
  setPlaylistTracks,
  deleteTrackFromPlaylist,
  renameTrackInPlaylist,
  renameTrackArtistInPlaylist,
  renamePlaylist,
  addTrackToPlaylist,
  findPlaylistById
} from "./playlistService.js";

const app = express();
const PORT = 3001;

app.use(express.json());

app.get("/api/playlists", (req, res) => {
  const playlists = readPlaylists();
  res.json(playlists);
});

app.get("/api/playlists/:id", (req, res) => {
  const playlists = readPlaylists();
  const playlist = findPlaylistById(playlists, req.params.id);
  if (!playlist) {
    return res.status(404).json({ error: "Playlist not found" });
  }
  res.json(playlist);
});

app.post("/api/playlists", (req, res) => {
  try {
    const { name, ownerName, tracks } = req.body;
    const newPlaylist = createPlaylist(name, ownerName, tracks || []);
    res.status(201).json(newPlaylist);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// The core demo endpoint.
app.post("/api/playlists/:id/duplicate", (req, res) => {
  try {
    const { ownerName } = req.body;
    const duplicatedPlaylist = duplicatePlaylistById(req.params.id, ownerName);
    res.status(201).json(duplicatedPlaylist);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.put("/api/playlists/:id/tracks", (req, res) => {
  try {
    const { tracks } = req.body;
    const updatedPlaylist = setPlaylistTracks(req.params.id, tracks);
    res.json(updatedPlaylist);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// The on-stage corruption trigger: renaming a track mutates the shared
// track object's own field in place, which is what actually propagates
// across playlists that still hold the same object reference.
app.put("/api/playlists/:id/tracks/:trackId/title", (req, res) => {
  try {
    const { title } = req.body;
    const updatedPlaylist = renameTrackInPlaylist(req.params.id, req.params.trackId, title);
    res.json(updatedPlaylist);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.put("/api/playlists/:id/tracks/:trackId/artist", (req, res) => {
  try {
    const { artist } = req.body;
    const updatedPlaylist = renameTrackArtistInPlaylist(req.params.id, req.params.trackId, artist);
    res.json(updatedPlaylist);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.put("/api/playlists/:id/name", (req, res) => {
  try {
    const { name } = req.body;
    const updatedPlaylist = renamePlaylist(req.params.id, name);
    res.json(updatedPlaylist);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post("/api/playlists/:id/tracks", (req, res) => {
  try {
    const { title, artist, durationSeconds } = req.body;
    const updatedPlaylist = addTrackToPlaylist(req.params.id, title, artist, durationSeconds);
    res.status(201).json(updatedPlaylist);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.delete("/api/playlists/:id/tracks/:trackId", (req, res) => {
  try {
    const updatedPlaylist = deleteTrackFromPlaylist(req.params.id, req.params.trackId);
    res.json(updatedPlaylist);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// The scale endpoint — generates many duplicates at once so the
// corruption's blast radius is visible across a whole grid.
app.post("/api/playlists/:id/generate-duplicates", (req, res) => {
  try {
    const { count } = req.body;
    const newPlaylists = generateDuplicates(req.params.id, count);
    res.status(201).json(newPlaylists);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Mixtape demo server listening on http://localhost:${PORT}`);
});
