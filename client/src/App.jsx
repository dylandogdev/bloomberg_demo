import { useEffect, useMemo, useState } from "react";
import ModeToggle from "./components/ModeToggle.jsx";
import PlaylistBoard from "./components/PlaylistBoard.jsx";
import ScaleDemoPanel from "./components/ScaleDemoPanel.jsx";

function findSharedTrackIds(playlists) {
  // Compare track ids across every loaded playlist. Any id that shows up
  // more than once is a candidate for being a shared object reference.
  const idCounts = new Map();
  for (const playlist of playlists) {
    for (const track of playlist.tracks) {
      idCounts.set(track.id, (idCounts.get(track.id) || 0) + 1);
    }
  }

  const sharedTrackIds = new Set();
  for (const [trackId, count] of idCounts) {
    if (count > 1) {
      sharedTrackIds.add(trackId);
    }
  }
  return sharedTrackIds;
}

export default function App() {
  const [playlists, setPlaylists] = useState([]);
  const [mode, setMode] = useState("buggy");
  const [scalePlaylistIds, setScalePlaylistIds] = useState(new Set());

  async function fetchPlaylists() {
    const response = await fetch("/api/playlists");
    const fetchedPlaylists = await response.json();
    setPlaylists(fetchedPlaylists);
  }

  useEffect(() => {
    fetchPlaylists();
  }, []);

  async function handleDuplicate(playlistId, ownerName) {
    await fetch(`/api/playlists/${playlistId}/duplicate?mode=${mode}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ownerName })
    });
    await fetchPlaylists();
  }

  async function handleReorder(playlistId, reorderedTracks) {
    await fetch(`/api/playlists/${playlistId}/tracks`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tracks: reorderedTracks })
    });
    await fetchPlaylists();
  }

  async function handleDeleteTrack(playlistId, trackId) {
    await fetch(`/api/playlists/${playlistId}/tracks/${trackId}`, {
      method: "DELETE"
    });
    await fetchPlaylists();
  }

  async function handleRenameTrack(playlistId, trackId, newTitle) {
    await fetch(`/api/playlists/${playlistId}/tracks/${trackId}/title`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: newTitle })
    });
    await fetchPlaylists();
  }

  async function handleGenerate(templatePlaylistId, count) {
    const response = await fetch(`/api/playlists/${templatePlaylistId}/generate-duplicates`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ count, mode })
    });
    const newPlaylists = await response.json();
    setScalePlaylistIds(new Set(newPlaylists.map((playlist) => playlist.id)));
    await fetchPlaylists();
  }

  const boardPlaylists = playlists.filter((playlist) => !scalePlaylistIds.has(playlist.id));
  const scalePlaylists = playlists.filter((playlist) => scalePlaylistIds.has(playlist.id));
  const templatePlaylist = playlists.length > 0 ? playlists[0] : null;

  // Only surface the "shared reference" visualization while in buggy mode —
  // fixed-mode duplicates keep the same track ids too, but they no longer
  // share object references, so highlighting them would send the wrong signal.
  const sharedTrackIds = useMemo(() => {
    return mode === "buggy" ? findSharedTrackIds(playlists) : new Set();
  }, [playlists, mode]);

  return (
    <div className="app">
      <header className="app-header">
        <h1>Mixtape Copy Bug Demo</h1>
        <ModeToggle mode={mode} onModeChange={setMode} />
      </header>

      <ScaleDemoPanel
        templatePlaylist={templatePlaylist}
        scalePlaylists={scalePlaylists}
        sharedTrackIds={sharedTrackIds}
        onGenerate={handleGenerate}
      />

      <PlaylistBoard
        playlists={boardPlaylists}
        sharedTrackIds={sharedTrackIds}
        onDuplicate={handleDuplicate}
        onDeleteTrack={handleDeleteTrack}
        onRenameTrack={handleRenameTrack}
        onReorder={handleReorder}
      />
    </div>
  );
}
