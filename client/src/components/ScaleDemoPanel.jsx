import { useState } from "react";

export default function ScaleDemoPanel({ templatePlaylist, scalePlaylists, sharedTrackIds, onGenerate }) {
  const [duplicateCount, setDuplicateCount] = useState(100);

  function handleGenerateClick() {
    if (templatePlaylist) {
      onGenerate(templatePlaylist.id, Number(duplicateCount));
    }
  }

  return (
    <div className="scale-demo-panel">
      <div className="scale-demo-form">
        <label htmlFor="duplicate-count">Generate</label>
        <input
          id="duplicate-count"
          type="number"
          min="1"
          value={duplicateCount}
          onChange={(event) => setDuplicateCount(event.target.value)}
        />
        <span>duplicates</span>
        <button onClick={handleGenerateClick} disabled={!templatePlaylist}>
          Generate duplicates
        </button>
      </div>

      {scalePlaylists.length > 0 && (
        <div className="scale-demo-grid">
          {scalePlaylists.map((playlist) => {
            const firstTrack = playlist.tracks[0];
            const isSharedTrack = firstTrack && sharedTrackIds.has(firstTrack.id);
            const badgeClassName = isSharedTrack ? "scale-badge scale-badge-shared" : "scale-badge";

            return (
              <div key={playlist.id} className={badgeClassName}>
                <div className="scale-badge-owner">{playlist.ownerName}</div>
                <div className="scale-badge-track">{firstTrack ? firstTrack.title : "(no tracks)"}</div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
