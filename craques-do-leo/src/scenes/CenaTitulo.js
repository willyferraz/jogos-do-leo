// Tela de título: a primeira coisa que aparece quando o jogo abre.
import Phaser from 'phaser';
import { som } from '../som.js';
import { TODOS_JOGADORES } from '../dados/jogadores.js';
import { jogadoresPadrao } from '../estado.js';
import { NOVIDADES } from '../dados/novidades.js';
import { TEMA, botao, caixa, confirmar, corTextoSobre, estilo, estiloForte, fotoJogador, telaHD } from '../ui.js';
import { aoMudarUsuario, ehAdmin, entrar, nuvemConfigurada, sair, usuario } from '../nuvem.js';

// Convite para entrar com o Google: só uma vez por vez que o jogo é aberto.
let jaConvidou = false;
const VERSAO = typeof __VERSAO__ === 'string' ? __VERSAO__ : '';

export default class CenaTitulo extends Phaser.Scene {
  constructor() {
    super('CenaTitulo');
  }

  // Carrega as fotos dos jogadores antes de tudo.
  preload() {
    const carregando = this.add.text(640, 360, 'Carregando as fotos dos craques...', estilo(28)).setOrigin(0.5);
    this.load.on('complete', () => carregando.destroy());
    for (const j of TODOS_JOGADORES) if (j.foto) this.load.image(`foto-${j.id}`, `assets/jogadores/${j.id}.png`);
  }

  create() {
    som.tocarTrilha('musica');
    telaHD(this);
    this.sobre = null;
    this.convite = null;
    // Craques flutuando de enfeite.
    const comFoto = TODOS_JOGADORES.filter((j) => j.foto && this.textures.exists(`foto-${j.id}`));
    const escolhidos = Phaser.Utils.Array.Shuffle([...comFoto]).slice(0, 14);
    escolhidos.forEach((j, k) => {
      const emCima = k < 7;
      const x = 110 + (k % 7) * 176 + (emCima ? 0 : 60);
      const y = emCima ? 70 + (k % 2) * 24 : 660 - (k % 2) * 24;
      const f = fotoJogador(this, x, y, j, 34, 0xffffff, 3).setAlpha(0.9);
      this.tweens.add({ targets: f, y: y - 8, duration: 1600 + k * 90, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    });

    caixa(this, 640, 360, 820, 440, { cor: TEMA.painel, raio: 28, borda: 0xffffff, bordaAlfa: 0.08, sombra: 0.6 });
    const titulo = this.add.text(640, 205, 'Craques do Léo Ferraz', estiloForte(76)).setOrigin(0.5);
    const grad = titulo.context.createLinearGradient(0, 0, 0, titulo.height);
    grad.addColorStop(0.2, '#ffe066');
    grad.addColorStop(0.9, '#ff8f00');
    titulo.setFill(grad);
    this.add
      .text(640, 285, 'Monte o seu time com os craques e desafie o adversário!', estilo(24, TEMA.textoSuave, { align: 'center' }))
      .setOrigin(0.5);

    const times = jogadoresPadrao();
    [0, 1].forEach((i) => {
      const x = i === 0 ? 490 : 790;
      caixa(this, x, 375, 220, 70, { cor: times[i].cor, raio: 35, brilho: 0.25 });
      this.add.text(x, 375, times[i].nome, estiloForte(38, corTextoSobre(times[i].cor))).setOrigin(0.5);
    });
    this.add.text(640, 375, 'x', estiloForte(40, '#ffffff')).setOrigin(0.5);

    const comecar = () => {
      if (this.sobre || this.convite) return;
      // Sem login: um convite (uma vez por vez que o jogo abre) para entrar e os jogos contarem nas estatísticas.
      if (nuvemConfigurada() && !usuario() && !jaConvidou) {
        jaConvidou = true;
        this.convite = confirmar(
          this,
          'Quer entrar com o Google?',
          'Entrando, cada jogo conta nas Estatísticas: artilheiros, goleiros, assistências e os craques mais escalados. Sem entrar também dá para jogar, mas o jogo não fica no histórico.',
          'Entrar',
          () => {
            this.convite = null;
            this.entrarComGoogle(this.msgConta ?? this.add.text(0, 0, ''));
          },
          { iconeSim: 'trofeu', rotuloNao: 'Jogar sem entrar', iconeNao: 'play', larguraBotao: 230, aoNao: () => ((this.convite = null), this.scene.start('CenaJogadores')) },
        );
        return;
      }
      this.scene.start('CenaJogadores');
    };
    botao(this, 640, 482, 'Começar!', comecar, { largura: 300, altura: 80, tamanho: 36, icone: 'play' });
    this.add.text(640, 540, 'ou aperte ESPAÇO', estilo(16, TEMA.textoSuave)).setOrigin(0.5);
    this.input.keyboard.on('keydown-SPACE', comecar);
    if (nuvemConfigurada()) this.botoesDaConta();

    // Crédito, bem discreto, no pé do quadro.
    this.add
      .text(640, 568, 'Desenvolvido por Leonardo Ferraz aos seus 6 anos de idade, com a ajuda do Claude  ·  Novembro de 2026', estilo(14, TEMA.textoSuave))
      .setOrigin(0.5)
      .setAlpha(0.85);
    botao(this, 66, 700, 'Sobre', () => this.abrirSobre(), { largura: 108, altura: 34, tamanho: 15, cor: 0xdfe6f5 });
    this.add.text(1268, 712, `versão ${VERSAO}`, estilo(14, TEMA.textoSuave)).setOrigin(1, 1).setAlpha(0.7);
  }

  // Entrar com a conta Google (para os jogos contarem nas estatísticas) e ver os rankings.
  // Dá para jogar sem entrar: só não conta nas estatísticas.
  botoesDaConta() {
    let bConta = null;
    const msg = (this.msgConta = this.add.text(370, 520, '', estilo(13, TEMA.textoSuave, { align: 'center', wordWrap: { width: 230 } })).setOrigin(0.5, 0));
    let selo = null;
    let bAdmin = null;
    // Durante o create a cena ainda não conta como "ativa": por isso usamos a nossa própria marca
    // (antes, quem voltava para o início já logado ficava sem o botão).
    let viva = true;
    this.events.once('shutdown', () => (viva = false));
    const desenhar = (u) => {
      if (!viva) return;
      bConta?.destroy();
      selo?.destroy();
      selo = null;
      bAdmin?.destroy();
      bAdmin = ehAdmin() ? botao(this, 186, 700, 'Admin', () => !this.sobre && this.scene.start('CenaAdmin'), { largura: 110, altura: 34, tamanho: 15, cor: 0xffab91 }) : null;
      const nome = u ? (u.nome || u.email).split(' ')[0] : '';
      bConta = u
        ? botao(this, 370, 482, `Sair (${nome})`, () => !this.sobre && sair(), { largura: 200, altura: 56, tamanho: 18, cor: 0xdfe6f5 })
        : botao(this, 370, 482, 'Entrar com Google', () => !this.sobre && this.entrarComGoogle(msg), { largura: 200, altura: 56, tamanho: 18, cor: 0xffffff });
      msg.setText(u ? '' : 'Sem entrar também dá para jogar.');
      // Quem entrou ganha um selo verde de parabéns, para saber que está contando.
      if (u) {
        selo = this.add.container(640, 142);
        selo.add(caixa(this, 0, 0, 620, 44, { cor: 0x2e7d32, raio: 22, borda: 0xa5d6a7, bordaAlfa: 0.9, larguraBorda: 2 }));
        selo.add(this.add.text(0, 0, '⭐ Parabéns, você entrou! Seus jogos contam nas estatísticas ⭐', estiloForte(17, '#ffffff')).setOrigin(0.5));
        selo.setScale(0.6).setAlpha(0);
        this.tweens.add({ targets: selo, scale: 1, alpha: 1, duration: 450, ease: 'Back.Out' });
      }
    };
    const parar = aoMudarUsuario(desenhar);
    this.events.once('shutdown', parar);
    botao(this, 910, 482, 'Estatísticas', () => !this.sobre && this.scene.start('CenaEstatisticas'), { largura: 200, altura: 56, tamanho: 18, cor: 0x80deea, icone: 'trofeu' });
  }

  entrarComGoogle(msg) {
    msg.setText('Abrindo o Google...');
    entrar()
      .then((u) => !u && msg.active && msg.setText('Sem entrar também dá para jogar.'))
      .catch(() => msg.active && msg.setText('Não deu para entrar agora. Tente de novo.'));
  }

  // Janelinha "Sobre": como o jogo foi feito, e as novidades de cada versão.
  abrirSobre(aba = 'sobre') {
    const trocandoDeAba = !!this.sobre;
    this.fecharSobre();
    const c = this.add.container(640, 360).setDepth(100);
    c.add(this.add.rectangle(0, 0, 1280, 720, 0x000000, 0.6).setInteractive());
    c.add(caixa(this, 0, 0, 800, 620, { cor: TEMA.painelEscuro, raio: 28, borda: 0xffd54f, bordaAlfa: 0.8, larguraBorda: 3, sombra: 0.6 }));
    // Abas
    [
      ['sobre', 'Sobre o jogo', -130],
      ['novidades', 'Novidades', 130],
    ].forEach(([id, nome, x]) => {
      const ativa = aba === id;
      const b = botao(this, x, -262, nome, () => this.abrirSobre(id), { largura: 230, altura: 50, tamanho: 20, cor: ativa ? 0xffd54f : 0x3a4675, corTexto: ativa ? '#1d2b53' : '#ffffff' });
      c.add(b);
    });
    if (aba === 'sobre') {
      const texto = [
        'O Léo e o papai passavam um tempão montando escalações: cada um fazia o seu time ideal e os dois disputavam quem tinha o melhor. Depois começamos a colocar essas escalações no Gemini para simular os resultados.',
        'Daí surgiu a ideia deste jogo: um lugar para montar os times, ver quem ganha e discutir quem é melhor jogador do que quem. Aquela resenha boa entre pai e filho!',
        'O Craques do Léo Ferraz foi criado em novembro de 2026 pelo Léo (Leonardo Ferraz, 6 anos) e pelo papai, com a ajuda do Claude, uma inteligência artificial. O papai conversava com o Claude, que escrevia o código, desenhava as telas e testava tudo com milhares de partidas de mentirinha.',
        'Como o Léo ainda está aprendendo a ler, quase tudo tem foto, cor ou desenho.',
      ].join('\n\n');
      c.add(this.add.text(-350, -210, texto, estilo(18, '#ffffff', { wordWrap: { width: 700 }, lineSpacing: 4 })));
    } else {
      this.listaDeNovidades(c);
    }
    c.add(this.add.text(0, 228, `Versão ${VERSAO}  ·  Novembro de 2026`, estilo(15, TEMA.textoSuave)).setOrigin(0.5));
    c.add(botao(this, 0, 270, 'Fechar', () => this.fecharSobre(), { icone: 'ok', largura: 180, altura: 44, tamanho: 18, cor: 0xdfe6f5 }));
    if (!trocandoDeAba && aba === 'sobre') {
      c.setScale(0.6);
      this.tweens.add({ targets: c, scale: 1, duration: 220, ease: 'Back.easeOut' });
    }
    this.sobre = c;
  }

  // Novidades: lista com rolagem (arrastando com o dedo, com a rodinha do mouse ou pela barra do lado).
  listaDeNovidades(c) {
    const topo = -232;
    const base = 206;
    const altura = base - topo;
    const lista = this.add.container(0, 0);
    let y = topo + 6;
    for (const v of NOVIDADES) {
      lista.add(this.add.text(-350, y, `Versão ${v.versao}`, estiloForte(20, '#ffd54f')).setOrigin(0, 0));
      lista.add(this.add.text(-350 + 150, y + 5, v.data, estilo(14, TEMA.textoSuave)).setOrigin(0, 0));
      y += 32;
      for (const item of v.itens) {
        const t = this.add.text(-336, y, item, estilo(15, '#ffffff', { wordWrap: { width: 670 }, lineSpacing: 2 })).setOrigin(0, 0);
        lista.add(t);
        y += t.height + 8;
      }
      y += 12;
    }
    const total = y - topo;
    const maximo = Math.max(0, total - altura);
    const forma = this.make.graphics({}, false);
    forma.fillRect(640 - 380, 360 + topo, 740, altura);
    lista.setMask(forma.createGeometryMask());
    // Área que recebe o arrasto (fica por baixo do botão Fechar e das abas).
    const area = this.add.rectangle(-10, topo + altura / 2, 740, altura, 0xffffff, 0.001).setInteractive();
    c.add([area, lista]);
    const trilho = this.add.rectangle(372, topo + altura / 2, 8, altura, 0xffffff, 0.12);
    const alturaBarra = maximo ? Math.max(40, (altura * altura) / total) : altura;
    const barra = this.add.rectangle(372, topo, 8, alturaBarra, 0xffd54f, 0.9).setOrigin(0.5, 0).setInteractive({ useHandCursor: true, draggable: true });
    if (maximo) c.add([trilho, barra]);
    let desloc = 0;
    const rolar = (novo) => {
      desloc = Phaser.Math.Clamp(novo, 0, maximo);
      lista.y = -desloc;
      barra.y = topo + (maximo ? (desloc / maximo) * (altura - alturaBarra) : 0);
    };
    let arrasto = null;
    area.on('pointerdown', (p) => (arrasto = { y: p.y, desloc }));
    const mover = (p) => arrasto && p.isDown && rolar(arrasto.desloc - (p.y - arrasto.y));
    const soltar = () => (arrasto = null);
    const roda = (_p, _o, _dx, dy) => rolar(desloc + dy * 0.6);
    barra.on('drag', (_p, _x, yNovo) => maximo && rolar(((yNovo - topo) / (altura - alturaBarra)) * maximo));
    this.input.on('pointermove', mover);
    this.input.on('pointerup', soltar);
    this.input.on('wheel', roda);
    this.limparSobre = () => {
      this.input.off('pointermove', mover);
      this.input.off('pointerup', soltar);
      this.input.off('wheel', roda);
      forma.destroy();
    };
  }

  fecharSobre() {
    this.limparSobre?.();
    this.limparSobre = null;
    this.sobre?.destroy();
    this.sobre = null;
  }
}
