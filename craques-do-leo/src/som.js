// "Maestro" do som: todos os sons do jogo são criados aqui mesmo, por código (Web Audio).
// Não usa arquivos de áudio: nada de licença, funciona sem internet e quase não pesa.
//
// Trilhas (uma de cada vez, com troca suave):
//   'musica'  - música calminha e baixinha nas telas de configuração;
//   'estadio' - murmúrio de torcida durante a partida.
// Efeitos: apito (falta, cartão, pênalti, início, intervalo, fim), gol (a torcida explode)
// e "perigo" (a torcida se anima num ataque).
//
// O navegador (principalmente no tablet) só deixa tocar som depois do primeiro toque na tela.
// Por isso o som "acorda" no primeiro toque ou tecla (veja ligarNoPrimeiroToque).

// Configuração (tela inicial > engrenagem): som ligado/desligado e volume de 1 a 5. Fica guardada no aparelho.
const CHAVE = 'craques-som';
export const VOLUME_MAXIMO = 5;

function lerConfig() {
  try {
    const c = JSON.parse(localStorage.getItem(CHAVE));
    if (c && typeof c.ligado === 'boolean' && c.volume >= 1 && c.volume <= VOLUME_MAXIMO) return c;
  } catch {
    // sem localStorage (janela anônima etc.): fica no padrão
  }
  return { ligado: true, volume: 3 };
}

class Maestro {
  constructor() {
    this.ctx = null;
    const c = lerConfig();
    this.ligado = c.ligado;
    this.volume = c.volume;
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
    if (this.ctx.state === 'suspended' && !ctxTeste) this.ctx.resume();
    if (this.trilhaPedida && this.trilha?.nome !== this.trilhaPedida) this.tocarTrilha(this.trilhaPedida);
  }

  get pronto() {
    return this.ctx && (this.ctx.state === 'running' || this.ctx instanceof OfflineAudioContext);
  }

  get ganho() {
    return this.ligado ? (this.volume / VOLUME_MAXIMO) ** 1.5 : 0;
  }

  configurar({ ligado = this.ligado, volume = this.volume }) {
    this.ligado = ligado;
    this.volume = Math.max(1, Math.min(VOLUME_MAXIMO, volume));
    try {
      localStorage.setItem(CHAVE, JSON.stringify({ ligado: this.ligado, volume: this.volume }));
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

  // Música suave: acordes lentos e uma melodia de caixinha de música, sempre na mesma escala alegre.
  musica() {
    const ctx = this.ctx;
    const saida = this.novaSaida(0.55);
    const filtro = ctx.createBiquadFilter();
    filtro.type = 'lowpass';
    filtro.frequency.value = 2200;
    filtro.connect(saida);
    // Eco leve, para ficar macio.
    const eco = ctx.createDelay();
    eco.delayTime.value = 0.36;
    const volta = ctx.createGain();
    volta.gain.value = 0.28;
    filtro.connect(eco).connect(volta).connect(eco);
    volta.connect(saida);

    const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
    // Dó - Lá menor - Fá - Sol (cada acorde dura um compasso).
    const ACORDES = [
      [48, 55, 60, 64],
      [45, 52, 57, 60],
      [41, 48, 53, 57],
      [43, 50, 55, 59],
    ];
    const ESCALA = [60, 62, 64, 67, 69, 72, 74, 76]; // pentatônica de dó
    const tempo = 60 / 84; // segundos por tempo
    let proximo = ctx.currentTime + 0.1;
    let passo = 0;
    let nota = 3;

    const tocarNota = (freq, quando, dur, vol, tipo) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = tipo;
      o.frequency.value = freq;
      g.gain.setValueAtTime(0, quando);
      g.gain.linearRampToValueAtTime(vol, quando + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, quando + dur);
      o.connect(g).connect(filtro);
      o.start(quando);
      o.stop(quando + dur + 0.05);
    };

    // Agenda as notas um pouquinho à frente (assim não "engasga" se a tela ficar ocupada).
    const agendar = () => {
      while (proximo < Math.max(ctx.currentTime + 0.5, this.agendarAte ?? 0)) {
        const compasso = Math.floor(passo / 8) % ACORDES.length;
        const acorde = ACORDES[compasso];
        if (passo % 8 === 0) acorde.forEach((m, k) => tocarNota(hz(m), proximo, tempo * 4.2, k === 0 ? 0.1 : 0.05, 'sine'));
        // Melodia: anda pela escala aos pulinhos; às vezes descansa.
        if (passo % 2 === 0 || Math.random() < 0.3) {
          if (Math.random() < 0.85) {
            nota = Math.max(0, Math.min(ESCALA.length - 1, nota + [-2, -1, 1, 2][Math.floor(Math.random() * 4)]));
            tocarNota(hz(ESCALA[nota]), proximo, tempo * 1.6, 0.07, 'triangle');
          }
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
