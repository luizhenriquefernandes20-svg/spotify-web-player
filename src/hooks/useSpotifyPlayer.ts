import { useEffect, useRef, useState } from "react";

import { getValidAccessToken } from "../lib/auth";

const SDK_URL = "https://sdk.scdn.co/spotify-player.js";

function loadSdkScript(): Promise<void> {
  return new Promise((resolve) => {
    if (document.querySelector(`script[src="${SDK_URL}"]`)) {
      resolve();
      return;
    }
    const script = document.createElement("script");
    script.src = SDK_URL;
    script.async = true;
    document.body.appendChild(script);
    window.onSpotifyWebPlaybackSDKReady = () => resolve();
  });
}

/**
 * O Web Playback SDK só reproduz música completa em contas Spotify Premium.
 * Contas grátis recebem um "account_error" ao tentar conectar — nesse caso o
 * hook reporta `premiumRequired: true` e quem usa este hook decide cair para
 * as prévias de 30s da Web API (`preview_url`), que funcionam para qualquer
 * conta.
 */
export function useSpotifyPlayer(enabled: boolean) {
  const [deviceId, setDeviceId] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [premiumRequired, setPremiumRequired] = useState(false);
  const [isPaused, setIsPaused] = useState(true);
  const [currentUri, setCurrentUri] = useState<string | null>(null);
  const playerRef = useRef<SpotifyPlayerInstance | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;

    loadSdkScript().then(() => {
      if (cancelled) return;

      const player = new window.Spotify.Player({
        name: "Spotify Web Player (Portfólio)",
        getOAuthToken: (cb) => {
          getValidAccessToken().then((token) => token && cb(token));
        },
        volume: 0.6,
      });

      player.addListener("ready", ({ device_id }: { device_id: string }) => {
        setDeviceId(device_id);
        setIsReady(true);
      });

      player.addListener("not_ready", () => setIsReady(false));

      player.addListener("account_error", () => setPremiumRequired(true));
      player.addListener("initialization_error", () => setPremiumRequired(true));

      player.addListener("player_state_changed", (state: any) => {
        if (!state) return;
        setIsPaused(state.paused);
        setCurrentUri(state.track_window?.current_track?.uri ?? null);
      });

      player.connect();
      playerRef.current = player;
    });

    return () => {
      cancelled = true;
      playerRef.current?.disconnect();
      playerRef.current = null;
    };
  }, [enabled]);

  return {
    deviceId,
    isReady,
    premiumRequired,
    isPaused,
    currentUri,
    togglePlay: () => playerRef.current?.togglePlay(),
  };
}
