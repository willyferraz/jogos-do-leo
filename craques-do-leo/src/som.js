// "Maestro" do som: todos os sons do jogo são criados aqui mesmo, por código (Web Audio).
// Não usa arquivos de áudio: nada de licença, funciona sem internet e quase não pesa.
//
// Trilhas (uma de cada vez, com troca suave):
//   'musica'  - música nas telas de escolha, em 3 estilos: calma, média ou animada;
//   'estadio' - murmúrio de torcida durante a partida.
// Efeitos: apito (falta, cartão, pênalti, início, intervalo, fim), gol (a torcida explode)
// e "perigo" (a torcida se anima num ataque).
//
// O navegador (principalmente no tablet) só deixa tocar som depois do primeiro toque na tela.
// Por isso o som "acorda" no primeiro toque ou tecla (veja ligarNoPrimeiroToque).

// Com a tela bloqueada ou o jogo em segundo plano, todo o som para (e volta quando o jogo aparece de novo).

// Configuração (engrenagem): som ligado/desligado, volume de 1 a 5 e estilo da música. Fica guardada no aparelho.
const CHAVE = 'craques-som';
export const VOLUME_MAXIMO = 5;
export const ESTILOS_MUSICA = ['calma', 'media', 'animada'];

function lerConfig() {
  const padrao = { ligado: true, volume: 3, musica: 'calma' };
  try {
    const c = JSON.parse(localStorage.getItem(CHAVE));
    if (c && typeof c.ligado === 'boolean' && c.volume >= 1 && c.volume <= VOLUME_MAXIMO) {
      return { ...padrao, ...c, musica: ESTILOS_MUSICA.includes(c.musica) ? c.musica : 'calma' };
    }
  } catch {
    // sem localStorage (janela anônima etc.): fica no padrão
  }
  return padrao;
}

// Os 3 estilos de música (acordes em notas MIDI; 60 = dó do meio).
const MUSICAS = {
  // Calma: acordes lentos e uma melodia de caixinha de música.
  calma: {
    bpm: 84,
    acordes: [[48, 55, 60, 64], [45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59]], // Dó - Lá menor - Fá - Sol
    escala: [60, 62, 64, 67, 69, 72, 74, 76],
    volume: 0.55,
    filtro: 2200,
    eco: 0.28,
  },
  // Média: um baixo andando, arpejos de marimba e um chocalho leve.
  media: {
    bpm: 100,
    acordes: [[50, 57, 62, 65], [43, 50, 55, 59], [48, 55, 60, 64], [45, 52, 57, 60]], // Ré menor - Sol - Dó - Lá menor
    escala: [62, 64, 65, 67, 69, 72, 74, 76],
    volume: 0.555, // volumes acertados para as 3 terem a mesma intensidade (medida em LUFS)
    filtro: 3200,
    eco: 0.2,
    baixo: true,
    arpejo: true,
    chocalho: true,
  },
  // Animada: bumbo, palmas, baixo pulando e uma melodia de festa.
  animada: {
    bpm: 124,
    acordes: [[43, 50, 55, 59], [38, 45, 50, 54], [40, 47, 52, 55], [36, 43, 48, 52]], // Sol - Ré - Mi menor - Dó
    escala: [67, 69, 71, 74, 76, 79, 81, 83],
    volume: 0.29,
    filtro: 3800,
    eco: 0.14,
    baixo: true,
    baixoPulando: true,
    chocalho: true,
    bateria: true,
    melodiaRapida: true,
  },
};

class Maestro {
  constructor() {
    this.ctx = null;
    const c = lerConfig();
    this.ligado = c.ligado;
    this.volume = c.volume;
    this.estiloMusica = c.musica;
    this.escondido = false;
    this.trilhaPedida = null; // a trilha que a tela atual quer (toca assim que o som acordar)
    this.trilha = null; // { nome, saida, parar }
  }

  // ---------- liga / volume ----------

  // ctxTeste: um OfflineAudioContext, para gravar os sons num arquivo (ferramentas de teste).
  acordar(ctxTeste = null) {
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx && !ctxTeste) return;
      this.ctx = ctxTeste ?? new Ctx();
      this.mestre = this.ctx.createGain();
      this.mestre.gain.value = this.ganho;
      // Compressor: evita estouro quando o gol e o apito tocam juntos.
      const comp = this.ctx.createDynamicsCompressor();
      this.mestre.connect(comp).connect(this.ctx.destination);
      this.ruido = this.criarRuido(4);
    }
    if (this.ctx.state === 'suspended' && !ctxTeste && !this.escondido) this.ctx.resume();
    if (this.trilhaPedida && this.trilha?.nome !== this.trilhaPedida) this.tocarTrilha(this.trilhaPedida);
  }

  get pronto() {
    return this.ctx && (this.ctx.state === 'running' || this.ctx instanceof OfflineAudioContext);
  }

  get ganho() {
    return this.ligado ? (this.volume / VOLUME_MAXIMO) ** 1.5 : 0;
  }

  // Tela bloqueada ou jogo em segundo plano: o som dorme. Quando o jogo aparece de novo, ele volta.
  esconder(escondido) {
    this.escondido = escondido;
    if (!this.ctx || this.ctx instanceof OfflineAudioContext) return;
    if (escondido) this.ctx.suspend();
    else this.ctx.resume();
  }

  configurar({ ligado = this.ligado, volume = this.volume, musica = this.estiloMusica }) {
    this.ligado = ligado;
    this.volume = Math.max(1, Math.min(VOLUME_MAXIMO, volume));
    const trocouMusica = musica !== this.estiloMusica && ESTILOS_MUSICA.includes(musica);
    if (trocouMusica) this.estiloMusica = musica;
    // Trocou o estilo com a música tocando: começa a nova na hora.
    if (trocouMusica && this.trilha?.nome === 'musica') {
      this.trilha.parar();
      this.trilha = null;
      this.tocarTrilha('musica');
    }
    try {
      localStorage.setItem(CHAVE, JSON.stringify({ ligado: this.ligado, volume: this.volume, musica: this.estiloMusica }));
    } catch {
      // tudo bem, só não vai lembrar
    }
    if (this.mestre) this.mestre.gain.setTargetAtTime(this.ganho, this.ctx.currentTime, 0.05);
  }

  // ---------- trilhas ----------

  tocarTrilha(nome) {
    this.trilhaPedida = nome;
    if (!this.ctx || this.trilha?.nome === nome) return;
    this.trilha?.parar();
    this.trilha = null;
    if (nome === 'musica') this.trilha = this.musica();
    else if (nome === 'estadio') this.trilha = this.estadio();
  }

  // Liga uma trilha: entra devagar e, ao parar, sai devagar.
  novaSaida(volume) {
    const saida = this.ctx.createGain();
    saida.gain.value = 0;
    saida.gain.setTargetAtTime(volume, this.ctx.currentTime, 0.6);
    saida.connect(this.mestre);
    return saida;
  }

  desligar(saida, extras = () => {}) {
    const t = this.ctx.currentTime;
    saida.gain.cancelScheduledValues(t);
    saida.gain.setTargetAtTime(0, t, 0.4);
    setTimeout(() => {
      extras();
      saida.disconnect();
    }, 2500);
  }

  // Música das telas de escolha, no estilo escolhido na engrenagem (calma, média ou animada).
  // As notas são agendadas um pouquinho à frente (assim não "engasga" se a tela ficar ocupada).
  musica(estilo = this.estiloMusica) {
    const m = MUSICAS[estilo] ?? MUSICAS.calma;
    const ctx = this.ctx;
    const saida = this.novaSaida(m.volume);
    const filtro = ctx.createBiquadFilter();
    filtro.type = 'lowpass';
    filtro.frequency.value = m.filtro;
    filtro.connect(saida);
    // Eco leve, para ficar macio.
    const eco = ctx.createDelay();
    eco.delayTime.value = (60 / m.bpm) * 0.75;
    const volta = ctx.createGain();
    volta.gain.value = m.eco;
    filtro.connect(eco).connect(volta).connect(eco);
    volta.connect(saida);
    // A bateria vai direto (sem eco), para ficar seca e marcada.
    const seco = ctx.createGain();
    seco.gain.value = 1;
    seco.connect(saida);

    const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
    const tempo = 60 / m.bpm; // segundos por tempo
    let proximo = ctx.currentTime + 0.1;
    let passo = 0; // cada passo é meio tempo (colcheia); 8 passos = 1 compasso
    let nota = 3;

    const tocarNota = (freq, quando, dur, vol, tipo, destino = filtro) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = tipo;
      o.frequency.value = freq;
      g.gain.setValueAtTime(0, quando);
      g.gain.linearRampToValueAtTime(vol, quando + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, quando + dur);
      o.connect(g).connect(destino);
      o.start(quando);
      o.stop(quando + dur + 0.05);
    };
    const bumbo = (quando) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.setValueAtTime(130, quando);
      o.frequency.exponentialRampToValueAtTime(45, quando + 0.12);
      g.gain.setValueAtTime(0.5, quando);
      g.gain.exponentialRampToValueAtTime(0.0001, quando + 0.22);
      o.connect(g).connect(seco);
      o.start(quando);
      o.stop(quando + 0.25);
    };
    // Chiado curtinho (chocalho, palmas), feito com o ruído guardado.
    const chiado = (quando, dur, vol, freq) => {
      const f = ctx.createBufferSource();
      f.buffer = this.ruido;
      const passa = ctx.createBiquadFilter();
      passa.type = 'highpass';
      passa.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.setValueAtTime(vol, quando);
      g.gain.exponentialRampToValueAtTime(0.0001, quando + dur);
      f.connect(passa).connect(g).connect(seco);
      f.start(quando, Math.random() * 3, dur + 0.05);
    };

    const agendar = () => {
      while (proximo < Math.max(ctx.currentTime + 0.5, this.agendarAte ?? 0)) {
        const acorde = m.acordes[Math.floor(passo / 8) % m.acordes.length];
        const noCompasso = passo % 8;
        // Acordes de fundo, um por compasso.
        if (noCompasso === 0) acorde.forEach((n, k) => tocarNota(hz(n), proximo, tempo * 4.2, k === 0 ? (m.baixo ? 0.03 : 0.1) : 0.045, 'sine'));
        // Baixo: na média anda nos tempos 1 e 3; na animada pula de oitava a cada tempo.
        if (m.baixo) {
          if (m.baixoPulando && noCompasso % 2 === 0) tocarNota(hz(acorde[0] - 12 + (noCompasso % 4 === 2 ? 12 : 0)), proximo, tempo * 0.9, 0.16, 'triangle');
          else if (!m.baixoPulando && noCompasso % 4 === 0) tocarNota(hz(acorde[0] - 12), proximo, tempo * 1.8, 0.18, 'triangle');
          else if (!m.baixoPulando && noCompasso === 7) tocarNota(hz(acorde[0] - 10), proximo, tempo * 0.5, 0.12, 'triangle');
        }
        // Melodia
        if (m.arpejo) {
          // Arpejo de marimba: sobe e desce pelas notas do acorde.
          const ordem = [1, 2, 3, 2, 1, 2, 3, 2];
          if (Math.random() < 0.9) tocarNota(hz(acorde[ordem[noCompasso]] + 12), proximo, tempo * 0.7, 0.06, 'sine');
          if (noCompasso === 4 && Math.random() < 0.6) {
            nota = Math.max(0, Math.min(m.escala.length - 1, nota + [-2, -1, 1, 2][Math.floor(Math.random() * 4)]));
            tocarNota(hz(m.escala[nota]), proximo, tempo * 2, 0.06, 'triangle');
          }
        } else if (m.melodiaRapida) {
          // Melodia de festa: frases curtinhas que se repetem, com notas do acorde e da escala.
          const frase = [0, 1, 2, 1, 3, 2, 1, -1];
          const n = frase[noCompasso];
          if (n >= 0) {
            const alvo = Math.floor(passo / 16) % 2 === 0 ? acorde[(n % 3) + 1] + 12 : m.escala[(n + nota) % m.escala.length];
            tocarNota(hz(alvo), proximo, tempo * 0.45, 0.05, 'square');
          }
          if (noCompasso === 7) nota = (nota + 2) % 4;
        } else if (passo % 2 === 0 || Math.random() < 0.3) {
          // Caixinha de música: anda pela escala aos pulinhos; às vezes descansa.
          if (Math.random() < 0.85) {
            nota = Math.max(0, Math.min(m.escala.length - 1, nota + [-2, -1, 1, 2][Math.floor(Math.random() * 4)]));
            tocarNota(hz(m.escala[nota]), proximo, tempo * 1.6, 0.07, 'triangle');
          }
        }
        // Percussão
        if (m.chocalho) chiado(proximo + (noCompasso % 2 ? tempo * 0.04 : 0), 0.05, noCompasso % 2 ? 0.06 : 0.035, 7000);
        if (m.bateria) {
          if (noCompasso % 2 === 0) bumbo(proximo);
          if (noCompasso === 2 || noCompasso === 6) chiado(proximo, 0.14, 0.22, 1500); // palmas
        }
        proximo += tempo / 2;
        passo++;
      }
    };
    agendar();
    const relogio = setInterval(agendar, 120);
    return { nome: 'musica', saida, parar: () => this.desligar(saida, () => clearInterval(relogio)) };
  }

  // Murmúrio de estádio: ruído em várias faixas de "voz", cada uma subindo e descendo sozinha.
  estadio() {
    const ctx = this.ctx;
    const saida = this.novaSaida(0.5);
    this.torcida = ctx.createGain(); // o gol e o "perigo" mexem neste volume
    this.torcida.gain.value = 1;
    this.torcida.connect(saida);
    const fontes = [];
    const faixas = [
      { f: 180, q: 0.7, v: 0.5 }, // ronco grave da arquibancada
      { f: 420, q: 1.4, v: 0.35 },
      { f: 750, q: 1.8, v: 0.25 }, // "vozes"
      { f: 1150, q: 2.2, v: 0.15 },
      { f: 2400, q: 1.2, v: 0.05 },
    ];
    for (const faixa of faixas) {
      const fonte = ctx.createBufferSource();
      fonte.buffer = this.ruido;
      fonte.loop = true;
      fonte.playbackRate.value = 0.9 + Math.random() * 0.2;
      const filtro = ctx.createBiquadFilter();
      filtro.type = 'bandpass';
      filtro.frequency.value = faixa.f;
      filtro.Q.value = faixa.q;
      const g = ctx.createGain();
      g.gain.value = faixa.v;
      // Onda lenta no volume: a torcida "respira".
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.08 + Math.random() * 0.25;
      const lfoG = ctx.createGain();
      lfoG.gain.value = faixa.v * 0.45;
      lfo.connect(lfoG).connect(g.gain);
      fonte.connect(filtro).connect(g).connect(this.torcida);
      fonte.start(ctx.currentTime + Math.random());
      lfo.start();
      fontes.push(fonte, lfo);
    }
    return {
      nome: 'estadio',
      saida,
      parar: () => {
        this.torcida = null;
        this.desligar(saida, () => fontes.forEach((f) => f.stop()));
      },
    };
  }

  // ---------- efeitos ----------

  // Apito do juiz: som agudo com o "trinado" da bolinha dentro do apito.
  // tipo: 'curto' (falta), 'forte' (cartão, pênalti), 'inicio', 'intervalo' (dois longos), 'fim' (três).
  apito(tipo = 'curto') {
    if (!this.pronto) return;
    const PADROES = {
      curto: [[0, 0.28]],
      forte: [[0, 0.75]],
      inicio: [[0, 0.9]],
      intervalo: [
        [0, 0.6],
        [0.8, 0.6],
      ],
      fim: [
        [0, 0.45],
        [0.6, 0.45],
        [1.2, 1.1],
      ],
    };
    const t0 = this.ctx.currentTime + 0.02;
    for (const [atraso, dur] of PADROES[tipo] ?? PADROES.curto) this.umApito(t0 + atraso, dur);
  }

  umApito(t, dur) {
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.value = 2900;
    const trinado = ctx.createOscillator();
    trinado.frequency.value = 34;
    const trinadoG = ctx.createGain();
    trinadoG.gain.value = 180;
    trinado.connect(trinadoG).connect(o.frequency);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.22, t + 0.03);
    g.gain.setValueAtTime(0.22, t + dur - 0.06);
    g.gain.linearRampToValueAtTime(0, t + dur);
    // Um pouco de sopro (ruído agudo) junto.
    const sopro = ctx.createBufferSource();
    sopro.buffer = this.ruido;
    const filtro = ctx.createBiquadFilter();
    filtro.type = 'highpass';
    filtro.frequency.value = 3000;
    const gs = ctx.createGain();
    gs.gain.value = 0.15;
    sopro.connect(filtro).connect(gs).connect(g);
    o.connect(g).connect(this.mestre);
    o.start(t);
    trinado.start(t);
    sopro.start(t, Math.random());
    for (const n of [o, trinado, sopro]) n.stop(t + dur + 0.05);
  }

  // Gol: o som próprio do grito de gol da arquibancada, por cima da torcida de fundo (que continua tocando).
  // É feito de muitas "vozes" gritando "ôôô" juntas (cada uma num tom diferente) + o estrondo da arquibancada.
  gol() {
    if (!this.pronto) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const dur = 5.5;
    const saida = ctx.createGain();
    saida.gain.setValueAtTime(0, t);
    saida.gain.linearRampToValueAtTime(2.4, t + 0.35);
    saida.gain.setValueAtTime(2.4, t + 2.6);
    saida.gain.linearRampToValueAtTime(0, t + dur);
    saida.connect(this.mestre);
    const nos = [];

    // Vozes: osciladores "rasgados", com a vogal ô (dois filtros de formante).
    const vogal = ctx.createGain();
    vogal.gain.value = 0.06;
    for (const [f, q, v] of [
      [480, 4, 1],
      [880, 5, 0.6],
      [2500, 3, 0.15],
    ]) {
      const filtro = ctx.createBiquadFilter();
      filtro.type = 'bandpass';
      filtro.frequency.value = f;
      filtro.Q.value = q;
      const g = ctx.createGain();
      g.gain.value = v;
      vogal.connect(filtro).connect(g).connect(saida);
    }
    for (let k = 0; k < 28; k++) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      const base = 150 + Math.random() * 260; // vozes graves e agudas misturadas
      o.frequency.setValueAtTime(base * 0.85, t);
      o.frequency.linearRampToValueAtTime(base, t + 0.4); // o grito "sobe" no começo
      o.frequency.linearRampToValueAtTime(base * 0.92, t + dur);
      // Cada voz treme um pouquinho, do seu jeito.
      const vib = ctx.createOscillator();
      vib.frequency.value = 4 + Math.random() * 3;
      const vibG = ctx.createGain();
      vibG.gain.value = base * 0.02;
      vib.connect(vibG).connect(o.frequency);
      const g = ctx.createGain();
      const entra = t + Math.random() * 0.25;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.5 + Math.random() * 0.5, entra + 0.2);
      o.connect(g).connect(vogal);
      o.start(t);
      vib.start(t);
      nos.push(o, vib);
    }

    // Estrondo: ruído largo da arquibancada inteira.
    const estrondo = ctx.createBufferSource();
    estrondo.buffer = this.ruido;
    estrondo.loop = true;
    const fe = ctx.createBiquadFilter();
    fe.type = 'bandpass';
    fe.frequency.setValueAtTime(500, t);
    fe.frequency.linearRampToValueAtTime(1100, t + 0.5);
    fe.Q.value = 0.6;
    const ge = ctx.createGain();
    ge.gain.value = 0.5;
    estrondo.connect(fe).connect(ge).connect(saida);
    estrondo.start(t);
    nos.push(estrondo);

    // Palmas espalhadas no fim da comemoração.
    for (let k = 0; k < 40; k++) {
      const q = t + 1.2 + Math.random() * 3.5;
      const palma = ctx.createBufferSource();
      palma.buffer = this.ruido;
      const fp = ctx.createBiquadFilter();
      fp.type = 'bandpass';
      fp.frequency.value = 1200 + Math.random() * 1500;
      fp.Q.value = 1.5;
      const gp = ctx.createGain();
      gp.gain.setValueAtTime(0.25, q);
      gp.gain.exponentialRampToValueAtTime(0.001, q + 0.06);
      palma.connect(fp).connect(gp).connect(saida);
      palma.start(q, Math.random() * 3, 0.08);
    }

    nos.forEach((n) => n.stop(t + dur + 0.1));
    setTimeout(() => saida.disconnect(), (dur + 0.5) * 1000);
  }

  // Ataque perigoso: a torcida se anima um pouquinho ("uuuh").
  perigo() {
    if (!this.pronto || !this.torcida) return;
    const t = this.ctx.currentTime;
    this.torcida.gain.cancelScheduledValues(t);
    this.torcida.gain.setTargetAtTime(1.7, t, 0.25);
    this.torcida.gain.setTargetAtTime(1, t + 1.2, 0.6);
  }

  criarRuido(segundos) {
    const ctx = this.ctx;
    const buf = ctx.createBuffer(1, ctx.sampleRate * segundos, ctx.sampleRate);
    const d = buf.getChannelData(0);
    // Ruído "rosado" (mais natural que o chiado branco).
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < d.length; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + w * 0.099046;
      b1 = 0.963 * b1 + w * 0.2965164;
      b2 = 0.57 * b2 + w * 1.0526913;
      d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.18;
    }
    return buf;
  }
}

export const som = new Maestro();

// O som "acorda" no primeiro toque ou tecla (exigência do navegador).
// E uma engrenagem pequena e discreta no canto abre a janelinha de configurações (CenaConfig).
export function ligarSom(abrirConfig) {
  const acordar = () => som.acordar();
  window.addEventListener('pointerdown', acordar, true);
  window.addEventListener('keydown', acordar, true);
  window.addEventListener('touchend', acordar, true);
  // Tela bloqueada, app minimizado ou outra aba: silêncio. Voltou: o som volta.
  document.addEventListener('visibilitychange', () => som.esconder(document.visibilityState === 'hidden'));
  window.addEventListener('pagehide', () => som.esconder(true));
  window.addEventListener('pageshow', () => som.esconder(document.visibilityState === 'hidden'));

  const b = document.createElement('button');
  b.id = 'engrenagem';
  b.type = 'button';
  b.setAttribute('aria-label', 'Configurações');
  b.textContent = '⚙';
  Object.assign(b.style, {
    position: 'fixed',
    top: '6px',
    right: '6px',
    width: '30px',
    height: '30px',
    borderRadius: '50%',
    border: '1px solid rgba(255,255,255,0.3)',
    background: 'rgba(11,16,38,0.55)',
    color: 'rgba(255,255,255,0.75)',
    fontSize: '18px',
    lineHeight: '1',
    padding: '0',
    cursor: 'pointer',
    zIndex: '10',
  });
  b.addEventListener('click', () => {
    som.acordar();
    abrirConfig();
  });
  document.body.appendChild(b);
}
