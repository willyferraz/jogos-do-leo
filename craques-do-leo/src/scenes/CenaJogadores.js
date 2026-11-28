// "Quem vai jogar?": cada time escolhe o nome do dono e a cor.
// Se um time escolhe uma cor, o outro não pode usar nenhuma cor da mesma família.
import Phaser from 'phaser';
import { FAMILIAS_DE_CORES, TAMANHO_MAXIMO_NOME, familiaDaCor } from '../config.js';
import { jogadoresSalvos, novoEstado, salvarJogadores } from '../estado.js';
import { AZUL_ESCURO, botao, corHex, estilo, estiloForte } from '../ui.js';

const TAMANHO = 44;

export default class CenaJogadores extends Phaser.Scene {
  constructor() {
    super('CenaJogadores');
  }

  create() {
    this.jogadores = jogadoresSalvos();
    // Se as cores salvas forem da mesma família, troca a segunda.
    if (familiaDaCor(this.jogadores[0].cor) === familiaDaCor(this.jogadores[1].cor)) {
      this.jogadores[1].cor = FAMILIAS_DE_CORES.find((_, i) => i !== familiaDaCor(this.jogadores[0].cor)).cores[1];
    }
    this.add.text(640, 44, 'Quem vai jogar?', estiloForte(44)).setOrigin(0.5);
    this.add.text(640, 92, 'Escreva o nome de cada um e escolha a cor do time.', estilo(20, '#ffe082')).setOrigin(0.5);
    this.camada = this.add.container(0, 0);
    this.entradas = this.jogadores.map((j, ti) => this.criarEntrada(ti));
    this.botaoPronto = botao(this, 640, 668, 'Pronto! ➜', () => this.pronto(), { largura: 280, altura: 60, tamanho: 26 });
    this.desenhar();
  }

  criarEntrada(ti) {
    const x = ti === 0 ? 330 : 950;
    const el = this.add.dom(x, 170, 'input', `width: 360px; height: 46px; font: bold 26px Arial, sans-serif; text-align: center; border-radius: 8px; border: 4px solid #1d2b53; padding: 0;`);
    el.node.value = this.jogadores[ti].nome;
    el.node.maxLength = TAMANHO_MAXIMO_NOME;
    el.node.setAttribute('aria-label', `Nome do time ${ti + 1}`);
    el.node.addEventListener('input', () => {
      this.jogadores[ti].nome = el.node.value;
      this.desenhar();
    });
    // As teclas digitadas na caixa de texto não devem virar comandos do jogo.
    el.node.addEventListener('keydown', (e) => e.stopPropagation());
    return el;
  }

  escolherCor(ti, cor) {
    const outra = this.jogadores[1 - ti].cor;
    if (familiaDaCor(cor) === familiaDaCor(outra)) return;
    this.jogadores[ti].cor = cor;
    this.desenhar();
  }

  desenhar() {
    this.camada.removeAll(true);
    this.jogadores.forEach((j, ti) => {
      const x0 = ti === 0 ? 30 : 650;
      const familiaOutro = familiaDaCor(this.jogadores[1 - ti].cor);
      this.entradas[ti].node.style.borderColor = corHex(j.cor);
      this.camada.add(this.add.text(x0 + 300, 128, `Time ${ti + 1}`, estilo(18, '#b0bec5')).setOrigin(0.5));
      this.camada.add(this.add.circle(x0 + 300, 250, 34, j.cor).setStrokeStyle(4, 0xffffff));
      this.camada.add(this.add.text(x0 + 300, 300, j.nome.trim() || '(sem nome)', estiloForte(26, corHex(j.cor))).setOrigin(0.5));
      FAMILIAS_DE_CORES.forEach((familia, f) => {
        const y = 350 + f * 36;
        const bloqueada = f === familiaOutro;
        this.camada.add(this.add.text(x0 + 20, y, familia.nome, estilo(16, bloqueada ? '#546e7a' : '#ffffff')).setOrigin(0, 0.5));
        familia.cores.forEach((cor, k) => {
          const cx = x0 + 200 + k * (TAMANHO + 12);
          const quadrado = this.add.rectangle(cx, y, TAMANHO, 30, cor).setStrokeStyle(j.cor === cor ? 5 : 2, j.cor === cor ? 0xffffff : AZUL_ESCURO);
          if (bloqueada) {
            quadrado.setAlpha(0.2);
          } else {
            quadrado.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.escolherCor(ti, cor));
          }
          this.camada.add(quadrado);
        });
        if (bloqueada) this.camada.add(this.add.text(x0 + 430, y, 'já é do outro time', estilo(13, '#90a4ae')).setOrigin(0, 0.5));
      });
    });
    const ok = this.jogadores.every((j) => j.nome.trim().length > 0);
    this.botaoPronto.setAtivo(ok);
  }

  pronto() {
    const jogadores = this.jogadores.map((j) => ({ nome: j.nome.trim(), cor: j.cor }));
    if (jogadores.some((j) => !j.nome)) return;
    salvarJogadores(jogadores);
    this.scene.start('CenaMontagem', { estado: novoEstado(jogadores) });
  }
}
