import type { SpotifyTrack } from "../lib/types";

function formatDuration(ms: number) {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function TrackList({
  tracks,
  currentTrackId,
  isPlaying,
  onSelect,
}: {
  tracks: SpotifyTrack[];
  currentTrackId: string | null;
  isPlaying: boolean;
  onSelect: (track: SpotifyTrack) => void;
}) {
  if (tracks.length === 0) {
    return <p className="empty">Nenhum resultado ainda. Busque algo acima.</p>;
  }

  return (
    <ul className="track-list">
      {tracks.map((track) => {
        const isCurrent = track.id === currentTrackId;
        const cover = track.album.images[track.album.images.length - 1] || track.album.images[0];
        return (
          <li
            key={track.id}
            className={`track-row ${isCurrent ? "active" : ""}`}
            onClick={() => onSelect(track)}
          >
            {cover ? (
              <img src={cover.url} alt={track.album.name} className="track-cover" />
            ) : (
              <div className="track-cover track-cover-placeholder" />
            )}
            <div className="track-info">
              <span className="track-name">{track.name}</span>
              <span className="track-artist">{track.artists.map((a) => a.name).join(", ")}</span>
            </div>
            {!track.preview_url && <span className="no-preview">sem prévia</span>}
            <span className="track-duration">{formatDuration(track.duration_ms)}</span>
            <span className="track-play-icon">{isCurrent && isPlaying ? "⏸" : "▶"}</span>
          </li>
        );
      })}
    </ul>
  );
}
