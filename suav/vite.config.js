import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url)));

export default defineConfig({
  define: { __VERSAO__: JSON.stringify(version.replace(/\.0$/, '')) }, // aparece na tela de título
  base: './', // permite abrir o jogo publicado em qualquer pasta/site
});
