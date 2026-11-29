// Depois do "npm run build": cria o dist/sw.js (service worker) com a lista de todos os arquivos do jogo.
// Assim o tablet guarda tudo (código, fotos, sons, fontes) e o jogo abre mesmo sem internet.
// A cada build o nome do cache muda, e o aparelho baixa a versão nova na próxima vez que abrir com internet.
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createHash } from 'node:crypto';

const DIST = new URL('../dist/', import.meta.url).pathname;
const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url)));

function listar(pasta) {
  return readdirSync(pasta).flatMap((nome) => {
    const caminho = join(pasta, nome);
    return statSync(caminho).isDirectory() ? listar(caminho) : [relative(DIST, caminho).split('\\').join('/')];
  });
}

const todos = listar(DIST).filter((f) => f !== 'sw.js');
const ehFoto = (f) => f.startsWith('assets/jogadores/');
const arquivos = ['./', ...todos.filter((f) => !ehFoto(f))];
const fotos = todos.filter(ehFoto);
const cache = `craques-v${version}-${Date.now()}`;
// As fotos ficam num cache separado, com o nome tirado do conteúdo delas:
// se nenhuma foto mudou, o aparelho não baixa as fotos de novo numa versão nova.
const hash = createHash('sha1');
for (const f of fotos) hash.update(f).update(readFileSync(join(DIST, f)));
const cacheFotos = `craques-fotos-${hash.digest('hex').slice(0, 12)}`;

const sw = `// Gerado por ferramentas/gerar-sw.js. Não edite à mão.
const CACHE = ${JSON.stringify(cache)};
const CACHE_FOTOS = ${JSON.stringify(cacheFotos)};
const ARQUIVOS = ${JSON.stringify(arquivos)};
const FOTOS = ${JSON.stringify(fotos)};

// Fotos: só baixa as que ainda não estão guardadas.
async function guardarFotos() {
  const c = await caches.open(CACHE_FOTOS);
  const faltam = [];
  for (const f of FOTOS) if (!(await c.match(f))) faltam.push(f);
  for (let i = 0; i < faltam.length; i += 20) await c.addAll(faltam.slice(i, i + 20));
}

self.addEventListener('install', (e) => {
  e.waitUntil(Promise.all([caches.open(CACHE).then((c) => c.addAll(ARQUIVOS)), guardarFotos()]).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((nomes) => Promise.all(nomes.filter((n) => n !== CACHE && n !== CACHE_FOTOS).map((n) => caches.delete(n)))).then(() => self.clients.claim()),
  );
});

// A página do jogo (index.html) vem primeiro da internet, para pegar a versão nova logo;
// sem internet, usa a guardada. O resto (código, fotos, sons) vem primeiro do aparelho.
// ignoreVary: o navegador pede o código com cabeçalhos diferentes dos usados ao guardar;
// sem isso, alguns servidores (que mandam "Vary: Origin") fariam o jogo não abrir sem internet.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  // Login do Google e banco das estatísticas (outros sites): direto pela internet, sem passar pelo cache.
  if (new URL(e.request.url).origin !== self.location.origin) return;
  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request, { cache: 'no-store' }).catch(() => caches.match(e.request, { ignoreSearch: true, ignoreVary: true }).then((r) => r || caches.match('./', { ignoreVary: true }))),
    );
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true, ignoreVary: true }).then((r) => r || fetch(e.request)));
});
`;
writeFileSync(join(DIST, 'sw.js'), sw);
console.log(`sw.js: ${arquivos.length} arquivos no cache ${cache} e ${fotos.length} fotos em ${cacheFotos}`);
