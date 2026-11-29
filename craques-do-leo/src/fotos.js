// Fotos dos jogadores: arquivos WebP leves, carregados só quando precisa.
import { TODOS_JOGADORES } from './dados/jogadores.js';
import { ALTURA, LARGURA, TEMA, ZOOM, caixa, estilo, estiloForte } from './ui.js';

export const urlFoto = (id) => `assets/jogadores/${id}.webp`;

// Coloca na fila do carregador da cena as fotos que ainda não foram carregadas.
// Chame no preload() da cena. Mostra um aviso só se tiver muita coisa para baixar.
export function carregarFotos(cena, jogadores = TODOS_JOGADORES, aviso = true) {
  const faltam = jogadores.filter((j) => j.foto && !cena.textures.exists(`foto-${j.id}`));
  for (const j of faltam) cena.load.image(`foto-${j.id}`, urlFoto(j.id));
  if (aviso && faltam.length > 30) mostrarProgresso(cena, faltam);
  return faltam.length;
}

// Quais fotos já estão guardadas no aparelho (cache do service worker)? Assim o aviso diz
// se está só abrindo as fotos guardadas ou baixando da internet.
async function quantasGuardadas(urls) {
  try {
    if (!('caches' in self)) return 0;
    const nome = (await caches.keys()).find((n) => n.startsWith('craques-fotos-'));
    if (!nome) return 0;
    const c = await caches.open(nome);
    const achou = await Promise.all(urls.map((u) => c.match(u)));
    return achou.filter(Boolean).length;
  } catch {
    return 0;
  }
}

// Aviso com barra de progresso, porcentagem e, quando está baixando da internet, a velocidade.
function mostrarProgresso(cena, faltam) {
  const total = faltam.length;
  // No preload a câmera ainda não foi ajustada (telaHD só roda no create): ajusta aqui para o aviso ficar no meio.
  cena.cameras.main.setZoom(ZOOM).centerOn(LARGURA / 2, ALTURA / 2);
  const c = cena.add.container(LARGURA / 2, ALTURA / 2).setDepth(100);
  c.add(caixa(cena, 0, 0, 520, 150, { cor: TEMA.painelEscuro, raio: 22, borda: 0xffffff, bordaAlfa: 0.15, sombra: 0.5 }));
  const titulo = cena.add.text(0, -42, 'Carregando as fotos dos craques...', estiloForte(22)).setOrigin(0.5);
  const trilho = cena.add.rectangle(-210, 4, 420, 18, 0xffffff, 0.1).setOrigin(0, 0.5);
  const barra = cena.add.rectangle(-210, 4, 420, 18, 0x4dd0e1).setOrigin(0, 0.5).setScale(0, 1);
  const pct = cena.add.text(0, 4, '0%', estiloForte(14, '#0b1026')).setOrigin(0.5);
  const detalhe = cena.add.text(0, 44, `0 de ${total} fotos`, estilo(15, TEMA.textoSuave)).setOrigin(0.5);
  c.add([titulo, trilho, barra, pct, detalhe]);

  let baixando = null; // null: ainda não sabe; true: vem da internet; false: já estava no aparelho
  quantasGuardadas(faltam.map((j) => urlFoto(j.id))).then((guardadas) => {
    baixando = guardadas < total;
    if (!c.active) return;
    titulo.setText(baixando ? 'Baixando as fotos dos craques...' : 'Abrindo as fotos guardadas no aparelho...');
  });

  const inicio = performance.now();
  let bytes = 0;
  let prontas = 0;
  const atualizar = () => {
    if (!c.active) return;
    const v = prontas / total;
    barra.setScale(v, 1);
    pct.setText(`${Math.round(v * 100)}%`).setColor(v > 0.5 ? '#0b1026' : '#ffffff');
    let txt = `${prontas} de ${total} fotos`;
    const segundos = (performance.now() - inicio) / 1000;
    if (baixando && segundos > 0.3 && bytes > 0) {
      const kbps = (bytes * 8) / 1000 / segundos;
      txt += kbps >= 1000 ? `  ·  ${(kbps / 1000).toFixed(1)} Mbps` : `  ·  ${Math.round(kbps)} kbps`;
    }
    detalhe.setText(txt);
  };
  const aoCarregar = (arquivo) => {
    if (!arquivo.key?.startsWith('foto-')) return;
    prontas++;
    bytes += arquivo.bytesTotal > 0 ? arquivo.bytesTotal : (arquivo.xhrLoader?.response?.size ?? 0);
    atualizar();
  };
  cena.load.on('load', aoCarregar);
  cena.load.once('complete', () => {
    cena.load.off('load', aoCarregar);
    c.destroy();
  });
}
