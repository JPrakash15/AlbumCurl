import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  // GitHub Pages compatibility with base path
  base: './',
  server: {
    port: 3000,
    open: false,
  },
});
