import { DragDropContext } from "@hello-pangea/dnd";
import PlaylistCard from "./PlaylistCard.jsx";

export default function PlaylistBoard({
  playlists,
  onDuplicate,
  onDeleteTrack,
  onRenameTrack,
  onRenameArtist,
  onRenamePlaylist,
  onAddTrack,
  onReorder
}) {
  function handleDragEnd(result) {
    const { source, destination } = result;

    // No drop target, or dropped back in the same spot.
    if (!destination) {
      return;
    }
    if (source.droppableId === destination.droppableId && source.index === destination.index) {
      return;
    }
    // Reordering only happens within a single playlist's own track list.
    if (source.droppableId !== destination.droppableId) {
      return;
    }

    const playlist = playlists.find((candidatePlaylist) => candidatePlaylist.id === source.droppableId);
    if (!playlist) {
      return;
    }

    const reorderedTracks = [...playlist.tracks];
    const [movedTrack] = reorderedTracks.splice(source.index, 1);
    reorderedTracks.splice(destination.index, 0, movedTrack);

    onReorder(playlist.id, reorderedTracks);
  }

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div className="playlist-board">
        {playlists.map((playlist, index) => (
          <PlaylistCard
            key={playlist.id}
            playlist={playlist}
            index={index}
            onDuplicate={onDuplicate}
            onDeleteTrack={onDeleteTrack}
            onRenameTrack={onRenameTrack}
            onRenameArtist={onRenameArtist}
            onRenamePlaylist={onRenamePlaylist}
            onAddTrack={onAddTrack}
          />
        ))}
      </div>
    </DragDropContext>
  );
}
