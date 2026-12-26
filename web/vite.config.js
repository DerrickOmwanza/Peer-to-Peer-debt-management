import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 3000,
    // Bind the LAN as well so the app can be opened on a phone (same Wi-Fi);
    // /api is proxied to the local backend so phone traffic reaches it.
    host: true,
    proxy: {
      '/api': 'http://localhost:5000',
    },
  },
});
