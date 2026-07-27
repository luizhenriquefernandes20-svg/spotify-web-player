import type { SpotifyTrack } from "../lib/types";

export function Player({
  track,
  isPlaying,
  mode,
  onTogglePlay,
}: {
  track: SpotifyTrack | null;
  isPlaying: boolean;
  mode: "sdk" | "preview" | null;
  onTogglePlay: () => void;
}) {
  if (!track) return null;

  const cover = track.album.images[track.album.images.length - 1] || track.album.images[0];

  return (
    <div className="player-bar">
      {cover ? <img src={cover.url} alt={track.album.name} className="player-cover" /> : null}
      <div className="player-info">
        <span className="player-track-name">{track.name}</span>
        <span className="player-artist">{track.artists.map((a) => a.name).join(", ")}</span>
      </div>
      <button className="player-toggle" onClick={onTogglePlay}>
        {isPlaying ? "⏸ Pausar" : "▶ Tocar"}
      </button>
      <span className="player-mode">
        {mode === "sdk" ? "Reprodução completa" : "Prévia de 30s"}
      </span>
    </div>
  );
}
