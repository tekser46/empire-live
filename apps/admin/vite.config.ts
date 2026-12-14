import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig(({ command }) => ({
  // in production the game server publishes this app under /admin/
  base: command === 'build' ? '/admin/' : '/',
  plugins: [react()],
  server: {
    port: 5174,
    strictPort: true,
    proxy: { '/socket.io': { target: 'http://127.0.0.1:3001', ws: true } },
  },
}));
