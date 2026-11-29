// A partida: o motor (logica/partida.js) decide o que acontece a cada minuto
// e esta cena mostra na tela, com os jogadores sempre se mexendo.
// ESPAÇO pausa o jogo e abre a tela de substituições.
import Phaser from 'phaser';
import { som } from '../som.js';
import { icone } from '../icones.js';
import { montarParaPartida } from '../logica/escalacao.js';
import { Partida } from '../logica/partida.js';
import { ORDEM_TATICAS, TATICAS } from '../dados/taticas.js';
import { CONVERSAS, ORDEM_CONVERSAS } from '../dados/treinador.js';
import { FONTE_FORTE, TEMA, botao, botaoIcone, caixa, corHex, corTextoSobre, desenharCampo, encaixarNome, estilo, estiloForte, fotoJogador, telaHD, textoQueCabe } from '../ui.js';

// Campo na proporção de um campo de verdade (105 x 68 metros).
const CAMPO = { x: 24, y: 74, w: 862, h: 558 };
const MS_POR_MINUTO = 1000;
const VELOCIDADE_JOGADOR = 150; // pixels por segundo
const VELOCIDADE_COM_BOLA = 95;

// Quanto cada posição avança quando o time está atacando.
// Quanto o time sobe ou recua conforme a instrução.
const AJUSTE_TATICA_ATAQUE = { normal: 0, contra: 0.02, tudo: 0.07, trabalhar: 0.02, lados: 0 };
const AJUSTE_TATICA_DEFESA = { normal: 0, contra: -0.06, pressao: 0.15, zona: 0, retranca: -0.1 };
// Para onde a bola vai mais nos passes, conforme a instrução.
const PREFERIDOS = { trabalhar: ['MC', 'MEI', 'VOL'], lados: ['LE', 'LD', 'PE', 'PD'] };

const AVANCO_NO_ATAQUE = { GOL: 0, ZAG: 0.03, LE: 0.22, LD: 0.22, VOL: 0.03, MC: 0.06, MEI: 0.07, PE: 0.09, PD: 0.09, ATA: 0.05 };

export default class CenaPartida extends Phaser.Scene {
  constructor() {
    super('CenaPartida');
  }

  create({ estado }) {
    som.tocarTrilha('estadio');
    telaHD(this);
    this.estado = estado;
    this.partida = new Partida(estado.times.map(montarParaPartida));
    this.velocidade = 1;
    this.espera = 0;
    this.encerrado = false;
    this.intervaloPendente = false;
    this.mensagens = [];
    this.posse = null; // null = bola parada no meio (saída de bola)
    this.portador = null; // ficha do jogador com a bola
    this.voo = null; // bola viajando (passe ou chute)
    this.marcador = null;
    // A mesma cena é usada de novo na revanche: limpa o que sobrou da partida anterior
    // (senão ela tentaria mexer em textos que já foram apagados e a tela congelava).
    this.textosExpulsos = null;
    this.comemorando = false;
    this.aguardandoPenalti = false;
    this.aguardandoTroca = false;
    this.rastro = null;
    this.limiteConducao = null;
    this.linhaRastro = null;

    desenharCampo(this, CAMPO.x, CAMPO.y, CAMPO.w, CAMPO.h);
    this.criarPlacar();
    this.criarFichas();
    this.bola = icone(this, CAMPO.x + CAMPO.w / 2, CAMPO.y + CAMPO.h / 2, 'bola', 21).setDepth(5);

    this.linhas = [0, 1].map((k) => this.add.text(24, 646 + k * 34, '', estilo(k === 0 ? 20 : 17, k === 0 ? '#ffffff' : '#90a4ae')));
    this.criarPainelTaticas();
    botao(this, 995, 680, 'Pausar', () => this.abrirPausa('pausa'), { largura: 176, altura: 46, tamanho: 18, icone: 'pausa' });
    this.botaoVelocidade = botao(this, 1180, 680, 'Velocidade 1x', () => this.mudarVelocidade(), {
      icone: 'rapido',
      largura: 176,
      altura: 46,
      tamanho: 16,
      cor: 0x80deea,
    });

    this.input.keyboard.on('keydown-SPACE', () => this.abrirPausa('pausa'));
    this.events.on('resume', this.aoVoltar, this);
    this.events.once('shutdown', () => this.events.off('resume', this.aoVoltar, this));

    this.iniciarRelogio();
    // Antes do apito: a motivação de cada craque para a partida (só aparece agora, com a escalação travada).
    this.mostrarMotivacao(() => {
      this.mostrarAviso('Começou o jogo!', '#ffffff');
      som.apito('inicio');
      this.adicionarMensagem('Apita o juiz! Começou o jogo.');
    });
  }

  // Quadro "Motivação para o jogo": quem está motivado (carinha verde) e desanimado (vermelha) em cada time.
  // Os normais (amarela) aparecem só contados. O relógio espera até apertar "Bola rolando!".
  mostrarMotivacao(aoFechar) {
    this.mostrandoMotivacao = true;
    const c = this.add.container(0, 0).setDepth(40);
    c.add(this.add.rectangle(640, 360, 1280, 720, 0x0b1026, 0.96).setInteractive());
    c.add(this.add.text(640, 46, 'Motivação para o jogo', estiloForte(40, '#ffd54f')).setOrigin(0.5));
    const legenda = [['humorMotivado', '+2'], ['humorNormal', '0'], ['humorDesanimado', '−2']];
    legenda.forEach(([nome, txt], k) => {
      const x = 520 + k * 110;
      c.add(icone(this, x, 92, nome, 26));
      c.add(this.add.text(x + 20, 92, txt, estiloForte(20)).setOrigin(0, 0.5));
    });
    const ORDEM = { motivado: 0, desanimado: 1, normal: 2 };
    const ICONE = { motivado: 'humorMotivado', normal: 'humorNormal', desanimado: 'humorDesanimado' };
    this.partida.times.forEach((t, ti) => {
      const x0 = ti === 0 ? 40 : 660;
      c.add(caixa(this, x0 + 290, 380, 580, 500, { cor: t.cor, alfa: 0.12, raio: 20, borda: t.cor, bordaAlfa: 0.7, larguraBorda: 3, sombra: 0, brilho: 0 }));
      c.add(textoQueCabe(this, x0 + 290, 158, t.nome, 520, estiloForte(28, corHex(t.cor))).setOrigin(0.5));
      const lista = t.campo.filter((e) => e.humor !== 'normal').sort((a, b) => ORDEM[a.humor] - ORDEM[b.humor]);
      const normais = t.campo.length - lista.length;
      const LINHA = Math.min(52, 380 / Math.max(1, lista.length + 1));
      lista.forEach((e, k) => {
        const y = 200 + k * LINHA + LINHA / 2;
        c.add(icone(this, x0 + 30, y, ICONE[e.humor], 28));
        c.add(fotoJogador(this, x0 + 70, y, e.jogador, 18, t.cor, 3));
        c.add(textoQueCabe(this, x0 + 96, y - 9, e.jogador.curto, 200, estiloForte(19)).setOrigin(0, 0.5));
        c.add(textoQueCabe(this, x0 + 96, y + 12, e.motivoHumor ?? '', 470, estilo(14, e.humor === 'motivado' ? '#8ce99a' : '#ff8787')).setOrigin(0, 0.5));
      });
      const yN = 200 + lista.length * LINHA + 26;
      c.add(icone(this, x0 + 30, yN, 'humorNormal', 28));
      c.add(this.add.text(x0 + 56, yN, normais === 1 ? '1 normal' : `${normais} normais`, estiloForte(18, '#ffe066')).setOrigin(0, 0.5));
    });
    const fechar = () => {
      if (!this.mostrandoMotivacao) return;
      this.mostrandoMotivacao = false;
      c.destroy();
      aoFechar();
    };
    c.add(botao(this, 640, 676, 'Bola rolando!', fechar, { icone: 'bola', largura: 300, altura: 56, tamanho: 24 }));
    c.setAlpha(0);
    this.tweens.add({ targets: c, alpha: 1, duration: 300 });
  }

  // ---------- relógio ----------

  iniciarRelogio() {
    this.relogio?.remove();
    this.relogio = this.time.addEvent({ delay: MS_POR_MINUTO / this.velocidade, loop: true, callback: () => this.tick() });
  }

  mudarVelocidade() {
    this.velocidade = this.velocidade === 1 ? 2 : this.velocidade === 2 ? 4 : 1;
    this.botaoVelocidade.setTexto(`Velocidade ${this.velocidade}x`);
    this.iniciarRelogio();
  }

  // Agenda algo para daqui a "ms" milissegundos de jogo (respeita a velocidade e a pausa).
  depois(ms, fn) {
    this.time.delayedCall(ms / this.velocidade, fn);
  }

  abrirPausa(motivo) {
    if (this.encerrado) return;
    if (this.intervaloPendente) {
      motivo = 'intervalo';
      this.intervaloPendente = false;
    }
    this.lancesAntesDaPausa = this.partida.lances.length;
    this.scene.launch('CenaPausa', { partida: this.partida, motivo, estado: this.estado });
    this.scene.pause();
  }

  aoVoltar(_sys, dados) {
    // Voltando da tela de trocas a troca já foi feita; voltando das configurações ela ainda pode estar esperando.
    this.aguardandoTroca = !!this.partida.trocaPendente;
    this.relogio.paused = false;
    this.atualizarFichas();
    // Voltando da tela do pênalti: mostra o resultado no campo.
    if (dados?.penalti) this.depoisDoPenalti(dados.penalti);
    // Trocas feitas na pausa: um quadro por time com todas as trocas ("sai fulano, entra beltrano").
    if (this.lancesAntesDaPausa != null) {
      const trocas = this.partida.lances.slice(this.lancesAntesDaPausa).filter((l) => l.tipo === 'troca');
      this.lancesAntesDaPausa = null;
      if (trocas.length) this.mostrarTrocas(trocas);
    }
  }

  // Um quadro por time (com todas as trocas que ele fez de uma vez), um depois do outro; o relógio espera.
  mostrarTrocas(trocas) {
    this.mostrandoTrocas = true;
    const grupos = [0, 1].map((ti) => trocas.filter((l) => l.time === ti)).filter((g) => g.length);
    const proximo = (k) => {
      if (k >= grupos.length) {
        this.mostrandoTrocas = false;
        return;
      }
      const g = grupos[k];
      const duracao = g.length === 1 ? 1500 : 2000 + 500 * g.length;
      if (g.length === 1) this.mostrarTroca(g[0]);
      else this.mostrarVariasTrocas(g, duracao);
      this.time.delayedCall(duracao + 400, () => proximo(k + 1));
    };
    proximo(0);
  }

  // Várias trocas na mesma parada: um quadro só, uma linha por troca.
  mostrarVariasTrocas(trocas, duracao) {
    const t = this.partida.times[trocas[0].time];
    const LINHA = 74;
    const altura = 104 + trocas.length * LINHA;
    const c = this.add.container(CAMPO.x + CAMPO.w / 2, CAMPO.y + CAMPO.h / 2).setDepth(10);
    c.add(caixa(this, 0, 0, 620, altura, { cor: TEMA.painelEscuro, raio: 28, alfa: 0.95, borda: t.cor, bordaAlfa: 0.8, larguraBorda: 4, sombra: 0.6 }));
    const topo = -altura / 2;
    c.add(icone(this, -140, topo + 44, 'trocar', 30));
    c.add(this.add.text(14, topo + 44, `${trocas.length} substituições`, estiloForte(32, corHex(t.cor))).setOrigin(0.5));
    c.add(this.add.text(-150, topo + 84, 'Sai ▼', estiloForte(16, '#ff6b6b')).setOrigin(0.5));
    c.add(this.add.text(150, topo + 84, 'Entra ▲', estiloForte(16, '#51cf66')).setOrigin(0.5));
    trocas.forEach((l, k) => {
      const y = topo + 104 + k * LINHA + LINHA / 2;
      c.add(fotoJogador(this, -270, y, l.saiu, 26, t.cor, 3));
      c.add(textoQueCabe(this, -234, y, l.saiu.curto, 170, estiloForte(22)).setOrigin(0, 0.5));
      c.add(this.add.text(0, y, '➜', estiloForte(30, '#ffffff')).setOrigin(0.5));
      c.add(fotoJogador(this, 50, y, l.jogador, 26, t.cor, 3));
      c.add(textoQueCabe(this, 86, y, l.jogador.curto, 190, estiloForte(22)).setOrigin(0, 0.5));
      this.adicionarMensagem(`🔁 ${t.nome}: sai ${l.saiu.curto}, entra ${l.jogador.curto}.`);
    });
    c.setScale(0.4);
    this.tweens.add({ targets: c, scale: 1, duration: 250, ease: 'Back.easeOut' });
    this.tweens.add({ targets: c, alpha: 0, delay: duracao, duration: 300, onComplete: () => c.destroy() });
  }

  mostrarTroca(l) {
    const t = this.partida.times[l.time];
    const c = this.add.container(CAMPO.x + CAMPO.w / 2, CAMPO.y + CAMPO.h / 2).setDepth(10);
    c.add(caixa(this, 0, 0, 600, 250, { cor: TEMA.painelEscuro, raio: 28, alfa: 0.95, borda: t.cor, bordaAlfa: 0.8, larguraBorda: 4, sombra: 0.6 }));
    c.add(icone(this, -112, -92, 'trocar', 34));
    c.add(this.add.text(10, -92, 'Substituição', estiloForte(36, corHex(t.cor))).setOrigin(0.5));
    const lado = (x, jogador, rotulo, cor, seta) => {
      c.add(fotoJogador(this, x, 0, jogador, 46, t.cor, 4));
      c.add(this.add.text(x + 52, -34, seta, estiloForte(34, cor)).setOrigin(0.5));
      c.add(textoQueCabe(this, x, 66, jogador.curto, 230, estiloForte(26)).setOrigin(0.5));
      c.add(this.add.text(x, 98, rotulo, estiloForte(20, cor)).setOrigin(0.5));
    };
    lado(-150, l.saiu, 'Sai', '#ff6b6b', '▼');
    lado(150, l.jogador, 'Entra', '#51cf66', '▲');
    c.add(this.add.text(0, 0, '➜', estiloForte(46, '#ffffff')).setOrigin(0.5));
    c.setScale(0.4);
    this.tweens.add({ targets: c, scale: 1, duration: 250, ease: 'Back.easeOut' });
    this.tweens.add({ targets: c, alpha: 0, delay: 1500, duration: 300, onComplete: () => c.destroy() });
    this.adicionarMensagem(`🔁 ${t.nome}: sai ${l.saiu.curto}, entra ${l.jogador.curto}.`);
  }

  // ---------- a cada minuto de jogo ----------

  tick() {
    if (this.comemorando || this.aguardandoPenalti || this.aguardandoTroca || this.mostrandoTrocas || this.mostrandoMotivacao) return; // o relógio espera a comemoração do gol, a escolha do batedor ou a troca do machucado
    if (this.espera > 0) {
      this.espera--;
      return;
    }
    // Termina a jogada anterior antes de começar a nova.
    this.terminarVoo();
    this.fichas.flat().forEach((f) => (f.alvoForcado = null));
    const eventos = this.partida.passo();
    this.textoMinuto.setText(this.partida.rotuloMinuto);
    this.partida.times.forEach((_, ti) => this.mostrarTatica(ti));
    const [pa, pb] = this.partida.posseEmPorcento;
    this.textosPosse[0].setText(`${pa}%`);
    this.textosPosse[1].setText(`${pb}%`);
    this.atualizarLances();

    const posse = eventos.find((e) => e.tipo === 'posse');
    const chute = eventos.find((e) => e.tipo === 'chute');
    const falta = eventos.find((e) => e.tipo === 'falta');
    const penalti = eventos.find((e) => e.tipo === 'penalti');
    const contusao = eventos.find((e) => e.tipo === 'contusao');

    if (contusao) this.mostrarContusao(contusao);
    else if (penalti) this.jogadaDePenalti(falta, penalti.time);
    else if (falta) this.jogadaDeFalta(posse.time, falta);
    else if (chute?.contraAtaque) {
      // Roubou a bola de um time com pouca gente defendendo e saiu rápido.
      this.adicionarMensagem(`⚡ Contra-ataque de ${this.partida.times[chute.time].nome}!`);
      this.jogadaNormal(chute.time, chute);
    } else if (posse) this.jogadaNormal(posse.time, chute);

    for (const ev of eventos) {
      if (ev.tipo === 'fimConversa') this.adicionarMensagem(`A conversa do treinador de ${this.partida.times[ev.time].nome} parou de fazer efeito.`);
      if (ev.tipo === 'acrescimo') this.adicionarMensagem(`O juiz deu ${ev.minutos} minutos de acréscimo.`);
      if (ev.tipo === 'intervalo') this.intervalo();
      if (ev.tipo === 'fim') this.fimDeJogo();
    }
  }

  // Troca de passes do time com a bola, terminando ou não num chute.
  jogadaNormal(ti, chute) {
    const fichas = this.fichas[ti];
    if (this.posse !== ti || !this.portador || this.portador.ti !== ti) {
      // Roubou a bola: o jogador mais perto dela pega.
      this.posse = ti;
      const maisPerto = this.maisPerto(ti, this.bola.x, this.bola.y, false);
      if (maisPerto) this.passar(maisPerto);
    }
    this.posse = ti;
    if (chute) {
      // Jogada que termina em chute: a bola chega ao atacante perto da área e ele chuta.
      const atirador = fichas[chute.idx];
      atirador.alvoForcado = this.pontoDeChute(ti, false);
      atirador.corrida = true; // corre para a área
      this.limiteConducao = 0.9;
      const longe = this.portador && this.paraTime(ti, this.portador.x, this.portador.y).d < 0.55;
      if (longe && this.portador !== atirador) this.depois(150, () => this.passarParaFrente(ti, atirador));
      this.depois(longe ? 420 : 250, () => this.portador !== atirador && this.passar(atirador));
      this.depois(longe ? 780 : 650, () => this.chutar(chute, atirador));
      this.depois(300, () => som.perigo()); // a torcida sente o ataque
    } else {
      // Sem chance de gol neste minuto: o time troca passes e não chega na cara do gol.
      this.limiteConducao = 0.68;
      this.depois(350, () => this.passarParaFrente(ti));
      if (Math.random() < 0.6) this.depois(720, () => this.passarParaFrente(ti));
    }
  }

  jogadaDeFalta(tiComBola, falta) {
    som.apito(falta.cartao ? 'forte' : 'curto');
    this.posse = tiComBola;
    const p = this.partida;
    const nomeTime = p.times[falta.time].nome;
    if (falta.cartao === 'amarelo') {
      this.adicionarMensagem(`🟨 Cartão amarelo para ${falta.jogador.curto} (${nomeTime}). Ficou desanimado, com medo do segundo.`);
      this.mostrarCartao(0xffeb3b, falta.jogador, falta.time, 'Cartão amarelo');
      this.atualizarFichas();
    } else if (falta.cartao === 'vermelho') {
      this.adicionarMensagem(`🟥 ${falta.jogador.curto} (${nomeTime}) foi expulso${falta.segundoAmarelo ? ' com o segundo amarelo' : ''}!`);
      if (falta.setorAbalado?.length) this.adicionarMensagem(`😟 Sem ele, ${falta.setorAbalado.map((j) => j.curto).join(', ')} têm que correr por dois.`);
      this.mostrarCartao(0xe53935, falta.jogador, falta.time, 'Expulso!');
      this.depois(700, () => {
        this.atualizarFichas();
        this.mostrarExpulsos();
      });
    } else {
      this.adicionarMensagem(`Falta de ${falta.jogador.curto}.`);
    }
  }

  // Pênalti: o jogo para, o time escolhe quem vai bater, e aí acontece a cobrança.
  jogadaDePenalti(falta, ti) {
    this.jogadaDeFalta(ti, falta);
    const nome = this.partida.times[ti].nome;
    // Se teve cartão, o alerta do pênalti espera o do cartão sumir.
    const atraso = falta.cartao ? 2000 : 0;
    this.time.delayedCall(atraso, () => this.mostrarAlertaComFoto(falta.jogador, falta.time, 'Pênalti!', '#ffeb3b', `para ${nome}`, `falta de ${falta.jogador.curto}`, 1500));
    this.adicionarMensagem(`Pênalti para ${nome}!`);
    this.time.delayedCall(250, () => som.apito('forte'));
    this.aguardandoPenalti = true;
    this.portador = null;
    this.voo = null;
    const marca = this.pontoDeChute(ti, true);
    this.bola.setPosition(marca.x + (ti === 0 ? 10 : -10), marca.y);
    this.time.delayedCall(atraso + 1900, () => this.escolherCobrador(ti));
  }

  escolherCobrador(ti) {
    const t = this.partida.times[ti];
    const c = this.add.container(CAMPO.x + CAMPO.w / 2, CAMPO.y + CAMPO.h / 2).setDepth(12);
    c.add(caixa(this, 0, 0, 780, 440, { cor: TEMA.painelEscuro, raio: 30, alfa: 0.96, borda: t.cor, bordaAlfa: 0.9, larguraBorda: 5, sombra: 0.6 }));
    c.add(this.add.text(0, -180, `Pênalti para ${t.nome}!`, estiloForte(40, corHex(t.cor))).setOrigin(0.5));
    c.add(this.add.text(0, -138, 'Quem vai bater? Toque no craque.', estilo(20, '#ffffff')).setOrigin(0.5));
    const lista = this.partida.emCampo(ti);
    lista.forEach(({ e, idx }, k) => {
      const linha = Math.floor(k / 6);
      const naLinha = Math.min(6, lista.length - linha * 6);
      const x = (k % 6 - (naLinha - 1) / 2) * 118;
      const y = -55 + linha * 118;
      const foto = fotoJogador(this, x, y, e.jogador, 36, t.cor, 4);
      const alvo = this.add.circle(x, y + 14, 50, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
      alvo.on('pointerover', () => foto.setScale(1.12));
      alvo.on('pointerout', () => foto.setScale(1));
      alvo.on('pointerdown', () => {
        c.destroy();
        this.baterPenalti(ti, idx);
      });
      c.add([foto, textoQueCabe(this, x, y + 50, e.jogador.curto, 112, estiloForte(16)).setOrigin(0.5), alvo]);
    });
    c.setScale(0.5);
    this.tweens.add({ targets: c, scale: 1, duration: 250, ease: 'Back.easeOut' });
  }

  baterPenalti(ti, idx) {
    const chute = this.partida.cobrarPenalti(idx);
    this.aguardandoPenalti = false;
    if (!chute) return;
    this.espera = 3; // dá tempo da cobrança acontecer, mesmo na velocidade rápida
    const cobrador = this.fichas[ti][chute.idx];
    const marca = this.pontoDeChute(ti, true);
    cobrador.alvoForcado = { x: marca.x + (ti === 0 ? -14 : 14), y: marca.y };
    this.adicionarMensagem(`${chute.jogador.curto} vai bater o pênalti...`);
    // A cobrança aparece na mesma tela da disputa de pênaltis (gol grande, goleiro pulando).
    this.time.delayedCall(500, () => {
      this.scene.launch('CenaPenaltis', { cobrancaNoJogo: chute, partida: this.partida, estado: this.estado });
      this.scene.bringToTop('CenaPenaltis');
      this.scene.bringToTop('CenaConfig');
      this.scene.pause();
    });
  }

  // Depois da tela do pênalti: a bola aparece onde terminou e o jogo segue (gol, defesa ou fora).
  depoisDoPenalti(chute) {
    const ti = chute.time;
    const cobrador = this.fichas[ti][chute.idx];
    const goleiro = this.goleiroDe(1 - ti);
    const golX = ti === 0 ? CAMPO.x + CAMPO.w + 8 : CAMPO.x - 8;
    const golY = CAMPO.y + CAMPO.h / 2;
    if (chute.resultado === 'gol') this.bola.setPosition(golX, golY + Phaser.Math.Between(-20, 20));
    else if (chute.resultado === 'defesa' && goleiro) this.bola.setPosition(goleiro.x, goleiro.y);
    else this.bola.setPosition(golX + (ti === 0 ? 14 : -14), golY + 80);
    this.portador = null;
    this.resultadoDoChute(chute, cobrador, goleiro);
  }

  chutar(ev, atirador) {
    const p = this.partida;
    const ti = ev.time;
    const golX = ti === 0 ? CAMPO.x + CAMPO.w + 8 : CAMPO.x - 8;
    const golY = CAMPO.y + CAMPO.h / 2;
    const canto = Math.random() < 0.5 ? -1 : 1;
    let alvo = { x: golX, y: golY + canto * Phaser.Math.Between(10, 30) };
    if (ev.resultado === 'fora') alvo = { x: golX + (ti === 0 ? 14 : -14), y: golY + canto * Phaser.Math.Between(55, 100) };
    const goleiro = this.goleiroDe(1 - ti);
    if (goleiro) {
      goleiro.mergulho = true;
      // O goleiro pula: na direção certa quando defende, para o outro lado quando é gol.
      const xg = golX + (ti === 0 ? -16 : 16);
      if (ev.resultado === 'defesa') {
        alvo = { x: xg, y: golY + canto * Phaser.Math.Between(8, 24) };
        goleiro.alvoForcado = { x: xg, y: alvo.y };
      } else if (ev.resultado === 'gol') goleiro.alvoForcado = { x: xg, y: golY - canto * 22 };
      else goleiro.alvoForcado = { x: xg, y: golY + canto * 14 };
    }

    // Marca o chute: um estalo no pé do atacante e o rastro da bola.
    const estalo = this.add.circle(this.bola.x, this.bola.y, 6, 0xffffff, 0.9).setDepth(5);
    this.tweens.add({ targets: estalo, radius: 22, alpha: 0, duration: 300, onComplete: () => estalo.destroy() });
    this.rastro = { x: this.bola.x, y: this.bola.y };
    this.portador = null;
    this.voarBola(alvo, 2.6, () => this.resultadoDoChute(ev, atirador, goleiro));
  }

  // O que acontece quando a bola chega: gol, defesa ou fora.
  resultadoDoChute(ev, atirador, goleiro) {
    const p = this.partida;
    const ti = ev.time;
    {
      this.rastro = null;
      if (atirador) {
        atirador.alvoForcado = null;
        atirador.corrida = false;
      }
      if (goleiro) this.depois(500, () => ((goleiro.alvoForcado = null), (goleiro.mergulho = false)));
      if (ev.resultado === 'gol') {
        this.textoPlacar.setText(`${p.placar[0]}  x  ${p.placar[1]}`);
        this.mostrarGol(ev, ti);
        som.gol();
        this.adicionarMensagem(`⚽ GOL de ${p.times[ti].nome}! ${ev.jogador.curto} marcou${ev.penalti ? ' de pênalti' : ''}!${ev.assistencia ? ` Passe de ${ev.assistencia.curto}.` : ''}`);
        this.atualizarFichas();
        this.cameras.main.shake(250, 0.004);
        for (const r of ev.reacoes) {
          const motivo = r.motivo === 'clássico' ? 'clássico' : r.motivo === 'seleções' ? 'rivalidade de seleções' : 'duelo';
          if (r.tipo === 'abalado') this.adicionarMensagem(`😟 ${r.jogador.curto} ficou abalado com o gol de ${r.autor.curto} (${motivo}).`);
          else this.adicionarMensagem(`🔥 ${r.jogador.curto} ficou motivado depois do gol de ${r.autor.curto} (${motivo}).`);
          this.balao(1 - ti, r.jogador, r.tipo === 'abalado' ? 'abalado' : 'motivado', r.tipo === 'abalado' ? '#90caf9' : '#ffab40');
        }
        this.espera = 2;
        this.depois(1100, () => this.saidaDeBola());
      } else if (ev.resultado === 'defesa') {
        this.adicionarMensagem(`🧤 ${ev.goleiro ? ev.goleiro.curto : 'O goleiro'} defendeu o chute de ${ev.jogador.curto}!`);
        this.posse = 1 - ti;
        if (goleiro) this.portador = goleiro;
      } else {
        this.adicionarMensagem(`${ev.jogador.curto} chutou para fora.`);
        this.depois(450, () => {
          this.posse = 1 - ti;
          if (goleiro) {
            this.bola.setPosition(goleiro.x, goleiro.y);
            this.portador = goleiro;
          }
        });
      }
    }
  }

  intervalo() {
    som.apito('intervalo');
    this.textoMinuto.setText('Intervalo');
    this.mostrarAviso('Intervalo', '#ffffff', 'Hora de pensar nas trocas!');
    this.adicionarMensagem('Fim do primeiro tempo.');
    this.relogio.paused = true;
    this.intervaloPendente = true;
    this.saidaDeBola();
    this.time.delayedCall(1800, () => this.intervaloPendente && this.abrirPausa('intervalo'));
  }

  fimDeJogo() {
    som.apito('fim');
    this.encerrado = true;
    this.relogio.remove();
    this.textoMinuto.setText('Fim');
    const [a, b] = this.partida.placar;
    const empate = a === b;
    this.mostrarAviso(empate ? 'Empate! Vai para os pênaltis!' : 'Fim de jogo!', '#ffffff');
    this.adicionarMensagem(empate ? 'Fim de jogo! Empate: vai para os pênaltis!' : 'Fim de jogo!');
    this.saidaDeBola();
    const proxima = empate ? 'CenaPenaltis' : 'CenaFim';
    this.time.delayedCall(empate ? 3000 : 2500, () => this.scene.start(proxima, { estado: this.estado, partida: this.partida }));
  }

  saidaDeBola() {
    this.posse = null;
    this.portador = null;
    this.voo = null;
    this.bola.setPosition(CAMPO.x + CAMPO.w / 2, CAMPO.y + CAMPO.h / 2);
  }

  // ---------- bola ----------

  passar(ficha) {
    if (!ficha || !ficha.visible) return;
    this.portador = null;
    this.voarBola(ficha, 1, () => (this.portador = ficha));
  }

  passarParaFrente(ti, exceto) {
    const atual = this.portador;
    if (!atual || atual.ti !== ti || this.posse !== ti) return;
    const vagaAtual = this.vagaDe(atual);
    const opcoes = this.fichas[ti].filter((f) => f !== atual && f !== exceto && f.visible && this.vagaDe(f).pos !== 'GOL' && this.vagaDe(f).x >= vagaAtual.x - 0.08);
    if (!opcoes.length) return;
    const preferidos = PREFERIDOS[this.partida.times[ti].taticaAtaque];
    const doJeito = preferidos ? opcoes.filter((f) => preferidos.includes(this.vagaDe(f).pos)) : [];
    this.passar(Phaser.Utils.Array.GetRandom(doJeito.length && Math.random() < 0.8 ? doJeito : opcoes));
  }

  // alvo pode ser uma ficha (que se mexe) ou um ponto fixo.
  voarBola(alvo, rapidez, aoChegar) {
    this.terminarVoo();
    const dist = Phaser.Math.Distance.Between(this.bola.x, this.bola.y, alvo.x, alvo.y);
    this.voo = { de: { x: this.bola.x, y: this.bola.y }, alvo, t: 0, dur: Phaser.Math.Clamp(dist / (0.6 * rapidez), 150, 800), aoChegar };
  }

  terminarVoo() {
    const v = this.voo;
    if (!v) return;
    this.voo = null;
    this.bola.setPosition(v.alvo.x, v.alvo.y);
    v.aoChegar?.();
  }

  // ---------- movimento (a cada quadro) ----------

  update(tempo, delta) {
    const dt = Math.min(delta, 50) / 1000 * this.velocidade;
    this.marcador = this.posse == null ? null : this.maisPerto(1 - this.posse, this.bola.x, this.bola.y, true);

    this.fichas.forEach((lista, ti) =>
      lista.forEach((f) => {
        if (!f.visible) return;
        const alvo = this.alvoDe(f, ti, tempo);
        const dx = alvo.x - f.x;
        const dy = alvo.y - f.y;
        const dist = Math.hypot(dx, dy);
        const vmax = (f === this.portador ? VELOCIDADE_COM_BOLA : VELOCIDADE_JOGADOR) * f.folego * dt * (f.alvoForcado && f.mergulho ? 5 : f.alvoForcado && f.corrida ? 1.8 : 1);
        if (dist > 0.5) {
          const passo = Math.min(dist, vmax);
          f.x += (dx / dist) * passo;
          f.y += (dy / dist) * passo;
        }
      }),
    );

    if (!this.linhaRastro) this.linhaRastro = this.add.graphics().setDepth(4);
    this.linhaRastro.clear();
    if (this.rastro && this.voo) {
      this.linhaRastro.lineStyle(5, 0xffffff, 0.35).lineBetween(this.rastro.x, this.rastro.y, this.bola.x, this.bola.y);
      this.linhaRastro.lineStyle(2, 0xffffff, 0.7).lineBetween(this.rastro.x, this.rastro.y, this.bola.x, this.bola.y);
    }
    if (this.voo) {
      const v = this.voo;
      v.t += (delta * this.velocidade) / v.dur;
      const k = Math.min(1, v.t);
      const e = 1 - (1 - k) * (1 - k);
      this.bola.setPosition(v.de.x + (v.alvo.x - v.de.x) * e, v.de.y + (v.alvo.y - v.de.y) * e);
      if (k >= 1) {
        this.voo = null;
        v.aoChegar?.();
      }
    } else if (this.portador) {
      const dir = this.portador.ti === 0 ? 1 : -1;
      this.bola.setPosition(this.portador.x + dir * 13, this.portador.y + 7);
    }
  }

  alvoDe(f, ti, tempo) {
    if (f.alvoForcado) return f.alvoForcado;
    const vaga = this.vagaDe(f);
    const bolaT = this.paraTime(ti, this.bola.x, this.bola.y);

    if (f === this.marcador) {
      // Vai pressionar quem está com a bola, ficando entre a bola e o próprio gol.
      return { x: this.bola.x + (ti === 0 ? -16 : 16), y: this.bola.y + 6 };
    }
    if (f === this.portador && !this.voo) {
      // Conduz a bola em direção ao gol.
      const atual = this.paraTime(ti, f.x, f.y);
      const limite = this.limiteConducao ?? 0.7;
      return this.naTela(ti, Math.min(Math.max(atual.d, Math.min(atual.d + 0.15, limite)), limite + 0.02), atual.l + (0.5 - atual.l) * 0.15);
    }

    let d = vaga.x;
    let l = vaga.y;
    if (this.posse == null) {
      d = Math.min(d * 0.9, 0.45); // saída de bola: cada time no seu campo
    } else if (vaga.pos === 'GOL') {
      d = 0.03 + Math.max(0, bolaT.d - 0.5) * 0.12; // sai um pouco do gol quando a bola está longe
      l = 0.5 + (bolaT.l - 0.5) * 0.25;
    } else {
      const atacando = this.posse === ti;
      const { taticaAtaque, taticaDefesa } = this.partida.times[ti];
      d += atacando ? 0.12 + AVANCO_NO_ATAQUE[vaga.pos] : -0.06;
      d += atacando ? AJUSTE_TATICA_ATAQUE[taticaAtaque] : AJUSTE_TATICA_DEFESA[taticaDefesa] + (taticaAtaque === 'tudo' ? 0.08 : 0);
      if (taticaDefesa === 'retranca') l += (0.5 - l) * 0.2; // time bem fechado
      d += (bolaT.d - 0.5) * 0.3; // o time todo acompanha a bola
      if (atacando && ['LE', 'LD', 'PE', 'PD'].includes(vaga.pos)) l += l < 0.5 ? -0.05 : 0.05; // abre o campo
      l += (bolaT.l - l) * (atacando ? 0.15 : 0.35); // na defesa, fecha os espaços perto da bola
    }
    // Movimento constante, como no futebol de verdade.
    d += Math.sin(tempo * 0.0011 * f.ritmo + f.fase) * 0.02;
    l += Math.cos(tempo * 0.0009 * f.ritmo + f.fase * 1.7) * 0.03;
    return this.naTela(ti, Phaser.Math.Clamp(d, 0.02, 0.97), Phaser.Math.Clamp(l, 0.02, 0.98));
  }

  // ---------- ajudantes ----------

  vagaDe(f) {
    return this.partida.times[f.ti].campo[f.idx].vaga;
  }

  goleiroDe(ti) {
    return this.fichas[ti].find((f) => f.visible && this.vagaDe(f).pos === 'GOL') ?? null;
  }

  maisPerto(ti, x, y, semGoleiro) {
    let melhor = null;
    let menor = Infinity;
    for (const f of this.fichas[ti]) {
      if (!f.visible || (semGoleiro && this.vagaDe(f).pos === 'GOL')) continue;
      const d = Phaser.Math.Distance.Between(f.x, f.y, x, y);
      if (d < menor) {
        menor = d;
        melhor = f;
      }
    }
    return melhor;
  }

  pontoDeChute(ti, penalti) {
    return penalti ? this.naTela(ti, 0.895, 0.5) : this.naTela(ti, Phaser.Math.FloatBetween(0.78, 0.87), Phaser.Math.FloatBetween(0.3, 0.7));
  }

  // d = profundidade (0 = próprio gol, 1 = gol do adversário), l = lado. O time 1 ataca para a esquerda.
  naTela(ti, d, l) {
    if (ti === 1) {
      d = 1 - d;
      l = 1 - l;
    }
    return { x: CAMPO.x + d * CAMPO.w, y: CAMPO.y + (0.04 + l * 0.92) * CAMPO.h };
  }

  paraTime(ti, x, y) {
    let d = (x - CAMPO.x) / CAMPO.w;
    let l = ((y - CAMPO.y) / CAMPO.h - 0.04) / 0.92;
    if (ti === 1) {
      d = 1 - d;
      l = 1 - l;
    }
    return { d, l };
  }

  // ---------- desenho ----------

  criarPlacar() {
    const [a, b] = this.partida.times;
    const cx = CAMPO.x + CAMPO.w / 2;
    // Placar: nome de cada time numa pílula da sua cor, gols no meio.
    caixa(this, cx, 36, 600, 62, { cor: TEMA.painel, raio: 31, borda: 0xffffff, bordaAlfa: 0.08 });
    caixa(this, cx - 175, 30, 210, 40, { cor: a.cor, raio: 20, brilho: 0.25, sombra: 0.2 });
    caixa(this, cx + 175, 30, 210, 40, { cor: b.cor, raio: 20, brilho: 0.25, sombra: 0.2 });
    textoQueCabe(this, cx - 175, 30, a.nome, 190, estiloForte(24, corTextoSobre(a.cor))).setOrigin(0.5);
    textoQueCabe(this, cx + 175, 30, b.nome, 190, estiloForte(24, corTextoSobre(b.cor))).setOrigin(0.5);
    this.textoPlacar = this.add.text(cx, 28, '0  x  0', estiloForte(36)).setOrigin(0.5);
    // Posse de bola: o rótulo fica no meio, embaixo do placar, e o número de cada time embaixo do nome dele.
    this.add.text(cx, 61, 'posse de bola', estilo(11, TEMA.textoSuave)).setOrigin(0.5);
    this.textosPosse = [a, b].map((t, ti) => this.add.text(cx + (ti === 0 ? -175 : 175), 61, '50%', estiloForte(14, corHex(t.cor))).setOrigin(0.5));
    caixa(this, 1087, 36, 150, 52, { cor: 0xffffff, cor2: 0xdfe6f5, raio: 26 });
    this.textoMinuto = this.add.text(1087, 36, "0'", estilo(28, '#1d2b53', { fontFamily: FONTE_FORTE })).setOrigin(0.5);
  }

  // Botões de instrução e do treinador para os dois times: dá para usar a qualquer momento.
  criarPainelTaticas() {
    this.botoesTatica = this.partida.times.map((t, ti) => {
      const y0 = 74 + ti * 262;
      caixa(this, 1087, y0 + 125, 370, 252, { cor: TEMA.painel, raio: 18, borda: t.cor, bordaAlfa: 0.9, larguraBorda: 3 });
      this.add.text(912, y0 + 3, `Instruções: ${t.nome}`, estiloForte(16, corHex(t.cor)));
      const botoes = ORDEM_TATICAS.map((id, k) => {
        const b = botaoIcone(this, 955 + (k % 4) * 88, y0 + 60 + Math.floor(k / 4) * 70, `tatica-${id}`, TATICAS[id].nome, () => this.mudarTatica(ti, id), {
          largura: 84,
          altura: 66,
          tamanho: 10,
          ladoIcone: 42,
        });
        const rotulo = b.list[2];
        if (rotulo.width > 78) rotulo.setScale(78 / rotulo.width);
        return b;
      });
      botoes.explicacao = this.add.text(912, y0 + 167, '', estilo(11, '#cfd8dc', { wordWrap: { width: 350 } }));
      this.add.text(912, y0 + 200, 'Treinador', estilo(13, '#ffffff', { fontFamily: FONTE_FORTE }));
      botoes.conversas = ORDEM_CONVERSAS.map((id, k) =>
        botaoIcone(this, 1040 + k * 77, y0 + 222, `treinador-${id}`, CONVERSAS[id].nome, () => this.conversar(ti, id), {
          largura: 73,
          altura: 50,
          tamanho: 10,
          ladoIcone: 30,
          cor: 0xffe082,
        }),
      );
      botoes.espera = this.add.text(912, y0 + 218, '', estilo(11, '#90a4ae', { wordWrap: { width: 80 } }));
      return botoes;
    });
    this.criarPainelLances();
    this.partida.times.forEach((_, ti) => this.mostrarTatica(ti));
  }

  // Chutes e chutes no gol: barras de cada time, uma de cada lado, que crescem a cada chute.
  criarPainelLances() {
    const [a, b] = this.partida.times;
    caixa(this, 1087, 620, 370, 52, { cor: TEMA.painel, raio: 14, borda: 0xffffff, bordaAlfa: 0.08 });
    this.linhasLances = [
      ['chutes', 'Chutes', 607],
      ['noGol', 'No gol', 633],
    ].map(([chave, rotulo, y]) => {
      const trilho = (x, ox) => this.add.rectangle(x, y, 110, 9, 0xffffff, 0.08).setOrigin(ox, 0.5);
      trilho(1040, 1);
      trilho(1134, 0);
      const barras = [this.add.rectangle(1040, y, 110, 9, a.cor).setOrigin(1, 0.5), this.add.rectangle(1134, y, 110, 9, b.cor).setOrigin(0, 0.5)];
      barras.forEach((r) => r.setScale(0, 1));
      this.add.text(1087, y, rotulo, estiloForte(13, '#cfd8e3')).setOrigin(0.5);
      const numeros = [
        this.add.text(916, y, '0', estiloForte(16, corHex(a.cor))).setOrigin(0.5),
        this.add.text(1258, y, '0', estiloForte(16, corHex(b.cor))).setOrigin(0.5),
      ];
      return { chave, barras, numeros, valores: [0, 0] };
    });
  }

  atualizarLances() {
    const est = this.partida.estatisticas;
    const maximo = Math.max(6, ...est.chutes);
    for (const linha of this.linhasLances) {
      linha.numeros.forEach((n, ti) => {
        const v = est[linha.chave][ti];
        if (v === linha.valores[ti]) return;
        linha.valores[ti] = v;
        n.setText(String(v));
        this.tweens.add({ targets: n, scale: { from: 1.6, to: 1 }, duration: 350, ease: 'Back.Out' });
      });
      linha.barras.forEach((r, ti) => this.tweens.add({ targets: r, scaleX: est[linha.chave][ti] / maximo, duration: 400, ease: 'Cubic.Out' }));
    }
  }

  conversar(ti, tipo) {
    if (this.encerrado) return;
    const t = this.partida.times[ti];
    const r = this.partida.conversar(ti, tipo);
    if (!r.ok) {
      this.adicionarMensagem(`${t.nome}: ${r.msg}`);
      return;
    }
    const c = CONVERSAS[tipo];
    let texto = `${c.icone} O treinador de ${t.nome} ${c.frase}. ${r.gostaram.length} jogadores gostaram`;
    if (r.naoGostaram.length) texto += ` e ${r.naoGostaram.length} não gostaram`;
    this.adicionarMensagem(`${texto}.`);
    r.gostaram.forEach((j) => this.balao(ti, j, '+', '#76ff03'));
    r.naoGostaram.forEach((j) => this.balao(ti, j, '-', '#ff5252'));
    this.mostrarTatica(ti);
  }

  mudarTatica(ti, id) {
    if (this.encerrado || this.partida.tatica(ti) === id) return;
    this.partida.mudarTatica(ti, id);
    this.mostrarTatica(ti);
    this.adicionarMensagem(`📣 ${this.partida.times[ti].nome} mandou: ${TATICAS[id].nome}!`);
  }

  mostrarTatica(ti) {
    const t = this.partida.times[ti];
    const botoes = this.botoesTatica[ti];
    const atual = this.partida.tatica(ti);
    ORDEM_TATICAS.forEach((id, k) => {
      const ativa = id === atual;
      botoes[k].setCor(ativa ? t.cor : 0xffffff, ativa ? corTextoSobre(t.cor) : '#1d2b53');
      botoes[k].setDestaque(ativa);
    });
    botoes.explicacao.setText(`${TATICAS[atual].nome}: ${TATICAS[atual].explicacao}`);
    const espera = Math.max(0, t.podeConversarEm - this.partida.minutosJogados);
    botoes.conversas.forEach((b) => b.setAtivo(espera === 0 && !this.encerrado));
    botoes.espera.setText(espera > 0 ? `de novo em ${espera} min` : t.conversa ? 'fazendo efeito' : '');
  }

  // Um aviso pequeno em cima de um jogador (ex.: "abalado").
  balao(ti, jogador, texto, cor) {
    const idx = this.partida.times[ti].campo.findIndex((e) => e.jogador === jogador);
    const ficha = this.fichas[ti][idx];
    if (!ficha) return;
    const t = this.add.text(ficha.x, ficha.y - 30, texto, estiloForte(16, cor)).setOrigin(0.5).setDepth(8);
    // O balão acompanha a bolinha do jogador enquanto ele corre, e no fim sobe e some.
    const e = { sobe: 0, alfa: 1 };
    const seguir = () => t.active && t.setPosition(ficha.x, ficha.y - 30 - e.sobe).setAlpha(e.alfa);
    const parar = () => (this.events.off('postupdate', seguir), t.destroy());
    this.events.on('postupdate', seguir);
    this.events.once('shutdown', parar);
    this.tweens.add({
      targets: e,
      sobe: 30,
      alfa: 0,
      delay: this.dur(1500),
      duration: this.dur(600),
      onComplete: () => (this.events.off('shutdown', parar), parar()),
    });
  }

  dur(ms) {
    return ms / this.velocidade;
  }

  criarFichas() {
    this.fichas = this.partida.times.map((t, ti) =>
      t.campo.map((e, idx) => {
        const c = this.add.container(0, 0).setDepth(2);
        const nome = this.add.text(0, 24, '', estilo(12, '#ffffff', { fontFamily: FONTE_FORTE, stroke: '#0b1026', strokeThickness: 3, align: 'center', lineSpacing: -3 })).setOrigin(0.5, 0);
        c.add(nome);
        Object.assign(c, { nome, foto: null, ti, idx, fase: Math.random() * Math.PI * 2, ritmo: 0.7 + Math.random() * 0.6, folego: 1, alvoForcado: null });
        const inicio = this.naTela(ti, Math.min(e.vaga.x * 0.9, 0.45), e.vaga.y);
        c.setPosition(inicio.x, inicio.y);
        return c;
      }),
    );
    this.atualizarFichas();
  }

  atualizarFichas() {
    this.partida.times.forEach((t, ti) =>
      t.campo.forEach((e, idx) => {
        const ficha = this.fichas[ti][idx];
        if (ficha.jogador !== e.jogador) {
          ficha.foto?.destroy();
          // Bolinha do campo: foto, anel grosso na cor do time e borda preta por fora.
          ficha.foto = fotoJogador(this, 0, 0, e.jogador, 16, t.cor, 6, t.cor, { contorno: true });
          ficha.addAt(ficha.foto, 0);
          ficha.jogador = e.jogador;
          encaixarNome(ficha.nome, e.jogador.curto, 84);
          // A carinha da motivação aparece só na pausa (no campo poluiria as bolinhas).
        }
        ficha.setVisible(!e.expulso);
        // Luvinha do lado esquerdo da bolinha: mostra quem está no gol agora.
        const noGol = e.vaga.pos === 'GOL';
        if (noGol && !ficha.marcaGoleiro) {
          ficha.marcaGoleiro = icone(this, -16, 13, 'marcaGoleiro', 18);
          ficha.add(ficha.marcaGoleiro);
        }
        ficha.marcaGoleiro?.setVisible(noGol);
        this.desenharMarcas(ficha, e.jogador);
        ficha.folego = 0.6 + 0.4 * (e.energia / 100); // cansado corre menos
        if (e.expulso && this.portador === ficha) this.portador = null;
      }),
    );
  }

  // Marquinhas ao lado da bolinha: gols (bola), assistências (chuteira) e cartão amarelo.
  desenharMarcas(ficha, jogador) {
    const m = this.partida.marcasDe(jogador);
    const chave = `${jogador.id}-${m.gols}-${m.assistencias}-${m.amarelos}`;
    if (ficha.chaveMarcas === chave) return;
    ficha.chaveMarcas = chave;
    ficha.marcas?.destroy();
    // As marcas ficam coladas na bolinha do jogador (raio 19), em volta do lado direito.
    const c = this.add.container(0, 0);
    const lugares = [-50, -5, 40].map((a) => ({ x: Math.cos((a * Math.PI) / 180) * 21, y: Math.sin((a * Math.PI) / 180) * 21 }));
    let k = 0;
    const numero = (n, x, y) => {
      if (n < 2) return;
      c.add(this.add.text(x + 7, y + 5, String(n), estilo(10, '#ffffff', { fontFamily: FONTE_FORTE, stroke: '#0b1026', strokeThickness: 3 })).setOrigin(0.5));
    };
    if (m.gols > 0) {
      const { x, y } = lugares[k++];
      c.add(icone(this, x, y, m.gols >= 3 ? 'golTriplo' : 'gol', 18));
      numero(m.gols, x, y);
    }
    if (m.assistencias > 0) {
      const { x, y } = lugares[k++];
      c.add(icone(this, x, y, m.assistencias >= 3 ? 'assistenciaTripla' : 'assistencia', 18));
      numero(m.assistencias, x, y);
    }
    if (m.amarelos > 0) {
      const { x, y } = lugares[k++];
      c.add(this.add.rectangle(x, y, 8, 11, 0xffd600).setStrokeStyle(1.2, 0x0b1026));
    }
    ficha.marcas = c;
    ficha.add(c);
  }

  // Expulsos somem do campo e ficam anotados embaixo do nome do time, no placar.
  mostrarExpulsos() {
    const cx = CAMPO.x + CAMPO.w / 2;
    this.textosExpulsos ??= [0, 1].map((ti) =>
      this.add.text(cx + (ti === 0 ? -200 : 200), 61, '', estilo(11, '#ffffff', { fontFamily: FONTE_FORTE })).setOrigin(ti === 0 ? 1 : 0, 0.5).setDepth(3),
    );
    this.partida.expulsos.forEach((lista, ti) => {
      this.textosExpulsos[ti].setText(lista.map((x) => `🟥 ${x.jogador.curto} ${x.minuto}`).join('   '));
      if (this.textosExpulsos[ti].width > 90) this.textosExpulsos[ti].setScale(90 / this.textosExpulsos[ti].width);
    });
  }

  // Contusão: o jogo para, aparece a foto do machucado e, se ainda dá para trocar,
  // a tela de trocas abre com ele marcado (só volta ao jogo depois de escolher quem entra).
  mostrarContusao(ev) {
    som.apito('curto');
    const t = this.partida.times[ev.time];
    this.adicionarMensagem(`🚑 ${ev.jogador.curto} (${t.nome}) se machucou${ev.trocaObrigatoria ? '' : ' e saiu. Sem trocas, o time fica com um a menos'}.`);
    const c = this.mostrarAlertaComFoto(ev.jogador, ev.time, 'Machucou!', '#ff8a80', ev.jogador.curto, ev.trocaObrigatoria ? 'Precisa trocar' : 'Sem trocas: um a menos', 1900);
    c.add(icone(this, -118, 44, 'contusao', 44));
    if (this.portador?.ti === ev.time && this.portador === this.fichas[ev.time][ev.idx]) this.portador = null;
    if (!ev.trocaObrigatoria) {
      this.depois(700, () => this.atualizarFichas());
      return;
    }
    this.aguardandoTroca = true;
    this.time.delayedCall(2200, () => {
      if (this.partida.trocaPendente) this.abrirPausa('contusao');
      else this.aguardandoTroca = false; // a troca já foi feita numa pausa
    });
  }

  // Cartão: foto do jogador com o cartão na mão, o nome e o time. Some mais rápido que o gol.
  mostrarCartao(cor, jogador, ti, titulo) {
    const c = this.mostrarAlertaComFoto(jogador, ti, titulo, cor === 0xffeb3b ? '#ffeb3b' : '#ff5252', jogador.curto, this.partida.times[ti].nome, 1700);
    const cartao = caixa(this, -110, 26, 34, 48, { cor, raio: 5, brilho: 0.3 }).setAngle(12);
    c.add(cartao);
  }

  // Alerta rápido no meio do campo, sempre com a foto do jogador envolvido.
  mostrarAlertaComFoto(jogador, ti, titulo, cor, linha1, linha2, duracao) {
    const t = this.partida.times[ti];
    const c = this.add.container(CAMPO.x + CAMPO.w / 2, CAMPO.y + CAMPO.h / 2).setDepth(10);
    c.add(caixa(this, 0, 0, 520, 170, { cor: TEMA.painelEscuro, raio: 28, alfa: 0.94, borda: t.cor, bordaAlfa: 0.8, larguraBorda: 4, sombra: 0.6 }));
    c.add(fotoJogador(this, -165, 0, jogador, 58, t.cor, 5));
    c.add(textoQueCabe(this, 75, -42, titulo, 320, estiloForte(46, cor)).setOrigin(0.5));
    c.add(textoQueCabe(this, 75, 12, linha1, 320, estiloForte(32)).setOrigin(0.5));
    c.add(textoQueCabe(this, 75, 52, linha2, 320, estilo(20, TEMA.textoSuave)).setOrigin(0.5));
    c.setScale(0.4);
    this.tweens.add({ targets: c, scale: 1, duration: 250, ease: 'Back.easeOut' });
    this.tweens.add({ targets: c, alpha: 0, delay: duracao, duration: 300, onComplete: () => c.destroy() });
    return c;
  }

  // Centralizado no campo, como os outros avisos da partida.
  mostrarAviso(texto, cor, subtitulo = '') {
    const c = this.add.container(CAMPO.x + CAMPO.w / 2, CAMPO.y + CAMPO.h / 2 - (subtitulo ? 28 : 0)).setDepth(10);
    const t = this.add.text(0, 0, texto, estiloForte(76, cor)).setOrigin(0.5);
    const largura = Math.max(t.width, subtitulo ? 420 : 0) + 90;
    c.add(caixa(this, 0, subtitulo ? 28 : 0, Math.round(largura), subtitulo ? 170 : 116, { cor: TEMA.painelEscuro, raio: 30, alfa: 0.9, borda: 0xffffff, bordaAlfa: 0.15, sombra: 0.6 }));
    c.add(t);
    if (subtitulo) c.add(this.add.text(0, 70, subtitulo, estiloForte(32)).setOrigin(0.5));
    const escala = Math.min(1, (CAMPO.w - 30) / largura); // textos longos encolhem para caber no campo
    c.setScale(0.4 * escala);
    this.tweens.add({ targets: c, scale: escala, duration: 300, ease: 'Back.easeOut' });
    this.tweens.add({ targets: c, alpha: 0, delay: 1300, duration: 400, onComplete: () => c.destroy() });
  }

  // Comemoração do gol: foto grande de quem marcou (e de quem deu o passe), por uns 4 segundos.
  // Durante a comemoração o relógio do jogo espera.
  mostrarGol(ev, ti) {
    const t = this.partida.times[ti];
    this.comemorando = true;
    const c = this.add.container(CAMPO.x + CAMPO.w / 2, CAMPO.y + CAMPO.h / 2).setDepth(10);
    const temPasse = !!ev.assistencia;
    const altura = temPasse ? 300 : 250;
    c.add(caixa(this, 0, 0, 620, altura, { cor: TEMA.painelEscuro, raio: 34, alfa: 0.94, borda: t.cor, bordaAlfa: 0.9, larguraBorda: 5, sombra: 0.6 }));
    const yTopo = -altura / 2;
    c.add(fotoJogador(this, -185, temPasse ? -25 : 0, ev.jogador, 82, t.cor, 6));
    c.add(this.add.text(85, yTopo + 62, 'GOOOL!', estiloForte(70, corHex(t.cor))).setOrigin(0.5));
    c.add(textoQueCabe(this, 85, yTopo + 128, ev.jogador.curto, 330, estiloForte(40)).setOrigin(0.5));
    c.add(this.add.text(85, yTopo + 170, `${t.nome}${ev.penalti ? '  ·  de pênalti' : ''}`, estilo(22, TEMA.textoSuave)).setOrigin(0.5));
    if (temPasse) {
      c.add(fotoJogador(this, 0, yTopo + 238, ev.assistencia, 26, t.cor, 3));
      c.add(icone(this, -20, yTopo + 256, 'assistencia', 20));
      c.add(textoQueCabe(this, 36, yTopo + 238, `Passe de ${ev.assistencia.curto}`, 250, estilo(22)).setOrigin(0, 0.5));
    }
    c.setScale(0.4);
    this.tweens.add({ targets: c, scale: 1, duration: 320, ease: 'Back.easeOut' });
    this.time.delayedCall(4000, () => {
      this.comemorando = false;
      this.tweens.add({ targets: c, alpha: 0, scale: 0.9, duration: 350, onComplete: () => c.destroy() });
    });
  }

  adicionarMensagem(texto) {
    this.mensagens.unshift(`${this.partida.rotuloMinuto}  ${texto}`);
    this.mensagens.length = Math.min(this.mensagens.length, 3);
    this.linhas.forEach((l, k) => l.setText(this.mensagens[k] ?? ''));
  }
}
