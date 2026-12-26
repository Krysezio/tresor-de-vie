import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Un seul fichier HTML autonome : jouable hors ligne et publiable tel quel.
export default defineConfig({
  base: './',
  plugins: [react(), viteSingleFile()],
});
