// Resultado final: placar, estatísticas e tudo o que aconteceu de importante no jogo.
import Phaser from 'phaser';
import { som } from '../som.js';
import { icone } from '../icones.js';
import { TEMA, botao, caixa, corHex, corTextoSobre, estilo, estiloForte, fotoJogador, telaHD, textoQueCabe } from '../ui.js';

export default class CenaFim extends Phaser.Scene {
  constructor() {
    super('CenaFim');
  }

  create({ estado, partida }) {
    som.tocarTrilha('musica');
    telaHD(this);
    this.partida = partida;
    const [a, b] = partida.times;
    const [ga, gb] = partida.placar;
    const pen = partida.penaltis;
    const vencedor = ga > gb ? a : gb > ga ? b : pen ? partida.times[pen.vencedor] : null;
    const titulo = vencedor ? (pen ? `${vencedor.nome} venceu nos pênaltis!` : `${vencedor.nome} venceu!`) : 'Empate!';
    this.add.text(640, 42, titulo, estiloForte(54, vencedor ? corHex(vencedor.cor) : '#ffffff')).setOrigin(0.5);

    // Placar grande, como no intervalo.
    const est = partida.estatisticas;
    const posse = partida.posseEmPorcento;
    [a, b].forEach((t, ti) => {
      const x = ti === 0 ? 395 : 885;
      caixa(this, x, 112, 330, 56, { cor: t.cor, raio: 28, brilho: 0.25 });
      textoQueCabe(this, x, 112, t.nome, 290, estiloForte(32, corTextoSobre(t.cor))).setOrigin(0.5);
      this.add.text(x, 154, `Posse ${posse[ti]}%   ·   Chutes ${est.chutes[ti]}   ·   No gol ${est.noGol[ti]}`, estilo(14, TEMA.textoSuave)).setOrigin(0.5);
    });
    caixa(this, 640, 112, 170, 92, { cor: TEMA.painelEscuro, raio: 22, borda: 0xffffff, bordaAlfa: 0.2, sombra: 0.5 });
    this.add.text(640, pen ? 102 : 112, `${ga} x ${gb}`, estiloForte(52)).setOrigin(0.5);
    if (pen) this.add.text(640, 143, `Pênaltis ${pen.placar[0]} x ${pen.placar[1]}`, estiloForte(14, '#ffd43b')).setOrigin(0.5);

    // Lances de cada time, na ordem em que aconteceram.
    const yFim = pen ? 492 : 600;
    [a, b].forEach((t, ti) => this.desenharLances(ti, ti === 0 ? 30 : 650, 180, 600, yFim - 180));

    if (pen) this.desenharPenaltis(pen, 506);

    if (vencedor) {
      // Confete!
      for (let k = 0; k < 60; k++) {
        const conf = this.add.rectangle(Phaser.Math.Between(80, 1200), -20, 8, 14, Phaser.Utils.Array.GetRandom([vencedor.cor, 0xffd600, 0xffffff])).setAngle(Phaser.Math.Between(0, 180));
        this.tweens.add({ targets: conf, y: 760, angle: conf.angle + 360, duration: Phaser.Math.Between(2200, 4200), delay: Phaser.Math.Between(0, 1500), repeat: 1 });
      }
    }

    botao(this, 470, 672, 'Revanche', () => this.scene.start('CenaPartida', { estado }), { largura: 280, altura: 60, icone: 'revanche' });
    botao(this, 810, 672, 'Escolher novos times', () => this.scene.start('CenaTitulo'), { largura: 340, altura: 60, cor: TEMA.ciano, tamanho: 22, icone: 'trocar' });
  }

  desenharLances(ti, x0, y0, largura, altura) {
    const t = this.partida.times[ti];
    caixa(this, x0 + largura / 2, y0 + altura / 2, largura, altura, { cor: t.cor, alfa: 0.1, raio: 18, borda: t.cor, bordaAlfa: 0.6, larguraBorda: 2, sombra: 0, brilho: 0 });
    const lances = (this.partida.lances ?? []).filter((l) => l.time === ti);
    if (!lances.length) {
      this.add.text(x0 + largura / 2, y0 + altura / 2, 'Nenhum lance importante', estilo(18, TEMA.textoSuave)).setOrigin(0.5);
      return;
    }
    const passo = Math.min(30, (altura - 16) / lances.length);
    const escala = Math.min(1, passo / 30);
    lances.forEach((l, k) => {
      const y = y0 + 8 + passo * (k + 0.5);
      this.add.text(x0 + 50, y, l.minuto, estilo(Math.round(15 * escala + 2), TEMA.textoSuave)).setOrigin(1, 0.5);
      // Ícone do lance.
      const xi = x0 + 70;
      if (l.tipo === 'gol') icone(this, xi, y, 'gol', 26 * escala);
      else if (l.tipo === 'amarelo' || l.tipo === 'vermelho') this.add.rectangle(xi, y, 11 * escala, 15 * escala, l.tipo === 'amarelo' ? 0xffd600 : 0xe53935).setStrokeStyle(1.2, 0x0b1026);
      else if (l.tipo === 'troca') icone(this, xi, y, 'trocar', 22 * escala);
      else if (l.tipo === 'contusao') icone(this, xi, y, 'contusao', 22 * escala);
      else if (l.tipo === 'penaltiPerdido') {
        icone(this, xi, y, 'gol', 26 * escala);
        const g = this.add.graphics();
        g.lineStyle(3, 0xff5252, 1);
        g.lineBetween(xi - 8, y - 8, xi + 8, y + 8);
        g.lineBetween(xi + 8, y - 8, xi - 8, y + 8);
      }
      fotoJogador(this, x0 + 96, y, l.jogador, 12 * escala, t.cor, 2);
      let nome = l.jogador.curto;
      if (l.tipo === 'gol' && l.penalti) nome += ' (pênalti)';
      if (l.tipo === 'penaltiPerdido') nome += l.resultado === 'defesa' ? ' (pênalti defendido)' : ' (pênalti pra fora)';
      if (l.tipo === 'vermelho') nome += ' (expulso)';
      if (l.tipo === 'contusao') nome += ' (machucado)';
      this.add.text(x0 + 114, y, nome, estilo(Math.round(16 * escala + 2), '#ffffff')).setOrigin(0, 0.5);
      // Segunda parte da linha: quem deu o passe, ou quem saiu na troca.
      const x2 = x0 + 340;
      if (l.tipo === 'gol' && l.assistencia) {
        this.add.circle(x2, y, 9 * escala, 0xffffff).setStrokeStyle(1.2, 0x0b1026);
        icone(this, x2, y + 0.5, 'chuteira', 14 * escala);
        fotoJogador(this, x2 + 24, y, l.assistencia, 12 * escala, t.cor, 2);
        textoQueCabe(this, x2 + 42, y, l.assistencia.curto, largura - 360, estilo(Math.round(16 * escala + 2), '#ffffff')).setOrigin(0, 0.5);
      }
      if (l.tipo === 'troca') {
        this.add.text(x2, y, 'saiu', estilo(Math.round(13 * escala + 2), '#ff8a80')).setOrigin(0, 0.5);
        fotoJogador(this, x2 + 44, y, l.saiu, 12 * escala, 0x90a4ae, 2);
        textoQueCabe(this, x2 + 62, y, l.saiu.curto, largura - 380, estilo(Math.round(16 * escala + 2), TEMA.textoSuave)).setOrigin(0, 0.5);
      }
    });
  }

  // Disputa de pênaltis: cada cobrança, na ordem, com a foto de quem bateu e se fez ou errou.
  desenharPenaltis(pen, y0) {
    caixa(this, 640, y0 + 56, 1220, 112, { cor: TEMA.painelEscuro, alfa: 0.85, raio: 18, borda: 0xffffff, bordaAlfa: 0.12, sombra: 0, brilho: 0 });
    this.add.text(640, y0 + 12, 'Disputa de pênaltis', estiloForte(16, '#ffd43b')).setOrigin(0.5);
    this.partida.times.forEach((t, ti) => {
      const y = y0 + 40 + ti * 46;
      textoQueCabe(this, 200, y, t.nome, 160, estiloForte(18, corHex(t.cor))).setOrigin(1, 0.5);
      (pen.cobrancas?.[ti] ?? []).forEach((c, k) => {
        const x = 236 + k * 60;
        fotoJogador(this, x, y, c.jogador, 18, t.cor, 2);
        const fez = c.resultado === 'gol';
        this.add.circle(x + 14, y + 12, 8, fez ? 0x2f9e44 : 0xe53935).setStrokeStyle(1.5, 0xffffff);
        const g = this.add.graphics();
        g.lineStyle(2.2, 0xffffff, 1);
        if (fez) {
          g.lineBetween(x + 10, y + 12, x + 13, y + 15);
          g.lineBetween(x + 13, y + 15, x + 18, y + 8);
        } else {
          g.lineBetween(x + 11, y + 9, x + 17, y + 15);
          g.lineBetween(x + 17, y + 9, x + 11, y + 15);
        }
      });
    });
  }
}
