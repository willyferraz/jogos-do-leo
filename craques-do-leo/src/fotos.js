// Fotos dos jogadores: arquivos WebP leves, carregados só quando precisa.
import { TODOS_JOGADORES } from './dados/jogadores.js';
import { estilo } from './ui.js';

export const urlFoto = (id) => `assets/jogadores/${id}.webp`;

// Coloca na fila do carregador da cena as fotos que ainda não foram carregadas.
// Chame no preload() da cena. Mostra um aviso só se tiver muita coisa para baixar.
export function carregarFotos(cena, jogadores = TODOS_JOGADORES, aviso = true) {
  const faltam = jogadores.filter((j) => j.foto && !cena.textures.exists(`foto-${j.id}`));
  for (const j of faltam) cena.load.image(`foto-${j.id}`, urlFoto(j.id));
  if (aviso && faltam.length > 30) {
    const t = cena.add.text(640, 360, 'Carregando as fotos dos craques...', estilo(26)).setOrigin(0.5);
    cena.load.once('complete', () => t.destroy());
  }
  return faltam.length;
}
