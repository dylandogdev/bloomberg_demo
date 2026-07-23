import { useEffect, useState } from "react";
import PlaylistBoard from "./components/PlaylistBoard.jsx";
import ScaleDemoPanel from "./components/ScaleDemoPanel.jsx";

export default function App() {
  const [playlists, setPlaylists] = useState([]);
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
    await fetch(`/api/playlists/${playlistId}/duplicate`, {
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
      body: JSON.stringify({ count })
    });
    const newPlaylists = await response.json();
    setScalePlaylistIds(new Set(newPlaylists.map((playlist) => playlist.id)));
    await fetchPlaylists();
  }

  const boardPlaylists = playlists.filter((playlist) => !scalePlaylistIds.has(playlist.id));
  const scalePlaylists = playlists.filter((playlist) => scalePlaylistIds.has(playlist.id));
  const templatePlaylist = playlists.length > 0 ? playlists[0] : null;

  return (
    <div className="app">
      <header className="app-header">
        <h1>Mixtape Copy Bug Demo</h1>
      </header>

      <ScaleDemoPanel
        templatePlaylist={templatePlaylist}
        scalePlaylists={scalePlaylists}
        onGenerate={handleGenerate}
      />

      <PlaylistBoard
        playlists={boardPlaylists}
        onDuplicate={handleDuplicate}
        onDeleteTrack={handleDeleteTrack}
        onRenameTrack={handleRenameTrack}
        onReorder={handleReorder}
      />
    </div>
  );
}
