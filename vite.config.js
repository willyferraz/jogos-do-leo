import { defineConfig } from 'vite';

export default defineConfig({
  base: './', // permite abrir o jogo publicado em qualquer pasta/site
  build: {
    chunkSizeWarningLimit: 2000, // o Phaser é grande; isso é normal
  },
});
