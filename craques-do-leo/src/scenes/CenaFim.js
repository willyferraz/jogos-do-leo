// Resultado final, com quem fez os gols.
import Phaser from 'phaser';
import { TEMA, botao, caixa, corHex, corTextoSobre, estilo, estiloForte, telaHD } from '../ui.js';

export default class CenaFim extends Phaser.Scene {
  constructor() {
    super('CenaFim');
  }

  create({ estado, partida }) {
    telaHD(this);
    caixa(this, 640, 325, 1000, 530, { cor: TEMA.painel, raio: 28, borda: 0xffffff, bordaAlfa: 0.08, sombra: 0.6 });

    const [a, b] = partida.times;
    const [ga, gb] = partida.placar;
    const pen = partida.penaltis;
    const vencedor = ga > gb ? a : gb > ga ? b : pen ? partida.times[pen.vencedor] : null;
    const titulo = vencedor ? (pen ? `${vencedor.nome} venceu nos pênaltis!` : `${vencedor.nome} venceu!`) : 'Empate!';
    this.add
      .text(640, 90, titulo, estiloForte(72, vencedor ? corHex(vencedor.cor) : '#ffffff'))
      .setOrigin(0.5);
    [a, b].forEach((t, i) => {
      const x = i === 0 ? 400 : 880;
      caixa(this, x, 200, 260, 64, { cor: t.cor, raio: 32, brilho: 0.25 });
      this.add.text(x, 200, t.nome, estiloForte(36, corTextoSobre(t.cor))).setOrigin(0.5);
    });
    caixa(this, 640, 200, 170, 84, { cor: TEMA.painelEscuro, raio: 20, borda: 0xffffff, bordaAlfa: 0.12 });
    this.add.text(640, 200, `${ga} x ${gb}`, estiloForte(56)).setOrigin(0.5);
    if (pen) {
      this.add.text(640, 262, 'Pênaltis', estilo(16, TEMA.textoSuave)).setOrigin(0.5);
      this.add.text(640, 290, `${pen.placar[0]} x ${pen.placar[1]}`, estiloForte(30)).setOrigin(0.5);
    }
    if (vencedor) {
      // Confete!
      for (let k = 0; k < 60; k++) {
        const conf = this.add.rectangle(Phaser.Math.Between(80, 1200), -20, 8, 14, Phaser.Utils.Array.GetRandom([vencedor.cor, 0xffd600, 0xffffff])).setAngle(Phaser.Math.Between(0, 180));
        this.tweens.add({ targets: conf, y: 760, angle: conf.angle + 360, duration: Phaser.Math.Between(2200, 4200), delay: Phaser.Math.Between(0, 1500), repeat: 1 });
      }
    }

    const est = partida.estatisticas;
    const [pa, pb] = partida.posseEmPorcento;
    [
      ['Posse de bola', `${pa}%`, `${pb}%`],
      ['Chutes', est.chutes[0], est.chutes[1]],
      ['Chutes no gol', est.noGol[0], est.noGol[1]],
    ].forEach(([rotulo, va, vb], k) => {
      const y = 420 + k * 40;
      this.add.text(640, y, rotulo, estilo(18, TEMA.textoSuave)).setOrigin(0.5);
      this.add.text(460, y, String(va), estiloForte(26)).setOrigin(0.5);
      this.add.text(820, y, String(vb), estiloForte(26)).setOrigin(0.5);
    });

    [0, 1].forEach((ti) => {
      const gols = partida.gols.filter((g) => g.time === ti);
      const texto = gols.length ? gols.slice(0, 4).map((g) => `⚽ ${g.minuto} ${g.jogador.curto}${g.penalti ? ' (pênalti)' : ''}${g.assistencia ? `  (passe: ${g.assistencia.curto})` : ''}`).join('\n') + (gols.length > 4 ? `\n+${gols.length - 4}` : '') : 'Nenhum gol';
      this.add.text(ti === 0 ? 400 : 880, 250, texto, estilo(17, '#ffffff', { align: 'center', lineSpacing: 6 })).setOrigin(0.5, 0);
    });

    botao(this, 470, 640, 'Revanche', () => this.scene.start('CenaPartida', { estado }), { largura: 280, altura: 64, icone: 'revanche' });
    botao(this, 810, 640, 'Escolher novos times', () => this.scene.start('CenaTitulo'), { largura: 340, altura: 64, cor: TEMA.ciano, tamanho: 22, icone: 'trocar' });
    this.add.text(640, 560, 'Na revanche os dois times jogam de novo, com as mesmas escalações.', estilo(16, TEMA.textoSuave)).setOrigin(0.5);
  }
}
