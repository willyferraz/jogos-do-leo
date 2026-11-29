// Resultado final: placar, estatísticas e tudo o que aconteceu de importante no jogo.
import Phaser from 'phaser';
import { som } from '../som.js';
import { icone } from '../icones.js';
import { resumoDaPartida } from '../logica/estatisticas.js';
import { JOGADOR_POR_ID } from '../dados/jogadores.js';
import { corDaPosicao } from '../dados/posicoes.js';
import { VERSAO, guardarPartida, nuvemConfigurada, usuario, versaoConta } from '../nuvem.js';
import { TEMA, botao, caixa, corHex, corTextoSobre, estilo, estiloForte, etiqueta, fotoJogador, telaHD, textoQueCabe } from '../ui.js';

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

    this.guardarNasEstatisticas(estado, partida);

    botao(this, 320, 670, 'Revanche', () => !this.quadro && this.scene.start('CenaPartida', { estado }), { largura: 260, altura: 58, icone: 'revanche' });
    botao(this, 640, 670, 'Números do jogo', () => this.abrirNumeros(), { largura: 300, altura: 58, cor: 0xffffff, tamanho: 22, icone: 'trofeu' });
    botao(this, 960, 670, 'Escolher novos times', () => !this.quadro && this.scene.start('CenaJogadores', { jogadores: estado.times.map((t) => ({ nome: t.nome, cor: t.cor, era: t.era })) }), { largura: 300, altura: 58, cor: TEMA.ciano, tamanho: 20, icone: 'trocar' });
  }

  // Quadro "Números do jogo": o que cada craque fez na partida (minutos, gols, assistências, cartões
  // e gols sofridos dos goleiros), um time de cada lado, e os números dos times no alto.
  abrirNumeros() {
    if (this.quadro) return;
    const p = this.partida;
    const resumo = resumoDaPartida(p);
    const c = this.add.container(0, 0).setDepth(50);
    this.quadro = c;
    c.add(this.add.rectangle(640, 360, 1280, 720, 0x0b1026, 0.97).setInteractive());
    c.add(this.add.text(640, 34, 'Números do jogo', estiloForte(36, '#ffd54f')).setOrigin(0.5));
    const est = p.estatisticas;
    const posse = p.posseEmPorcento;
    const linhasTime = [
      ['Posse de bola', `${posse[0]}%`, `${posse[1]}%`],
      ['Chutes', est.chutes[0], est.chutes[1]],
      ['Chutes no gol', est.noGol[0], est.noGol[1]],
      ['Cartões', ...[0, 1].map((ti) => resumo.jogadores.filter((j) => j.time === ti).reduce((s, j) => s + j.amarelos + (j.vermelho ? 1 : 0), 0))],
    ];
    linhasTime.forEach(([rotulo, va, vb], k) => {
      const y = 80 + k * 24;
      c.add(this.add.text(560, y, String(va), estiloForte(18, corHex(p.times[0].cor))).setOrigin(1, 0.5));
      c.add(this.add.text(640, y, rotulo, estilo(15, TEMA.textoSuave)).setOrigin(0.5));
      c.add(this.add.text(720, y, String(vb), estiloForte(18, corHex(p.times[1].cor))).setOrigin(0, 0.5));
    });
    const ORDEM = ['GOL', 'LE', 'ZAG', 'LD', 'VOL', 'MC', 'MEI', 'PE', 'PD', 'ATA'];
    p.times.forEach((t, ti) => {
      const x0 = ti === 0 ? 24 : 652;
      const yTopo = 194;
      c.add(caixa(this, x0 + 302, 412, 604, 476, { cor: t.cor, alfa: 0.1, raio: 18, borda: t.cor, bordaAlfa: 0.6, larguraBorda: 2, sombra: 0, brilho: 0 }));
      c.add(textoQueCabe(this, x0 + 20, yTopo, t.nome, 200, estiloForte(20, corHex(t.cor))).setOrigin(0, 0.5));
      const COLS = [['Min', 330], ['⚽', 390], ['👟', 440], ['🟨', 490], ['🟥', 535], ['🧤', 578]];
      for (const [r, x] of COLS) c.add(this.add.text(x0 + x, yTopo, r, estiloForte(14, TEMA.textoSuave)).setOrigin(0.5));
      const js = resumo.jogadores
        .filter((j) => j.time === ti)
        .sort((a, b) => b.titular - a.titular || ORDEM.indexOf(a.pos) - ORDEM.indexOf(b.pos));
      const passo = Math.min(28, 420 / Math.max(1, js.length));
      js.forEach((j, k) => {
        const y = yTopo + 30 + k * passo;
        const jog = JOGADOR_POR_ID[j.id];
        c.add(etiqueta(this, x0 + 40, y, j.pos, corDaPosicao(j.pos), { largura: 44, altura: 20, tamanho: 12, corTexto: '#ffffff' }));
        c.add(fotoJogador(this, x0 + 80, y, jog, 11, t.cor, 2));
        const nome = `${jog.curto}${j.titular ? '' : ' (entrou)'}`;
        c.add(textoQueCabe(this, x0 + 98, y, nome, 200, estilo(15, j.titular ? '#ffffff' : '#b2f2bb')).setOrigin(0, 0.5));
        const vals = [j.minutos, j.gols || '', j.assistencias || '', j.amarelos || '', j.vermelho ? 1 : '', j.pos === 'GOL' ? j.sofridos : ''];
        vals.forEach((v, i) => c.add(this.add.text(x0 + COLS[i][1], y, String(v), estiloForte(15, i === 0 ? '#dfe6f5' : '#ffe066')).setOrigin(0.5)));
      });
    });
    c.add(this.add.text(640, 664, 'Min = minutos em campo  ·  ⚽ gols  ·  👟 assistências  ·  🧤 gols sofridos pelo goleiro', estilo(13, TEMA.textoSuave)).setOrigin(0.5));
    c.add(botao(this, 640, 698, 'Fechar', () => {
      c.destroy();
      this.quadro = null;
    }, { largura: 200, altura: 40, tamanho: 18, cor: 0xdfe6f5 }));
  }

  // Lances de um time, na ordem do jogo. Sem barra de rolagem: se não couber tudo,
  // saem primeiro os menos importantes (defesas e quase gols), nunca gols, cartões, trocas ou contusões.
  // Quem entrou com a conta: o jogo vai para as estatísticas (uma vez só, mesmo se a tela abrir de novo).
  guardarNasEstatisticas(estado, partida) {
    if (!nuvemConfigurada() || !versaoConta()) return;
    // Logo abaixo do placar, no meio (fora do caminho dos botões e dos lances).
    const aviso = this.add.text(640, 168, '', estilo(13, '#b2f2bb')).setOrigin(0.5);
    if (!usuario()) {
      aviso.setText('Sem login: não conta nas estatísticas').setColor(TEMA.textoSuave);
      return;
    }
    if (partida.guardada) {
      aviso.setText('📊 Já está nas estatísticas');
      return;
    }
    partida.guardada = true;
    aviso.setText('📊 Guardando nas estatísticas...');
    const resumo = resumoDaPartida(partida, { versao: VERSAO, eras: estado?.times.map((t) => t.era) ?? [] });
    guardarPartida(resumo)
      .then((ok) => aviso.active && aviso.setText(ok ? '📊 Guardado nas estatísticas!' : 'Não conta nas estatísticas'))
      .catch(() => aviso.active && aviso.setText('Sem internet: sobe quando a conexão voltar'));
  }

  desenharLances(ti, x0, y0, largura, altura) {
    const t = this.partida.times[ti];
    caixa(this, x0 + largura / 2, y0 + altura / 2, largura, altura, { cor: t.cor, alfa: 0.1, raio: 18, borda: t.cor, bordaAlfa: 0.6, larguraBorda: 2, sombra: 0, brilho: 0 });
    const todos = (this.partida.lances ?? []).map((l, ordem) => ({ ...l, ordem })).filter((l) => l.time === ti);
    if (!todos.length) {
      this.add.text(x0 + largura / 2, y0 + altura / 2, 'Nenhum lance importante', estilo(18, TEMA.textoSuave)).setOrigin(0.5);
      return;
    }
    const cabem = Math.max(1, Math.floor((altura - 16) / 25));
    const lances = todos
      .sort((a, b) => importancia(b) - importancia(a) || a.ordem - b.ordem)
      .slice(0, cabem)
      .sort((a, b) => a.ordem - b.ordem);
    const passo = Math.min(30, (altura - 16) / lances.length);
    const escala = Math.min(1, passo / 30);
    const tam = Math.round(16 * escala + 2);
    const suave = (txt, x, y, larg) => textoQueCabe(this, x, y, txt, larg, estilo(Math.round(14 * escala + 2), TEMA.textoSuave)).setOrigin(0, 0.5);
    lances.forEach((l, k) => {
      const y = y0 + 8 + passo * (k + 0.5);
      this.add.text(x0 + 50, y, l.minuto, estilo(Math.round(15 * escala + 2), TEMA.textoSuave)).setOrigin(1, 0.5);
      // Ícone do lance.
      const xi = x0 + 70;
      if (l.tipo === 'gol') icone(this, xi, y, 'gol', 26 * escala);
      else if (l.tipo === 'amarelo' || l.tipo === 'vermelho') this.add.rectangle(xi, y, 11 * escala, 15 * escala, l.tipo === 'amarelo' ? 0xffd600 : 0xe53935).setStrokeStyle(1.2, 0x0b1026);
      else if (l.tipo === 'troca') icone(this, xi, y, 'trocar', 22 * escala);
      else if (l.tipo === 'contusao') icone(this, xi, y, 'contusao', 22 * escala);
      else if (l.tipo === 'defesa') icone(this, xi, y, 'luva', 24 * escala);
      else if (l.tipo === 'quase') icone(this, xi, y, 'trave', 26 * escala);
      else if (l.tipo === 'conversa') icone(this, xi, y, `treinador-${l.conversa}`, 24 * escala);
      else if (l.tipo === 'reacao') this.add.text(xi, y, l.reacao === 'motivado' ? '🔥' : '😟', estilo(Math.round(17 * escala + 2))).setOrigin(0.5);
      else if (l.tipo === 'penaltiPerdido') {
        icone(this, xi, y, 'gol', 26 * escala);
        const g = this.add.graphics();
        g.lineStyle(3, 0xff5252, 1);
        g.lineBetween(xi - 8, y - 8, xi + 8, y + 8);
        g.lineBetween(xi + 8, y - 8, xi - 8, y + 8);
      }
      // Conversa do treinador e reações ao gol: as fotos de quem reagiu e o que aconteceu.
      if (l.tipo === 'conversa' || l.tipo === 'reacao') {
        const grupos =
          l.tipo === 'reacao'
            ? [[l.jogadores, l.reacao === 'motivado' ? `motivado${l.jogadores.length > 1 ? 's' : ''} com o gol do rival ${l.autor.curto}` : `abalado${l.jogadores.length > 1 ? 's' : ''} com o gol do rival ${l.autor.curto}`]]
            : [
                [l.gostaram, l.conversa === 'incentivo' ? 'gostaram do incentivo' : l.conversa === 'orientacao' ? 'gostaram da orientação' : 'gostaram da bronca'],
                [l.naoGostaram, 'ficaram irritados com a bronca'],
              ].filter(([quem]) => quem.length);
        let x = x0 + 96;
        grupos.forEach(([quem, frase], g) => {
          if (g > 0) x += 16;
          quem.slice(0, 3).forEach((j) => {
            fotoJogador(this, x, y, j, 12 * escala, t.cor, 2);
            x += 24 * escala;
          });
          if (quem.length > 3) {
            this.add.text(x - 8, y, `+${quem.length - 3}`, estilo(Math.round(12 * escala + 2), '#ffffff')).setOrigin(0, 0.5);
            x += 24;
          }
          const larg = grupos.length > 1 && g === 0 ? 150 : x0 + largura - 12 - x;
          const txt = suave(frase, x, y, larg);
          x += Math.min(txt.displayWidth, larg) + 6;
        });
        return;
      }
      fotoJogador(this, x0 + 96, y, l.jogador, 12 * escala, t.cor, 2);
      let nome = l.jogador.curto;
      if (l.tipo === 'gol' && l.penalti) nome += ' (pênalti)';
      if (l.tipo === 'penaltiPerdido') nome += l.resultado === 'defesa' ? ' (pênalti defendido)' : ' (pênalti pra fora)';
      if (l.tipo === 'vermelho') nome += ' (expulso)';
      if (l.tipo === 'contusao') nome += ' (machucado)';
      const textoNome = textoQueCabe(this, x0 + 114, y, nome, 220, estilo(tam, '#ffffff')).setOrigin(0, 0.5);
      // Segunda parte da linha: quem deu o passe, quem saiu na troca, ou o que aconteceu no chute.
      const x2 = x0 + 340;
      if (l.tipo === 'gol' && l.assistencia) {
        icone(this, x2, y, 'assistencia', 20 * escala);
        fotoJogador(this, x2 + 24, y, l.assistencia, 12 * escala, t.cor, 2);
        textoQueCabe(this, x2 + 42, y, l.assistencia.curto, largura - 360, estilo(tam, '#ffffff')).setOrigin(0, 0.5);
      }
      if (l.tipo === 'troca') {
        this.add.text(x2, y, 'saiu', estilo(Math.round(13 * escala + 2), '#ff8a80')).setOrigin(0, 0.5);
        fotoJogador(this, x2 + 44, y, l.saiu, 12 * escala, 0x90a4ae, 2);
        textoQueCabe(this, x2 + 62, y, l.saiu.curto, largura - 380, estilo(tam, TEMA.textoSuave)).setOrigin(0, 0.5);
      }
      const xd = x0 + 114 + Math.min(textoNome.displayWidth, 220) + 12;
      if (l.tipo === 'defesa') suave(`${l.grande ? 'grande defesa' : 'defendeu'} no chute de ${l.contra.curto}`, xd, y, x0 + largura - 12 - xd);
      if (l.tipo === 'quase') suave(l.grande ? 'perdeu um gol feito' : 'quase marcou: bola pra fora', xd, y, x0 + largura - 12 - xd);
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

// Quanto mais importante, mais chance de aparecer quando não cabe tudo.
function importancia(l) {
  const PESOS = { gol: 10, vermelho: 9, penaltiPerdido: 8, contusao: 8, amarelo: 7, troca: 7, conversa: 4, reacao: 4 };
  if (l.tipo in PESOS) return PESOS[l.tipo];
  if (l.tipo === 'defesa' || l.tipo === 'quase') return l.grande ? 3 : 2;
  return 1;
}
