// Tela do administrador: quem entrou com a conta, quantas partidas jogou e quando jogou por último.
// Só aparece para as contas em ADMIN_UIDS (config-firebase.js); as regras do Firestore também protegem os dados.
import Phaser from 'phaser';
import { buscarPartidasComData, buscarUsuarios } from '../nuvem.js';
import { TEMA, botao, caixa, estilo, estiloForte, telaHD, textoQueCabe } from '../ui.js';

const POR_PAGINA = 12;
const data = (d) => (d ? d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' }) + ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '—');

// Junta usuários e partidas: uma linha por pessoa, quem jogou mais primeiro.
export function resumoPorUsuario(usuarios, partidas, agora = new Date()) {
  const porUid = new Map(usuarios.map((u) => [u.uid, { uid: u.uid, nome: u.nome || '(sem nome)', email: u.email || '', partidas: 0, semana: 0, ultimo: null, primeiro: null, acesso: u.ultimoAcesso?.toDate?.() ?? null }]));
  const semanaAtras = agora.getTime() - 7 * 24 * 3600 * 1000;
  for (const p of partidas) {
    if (!porUid.has(p.uid)) porUid.set(p.uid, { uid: p.uid, nome: '(desconhecido)', email: p.uid.slice(0, 10) + '…', partidas: 0, semana: 0, ultimo: null, primeiro: null, acesso: null });
    const l = porUid.get(p.uid);
    l.partidas++;
    if (p.quando) {
      if (p.quando.getTime() >= semanaAtras) l.semana++;
      if (!l.ultimo || p.quando > l.ultimo) l.ultimo = p.quando;
      if (!l.primeiro || p.quando < l.primeiro) l.primeiro = p.quando;
    }
  }
  return [...porUid.values()].sort((a, b) => b.partidas - a.partidas || (b.acesso ?? 0) - (a.acesso ?? 0));
}

export default class CenaAdmin extends Phaser.Scene {
  constructor() {
    super('CenaAdmin');
  }

  // dados.usuarios / dados.partidas: só para testar a tela sem o banco.
  create(dados = {}) {
    telaHD(this);
    this.pagina = 0;
    this.add.text(640, 38, 'Admin: jogadores', estiloForte(40, '#ffd54f')).setOrigin(0.5);
    botao(this, 80, 38, 'Início', () => this.scene.start('CenaTitulo'), { largura: 130, altura: 46, tamanho: 18, icone: 'casa', cor: 0xdfe6f5 });
    this.camada = this.add.container(0, 0);
    this.aviso('Buscando...');
    const carregar = dados.usuarios ? Promise.resolve([dados.usuarios, dados.partidas]) : Promise.all([buscarUsuarios(), buscarPartidasComData()]);
    carregar
      .then(([usuarios, partidas]) => {
        if (!this.sys.isActive()) return;
        this.linhas = resumoPorUsuario(usuarios, partidas);
        this.totalPartidas = partidas.length;
        this.desenhar();
      })
      .catch((e) => this.sys.isActive() && this.aviso(`Não deu para buscar os dados (${e?.code ?? e?.message ?? 'erro'}). Confira se as regras novas do Firestore foram publicadas.`));
  }

  aviso(t) {
    this.camada.removeAll(true);
    this.camada.add(this.add.text(640, 360, t, estilo(22, TEMA.textoSuave, { align: 'center', wordWrap: { width: 900 } })).setOrigin(0.5));
  }

  desenhar() {
    const c = this.camada;
    c.removeAll(true);
    const l = this.linhas;
    const ativos = l.filter((x) => x.semana > 0).length;
    c.add(this.add.text(640, 84, `${l.length} usuários  ·  ${this.totalPartidas} partidas  ·  ${ativos} jogaram nos últimos 7 dias`, estilo(17, TEMA.textoSuave)).setOrigin(0.5));
    c.add(caixa(this, 640, 400, 1220, 560, { cor: TEMA.painel, raio: 20, borda: 0xffffff, bordaAlfa: 0.08 }));
    const col = [[60, '#', 0], [100, 'Nome', 0], [380, 'E-mail', 0], [770, 'Partidas', 1], [890, '7 dias', 1], [1080, 'Último jogo', 1], [1235, 'Último acesso', 1]];
    for (const [x, t, dir] of col) c.add(this.add.text(x, 140, t, estiloForte(16, '#ffe066')).setOrigin(dir, 0.5));
    const ini = this.pagina * POR_PAGINA;
    l.slice(ini, ini + POR_PAGINA).forEach((u, k) => {
      const y = 182 + k * 40;
      if (k % 2 === 0) c.add(this.add.rectangle(640, y, 1200, 38, 0xffffff, 0.04));
      const e = estilo(16, '#ffffff');
      c.add(this.add.text(60, y, `${ini + k + 1}`, e).setOrigin(0, 0.5));
      c.add(textoQueCabe(this, 100, y, u.nome, 260, estiloForte(16)).setOrigin(0, 0.5));
      c.add(textoQueCabe(this, 380, y, u.email, 300, e).setOrigin(0, 0.5));
      c.add(this.add.text(770, y, `${u.partidas}`, estiloForte(18, '#ffe066')).setOrigin(1, 0.5));
      c.add(this.add.text(890, y, `${u.semana}`, e).setOrigin(1, 0.5));
      c.add(this.add.text(1080, y, data(u.ultimo), e).setOrigin(1, 0.5));
      c.add(this.add.text(1235, y, data(u.acesso), e).setOrigin(1, 0.5));
    });
    const paginas = Math.max(1, Math.ceil(l.length / POR_PAGINA));
    if (paginas > 1) {
      c.add(this.add.text(640, 700, `página ${this.pagina + 1} de ${paginas}`, estilo(15, TEMA.textoSuave)).setOrigin(0.5));
      if (this.pagina > 0) c.add(botao(this, 470, 700, 'Anterior', () => (this.pagina--, this.desenhar()), { largura: 140, altura: 36, tamanho: 15, cor: 0xdfe6f5 }));
      if (this.pagina < paginas - 1) c.add(botao(this, 810, 700, 'Próxima', () => (this.pagina++, this.desenhar()), { largura: 140, altura: 36, tamanho: 15, cor: 0xdfe6f5 }));
    }
  }
}
