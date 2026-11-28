// Montagem dos times, tudo numa tela só:
// 1) cada um escolhe o esquema tático;
// 2) um de cada vez, escolhe um craque para uma posição do seu campo
//    (arrastando a carta até a bolinha, ou tocando na bolinha e depois na carta);
// 3) quando os 22 titulares estão no lugar, os reservas são escolhidos automaticamente.
import Phaser from 'phaser';
import { JOGADORES, JOGADOR_POR_ID } from '../dados/jogadores.js';
import { FORMACOES, POSICOES, corDaPosicao, fatorDoJogador, forcaNaVaga } from '../dados/posicoes.js';
import { BONUS_ENTROSAMENTO, calcularEntrosamento } from '../dados/rivalidades.js';
import { historicoJuntos, nomeTemporada } from '../dados/carreiras.js';
import { nomePais } from '../dados/paises.js';
import { calcularSetores } from '../logica/partida.js';
import { escolherReservas, mediaDosSetores } from '../logica/reservas.js';
import { COR_ENTROSAMENTO, FONTE_FORTE, corTextoSobre, TEMA, botao, caixa, corDoFator, corHex, estilo, estiloForte, etiqueta, fotoJogador, linhaEntrosamento, telaHD, textoNome, textoQueCabe } from '../ui.js';

// Abas da lista de craques, uma por posição. O meio-campo usa tons de azul (volante escuro, meia claro).
const ABAS = [
  { id: 'GOL', nome: 'GOL', posicoes: ['GOL'] },
  { id: 'LD', nome: 'LD', posicoes: ['LD'] },
  { id: 'ZAG', nome: 'ZAG', posicoes: ['ZAG'] },
  { id: 'LE', nome: 'LE', posicoes: ['LE'] },
  { id: 'VOL', nome: 'VOL', posicoes: ['VOL'] },
  { id: 'MC', nome: 'MC', posicoes: ['MC'] },
  { id: 'MEI', nome: 'MEI', posicoes: ['MEI'] },
  { id: 'PD', nome: 'PD', posicoes: ['PD'] },
  { id: 'PE', nome: 'PE', posicoes: ['PE'] },
  { id: 'ATA', nome: 'ATA', posicoes: ['ATA'] },
];
const abaDaPosicao = (pos) => ABAS.find((a) => a.posicoes.includes(pos)).id;
const COLUNAS = 3;
const CARTA_L = 152;
const CARTA_A = 70; // 3 colunas x 7 linhas = as 21 cartas de cada aba cabem sem rolar
const LISTA_X = 12;
const LISTA_Y = 128;
const CAMPO = { x: 500, y: 52, w: 404, h: 628 };
const MINI = { x: 1000, y: 62, w: 196, h: 304 };

export default class CenaMontagem extends Phaser.Scene {
  constructor() {
    super('CenaMontagem');
  }

  create({ estado }) {
    telaHD(this);
    this.estado = estado;
    this.vez = 0;
    this.vagaParaTirar = null; // craque marcado para sair do campo
    this.aba = 'GOL';
    this.selecionado = null; // id do craque escolhido
    this.vagaSelecionada = null; // índice da vaga escolhida no campo
    this.historico = [];
    this.verTime = null; // com os times prontos: qual aparece no campo grande
    this.dicaEntrosamento = null;

    this.camadaFundo = this.add.container(0, 0);
    this.camadaCampos = this.add.container(0, 0);
    this.camadaCartas = this.add.container(0, 0);
    this.camadaTopo = this.add.container(0, 0).setDepth(50);

    this.input.dragDistanceThreshold = 8;
    this.input.on('dragstart', (ponteiro, carta) => this.comecarArrastar(ponteiro, carta));
    this.input.on('drag', (ponteiro) => this.fantasma?.setPosition(ponteiro.worldX, ponteiro.worldY));
    this.input.on('dragend', (ponteiro, carta) => this.soltar(ponteiro, carta));

    if (this.estado.times.every((t) => t.formacao)) this.faseJogadores();
    else this.faseEsquema();
  }

  // ---------- fase 1: esquema tático ----------

  faseEsquema() {
    this.limparTudo();
    const ti = this.estado.times.findIndex((t) => !t.formacao);
    const t = this.estado.times[ti];
    this.camadaTopo.add(this.add.text(640, 50, `${t.nome}, escolha o seu esquema tático`, estiloForte(40, corHex(t.cor))).setOrigin(0.5));
    this.camadaTopo.add(this.add.text(640, 98, 'É o desenho do time em campo. Depois vocês escolhem os craques para cada posição.', estilo(20, TEMA.textoSuave)).setOrigin(0.5));
    Object.keys(FORMACOES).forEach((f, i) => {
      const x = 170 + (i % 4) * 313;
      const y = 175 + Math.floor(i / 4) * 272 + 125;
      const fundo = caixa(this, x, y, 290, 260, { cor: TEMA.painel, raio: 20, borda: 0xffffff, bordaAlfa: 0.1 });
      fundo.setInteractive({ useHandCursor: true });
      fundo.on('pointerover', () => fundo.mudar({ borda: TEMA.amarelo, bordaAlfa: 1, larguraBorda: 4 }));
      fundo.on('pointerout', () => fundo.mudar({ borda: 0xffffff, bordaAlfa: 0.1, larguraBorda: 2 }));
      fundo.on('pointerdown', () => {
        t.formacao = f;
        if (this.estado.times.every((tt) => tt.formacao)) this.faseJogadores();
        else this.faseEsquema();
      });
      this.camadaTopo.add(fundo);
      this.camadaTopo.add(this.add.text(x - 130, y - 12, f, estiloForte(28)).setOrigin(0, 0.5));
      const c = { x: x - 8, y: y - 110, w: 142, h: 220 };
      this.desenharGramado(this.camadaTopo, c, t.cor);
      for (const v of FORMACOES[f]) {
        const p = this.naTela(c, v);
        this.camadaTopo.add(this.add.circle(p.x, p.y, 8, t.cor).setStrokeStyle(2, 0xffffff));
      }
    });
  }

  // ---------- fase 2: escolha dos jogadores ----------

  faseJogadores() {
    this.limparTudo();
    this.titulo = this.add.text(LISTA_X, 8, '', estiloForte(30));
    this.dica = this.add.text(LISTA_X, 50, '', estilo(15, TEMA.textoSuave, { wordWrap: { width: 470 } }));
    this.camadaFundo.add([this.titulo, this.dica]);
    this.abas = ABAS.map((aba, i) => {
      const cor = corDaPosicao(aba.posicoes[0]);
      const b = botao(this, LISTA_X + 23 + i * 47.4, 106, aba.nome, () => this.mudarAba(aba.id), { largura: 45, altura: 30, cor, corTexto: '#ffffff', tamanho: 13 });
      this.camadaFundo.add(b);
      return b;
    });
    this.botaoDesfazer = botao(this, 1180, 670, 'Desfazer', () => this.desfazer(), { largura: 150, altura: 44, tamanho: 18, cor: 0xdfe6f5, icone: 'voltar' });
    this.camadaFundo.add(this.botaoDesfazer);
    this.atualizar();
  }

  limparTudo() {
    [this.camadaFundo, this.camadaCampos, this.camadaCartas, this.camadaTopo].forEach((c) => c.removeAll(true));
  }

  // Time mostrado no campo grande: durante a escolha é o da vez; com tudo escolhido, dá para alternar.
  get indiceNoCampo() {
    return this.completo() && this.verTime != null ? this.verTime : this.vez;
  }

  get timeDaVez() {
    return this.estado.times[this.vez];
  }

  mudarAba(pos) {
    this.aba = pos;
    this.desenharCartas();
  }

  donoDe(id) {
    return this.estado.times.findIndex((t) => t.titulares.includes(id));
  }

  completo() {
    return this.estado.times.every((t) => t.titulares.every((id) => id != null));
  }

  // Campo em pé: o gol do time fica embaixo e o ataque em cima.
  naTela(c, vaga) {
    return { x: c.x + (0.1 + vaga.y * 0.8) * c.w, y: c.y + c.h - (0.06 + vaga.x * 1.22) * c.h };
  }

  // ---------- cliques e arrastos ----------

  clicarVaga(i) {
    if (this.completo() || this.timeDaVez.titulares[i] != null) return;
    this.vagaParaTirar = null;
    if (this.selecionado != null) {
      this.colocar(i, this.selecionado);
      return;
    }
    this.vagaSelecionada = this.vagaSelecionada === i ? null : i;
    if (this.vagaSelecionada != null) this.aba = abaDaPosicao(FORMACOES[this.timeDaVez.formacao][i].pos);
    this.atualizar();
  }

  clicarCarta(id) {
    this.vagaParaTirar = null;
    if (this.vagaSelecionada != null) {
      this.colocar(this.vagaSelecionada, id);
      return;
    }
    this.selecionado = this.selecionado === id ? null : id;
    this.atualizar();
  }

  comecarArrastar(ponteiro, carta) {
    this.arrastou = true;
    this.selecionado = carta.idJogador;
    this.vagaSelecionada = null;
    carta.setAlpha(0.5);
    this.fantasma = fotoJogador(this, ponteiro.worldX, ponteiro.worldY, JOGADOR_POR_ID[carta.idJogador], 28, 0xffeb3b, 4).setDepth(200);
    this.desenharCampos();
  }

  soltar(ponteiro, carta) {
    const fantasma = this.fantasma;
    this.fantasma = null;
    fantasma?.destroy();
    carta.setAlpha(1);
    let melhor = null;
    FORMACOES[this.timeDaVez.formacao].forEach((vaga, i) => {
      if (this.timeDaVez.titulares[i] != null) return;
      const p = this.naTela(CAMPO, vaga);
      const d = Phaser.Math.Distance.Between(p.x, p.y, ponteiro.worldX, ponteiro.worldY);
      if (d < 60 && (!melhor || d < melhor.d)) melhor = { i, d };
    });
    if (melhor) this.colocar(melhor.i, carta.idJogador);
    else this.desenharCampos();
  }

  colocar(i, id) {
    const times = this.estado.times;
    times[this.vez].titulares[i] = id;
    this.historico.push({ ti: this.vez, i });
    this.vagaParaTirar = null;
    this.selecionado = null;
    this.vagaSelecionada = null;
    const outro = 1 - this.vez;
    if (times[outro].titulares.some((x) => x == null)) this.vez = outro;
    this.ajustarAba();
    this.atualizar();
  }

  // Se o time da vez já preencheu as vagas da aba aberta, pula para uma aba que ainda tem vaga.
  ajustarAba() {
    const t = this.timeDaVez;
    const vagas = FORMACOES[t.formacao];
    const livres = vagas.filter((v, i) => t.titulares[i] == null).map((v) => abaDaPosicao(v.pos));
    if (!livres.length || livres.includes(this.aba)) return;
    const ordem = ABAS.map((a) => a.id);
    const atual = ordem.indexOf(this.aba);
    // A aba livre mais perto da que estava aberta.
    this.aba = livres.sort((a, b) => Math.abs(ordem.indexOf(a) - atual) - Math.abs(ordem.indexOf(b) - atual))[0];
  }

  marcarParaTirar(i) {
    this.vagaParaTirar = i;
    this.selecionado = null;
    this.vagaSelecionada = null;
    this.atualizar();
  }

  // Tira um craque do campo. A vez continua do mesmo time: ele escolhe outro para jogar.
  tirar(i) {
    const t = this.timeDaVez;
    const id = t.titulares[i];
    if (id == null) return;
    t.titulares[i] = null;
    this.historico.push({ ti: this.vez, i, tirado: id });
    this.vagaParaTirar = null;
    this.vagaSelecionada = i;
    this.aba = abaDaPosicao(FORMACOES[t.formacao][i].pos);
    this.atualizar();
  }

  desfazer() {
    const ultimo = this.historico.pop();
    if (!ultimo) return;
    this.verTime = null;
    this.esconderDica();
    this.vagaParaTirar = null;
    if (ultimo.tirado != null) {
      // Desfazer uma retirada: o craque volta para a mesma vaga.
      this.estado.times[ultimo.ti].titulares[ultimo.i] = ultimo.tirado;
      this.vez = ultimo.ti;
      this.selecionado = null;
      this.vagaSelecionada = null;
      this.atualizar();
      return;
    }
    this.estado.times[ultimo.ti].titulares[ultimo.i] = null;
    this.estado.times.forEach((t) => (t.reservas = []));
    this.vez = ultimo.ti;
    this.selecionado = null;
    this.vagaSelecionada = null;
    this.atualizar();
  }

  // ---------- desenho ----------

  atualizar() {
    if (this.completo()) {
      this.titulo.setText('Titulares escolhidos!').setColor('#ffffff');
      this.dica.setText('');
    } else {
      this.titulo.setText(`Vez de ${this.timeDaVez.nome}`).setColor(corHex(this.timeDaVez.cor));
      this.dica.setText(
        this.vagaParaTirar != null
          ? 'Toque de novo no craque (ou no X) para tirar ele do campo.'
          : this.vagaSelecionada != null
          ? 'Agora toque no craque que vai jogar nessa posição.'
          : 'Arraste um craque até uma bolinha do campo, ou toque numa bolinha vazia.',
      );
    }
    this.botaoDesfazer.setAtivo(this.historico.length > 0);
    this.abas.forEach((aba, i) => aba.setAlpha(ABAS[i].id === this.aba ? 1 : 0.45));
    this.desenharCartas();
    this.desenharCampos();
    this.camadaTopo.removeAll(true);
    if (this.completo()) this.mostrarReservas();
  }

  desenharCartas() {
    this.camadaCartas.removeAll(true);
    this.abas?.forEach((aba, i) => aba.setAlpha(ABAS[i].id === this.aba ? 1 : 0.45));
    const posicoes = ABAS.find((a) => a.id === this.aba).posicoes;
    const lista = JOGADORES.filter((j) => posicoes.includes(j.pos)).sort((a, b) => a.curto.localeCompare(b.curto, 'pt')); // ordem alfabética: a nota não entrega quem é o melhor
    lista.forEach((j, k) => {
      const x = LISTA_X + (k % COLUNAS) * (CARTA_L + 6) + CARTA_L / 2;
      const y = LISTA_Y + Math.floor(k / COLUNAS) * (CARTA_A + 7) + CARTA_A / 2;
      this.camadaCartas.add(this.criarCarta(x, y, j));
    });
  }

  criarCarta(x, y, j) {
    const c = this.add.container(x, y);
    c.idJogador = j.id;
    const dono = this.donoDe(j.id);
    const marcada = this.selecionado === j.id;
    const fundo = caixa(this, 0, 0, CARTA_L, CARTA_A, {
      cor: dono >= 0 ? 0x2a3563 : 0xffffff,
      cor2: dono >= 0 ? 0x222b52 : 0xe6ebf7,
      raio: 12,
      sombra: 0.35,
      brilho: 0,
      borda: marcada ? TEMA.amarelo : null,
      larguraBorda: 4,
    });
    c.add(fundo);
    // Faixa colorida na esquerda mostra a posição (no meio-campo, tons de azul).
    c.add(caixa(this, -CARTA_L / 2 + 4, 0, 5, CARTA_A - 16, { cor: corDaPosicao(j.pos), raio: 3, sombra: 0, brilho: 0 }));
    c.add(fotoJogador(this, -CARTA_L / 2 + 30, 0, j, 22, dono >= 0 ? this.estado.times[dono].cor : corDaPosicao(j.pos), 3));
    const corNome = dono >= 0 ? '#ffffff' : '#1d2b53';
    c.add(textoNome(this, -CARTA_L / 2 + 56, -12, j.curto, 62, estilo(14, corNome, { fontFamily: FONTE_FORTE })).setOrigin(0, 0.5));
    c.add(etiqueta(this, -CARTA_L / 2 + 71, 16, j.pos, corDaPosicao(j.pos), { corTexto: '#ffffff' }));
    if (dono >= 0) c.add(textoQueCabe(this, -CARTA_L / 2 + 90, 16, this.estado.times[dono].nome, 40, estilo(10, '#ffffff')).setOrigin(0, 0.5));
    c.add(this.add.text(CARTA_L / 2 - 6, -12, String(j.forca), estilo(22, corNome, { fontFamily: FONTE_FORTE })).setOrigin(1, 0.5));
    if (this.vagaSelecionada != null && dono < 0) {
      const vaga = FORMACOES[this.timeDaVez.formacao][this.vagaSelecionada];
      c.add(etiqueta(this, CARTA_L / 2 - 20, 16, String(forcaNaVaga(j, vaga.pos)), corDoFator(fatorDoJogador(j, vaga.pos)), { tamanho: 11 }));
    }
    if (dono >= 0) {
      c.setAlpha(0.5);
    } else if (!this.completo()) {
      c.setSize(CARTA_L, CARTA_A).setInteractive({ useHandCursor: true, draggable: true });
      c.on('pointerdown', () => (this.arrastou = false));
      c.on('pointerup', () => !this.arrastou && this.clicarCarta(j.id));
    }
    return c;
  }

  desenharGramado(camada, c, corBorda, larguraBorda = 2) {
    camada.add(caixa(this, c.x + c.w / 2, c.y + c.h / 2, c.w + 10, c.h + 10, { cor: corBorda, raio: 10, brilho: 0, sombra: 0.55 }));
    const g = this.add.graphics();
    const faixas = 8;
    for (let i = 0; i < faixas; i++) {
      g.fillStyle(i % 2 ? 0x2f9e44 : 0x37b24d).fillRect(c.x, c.y + (c.h / faixas) * i, c.w, c.h / faixas);
    }
    g.lineStyle(2, 0xffffff, 0.75);
    g.strokeRect(c.x, c.y, c.w, c.h);
    g.lineBetween(c.x, c.y + c.h / 2, c.x + c.w, c.y + c.h / 2);
    g.strokeCircle(c.x + c.w / 2, c.y + c.h / 2, c.w * 0.13);
    g.strokeRect(c.x + c.w * 0.2, c.y, c.w * 0.6, c.h * 0.16);
    g.strokeRect(c.x + c.w * 0.2, c.y + c.h * 0.84, c.w * 0.6, c.h * 0.16);
    camada.add(g);
  }

  desenharCampos() {
    this.camadaCampos.removeAll(true);
    this.esconderDica();
    const iCampo = this.indiceNoCampo;
    const t = this.estado.times[iCampo];
    const outro = this.estado.times[1 - iCampo];
    const pronto = this.completo();
    const vagas = FORMACOES[t.formacao];
    const campo = vagas.map((vaga, i) => ({ jogador: JOGADOR_POR_ID[t.titulares[i]], vaga }));
    const { bonus, pares } = calcularEntrosamento(campo);

    // Campo grande do time da vez
    const preenchidos = t.titulares.filter((x) => x != null).length;
    this.camadaCampos.add(this.add.text(CAMPO.x + CAMPO.w / 2, 26, `${t.nome}  ·  ${t.formacao}  ·  ${preenchidos}/11`, estiloForte(24, corHex(t.cor))).setOrigin(0.5));
    this.desenharGramado(this.camadaCampos, CAMPO, this.completo() ? 0x546e7a : t.cor, 5);
    const linhas = this.add.graphics();
    for (const [a, b, motivo] of pares) {
      const pa = this.naTela(CAMPO, vagas[a]);
      const pb = this.naTela(CAMPO, vagas[b]);
      linhaEntrosamento(linhas, pa.x, pa.y, pb.x, pb.y, motivo, 5);
    }
    this.camadaCampos.add(linhas);
    // Com os times prontos: passar o mouse (ou tocar) numa linha mostra de onde vem o entrosamento.
    if (pronto) {
      for (const [a, b, motivo] of pares) {
        const pa = this.naTela(CAMPO, vagas[a]);
        const pb = this.naTela(CAMPO, vagas[b]);
        const comp = Phaser.Math.Distance.Between(pa.x, pa.y, pb.x, pb.y);
        if (comp < 70) continue;
        const alvo = this.add
          .rectangle((pa.x + pb.x) / 2, (pa.y + pb.y) / 2, comp - 60, 20, 0xffffff, 0.001)
          .setRotation(Math.atan2(pb.y - pa.y, pb.x - pa.x))
          .setInteractive({ useHandCursor: true });
        const mostrar = (ponteiro) => this.mostrarDica(campo[a].jogador, campo[b].jogador, motivo, pa, pb, ponteiro);
        alvo.on('pointerover', mostrar);
        alvo.on('pointerdown', mostrar);
        alvo.on('pointerout', () => this.esconderDica());
        this.camadaCampos.add(alvo);
      }
    }
    const previa = this.selecionado != null ? JOGADOR_POR_ID[this.selecionado] : null;
    vagas.forEach((vaga, i) => this.desenharVaga(i, vaga, campo[i].jogador, bonus[i], previa));

    // Campo pequeno do adversário
    this.camadaCampos.add(this.add.text(MINI.x + MINI.w / 2, 30, pronto ? outro.nome : `Adversário: ${outro.nome}`, estiloForte(18, corHex(outro.cor))).setOrigin(0.5));
    this.desenharGramado(this.camadaCampos, MINI, outro.cor);
    const vagasOutro = FORMACOES[outro.formacao];
    const campoOutro = vagasOutro.map((vaga, i) => ({ jogador: JOGADOR_POR_ID[outro.titulares[i]], vaga }));
    const linhasOutro = this.add.graphics();
    const entOutro = calcularEntrosamento(campoOutro);
    for (const [a, b, motivo] of entOutro.pares) {
      const pa = this.naTela(MINI, vagasOutro[a]);
      const pb = this.naTela(MINI, vagasOutro[b]);
      linhaEntrosamento(linhasOutro, pa.x, pa.y, pb.x, pb.y, motivo, 3);
    }
    this.camadaCampos.add(linhasOutro);
    FORMACOES[outro.formacao].forEach((vaga, i) => {
      const p = this.naTela(MINI, vaga);
      const j = JOGADOR_POR_ID[outro.titulares[i]];
      if (!j) {
        this.camadaCampos.add(this.add.circle(p.x, p.y, 7, 0xffffff, 0.6)); // vaga ainda vazia
        return;
      }
      this.camadaCampos.add(fotoJogador(this, p.x, p.y, j, 13, outro.cor, 2));
      if (entOutro.bonus[i] > 0) {
        this.camadaCampos.add(
          this.add.text(p.x + 11, p.y - 12, `+${entOutro.bonus[i]}`, estilo(11, '#69f0ae', { fontFamily: FONTE_FORTE, stroke: '#0b1026', strokeThickness: 3 })).setOrigin(0, 0.5),
        );
      }
    });
    // Com os times prontos: tocar no campinho (ou no botão) troca o time que aparece no campo grande.
    if (pronto) {
      const trocar = () => {
        this.verTime = 1 - iCampo;
        this.desenharCampos();
      };
      const zona = this.add.rectangle(MINI.x + MINI.w / 2, MINI.y + MINI.h / 2, MINI.w + 10, MINI.h + 10, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
      zona.on('pointerdown', trocar);
      this.camadaCampos.add(zona);
      this.camadaCampos.add(botao(this, MINI.x + MINI.w / 2, MINI.y + MINI.h - 22, `Ver ${outro.nome}`, trocar, { icone: 'trocar', largura: 170, altura: 36, tamanho: 15, cor: outro.cor, corTexto: corTextoSobre(outro.cor) }));
    }

    // Força dos dois times
    const y0 = 395;
    this.camadaCampos.add(caixa(this, 1098, 502, 330, 262, { cor: TEMA.painel, raio: 18, borda: 0xffffff, bordaAlfa: 0.07 }));
    this.camadaCampos.add(this.add.text(1098, y0, 'Força dos times', estiloForte(20)).setOrigin(0.5));
    // Calcula a força de cada setor dos dois times.
    const dados = this.estado.times.map((tt) => {
      const cp = FORMACOES[tt.formacao].map((vaga, i) => ({ jogador: JOGADOR_POR_ID[tt.titulares[i]], vaga }));
      const ent = calcularEntrosamento(cp);
      cp.forEach((e, i) => (e.entrosamento = ent.bonus[i]));
      return { tt, s: calcularSetores(cp), n: ent.pares.length };
    });
    // Nome de cada time e quantos entrosamentos ele já tem.
    dados.forEach(({ tt, n }, k) => {
      const x = k === 0 ? 945 : 1105;
      const y = y0 + 30;
      this.camadaCampos.add(this.add.rectangle(x + 6, y, 12, 12, tt.cor).setStrokeStyle(1, 0xffffff, 0.6));
      this.camadaCampos.add(textoNome(this, x + 18, y, tt.nome, 80, estiloForte(16, corHex(tt.cor))).setOrigin(0, 0.5));
      const ge = this.add.graphics();
      linhaEntrosamento(ge, x + 102, y, x + 124, y, 'verde', 4);
      this.camadaCampos.add(ge);
      this.camadaCampos.add(this.add.text(x + 128, y, String(n), estiloForte(16, n ? '#69f0ae' : TEMA.textoSuave)).setOrigin(0, 0.5));
    });
    // Barras de 0 a 100 de cada setor, um time em cima do outro.
    const xBarra = 1000;
    const larg = 210;
    [
      ['Def', 'def'],
      ['Meio', 'meio'],
      ['Ata', 'ata'],
    ].forEach(([rotulo, chave], r) => {
      const y = y0 + 66 + r * 44;
      this.camadaCampos.add(this.add.text(945, y, rotulo, estiloForte(16)).setOrigin(0, 0.5));
      const g = this.add.graphics();
      dados.forEach(({ tt, s }, k) => {
        const v = Math.max(0, Math.min(100, Math.round(s[chave])));
        const yb = y - 10 + k * 14;
        g.fillStyle(0xffffff, 0.08).fillRoundedRect(xBarra, yb, larg, 11, 5);
        if (v > 0) g.fillStyle(tt.cor, 1).fillRoundedRect(xBarra, yb, Math.max(10, (larg * v) / 100), 11, 5);
        this.camadaCampos.add(this.add.text(1254, yb + 5.5, String(v), estiloForte(14, corHex(tt.cor))).setOrigin(1, 0.5));
      });
      this.camadaCampos.add(g);
    });
    this.camadaCampos.add(
      this.add.text(940, 564, 'Roxo (+4): 5 anos ou mais juntos num clube.\nVerde (+2): seleção ou 3-4 anos. Laranja (+1): 1-2.\nNota: verde = posição certa, amarelo =\nparecida, vermelho = longe.', estilo(12, TEMA.textoSuave, { lineSpacing: 2 })),
    );
  }

  desenharVaga(i, vaga, j, bonus, previa) {
    const { x, y } = this.naTela(CAMPO, vaga);
    const t = this.estado.times[this.indiceNoCampo];
    if (j) {
      const foto = fotoJogador(this, x, y, j, 26, t.cor, 4);
      this.camadaCampos.add(foto);
      if (!this.completo()) {
        // Tocar num craque já escolhido marca ele; tocar de novo (ou no X) tira ele do campo.
        const alvo = this.add.circle(x, y, 28, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
        alvo.on('pointerdown', () => (this.vagaParaTirar === i ? this.tirar(i) : this.marcarParaTirar(i)));
        this.camadaCampos.add(alvo);
      }
      if (this.vagaParaTirar === i) {
        this.camadaCampos.add(this.add.circle(x, y, 31).setStrokeStyle(4, 0xff5252, 1));
        const xb = this.add.circle(x - 28, y - 22, 14, 0xff5252).setStrokeStyle(2, 0xffffff).setInteractive({ useHandCursor: true });
        xb.on('pointerdown', () => this.tirar(i));
        const gx = this.add.graphics();
        gx.lineStyle(3.5, 0xffffff, 1);
        gx.lineBetween(x - 33, y - 27, x - 23, y - 17);
        gx.lineBetween(x - 23, y - 27, x - 33, y - 17);
        this.camadaCampos.add([xb, gx]);
      }
      this.camadaCampos.add(
        textoNome(this, x, y + 28, j.curto, 90, estilo(14, '#ffffff', { fontFamily: FONTE_FORTE, stroke: '#0b1026', strokeThickness: 4, align: 'center' })).setOrigin(0.5, 0),
      );
      this.badge(x + 28, y - 20, forcaNaVaga(j, vaga.pos), corDoFator(fatorDoJogador(j, vaga.pos)));
      // Bônus de entrosamento ao lado da nota (a nota em si não muda).
      if (bonus > 0) this.camadaCampos.add(etiqueta(this, x + 30, y + 1, `+${bonus}`, COR_ENTROSAMENTO.verde, { largura: 30, altura: 18, tamanho: 12, corTexto: '#0b1026' }));
      return;
    }
    const marcada = this.vagaSelecionada === i;
    this.camadaCampos.add(this.add.circle(x, y + 3, 27, 0x000000, 0.25));
    const circulo = this.add.circle(x, y, 26, 0xffffff, 0.9).setStrokeStyle(marcada ? 6 : 3, marcada ? TEMA.amarelo : 0xffffff, marcada ? 1 : 0.5);
    if (!this.completo()) circulo.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.clicarVaga(i));
    this.camadaCampos.add(circulo);
    this.camadaCampos.add(this.add.text(x, y, vaga.pos, estilo(14, '#1d2b53', { fontFamily: FONTE_FORTE })).setOrigin(0.5));
    if (previa) {
      const fator = fatorDoJogador(previa, vaga.pos);
      circulo.setStrokeStyle(5, corDoFator(fator));
      this.badge(x + 28, y - 20, forcaNaVaga(previa, vaga.pos), corDoFator(fator));
    }
  }

  // Janelinha que explica uma linha de entrosamento: seleção e/ou clube e temporadas juntos.
  mostrarDica(ja, jb, motivo, pa, pb) {
    this.esconderDica();
    const itens = [];
    if (ja.pais === jb.pais) itens.push({ icone: '🌎', texto: `Jogam juntos pela seleção: ${nomePais(ja.pais)}` });
    for (const h of historicoJuntos(ja.id, jb.id)) {
      const quando = h.periodos.map(([i, f]) => (i === f ? nomeTemporada(i) : `${nomeTemporada(i)} a ${nomeTemporada(f)}`)).join(', ');
      itens.push({ icone: '👕', texto: `${h.clube}: ${quando} (${h.total} ${h.total === 1 ? 'temporada' : 'temporadas'})` });
    }
    const cor = COR_ENTROSAMENTO[motivo];
    const largura = 380;
    const altura = 92 + itens.length * 26;
    // Fica ao lado do meio da linha, sem sair do campo.
    const mx = (pa.x + pb.x) / 2;
    const my = (pa.y + pb.y) / 2;
    const x = Phaser.Math.Clamp(mx, CAMPO.x + largura / 2 - 30, CAMPO.x + CAMPO.w - largura / 2 + 30);
    const y = Phaser.Math.Clamp(my + (my < CAMPO.y + CAMPO.h / 2 ? altura / 2 + 24 : -altura / 2 - 24), altura / 2 + 6, 714 - altura / 2);
    const c = this.add.container(x, y).setDepth(120);
    c.add(caixa(this, 0, 0, largura, altura, { cor: TEMA.painelEscuro, raio: 18, alfa: 0.97, borda: cor, larguraBorda: 3, sombra: 0.6 }));
    const topo = -altura / 2;
    c.add(fotoJogador(this, -largura / 2 + 34, topo + 34, ja, 20, cor, 3));
    c.add(fotoJogador(this, -largura / 2 + 76, topo + 34, jb, 20, cor, 3));
    c.add(textoQueCabe(this, -largura / 2 + 106, topo + 24, `${ja.curto} e ${jb.curto}`, 200, estiloForte(17)).setOrigin(0, 0.5));
    const g = this.add.graphics();
    linhaEntrosamento(g, -largura / 2 + 106, topo + 48, -largura / 2 + 140, topo + 48, motivo, 4);
    c.add(g);
    c.add(this.add.text(-largura / 2 + 148, topo + 48, `+${BONUS_ENTROSAMENTO[motivo]} para cada um`, estiloForte(14, corHex(cor))).setOrigin(0, 0.5));
    itens.forEach((it, k) => {
      c.add(textoQueCabe(this, -largura / 2 + 18, topo + 82 + k * 26, `${it.icone}  ${it.texto}`, largura - 36, estilo(14)).setOrigin(0, 0.5));
    });
    this.dicaEntrosamento = c;
  }

  esconderDica() {
    this.dicaEntrosamento?.destroy();
    this.dicaEntrosamento = null;
  }

  badge(x, y, valor, cor) {
    this.camadaCampos.add(etiqueta(this, x, y, String(valor), cor, { largura: 34, altura: 20, tamanho: 13 }));
  }

  // ---------- fase 3: reservas automáticos ----------

  mostrarReservas() {
    const times = this.estado.times;
    const reservas = escolherReservas(times, JOGADOR_POR_ID);
    times.forEach((t, ti) => (t.reservas = reservas[ti]));

    this.camadaTopo.add(caixa(this, 240, 362, 470, 700, { cor: TEMA.painel, raio: 24, borda: 0xffffff, bordaAlfa: 0.1, sombra: 0.7 }));
    this.camadaTopo.add(this.add.text(240, 34, 'Reservas', estiloForte(30)).setOrigin(0.5));
    this.camadaTopo.add(
      this.add.text(240, 76, 'Escolhidos sozinhos: sempre mais fracos que\na média dos titulares de cada setor.', estilo(15, TEMA.textoSuave, { align: 'center' })).setOrigin(0.5),
    );
    times.forEach((t, ti) => {
      const x0 = 14 + ti * 234;
      const medias = mediaDosSetores(t, JOGADOR_POR_ID);
      this.camadaTopo.add(this.add.text(x0, 108, t.nome, estiloForte(22, corHex(t.cor))));
      t.reservas.forEach((j, k) => {
        const y = 162 + k * 56;
        this.camadaTopo.add(fotoJogador(this, x0 + 22, y, j, 21, corDaPosicao(j.pos), 3));
        this.camadaTopo.add(textoQueCabe(this, x0 + 50, y - 18, j.curto, 160, estilo(16)));
        const grupo = POSICOES[j.pos].grupo;
        this.camadaTopo.add(this.add.text(x0 + 50, y + 3, `${j.pos} · nota ${j.forca} (média ${Math.round(medias[grupo])})`, estilo(12, TEMA.textoSuave)));
      });
    });
    this.camadaTopo.add(botao(this, 240, 588, 'Começar o jogo!', () => this.scene.start('CenaPartida', { estado: this.estado }), { icone: 'bola', largura: 300, altura: 60, tamanho: 26 }));
    this.camadaTopo.add(botao(this, 240, 662, 'Desfazer a última escolha', () => this.desfazer(), { icone: 'voltar', largura: 300, altura: 44, tamanho: 16, cor: 0xdfe6f5 }));
  }
}
