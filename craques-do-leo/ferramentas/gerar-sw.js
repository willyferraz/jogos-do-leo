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

// A página do jogo (index.html) vem primeiro da internet, para pegar a versão nova logo;
// sem internet, usa a guardada. O resto (código, fotos, sons) vem primeiro do aparelho.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  // Login do Google e banco das estatísticas (outros sites): direto pela internet, sem passar pelo cache.
  if (new URL(e.request.url).origin !== self.location.origin) return;
  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request, { cache: 'no-store' }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('./'))),
    );
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request)));
});
`;
writeFileSync(join(DIST, 'sw.js'), sw);
console.log(`sw.js: ${arquivos.length} arquivos no cache ${cache}`);
