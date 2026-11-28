import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url)));

export default defineConfig({
  define: { __VERSAO__: JSON.stringify(version.replace(/\.0$/, '')) }, // ex.: "0.9", aparece na tela de título
  base: './', // permite abrir o jogo publicado em qualquer pasta/site
  build: {
    chunkSizeWarningLimit: 2000, // o Phaser é grande; isso é normal
  },
});
