// Montagem dos times, tudo numa tela só:
// 1) cada um escolhe o esquema tático;
// 2) um de cada vez, arrasta um craque da base para uma posição do seu campo;
// 3) quando os 22 titulares estão no lugar, os reservas são escolhidos automaticamente.
import Phaser from 'phaser';
import { JOGADORES, JOGADOR_POR_ID } from '../dados/jogadores.js';
import { FORMACOES, GRUPOS, POSICOES, corDaPosicao, fatorPosicao, forcaNaVaga } from '../dados/posicoes.js';
import { escolherReservas, mediaDosSetores } from '../logica/reservas.js';
import { AZUL_ESCURO, FONTE_FORTE, botao, corDoFator, corHex, estilo, estiloForte } from '../ui.js';

const CARTA_L = 172;
const CARTA_A = 94;
const CAMPOS = [
  { x: 585, y: 74, w: 680, h: 292 },
  { x: 585, y: 410, w: 680, h: 292 },
];

export default class CenaMontagem extends Phaser.Scene {
  constructor() {
    super('CenaMontagem');
  }

  create({ estado }) {
    this.estado = estado;
    this.vez = 0;
    this.grupo = 'GOL';
    this.selecionado = null; // id do craque escolhido (arrastando ou clicado)
    this.historico = [];

    this.camadaFundo = this.add.container(0, 0);
    this.camadaCampos = this.add.container(0, 0);
    this.camadaCartas = this.add.container(0, 0);
    this.camadaTopo = this.add.container(0, 0).setDepth(50);

    this.input.on('drag', (_p, obj, x, y) => obj.setPosition(x, y));
    this.input.on('dragstart', (_p, obj) => {
      obj.setDepth(100);
      this.camadaCartas.bringToTop(obj);
      this.selecionar(obj.idJogador);
    });
    this.input.on('dragend', (_p, obj) => this.soltar(obj));

    if (this.estado.times.every((t) => t.formacao)) this.faseJogadores();
    else this.faseEsquema();
  }

  // ---------- fase 1: esquema tático ----------

  faseEsquema() {
    this.limparTudo();
    const ti = this.estado.times.findIndex((t) => !t.formacao);
    const t = this.estado.times[ti];
    this.camadaTopo.add(this.add.text(640, 70, `${t.nome}, escolha o seu esquema tático`, estiloForte(44, corHex(t.cor))).setOrigin(0.5));
    this.camadaTopo.add(this.add.text(640, 125, 'É o desenho do time em campo. Depois vocês escolhem os craques para cada posição.', estilo(22, '#ffe082')).setOrigin(0.5));
    Object.keys(FORMACOES).forEach((f, i) => {
      const x = 170 + i * 313;
      const y = 380;
      const fundo = this.add.rectangle(x, y, 290, 330, 0x0d1b3e).setStrokeStyle(4, 0xffffff).setInteractive({ useHandCursor: true });
      fundo.on('pointerover', () => fundo.setStrokeStyle(6, 0xffeb3b));
      fundo.on('pointerout', () => fundo.setStrokeStyle(4, 0xffffff));
      fundo.on('pointerdown', () => {
        t.formacao = f;
        if (this.estado.times.every((tt) => tt.formacao)) this.faseJogadores();
        else this.faseEsquema();
      });
      this.camadaTopo.add(fundo);
      this.camadaTopo.add(this.add.text(x, y - 130, f, estiloForte(40)).setOrigin(0.5));
      this.miniCampo(x, y + 30, 250, 230, f, t.cor);
    });
  }

  // Campo pequeno, em pé (ataque para cima), mostrando o desenho do esquema.
  miniCampo(cx, cy, w, h, formacao, cor) {
    this.camadaTopo.add(this.add.rectangle(cx, cy, w, h, 0x4caf50).setStrokeStyle(2, 0xffffff));
    const g = this.add.graphics().lineStyle(2, 0xffffff, 0.8);
    g.lineBetween(cx - w / 2, cy - h / 2 + 2, cx + w / 2, cy - h / 2 + 2);
    g.strokeRect(cx - w * 0.25, cy + h / 2 - h * 0.18, w * 0.5, h * 0.18);
    this.camadaTopo.add(g);
    for (const v of FORMACOES[formacao]) {
      const x = cx - w / 2 + (0.08 + v.y * 0.84) * w;
      const y = cy + h / 2 - (0.06 + v.x * 1.25) * h;
      this.camadaTopo.add(this.add.circle(x, y, 11, cor).setStrokeStyle(2, 0xffffff));
    }
  }

  // ---------- fase 2: escolha dos jogadores ----------

  faseJogadores() {
    this.limparTudo();
    this.titulo = this.add.text(20, 14, '', estiloForte(30));
    this.dica = this.add.text(20, 52, '', estilo(17, '#ffe082'));
    this.camadaFundo.add([this.titulo, this.dica]);
    this.abas = GRUPOS.map((g, i) => {
      const b = botao(this, 82 + i * 140, 96, g.nome, () => this.mudarGrupo(g.id), { largura: 132, altura: 40, cor: g.cor, corTexto: '#ffffff', tamanho: 16 });
      this.camadaFundo.add(b);
      return b;
    });
    this.botaoDesfazer = botao(this, 480, 30, 'Desfazer', () => this.desfazer(), { largura: 130, altura: 42, tamanho: 18, cor: 0xcfd8dc });
    this.camadaFundo.add(this.botaoDesfazer);
    this.atualizar();
  }

  limparTudo() {
    [this.camadaFundo, this.camadaCampos, this.camadaCartas, this.camadaTopo].forEach((c) => c.removeAll(true));
  }

  mudarGrupo(id) {
    this.grupo = id;
    this.atualizar();
  }

  donoDe(id) {
    return this.estado.times.findIndex((t) => t.titulares.includes(id));
  }

  completo() {
    return this.estado.times.every((t) => t.titulares.every((id) => id != null));
  }

  selecionar(id) {
    this.selecionado = id;
    this.camadaCartas.each((c) => {
      const marcada = c.idJogador === id && this.donoDe(c.idJogador) < 0;
      c.list[0].setStrokeStyle(marcada ? 5 : 2, marcada ? 0xffeb3b : AZUL_ESCURO);
    });
    this.desenharCampos();
  }

  telaDaVaga(ti, vaga) {
    const c = CAMPOS[ti];
    return { x: c.x + (0.07 + vaga.x * 1.22) * c.w, y: c.y + (0.1 + vaga.y * 0.8) * c.h };
  }

  soltar(carta) {
    const t = this.estado.times[this.vez];
    let melhor = null;
    FORMACOES[t.formacao].forEach((vaga, i) => {
      if (t.titulares[i] != null) return;
      const p = this.telaDaVaga(this.vez, vaga);
      const d = Phaser.Math.Distance.Between(p.x, p.y, carta.x, carta.y);
      if (d < 55 && (!melhor || d < melhor.d)) melhor = { i, d };
    });
    if (melhor) this.colocar(melhor.i, carta.idJogador);
    else {
      carta.setPosition(carta.xOriginal, carta.yOriginal).setDepth(0);
      this.desenharCampos();
    }
  }

  clicarVaga(ti, i) {
    if (ti !== this.vez || this.selecionado == null || this.estado.times[ti].titulares[i] != null) return;
    this.colocar(i, this.selecionado);
  }

  colocar(i, id) {
    const times = this.estado.times;
    times[this.vez].titulares[i] = id;
    this.historico.push({ ti: this.vez, i });
    this.selecionado = null;
    const outro = 1 - this.vez;
    if (times[outro].titulares.some((x) => x == null)) this.vez = outro;
    this.atualizar();
  }

  desfazer() {
    const ultimo = this.historico.pop();
    if (!ultimo) return;
    this.estado.times[ultimo.ti].titulares[ultimo.i] = null;
    this.estado.times.forEach((t) => (t.reservas = []));
    this.vez = ultimo.ti;
    this.selecionado = null;
    this.atualizar();
  }

  atualizar() {
    if (this.completo()) {
      this.titulo.setText('Titulares escolhidos!').setColor('#ffffff');
      this.dica.setText('');
    } else {
      const t = this.estado.times[this.vez];
      this.titulo.setText(`Vez de ${t.nome}`).setColor(corHex(t.cor));
      this.dica.setText('Arraste um craque até uma bolinha do seu campo.');
    }
    this.botaoDesfazer.setAtivo(this.historico.length > 0);
    this.abas.forEach((aba, i) => aba.setAlpha(GRUPOS[i].id === this.grupo ? 1 : 0.5));
    this.desenharCartas();
    this.desenharCampos();
    this.camadaTopo.removeAll(true);
    if (this.completo()) this.mostrarReservas();
  }

  desenharCartas() {
    this.camadaCartas.removeAll(true);
    const lista = JOGADORES.filter((j) => POSICOES[j.pos].grupo === this.grupo).sort((a, b) => b.forca - a.forca);
    lista.forEach((j, k) => {
      const x = 14 + (k % 3) * (CARTA_L + 8) + CARTA_L / 2;
      const y = 128 + Math.floor(k / 3) * (CARTA_A + 6) + CARTA_A / 2;
      this.camadaCartas.add(this.criarCarta(x, y, j));
    });
  }

  criarCarta(x, y, j) {
    const c = this.add.container(x, y);
    c.idJogador = j.id;
    c.xOriginal = x;
    c.yOriginal = y;
    const dono = this.donoDe(j.id);
    const selecionada = this.selecionado === j.id;
    const fundo = this.add.rectangle(0, 0, CARTA_L, CARTA_A, dono >= 0 ? this.estado.times[dono].cor : 0xffffff);
    fundo.setStrokeStyle(selecionada ? 5 : 2, selecionada ? 0xffeb3b : AZUL_ESCURO);
    const faixa = this.add.rectangle(0, -CARTA_A / 2 + 14, CARTA_L, 28, corDaPosicao(j.pos));
    const pos = this.add.text(-CARTA_L / 2 + 8, -CARTA_A / 2 + 14, j.pos, estilo(16, '#ffffff', { fontFamily: FONTE_FORTE })).setOrigin(0, 0.5);
    const forca = this.add.text(CARTA_L / 2 - 8, -CARTA_A / 2 + 14, String(j.forca), estilo(22, '#ffffff', { fontFamily: FONTE_FORTE })).setOrigin(1, 0.5);
    const corNome = dono >= 0 ? '#ffffff' : '#1d2b53';
    const nome = this.add.text(0, 6, j.curto, estilo(19, corNome, { fontFamily: FONTE_FORTE })).setOrigin(0.5);
    const rodape = dono >= 0 ? this.estado.times[dono].nome : j.clube;
    const clube = this.add.text(0, 32, rodape, estilo(13, dono >= 0 ? '#ffffff' : '#455a64')).setOrigin(0.5);
    c.add([fundo, faixa, pos, forca, nome, clube]);
    if (dono >= 0) {
      c.setAlpha(0.55);
    } else if (!this.completo()) {
      c.setSize(CARTA_L, CARTA_A).setInteractive({ useHandCursor: true, draggable: true });
      c.on('pointerdown', () => this.selecionar(j.id));
    }
    return c;
  }

  desenharCampos() {
    this.camadaCampos.removeAll(true);
    const previa = this.selecionado != null ? JOGADOR_POR_ID[this.selecionado] : null;
    this.estado.times.forEach((t, ti) => {
      const c = CAMPOS[ti];
      const ativo = ti === this.vez && !this.completo();
      this.desenharCampinho(c, ativo ? t.cor : 0x546e7a);
      const preenchidos = t.titulares.filter((x) => x != null).length;
      this.camadaCampos.add(this.add.text(c.x + 10, c.y + 6, `${t.nome} · ${t.formacao} · ${preenchidos}/11`, estiloForte(20, corHex(t.cor))));
      FORMACOES[t.formacao].forEach((vaga, i) => this.desenharVaga(ti, i, vaga, ativo ? previa : null));
      if (!ativo && !this.completo()) this.camadaCampos.add(this.add.rectangle(c.x + c.w / 2, c.y + c.h / 2, c.w, c.h, 0x0d1b3e, 0.35));
    });
  }

  desenharCampinho(c, corBorda) {
    const g = this.add.graphics();
    g.fillStyle(0x4caf50).fillRect(c.x, c.y, c.w, c.h);
    g.lineStyle(2, 0xffffff, 0.7);
    g.strokeRect(c.x, c.y, c.w, c.h);
    g.lineBetween(c.x + c.w / 2, c.y, c.x + c.w / 2, c.y + c.h);
    g.strokeCircle(c.x + c.w / 2, c.y + c.h / 2, c.h * 0.15);
    g.strokeRect(c.x, c.y + c.h * 0.2, c.w * 0.13, c.h * 0.6);
    g.strokeRect(c.x + c.w * 0.87, c.y + c.h * 0.2, c.w * 0.13, c.h * 0.6);
    g.lineStyle(5, corBorda).strokeRect(c.x - 2, c.y - 2, c.w + 4, c.h + 4);
    this.camadaCampos.add(g);
  }

  desenharVaga(ti, i, vaga, previa) {
    const t = this.estado.times[ti];
    const { x, y } = this.telaDaVaga(ti, vaga);
    const j = JOGADOR_POR_ID[t.titulares[i]];
    const circulo = this.add.circle(x, y, 20, j ? t.cor : 0xffffff, j ? 1 : 0.75).setStrokeStyle(3, AZUL_ESCURO);
    circulo.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.clicarVaga(ti, i));
    const rotulo = this.add.text(x, y, vaga.pos, estilo(13, j ? '#ffffff' : '#1d2b53', { fontFamily: FONTE_FORTE })).setOrigin(0.5);
    this.camadaCampos.add([circulo, rotulo]);
    let nota = null;
    if (j) {
      this.camadaCampos.add(this.add.text(x, y + 29, j.curto, estilo(13, '#ffffff', { fontFamily: FONTE_FORTE, stroke: '#000000', strokeThickness: 3 })).setOrigin(0.5));
      nota = { valor: forcaNaVaga(j, vaga.pos), fator: fatorPosicao(j.pos, vaga.pos) };
    } else if (previa) {
      nota = { valor: forcaNaVaga(previa, vaga.pos), fator: fatorPosicao(previa.pos, vaga.pos) };
      circulo.setStrokeStyle(4, corDoFator(nota.fator));
    }
    if (nota) {
      this.camadaCampos.add(this.add.rectangle(x + 21, y - 17, 30, 19, corDoFator(nota.fator)).setStrokeStyle(2, AZUL_ESCURO));
      this.camadaCampos.add(this.add.text(x + 21, y - 17, String(nota.valor), estilo(13, '#1d2b53', { fontFamily: FONTE_FORTE })).setOrigin(0.5));
    }
  }

  // ---------- fase 3: reservas automáticos ----------

  mostrarReservas() {
    const times = this.estado.times;
    const reservas = escolherReservas(times, JOGADOR_POR_ID);
    times.forEach((t, ti) => (t.reservas = reservas[ti]));

    this.camadaTopo.add(this.add.rectangle(290, 400, 570, 620, 0x0d1b3e, 0.97).setStrokeStyle(3, 0xffffff));
    this.camadaTopo.add(this.add.text(290, 108, 'Reservas', estiloForte(30)).setOrigin(0.5));
    this.camadaTopo.add(
      this.add
        .text(290, 150, 'Escolhidos sozinhos: sempre mais fracos que a\nmédia dos titulares de cada setor.', estilo(16, '#ffe082', { align: 'center' }))
        .setOrigin(0.5),
    );
    times.forEach((t, ti) => {
      const x0 = 20 + ti * 280;
      const medias = mediaDosSetores(t, JOGADOR_POR_ID);
      this.camadaTopo.add(this.add.text(x0, 185, t.nome, estiloForte(22, corHex(t.cor))));
      t.reservas.forEach((j, k) => {
        const y = 230 + k * 40;
        this.camadaTopo.add(this.add.rectangle(x0 + 22, y, 42, 22, corDaPosicao(j.pos)));
        this.camadaTopo.add(this.add.text(x0 + 22, y, j.pos, estilo(13, '#ffffff', { fontFamily: FONTE_FORTE })).setOrigin(0.5));
        this.camadaTopo.add(this.add.text(x0 + 50, y - 10, j.curto, estilo(17)));
        const grupo = POSICOES[j.pos].grupo;
        this.camadaTopo.add(this.add.text(x0 + 50, y + 8, `nota ${j.forca} (média ${Math.round(medias[grupo])})`, estilo(12, '#90a4ae')));
      });
    });
    this.camadaTopo.add(botao(this, 290, 560, 'Começar o jogo!', () => this.scene.start('CenaPartida', { estado: this.estado }), { largura: 300, altura: 64, tamanho: 26 }));
    this.camadaTopo.add(botao(this, 290, 640, 'Desfazer a última escolha', () => this.desfazer(), { largura: 300, altura: 44, tamanho: 16, cor: 0xcfd8dc }));
  }
}
