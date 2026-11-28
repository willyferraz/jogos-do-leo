// Tela de pausa (ESPAÇO) e de intervalo: aqui se fazem as substituições.
// Clique num jogador do campo e depois num reserva do mesmo time para trocar.
// Clicando em dois jogadores do campo, eles trocam de lugar (isso não conta como troca).
import Phaser from 'phaser';
import { corDaPosicao, fatorDoJogador, forcaNaVaga } from '../dados/posicoes.js';
import { MAX_PARADAS, MAX_TROCAS, forcaEfetiva } from '../logica/partida.js';
import { CONVERSAS } from '../dados/treinador.js';
import { icone } from '../icones.js';
import { FONTE_FORTE, TEMA, botao, confirmar, caixa, clicavel, corDoFator, corHex, corTextoSobre, estilo, estiloForte, etiqueta, fotoJogador, telaHD, textoQueCabe } from '../ui.js';

const LINHA_A = 24;
const Y_CAMPO = 160;
const Y_BANCO = 448;

export default class CenaPausa extends Phaser.Scene {
  constructor() {
    super('CenaPausa');
  }

  create({ partida, motivo, estado }) {
    this.estado = estado;
    telaHD(this);
    this.partida = partida;
    this.sel = null; // { ti, idx } de um jogador em campo

    // Placar grande: cada time no seu lado, com a cor dele, e o resultado no meio.
    const est = partida.estatisticas;
    const posse = partida.posseEmPorcento;
    partida.times.forEach((t, ti) => {
      const x = ti === 0 ? 395 : 885;
      caixa(this, x, 52, 330, 56, { cor: t.cor, raio: 28, brilho: 0.25 });
      textoQueCabe(this, x, 52, t.nome, 290, estiloForte(32, corTextoSobre(t.cor))).setOrigin(0.5);
      this.add.text(x, 94, `Posse ${posse[ti]}%   ·   Chutes ${est.chutes[ti]}   ·   No gol ${est.noGol[ti]}`, estilo(14, TEMA.textoSuave)).setOrigin(0.5);
    });
    caixa(this, 640, 52, 170, 92, { cor: TEMA.painelEscuro, raio: 22, borda: 0xffffff, bordaAlfa: 0.2, sombra: 0.5 });
    this.add.text(640, 44, `${partida.placar[0]} x ${partida.placar[1]}`, estiloForte(52)).setOrigin(0.5);
    this.add.text(640, 84, `${motivo === 'intervalo' ? 'Intervalo' : motivo === 'contusao' ? 'Contusão' : 'Pausado'} · ${partida.rotuloMinuto}`, estilo(14, TEMA.textoSuave)).setOrigin(0.5);

    this.camada = this.add.container(0, 0);
    this.textoMsg = this.add
      .text(640, 646, `Clique num jogador e depois num reserva (até ${MAX_TROCAS} trocas em ${MAX_PARADAS} paradas; o intervalo não conta).   👏 gosta de incentivo  📋 de orientação  😠 de bronca`, estilo(15, '#7fe3ff'))
      .setOrigin(0.5);
    botao(this, 640, 692, 'Voltar ao jogo', () => this.voltar(), { largura: 340, altura: 50, tamanho: 20, icone: 'play' });
    botao(this, 1130, 692, 'Abandonar', () => this.perguntarAbandonar(), { largura: 200, altura: 44, tamanho: 17, icone: 'bandeiraBranca', cor: 0xffcdd2 });
    this.input.keyboard.on('keydown-SPACE', () => this.voltar());

    // Jogador machucado: ele já vem marcado e o jogo só volta depois da troca.
    if (partida.trocaPendente) {
      this.sel = { ti: partida.trocaPendente.time, idx: partida.trocaPendente.idx };
      this.avisarMachucado();
    }
    this.desenhar();
  }

  // Apertou "Voltar ao jogo" com um machucado esperando a troca: um aviso grande no meio da tela.
  alertaTrocaAntes() {
    this.alerta?.destroy();
    const { time, idx } = this.partida.trocaPendente;
    const nome = this.partida.times[time].campo[idx].jogador.curto;
    const c = this.add.container(640, 360).setDepth(100);
    c.add(caixa(this, 0, 0, 620, 150, { cor: 0xb71c1c, raio: 26, borda: 0xffffff, bordaAlfa: 0.8, larguraBorda: 4, sombra: 0.6 }));
    c.add(this.add.text(0, -26, '🚑 Faça a substituição antes', estiloForte(32)).setOrigin(0.5));
    c.add(this.add.text(0, 14, 'de voltar para a partida!', estiloForte(32)).setOrigin(0.5));
    c.add(textoQueCabe(this, 0, 52, `${nome} se machucou: toque num reserva para entrar no lugar dele.`, 580, estilo(16, '#ffe0e0')).setOrigin(0.5));
    this.alerta = c;
    c.setScale(0.6).setAlpha(0);
    this.tweens.add({ targets: c, scale: 1, alpha: 1, duration: 180, ease: 'Back.out' });
    this.tweens.add({ targets: c, alpha: 0, delay: 2600, duration: 400, onComplete: () => c.destroy() });
  }

  avisarMachucado() {
    const { time, idx } = this.partida.trocaPendente;
    const t = this.partida.times[time];
    this.textoMsg.setText(`🚑 ${t.campo[idx].jogador.curto} se machucou. ${t.nome}, toque num reserva para entrar no lugar dele.`);
  }

  // Abandonar a partida: confirma e volta para "Quem vai jogar?", com os mesmos nomes, cores e épocas.
  perguntarAbandonar() {
    confirmar(this, 'Abandonar a partida?', 'O jogo termina agora, sem resultado. Vocês voltam para a tela de escolher os times.', 'Abandonar', () => {
      const jogadores = this.estado?.times.map((t) => ({ nome: t.nome, cor: t.cor, era: t.era })) ?? this.partida.times.map((t) => ({ nome: t.nome, cor: t.cor }));
      this.scene.stop('CenaPartida');
      this.scene.start('CenaJogadores', { jogadores });
    }, { iconeSim: 'bandeiraBranca' });
  }

  voltar() {
    if (this.partida.trocaPendente) {
      this.sel = { ti: this.partida.trocaPendente.time, idx: this.partida.trocaPendente.idx };
      this.avisarMachucado();
      this.desenhar();
      this.alertaTrocaAntes();
      return;
    }
    this.scene.resume('CenaPartida');
    this.scene.stop();
  }

  clicarCampo(ti, idx) {
    const e = this.partida.times[ti].campo[idx];
    const pendente = this.partida.trocaPendente;
    if (e.expulso) {
      this.textoMsg.setText(e.machucado ? 'Ele saiu machucado.' : 'Jogador expulso não pode voltar nem ser substituído.');
    } else if (pendente && pendente.time === ti && pendente.idx !== idx) {
      this.sel = { ti, idx: pendente.idx };
      this.avisarMachucado();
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
    this.sel = this.partida.trocaPendente ? { ti: this.partida.trocaPendente.time, idx: this.partida.trocaPendente.idx } : null;
    this.desenhar();
  }

  desenhar() {
    this.camada.removeAll(true);
    this.partida.times.forEach((t, ti) => {
      const x0 = ti === 0 ? 30 : 660;
      // Fundo com a cor do time, para separar bem os dois lados.
      this.camada.add(caixa(this, x0 + 295, 369, 614, 522, { cor: t.cor, alfa: 0.1, raio: 18, borda: t.cor, bordaAlfa: 0.6, larguraBorda: 2, sombra: 0, brilho: 0 }));
      this.camada.add(this.add.text(x0, 118, t.nome, estiloForte(26, corHex(t.cor))));
      this.camada.add(this.add.text(x0 + 590, 124, `Trocas ${t.trocas}/${MAX_TROCAS} · Paradas ${t.paradas.length}/${MAX_PARADAS}`, estilo(20)).setOrigin(1, 0));

      t.campo.forEach((e, idx) => {
        const y = Y_CAMPO + idx * LINHA_A;
        const selecionado = this.sel?.ti === ti && this.sel.idx === idx;
        this.linha(x0, y, {
          pos: e.vaga.pos,
          jogador: e.jogador,
          humor: e.humor,
          extra: e.machucado ? '🚑' : e.expulso ? '' : [CONVERSAS[e.jogador.temperamento]?.icone, e.moral < 0 ? '😟' : e.moral > 0 ? '🔥' : '', e.entrosamento ? `+${e.entrosamento} ent.` : ''].filter(Boolean).join(' '),
          marcas: this.partida.marcasDe(e.jogador),
          nome: e.machucado ? `${e.jogador.curto} (machucado)` : e.expulso ? `${e.jogador.curto} (expulso)` : e.jogador.curto,
          valor: e.expulso ? '' : String(Math.round(forcaEfetiva(e))),
          corValor: corDoFator(fatorDoJogador(e.jogador, e.vaga.pos)),
          energia: e.expulso ? null : e.energia,
          amarelo: (e.amarelos > 0 || this.partida.marcasDe(e.jogador).amarelos > 0) && !e.expulso,
          fundo: selecionado ? 0xffd43b : 0x1f2a57,
          escuro: selecionado,
          apagado: e.expulso,
          aoClicar: () => this.clicarCampo(ti, idx),
        });
      });

      this.camada.add(this.add.text(x0, Y_BANCO - 38, 'Reservas', estilo(20, '#ffffff', { fontFamily: FONTE_FORTE })));
      const vagaSel = this.sel?.ti === ti ? t.campo[this.sel.idx].vaga : null;
      t.banco.forEach((b, k) => {
        this.linha(x0, Y_BANCO + k * LINHA_A, {
          pos: b.jogador.pos,
          jogador: b.jogador,
          humor: b.humor,
          extra: CONVERSAS[b.jogador.temperamento]?.icone,
          nome: b.jogador.curto,
          valor: vagaSel ? `→ ${forcaNaVaga(b.jogador, vagaSel.pos) + (b.motivacao ?? 0)}` : String(b.jogador.forca + (b.motivacao ?? 0)),
          corValor: vagaSel ? corDoFator(fatorDoJogador(b.jogador, vagaSel.pos)) : 0xcfd8dc,
          energia: b.energia,
          fundo: vagaSel ? 0x2f4a95 : 0x161f45,
          aoClicar: () => this.clicarBanco(ti, k),
        });
      });
      if (t.banco.length === 0) this.camada.add(this.add.text(x0, Y_BANCO, 'Ninguém no banco.', estilo(18, '#90a4ae')));
    });
  }

  linha(x0, y, o) {
    const fundo = clicavel(caixa(this, x0 + 295, y, 590, LINHA_A - 4, { cor: o.fundo, raio: 9, sombra: 0, brilho: 0.06 }));
    fundo.on('pointerdown', o.aoClicar);
    const corTexto = o.escuro ? '#1d2b53' : '#ffffff';
    const itens = [
      fundo,
      etiqueta(this, x0 + 26, y, o.pos, corDaPosicao(o.pos), { largura: 42, altura: LINHA_A - 10, tamanho: 13, corTexto: '#ffffff' }),
      fotoJogador(this, x0 + 66, y, o.jogador, 11, 0xffffff, 1.5),
      ...(o.humor ? [icone(this, x0 + 76, y - 7, { motivado: 'humorMotivado', normal: 'humorNormal', desanimado: 'humorDesanimado' }[o.humor], 11)] : []),
      textoQueCabe(this, x0 + 82, y, o.nome, o.extra ? 120 : 210, estilo(16, corTexto)).setOrigin(0, 0.5),
    ];
    if (o.extra) itens.push(textoQueCabe(this, x0 + 206, y, o.extra, 88, estilo(11, o.escuro ? '#1d2b53' : '#ffcc80')).setOrigin(0, 0.5));
    if (o.valor) {
      itens.push(etiqueta(this, x0 + 330, y, o.valor, o.corValor, { largura: 56, altura: LINHA_A - 10, tamanho: 14 }));
    }
    if (o.energia != null) {
      itens.push(caixa(this, x0 + 425, y, 90, 10, { cor: 0x0b1026, raio: 5, sombra: 0, brilho: 0 }));
      const cor = o.energia > 70 ? 0x51cf66 : o.energia > 45 ? 0xffd43b : 0xff6b6b;
      const w = Math.max(10, Math.round(90 * (o.energia / 100)));
      itens.push(caixa(this, x0 + 380 + w / 2, y, w, 10, { cor, raio: 5, sombra: 0, brilho: 0.3 }));
      itens.push(this.add.text(x0 + 476, y, `${Math.round(o.energia)}%`, estilo(14, corTexto)).setOrigin(0, 0.5));
    }
    // Marcas do jogo: gols (bola), assistências (chuteira) e cartão amarelo.
    let xm = x0 + 528;
    const numero = (n) => {
      if (n > 1) itens.push(this.add.text(xm + 8, y + 1, String(n), estilo(11, corTexto, { fontFamily: FONTE_FORTE })).setOrigin(0, 0.5));
      xm += n > 1 ? 20 : 15;
    };
    const m = o.marcas;
    if (m?.gols > 0) {
      itens.push(icone(this, xm, y, m.gols >= 3 ? 'golTriplo' : 'gol', 16));
      numero(m.gols);
    }
    if (m?.assistencias > 0) {
      itens.push(icone(this, xm, y, m.assistencias >= 3 ? 'assistenciaTripla' : 'assistencia', 16));
      numero(m.assistencias);
    }
    if (o.amarelo) itens.push(this.add.rectangle(xm, y, 9, 13, 0xffd600).setStrokeStyle(1.2, 0x0b1026));
    if (o.apagado) itens.forEach((i) => i.setAlpha(0.4));
    this.camada.add(itens);
  }
}
