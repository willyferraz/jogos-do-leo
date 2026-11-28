// "Quem vai jogar?": cada time escolhe o nome do dono e a cor.
// Se um time escolhe uma cor, o outro não pode usar nenhuma cor da mesma família.
import Phaser from 'phaser';
import { FAMILIAS_DE_CORES, TAMANHO_MAXIMO_NOME, familiaDaCor } from '../config.js';
import { jogadoresPadrao, novoEstado } from '../estado.js';
import { TEMA, botao, caixa, corHex, corTextoSobre, estilo, estiloForte, telaHD } from '../ui.js';

const TAMANHO = 44;

export default class CenaJogadores extends Phaser.Scene {
  constructor() {
    super('CenaJogadores');
  }

  create() {
    telaHD(this);
    this.jogadores = jogadoresPadrao();
    this.add.text(640, 40, 'Quem vai jogar?', estiloForte(44)).setOrigin(0.5);
    this.add.text(640, 84, 'Escreva o nome de cada um e escolha a cor do time.', estilo(18, TEMA.textoSuave)).setOrigin(0.5);
    [330, 950].forEach((x) => caixa(this, x, 370, 590, 520, { cor: TEMA.painel, raio: 24, borda: 0xffffff, bordaAlfa: 0.07 }));
    this.camada = this.add.container(0, 0);
    this.entradas = this.jogadores.map((j, ti) => this.criarEntrada(ti));
    this.botaoPronto = botao(this, 640, 674, 'Pronto!', () => this.pronto(), { largura: 280, altura: 60, tamanho: 26, icone: 'ok' });
    this.desenhar();
  }

  criarEntrada(ti) {
    const x = ti === 0 ? 330 : 950;
    const el = this.add.dom(x, 170, 'input', `width: 360px; height: 50px; font: 800 28px 'Baloo 2', Arial, sans-serif; text-align: center; border-radius: 25px; border: 3px solid #1d2b53; padding: 0; color: #ffffff; background: #0d1433; outline: none; box-shadow: 0 6px 16px rgba(0,0,0,.45);`);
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
      this.entradas[ti].node.style.boxShadow = `0 0 0 4px ${corHex(j.cor)}55, 0 6px 16px rgba(0,0,0,.45)`;
      this.camada.add(this.add.text(x0 + 300, 130, `Time ${ti + 1}`, estilo(16, TEMA.textoSuave)).setOrigin(0.5));
      // Camisa do time na cor escolhida.
      this.camada.add(caixa(this, x0 + 300, 262, 220, 56, { cor: j.cor, raio: 28, brilho: 0.25 }));
      this.camada.add(this.add.text(x0 + 300, 262, j.nome.trim() || '(sem nome)', estiloForte(28, corTextoSobre(j.cor))).setOrigin(0.5));
      FAMILIAS_DE_CORES.forEach((familia, f) => {
        const y = 330 + f * 37;
        const bloqueada = f === familiaOutro;
        this.camada.add(this.add.text(x0 + 40, y, familia.nome, estilo(15, bloqueada ? '#4a5785' : '#ffffff')).setOrigin(0, 0.5));
        familia.cores.forEach((cor, k) => {
          const cx = x0 + 240 + k * (TAMANHO + 8);
          const escolhida = j.cor === cor;
          if (escolhida) this.camada.add(this.add.circle(cx, y, 19, 0xffffff));
          const bolinha = this.add.circle(cx, y, escolhida ? 15 : 15, cor);
          if (!escolhida) bolinha.setStrokeStyle(2, 0xffffff, 0.15);
          if (bloqueada) {
            bolinha.setAlpha(0.15);
          } else {
            bolinha.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.escolherCor(ti, cor));
            bolinha.on('pointerover', () => bolinha.setScale(1.15)).on('pointerout', () => bolinha.setScale(1));
          }
          this.camada.add(bolinha);
        });
        if (bloqueada) this.camada.add(this.add.text(x0 + 450, y, 'do outro time', estilo(12, '#6f7fae')).setOrigin(0, 0.5));
      });
    });
    const ok = this.jogadores.every((j) => j.nome.trim().length > 0);
    this.botaoPronto.setAtivo(ok);
  }

  pronto() {
    const jogadores = this.jogadores.map((j) => ({ nome: j.nome.trim(), cor: j.cor }));
    if (jogadores.some((j) => !j.nome)) return;
    this.scene.start('CenaMontagem', { estado: novoEstado(jogadores) });
  }
}
