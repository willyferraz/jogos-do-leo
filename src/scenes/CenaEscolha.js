// Escolha dos jogadores: cada um escolhe um craque por vez até os dois terem 18.
import Phaser from 'phaser';
import { TAMANHO_ELENCO } from '../config.js';
import { JOGADORES, JOGADOR_POR_ID } from '../dados/jogadores.js';
import { GRUPOS, POSICOES, corDaPosicao } from '../dados/posicoes.js';
import { AZUL_ESCURO, FONTE_FORTE, botao, corHex, estilo, estiloForte } from '../ui.js';

const COLUNAS = 5;
const CARTA_L = 170;
const CARTA_A = 120;

export default class CenaEscolha extends Phaser.Scene {
  constructor() {
    super('CenaEscolha');
  }

  create({ estado }) {
    this.estado = estado;
    this.vez = 0;
    this.grupo = 'GOL';

    this.titulo = this.add.text(30, 18, '', estiloForte(38));
    this.dica = this.add.text(30, 72, '', estilo(20, '#ffe082'));

    this.abas = GRUPOS.map((g, i) =>
      botao(this, 137 + i * 228, 132, g.nome, () => this.mudarGrupo(g.id), { largura: 215, altura: 46, cor: g.cor, corTexto: '#ffffff', tamanho: 20 }),
    );

    this.cartas = this.add.container(0, 0);
    this.painel = this.add.container(0, 0);
    this.botaoPronto = botao(this, 1110, 665, 'Montar times ➜', () => this.scene.start('CenaEscalacao', { estado: this.estado, time: 0 }), {
      largura: 290,
      altura: 64,
    }).setVisible(false);

    this.atualizar();
  }

  mudarGrupo(id) {
    this.grupo = id;
    this.atualizar();
  }

  donoDe(id) {
    return this.estado.times.findIndex((t) => t.elenco.includes(id));
  }

  terminou() {
    return this.estado.times.every((t) => t.elenco.length >= TAMANHO_ELENCO);
  }

  escolher(id) {
    if (this.terminou() || this.donoDe(id) >= 0) return;
    this.estado.times[this.vez].elenco.push(id);
    const outro = 1 - this.vez;
    if (this.estado.times[outro].elenco.length < TAMANHO_ELENCO) this.vez = outro;
    this.atualizar();
  }

  atualizar() {
    const times = this.estado.times;
    const time = times[this.vez];

    if (this.terminou()) {
      this.titulo.setText('Times completos!').setColor('#ffffff');
      this.dica.setText('Agora cada um monta a sua escalação.');
    } else {
      this.titulo.setText(`Vez de ${time.nome} escolher`).setColor(corHex(time.cor));
      const temGoleiro = time.elenco.some((id) => JOGADOR_POR_ID[id].pos === 'GOL');
      this.dica.setText(
        !temGoleiro && time.elenco.length >= 6
          ? `${time.nome}, não esqueça de escolher um goleiro!`
          : `Clique num jogador para levar para o seu time. Cada time escolhe ${TAMANHO_ELENCO}: 11 titulares e 7 reservas.`,
      );
    }
    this.botaoPronto.setVisible(this.terminou());

    this.abas.forEach((aba, i) => aba.setAlpha(GRUPOS[i].id === this.grupo ? 1 : 0.55));
    this.desenharCartas();
    this.desenharPainel();
  }

  desenharCartas() {
    this.cartas.removeAll(true);
    const lista = JOGADORES.filter((j) => POSICOES[j.pos].grupo === this.grupo).sort((a, b) => b.forca - a.forca);
    lista.forEach((j, i) => {
      const x = 30 + (i % COLUNAS) * (CARTA_L + 12) + CARTA_L / 2;
      const y = 175 + Math.floor(i / COLUNAS) * (CARTA_A + 12) + CARTA_A / 2;
      this.cartas.add(this.criarCarta(x, y, j));
    });
  }


  criarCarta(x, y, j) {
    const c = this.add.container(x, y);
    const fundo = this.add.rectangle(0, 0, CARTA_L, CARTA_A, 0xffffff).setStrokeStyle(3, AZUL_ESCURO);
    const faixa = this.add.rectangle(0, -CARTA_A / 2 + 18, CARTA_L, 36, corDaPosicao(j.pos));
    const pos = this.add.text(-CARTA_L / 2 + 10, -CARTA_A / 2 + 18, j.pos, estilo(20, '#ffffff', { fontFamily: FONTE_FORTE })).setOrigin(0, 0.5);
    const forca = this.add.text(CARTA_L / 2 - 10, -CARTA_A / 2 + 18, String(j.forca), estilo(26, '#ffffff', { fontFamily: FONTE_FORTE })).setOrigin(1, 0.5);
    const nome = this.add
      .text(0, 8, j.curto, estilo(20, '#1d2b53', { fontFamily: FONTE_FORTE, align: 'center', wordWrap: { width: CARTA_L - 12 } }))
      .setOrigin(0.5);
    const clube = this.add.text(0, 40, j.clube, estilo(14, '#455a64')).setOrigin(0.5);
    const dono = this.donoDe(j.id);
    if (dono >= 0) {
      // Já tem dono: a carta fica com a cor do time e o nome do dono embaixo.
      const t = this.estado.times[dono];
      const cobertura = this.add.rectangle(0, 18, CARTA_L, CARTA_A - 36, t.cor, 0.9);
      nome.setColor('#ffffff');
      clube.setText(t.nome).setStyle(estilo(16, '#ffffff', { fontFamily: FONTE_FORTE }));
      c.add([fundo, faixa, pos, forca, cobertura, nome, clube]);
      c.setAlpha(0.8);
    } else {
      c.add([fundo, faixa, pos, forca, nome, clube]);
    }
    if (dono < 0 && !this.terminou()) {
      fundo.setInteractive({ useHandCursor: true });
      fundo.on('pointerover', () => c.setScale(1.06));
      fundo.on('pointerout', () => c.setScale(1));
      fundo.on('pointerdown', () => this.escolher(j.id));
    }
    return c;
  }

  desenharPainel() {
    this.painel.removeAll(true);
    this.estado.times.forEach((t, i) => {
      const y0 = 150 + i * 235;
      const caixa = this.add.rectangle(1110, y0 + 95, 300, 215, 0x0d1b3e).setStrokeStyle(4, i === this.vez && !this.terminou() ? 0xffeb3b : t.cor);
      const nome = this.add.text(975, y0 + 8, t.nome, estiloForte(30, corHex(t.cor)));
      const total = this.add.text(1245, y0 + 14, `${t.elenco.length}/${TAMANHO_ELENCO}`, estilo(26, '#ffffff', { fontFamily: FONTE_FORTE })).setOrigin(1, 0);
      this.painel.add([caixa, nome, total]);
      GRUPOS.forEach((g, k) => {
        const qtd = t.elenco.filter((id) => POSICOES[JOGADOR_POR_ID[id].pos].grupo === g.id).length;
        const yy = y0 + 62 + k * 34;
        this.painel.add(this.add.rectangle(990, yy + 12, 18, 18, g.cor));
        this.painel.add(this.add.text(1008, yy, `${g.nome}: ${qtd}`, estilo(22)));
      });
    });
  }
}
