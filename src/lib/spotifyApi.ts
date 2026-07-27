import { getValidAccessToken } from "./auth";
import type { SpotifyTrack, SpotifyUser } from "./types";

const BASE_URL = "https://api.spotify.com/v1";

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = await getValidAccessToken();
  if (!token) throw new Error("Não autenticado.");

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: { Authorization: `Bearer ${token}`, ...(options.headers || {}) },
  });

  if (res.status === 204) return undefined as T;
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error?.message || `Erro na API do Spotify (${res.status}).`);
  }
  return res.json();
}

export const spotifyApi = {
  me: () => request<SpotifyUser>("/me"),

  searchTracks: async (query: string, limit = 20) => {
    const params = new URLSearchParams({ q: query, type: "track", limit: String(limit) });
    const data = await request<{ tracks: { items: SpotifyTrack[] } }>(`/search?${params}`);
    return data.tracks.items;
  },

  play: (deviceId: string, uri: string) =>
    request(`/me/player/play?device_id=${deviceId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ uris: [uri] }),
    }),

  pause: (deviceId: string) =>
    request(`/me/player/pause?device_id=${deviceId}`, { method: "PUT" }),

  resume: (deviceId: string) =>
    request(`/me/player/play?device_id=${deviceId}`, { method: "PUT" }),
};
