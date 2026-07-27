import { useEffect, useRef, useState } from "react";

import { LoginScreen } from "./components/LoginScreen";
import { Player } from "./components/Player";
import { SearchBar } from "./components/SearchBar";
import { TrackList } from "./components/TrackList";
import { useSpotifyPlayer } from "./hooks/useSpotifyPlayer";
import { getValidAccessToken, handleAuthCallback, isLoggedIn, logout } from "./lib/auth";
import { spotifyApi } from "./lib/spotifyApi";
import type { SpotifyTrack, SpotifyUser } from "./lib/types";
import "./App.css";

type PlaybackMode = "sdk" | "preview" | null;

export default function App() {
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [user, setUser] = useState<SpotifyUser | null>(null);
  const [tracks, setTracks] = useState<SpotifyTrack[]>([]);
  const [searching, setSearching] = useState(false);
  const [currentTrack, setCurrentTrack] = useState<SpotifyTrack | null>(null);
  const [playbackMode, setPlaybackMode] = useState<PlaybackMode>(null);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const isPremium = user?.product === "premium";
  const sdk = useSpotifyPlayer(authed && isPremium);

  // Trata o redirect de volta do Spotify (?code=...) e a checagem inicial de sessão.
  useEffect(() => {
    async function bootstrap() {
      const isCallback = window.location.pathname === "/callback";
      if (isCallback) {
        const code = new URLSearchParams(window.location.search).get("code");
        const errorParam = new URLSearchParams(window.location.search).get("error");
        if (errorParam) {
          setAuthError("Login cancelado ou negado.");
        } else if (code) {
          try {
            await handleAuthCallback(code);
          } catch (err) {
            setAuthError(err instanceof Error ? err.message : "Erro ao entrar com o Spotify.");
          }
        }
        window.history.replaceState({}, "", "/");
      }

      if (isLoggedIn()) {
        const token = await getValidAccessToken();
        if (token) {
          setAuthed(true);
          spotifyApi.me().then(setUser).catch(() => {});
        }
      }
      setReady(true);
    }
    bootstrap();
  }, []);

  async function handleSearch(query: string) {
    setSearching(true);
    try {
      const results = await spotifyApi.searchTracks(query);
      setTracks(results);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Erro ao buscar.");
    } finally {
      setSearching(false);
    }
  }

  async function playViaSdk(track: SpotifyTrack) {
    if (!sdk.deviceId) return;
    await spotifyApi.play(sdk.deviceId, track.uri);
    setCurrentTrack(track);
    setPlaybackMode("sdk");
  }

  function playViaPreview(track: SpotifyTrack) {
    if (!track.preview_url) return;
    if (audioRef.current) {
      audioRef.current.pause();
    }
    const audio = new Audio(track.preview_url);
    audio.play();
    audio.onended = () => setAudioPlaying(false);
    audioRef.current = audio;
    setCurrentTrack(track);
    setPlaybackMode("preview");
    setAudioPlaying(true);
  }

  function handleSelectTrack(track: SpotifyTrack) {
    const usingSameTrack = currentTrack?.id === track.id;

    if (isPremium && sdk.isReady && !sdk.premiumRequired) {
      if (usingSameTrack && playbackMode === "sdk") {
        sdk.togglePlay();
      } else {
        playViaSdk(track);
      }
      return;
    }

    if (usingSameTrack && playbackMode === "preview" && audioRef.current) {
      if (audioPlaying) {
        audioRef.current.pause();
        setAudioPlaying(false);
      } else {
        audioRef.current.play();
        setAudioPlaying(true);
      }
      return;
    }

    playViaPreview(track);
  }

  function handleTogglePlay() {
    if (!currentTrack) return;
    handleSelectTrack(currentTrack);
  }

  function handleLogout() {
    audioRef.current?.pause();
    logout();
    setAuthed(false);
    setUser(null);
    setTracks([]);
    setCurrentTrack(null);
  }

  if (!ready) return null;
  if (!authed) {
    return (
      <>
        <LoginScreen />
        {authError && <p className="global-error">{authError}</p>}
      </>
    );
  }

  const isPlaying = playbackMode === "sdk" ? !sdk.isPaused : audioPlaying;

  return (
    <div className="app-shell">
      <header className="topbar">
        <span className="brand">🎧 Spotify Web Player</span>
        <div className="topbar-actions">
          {user && <span className="user-name">{user.display_name}</span>}
          {user && (
            <span className={`plan-badge ${isPremium ? "premium" : "free"}`}>
              {isPremium ? "Premium" : "Free"}
            </span>
          )}
          <button type="button" className="btn-ghost" onClick={handleLogout}>
            Sair
          </button>
        </div>
      </header>

      <main className="content">
        {!isPremium && (
          <p className="plan-notice">
            Sua conta é gratuita: as faixas tocam em prévias de 30s (limitação do próprio Spotify, não do app).
          </p>
        )}
        {sdk.premiumRequired && isPremium && (
          <p className="plan-notice">
            Não foi possível iniciar a reprodução completa nesta sessão — usando prévias de 30s.
          </p>
        )}

        <SearchBar onSearch={handleSearch} loading={searching} />
        <TrackList
          tracks={tracks}
          currentTrackId={currentTrack?.id ?? null}
          isPlaying={isPlaying}
          onSelect={handleSelectTrack}
        />
      </main>

      <Player track={currentTrack} isPlaying={isPlaying} mode={playbackMode} onTogglePlay={handleTogglePlay} />
    </div>
  );
}
