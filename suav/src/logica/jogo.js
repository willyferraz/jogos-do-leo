// Regras do SUAV. Tudo aqui é "puro": recebe o estado e um sorteador, muda o estado e devolve
// o que aconteceu. Nada de tela aqui, assim dá para testar com `npm test`.
import {
  ATRIBUTOS, LISTA_ATRIBUTOS, TECNICOS, TIPOS_EVENTO, LOCAIS, LUGARES_EXTERNOS, SOLICITANTES, TEMAS,
  EQUIPAMENTOS, NOME_EQUIPAMENTO, PRECO_NIVEL, BONUS_NIVEL, PRIMEIROS_NOMES, SOBRENOMES, INCIDENTES, ATRASOS,
  ESQUECIMENTOS, CONSERTOS, ELOGIOS, CARGOS, DIAS_POR_MES,
} from './dados.js';

// ---------- Sorteio (com semente, para os testes repetirem o mesmo jogo) ----------
export function criarSorteio(semente = Date.now()) {
  let s = semente >>> 0;
  const proximo = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    numero: proximo,
    inteiro: (min, max) => min + Math.floor(proximo() * (max - min + 1)),
    escolher: (lista) => lista[Math.floor(proximo() * lista.length)],
    chance: (p) => proximo() < p,
  };
}

const limitar = (v, min, max) => Math.max(min, Math.min(max, v));

// ---------- Técnicos ----------
function novoId(estado, prefixo) {
  estado.contador = (estado.contador ?? 0) + 1;
  return `${prefixo}${estado.contador}`;
}

// Cria um servidor com os 8 atributos (1 a 10). Ele tem um ponto forte técnico (Áudio, Vídeo,
// Reparo ou Projetos); os atributos de jeito (Foco, Relacionamento, Organização, Pontualidade)
// são sorteados. nivel: 1 (júnior) a 3 (sênior).
export function criarTecnico(estado, sorteio, nivel = 1) {
  const forte = sorteio.escolher(TECNICOS);
  const atributos = {};
  for (const a of LISTA_ATRIBUTOS) {
    if (TECNICOS.includes(a)) atributos[a] = a === forte ? sorteio.inteiro(3 + nivel, 4 + nivel * 2) : sorteio.inteiro(1, 2 + nivel);
    else atributos[a] = sorteio.inteiro(2 + nivel, 6 + nivel);
  }
  // Áudio e Vídeo são o pão com manteiga do setor: ninguém chega sem saber um pouquinho.
  atributos.audio = Math.max(atributos.audio, 2);
  atributos.video = Math.max(atributos.video, 2);
  const tecnico = TECNICOS.reduce((x, a) => x + atributos[a], 0);
  const jeito = LISTA_ATRIBUTOS.filter((a) => !TECNICOS.includes(a)).reduce((x, a) => x + atributos[a], 0);
  return {
    id: novoId(estado, 't'),
    nome: `${sorteio.escolher(PRIMEIROS_NOMES)} ${sorteio.escolher(SOBRENOMES)}`,
    atributos,
    xp: Object.fromEntries(LISTA_ATRIBUTOS.map((a) => [a, 0])),
    energia: 100,
    moral: 70,
    custo: Math.round((tecnico * 2.2 + jeito * 1.2) / 5) * 5, // em ⭐ Reconhecimento, para trazer ao setor
    treinandoAte: null, // dia em que volta do curso
    eventos: 0,
  };
}

export function melhorArea(tecnico) {
  return TECNICOS.reduce((m, a) => (tecnico.atributos[a] > tecnico.atributos[m] ? a : m), TECNICOS[0]);
}

// ---------- Estado inicial ----------
export function novoJogo(sorteio, nomeGestor = 'Você') {
  const estado = {
    versao: 3,
    gestor: nomeGestor,
    dia: 1,
    reconhecimento: 60, // ⭐ a moeda do jogo: vem do trabalho bem feito
    reputacao: 10,
    equipe: [],
    candidatos: [],
    equipamentos: Object.fromEntries(Object.keys(EQUIPAMENTOS).map((a) => [a, 1])),
    pedidos: [], // eventos que pediram e ainda não foram aceitos
    agenda: [], // eventos aceitos
    historico: [], // eventos que já aconteceram
    noticias: [],
    fim: null,
    contador: 0,
  };
  // Equipe inicial: dois técnicos, um de som e um de câmeras/transmissão.
  for (let i = 0; i < 2; i++) estado.equipe.push(criarTecnico(estado, sorteio, 1));
  estado.equipe[0].atributos.audio = Math.max(estado.equipe[0].atributos.audio, 5);
  estado.equipe[1].atributos.video = Math.max(estado.equipe[1].atributos.video, 5);
  estado.candidatos = sortearCandidatos(estado, sorteio);
  for (let i = 0; i < 2; i++) gerarPedido(estado, sorteio);
  noticia(estado, `Bem-vindo ao SUAV! A Mesa Diretora espera um ano sem microfonia. Boa sorte.`);
  return estado;
}

export function sortearCandidatos(estado, sorteio) {
  return [1, 1, 2].map((n) => criarTecnico(estado, sorteio, estado.reputacao >= 40 && sorteio.chance(0.5) ? n + 1 : n));
}

function noticia(estado, texto) {
  estado.noticias.unshift({ dia: estado.dia, texto });
  estado.noticias.length = Math.min(estado.noticias.length, 40);
}

// ---------- Calendário ----------
export const mesDoDia = (dia) => Math.floor((dia - 1) / DIAS_POR_MES); // 0, 1, 2...
export const diaDaSemana = (dia) => (dia - 1) % 5; // 0 = segunda

export function cargoAtual(reputacao) {
  return CARGOS.filter(([min]) => reputacao >= min).at(-1)[1];
}

// ---------- Pedidos ----------
export function tiposDisponiveis(reputacao) {
  return Object.entries(TIPOS_EVENTO).filter(([, t]) => reputacao >= t.repMin).map(([id]) => id);
}

export function gerarPedido(estado, sorteio) {
  const tipos = tiposDisponiveis(estado.reputacao);
  const pesos = tipos.map((id) => TIPOS_EVENTO[id].peso);
  let r = sorteio.numero() * pesos.reduce((a, b) => a + b, 0);
  let tipo = tipos[0];
  for (let i = 0; i < tipos.length; i++) {
    r -= pesos[i];
    if (r < 0) { tipo = tipos[i]; break; }
  }
  const t = TIPOS_EVENTO[tipo];
  // Procura um dia em que o local ainda tenha vaga (contando a agenda e os outros pedidos).
  let dia = null, sala = null;
  for (const d of [2, 3, 4, 5, 6, 7].map((x) => estado.dia + x).sort(() => sorteio.numero() - 0.5)) {
    sala = salaLivre(estado, t.local, d);
    if (sala) { dia = d; break; }
  }
  if (!dia) return null;
  const pedido = {
    id: novoId(estado, 'e'),
    tipo,
    solicitante: sorteio.escolher(SOLICITANTES[tipo]),
    tema: tipo === 'plenario' ? null : sorteio.escolher(TEMAS),
    lugar: t.local === 'externo' ? sorteio.escolher(LUGARES_EXTERNOS) : null,
    dia,
    sala, // letra da sala no mapa ('p', 'a', '1' a '5') ou 'externo'
    respondaAte: estado.dia + 1, // dá para pensar até o fim do dia seguinte
    escala: [],
  };
  pedido.titulo = tituloEvento(pedido);
  estado.pedidos.push(pedido);
  return pedido;
}

// Qual sala do local está livre nesse dia? Devolve null se estiver tudo ocupado.
export function salaLivre(estado, local, dia) {
  const ocupadas = new Set([...estado.agenda, ...estado.pedidos].filter((e) => e.dia === dia).map((e) => e.sala));
  const opcoes = { plenario: ['p'], auditorio: ['a'], multiuso: ['1', '2', '3', '4', '5'] }[local];
  if (!opcoes) {
    const externos = [...estado.agenda, ...estado.pedidos].filter((e) => e.dia === dia && e.sala === 'externo').length;
    return externos < LOCAIS[local].vagas ? 'externo' : null;
  }
  return opcoes.find((o) => !ocupadas.has(o)) ?? null;
}

export function nomeLocal(ev) {
  const t = TIPOS_EVENTO[ev.tipo];
  if (t.local === 'multiuso') return `Sala Multiuso ${ev.sala}`;
  if (t.local === 'externo') return `Externo, ${ev.lugar}`;
  return LOCAIS[t.local].nome;
}

export function tituloEvento(ev) {
  const t = TIPOS_EVENTO[ev.tipo];
  if (ev.tipo === 'plenario') return t.nome;
  if (ev.tipo === 'solene') return `${t.nome} em homenagem a ${ev.tema}`;
  if (t.local === 'externo') return `${t.nome}: ${ev.tema} ${ev.lugar}`;
  return `${t.nome}: ${ev.tema}`;
}

export function aceitarPedido(estado, id) {
  const i = estado.pedidos.findIndex((p) => p.id === id);
  if (i < 0) return false;
  const [p] = estado.pedidos.splice(i, 1);
  estado.agenda.push(p);
  estado.agenda.sort((a, b) => a.dia - b.dia);
  return true;
}

export function recusarPedido(estado, id) {
  const i = estado.pedidos.findIndex((p) => p.id === id);
  if (i < 0) return false;
  const [p] = estado.pedidos.splice(i, 1);
  estado.reputacao = limitar(estado.reputacao - 1, 0, 100);
  noticia(estado, `Você recusou "${p.titulo}". Quem pediu (${p.solicitante}) torceu o nariz (-1 reputação).`);
  return true;
}

// ---------- Escala ----------
export function tecnicoLivreNoDia(estado, tecnicoId, dia, ignorarEvento = null) {
  const t = estado.equipe.find((x) => x.id === tecnicoId);
  if (!t) return false;
  if (t.treinandoAte && dia < t.treinandoAte) return false;
  return !estado.agenda.some((e) => e.dia === dia && e.id !== ignorarEvento && e.escala.includes(tecnicoId));
}

export function alternarEscala(estado, eventoId, tecnicoId) {
  const ev = estado.agenda.find((e) => e.id === eventoId);
  if (!ev) return { ok: false, motivo: 'Evento não encontrado.' };
  if (ev.escala.includes(tecnicoId)) {
    ev.escala = ev.escala.filter((x) => x !== tecnicoId);
    return { ok: true };
  }
  const [, max] = TIPOS_EVENTO[ev.tipo].equipe;
  if (ev.escala.length >= max) return { ok: false, motivo: `Esse evento comporta no máximo ${max} servidores.` };
  if (!tecnicoLivreNoDia(estado, tecnicoId, ev.dia, ev.id)) return { ok: false, motivo: 'Esse servidor já está ocupado nesse dia.' };
  ev.escala.push(tecnicoId);
  return { ok: true };
}

// ---------- Qualidade ----------
const PESOS_EQUIPE = [1, 0.6, 0.35, 0.2, 0.1];

const escalados = (estado, ev) => ev.escala.map((id) => estado.equipe.find((t) => t.id === id)).filter(Boolean);
const media = (lista, attr) => (lista.length ? lista.reduce((s, t) => s + t.atributos[attr], 0) / lista.length : 0);
const melhor = (lista, attr) => lista.reduce((m, t) => (!m || t.atributos[attr] > m.atributos[attr] ? t : m), null);

// Quanto o equipamento soma em cada área.
export function bonusEquipamento(estado, area) {
  const n = estado.equipamentos;
  if (area === 'audio') return BONUS_NIVEL[n.audio];
  if (area === 'video') return (BONUS_NIVEL[n.video] + BONUS_NIVEL[n.transmissao]) * 0.6;
  return 0; // Projetos é só cabeça
}

// atrasados: ids de quem chegou atrasado (rende metade).
export function coberturaArea(estado, ev, area, atrasados = new Set()) {
  const valores = escalados(estado, ev)
    .map((t) => t.atributos[area] * (0.5 + t.energia / 200) * (0.85 + t.moral / 670) * (atrasados.has(t.id) ? 0.5 : 1))
    .sort((a, b) => b - a);
  const daEquipe = valores.reduce((soma, v, i) => soma + v * (PESOS_EQUIPE[i] ?? 0.1), 0);
  return daEquipe + bonusEquipamento(estado, area);
}

// Quanto mais famoso o setor, mais a Casa exige (até 50% a mais).
export const exigencia = (estado) => 1 + estado.reputacao / 200;

// Chance de cada servidor chegar atrasado (Pontualidade 10 = nunca; 1 = 32%).
export const chanceAtraso = (t) => Math.max(0, (9 - t.atributos.pontualidade) * 0.04);

// Previsão de 0 a 100 (sem os imprevistos). A tela usa para mostrar a barrinha antes do evento.
export function previsao(estado, ev, atrasados) {
  const t = TIPOS_EVENTO[ev.tipo];
  let soma = 0, pesoTotal = 0;
  const porArea = {};
  for (const [area, demanda] of Object.entries(t.demanda)) {
    const nota = Math.min(1, coberturaArea(estado, ev, area, atrasados) / (demanda * exigencia(estado)));
    porArea[area] = nota;
    soma += nota * demanda;
    pesoTotal += demanda;
  }
  let qualidade = (soma / pesoTotal) * 100;
  const faltam = Math.max(0, t.equipe[0] - ev.escala.length);
  qualidade -= faltam * 15;
  if (ev.escala.length === 0) qualidade = Math.min(qualidade, 10);
  // Riscos que a tela mostra como aviso (não entram na barra).
  const equipe = escalados(estado, ev);
  const riscos = {
    atraso: equipe.length ? 1 - equipe.reduce((p, x) => p * (1 - chanceAtraso(x)), 1) : 0,
    foco: media(equipe, 'foco'),
    reparo: melhor(equipe, 'reparo')?.atributos.reparo ?? 0,
    relacionamento: melhor(equipe, 'relacionamento')?.atributos.relacionamento ?? 0,
    organizacao: media(equipe, 'organizacao'),
  };
  return { qualidade: Math.round(limitar(qualidade, 0, 100)), porArea, faltam, riscos };
}

export function conceito(q) {
  if (q >= 85) return { nome: 'Impecável', classe: 'otimo' };
  if (q >= 70) return { nome: 'Bom', classe: 'bom' };
  if (q >= 50) return { nome: 'Deu pro gasto', classe: 'medio' };
  return { nome: 'Desastre', classe: 'ruim' };
}

// ---------- Realizar evento ----------
export function realizarEvento(estado, ev, sorteio) {
  const t = TIPOS_EVENTO[ev.tipo];
  const equipe = escalados(estado, ev);
  const incidentes = [];
  const primeiro = (n) => n.split(' ')[0];

  // ⏰ Pontualidade: quem atrasa rende metade.
  const atrasados = new Set();
  for (const s of equipe) {
    if (sorteio.chance(chanceAtraso(s))) {
      atrasados.add(s.id);
      incidentes.push({ area: 'pontualidade', texto: sorteio.escolher(ATRASOS).replace('{nome}', primeiro(s.nome)), peso: 3 });
    }
  }
  const prev = previsao(estado, ev, atrasados);

  // 🎯 Foco: quanto mais focada a equipe, menos coisa dá errado.
  const fatorFoco = equipe.length ? 1.25 - media(equipe, 'foco') * 0.07 : 1.3;
  for (const [area, nota] of Object.entries(prev.porArea)) {
    if (area === 'projetos') {
      if (sorteio.chance((1 - nota) * 0.8)) incidentes.push({ area, texto: 'O roteiro do evento mudou três vezes e ninguém tinha planejado isso.', peso: 8 });
      continue;
    }
    let lista = area, nivel = estado.equipamentos[area];
    if (area === 'video') { // vídeo inclui câmeras, transmissão e telão
      lista = sorteio.escolher(['video', 'transmissao', 'projecao']);
      nivel = lista === 'transmissao' ? estado.equipamentos.transmissao : estado.equipamentos.video;
    }
    const chance = ((1 - nota) * 0.9 + (nivel === 1 ? 0.07 : 0.02)) * fatorFoco;
    if (sorteio.chance(chance)) incidentes.push({ area, texto: sorteio.escolher(INCIDENTES[lista]), peso: 8 });
  }

  // 🗂️ Organização: em evento externo, alguém pode esquecer equipamento.
  if (t.local === 'externo' && equipe.length && sorteio.chance(Math.max(0, (8 - media(equipe, 'organizacao')) * 0.06))) {
    incidentes.push({ area: 'organizacao', texto: sorteio.escolher(ESQUECIMENTOS), peso: 6 });
  }

  // 🔧 Reparo: o melhor de reparo da equipe pode resolver o problema na hora.
  const mecanico = melhor(equipe.filter((x) => !atrasados.has(x.id)), 'reparo');
  for (const inc of consertaveis(incidentes)) {
    if (mecanico && sorteio.chance(mecanico.atributos.reparo * 0.08)) {
      inc.consertado = sorteio.escolher(CONSERTOS).replace('{nome}', primeiro(mecanico.nome));
      inc.peso = 3;
    }
  }

  const perda = incidentes.reduce((s, i) => s + i.peso, 0);
  const qualidade = Math.round(limitar(prev.qualidade - perda + sorteio.inteiro(-3, 3), 0, 100));
  const c = conceito(qualidade);
  let deltaRep = { otimo: t.premio, bom: Math.ceil(t.premio / 2), medio: 0, ruim: -t.premio }[c.classe];
  // 🤝 Relacionamento: quem conversa bem com o gabinete segura a bronca e valoriza o acerto.
  const diplomata = melhor(equipe, 'relacionamento');
  let conversa = null;
  if (diplomata) {
    const r = diplomata.atributos.relacionamento;
    if (deltaRep < 0 && r >= 5) {
      deltaRep = Math.min(0, deltaRep + Math.floor((r - 3) / 2));
      conversa = `${primeiro(diplomata.nome)} conversou com quem pediu o evento (${ev.solicitante}) e segurou a bronca. 🤝`;
    } else if (deltaRep > 0 && r >= 8) {
      deltaRep += 1;
      conversa = `${primeiro(diplomata.nome)} fez questão de agradecer a quem pediu o evento (${ev.solicitante}). Saíram encantados. 🤝`;
    }
  }
  estado.reputacao = limitar(estado.reputacao + deltaRep, 0, 100);
  // ⭐ Reconhecimento: quanto melhor e maior o evento, mais a equipe e o gestor são reconhecidos.
  const ganho = Math.round(t.premio * 10 * { otimo: 1, bom: 0.6, medio: 0.25, ruim: 0 }[c.classe] + (deltaRep > 0 && conversa ? 5 : 0));
  estado.reconhecimento += ganho;

  const evolucoes = [];
  for (const tec of equipe) {
    // 🗂️ Organização também poupa energia.
    const gasto = Math.round(t.cansaco * (1.15 - tec.atributos.organizacao * 0.04));
    tec.energia = limitar(tec.energia - gasto, 0, 100);
    tec.moral = limitar(tec.moral + (c.classe === 'otimo' ? 6 : c.classe === 'bom' ? 2 : c.classe === 'ruim' ? -8 : -2), 0, 100);
    tec.eventos++;
    // Experiência: as áreas do evento, mais um pouquinho de Foco e de Reparo quando teve conserto.
    const ganhos = { ...t.demanda, foco: 3 };
    if (mecanico === tec && incidentes.some((i) => i.consertado)) ganhos.reparo = 8;
    for (const [attr, xp] of Object.entries(ganhos)) {
      tec.xp[attr] = (tec.xp[attr] ?? 0) + xp;
      const precisa = 20 + tec.atributos[attr] * 10;
      if (tec.xp[attr] >= precisa && tec.atributos[attr] < 10) {
        tec.xp[attr] -= precisa;
        tec.atributos[attr]++;
        evolucoes.push(`${tec.nome} melhorou em ${ATRIBUTOS[attr].nome} (agora ${tec.atributos[attr]}).`);
      }
    }
  }
  const elogio = c.classe === 'otimo' ? sorteio.escolher(ELOGIOS) : null;
  const resultado = { id: ev.id, titulo: ev.titulo, tipo: ev.tipo, sala: ev.sala, dia: ev.dia, qualidade, conceito: c, deltaRep, ganho, incidentes, evolucoes, elogio, conversa, escala: [...ev.escala] };
  estado.historico.unshift(resultado);
  estado.historico.length = Math.min(estado.historico.length, 60);
  return resultado;
}
const consertaveis = (l) => l.filter((i) => i.area !== 'pontualidade'); // atraso não tem conserto

// ---------- Gestão ----------
// Quanto maior a equipe, mais difícil convencer a Casa a ceder mais alguém (+35% por servidor além de 2).
export function custoRequisicao(estado, candidato) {
  return Math.round((candidato.custo * (1 + 0.35 * Math.max(0, estado.equipe.length - 2))) / 5) * 5;
}

// Trazer um servidor novo para o setor custa Reconhecimento (é o gestor "gastando crédito" com a Casa).
export function contratar(estado, candidatoId) {
  const i = estado.candidatos.findIndex((c) => c.id === candidatoId);
  if (i < 0) return { ok: false, motivo: 'Candidato não encontrado.' };
  if (estado.equipe.length >= 10) return { ok: false, motivo: 'A sala do setor não cabe mais ninguém.' };
  const c = estado.candidatos[i];
  const custo = custoRequisicao(estado, c);
  if (estado.reconhecimento < custo) return { ok: false, motivo: `Precisa de ⭐ ${custo} de Reconhecimento.` };
  estado.candidatos.splice(i, 1);
  estado.reconhecimento -= custo;
  estado.equipe.push(c);
  noticia(estado, `${c.nome} chegou ao setor. Já ganhou um crachá e uma caneca.`);
  return { ok: true };
}

export function dispensar(estado, tecnicoId) {
  const i = estado.equipe.findIndex((t) => t.id === tecnicoId);
  if (i < 0) return { ok: false, motivo: 'Servidor não encontrado.' };
  if (estado.equipe.length <= 1) return { ok: false, motivo: 'Sem ninguém não dá, né?' };
  const [t] = estado.equipe.splice(i, 1);
  for (const ev of estado.agenda) ev.escala = ev.escala.filter((x) => x !== tecnicoId);
  for (const o of estado.equipe) o.moral = limitar(o.moral - 5, 0, 100);
  noticia(estado, `${t.nome} foi dispensado. O clima na sala técnica pesou um pouco.`);
  return { ok: true };
}

export const CUSTO_CURSO = 30; // em ⭐ Reconhecimento
export const DIAS_CURSO = 3;

export function treinar(estado, tecnicoId, area) {
  const t = estado.equipe.find((x) => x.id === tecnicoId);
  if (!t) return { ok: false, motivo: 'Servidor não encontrado.' };
  if (t.treinandoAte && estado.dia < t.treinandoAte) return { ok: false, motivo: 'Já está em um curso.' };
  if (area === 'pontualidade') return { ok: false, motivo: 'Pontualidade não se aprende em curso. 😅' };
  if (t.atributos[area] >= 10) return { ok: false, motivo: 'Já está no máximo nesse atributo.' };
  if (estado.reconhecimento < CUSTO_CURSO) return { ok: false, motivo: 'Falta Reconhecimento para o curso.' };
  estado.reconhecimento -= CUSTO_CURSO;
  t.treinandoAte = estado.dia + DIAS_CURSO;
  t.cursoArea = area;
  for (const ev of estado.agenda) if (ev.dia < t.treinandoAte) ev.escala = ev.escala.filter((x) => x !== tecnicoId);
  noticia(estado, `${t.nome} foi fazer um curso de ${ATRIBUTOS[area].nome} (volta em ${DIAS_CURSO} dias).`);
  return { ok: true };
}

export function precoMelhoria(estado, area) {
  const n = estado.equipamentos[area];
  return n >= PRECO_NIVEL.length ? null : PRECO_NIVEL[n];
}

export function melhorarEquipamento(estado, area) {
  const preco = precoMelhoria(estado, area);
  if (preco == null) return { ok: false, motivo: 'Já é o melhor equipamento.' };
  if (estado.reconhecimento < preco) return { ok: false, motivo: 'Falta Reconhecimento.' };
  estado.reconhecimento -= preco;
  estado.equipamentos[area]++;
  noticia(estado, `Chegou equipamento novo de ${NOME_EQUIPAMENTO[area].nome}! Depois de só três meses de licitação.`);
  return { ok: true };
}

// Bônus do mês: a Mesa Diretora reconhece o setor conforme a reputação.
export function bonusMensal(reputacao) {
  return Math.round(reputacao / 2);
}

// ---------- Encerrar o dia ----------
// Realiza os eventos de hoje, avança o calendário e devolve um relatório do que aconteceu.
export function encerrarDia(estado, sorteio) {
  if (estado.fim) return null;
  const hoje = estado.dia;
  const relatorio = { dia: hoje, eventos: [], avisos: [] };

  const deHoje = estado.agenda.filter((e) => e.dia === hoje);
  estado.agenda = estado.agenda.filter((e) => e.dia !== hoje);
  const ocupados = new Set(deHoje.flatMap((e) => e.escala));
  for (const ev of deHoje) relatorio.eventos.push(realizarEvento(estado, ev, sorteio));

  // Pedidos sem resposta expiram.
  for (const p of estado.pedidos.filter((p) => p.respondaAte <= hoje)) {
    estado.reputacao = limitar(estado.reputacao - 2, 0, 100);
    relatorio.avisos.push(`O pedido "${p.titulo}" ficou sem resposta (-2 reputação).`);
  }
  estado.pedidos = estado.pedidos.filter((p) => p.respondaAte > hoje);

  estado.dia++;

  // Quem não trabalhou descansa; cursos terminam.
  for (const t of estado.equipe) {
    if (!ocupados.has(t.id)) t.energia = limitar(t.energia + (diaDaSemana(hoje) === 4 ? 45 : 20), 0, 100);
    if (t.energia < 25) t.moral = limitar(t.moral - 3, 0, 100);
    if (t.treinandoAte && estado.dia >= t.treinandoAte) {
      t.atributos[t.cursoArea] = Math.min(10, t.atributos[t.cursoArea] + 2);
      relatorio.avisos.push(`${t.nome} voltou do curso: ${ATRIBUTOS[t.cursoArea].nome} agora é ${t.atributos[t.cursoArea]}.`);
      t.treinandoAte = null;
      t.cursoArea = null;
    }
  }

  // Virada de mês: bônus de reconhecimento da Mesa Diretora e currículos novos.
  if (mesDoDia(estado.dia) !== mesDoDia(hoje)) {
    const bonus = bonusMensal(estado.reputacao);
    estado.reconhecimento += bonus;
    // A Mesa Diretora sempre quer mais: a reputação esfria um pouco todo mês.
    estado.reputacao = limitar(estado.reputacao - 3, 0, 100);
    relatorio.mes = { bonus };
    estado.candidatos = sortearCandidatos(estado, sorteio);
  }

  // Novos pedidos (mais reputação, mais gente pedindo).
  const chance = 0.55 + estado.reputacao / 250;
  if (sorteio.chance(chance)) gerarPedido(estado, sorteio);
  if (sorteio.chance(chance / 3)) gerarPedido(estado, sorteio);

  // Fim de jogo.
  if (estado.reputacao <= 0) estado.fim = { tipo: 'derrota', texto: 'A reputação do SUAV chegou a zero. A Mesa Diretora nomeou outra pessoa para a chefia.' };
  else if (mesDoDia(estado.dia) >= 10) estado.fim = { tipo: 'vitoria', texto: `Fim da sessão legislativa! Você terminou o ano como "${cargoAtual(estado.reputacao)}".` };
  if (estado.fim) relatorio.fim = estado.fim;

  for (const a of relatorio.avisos) noticia(estado, a);
  return relatorio;
}
