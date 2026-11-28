// Depois do "npm run build": cria o dist/sw.js (service worker) com a lista de todos os arquivos do jogo.
// Assim o tablet guarda tudo (código, fotos, sons, fontes) e o jogo abre mesmo sem internet.
// A cada build o nome do cache muda, e o aparelho baixa a versão nova na próxima vez que abrir com internet.
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const DIST = new URL('../dist/', import.meta.url).pathname;
const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url)));

function listar(pasta) {
  return readdirSync(pasta).flatMap((nome) => {
    const caminho = join(pasta, nome);
    return statSync(caminho).isDirectory() ? listar(caminho) : [relative(DIST, caminho).split('\\').join('/')];
  });
}

const arquivos = ['./', ...listar(DIST).filter((f) => f !== 'sw.js')];
const cache = `craques-v${version}-${Date.now()}`;

const sw = `// Gerado por ferramentas/gerar-sw.js. Não edite à mão.
const CACHE = ${JSON.stringify(cache)};
const ARQUIVOS = ${JSON.stringify(arquivos)};

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((nomes) => Promise.all(nomes.filter((n) => n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim()),
  );
});

// Primeiro o que está guardado no aparelho; se não tiver, busca na internet.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request)));
});
`;
writeFileSync(join(DIST, 'sw.js'), sw);
console.log(`sw.js: ${arquivos.length} arquivos no cache ${cache}`);
