import { useState } from "react";
import { Droppable, Draggable } from "@hello-pangea/dnd";

function formatDuration(durationSeconds) {
  const minutes = Math.floor(durationSeconds / 60);
  const seconds = durationSeconds % 60;
  const paddedSeconds = seconds < 10 ? `0${seconds}` : `${seconds}`;
  return `${minutes}:${paddedSeconds}`;
}

export default function PlaylistCard({ playlist, sharedTrackIds, onDuplicate, onDeleteTrack, onRenameTrack }) {
  const [editingTrackId, setEditingTrackId] = useState(null);
  const [draftTitle, setDraftTitle] = useState("");

  function handleDuplicateClick() {
    const friendName = window.prompt("Duplicate this mixtape for which friend?");
    if (friendName) {
      onDuplicate(playlist.id, friendName);
    }
  }

  function startEditingTrack(track) {
    setEditingTrackId(track.id);
    setDraftTitle(track.title);
  }

  function saveTrackTitle(trackId) {
    onRenameTrack(playlist.id, trackId, draftTitle);
    setEditingTrackId(null);
  }

  return (
    <div className="playlist-card">
      <div className="playlist-card-header">
        <h2 className="playlist-name">{playlist.name}</h2>
        <div className="playlist-owner">{playlist.ownerName}</div>
      </div>

      <Droppable droppableId={playlist.id}>
        {(droppableProvided) => (
          <ul
            className="track-list"
            ref={droppableProvided.innerRef}
            {...droppableProvided.droppableProps}
          >
            {playlist.tracks.map((track, index) => {
              const isSharedTrack = sharedTrackIds.has(track.id);
              const trackClassName = isSharedTrack ? "track-item track-item-shared" : "track-item";
              const isEditingThisTrack = editingTrackId === track.id;

              return (
                <Draggable key={track.id} draggableId={`${playlist.id}-${track.id}`} index={index}>
                  {(draggableProvided) => (
                    <li
                      className={trackClassName}
                      ref={draggableProvided.innerRef}
                      {...draggableProvided.draggableProps}
                      {...draggableProvided.dragHandleProps}
                    >
                      {isEditingThisTrack ? (
                        <input
                          className="track-title-input"
                          value={draftTitle}
                          autoFocus
                          onChange={(event) => setDraftTitle(event.target.value)}
                          onBlur={() => saveTrackTitle(track.id)}
                          onKeyDown={(event) => {
                            if (event.key === "Enter") {
                              saveTrackTitle(track.id);
                            } else if (event.key === "Escape") {
                              setEditingTrackId(null);
                            }
                          }}
                        />
                      ) : (
                        <span
                          className="track-title"
                          onDoubleClick={() => startEditingTrack(track)}
                          title="Double-click to rename"
                        >
                          {track.title}
                        </span>
                      )}
                      <span className="track-artist">{track.artist}</span>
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

      <button className="duplicate-button" onClick={handleDuplicateClick}>
        Duplicate for a friend
      </button>
    </div>
  );
}
