import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  publicDir: '../../assets',
  server: {
    port: 5173,
    strictPort: true,
    proxy: { '/socket.io': { target: 'http://127.0.0.1:3001', ws: true }, '/tts': 'http://127.0.0.1:3001', '/kurallar': 'http://127.0.0.1:3001', '/sampiyonlar': 'http://127.0.0.1:3001' },
  },
  build: { outDir: 'dist', emptyOutDir: true, chunkSizeWarningLimit: 2500 },
});
