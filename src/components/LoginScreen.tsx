import { redirectToSpotifyAuthorize } from "../lib/auth";

export function LoginScreen() {
  return (
    <div className="login-screen">
      <div className="login-card">
        <h1>🎧 Spotify Web Player</h1>
        <p>Busque músicas e ouça direto com sua conta do Spotify.</p>
        <button className="spotify-btn" onClick={() => redirectToSpotifyAuthorize()}>
          Entrar com Spotify
        </button>
        <p className="login-note">
          Contas Premium tocam as faixas completas. Contas grátis ouvem uma prévia de 30s.
        </p>
      </div>
    </div>
  );
}
