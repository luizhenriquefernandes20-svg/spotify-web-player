# 🎧 Spotify Web Player

Interface web para buscar músicas e ouvir direto com sua conta do Spotify — login OAuth real, reprodução completa via Web Playback SDK (contas Premium) com fallback automático para prévias de 30s (contas grátis).

## O problema

Criar uma interface própria, fluida e bem projetada para navegar e tocar músicas usando os dados reais do Spotify — sem depender de embeds prontos, integrando de verdade com a API oficial (busca, autenticação, reprodução).

## Screenshots

### Login
![Login](screenshots/login.png)

### Busca
![Busca](screenshots/search-results.png)

### Player em execução
![Player](screenshots/playing.png)

## Funcionalidades

- **Login real com o Spotify** via OAuth 2.0 (Authorization Code + PKCE) — sem backend, sem client secret exposto.
- **Busca de músicas** pela Web API oficial do Spotify.
- **Reprodução completa** para contas Premium via Web Playback SDK (o navegador vira um dispositivo Spotify Connect de verdade).
- **Fallback automático para prévia de 30s** em contas grátis, ou quando o SDK não consegue iniciar — sem precisar de nenhuma ação do usuário, o app detecta e troca o modo sozinho.

## Arquitetura & decisões técnicas

Aplicação 100% frontend (React + Vite), sem backend — nenhuma peça de infraestrutura própria para hospedar.

- **Authorization Code com PKCE** (`src/lib/auth.ts`): gera um `code_verifier`/`code_challenge` por tentativa de login, então nunca existe um client secret para vazar — é o fluxo que o próprio Spotify recomenda para SPAs.
- **Redirect URI com IP literal** (`http://127.0.0.1:5177/callback`, não `localhost`): o Spotify passou a exigir isso para os dashboards mais novos, como proteção contra resolução de DNS local maliciosa.
- **Web Playback SDK carregado sob demanda** (`src/hooks/useSpotifyPlayer.ts`): o script externo só é injetado quando o usuário está autenticado, e só é usado se a conta for Premium.

### Desafio: contas OAuth do Spotify e estado do player de música

Dois problemas reais aparecem ao integrar com o Spotify de verdade:

1. **Nem toda conta consegue reproduzir áudio completo** — o Web Playback SDK exige Premium; contas grátis recebem um `account_error` ao tentar conectar. A solução foi checar o campo `product` do perfil do usuário (`GET /me`) assim que loga, e also escutar os eventos de erro do próprio SDK — se qualquer um indicar que a reprodução completa não é possível, o app cai automaticamente para tocar o `preview_url` (30s) num `<audio>` comum, sem quebrar a experiência.
2. **Gerenciamento de estado entre dois "players" diferentes** (SDK vs. `<audio>` de prévia): a UI (lista de faixas, barra inferior) precisa refletir corretamente qual das duas fontes está tocando, pausada, ou qual faixa é a atual — resolvido centralizando o estado de reprodução (`currentTrack`, `playbackMode`) no componente raiz e fazendo os dois "motores" de áudio reportarem a ele, em vez de cada um controlar sua própria UI.

## Stack

`React` · `TypeScript` · `Vite` · `Spotify Web API` · `Spotify Web Playback SDK` · `OAuth 2.0 / PKCE`

## Rodando localmente

1. Crie um app em [developer.spotify.com/dashboard](https://developer.spotify.com/dashboard).
2. Adicione `http://127.0.0.1:5177/callback` como Redirect URI (com IP literal, não `localhost`).
3. Marque **Web API** e **Web Playback SDK** nos SDKs do app.

```bash
npm install
cp .env.example .env   # preencha VITE_SPOTIFY_CLIENT_ID com o Client ID do seu app
npm run dev
```

Abra `http://127.0.0.1:5177` (precisa ser esse host exato — o Spotify valida a Redirect URI byte a byte).

## Impacto

Uma interface própria e responsiva para explorar o catálogo do Spotify, demonstrando integração real de OAuth, consumo de API externa autenticada e lidar com as limitações reais de um serviço de terceiros (contas grátis vs. Premium) de forma transparente para quem usa.
