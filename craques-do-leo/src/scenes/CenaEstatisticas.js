// Estatísticas: rankings de todos os jogos de quem entrou com a conta (a partir da versão 1.0.0).
import Phaser from 'phaser';
import { JOGADOR_POR_ID } from '../dados/jogadores.js';
import { POSICOES, corDaPosicao } from '../dados/posicoes.js';
import { rankings, somarResumos } from '../logica/estatisticas.js';
import { buscarPartidas } from '../nuvem.js';
import { som } from '../som.js';
import { TEMA, botao, caixa, estilo, estiloForte, etiqueta, fotoJogador, telaHD, textoQueCabe } from '../ui.js';

const ABAS = [
  ['goleiros', 'Goleiros'],
  ['artilheiros', 'Artilheiros'],
  ['assistencias', 'Assistências'],
  ['campo', 'Em campo'],
  ['posicao', 'Por posição'],
  ['disciplina', 'Disciplina'],
];
const ORDEM_POS = ['GOL', 'LE', 'ZAG', 'LD', 'VOL', 'MC', 'MEI', 'PE', 'ATA', 'PD'];
const umaCasa = (n) => n.toFixed(1).replace('.', ',');

export default class CenaEstatisticas extends Phaser.Scene {
  constructor() {
    super('CenaEstatisticas');
  }

  // dados.partidas: só para testar a tela sem o banco de dados.
  create(dados = {}) {
    som.tocarTrilha('musica');
    telaHD(this);
    this.aba = 'goleiros';
    this.pos = 'ZAG';
    this.add.text(640, 38, 'Estatísticas', estiloForte(44, '#ffd54f')).setOrigin(0.5);
    botao(this, 80, 38, 'Início', () => this.scene.start('CenaTitulo'), { largura: 130, altura: 46, tamanho: 18, icone: 'casa', cor: 0xdfe6f5 });
    this.infoTotal = this.add.text(1240, 38, '', estilo(15, TEMA.textoSuave)).setOrigin(1, 0.5);
    this.camada = this.add.container(0, 0);
    this.abas = this.add.container(0, 0);
    this.mensagem(dados.partidas ? '' : 'Buscando os jogos...');
    // Sem internet a busca pode ficar esperando: depois de 15 segundos, desiste e avisa.
    const espera = new Promise((_, falhar) => this.time.delayedCall(15000, () => falhar(new Error('demorou'))));
    const carregar = dados.partidas ? Promise.resolve(dados.partidas) : Promise.race([buscarPartidas(), espera]);
    carregar
      .then((partidas) => {
        if (!this.sys.isActive()) return;
        this.nJogos = partidas.length;
        this.rk = rankings(somarResumos(partidas));
        this.desenhar();
      })
      .catch(() => this.sys.isActive() && this.mensagem('Não deu para buscar as estatísticas. Confira a internet e tente de novo.'));
  }

  mensagem(t) {
    this.camada.removeAll(true);
    if (t) this.camada.add(this.add.text(640, 360, t, estilo(24, TEMA.textoSuave, { align: 'center', wordWrap: { width: 900 } })).setOrigin(0.5));
  }

  desenhar() {
    this.infoTotal.setText(`${this.nJogos} ${this.nJogos === 1 ? 'jogo' : 'jogos'} contados`);
    this.abas.removeAll(true);
    ABAS.forEach(([id, nome], k) => {
      const ativa = this.aba === id;
      this.abas.add(
        botao(this, 640 + (k - 2.5) * 200, 104, nome, () => ((this.aba = id), this.desenhar()), {
          largura: 188,
          altura: 48,
          tamanho: 19,
          cor: ativa ? 0xffd54f : 0x3a4675,
          corTexto: ativa ? '#1d2b53' : '#ffffff',
        }),
      );
    });
    this.camada.removeAll(true);
    if (!this.nJogos) {
      this.mensagem('Ainda não tem jogos nas estatísticas. Entre com a conta Google na tela inicial e jogue: cada jogo terminado entra aqui!');
      return;
    }
    const rk = this.rk;
    const jogos = (n) => `${n} ${n === 1 ? 'jogo' : 'jogos'}`;
    const minutos = (n) => `${Math.round(n)} min`;
    if (this.aba === 'goleiros') {
      this.coluna(40, 'Goleiros mais escalados', rk.goleirosMaisEscalados, (t) => jogos(t.jogosNoGol));
      this.coluna(660, 'Minutos para levar um gol', rk.goleirosMinutosPorGolSofrido, (t) => (t.sofridos ? minutos(t.minutosPorGolSofrido) : `0 gols em ${minutos(t.minutosNoGol)}`), 'Quanto mais minutos, melhor o goleiro. Precisa de 3 jogos no gol.');
    } else if (this.aba === 'artilheiros') {
      this.coluna(40, 'Mais gols', rk.artilheiros.filter((t) => t.gols > 0), (t) => `${t.gols} ${t.gols === 1 ? 'gol' : 'gols'}`);
      this.coluna(660, 'Minutos para fazer um gol', rk.minutosPorGol, (t) => minutos(t.minutosPorGol), 'Quanto menos minutos, melhor. Precisa de 3 jogos.');
    } else if (this.aba === 'assistencias') {
      this.coluna(40, 'Mais assistências', rk.assistencias.filter((t) => t.assistencias > 0), (t) => `${t.assistencias}`);
      this.coluna(660, 'Gols + assistências', rk.participacoes, (t) => `${t.participacoes}`);
    } else if (this.aba === 'campo') {
      this.coluna(40, 'Mais escalados', rk.maisEscalados, (t) => jogos(t.jogos));
      this.coluna(660, 'Mais minutos em campo', rk.maisMinutos, (t) => minutos(t.minutos));
    } else if (this.aba === 'disciplina') {
      this.coluna(40, '🟨 Mais cartões amarelos', rk.amarelos.filter((t) => t.amarelos > 0), (t) => `${t.amarelos}`);
      this.coluna(660, '🟥 Mais cartões vermelhos', rk.vermelhos.filter((t) => t.vermelhos > 0), (t) => `${t.vermelhos}`);
    } else {
      ORDEM_POS.forEach((pos, k) => {
        const ativa = this.pos === pos;
        const e = etiqueta(this, 190 + k * 100, 162, pos, corDaPosicao(pos), { largura: 84, altura: 36, tamanho: 18, corTexto: '#ffffff' });
        e.setAlpha(ativa ? 1 : 0.45).setScale(ativa ? 1.1 : 1);
        const alvo = this.add.rectangle(190 + k * 100, 162, 90, 40, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
        alvo.on('pointerdown', () => ((this.pos = pos), this.desenhar()));
        this.camada.add([e, alvo]);
      });
      const lista = rk.maisEscaladosPorPosicao[this.pos] ?? [];
      const titulo = `Mais escalados: ${POSICOES[this.pos].nome}`;
      this.coluna(40, titulo, lista.slice(0, 5), (t) => jogos(t.escalacoes), null, 1, 200);
      this.coluna(660, '', lista.slice(5, 10), (t) => jogos(t.escalacoes), null, 6, 200);
    }
  }

  // Uma lista do ranking: posição, foto, nome e o número.
  coluna(x0, titulo, lista, valor, nota = null, primeiro = 1, yTopo = 150) {
    const c = this.camada;
    const altura = 690 - yTopo;
    c.add(caixa(this, x0 + 290, yTopo + altura / 2, 580, altura, { cor: TEMA.painel, raio: 20, borda: 0xffffff, bordaAlfa: 0.08 }));
    if (titulo) c.add(textoQueCabe(this, x0 + 290, yTopo + 26, titulo, 540, estiloForte(22)).setOrigin(0.5));
    if (!lista.length) {
      c.add(this.add.text(x0 + 290, yTopo + 150, 'Ninguém ainda.', estilo(18, TEMA.textoSuave)).setOrigin(0.5));
    }
    const linha = Math.min(46, (480 - (yTopo - 150)) / Math.max(5, lista.length));
    lista.forEach((t, k) => {
      const j = JOGADOR_POR_ID[t.id];
      const y = yTopo + 70 + k * linha;
      const n = primeiro + k;
      const corPos = n === 1 ? '#ffd54f' : n === 2 ? '#e0e0e0' : n === 3 ? '#ffab76' : TEMA.textoSuave;
      c.add(this.add.text(x0 + 36, y, `${n}º`, estiloForte(20, corPos)).setOrigin(0.5));
      c.add(fotoJogador(this, x0 + 86, y, j, 19, 0xffffff, 2));
      c.add(textoQueCabe(this, x0 + 116, y, j.nome, 330, estiloForte(19)).setOrigin(0, 0.5));
      c.add(this.add.text(x0 + 556, y, valor(t), estiloForte(19, '#ffe066')).setOrigin(1, 0.5));
    });
    if (nota) c.add(this.add.text(x0 + 290, 676, nota, estilo(13, TEMA.textoSuave)).setOrigin(0.5));
  }
}
