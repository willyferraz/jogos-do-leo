// Tela de pausa (ESPAÇO) e de intervalo: aqui se fazem as substituições.
// Clique num jogador do campo e depois num reserva do mesmo time para trocar.
// Clicando em dois jogadores do campo, eles trocam de lugar (isso não conta como troca).
import Phaser from 'phaser';
import { corDaPosicao, fatorPosicao, forcaNaVaga } from '../dados/posicoes.js';
import { MAX_TROCAS, forcaEfetiva } from '../logica/partida.js';
import { CONVERSAS } from '../dados/treinador.js';
import { botao, corDoFator, corHex, estilo, estiloForte, fotoJogador, textoQueCabe, telaHD } from '../ui.js';

const LINHA_A = 24;
const Y_CAMPO = 160;
const Y_BANCO = 448;

export default class CenaPausa extends Phaser.Scene {
  constructor() {
    super('CenaPausa');
  }

  create({ partida, motivo }) {
    telaHD(this);
    this.partida = partida;
    this.sel = null; // { ti, idx } de um jogador em campo

    this.add.rectangle(640, 360, 1280, 720, 0x0d1b3e, 0.96);
    const [a, b] = partida.times;
    this.add.text(640, 26, motivo === 'intervalo' ? 'Intervalo' : 'Jogo pausado', estiloForte(34)).setOrigin(0.5);
    const est = partida.estatisticas;
    const [pa, pb] = partida.posseEmPorcento;
    this.add
      .text(
        640,
        62,
        `${a.nome} ${partida.placar[0]} x ${partida.placar[1]} ${b.nome}  ·  ${partida.rotuloMinuto}  ·  Posse ${pa}% x ${pb}%  ·  Chutes ${est.chutes[0]} x ${est.chutes[1]}`,
        estilo(20),
      )
      .setOrigin(0.5);
    this.add
      .text(640, 92, `Clique num jogador do campo e depois num reserva para trocar (até ${MAX_TROCAS}).   👏 gosta de incentivo  📋 de orientação  💢 de bronca`, estilo(18, '#ffe082'))
      .setOrigin(0.5);

    this.camada = this.add.container(0, 0);
    this.textoMsg = this.add.text(640, 638, '', estilo(20, '#80deea')).setOrigin(0.5);
    botao(this, 640, 688, 'Voltar ao jogo', () => this.voltar(), { largura: 340, altura: 50, tamanho: 20, icone: 'play' });
    this.input.keyboard.on('keydown-SPACE', () => this.voltar());

    this.desenhar();
  }

  voltar() {
    this.scene.resume('CenaPartida');
    this.scene.stop();
  }

  clicarCampo(ti, idx) {
    const e = this.partida.times[ti].campo[idx];
    if (e.expulso) {
      this.textoMsg.setText('Jogador expulso não pode voltar nem ser substituído.');
    } else if (this.sel && this.sel.ti === ti && this.sel.idx !== idx) {
      this.textoMsg.setText(this.partida.trocarPosicoes(ti, this.sel.idx, idx).msg);
      this.sel = null;
    } else if (this.sel && this.sel.ti === ti && this.sel.idx === idx) {
      this.sel = null;
    } else {
      this.sel = { ti, idx };
      this.textoMsg.setText(`Agora clique num reserva para entrar no lugar de ${e.jogador.curto}.`);
    }
    this.desenhar();
  }

  clicarBanco(ti, k) {
    if (!this.sel || this.sel.ti !== ti) {
      this.textoMsg.setText('Primeiro clique no jogador do campo que vai sair.');
      return;
    }
    this.textoMsg.setText(this.partida.substituir(ti, this.sel.idx, k).msg);
    this.sel = null;
    this.desenhar();
  }

  desenhar() {
    this.camada.removeAll(true);
    this.partida.times.forEach((t, ti) => {
      const x0 = ti === 0 ? 30 : 660;
      this.camada.add(this.add.text(x0, 118, t.nome, estiloForte(26, corHex(t.cor))));
      this.camada.add(this.add.text(x0 + 590, 124, `Trocas: ${t.trocas}/${MAX_TROCAS}`, estilo(20)).setOrigin(1, 0));

      t.campo.forEach((e, idx) => {
        const y = Y_CAMPO + idx * LINHA_A;
        const selecionado = this.sel?.ti === ti && this.sel.idx === idx;
        this.linha(x0, y, {
          pos: e.vaga.pos,
          jogador: e.jogador,
          extra: e.expulso ? '' : [CONVERSAS[e.jogador.temperamento]?.icone, e.moral < 0 ? 'abalado' : e.moral > 0 ? 'motivado' : '', e.entrosamento ? `+${e.entrosamento} entros.` : ''].filter(Boolean).join(' '),
          nome: e.expulso ? `${e.jogador.curto} (expulso)` : e.jogador.curto,
          valor: e.expulso ? '' : String(Math.round(forcaEfetiva(e))),
          corValor: corDoFator(fatorPosicao(e.jogador.pos, e.vaga.pos)),
          energia: e.expulso ? null : e.energia,
          amarelo: e.amarelos > 0 && !e.expulso,
          fundo: selecionado ? 0xffeb3b : 0x1d2b53,
          escuro: selecionado,
          apagado: e.expulso,
          aoClicar: () => this.clicarCampo(ti, idx),
        });
      });

      this.camada.add(this.add.text(x0, Y_BANCO - 30, 'Reservas', estilo(20, '#ffffff', { fontFamily: '"Arial Black", Arial' })));
      const vagaSel = this.sel?.ti === ti ? t.campo[this.sel.idx].vaga : null;
      t.banco.forEach((b, k) => {
        this.linha(x0, Y_BANCO + k * LINHA_A, {
          pos: b.jogador.pos,
          jogador: b.jogador,
          extra: CONVERSAS[b.jogador.temperamento]?.icone,
          nome: b.jogador.curto,
          valor: vagaSel ? `→ ${forcaNaVaga(b.jogador, vagaSel.pos)}` : String(b.jogador.forca),
          corValor: vagaSel ? corDoFator(fatorPosicao(b.jogador.pos, vagaSel.pos)) : 0xcfd8dc,
          energia: b.energia,
          fundo: vagaSel ? 0x2e4a8a : 0x13224a,
          aoClicar: () => this.clicarBanco(ti, k),
        });
      });
      if (t.banco.length === 0) this.camada.add(this.add.text(x0, Y_BANCO, 'Ninguém no banco.', estilo(18, '#90a4ae')));
    });
  }

  linha(x0, y, o) {
    const fundo = this.add.rectangle(x0 + 295, y, 590, LINHA_A - 3, o.fundo).setInteractive({ useHandCursor: true });
    fundo.on('pointerdown', o.aoClicar);
    const corTexto = o.escuro ? '#1d2b53' : '#ffffff';
    const itens = [
      fundo,
      this.add.rectangle(x0 + 26, y, 46, LINHA_A - 6, corDaPosicao(o.pos)),
      this.add.text(x0 + 26, y, o.pos, estilo(14, '#ffffff', { fontFamily: '"Arial Black", Arial' })).setOrigin(0.5),
      fotoJogador(this, x0 + 66, y, o.jogador, 10, 0xffffff, 1),
      textoQueCabe(this, x0 + 82, y, o.nome, o.extra ? 120 : 210, estilo(16, corTexto)).setOrigin(0, 0.5),
    ];
    if (o.extra) itens.push(this.add.text(x0 + 206, y, o.extra, estilo(11, o.escuro ? '#1d2b53' : '#ffcc80')).setOrigin(0, 0.5));
    if (o.valor) {
      itens.push(this.add.rectangle(x0 + 330, y, 60, LINHA_A - 6, o.corValor));
      itens.push(this.add.text(x0 + 330, y, o.valor, estilo(15, '#1d2b53', { fontFamily: '"Arial Black", Arial' })).setOrigin(0.5));
    }
    if (o.energia != null) {
      itens.push(this.add.rectangle(x0 + 380, y, 120, 10, 0x37474f).setOrigin(0, 0.5));
      const cor = o.energia > 70 ? 0x66bb6a : o.energia > 45 ? 0xffca28 : 0xef5350;
      itens.push(this.add.rectangle(x0 + 380, y, 120 * (o.energia / 100), 10, cor).setOrigin(0, 0.5));
      itens.push(this.add.text(x0 + 508, y, `${Math.round(o.energia)}%`, estilo(14, corTexto)).setOrigin(0, 0.5));
    }
    if (o.amarelo) itens.push(this.add.rectangle(x0 + 572, y, 12, 16, 0xffeb3b));
    if (o.apagado) itens.forEach((i) => i.setAlpha(0.4));
    this.camada.add(itens);
  }
}
