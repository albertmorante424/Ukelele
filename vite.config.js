import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `npm run build` genera un único dist/index.html que se puede abrir
// directamente en Chrome (doble clic) sin servidor.
export default defineConfig({
  base: './', // rutas relativas: funciona en GitHub Pages (/Ukelele/) y en local
  plugins: [react(), tailwindcss(), viteSingleFile()],
});
