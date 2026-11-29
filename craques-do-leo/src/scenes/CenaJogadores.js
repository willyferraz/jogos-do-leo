// "Quem vai jogar?": cada time escolhe o nome do dono, a época dos craques (Atuais ou Legends) e a cor.
// Se um time escolhe uma cor, o outro não pode usar nenhuma cor da mesma família.
import Phaser from 'phaser';
import { som } from '../som.js';
import { FAMILIAS_DE_CORES, TAMANHO_MAXIMO_NOME, familiaDaCor } from '../config.js';
import { jogadoresPadrao, novoEstado } from '../estado.js';
import { ERAS } from '../dados/jogadores.js';
import { icone } from '../icones.js';
import { TEMA, botao, caixa, clicavel, corTextoSobre, estilo, estiloForte, telaHD, textoQueCabe } from '../ui.js';

const TAMANHO = 44;
// Lembra nome, cor e época de cada time enquanto o jogo estiver aberto (para a próxima partida),
// para ninguém precisar escrever o nome de novo. Fechou o jogo, volta para o padrão.
let ultimos = null;

export default class CenaJogadores extends Phaser.Scene {
  constructor() {
    super('CenaJogadores');
  }

  // dados.jogadores: quando volta da montagem ou de uma partida abandonada, mantém nomes, cores e épocas.
  create(dados = {}) {
    som.tocarTrilha('musica');
    telaHD(this);
    this.jogadores = (dados.jogadores ?? ultimos ?? jogadoresPadrao().map((j) => ({ ...j, era: 'atuais' }))).map((j) => ({ ...j }));
    this.editando = null; // qual time está escrevendo o nome
    this.add.text(640, 40, 'Quem vai jogar?', estiloForte(44)).setOrigin(0.5);
    // Volta para a tela inicial (estatísticas, conta, sobre), guardando o que já foi escolhido.
    botao(this, 80, 38, 'Início', () => this.scene.start('CenaTitulo'), { largura: 130, altura: 46, tamanho: 18, icone: 'casa', cor: 0xdfe6f5 });
    this.add.text(640, 84, 'Toque no nome para mudar, escolha os craques e a cor do time.', estilo(18, TEMA.textoSuave)).setOrigin(0.5);
    [330, 950].forEach((x) => caixa(this, x, 375, 590, 510, { cor: TEMA.painel, raio: 24, borda: 0xffffff, bordaAlfa: 0.07 }));
    this.camada = this.add.container(0, 0);
    this.criarCaixaDeTexto();
    this.botaoPronto = botao(this, 640, 674, 'Pronto!', () => this.pronto(), { largura: 280, altura: 60, tamanho: 26, icone: 'ok' });
    // Piscar do cursor enquanto escreve.
    this.cursorVisivel = true;
    this.time.addEvent({ delay: 500, loop: true, callback: () => {
      this.cursorVisivel = !this.cursorVisivel;
      if (this.editando != null) this.desenhar();
    } });
    // Clicar fora dos nomes para de escrever.
    this.input.on('pointerdown', (_p, alvos) => {
      if (!alvos.some((a) => a.nomeDoTime != null)) this.pararDeEscrever();
    });
    this.desenhar();
  }

  // Uma caixa de texto escondida recebe o que é digitado (funciona também no teclado do celular).
  // O nome aparece desenhado dentro da pílula do time, sem caixa flutuando por cima da tela.
  criarCaixaDeTexto() {
    const el = document.createElement('input');
    el.maxLength = TAMANHO_MAXIMO_NOME;
    el.setAttribute('aria-label', 'Nome do time');
    el.style.cssText = 'position: fixed; left: 0; top: 0; width: 1px; height: 1px; opacity: 0; border: 0; padding: 0;';
    document.body.appendChild(el);
    el.addEventListener('input', () => {
      if (this.editando == null) return;
      this.jogadores[this.editando].nome = el.value;
      this.cursorVisivel = true;
      this.desenhar();
    });
    el.addEventListener('keydown', (e) => {
      e.stopPropagation(); // as teclas não viram comandos do jogo
      if (e.key === 'Enter' || e.key === 'Escape' || e.key === 'Tab') {
        e.preventDefault();
        if (e.key === 'Tab') this.escrever(this.editando === 0 ? 1 : 0);
        else this.pararDeEscrever();
      }
    });
    this.caixaDeTexto = el;
    this.events.once('shutdown', () => el.remove());
  }

  escrever(ti) {
    this.editando = ti;
    this.caixaDeTexto.value = this.jogadores[ti].nome;
    this.caixaDeTexto.focus();
    const fim = this.caixaDeTexto.value.length;
    this.caixaDeTexto.setSelectionRange(fim, fim);
    this.cursorVisivel = true;
    this.desenhar();
  }

  pararDeEscrever() {
    if (this.editando == null) return;
    this.editando = null;
    this.caixaDeTexto.blur();
    this.desenhar();
  }

  escolherEra(ti, era) {
    this.jogadores[ti].era = era;
    this.desenhar();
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
      this.camada.add(this.add.text(x0 + 300, 148, `Time ${ti + 1}`, estilo(16, TEMA.textoSuave)).setOrigin(0.5));
      // Pílula na cor do time com o nome: tocar nela para escrever.
      const escrevendo = this.editando === ti;
      const pilula = caixa(this, x0 + 300, 205, 340, 64, {
        cor: j.cor,
        raio: 32,
        brilho: 0.25,
        borda: escrevendo ? 0xffffff : null,
        larguraBorda: 4,
      });
      clicavel(pilula).on('pointerdown', () => this.escrever(ti));
      pilula.nomeDoTime = ti;
      this.camada.add(pilula);
      const corNome = corTextoSobre(j.cor);
      const nome = j.nome || (escrevendo ? '' : '(sem nome)');
      const texto = textoQueCabe(this, x0 + 300, 205, nome + (escrevendo && this.cursorVisivel ? '|' : ''), 290, estiloForte(30, corNome)).setOrigin(0.5);
      this.camada.add(texto);
      if (!escrevendo) this.camada.add(icone(this, x0 + 445, 205, 'lapis', 22));
      this.camada.add(
        this.add
          .text(x0 + 300, 254, escrevendo ? 'Escreva o nome e aperte Enter' : 'Toque no nome para mudar', estilo(13, TEMA.textoSuave))
          .setOrigin(0.5),
      );
      // Época dos craques: Atuais ou Legends (cada time escolhe a sua).
      Object.entries(ERAS).forEach(([id, era], k) => {
        const bx = x0 + 190 + k * 220;
        const escolhida = (j.era ?? 'atuais') === id;
        const b = caixa(this, bx, 300, 200, 48, {
          cor: escolhida ? 0xffd54f : 0x2a3563,
          raio: 24,
          brilho: escolhida ? 0.25 : 0,
          borda: escolhida ? 0xffffff : 0xffffff,
          bordaAlfa: escolhida ? 1 : 0.15,
          larguraBorda: escolhida ? 3 : 2,
        });
        clicavel(b).on('pointerdown', () => this.escolherEra(ti, id));
        this.camada.add(b);
        this.camada.add(this.add.text(bx, 300, `${era.icone} ${era.nome}`, estiloForte(22, escolhida ? '#1d2b53' : '#8f9cc8')).setOrigin(0.5));
      });
      // Uma frase curta explica a época escolhida (quem ainda não conhece "Atuais" e "Legends").
      this.camada.add(this.add.text(x0 + 300, 338, ERAS[j.era ?? 'atuais'].explicacao, estilo(14, '#ffe082')).setOrigin(0.5));
      FAMILIAS_DE_CORES.forEach((familia, f) => {
        const y = 378 + f * 34;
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
    // Guarda na hora cada mudança (nome, cor, época), mesmo sem apertar "Pronto".
    ultimos = this.jogadores.map((j) => ({ ...j }));
    const ok = this.jogadores.every((j) => j.nome.trim().length > 0);
    this.botaoPronto.setAtivo(ok);
  }

  pronto() {
    this.pararDeEscrever();
    const jogadores = this.jogadores.map((j) => ({ nome: j.nome.trim(), cor: j.cor, era: j.era ?? 'atuais' }));
    if (jogadores.some((j) => !j.nome)) return;
    ultimos = jogadores.map((j) => ({ ...j }));
    this.scene.start('CenaMontagem', { estado: novoEstado(jogadores) });
  }
}
