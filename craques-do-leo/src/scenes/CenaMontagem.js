// Montagem dos times, tudo numa tela só:
// 1) cada um escolhe o esquema tático;
// 2) um de cada vez, escolhe um craque para uma posição do seu campo
//    (arrastando a carta até a bolinha, ou tocando na bolinha e depois na carta);
// 3) quando os 22 titulares estão no lugar, os reservas são escolhidos automaticamente.
import Phaser from 'phaser';
import { carregarFotos } from '../fotos.js';
import { som } from '../som.js';
import { ERAS, JOGADOR_POR_ID, jogadoresDaEra } from '../dados/jogadores.js';
import { FORMACOES, LIMITES, POSICOES, REGIOES, AREA_LIVRE, contarPosicoes, corDaPosicao, esquemaValido, nomeDoEsquema, posicaoDaRegiao, vagasDoTime, fatorDoJogador, forcaNaVaga } from '../dados/posicoes.js';
import { BONUS_ENTROSAMENTO, calcularEntrosamento, mesmaEpocaNaSelecao } from '../dados/rivalidades.js';
import { historicoJuntos, nomeTemporada } from '../dados/carreiras.js';
import { nomePais } from '../dados/paises.js';
import { Partida, buracosNaDefesa, calcularSetores, perfilDoEsquema } from '../logica/partida.js';
import { montarParaPartida } from '../logica/escalacao.js';
import { escolherReservas, mediaDosSetores } from '../logica/reservas.js';
import { confirmar as confirmarNaTela, lugarMaisLivre, COR_ENTROSAMENTO, FONTE_FORTE, corTextoSobre, TEMA, botao, caixa, corDoFator, corHex, estilo, estiloForte, etiqueta, fotoJogador, linhaEntrosamento, telaHD, textoNome, textoQueCabe } from '../ui.js';

// Abas da lista de craques, uma por posição. O meio-campo usa tons de azul (volante escuro, meia claro).
const ABAS = [
  { id: 'GOL', nome: 'GOL', posicoes: ['GOL'] },
  { id: 'LD', nome: 'LD', posicoes: ['LD'] },
  { id: 'ZAG', nome: 'ZAG', posicoes: ['ZAG'] },
  { id: 'LE', nome: 'LE', posicoes: ['LE'] },
  { id: 'VOL', nome: 'VOL', posicoes: ['VOL'] },
  { id: 'MC', nome: 'MC', posicoes: ['MC'] },
  { id: 'MEI', nome: 'MEI', posicoes: ['MEI'] },
  { id: 'PD', nome: 'PD', posicoes: ['PD'] },
  { id: 'PE', nome: 'PE', posicoes: ['PE'] },
  { id: 'ATA', nome: 'ATA', posicoes: ['ATA'] },
];
const abaDaPosicao = (pos) => ABAS.find((a) => a.posicoes.includes(pos)).id;
const COLUNAS = 3;
const CARTA_L = 152;
const CARTA_A = 70; // 3 colunas x 7 linhas = as 21 cartas de cada aba cabem sem rolar
const LISTA_X = 12;
const LISTA_Y = 128;
const CAMPO = { x: 500, y: 52, w: 404, h: 628 };
const MINI = { x: 1000, y: 62, w: 196, h: 304 };
const contarIgual = (a, b) => a.map((v) => v.pos).sort().join() === b.map((v) => v.pos).sort().join();

export default class CenaMontagem extends Phaser.Scene {
  constructor() {
    super('CenaMontagem');
  }

  preload() {
    carregarFotos(this);
  }

  create({ estado }) {
    som.tocarTrilha('musica');
    telaHD(this);
    this.estado = estado;
    this.vez = 0;
    this.vagaParaTirar = null; // craque marcado para sair do campo
    this.aba = 'GOL';
    this.selecionado = null; // id do craque escolhido
    this.vagaSelecionada = null; // índice da vaga escolhida no campo
    this.historico = [];
    this.verTime = null; // com os times prontos: qual aparece no campo grande
    this.dicaEntrosamento = null;
    this.editor = null;

    this.camadaFundo = this.add.container(0, 0);
    this.camadaCampos = this.add.container(0, 0);
    this.camadaCartas = this.add.container(0, 0);
    this.camadaTopo = this.add.container(0, 0).setDepth(50);

    this.input.dragDistanceThreshold = 8;
    // Arrastos: cartas de craques na montagem, ou bolinhas no "Editar posicionamento".
    this.input.on('dragstart', (ponteiro, obj) => (obj.vagaEditor != null ? this.editorPegar(obj) : this.comecarArrastar(ponteiro, obj)));
    this.input.on('drag', (ponteiro, obj) => (obj.vagaEditor != null ? this.editorMover(ponteiro, obj) : this.fantasma?.setPosition(ponteiro.worldX, ponteiro.worldY)));
    this.input.on('dragend', (ponteiro, obj) => (obj.vagaEditor != null ? this.editorSoltar(ponteiro, obj) : this.soltar(ponteiro, obj)));

    // Casinha no canto: volta para "Quem vai jogar?" (onde se escolhe Atuais ou Legends). Fica em todas as fases.
    this.botaoInicio = botao(this, 1203, 22, 'Início', () => this.perguntarInicio(), { icone: 'casa', largura: 84, altura: 32, tamanho: 14, cor: 0xdfe6f5 }).setDepth(60);

    if (this.estado.times.every((t) => t.formacao)) this.faseJogadores();
    else this.faseEsquema();
  }

  perguntarInicio() {
    this.confirmar('Voltar ao início?', 'Os times montados até agora vão ser apagados. Vocês voltam para a tela de escolher nomes, cores e Atuais ou Legends.', 'Voltar', () => {
      this.scene.start('CenaJogadores', { jogadores: this.estado.times.map((t) => ({ nome: t.nome, cor: t.cor, era: t.era })) });
    });
  }

  // ---------- fase 1: esquema tático ----------

  faseEsquema() {
    this.limparTudo();
    const ti = this.estado.times.findIndex((t) => !t.formacao);
    const t = this.estado.times[ti];
    this.camadaTopo.add(this.add.text(640, 50, `${t.nome}, escolha o seu esquema tático`, estiloForte(40, corHex(t.cor))).setOrigin(0.5));
    this.camadaTopo.add(this.add.text(640, 98, 'É o desenho do time em campo. Depois vocês escolhem os craques para cada posição.', estilo(20, TEMA.textoSuave)).setOrigin(0.5));
    Object.keys(FORMACOES).forEach((f, i) => {
      const x = 170 + (i % 4) * 313;
      const y = 175 + Math.floor(i / 4) * 272 + 125;
      const fundo = caixa(this, x, y, 290, 260, { cor: TEMA.painel, raio: 20, borda: 0xffffff, bordaAlfa: 0.1 });
      fundo.setInteractive({ useHandCursor: true });
      fundo.on('pointerover', () => fundo.mudar({ borda: TEMA.amarelo, bordaAlfa: 1, larguraBorda: 4 }));
      fundo.on('pointerout', () => fundo.mudar({ borda: 0xffffff, bordaAlfa: 0.1, larguraBorda: 2 }));
      fundo.on('pointerdown', () => {
        t.formacao = f;
        t.vagas = null;
        if (this.estado.times.every((tt) => tt.formacao)) this.faseJogadores();
        else this.faseEsquema();
      });
      this.camadaTopo.add(fundo);
      this.camadaTopo.add(this.add.text(x - 130, y - 12, f, estiloForte(28)).setOrigin(0, 0.5));
      const c = { x: x - 8, y: y - 110, w: 142, h: 220 };
      this.desenharGramado(this.camadaTopo, c, t.cor);
      for (const v of FORMACOES[f]) {
        const p = this.naTela(c, v);
        this.camadaTopo.add(this.add.circle(p.x, p.y, 8, t.cor).setStrokeStyle(2, 0xffffff));
      }
      // Lápis: abre o "Editar posicionamento" começando desta formação.
      this.camadaTopo.add(botao(this, x - 76, y + 96, 'Mudar', () => this.faseEditar(ti, FORMACOES[f], f), { icone: 'lapis', largura: 120, altura: 40, tamanho: 16, cor: 0xdfe6f5 }));
    });
  }

  // ---------- fase 1b: editar posicionamento (esquema livre) ----------
  // Arrastando as bolinhas pelo campo. A região onde a bolinha fica decide a posição.
  // Só antes de escolher os craques: durante o jogo o esquema não muda.

  faseEditar(ti, vagasIniciais, nomeBase = null) {
    this.limparTudo();
    const t = this.estado.times[ti];
    const copia = (vs) => vs.map((v) => ({ ...v }));
    this.editor = { ti, inicial: copia(vagasIniciais), vagas: copia(vagasIniciais), nomeBase, arrastando: null };
    this.camadaFundo.add(this.add.text(640, 34, `${t.nome}, arraste as bolinhas`, estiloForte(34, corHex(t.cor))).setOrigin(0.5));
    this.camadaFundo.add(this.add.text(640, 74, 'A cor do lugar no campo é a posição do jogador.', estilo(18, TEMA.textoSuave)).setOrigin(0.5));
    this.camadaFundo.add([
      botao(this, 1120, 662, 'Pronto', () => this.editorConfirmar(), { icone: 'ok', largura: 200, altura: 56, tamanho: 24, cor: 0x69f0ae, corTexto: '#0b1026' }),
      botao(this, 1120, 596, 'Do começo', () => this.faseEditar(ti, this.editor.inicial, nomeBase), { icone: 'revanche', largura: 200, altura: 44, tamanho: 17, cor: 0xdfe6f5 }),
      botao(this, 1120, 540, 'Voltar', () => this.editorSair(), { icone: 'voltar', largura: 200, altura: 44, tamanho: 17, cor: 0xdfe6f5 }),
    ]);
    this.editorDesenhar();
  }

  get campoEditor() {
    return { x: 440, y: 104, w: 400, h: 600 };
  }

  // Ponto da tela -> lugar no campo (o contrário de naTela), dentro da área permitida.
  editorParaCampo(px, py) {
    const c = this.campoEditor;
    const y = ((px - c.x) / c.w - 0.1) / 0.8;
    const x = ((c.y + c.h - py) / c.h - 0.06) / 1.22;
    return { x: Phaser.Math.Clamp(x, AREA_LIVRE.xMin, AREA_LIVRE.xMax), y: Phaser.Math.Clamp(y, AREA_LIVRE.yMin, AREA_LIVRE.yMax) };
  }

  // Cabe mais um jogador nesta posição? (sem contar a bolinha que está sendo movida)
  editorCabe(pos, i) {
    const n = this.editor.vagas.filter((v, k) => k !== i && v.pos === pos).length;
    return n < (LIMITES[pos] ?? 0);
  }

  editorDesenhar() {
    this.camadaCampos.removeAll(true);
    const ed = this.editor;
    const t = this.estado.times[ed.ti];
    const c = this.campoEditor;
    this.desenharGramado(this.camadaCampos, c, t.cor, 5);
    // Regiões coloridas: cada uma é uma posição.
    const g = this.add.graphics();
    const telaX = (y) => (y <= 0 ? c.x : y >= 1 ? c.x + c.w : c.x + (0.1 + y * 0.8) * c.w);
    const telaY = (x) => Math.max(c.y, c.y + c.h - (0.06 + x * 1.22) * c.h);
    for (const r of REGIOES) {
      const x1 = telaX(r.y[0]);
      const x2 = telaX(r.y[1]);
      const y1 = telaY(r.x[1]);
      const y2 = telaY(r.x[0]);
      const cor = corDaPosicao(r.pos);
      g.fillStyle(cor, 0.32).fillRect(x1, y1, x2 - x1, y2 - y1);
      g.lineStyle(2, 0xffffff, 0.35).strokeRect(x1, y1, x2 - x1, y2 - y1);
      this.camadaCampos.add(this.add.text(x1 + 6, y1 + 4, r.pos, estiloForte(15, '#ffffff', { stroke: '#0b1026', strokeThickness: 3 })).setAlpha(0.8));
    }
    this.camadaCampos.addAt(g, 2);

    // Bolinhas
    ed.vagas.forEach((v, i) => {
      const p = this.naTela(c, v);
      const b = this.add.container(p.x, p.y);
      b.add(this.add.circle(0, 3, 25, 0x000000, 0.3));
      b.circulo = this.add.circle(0, 0, 24, corDaPosicao(v.pos)).setStrokeStyle(3, 0xffffff);
      b.rotulo = this.add.text(0, 0, v.pos, estiloForte(16, '#ffffff', { stroke: '#0b1026', strokeThickness: 3 })).setOrigin(0.5);
      b.add([b.circulo, b.rotulo]);
      if (v.pos !== 'GOL') {
        b.vagaEditor = i;
        b.setSize(56, 56).setInteractive({ useHandCursor: true, draggable: true });
      }
      this.camadaCampos.add(b);
    });

    // Painel da esquerda: quantos de cada posição (bolinhas cheias) e o limite (bolinhas vazias).
    this.camadaCampos.add(caixa(this, 210, 400, 380, 600, { cor: TEMA.painel, raio: 20, borda: 0xffffff, bordaAlfa: 0.08 }));
    this.camadaCampos.add(this.add.text(210, 128, 'Posições', estiloForte(24)).setOrigin(0.5));
    const n = contarPosicoes(ed.vagas);
    ['GOL', 'LE', 'ZAG', 'LD', 'VOL', 'MC', 'MEI', 'PE', 'ATA', 'PD'].forEach((pos, k) => {
      const y = 176 + k * 50;
      const cor = corDaPosicao(pos);
      this.camadaCampos.add(etiqueta(this, 66, y, pos, cor, { largura: 58, altura: 32, tamanho: 16, corTexto: '#ffffff' }));
      for (let q = 0; q < LIMITES[pos]; q++) {
        const cheio = q < (n[pos] ?? 0);
        this.camadaCampos.add(this.add.circle(122 + q * 36, y, 13, cheio ? cor : 0xffffff, cheio ? 1 : 0.08).setStrokeStyle(2, 0xffffff, cheio ? 0.9 : 0.35));
      }
      this.camadaCampos.add(this.add.text(370, y, POSICOES[pos].nome, estilo(12, TEMA.textoSuave)).setOrigin(1, 0.5));
    });

    // Painel da direita: nome do esquema e o jeito do time (defesa, meio, ataque).
    const perfil = perfilDoEsquema(ed.vagas);
    this.camadaCampos.add(caixa(this, 1070, 270, 340, 330, { cor: TEMA.painel, raio: 20, borda: 0xffffff, bordaAlfa: 0.08 }));
    this.camadaCampos.add(this.add.text(1070, 136, this.editorNome(), estiloForte(40, corHex(t.cor))).setOrigin(0.5));
    this.camadaCampos.add(this.add.text(1070, 180, 'Jeito do time', estiloForte(18, TEMA.textoSuave)).setOrigin(0.5));
    const gb = this.add.graphics();
    [
      ['Defesa', 'def'],
      ['Meio', 'meio'],
      ['Ataque', 'ata'],
    ].forEach(([rotulo, chave], k) => {
      const y = 226 + k * 62;
      const larg = 280;
      const x0 = 930;
      this.camadaCampos.add(this.add.text(x0, y - 16, rotulo, estiloForte(16)).setOrigin(0, 0.5));
      // A marca do meio é um time "normal" (4-3-3). Mais para a direita: mais forte nessa parte do jogo.
      const v = Phaser.Math.Clamp(perfil[chave] / 2, 0, 1);
      const cor = perfil[chave] >= 1.12 ? 0x69f0ae : perfil[chave] <= 0.88 ? 0xff7043 : 0xffd54f;
      gb.fillStyle(0xffffff, 0.1).fillRoundedRect(x0, y, larg, 16, 8);
      gb.fillStyle(cor, 1).fillRoundedRect(x0, y, Math.max(16, larg * v), 16, 8);
      gb.lineStyle(3, 0xffffff, 0.9).lineBetween(x0 + larg / 2, y - 5, x0 + larg / 2, y + 21);
    });
    this.camadaCampos.add(gb);
    // Defesa furada (só 1 zagueiro, sem laterais...): avisa em vermelho, porque o time vai levar muitos gols.
    const furos = buracosNaDefesa(ed.vagas).motivos;
    if (furos.length) {
      this.camadaCampos.add(textoQueCabe(this, 1070, 398, '⚠️ Defesa furada!', 300, estiloForte(18, '#ff8a80')).setOrigin(0.5));
      this.camadaCampos.add(textoQueCabe(this, 1070, 420, furos.join(', '), 300, estilo(13, '#ffcdd2')).setOrigin(0.5));
    } else {
      this.camadaCampos.add(this.add.text(1070, 410, 'A risca branca é um time equilibrado.', estilo(13, TEMA.textoSuave)).setOrigin(0.5));
    }
  }

  editorNome() {
    const ed = this.editor;
    const nome = nomeDoEsquema(ed.vagas);
    // Mesmas posições da formação de onde começou: mantém o nome dela (ex.: 4-1-4-1).
    if (ed.nomeBase && contarIgual(FORMACOES[ed.nomeBase], ed.vagas)) return ed.nomeBase;
    return nome;
  }

  editorPegar(b) {
    this.editor.arrastando = b.vagaEditor;
    b.setDepth(100);
    b.setScale(1.15);
    this.camadaCampos.bringToTop(b);
  }

  editorMover(ponteiro, b) {
    const i = b.vagaEditor;
    const c = this.campoEditor;
    const lugar = this.editorParaCampo(ponteiro.worldX, ponteiro.worldY);
    const p = this.naTela(c, lugar);
    b.setPosition(p.x, p.y);
    const pos = posicaoDaRegiao(lugar.x, lugar.y);
    const pode = this.editorCabe(pos, i);
    b.circulo.setFillStyle(pode ? corDaPosicao(pos) : 0x555555).setStrokeStyle(pode ? 3 : 5, pode ? 0xffffff : 0xff5252);
    b.rotulo.setText(pode ? pos : '✖');
  }

  editorSoltar(ponteiro, b) {
    const ed = this.editor;
    const i = b.vagaEditor;
    ed.arrastando = null;
    const c = this.campoEditor;
    const lugar = this.editorParaCampo(ponteiro.worldX, ponteiro.worldY);
    const pos = posicaoDaRegiao(lugar.x, lugar.y);
    const p = this.naTela(c, lugar);
    // Não pode ficar em cima de outra bolinha.
    const encostada = ed.vagas.some((v, k) => {
      if (k === i) return false;
      const q = this.naTela(c, v);
      return Phaser.Math.Distance.Between(p.x, p.y, q.x, q.y) < 46;
    });
    if (this.editorCabe(pos, i) && !encostada) ed.vagas[i] = { pos, x: lugar.x, y: lugar.y };
    this.editorDesenhar();
  }

  editorConfirmar() {
    const ed = this.editor;
    if (!esquemaValido(ed.vagas)) return;
    const t = this.estado.times[ed.ti];
    t.vagas = ed.vagas.map((v) => ({ ...v }));
    t.formacao = this.editorNome();
    t.titulares = Array(11).fill(null);
    this.editorSair();
  }

  editorSair() {
    this.editor = null;
    if (this.estado.times.every((tt) => tt.formacao)) this.faseJogadores();
    else this.faseEsquema();
  }

  // ---------- fase 2: escolha dos jogadores ----------

  faseJogadores() {
    this.limparTudo();
    this.titulo = this.add.text(LISTA_X, 8, '', estiloForte(30));
    this.dica = this.add.text(LISTA_X, 50, '', estilo(15, TEMA.textoSuave, { wordWrap: { width: 470 } }));
    this.camadaFundo.add([this.titulo, this.dica]);
    this.abas = ABAS.map((aba, i) => {
      const cor = corDaPosicao(aba.posicoes[0]);
      const b = botao(this, LISTA_X + 23 + i * 47.4, 106, aba.nome, () => this.mudarAba(aba.id), { largura: 45, altura: 30, cor, corTexto: '#ffffff', tamanho: 13 });
      this.camadaFundo.add(b);
      return b;
    });
    this.botaoDesfazer = botao(this, 1180, 670, 'Desfazer\núltimo jogador', () => this.desfazer(), { largura: 150, altura: 48, tamanho: 14, cor: 0xdfe6f5, icone: 'voltar' });
    this.camadaFundo.add(this.botaoDesfazer);
    // Antes do primeiro craque do time da vez, ainda dá para mexer no posicionamento.
    this.botaoPosicionamento = botao(this, 1015, 670, 'Posicionamento', () => this.faseEditar(this.vez, vagasDoTime(this.timeDaVez), this.timeDaVez.vagas ? null : this.timeDaVez.formacao), {
      icone: 'lapis',
      largura: 160,
      altura: 44,
      tamanho: 15,
      cor: 0xdfe6f5,
    });
    this.camadaFundo.add(this.botaoPosicionamento);
    // Antes da primeira escolha: sortear os dois times. Depois: apagar tudo e recomeçar.
    this.botaoAleatorio = botao(this, 135, 694, 'Aleatório', () => this.perguntarAleatorio(), { icone: 'trocar', largura: 230, altura: 36, tamanho: 15, cor: 0xdfe6f5 });
    this.botaoApagar = botao(this, 370, 694, 'Apagar tudo', () => this.perguntarApagar(), { icone: 'voltar', largura: 200, altura: 36, tamanho: 15, cor: 0xffcdd2 });
    this.camadaFundo.add([this.botaoAleatorio, this.botaoApagar]);
    this.atualizar();
  }

  limparTudo() {
    [this.camadaFundo, this.camadaCampos, this.camadaCartas, this.camadaTopo].forEach((c) => c.removeAll(true));
  }

  // Time mostrado no campo grande: durante a escolha é o da vez; com tudo escolhido, dá para alternar.
  get indiceNoCampo() {
    return this.completo() && this.verTime != null ? this.verTime : this.vez;
  }

  get timeDaVez() {
    return this.estado.times[this.vez];
  }

  mudarAba(pos) {
    this.aba = pos;
    this.desenharCartas();
  }

  donoDe(id) {
    return this.estado.times.findIndex((t) => t.titulares.includes(id));
  }

  completo() {
    return this.estado.times.every((t) => t.titulares.every((id) => id != null));
  }

  // Campo em pé: o gol do time fica embaixo e o ataque em cima.
  naTela(c, vaga) {
    return { x: c.x + (0.1 + vaga.y * 0.8) * c.w, y: c.y + c.h - (0.06 + vaga.x * 1.22) * c.h };
  }

  // ---------- cliques e arrastos ----------

  clicarVaga(i) {
    if (this.completo() || this.timeDaVez.titulares[i] != null) return;
    this.vagaParaTirar = null;
    if (this.selecionado != null) {
      this.colocar(i, this.selecionado);
      return;
    }
    this.vagaSelecionada = this.vagaSelecionada === i ? null : i;
    if (this.vagaSelecionada != null) this.aba = abaDaPosicao(vagasDoTime(this.timeDaVez)[i].pos);
    this.atualizar();
  }

  clicarCarta(id) {
    this.vagaParaTirar = null;
    if (this.vagaSelecionada != null) {
      this.colocar(this.vagaSelecionada, id);
      return;
    }
    this.selecionado = this.selecionado === id ? null : id;
    this.atualizar();
  }

  comecarArrastar(ponteiro, carta) {
    this.arrastou = true;
    this.selecionado = carta.idJogador;
    this.vagaSelecionada = null;
    carta.setAlpha(0.5);
    this.fantasma = fotoJogador(this, ponteiro.worldX, ponteiro.worldY, JOGADOR_POR_ID[carta.idJogador], 28, 0xffeb3b, 4).setDepth(200);
    this.desenharCampos();
  }

  soltar(ponteiro, carta) {
    const fantasma = this.fantasma;
    this.fantasma = null;
    fantasma?.destroy();
    carta.setAlpha(1);
    let melhor = null;
    vagasDoTime(this.timeDaVez).forEach((vaga, i) => {
      if (this.timeDaVez.titulares[i] != null) return;
      const p = this.naTela(CAMPO, vaga);
      const d = Phaser.Math.Distance.Between(p.x, p.y, ponteiro.worldX, ponteiro.worldY);
      if (d < 60 && (!melhor || d < melhor.d)) melhor = { i, d };
    });
    if (melhor) this.colocar(melhor.i, carta.idJogador);
    else this.desenharCampos();
  }

  colocar(i, id) {
    const times = this.estado.times;
    times[this.vez].titulares[i] = id;
    this.historico.push({ ti: this.vez, i });
    this.vagaParaTirar = null;
    this.selecionado = null;
    this.vagaSelecionada = null;
    const outro = 1 - this.vez;
    if (times[outro].titulares.some((x) => x == null)) this.vez = outro;
    this.ajustarAba();
    this.atualizar();
  }

  // Se o time da vez já preencheu as vagas da aba aberta, pula para uma aba que ainda tem vaga.
  ajustarAba() {
    const t = this.timeDaVez;
    const vagas = vagasDoTime(t);
    const livres = vagas.filter((v, i) => t.titulares[i] == null).map((v) => abaDaPosicao(v.pos));
    if (!livres.length || livres.includes(this.aba)) return;
    const ordem = ABAS.map((a) => a.id);
    const atual = ordem.indexOf(this.aba);
    // A aba livre mais perto da que estava aberta.
    this.aba = livres.sort((a, b) => Math.abs(ordem.indexOf(a) - atual) - Math.abs(ordem.indexOf(b) - atual))[0];
  }

  // Com os times prontos, quem está no campo grande pode trocar 1 craque (uma vez por time).
  podeTrocarNoFim(ti) {
    return this.completo() && !this.estado.times[ti].trocaFinal;
  }

  marcarParaTirar(i) {
    if (this.completo()) {
      this.vez = this.indiceNoCampo;
      this.verTime = this.vez;
    }
    this.vagaParaTirar = i;
    this.selecionado = null;
    this.vagaSelecionada = null;
    this.atualizar();
  }

  // Tira um craque do campo. A vez continua do mesmo time: ele escolhe outro para jogar.
  tirar(i) {
    const trocaFinal = this.completo();
    if (trocaFinal) {
      this.vez = this.indiceNoCampo;
      this.verTime = null;
    }
    const t = this.timeDaVez;
    const id = t.titulares[i];
    if (id == null) return;
    t.titulares[i] = null;
    if (trocaFinal) {
      t.trocaFinal = true;
      this.estado.times.forEach((tt) => (tt.reservas = []));
    }
    this.historico.push({ ti: this.vez, i, tirado: id, trocaFinal });
    this.vagaParaTirar = null;
    this.vagaSelecionada = i;
    this.aba = abaDaPosicao(vagasDoTime(t)[i].pos);
    this.atualizar();
  }

  desfazer() {
    const ultimo = this.historico.pop();
    if (!ultimo) return;
    this.verTime = null;
    this.esconderDica();
    this.vagaParaTirar = null;
    if (ultimo.tirado != null) {
      // Desfazer uma retirada: o craque volta para a mesma vaga.
      this.estado.times[ultimo.ti].titulares[ultimo.i] = ultimo.tirado;
      if (ultimo.trocaFinal) this.estado.times[ultimo.ti].trocaFinal = false;
      this.vez = ultimo.ti;
      this.selecionado = null;
      this.vagaSelecionada = null;
      this.atualizar();
      return;
    }
    this.estado.times[ultimo.ti].titulares[ultimo.i] = null;
    this.estado.times.forEach((t) => (t.reservas = []));
    this.vez = ultimo.ti;
    this.selecionado = null;
    this.vagaSelecionada = null;
    this.atualizar();
  }

  // ---------- sortear / apagar ----------

  perguntarAleatorio() {
    const t = this.timeDaVez;
    const escolhidos = t.titulares.filter((id) => id != null).length;
    this.confirmar(
      `Aleatório para ${t.nome}?`,
      `${escolhidos ? `Os ${11 - escolhidos} craques que faltam` : 'O time todo'} de ${t.nome} vai ser sorteado. A graça desse jogo é você montar o seu elenco junto com a pessoa que está ao seu lado.`,
      'Sortear',
      () => this.gerarAleatorio(this.vez),
    );
  }

  // Completa só o time da vez: cada vaga vazia recebe um craque sorteado daquela posição (da época do time).
  gerarAleatorio(ti = this.vez) {
    const times = this.estado.times;
    const t = times[ti];
    const usados = new Set(times.flatMap((x) => x.titulares).filter((id) => id != null));
    const sortear = (lista) => lista[Math.floor(Math.random() * lista.length)];
    vagasDoTime(t).forEach((vaga, k) => {
      if (t.titulares[k] != null) return;
      const livres = jogadoresDaEra(t.era).filter((j) => !usados.has(j.id));
      const j = sortear(livres.filter((x) => x.pos === vaga.pos)) ?? sortear(livres);
      usados.add(j.id);
      t.titulares[k] = j.id;
      this.historico.push({ ti, i: k });
    });
    // A vez passa para o outro time, se ele ainda tiver vagas.
    if (times[1 - ti].titulares.some((id) => id == null)) this.vez = 1 - ti;
    this.verTime = null;
    this.selecionado = null;
    this.vagaSelecionada = null;
    this.vagaParaTirar = null;
    this.ajustarAba();
    this.atualizar();
  }

  perguntarApagar() {
    this.confirmar('Apagar tudo?', 'Tem certeza? Os 2 times são apagados juntos, para ninguém sair na frente, e a escolha começa de novo.', 'Apagar', () => this.apagarTudo());
  }

  apagarTudo() {
    this.estado.times.forEach((t) => {
      t.titulares = Array(11).fill(null);
      t.reservas = [];
      t.trocaFinal = false;
    });
    this.historico = [];
    this.vez = 0;
    this.verTime = null;
    this.selecionado = null;
    this.vagaSelecionada = null;
    this.vagaParaTirar = null;
    this.aba = 'GOL';
    this.atualizar();
  }

  // Janelinha de "tem certeza?" com Sim e Não.
  confirmar(titulo, texto, rotuloSim, aoSim) {
    confirmarNaTela(this, titulo, texto, rotuloSim, aoSim);
  }

  // ---------- desenho ----------

  atualizar() {
    if (this.completo()) {
      this.titulo.setText('Titulares escolhidos!').setColor('#ffffff');
      this.dica.setText('');
    } else {
      const era = ERAS[this.timeDaVez.era] ?? ERAS.atuais;
      this.titulo.setText(`Vez de ${this.timeDaVez.nome} ${era.icone}`).setColor(corHex(this.timeDaVez.cor));
      this.dica.setText(
        this.vagaParaTirar != null
          ? 'Toque de novo no craque (ou no X) para tirar ele do campo.'
          : this.vagaSelecionada != null
          ? 'Agora toque no craque que vai jogar nessa posição.'
          : 'Arraste um craque até uma bolinha do campo, ou toque numa bolinha vazia.',
      );
    }
    this.botaoDesfazer.setAtivo(this.historico.length > 0);
    this.botaoPosicionamento.setVisible(!this.completo() && this.timeDaVez.titulares.every((id) => id == null));
    const nada = this.estado.times.every((t) => t.titulares.every((id) => id == null));
    // Aleatório é de cada time: completa só o time da vez (do começo ou depois de já ter escolhido alguns).
    this.botaoAleatorio.setVisible(!this.completo());
    if (!this.completo()) this.botaoAleatorio.setTexto(`Aleatório: ${this.timeDaVez.nome}`);
    this.botaoApagar.setVisible(!nada && !this.completo()); // com tudo pronto, ele fica no quadro dos reservas
    this.abas.forEach((aba, i) => aba.setAlpha(ABAS[i].id === this.aba ? 1 : 0.45));
    this.desenharCartas();
    this.desenharCampos();
    this.camadaTopo.removeAll(true);
    if (this.completo()) this.mostrarReservas();
  }

  desenharCartas() {
    this.camadaCartas.removeAll(true);
    this.abas?.forEach((aba, i) => aba.setAlpha(ABAS[i].id === this.aba ? 1 : 0.45));
    const posicoes = ABAS.find((a) => a.id === this.aba).posicoes;
    const lista = jogadoresDaEra(this.timeDaVez.era).filter((j) => posicoes.includes(j.pos)).sort((a, b) => a.curto.localeCompare(b.curto, 'pt')); // ordem alfabética: a nota não entrega quem é o melhor
    lista.forEach((j, k) => {
      const x = LISTA_X + (k % COLUNAS) * (CARTA_L + 6) + CARTA_L / 2;
      const y = LISTA_Y + Math.floor(k / COLUNAS) * (CARTA_A + 7) + CARTA_A / 2;
      this.camadaCartas.add(this.criarCarta(x, y, j));
    });
  }

  criarCarta(x, y, j) {
    const c = this.add.container(x, y);
    c.idJogador = j.id;
    const dono = this.donoDe(j.id);
    const marcada = this.selecionado === j.id;
    const fundo = caixa(this, 0, 0, CARTA_L, CARTA_A, {
      cor: dono >= 0 ? 0x2a3563 : 0xffffff,
      cor2: dono >= 0 ? 0x222b52 : 0xe6ebf7,
      raio: 12,
      sombra: 0.35,
      brilho: 0,
      borda: marcada ? TEMA.amarelo : null,
      larguraBorda: 4,
    });
    c.add(fundo);
    // Faixa colorida na esquerda mostra a posição (no meio-campo, tons de azul).
    c.add(caixa(this, -CARTA_L / 2 + 4, 0, 5, CARTA_A - 16, { cor: corDaPosicao(j.pos), raio: 3, sombra: 0, brilho: 0 }));
    c.add(fotoJogador(this, -CARTA_L / 2 + 30, 0, j, 22, dono >= 0 ? this.estado.times[dono].cor : corDaPosicao(j.pos), 3));
    const corNome = dono >= 0 ? '#ffffff' : '#1d2b53';
    c.add(textoNome(this, -CARTA_L / 2 + 56, -12, j.curto, 62, estilo(14, corNome, { fontFamily: FONTE_FORTE })).setOrigin(0, 0.5));
    c.add(etiqueta(this, -CARTA_L / 2 + 71, 16, j.pos, corDaPosicao(j.pos), { corTexto: '#ffffff' }));
    if (dono >= 0) c.add(textoQueCabe(this, -CARTA_L / 2 + 90, 16, this.estado.times[dono].nome, 40, estilo(10, '#ffffff')).setOrigin(0, 0.5));
    c.add(this.add.text(CARTA_L / 2 - 6, -12, String(j.forca), estilo(22, corNome, { fontFamily: FONTE_FORTE })).setOrigin(1, 0.5));
    if (this.vagaSelecionada != null && dono < 0) {
      const vaga = vagasDoTime(this.timeDaVez)[this.vagaSelecionada];
      c.add(etiqueta(this, CARTA_L / 2 - 20, 16, String(forcaNaVaga(j, vaga.pos)), corDoFator(fatorDoJogador(j, vaga.pos)), { tamanho: 11 }));
    }
    if (dono >= 0) {
      c.setAlpha(0.5);
    } else if (!this.completo()) {
      c.setSize(CARTA_L, CARTA_A).setInteractive({ useHandCursor: true, draggable: true });
      c.on('pointerdown', () => (this.arrastou = false));
      c.on('pointerup', () => !this.arrastou && this.clicarCarta(j.id));
    }
    return c;
  }

  desenharGramado(camada, c, corBorda, larguraBorda = 2) {
    camada.add(caixa(this, c.x + c.w / 2, c.y + c.h / 2, c.w + 10, c.h + 10, { cor: corBorda, raio: 10, brilho: 0, sombra: 0.55 }));
    const g = this.add.graphics();
    const faixas = 8;
    for (let i = 0; i < faixas; i++) {
      g.fillStyle(i % 2 ? 0x2f9e44 : 0x37b24d).fillRect(c.x, c.y + (c.h / faixas) * i, c.w, c.h / faixas);
    }
    g.lineStyle(2, 0xffffff, 0.75);
    g.strokeRect(c.x, c.y, c.w, c.h);
    g.lineBetween(c.x, c.y + c.h / 2, c.x + c.w, c.y + c.h / 2);
    g.strokeCircle(c.x + c.w / 2, c.y + c.h / 2, c.w * 0.13);
    g.strokeRect(c.x + c.w * 0.2, c.y, c.w * 0.6, c.h * 0.16);
    g.strokeRect(c.x + c.w * 0.2, c.y + c.h * 0.84, c.w * 0.6, c.h * 0.16);
    camada.add(g);
  }

  desenharCampos() {
    this.camadaCampos.removeAll(true);
    this.esconderDica();
    const iCampo = this.indiceNoCampo;
    const t = this.estado.times[iCampo];
    const outro = this.estado.times[1 - iCampo];
    const pronto = this.completo();
    const vagas = vagasDoTime(t);
    const campo = vagas.map((vaga, i) => ({ jogador: JOGADOR_POR_ID[t.titulares[i]], vaga }));
    const { bonus, pares } = calcularEntrosamento(campo);

    // Campo grande do time da vez
    const preenchidos = t.titulares.filter((x) => x != null).length;
    this.camadaCampos.add(this.add.text(CAMPO.x + CAMPO.w / 2, 26, `${t.nome}  ·  ${t.formacao}  ·  ${preenchidos}/11`, estiloForte(24, corHex(t.cor))).setOrigin(0.5));
    this.desenharGramado(this.camadaCampos, CAMPO, this.completo() ? 0x546e7a : t.cor, 5);
    const linhas = this.add.graphics();
    for (const [a, b, motivo] of pares) {
      const pa = this.naTela(CAMPO, vagas[a]);
      const pb = this.naTela(CAMPO, vagas[b]);
      linhaEntrosamento(linhas, pa.x, pa.y, pb.x, pb.y, motivo, 5);
    }
    this.camadaCampos.add(linhas);
    // Com os times prontos: passar o mouse (ou tocar) numa linha mostra de onde vem o entrosamento.
    if (pronto) {
      for (const [a, b, motivo] of pares) {
        const pa = this.naTela(CAMPO, vagas[a]);
        const pb = this.naTela(CAMPO, vagas[b]);
        const comp = Phaser.Math.Distance.Between(pa.x, pa.y, pb.x, pb.y);
        if (comp < 70) continue;
        const alvo = this.add
          .rectangle((pa.x + pb.x) / 2, (pa.y + pb.y) / 2, comp - 60, 20, 0xffffff, 0.001)
          .setRotation(Math.atan2(pb.y - pa.y, pb.x - pa.x))
          .setInteractive({ useHandCursor: true });
        const mostrar = (ponteiro) => this.mostrarDica(campo[a].jogador, campo[b].jogador, motivo, pa, pb, ponteiro);
        alvo.on('pointerover', mostrar);
        alvo.on('pointerdown', mostrar);
        alvo.on('pointerout', () => this.esconderDica());
        this.camadaCampos.add(alvo);
      }
    }
    const previa = this.selecionado != null ? JOGADOR_POR_ID[this.selecionado] : null;
    this.lugaresBonus = this.lugaresDosBonus(vagas, campo, bonus);
    vagas.forEach((vaga, i) => this.desenharVaga(i, vaga, campo[i].jogador, bonus[i], previa));

    // Campo pequeno do adversário
    this.camadaCampos.add(textoQueCabe(this, MINI.x - 4, 30, pronto ? outro.nome : `Adversário: ${outro.nome}`, 150, estiloForte(18, corHex(outro.cor))).setOrigin(0, 0.5));
    this.desenharGramado(this.camadaCampos, MINI, outro.cor);
    const vagasOutro = vagasDoTime(outro);
    const campoOutro = vagasOutro.map((vaga, i) => ({ jogador: JOGADOR_POR_ID[outro.titulares[i]], vaga }));
    const linhasOutro = this.add.graphics();
    const entOutro = calcularEntrosamento(campoOutro);
    for (const [a, b, motivo] of entOutro.pares) {
      const pa = this.naTela(MINI, vagasOutro[a]);
      const pb = this.naTela(MINI, vagasOutro[b]);
      linhaEntrosamento(linhasOutro, pa.x, pa.y, pb.x, pb.y, motivo, 3);
    }
    this.camadaCampos.add(linhasOutro);
    // Etiquetas de bônus do campinho: cada uma no canto mais livre em volta da foto.
    const posOutro = vagasOutro.map((v) => this.naTela(MINI, v));
    const ocupadosMini = posOutro.map((q, i) => ({ x: q.x, y: q.y, w: 28, h: 28, dono: i }));
    const lugarMini = (p, i) => {
      const c = (dx, dy) => ({ x: p.x + dx, y: p.y + dy, w: 20, h: 14 });
      const outros = ocupadosMini.filter((o) => o.dono !== i);
      const l = lugarMaisLivre([c(20, -12), c(-20, -12), c(20, 12), c(-20, 12), c(25, 0), c(-25, 0), c(0, -22), c(0, 22)], outros, MINI);
      ocupadosMini.push(l);
      return l;
    };
    vagasDoTime(outro).forEach((vaga, i) => {
      const p = this.naTela(MINI, vaga);
      const j = JOGADOR_POR_ID[outro.titulares[i]];
      if (!j) {
        this.camadaCampos.add(this.add.circle(p.x, p.y, 7, 0xffffff, 0.6)); // vaga ainda vazia
        return;
      }
      this.camadaCampos.add(fotoJogador(this, p.x, p.y, j, 13, outro.cor, 2));
      if (entOutro.bonus[i] > 0) {
        const l = lugarMini(p, i);
        this.camadaCampos.add(
          this.add.text(l.x, l.y, `+${entOutro.bonus[i]}`, estilo(11, '#69f0ae', { fontFamily: FONTE_FORTE, stroke: '#0b1026', strokeThickness: 3 })).setOrigin(0.5),
        );
      }
    });
    // Com os times prontos: tocar no campinho (ou no botão) troca o time que aparece no campo grande.
    if (pronto) {
      const trocar = () => {
        this.verTime = 1 - iCampo;
        this.desenharCampos();
      };
      const zona = this.add.rectangle(MINI.x + MINI.w / 2, MINI.y + MINI.h / 2, MINI.w + 10, MINI.h + 10, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
      zona.on('pointerdown', trocar);
      this.camadaCampos.add(zona);
      // Botão em pé, ao lado do campinho (como o banco de reservas), para não tampar nenhum jogador.
      const b = botao(this, MINI.x + MINI.w + 30, MINI.y + MINI.h / 2, `Ver time de ${outro.nome}`, trocar, { icone: 'trocar', largura: MINI.h - 20, altura: 40, tamanho: 15, cor: outro.cor, corTexto: corTextoSobre(outro.cor) });
      b.setAngle(-90);
      this.camadaCampos.add(b);
    }

    // Força dos dois times
    const y0 = 395;
    this.camadaCampos.add(caixa(this, 1098, 502, 330, 262, { cor: TEMA.painel, raio: 18, borda: 0xffffff, bordaAlfa: 0.07 }));
    this.camadaCampos.add(this.add.text(1098, y0, 'Força dos times', estiloForte(20)).setOrigin(0.5));
    // Calcula a força de cada setor dos dois times.
    const dados = this.estado.times.map((tt) => {
      const cp = vagasDoTime(tt).map((vaga, i) => ({ jogador: JOGADOR_POR_ID[tt.titulares[i]], vaga }));
      const ent = calcularEntrosamento(cp);
      cp.forEach((e, i) => (e.entrosamento = ent.bonus[i]));
      return { tt, s: calcularSetores(cp), n: ent.pares.length };
    });
    // Nome de cada time e quantos entrosamentos ele já tem.
    dados.forEach(({ tt, n }, k) => {
      const x = k === 0 ? 945 : 1105;
      const y = y0 + 30;
      this.camadaCampos.add(this.add.rectangle(x + 6, y, 12, 12, tt.cor).setStrokeStyle(1, 0xffffff, 0.6));
      this.camadaCampos.add(textoNome(this, x + 18, y, tt.nome, 80, estiloForte(16, corHex(tt.cor))).setOrigin(0, 0.5));
      const ge = this.add.graphics();
      linhaEntrosamento(ge, x + 102, y, x + 124, y, 'verde', 4);
      this.camadaCampos.add(ge);
      this.camadaCampos.add(this.add.text(x + 128, y, String(n), estiloForte(16, n ? '#69f0ae' : TEMA.textoSuave)).setOrigin(0, 0.5));
    });
    // Barras de 0 a 100 de cada setor, um time em cima do outro.
    const xBarra = 1000;
    const larg = 210;
    [
      ['Def', 'def'],
      ['Meio', 'meio'],
      ['Ata', 'ata'],
    ].forEach(([rotulo, chave], r) => {
      const y = y0 + 62 + r * 38;
      this.camadaCampos.add(this.add.text(945, y, rotulo, estiloForte(16)).setOrigin(0, 0.5));
      const g = this.add.graphics();
      dados.forEach(({ tt, s }, k) => {
        const v = Math.max(0, Math.min(100, Math.round(s[chave])));
        const yb = y - 10 + k * 14;
        g.fillStyle(0xffffff, 0.08).fillRoundedRect(xBarra, yb, larg, 11, 5);
        if (v > 0) g.fillStyle(tt.cor, 1).fillRoundedRect(xBarra, yb, Math.max(10, (larg * v) / 100), 11, 5);
        this.camadaCampos.add(this.add.text(1254, yb + 5.5, String(v), estiloForte(14, corHex(tt.cor))).setOrigin(1, 0.5));
      });
      this.camadaCampos.add(g);
    });
    // Legenda pequena, com o exemplo de cada cor ao lado do significado.
    const suave = (x, y, t) => {
      const texto = this.add.text(x, y, t, estilo(11, TEMA.textoSuave)).setOrigin(0, 0.5);
      this.camadaCampos.add(texto);
      return texto;
    };
    const gl = this.add.graphics();
    [
      ['roxo', '+4', '5 anos ou mais juntos no clube'],
      ['verde', '+2', 'seleção, ou 3 a 4 anos no clube'],
      ['laranja', '+1', '1 a 2 anos no clube'],
    ].forEach(([motivo, bonus, texto], k) => {
      const y = 557 + k * 14;
      linhaEntrosamento(gl, 947, y, 975, y, motivo, 3);
      this.camadaCampos.add(this.add.text(982, y, bonus, estiloForte(11, corHex(COR_ENTROSAMENTO[motivo]))).setOrigin(0, 0.5));
      suave(1002, y, texto);
    });
    this.camadaCampos.add(gl);
    // Nota na posição, em % da nota do craque (veja corDoFator em ui.js).
    suave(945, 600, 'Nota na posição, comparada à nota do craque:');
    let xn = 945;
    [
      [1, '100%', 'certa'],
      [0.9, '85%+', 'parecida'],
      [0.75, '70%+', 'longe'],
      [0.5, '<70%', 'bem longe'],
    ].forEach(([fator, faixa, texto]) => {
      this.camadaCampos.add(etiqueta(this, xn + 16, 616, faixa, corDoFator(fator), { largura: 32, altura: 15, tamanho: 9 }));
      const t = this.add.text(xn + 35, 616, texto, estilo(10, TEMA.textoSuave)).setOrigin(0, 0.5);
      this.camadaCampos.add(t);
      xn += 35 + t.width + 7;
    });
  }

  // Onde vai a etiqueta de bônus (+2, +4...) de cada craque no campo grande: em volta da foto,
  // no lugar que menos encosta em outras fotos, notas, nomes e etiquetas.
  lugaresDosBonus(vagas, campo, bonus) {
    const pos = vagas.map((v) => this.naTela(CAMPO, v));
    const ocupados = [];
    pos.forEach(({ x, y }, i) => {
      if (!campo[i].jogador) return ocupados.push({ x, y, w: 56, h: 56, dono: i });
      ocupados.push({ x, y, w: 56, h: 56, dono: i }, { x: x + 28, y: y - 20, w: 34, h: 20 }, { x, y: y + 37, w: 84, h: 18 });
    });
    const lugares = [];
    pos.forEach(({ x, y }, i) => {
      if (!campo[i].jogador || !(bonus[i] > 0)) return;
      const c = (dx, dy) => ({ x: x + dx, y: y + dy, w: 30, h: 18 });
      // A etiqueta encosta de propósito na própria foto; o que conta é não cair em cima dos outros.
      const outros = ocupados.filter((o) => o.dono !== i);
      const lugar = lugarMaisLivre([c(30, 1), c(-30, 1), c(-30, -20), c(32, 20), c(-32, 20), c(0, -38)], outros, CAMPO);
      lugares[i] = lugar;
      ocupados.push(lugar);
    });
    return lugares;
  }

  desenharVaga(i, vaga, j, bonus, previa) {
    const { x, y } = this.naTela(CAMPO, vaga);
    const t = this.estado.times[this.indiceNoCampo];
    if (j) {
      const foto = fotoJogador(this, x, y, j, 26, t.cor, 4);
      this.camadaCampos.add(foto);
      if (!this.completo() || this.podeTrocarNoFim(this.indiceNoCampo)) {
        // Tocar num craque já escolhido marca ele; tocar de novo (ou no X) tira ele do campo.
        const alvo = this.add.circle(x, y, 28, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
        alvo.on('pointerdown', () => (this.vagaParaTirar === i ? this.tirar(i) : this.marcarParaTirar(i)));
        this.camadaCampos.add(alvo);
      }
      if (this.vagaParaTirar === i) {
        this.camadaCampos.add(this.add.circle(x, y, 31).setStrokeStyle(4, 0xff5252, 1));
        const xb = this.add.circle(x - 28, y - 22, 14, 0xff5252).setStrokeStyle(2, 0xffffff).setInteractive({ useHandCursor: true });
        xb.on('pointerdown', () => this.tirar(i));
        const gx = this.add.graphics();
        gx.lineStyle(3.5, 0xffffff, 1);
        gx.lineBetween(x - 33, y - 27, x - 23, y - 17);
        gx.lineBetween(x - 23, y - 27, x - 33, y - 17);
        this.camadaCampos.add([xb, gx]);
      }
      this.camadaCampos.add(
        textoNome(this, x, y + 28, j.curto, 90, estilo(14, '#ffffff', { fontFamily: FONTE_FORTE, stroke: '#0b1026', strokeThickness: 4, align: 'center' })).setOrigin(0.5, 0),
      );
      this.badge(x + 28, y - 20, forcaNaVaga(j, vaga.pos), corDoFator(fatorDoJogador(j, vaga.pos)));
      // Bônus de entrosamento ao lado da nota (a nota em si não muda).
      const lb = this.lugaresBonus?.[i] ?? { x: x + 30, y: y + 1 }; // no lugar mais livre em volta da foto
      if (bonus > 0) this.camadaCampos.add(etiqueta(this, lb.x, lb.y, `+${bonus}`, COR_ENTROSAMENTO.verde, { largura: 30, altura: 18, tamanho: 12, corTexto: '#0b1026' }));
      return;
    }
    const marcada = this.vagaSelecionada === i;
    this.camadaCampos.add(this.add.circle(x, y + 3, 27, 0x000000, 0.25));
    const circulo = this.add.circle(x, y, 26, 0xffffff, 0.9).setStrokeStyle(marcada ? 6 : 3, marcada ? TEMA.amarelo : 0xffffff, marcada ? 1 : 0.5);
    if (!this.completo()) circulo.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.clicarVaga(i));
    this.camadaCampos.add(circulo);
    this.camadaCampos.add(this.add.text(x, y, vaga.pos, estilo(14, '#1d2b53', { fontFamily: FONTE_FORTE })).setOrigin(0.5));
    if (previa) {
      const fator = fatorDoJogador(previa, vaga.pos);
      circulo.setStrokeStyle(5, corDoFator(fator));
      this.badge(x + 28, y - 20, forcaNaVaga(previa, vaga.pos), corDoFator(fator));
    }
  }

  // Janelinha que explica uma linha de entrosamento: seleção e/ou clube e temporadas juntos.
  mostrarDica(ja, jb, motivo, pa, pb) {
    this.esconderDica();
    const itens = [];
    if (ja.pais === jb.pais && mesmaEpocaNaSelecao(ja, jb)) {
      // Lendas: mostra os anos em que estiveram juntos na seleção.
      const anos = ja.selecao && jb.selecao ? ` (${Math.max(ja.selecao[0], jb.selecao[0])} a ${Math.min(ja.selecao[1], jb.selecao[1])})` : '';
      itens.push({ icone: '🌎', texto: `${ja.lenda ? 'Jogaram' : 'Jogam'} juntos pela seleção: ${nomePais(ja.pais)}${anos}` });
    }
    for (const h of historicoJuntos(ja.id, jb.id)) {
      const quando = h.periodos.map(([i, f]) => (i === f ? nomeTemporada(i) : `${nomeTemporada(i)} a ${nomeTemporada(f)}`)).join(', ');
      itens.push({ icone: '👕', texto: `${h.clube}: ${quando} (${h.total} ${h.total === 1 ? 'temporada' : 'temporadas'})` });
    }
    const cor = COR_ENTROSAMENTO[motivo];
    const largura = 380;
    const altura = 92 + itens.length * 26;
    // Fica ao lado do meio da linha, sem sair do campo.
    const mx = (pa.x + pb.x) / 2;
    const my = (pa.y + pb.y) / 2;
    const x = Phaser.Math.Clamp(mx, CAMPO.x + largura / 2 - 30, CAMPO.x + CAMPO.w - largura / 2 + 30);
    const y = Phaser.Math.Clamp(my + (my < CAMPO.y + CAMPO.h / 2 ? altura / 2 + 24 : -altura / 2 - 24), altura / 2 + 6, 714 - altura / 2);
    const c = this.add.container(x, y).setDepth(120);
    c.add(caixa(this, 0, 0, largura, altura, { cor: TEMA.painelEscuro, raio: 18, alfa: 0.97, borda: cor, larguraBorda: 3, sombra: 0.6 }));
    const topo = -altura / 2;
    c.add(fotoJogador(this, -largura / 2 + 34, topo + 34, ja, 20, cor, 3));
    c.add(fotoJogador(this, -largura / 2 + 76, topo + 34, jb, 20, cor, 3));
    c.add(textoQueCabe(this, -largura / 2 + 106, topo + 24, `${ja.curto} e ${jb.curto}`, 200, estiloForte(17)).setOrigin(0, 0.5));
    const g = this.add.graphics();
    linhaEntrosamento(g, -largura / 2 + 106, topo + 48, -largura / 2 + 140, topo + 48, motivo, 4);
    c.add(g);
    c.add(this.add.text(-largura / 2 + 148, topo + 48, `+${BONUS_ENTROSAMENTO[motivo]} para cada um`, estiloForte(14, corHex(cor))).setOrigin(0, 0.5));
    itens.forEach((it, k) => {
      c.add(textoQueCabe(this, -largura / 2 + 18, topo + 82 + k * 26, `${it.icone}  ${it.texto}`, largura - 36, estilo(14)).setOrigin(0, 0.5));
    });
    this.dicaEntrosamento = c;
  }

  esconderDica() {
    this.dicaEntrosamento?.destroy();
    this.dicaEntrosamento = null;
  }

  badge(x, y, valor, cor) {
    this.camadaCampos.add(etiqueta(this, x, y, String(valor), cor, { largura: 34, altura: 20, tamanho: 13 }));
  }

  // ---------- fase 3: reservas automáticos ----------

  mostrarReservas() {
    const times = this.estado.times;
    const reservas = escolherReservas(times, JOGADOR_POR_ID);
    times.forEach((t, ti) => (t.reservas = reservas[ti]));

    this.camadaTopo.add(caixa(this, 240, 362, 470, 700, { cor: TEMA.painel, raio: 24, borda: 0xffffff, bordaAlfa: 0.1, sombra: 0.7 }));
    this.camadaTopo.add(this.add.text(240, 34, 'Reservas', estiloForte(30)).setOrigin(0.5));
    this.camadaTopo.add(
      this.add.text(240, 76, 'Escolhidos sozinhos: sempre mais fracos que\na média dos titulares de cada setor.', estilo(15, TEMA.textoSuave, { align: 'center' })).setOrigin(0.5),
    );
    times.forEach((t, ti) => {
      const x0 = 14 + ti * 234;
      const medias = mediaDosSetores(t, JOGADOR_POR_ID);
      this.camadaTopo.add(this.add.text(x0, 108, t.nome, estiloForte(22, corHex(t.cor))));
      t.reservas.forEach((j, k) => {
        const y = 162 + k * 56;
        this.camadaTopo.add(fotoJogador(this, x0 + 22, y, j, 21, corDaPosicao(j.pos), 3));
        this.camadaTopo.add(textoQueCabe(this, x0 + 50, y - 18, j.curto, 160, estilo(16)));
        const grupo = POSICOES[j.pos].grupo;
        this.camadaTopo.add(this.add.text(x0 + 50, y + 3, `${j.pos} · nota ${j.forca} (média ${Math.round(medias[grupo])})`, estilo(12, TEMA.textoSuave)));
      });
    });
    this.camadaTopo.add(botao(this, 154, 588, 'Começar o jogo!', () => this.scene.start('CenaPartida', { estado: this.estado }), { icone: 'bola', largura: 250, altura: 60, tamanho: 22 }));
    // Modo só pênaltis: pula o jogo e vai direto para a disputa, com os titulares descansados.
    this.camadaTopo.add(botao(this, 371, 588, 'Só pênaltis', () => this.soPenaltis(), { icone: 'luva', largura: 160, altura: 60, tamanho: 19, cor: TEMA.ciano }));
    this.camadaTopo.add(botao(this, 128, 662, 'Desfazer\núltimo jogador', () => this.desfazer(), { icone: 'voltar', largura: 200, altura: 48, tamanho: 15, cor: 0xdfe6f5 }));
    this.camadaTopo.add(botao(this, 356, 662, 'Apagar tudo', () => this.perguntarApagar(), { icone: 'voltar', largura: 200, altura: 44, tamanho: 16, cor: 0xffcdd2 }));
    // Uma última troca para cada time: tocar 2 vezes num craque do campo grande.
    const tc = times[this.indiceNoCampo];
    const dica = tc.trocaFinal ? `${tc.nome} já fez a sua troca.` : `${tc.nome}: quer trocar um craque? Toque 2 vezes nele no campo grande.`;
    this.camadaTopo.add(textoQueCabe(this, 240, 536, dica, 450, estilo(15, tc.trocaFinal ? TEMA.textoSuave : '#7fe3ff')).setOrigin(0.5));
  }

  soPenaltis() {
    const partida = new Partida(this.estado.times.map(montarParaPartida));
    partida.soPenaltis = true; // não vira jogo nas estatísticas
    this.scene.start('CenaPenaltis', { estado: this.estado, partida });
  }
}
