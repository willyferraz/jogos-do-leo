// Regras do SUAV. Tudo aqui é "puro": recebe o estado e um sorteador, muda o estado e devolve
// o que aconteceu. Nada de tela aqui, assim dá para testar com `npm test`.
import {
  AREAS, LISTA_AREAS, TIPOS_EVENTO, LOCAIS, LUGARES_EXTERNOS, SOLICITANTES, TEMAS, PRECO_NIVEL, BONUS_NIVEL,
  PRIMEIROS_NOMES, SOBRENOMES, INCIDENTES, ELOGIOS, CARGOS, DIAS_POR_MES,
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

// Cria um técnico com uma área forte e as outras mais fracas. nivel: 1 (júnior) a 3 (sênior).
export function criarTecnico(estado, sorteio, nivel = 1) {
  const forte = sorteio.escolher(LISTA_AREAS);
  const habilidades = {};
  for (const a of LISTA_AREAS) {
    habilidades[a] = a === forte ? sorteio.inteiro(3 + nivel, 4 + nivel * 2) : sorteio.inteiro(1, 1 + nivel);
  }
  const total = Object.values(habilidades).reduce((x, y) => x + y, 0);
  return {
    id: novoId(estado, 't'),
    nome: `${sorteio.escolher(PRIMEIROS_NOMES)} ${sorteio.escolher(SOBRENOMES)}`,
    habilidades,
    xp: Object.fromEntries(LISTA_AREAS.map((a) => [a, 0])),
    energia: 100,
    moral: 70,
    salario: 1600 + total * 150,
    treinandoAte: null, // dia em que volta do curso
    eventos: 0,
  };
}

export function melhorArea(tecnico) {
  return LISTA_AREAS.reduce((m, a) => (tecnico.habilidades[a] > tecnico.habilidades[m] ? a : m), LISTA_AREAS[0]);
}

// ---------- Estado inicial ----------
export function novoJogo(sorteio, nomeGestor = 'Você') {
  const estado = {
    versao: 1,
    gestor: nomeGestor,
    dia: 1,
    verba: 12000,
    reputacao: 10,
    equipe: [],
    candidatos: [],
    equipamentos: Object.fromEntries(LISTA_AREAS.map((a) => [a, 1])),
    pedidos: [], // eventos que pediram e ainda não foram aceitos
    agenda: [], // eventos aceitos
    historico: [], // eventos que já aconteceram
    noticias: [],
    fim: null,
    contador: 0,
  };
  // Equipe inicial: dois técnicos, um de som e um de câmeras/transmissão.
  for (let i = 0; i < 2; i++) estado.equipe.push(criarTecnico(estado, sorteio, 1));
  estado.equipe[0].habilidades.som = Math.max(estado.equipe[0].habilidades.som, 5);
  estado.equipe[1].habilidades.transmissao = Math.max(estado.equipe[1].habilidades.transmissao, 4);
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
  noticia(estado, `Você recusou "${p.titulo}". O ${p.solicitante} torceu o nariz (-1 reputação).`);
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
  if (ev.escala.length >= max) return { ok: false, motivo: `Esse evento comporta no máximo ${max} técnicos.` };
  if (!tecnicoLivreNoDia(estado, tecnicoId, ev.dia, ev.id)) return { ok: false, motivo: 'Esse técnico já está ocupado nesse dia.' };
  ev.escala.push(tecnicoId);
  return { ok: true };
}

// ---------- Qualidade ----------
const PESOS_EQUIPE = [1, 0.6, 0.35, 0.2, 0.1];

export function coberturaArea(estado, ev, area) {
  const tecnicos = ev.escala.map((id) => estado.equipe.find((t) => t.id === id)).filter(Boolean);
  const valores = tecnicos
    .map((t) => t.habilidades[area] * (0.5 + t.energia / 200) * (0.85 + t.moral / 670))
    .sort((a, b) => b - a);
  const daEquipe = valores.reduce((soma, v, i) => soma + v * (PESOS_EQUIPE[i] ?? 0.1), 0);
  return daEquipe + BONUS_NIVEL[estado.equipamentos[area]];
}

// Quanto mais famoso o setor, mais a Casa exige (até 50% a mais).
export const exigencia = (estado) => 1 + estado.reputacao / 200;

// Previsão de 0 a 100 (sem os imprevistos). A tela usa para mostrar a barrinha antes do evento.
export function previsao(estado, ev) {
  const t = TIPOS_EVENTO[ev.tipo];
  let soma = 0, pesoTotal = 0;
  const porArea = {};
  for (const [area, demanda] of Object.entries(t.demanda)) {
    const nota = Math.min(1, coberturaArea(estado, ev, area) / (demanda * exigencia(estado)));
    porArea[area] = nota;
    soma += nota * demanda;
    pesoTotal += demanda;
  }
  let qualidade = (soma / pesoTotal) * 100;
  const faltam = Math.max(0, t.equipe[0] - ev.escala.length);
  qualidade -= faltam * 15;
  if (ev.escala.length === 0) qualidade = Math.min(qualidade, 10);
  return { qualidade: Math.round(limitar(qualidade, 0, 100)), porArea, faltam };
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
  const prev = previsao(estado, ev);
  const incidentes = [];
  for (const [area, nota] of Object.entries(prev.porArea)) {
    const chance = (1 - nota) * 0.9 + (estado.equipamentos[area] === 1 ? 0.06 : 0.02);
    if (sorteio.chance(chance)) incidentes.push({ area, texto: sorteio.escolher(INCIDENTES[area]) });
  }
  const qualidade = Math.round(limitar(prev.qualidade - incidentes.length * 8 + sorteio.inteiro(-3, 3), 0, 100));
  const c = conceito(qualidade);
  const deltaRep = { otimo: t.premio, bom: Math.ceil(t.premio / 2), medio: 0, ruim: -t.premio }[c.classe];
  estado.reputacao = limitar(estado.reputacao + deltaRep, 0, 100);

  const evolucoes = [];
  for (const id of ev.escala) {
    const tec = estado.equipe.find((x) => x.id === id);
    if (!tec) continue;
    tec.energia = limitar(tec.energia - t.cansaco, 0, 100);
    tec.moral = limitar(tec.moral + (c.classe === 'otimo' ? 6 : c.classe === 'bom' ? 2 : c.classe === 'ruim' ? -8 : -2), 0, 100);
    tec.eventos++;
    for (const area of Object.keys(t.demanda)) {
      tec.xp[area] += t.demanda[area];
      const precisa = 20 + tec.habilidades[area] * 10;
      if (tec.xp[area] >= precisa && tec.habilidades[area] < 10) {
        tec.xp[area] -= precisa;
        tec.habilidades[area]++;
        evolucoes.push(`${tec.nome} melhorou em ${AREAS[area].nome} (agora ${tec.habilidades[area]}).`);
      }
    }
  }
  const elogio = c.classe === 'otimo' ? sorteio.escolher(ELOGIOS) : null;
  const resultado = { id: ev.id, titulo: ev.titulo, tipo: ev.tipo, sala: ev.sala, dia: ev.dia, qualidade, conceito: c, deltaRep, incidentes, evolucoes, elogio, escala: [...ev.escala] };
  estado.historico.unshift(resultado);
  estado.historico.length = Math.min(estado.historico.length, 60);
  return resultado;
}

// ---------- Gestão ----------
export function contratar(estado, candidatoId) {
  const i = estado.candidatos.findIndex((c) => c.id === candidatoId);
  if (i < 0) return { ok: false, motivo: 'Candidato não encontrado.' };
  if (estado.equipe.length >= 10) return { ok: false, motivo: 'A sala técnica não cabe mais ninguém.' };
  const [c] = estado.candidatos.splice(i, 1);
  estado.equipe.push(c);
  noticia(estado, `${c.nome} entrou para a equipe. Já ganhou um crachá e uma caneca.`);
  return { ok: true };
}

export function dispensar(estado, tecnicoId) {
  const i = estado.equipe.findIndex((t) => t.id === tecnicoId);
  if (i < 0) return { ok: false, motivo: 'Técnico não encontrado.' };
  if (estado.equipe.length <= 1) return { ok: false, motivo: 'Sem ninguém não dá, né?' };
  const [t] = estado.equipe.splice(i, 1);
  for (const ev of estado.agenda) ev.escala = ev.escala.filter((x) => x !== tecnicoId);
  for (const o of estado.equipe) o.moral = limitar(o.moral - 5, 0, 100);
  noticia(estado, `${t.nome} foi dispensado. O clima na sala técnica pesou um pouco.`);
  return { ok: true };
}

export const CUSTO_CURSO = 1200;
export const DIAS_CURSO = 3;

export function treinar(estado, tecnicoId, area) {
  const t = estado.equipe.find((x) => x.id === tecnicoId);
  if (!t) return { ok: false, motivo: 'Técnico não encontrado.' };
  if (t.treinandoAte && estado.dia < t.treinandoAte) return { ok: false, motivo: 'Já está em um curso.' };
  if (t.habilidades[area] >= 10) return { ok: false, motivo: 'Já está no máximo nessa área.' };
  if (estado.verba < CUSTO_CURSO) return { ok: false, motivo: 'Falta verba para o curso.' };
  estado.verba -= CUSTO_CURSO;
  t.treinandoAte = estado.dia + DIAS_CURSO;
  t.cursoArea = area;
  for (const ev of estado.agenda) if (ev.dia < t.treinandoAte) ev.escala = ev.escala.filter((x) => x !== tecnicoId);
  noticia(estado, `${t.nome} foi fazer um curso de ${AREAS[area].nome} (volta em ${DIAS_CURSO} dias).`);
  return { ok: true };
}

export function precoMelhoria(estado, area) {
  const n = estado.equipamentos[area];
  return n >= PRECO_NIVEL.length ? null : PRECO_NIVEL[n];
}

export function melhorarEquipamento(estado, area) {
  const preco = precoMelhoria(estado, area);
  if (preco == null) return { ok: false, motivo: 'Já é o melhor equipamento.' };
  if (estado.verba < preco) return { ok: false, motivo: 'Falta verba.' };
  estado.verba -= preco;
  estado.equipamentos[area]++;
  noticia(estado, `Chegou equipamento novo de ${AREAS[area].nome}! Depois de só três meses de licitação.`);
  return { ok: true };
}

export function folhaMensal(estado) {
  return estado.equipe.reduce((s, t) => s + t.salario, 0);
}

export function repasseMensal(reputacao) {
  return 8000 + reputacao * 110;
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
      t.habilidades[t.cursoArea] = Math.min(10, t.habilidades[t.cursoArea] + 2);
      relatorio.avisos.push(`${t.nome} voltou do curso: ${AREAS[t.cursoArea].nome} agora é ${t.habilidades[t.cursoArea]}.`);
      t.treinandoAte = null;
      t.cursoArea = null;
    }
  }

  // Virada de mês: repasse da Casa e pagamento da equipe.
  if (mesDoDia(estado.dia) !== mesDoDia(hoje)) {
    const repasse = repasseMensal(estado.reputacao);
    const folha = folhaMensal(estado);
    estado.verba += repasse - folha;
    // A Mesa Diretora sempre quer mais: a reputação esfria um pouco todo mês.
    estado.reputacao = limitar(estado.reputacao - 3, 0, 100);
    relatorio.mes = { repasse, folha };
    estado.candidatos = sortearCandidatos(estado, sorteio);
    if (estado.verba < 0) {
      estado.mesesNoVermelho = (estado.mesesNoVermelho ?? 0) + 1;
      relatorio.avisos.push('O setor fechou o mês no vermelho! Mais um mês assim e a Mesa Diretora troca a chefia.');
    } else estado.mesesNoVermelho = 0;
  }

  // Novos pedidos (mais reputação, mais gente pedindo).
  const chance = 0.55 + estado.reputacao / 250;
  if (sorteio.chance(chance)) gerarPedido(estado, sorteio);
  if (sorteio.chance(chance / 3)) gerarPedido(estado, sorteio);

  // Fim de jogo.
  if (estado.reputacao <= 0) estado.fim = { tipo: 'derrota', texto: 'A reputação do SUAV chegou a zero. A Mesa Diretora nomeou outra pessoa para a chefia.' };
  else if ((estado.mesesNoVermelho ?? 0) >= 2) estado.fim = { tipo: 'derrota', texto: 'Dois meses seguidos no vermelho. A Diretoria-Geral assumiu o setor.' };
  else if (mesDoDia(estado.dia) >= 10) estado.fim = { tipo: 'vitoria', texto: `Fim da sessão legislativa! Você terminou o ano como "${cargoAtual(estado.reputacao)}".` };
  if (estado.fim) relatorio.fim = estado.fim;

  for (const a of relatorio.avisos) noticia(estado, a);
  return relatorio;
}
