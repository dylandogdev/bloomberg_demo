import { useState } from "react";
import { Droppable, Draggable } from "@hello-pangea/dnd";

const AVATAR_COLORS = [
  "#ff3d81", // hot pink
  "#ffb400", // marigold
  "#00c2a8", // teal
  "#7b2ff7", // purple
  "#ff5e3a", // orange-red
  "#2dd4ff", // cyan
  "#c6ff00", // neon lime
  "#ff2e63" // magenta-red
];

function avatarColorForIndex(index) {
  return AVATAR_COLORS[index % AVATAR_COLORS.length];
}

function initialsForOwner(ownerName) {
  const words = ownerName.trim().split(/\s+/);
  const initials = words.slice(0, 2).map((word) => word[0]?.toUpperCase() ?? "");
  return initials.join("") || "?";
}

function formatDuration(durationSeconds) {
  const minutes = Math.floor(durationSeconds / 60);
  const seconds = durationSeconds % 60;
  const paddedSeconds = seconds < 10 ? `0${seconds}` : `${seconds}`;
  return `${minutes}:${paddedSeconds}`;
}

export default function PlaylistCard({
  playlist,
  index,
  onDuplicate,
  onDeleteTrack,
  onRenameTrack,
  onRenameArtist,
  onRenamePlaylist,
  onAddTrack
}) {
  const [editingField, setEditingField] = useState(null); // { trackId, field: "title" | "artist" }
  const [draftValue, setDraftValue] = useState("");
  const [isEditingName, setIsEditingName] = useState(false);
  const [draftName, setDraftName] = useState(playlist.name);

  const avatarColor = avatarColorForIndex(index);

  function handleDuplicateClick() {
    const friendName = window.prompt("Duplicate this mixtape for which friend?");
    if (friendName) {
      onDuplicate(playlist.id, friendName);
    }
  }

  function handleAddTrackClick() {
    const title = window.prompt("New track title?");
    if (!title) {
      return;
    }
    const artist = window.prompt("Artist?", "Unknown Artist") || "Unknown Artist";
    const durationInput = window.prompt("Duration in seconds?", "200");
    const durationSeconds = Number(durationInput) > 0 ? Number(durationInput) : 200;
    onAddTrack(playlist.id, title, artist, durationSeconds);
  }

  function startEditingField(track, field) {
    setEditingField({ trackId: track.id, field });
    setDraftValue(field === "title" ? track.title : track.artist);
  }

  function saveField() {
    if (!editingField) {
      return;
    }
    if (editingField.field === "title") {
      onRenameTrack(playlist.id, editingField.trackId, draftValue);
    } else {
      onRenameArtist(playlist.id, editingField.trackId, draftValue);
    }
    setEditingField(null);
  }

  function startEditingName() {
    setDraftName(playlist.name);
    setIsEditingName(true);
  }

  function saveName() {
    onRenamePlaylist(playlist.id, draftName);
    setIsEditingName(false);
  }

  return (
    <div className="playlist-card">
      <div
        className="playlist-avatar"
        style={{ background: avatarColor }}
        title={playlist.ownerName}
      >
        {initialsForOwner(playlist.ownerName)}
      </div>

      <div className="cassette-window">
        <div className="cassette-reel" />
        <div className="cassette-screws">
          <span className="cassette-screw" />
          <span className="cassette-screw" />
          <span className="cassette-screw" />
          <span className="cassette-screw" />
        </div>
        <div className="cassette-reel" />
      </div>

      <div className="cassette-label">
        {isEditingName ? (
          <input
            className="playlist-name-input"
            value={draftName}
            autoFocus
            onChange={(event) => setDraftName(event.target.value)}
            onBlur={saveName}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                saveName();
              } else if (event.key === "Escape") {
                setIsEditingName(false);
              }
            }}
          />
        ) : (
          <h2
            className="playlist-name"
            onDoubleClick={startEditingName}
            title="Double-click to rename"
          >
            {playlist.name}
          </h2>
        )}
        <div className="playlist-owner">Side A — {playlist.ownerName}</div>
      </div>

      <Droppable droppableId={playlist.id}>
        {(droppableProvided) => (
          <ul
            className="track-list"
            ref={droppableProvided.innerRef}
            {...droppableProvided.droppableProps}
          >
            {playlist.tracks.map((track, index) => {
              const isEditingTitle =
                editingField?.trackId === track.id && editingField.field === "title";
              const isEditingArtist =
                editingField?.trackId === track.id && editingField.field === "artist";

              return (
                <Draggable key={track.id} draggableId={`${playlist.id}-${track.id}`} index={index}>
                  {(draggableProvided) => (
                    <li
                      className="track-item"
                      ref={draggableProvided.innerRef}
                      {...draggableProvided.draggableProps}
                      {...draggableProvided.dragHandleProps}
                    >
                      <div className="track-info">
                        {isEditingTitle ? (
                          <input
                            className="track-title-input"
                            value={draftValue}
                            autoFocus
                            onChange={(event) => setDraftValue(event.target.value)}
                            onBlur={saveField}
                            onKeyDown={(event) => {
                              if (event.key === "Enter") {
                                saveField();
                              } else if (event.key === "Escape") {
                                setEditingField(null);
                              }
                            }}
                          />
                        ) : (
                          <span
                            className="track-title"
                            onDoubleClick={() => startEditingField(track, "title")}
                            title="Double-click to rename"
                          >
                            {track.title}
                          </span>
                        )}
                        {isEditingArtist ? (
                          <input
                            className="track-artist-input"
                            value={draftValue}
                            autoFocus
                            onChange={(event) => setDraftValue(event.target.value)}
                            onBlur={saveField}
                            onKeyDown={(event) => {
                              if (event.key === "Enter") {
                                saveField();
                              } else if (event.key === "Escape") {
                                setEditingField(null);
                              }
                            }}
                          />
                        ) : (
                          <span
                            className="track-artist"
                            onDoubleClick={() => startEditingField(track, "artist")}
                            title="Double-click to edit artist"
                          >
                            {track.artist}
                          </span>
                        )}
                      </div>
                      <span className="track-duration">{formatDuration(track.durationSeconds)}</span>
                      <button
                        className="track-delete-button"
                        onClick={() => onDeleteTrack(playlist.id, track.id)}
                        aria-label={`Remove ${track.title}`}
                      >
                        ×
                      </button>
                    </li>
                  )}
                </Draggable>
              );
            })}
            {droppableProvided.placeholder}
          </ul>
        )}
      </Droppable>

      <button className="add-track-button" onClick={handleAddTrackClick}>
        + Add track
      </button>

      <button className="duplicate-button" onClick={handleDuplicateClick}>
        Duplicate for a friend
      </button>
    </div>
  );
}
