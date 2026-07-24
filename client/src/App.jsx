import { useEffect, useState } from "react";
import PlaylistBoard from "./components/PlaylistBoard.jsx";

export default function App() {
  const [playlists, setPlaylists] = useState([]);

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

  async function handleRenameArtist(playlistId, trackId, newArtist) {
    await fetch(`/api/playlists/${playlistId}/tracks/${trackId}/artist`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ artist: newArtist })
    });
    await fetchPlaylists();
  }

  async function handleRenamePlaylist(playlistId, newName) {
    await fetch(`/api/playlists/${playlistId}/name`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newName })
    });
    await fetchPlaylists();
  }

  async function handleAddTrack(playlistId, title, artist, durationSeconds) {
    await fetch(`/api/playlists/${playlistId}/tracks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, artist, durationSeconds })
    });
    await fetchPlaylists();
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>Mixtape Copy Bug Demo</h1>
      </header>

      <PlaylistBoard
        playlists={playlists}
        onDuplicate={handleDuplicate}
        onDeleteTrack={handleDeleteTrack}
        onRenameTrack={handleRenameTrack}
        onRenameArtist={handleRenameArtist}
        onRenamePlaylist={handleRenamePlaylist}
        onAddTrack={handleAddTrack}
        onReorder={handleReorder}
      />
    </div>
  );
}
