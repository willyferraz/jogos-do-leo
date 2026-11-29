// Estatísticas: rankings de todos os jogos de quem entrou com a conta (a partir da versão 1.0.0).
import Phaser from 'phaser';
import { carregarFotos } from '../fotos.js';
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
const decimal = (n, casas = 1) => n.toFixed(casas).replace('.', ',');
const jogos = (n) => `${n} ${n === 1 ? 'jogo' : 'jogos'}`;
const minutos = (n) => `${Math.round(n)} min`;
const vezes = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const TRES = 'Precisa de 3 jogos.';

// Para cada aba, as listas que dá para escolher: [botão/título, chave do ranking, valor, nota].
const LISTAS = {
  goleiros: [
    ['Mais escalados', 'goleirosMaisEscalados', (t) => jogos(t.jogos)],
    ['Mais minutos', 'goleirosMaisMinutos', (t) => minutos(t.minutos)],
    ['Menos gols por jogo', 'goleirosMenosGolsPorJogo', (t) => `${decimal(t.sofridosPorJogo)} por jogo`, `Quanto menos, melhor. ${TRES}`],
    ['Minutos para sofrer gol', 'goleirosMinutosPorGolSofrido', (t) => (t.sofridos ? minutos(t.minutosPorGolSofrido) : `0 gols em ${minutos(t.minutos)}`), `Quanto mais minutos, melhor. ${TRES}`],
  ],
  artilheiros: [
    ['Mais gols', 'artilheiros', (t) => vezes(t.gols, 'gol', 'gols')],
    ['Minutos por gol', 'minutosPorGol', (t) => minutos(t.minutosPorGol), `Quanto menos minutos, melhor. ${TRES}`],
  ],
  assistencias: [
    ['Mais assistências', 'assistencias', (t) => vezes(t.assistencias, 'assistência', 'assistências')],
    ['Minutos por assistência', 'minutosPorAssistencia', (t) => minutos(t.minutosPorAssistencia), `Quanto menos minutos, melhor. ${TRES}`],
  ],
  campo: [
    ['Mais escalados', 'maisEscalados', (t) => jogos(t.jogos)],
    ['Mais minutos', 'maisMinutos', (t) => minutos(t.minutos)],
  ],
  disciplina: [
    ['Amarelos por jogo', 'amarelosPorJogo', (t) => `${decimal(t.amarelosPorJogo, 2)} por jogo`, TRES],
    ['Vermelhos por jogo', 'vermelhosPorJogo', (t) => `${decimal(t.vermelhosPorJogo, 2)} por jogo`, TRES],
    ['Minutos por amarelo', 'minutosPorAmarelo', (t) => minutos(t.minutosPorAmarelo), TRES],
    ['Minutos por vermelho', 'minutosPorVermelho', (t) => minutos(t.minutosPorVermelho), TRES],
  ],
};

export default class CenaEstatisticas extends Phaser.Scene {
  constructor() {
    super('CenaEstatisticas');
  }

  // dados.partidas: só para testar a tela sem o banco de dados.
  preload() {
    carregarFotos(this);
  }

  create(dados = {}) {
    som.tocarTrilha('musica');
    telaHD(this);
    this.aba = 'goleiros';
    this.pos = 'ZAG';
    this.sub = {};
    this.add.text(640, 38, 'Estatísticas', estiloForte(44, '#ffd54f')).setOrigin(0.5);
    botao(this, 80, 38, 'Início', () => this.scene.start('CenaTitulo'), { largura: 130, altura: 46, tamanho: 18, icone: 'casa', cor: 0xdfe6f5 });
    this.infoTotal = this.add.text(1240, 38, '', estilo(15, TEMA.textoSuave)).setOrigin(1, 0.5);
    this.camada = this.add.container(0, 0);
    this.abas = this.add.container(0, 0);
    this.mensagem(dados.partidas ? '' : 'Buscando os jogos...');
    // Sem internet a busca pode ficar esperando: depois de 15 segundos, desiste e avisa.
    const espera = () => new Promise((_, falhar) => this.time.delayedCall(15000, () => falhar(new Error('demorou'))));
    const carregar = dados.partidas ? Promise.resolve(dados.partidas) : Promise.race([buscarPartidas(), espera()]);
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
    if (this.aba === 'posicao') {
      ORDEM_POS.forEach((pos, k) => {
        const ativa = this.pos === pos;
        const e = etiqueta(this, 190 + k * 100, 162, pos, corDaPosicao(pos), { largura: 84, altura: 36, tamanho: 18, corTexto: '#ffffff' });
        e.setAlpha(ativa ? 1 : 0.45).setScale(ativa ? 1.1 : 1);
        const alvo = this.add.rectangle(190 + k * 100, 162, 90, 40, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
        alvo.on('pointerdown', () => ((this.pos = pos), this.desenhar()));
        this.camada.add([e, alvo]);
      });
      const lista = rk.maisEscaladosPorPosicao[this.pos] ?? [];
      const gol = this.pos === 'GOL';
      const valor = (t) => {
        const n = gol ? t.naPosicao.sofridos : t.naPosicao.gols;
        return `${jogos(t.escalacoes)} · ${n} ${gol ? 'sofridos' : n === 1 ? 'gol' : 'gols'}`;
      };
      this.lista(`Mais escalados: ${POSICOES[this.pos].nome}`, lista, valor, gol ? 'Gols sofridos jogando nessa posição.' : 'Gols feitos jogando nessa posição.');
      return;
    }
    const opcoes = LISTAS[this.aba];
    const i = Math.min(this.sub[this.aba] ?? 0, opcoes.length - 1);
    opcoes.forEach(([nome], k) => {
      const ativa = k === i;
      const largura = Math.min(300, 1180 / opcoes.length - 16);
      this.camada.add(
        botao(this, 640 + (k - (opcoes.length - 1) / 2) * (largura + 16), 162, nome, () => ((this.sub[this.aba] = k), this.desenhar()), {
          largura,
          altura: 42,
          tamanho: 17,
          cor: ativa ? 0x7fd1ff : 0x2a3560,
          corTexto: ativa ? '#1d2b53' : '#ffffff',
        }),
      );
    });
    const [titulo, chave, valor, nota] = opcoes[i];
    this.lista(titulo, rk[chave], valor, nota);
  }

  // Top 10 em duas colunas: 1º ao 5º à esquerda, 6º ao 10º à direita.
  lista(titulo, lista, valor, nota) {
    this.coluna(40, titulo, lista.slice(0, 5), valor, 1);
    this.coluna(660, '', lista.slice(5, 10), valor, 6);
    if (nota) this.camada.add(this.add.text(640, 706, nota, estilo(15, TEMA.textoSuave)).setOrigin(0.5));
  }

  // Uma lista do ranking: posição, foto, nome e o número.
  coluna(x0, titulo, lista, valor, primeiro = 1, yTopo = 200) {
    const c = this.camada;
    const altura = 690 - yTopo;
    c.add(caixa(this, x0 + 290, yTopo + altura / 2, 580, altura, { cor: TEMA.painel, raio: 20, borda: 0xffffff, bordaAlfa: 0.08 }));
    if (titulo) c.add(textoQueCabe(this, x0 + 290, yTopo + 26, titulo, 540, estiloForte(22)).setOrigin(0.5));
    if (!lista.length && primeiro === 1) {
      c.add(this.add.text(x0 + 290, yTopo + 150, 'Ninguém ainda.', estilo(18, TEMA.textoSuave)).setOrigin(0.5));
    }
    const linha = Math.min(86, (altura - 80) / Math.max(5, lista.length));
    lista.forEach((t, k) => {
      const j = JOGADOR_POR_ID[t.id];
      const y = yTopo + 92 + k * linha;
      const n = primeiro + k;
      const corPos = n === 1 ? '#ffd54f' : n === 2 ? '#e0e0e0' : n === 3 ? '#ffab76' : TEMA.textoSuave;
      c.add(this.add.text(x0 + 38, y, `${n}º`, estiloForte(24, corPos)).setOrigin(0.5));
      c.add(fotoJogador(this, x0 + 102, y, j, 30, 0xffffff, 3));
      c.add(textoQueCabe(this, x0 + 146, y, j.nome, 230, estiloForte(23)).setOrigin(0, 0.5));
      c.add(textoQueCabe(this, x0 + 556, y, valor(t), 200, estiloForte(22, '#ffe066')).setOrigin(1, 0.5));
    });
  }
}
