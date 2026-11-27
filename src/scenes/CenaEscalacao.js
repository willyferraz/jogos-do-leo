// Escalação: cada time escolhe a formação e coloca 11 titulares nas vagas.
// Quem sobra (7 jogadores) fica no banco de reservas.
import Phaser from 'phaser';
import { JOGADOR_POR_ID } from '../dados/jogadores.js';
import { FORMACOES, corDaPosicao, fatorPosicao, forcaNaVaga } from '../dados/posicoes.js';
import { escalarSozinho } from '../logica/escalacao.js';
import { calcularSetores } from '../logica/partida.js';
import { AZUL_ESCURO, FONTE_FORTE, botao, corDoFator, corHex, desenharCampo, estilo, estiloForte } from '../ui.js';

const CAMPO = { x: 20, y: 95, w: 760, h: 520 };
const LISTA_X = 800;
const LISTA_Y = 128;
const LINHA_A = 28;

export default class CenaEscalacao extends Phaser.Scene {
  constructor() {
    super('CenaEscalacao');
  }

  create({ estado, time }) {
    this.estado = estado;
    this.ti = time;
    this.t = estado.times[time];
    this.sel = null; // { tipo: 'vaga', i } ou { tipo: 'jogador', id }

    this.add.text(20, 14, `Escalação de ${this.t.nome}`, estiloForte(38, corHex(this.t.cor)));
    this.add.text(20, 62, 'Clique numa bolinha do campo e depois num jogador da lista.', estilo(19, '#ffe082'));

    desenharCampo(this, CAMPO.x, CAMPO.y, CAMPO.w, CAMPO.h);
    this.textoSetores = this.add.text(400, 640, '', estilo(24, '#ffffff', { fontFamily: FONTE_FORTE })).setOrigin(0.5);
    this.add.text(400, 680, 'Verde = posição certa   Amarelo = parecida   Laranja e vermelho = longe da posição', estilo(16, '#cfd8dc')).setOrigin(0.5);

    this.botoesFormacao = Object.keys(FORMACOES).map((f, i) =>
      botao(this, LISTA_X + 55 + i * 117, 40, f, () => this.mudarFormacao(f), { largura: 108, altura: 46, tamanho: 20, cor: 0xffffff }),
    );
    this.add.text(LISTA_X, 76, 'Seus 18 jogadores', estilo(20, '#ffffff', { fontFamily: FONTE_FORTE }));

    this.camadaCampo = this.add.container(0, 0);
    this.camadaLista = this.add.container(0, 0);

    botao(this, LISTA_X + 60, 680, 'Limpar', () => this.limpar(), { largura: 120, altura: 52, tamanho: 20, cor: 0xcfd8dc });
    botao(this, LISTA_X + 230, 680, 'Escalar sozinho', () => this.autoEscalar(), { largura: 200, altura: 52, tamanho: 20, cor: 0x80deea });
    this.botaoPronto = botao(this, LISTA_X + 395, 680, 'Pronto ➜', () => this.pronto(), { largura: 120, altura: 52, tamanho: 20 });

    this.atualizar();
  }

  get vagas() {
    return FORMACOES[this.t.formacao];
  }

  mudarFormacao(f) {
    this.t.formacao = f;
    this.sel = null;
    this.atualizar();
  }

  limpar() {
    this.t.titulares = Array(11).fill(null);
    this.sel = null;
    this.atualizar();
  }

  autoEscalar() {
    this.t.titulares = escalarSozinho(this.t);
    this.sel = null;
    this.atualizar();
  }

  pronto() {
    if (this.t.titulares.some((id) => id == null)) return;
    if (this.ti === 0) this.scene.start('CenaEscalacao', { estado: this.estado, time: 1 });
    else this.scene.start('CenaPartida', { estado: this.estado });
  }

  colocar(i, id) {
    const tit = this.t.titulares;
    const ondeEstava = tit.indexOf(id);
    if (ondeEstava >= 0) tit[ondeEstava] = tit[i];
    tit[i] = id;
  }

  clicarVaga(i) {
    if (this.sel?.tipo === 'jogador') {
      this.colocar(i, this.sel.id);
      this.sel = null;
    } else if (this.sel?.tipo === 'vaga') {
      if (this.sel.i !== i) {
        const tit = this.t.titulares;
        [tit[i], tit[this.sel.i]] = [tit[this.sel.i], tit[i]];
      }
      this.sel = null;
    } else {
      this.sel = { tipo: 'vaga', i };
    }
    this.atualizar();
  }

  clicarJogador(id) {
    if (this.sel?.tipo === 'vaga') {
      this.colocar(this.sel.i, id);
      this.sel = null;
    } else if (this.sel?.tipo === 'jogador' && this.sel.id === id) {
      this.sel = null;
    } else {
      this.sel = { tipo: 'jogador', id };
    }
    this.atualizar();
  }

  telaDaVaga(v) {
    return { x: CAMPO.x + (0.06 + v.x * 1.25) * CAMPO.w, y: CAMPO.y + (0.06 + v.y * 0.88) * CAMPO.h };
  }

  atualizar() {
    Object.keys(FORMACOES).forEach((f, i) => this.botoesFormacao[i].setCor(f === this.t.formacao ? 0xffb300 : 0xffffff));
    const completo = this.t.titulares.every((id) => id != null);
    this.botaoPronto.setAtivo(completo);

    const campo = this.vagas.map((vaga, i) => ({ jogador: JOGADOR_POR_ID[this.t.titulares[i]] ?? null, vaga }));
    const s = calcularSetores(campo);
    this.textoSetores.setText(
      completo ? `Defesa ${Math.round(s.def)}    Meio ${Math.round(s.meio)}    Ataque ${Math.round(s.ata)}` : `Faltam ${this.t.titulares.filter((x) => x == null).length} titulares`,
    );

    this.desenharVagas();
    this.desenharLista();
  }

  desenharVagas() {
    this.camadaCampo.removeAll(true);
    this.vagas.forEach((vaga, i) => {
      const { x, y } = this.telaDaVaga(vaga);
      const id = this.t.titulares[i];
      const j = JOGADOR_POR_ID[id];
      const selecionada = this.sel?.tipo === 'vaga' && this.sel.i === i;
      const circulo = this.add
        .circle(x, y, 26, j ? this.t.cor : 0xffffff, j ? 1 : 0.7)
        .setStrokeStyle(selecionada ? 6 : 3, selecionada ? 0xffeb3b : AZUL_ESCURO)
        .setInteractive({ useHandCursor: true });
      circulo.on('pointerdown', () => this.clicarVaga(i));
      const rotulo = this.add.text(x, y, vaga.pos, estilo(16, j ? '#ffffff' : '#1d2b53', { fontFamily: FONTE_FORTE })).setOrigin(0.5);
      this.camadaCampo.add([circulo, rotulo]);
      if (j) {
        const fator = fatorPosicao(j.pos, vaga.pos);
        const nome = this.add.text(x, y + 36, j.curto, estilo(15, '#ffffff', { fontFamily: FONTE_FORTE, stroke: '#000000', strokeThickness: 3 })).setOrigin(0.5);
        const nota = this.add.rectangle(x + 26, y - 22, 34, 22, corDoFator(fator)).setStrokeStyle(2, AZUL_ESCURO);
        const notaTxt = this.add.text(x + 26, y - 22, String(forcaNaVaga(j, vaga.pos)), estilo(15, '#1d2b53', { fontFamily: FONTE_FORTE })).setOrigin(0.5);
        this.camadaCampo.add([nome, nota, notaTxt]);
      }
    });
  }

  desenharLista() {
    this.camadaLista.removeAll(true);
    const vagaSel = this.sel?.tipo === 'vaga' ? this.vagas[this.sel.i] : null;
    const elenco = [...this.t.elenco].sort((a, b) => {
      const ordem = ['GOL', 'LD', 'ZAG', 'LE', 'VOL', 'MC', 'MEI', 'PD', 'PE', 'ATA'];
      return ordem.indexOf(JOGADOR_POR_ID[a].pos) - ordem.indexOf(JOGADOR_POR_ID[b].pos);
    });
    elenco.forEach((id, k) => {
      const j = JOGADOR_POR_ID[id];
      const y = LISTA_Y + k * LINHA_A + LINHA_A / 2;
      const vagaIdx = this.t.titulares.indexOf(id);
      const selecionado = this.sel?.tipo === 'jogador' && this.sel.id === id;
      const fundo = this.add
        .rectangle(LISTA_X + 230, y, 460, LINHA_A - 3, selecionado ? 0xffeb3b : vagaIdx >= 0 ? 0x2e4a8a : 0x0d1b3e)
        .setInteractive({ useHandCursor: true });
      fundo.on('pointerdown', () => this.clicarJogador(id));
      const corTexto = selecionado ? '#1d2b53' : '#ffffff';
      const badge = this.add.rectangle(LISTA_X + 26, y, 46, LINHA_A - 7, corDaPosicao(j.pos));
      const pos = this.add.text(LISTA_X + 26, y, j.pos, estilo(15, '#ffffff', { fontFamily: FONTE_FORTE })).setOrigin(0.5);
      const nome = this.add.text(LISTA_X + 58, y, j.curto, estilo(18, corTexto)).setOrigin(0, 0.5);
      const forca = this.add.text(LISTA_X + 230, y, String(j.forca), estilo(18, corTexto, { fontFamily: FONTE_FORTE })).setOrigin(0.5);
      const status = vagaIdx >= 0 ? `titular (${this.vagas[vagaIdx].pos})` : 'reserva';
      const st = this.add.text(LISTA_X + 270, y, status, estilo(16, selecionado ? '#1d2b53' : vagaIdx >= 0 ? '#a5d6a7' : '#b0bec5')).setOrigin(0, 0.5);
      this.camadaLista.add([fundo, badge, pos, nome, forca, st]);
      if (vagaSel) {
        const valor = forcaNaVaga(j, vagaSel.pos);
        const cor = corDoFator(fatorPosicao(j.pos, vagaSel.pos));
        this.camadaLista.add(this.add.rectangle(LISTA_X + 432, y, 44, LINHA_A - 7, cor));
        this.camadaLista.add(this.add.text(LISTA_X + 432, y, String(valor), estilo(15, '#1d2b53', { fontFamily: FONTE_FORTE })).setOrigin(0.5));
      }
    });
  }
}
