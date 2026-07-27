const CLIENT_ID = import.meta.env.VITE_SPOTIFY_CLIENT_ID as string;
const REDIRECT_URI = import.meta.env.VITE_REDIRECT_URI as string;

const SCOPES = [
  "streaming",
  "user-read-email",
  "user-read-private",
  "user-read-playback-state",
  "user-modify-playback-state",
].join(" ");

const VERIFIER_KEY = "spotify_code_verifier";
const TOKEN_KEY = "spotify_tokens";

interface StoredTokens {
  accessToken: string;
  refreshToken: string;
  expiresAt: number; // epoch ms
}

/**
 * Authorization Code com PKCE: fluxo recomendado pelo próprio Spotify para
 * apps que rodam inteiramente no navegador (sem backend), porque não exige
 * guardar um client secret em lugar nenhum — a prova de posse é feita com um
 * par verifier/challenge gerado a cada tentativa de login.
 */
function base64UrlEncode(bytes: Uint8Array) {
  let str = "";
  for (const b of bytes) str += String.fromCharCode(b);
  return btoa(str).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function generateCodeVerifier() {
  const bytes = crypto.getRandomValues(new Uint8Array(64));
  return base64UrlEncode(bytes).slice(0, 128);
}

async function generateCodeChallenge(verifier: string) {
  const data = new TextEncoder().encode(verifier);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return base64UrlEncode(new Uint8Array(digest));
}

export async function redirectToSpotifyAuthorize() {
  const verifier = generateCodeVerifier();
  sessionStorage.setItem(VERIFIER_KEY, verifier);
  const challenge = await generateCodeChallenge(verifier);

  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    response_type: "code",
    redirect_uri: REDIRECT_URI,
    scope: SCOPES,
    code_challenge_method: "S256",
    code_challenge: challenge,
  });

  window.location.href = `https://accounts.spotify.com/authorize?${params}`;
}

export async function handleAuthCallback(code: string) {
  const verifier = sessionStorage.getItem(VERIFIER_KEY);
  if (!verifier) throw new Error("Sessão de login expirada. Tente entrar novamente.");

  const body = new URLSearchParams({
    client_id: CLIENT_ID,
    grant_type: "authorization_code",
    code,
    redirect_uri: REDIRECT_URI,
    code_verifier: verifier,
  });

  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });

  if (!res.ok) throw new Error("Não foi possível concluir o login com o Spotify.");

  const data = await res.json();
  storeTokens(data);
  sessionStorage.removeItem(VERIFIER_KEY);
}

async function refreshAccessToken(refreshToken: string): Promise<StoredTokens> {
  const body = new URLSearchParams({
    client_id: CLIENT_ID,
    grant_type: "refresh_token",
    refresh_token: refreshToken,
  });

  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });

  if (!res.ok) throw new Error("Sessão expirada.");

  const data = await res.json();
  // O Spotify nem sempre devolve um novo refresh_token; se não vier, mantém o atual.
  if (!data.refresh_token) data.refresh_token = refreshToken;
  return storeTokens(data);
}

function storeTokens(data: { access_token: string; refresh_token: string; expires_in: number }): StoredTokens {
  const tokens: StoredTokens = {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresAt: Date.now() + data.expires_in * 1000 - 60_000, // renova 1min antes de expirar
  };
  localStorage.setItem(TOKEN_KEY, JSON.stringify(tokens));
  return tokens;
}

function readStoredTokens(): StoredTokens | null {
  const raw = localStorage.getItem(TOKEN_KEY);
  return raw ? JSON.parse(raw) : null;
}

export function isLoggedIn() {
  return !!readStoredTokens();
}

export function logout() {
  localStorage.removeItem(TOKEN_KEY);
}

/** Retorna um access token válido, renovando via refresh token se necessário. */
export async function getValidAccessToken(): Promise<string | null> {
  const tokens = readStoredTokens();
  if (!tokens) return null;

  if (Date.now() < tokens.expiresAt) return tokens.accessToken;

  try {
    const refreshed = await refreshAccessToken(tokens.refreshToken);
    return refreshed.accessToken;
  } catch {
    logout();
    return null;
  }
}
