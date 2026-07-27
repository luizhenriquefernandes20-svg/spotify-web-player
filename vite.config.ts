import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // O redirect URI cadastrado no Spotify Dashboard usa 127.0.0.1 (não
    // "localhost" — o Spotify passou a exigir o IP literal por segurança),
    // então o servidor de dev precisa responder exatamente nesse host.
    host: "127.0.0.1",
    port: 5177,
  },
})
