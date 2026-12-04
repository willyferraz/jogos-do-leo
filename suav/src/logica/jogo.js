// Regras do SUAV. Tudo aqui é "puro": recebe o estado e um sorteador, muda o estado e devolve
// o que aconteceu. Nada de tela aqui, assim dá para testar com `npm test`.
import {
  ATRIBUTOS, LISTA_ATRIBUTOS, TECNICOS, TIPOS_EVENTO, LOCAIS, LUGARES_EXTERNOS, SOLICITANTES, TEMAS,
  EVOLUCOES, LINHAS_POR_AREA, ESPACOS_EVOLUCAO, linhasDoEspaco, VELOCIDADE_PC_PROJETO, MAX_PROJETO, TRABALHO_NIVEL, PRIMEIROS_NOMES, SOBRENOMES, INCIDENTES, ATRASOS,
  ESQUECIMENTOS, ELOGIOS, CARGOS, INICIO, FIM, TURNOS, DIFICULDADES, RECURSOS, RECURSOS_POR_TIPO, IMPREVISTOS,
  POSTOS,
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

// Primeiro nome que ainda não está na equipe nem entre os disponíveis (para não ter dois "Nando").
function nomeLivre(estado, sorteio) {
  const usados = new Set([...(estado.equipe ?? []), ...(estado.candidatos ?? [])].map((t) => t.nome.split(' ')[0]));
  const livres = PRIMEIROS_NOMES.filter((n) => !usados.has(n));
  return sorteio.escolher(livres.length ? livres : PRIMEIROS_NOMES);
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
    nome: `${nomeLivre(estado, sorteio)} ${sorteio.escolher(SOBRENOMES)}`,
    atributos,
    xp: Object.fromEntries(LISTA_ATRIBUTOS.map((a) => [a, 0])),
    energia: 100,
    felicidade: 70, // 😊 Felicidade (0 a 100). O que aumenta ou reduz ainda vai ser decidido.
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
    versao: 8,
    gestor: nomeGestor,
    dia: 1,
    reconhecimento: 60, // ⭐ a moeda do jogo: vem do trabalho bem feito
    reputacao: 10,
    equipe: [],
    candidatos: [],
    // Nível de cada linha de evolução em cada espaço: { p: { mesa: 1, ... }, a: {...}, '1': {...}, externo: {...} }
    equipamentos: Object.fromEntries(Object.keys(ESPACOS_EVOLUCAO).map((esp) => [esp, Object.fromEntries(linhasDoEspaco(esp).map((l) => [l, 1]))])),
    projeto: null, // projeto de evolução em elaboração: { espaco, linha, nivel, total, feito }
    projetoEquipe: [[], [], []], // quem está no posto de projeto em cada turno de hoje
    fase: 'planejamento', // planejamento (escalar a equipe) ou operacao (o dia rodando)
    turno: 0, // 0 manhã, 1 tarde, 2 noite
    agenda: [], // eventos lançados para o dia (cada um com espaço e turno)
    hojeResultados: [], // o que já aconteceu nos turnos de hoje
    suporte: [[], [], []], // servidores de plantão de suporte em cada turno de hoje
    historico: [], // eventos que já aconteceram
    sem: [], // 📨 SEM, o Sistema Eletrônico de Mensagens: { id, dia, de, assunto, texto, tipo, lida }
    reprimida: 0, // eventos que a Casa queria fazer mas o setor não tinha gente
    avisos: {}, // dia do último aviso de cada tipo (para não repetir todo dia)
    fim: null,
    contador: 0,
  };
  // Equipe inicial: três servidores, um forte em áudio e um em vídeo.
  for (let i = 0; i < 3; i++) estado.equipe.push(criarTecnico(estado, sorteio, 1));
  estado.equipe[0].atributos.audio = Math.max(estado.equipe[0].atributos.audio, 5);
  estado.equipe[1].atributos.video = Math.max(estado.equipe[1].atributos.video, 5);
  estado.candidatos = sortearCandidatos(estado, sorteio);
  gerarAgenda(estado, sorteio, estado.dia);
  mensagem(estado, {
    de: 'Diretoria-Geral', tipo: 'historia', assunto: 'Bem-vindo(a) à chefia do SUAV',
    texto: `Prezado(a) ${nomeGestor},\n\nA partir de hoje você assume a chefia do SUAV, o Suporte Audiovisual da Casa. `
      + 'Herdou uma equipe de três servidores, uma mesa analógica com fader chiando, projetores de lâmpada gasta e um PC 486 que ninguém tem coragem de desligar.\n\n'
      + 'A Casa está crescendo: a cada mês teremos mais sessões, audiências, seminários e eventos externos. Seu trabalho é escalar as pessoas certas em cada evento '
      + 'e decidir onde investir o Reconhecimento que o setor conquistar: em gente nova ou em equipamento.\n\n'
      + 'Fique de olho no SEM. Toda noite chega o resumo do dia, e a Administração vai cobrar quando o setor ficar para trás.\n\nBoa sorte. A Mesa Diretora espera um ano sem microfonia.',
  });
  return estado;
}

export function sortearCandidatos(estado, sorteio) {
  estado.candidatos = [];
  for (const n of [1, 1, 2]) estado.candidatos.push(criarTecnico(estado, sorteio, estado.reputacao >= 40 && sorteio.chance(0.5) ? n + 1 : n));
  return estado.candidatos;
}

// 📨 SEM: toda mensagem que o gestor recebe (relatórios, cobranças, avisos do sistema).
export function mensagem(estado, { de, assunto, texto, tipo = 'sistema', dia = estado.dia }) {
  estado.sem ??= [];
  estado.sem.unshift({ id: novoId(estado, 'm'), dia, de, assunto, texto, tipo, lida: false });
  estado.sem.length = Math.min(estado.sem.length, 80);
}
export const naoLidas = (estado) => (estado.sem ?? []).filter((m) => !m.lida).length;
export function marcarLidas(estado) { for (const m of estado.sem ?? []) m.lida = true; }
// Aviso curto do sistema (chegou servidor, curso, projeto...).
function noticia(estado, texto) {
  mensagem(estado, { de: 'SEM · Sistema', assunto: texto.length > 60 ? `${texto.slice(0, 57)}...` : texto, texto, tipo: 'sistema' });
}

// ---------- Calendário ----------
export const dataDoDia = (dia) => new Date(INICIO + (dia - 1) * 86400000);
export const diaDaSemana = (dia) => (dataDoDia(dia).getUTCDay() + 6) % 7; // 0 = segunda, 6 = domingo
export const mesDoDia = (dia) => dataDoDia(dia).getUTCMonth();
export const fimDeSemana = (dia) => diaDaSemana(dia) >= 5;

export function cargoAtual(reputacao) {
  return CARGOS.filter(([min]) => reputacao >= min).at(-1)[1];
}

// ---------- Agenda ----------
export function tiposDisponiveis(reputacao, fds = false) {
  return Object.entries(TIPOS_EVENTO).filter(([, t]) => reputacao >= t.repMin && (!fds || t.fds)).map(([id]) => id);
}

function sortearPeso(sorteio, itens, pesos) {
  let r = sorteio.numero() * pesos.reduce((a, b) => a + b, 0);
  for (let i = 0; i < itens.length; i++) {
    r -= pesos[i];
    if (r < 0) return itens[i];
  }
  return itens.at(-1);
}

// Lança a agenda de um dia (acontece no fim do dia anterior). Dia útil: de 1 a 3 eventos, mais com
// reputação alta. Fim de semana: às vezes nenhum, às vezes um ou dois (externos, solenes, audiências).
// A Casa pede cada vez mais eventos (cresce com as semanas e com a reputação), mas a agenda só lança
// o que a equipe consegue cobrir: o resto vira demanda reprimida, e a Administração cobra crescimento.
export const semanaDoJogo = (dia) => Math.floor((dia - 1) / 7);
export function demandaDoDia(estado, sorteio, dia) {
  if (fimDeSemana(dia)) return sorteio.chance(0.45 + semanaDoJogo(dia) * 0.005) ? sorteio.inteiro(1, 2) : 0;
  return sorteio.inteiro(1, 3) + Math.floor(semanaDoJogo(dia) / 3) + Math.floor(estado.reputacao / 40);
}
// Quantos servidores podem trabalhar nesse dia (quem está em curso não conta).
export const capacidadeDoDia = (estado, dia) => estado.equipe.filter((t) => !emCurso(estado, t, dia)).length;

export function gerarAgenda(estado, sorteio, dia) {
  const fds = fimDeSemana(dia);
  const qtd = demandaDoDia(estado, sorteio, dia);
  const capacidade = capacidadeDoDia(estado, dia);
  let ocupados = estado.agenda.filter((e) => e.dia === dia).reduce((s, e) => s + TIPOS_EVENTO[e.tipo].equipe[0], 0);
  const tipos = tiposDisponiveis(estado.reputacao, fds);
  for (let i = 0; i < qtd && tipos.length; i++) {
    const tipo = sortearPeso(sorteio, tipos, tipos.map((id) => TIPOS_EVENTO[id].peso));
    const t = TIPOS_EVENTO[tipo];
    // Alguns eventos ocupam dois turnos seguidos: viram duas partes, cada uma com a sua equipe
    // (cada servidor só trabalha um turno por dia).
    const dois = sorteio.chance(t.doisTurnos ?? 0);
    // Cada parte de um evento de dois turnos precisa da sua equipe.
    if (ocupados + t.equipe[0] * (dois ? 2 : 1) > capacidade) { estado.reprimida = (estado.reprimida ?? 0) + 1; continue; }
    // Tenta o turno preferido do evento; se o espaço estiver ocupado, tenta os outros.
    const primeiro = sortearPeso(sorteio, [0, 1, 2], t.turnos);
    const ordem = [primeiro, ...[0, 1, 2].filter((x) => x !== primeiro && t.turnos[x] > 0)];
    for (let turno of ordem) {
      if (dois && turno === 2) turno = 1; // a noite não tem "depois": começa à tarde
      const sala = salaLivre(estado, t.local, dia, turno, dois ? turno + 1 : null);
      if (!sala) continue;
      const base = {
        tipo,
        solicitante: sorteio.escolher(SOLICITANTES[tipo]),
        tema: tipo === 'plenario' ? null : sorteio.escolher(TEMAS),
        lugar: t.local === 'externo' ? sorteio.escolher(LUGARES_EXTERNOS) : null,
        dia,
        sala, // letra do espaço no mapa ('p', 'a', '1' a '5') ou 'externo'
        recursos: sortearRecursos(sorteio, tipo), // o que o evento vai precisar (já se sabe no planejamento)
      };
      const grupo = novoId(estado, 'g');
      const partes = dois ? [1, 2] : [0];
      partes.forEach((parte, i) => {
        const ev = { ...base, id: novoId(estado, 'e'), turno: turno + i, parte, grupo, escala: [], postos: postosVazios(tipo) };
        ev.titulo = tituloEvento(ev);
        estado.agenda.push(ev);
      });
      ocupados += t.equipe[0] * partes.length;
      break;
    }
  }
  estado.agenda.sort((a, b) => a.dia - b.dia || a.turno - b.turno);
}

// Sorteia os recursos do evento (no máximo um de cada grupo: mídias, música).
export function sortearRecursos(sorteio, tipo) {
  const lista = Object.entries(RECURSOS_POR_TIPO[tipo] ?? {}).filter(([, chance]) => sorteio.chance(chance)).map(([id]) => id);
  const porGrupo = {};
  const final = [];
  for (const id of lista) {
    const g = RECURSOS[id].grupo;
    if (!g) { final.push(id); continue; }
    if (!porGrupo[g] || RECURSOS[id].dif > RECURSOS[porGrupo[g]].dif) porGrupo[g] = id;
  }
  return [...final, ...Object.values(porGrupo)];
}

// Qual espaço do local está livre nesse dia e turno? Devolve null se estiver tudo ocupado.
// turno2: se o evento continua no turno seguinte, o espaço precisa estar livre nos dois.
export function salaLivre(estado, local, dia, turno, turno2 = null) {
  const turnos = turno2 == null ? [turno] : [turno, turno2];
  const doTurno = (tn) => estado.agenda.filter((e) => e.dia === dia && e.turno === tn);
  const opcoes = { plenario: ['p'], auditorio: ['a'], multiuso: ['1', '2', '3', '4', '5'] }[local];
  if (!opcoes) return turnos.every((tn) => doTurno(tn).filter((e) => e.sala === 'externo').length < LOCAIS[local].vagas) ? 'externo' : null;
  return opcoes.find((o) => turnos.every((tn) => !doTurno(tn).some((e) => e.sala === o))) ?? null;
}

export function nomeLocal(ev) {
  const t = TIPOS_EVENTO[ev.tipo];
  if (t.local === 'multiuso') return `Sala Multiuso ${ev.sala}`;
  if (t.local === 'externo') return `Externo, ${ev.lugar}`;
  return LOCAIS[t.local].nome;
}

export function tituloEvento(ev) {
  const t = TIPOS_EVENTO[ev.tipo];
  if (ev.tipo === 'solene') return `${t.nome} em homenagem a ${ev.tema}`;
  const parte = ev.parte ? ` (${ev.parte}ª parte)` : '';
  if (ev.tipo === 'plenario') return t.nome + parte;
  if (t.local === 'externo') return `${t.nome}: ${ev.tema} ${ev.lugar}${parte}`;
  return `${t.nome}: ${ev.tema}${parte}`;
}

// ---------- Escala ----------
export function emCurso(estado, t, dia = estado.dia) {
  return Boolean(t.treinandoAte && dia < t.treinandoAte);
}

// O servidor pode pegar um evento (ou um plantão de suporte) nesse dia? Cada servidor trabalha só
// um turno por dia, e quem está em curso não trabalha.
export function tecnicoLivre(estado, tecnicoId, dia, ignorarEvento = null, ignorarSuporte = null, ignorarProjeto = null) {
  const t = estado.equipe.find((x) => x.id === tecnicoId);
  if (!t || emCurso(estado, t, dia)) return false;
  if (dia === estado.dia && (estado.suporte ?? []).some((lista, turno) => turno !== ignorarSuporte && lista.includes(tecnicoId))) return false;
  if (dia === estado.dia && (estado.projetoEquipe ?? []).some((lista, turno) => turno !== ignorarProjeto && lista.includes(tecnicoId))) return false;
  return !estado.agenda.some((e) => e.dia === dia && e.id !== ignorarEvento && e.escala.includes(tecnicoId));
}

// Em que turno do suporte o servidor está hoje (ou null).
export function suporteDoServidor(estado, tecnicoId) {
  const i = (estado.suporte ?? []).findIndex((lista) => lista.includes(tecnicoId));
  return i < 0 ? null : i;
}

// Coloca ou tira um servidor do plantão de suporte de um turno de hoje.
export function alternarSuporte(estado, turno, tecnicoId) {
  if (estado.fase !== 'planejamento') return { ok: false, motivo: 'O dia já começou: a escala está fechada.' };
  estado.suporte ??= [[], [], []];
  const lista = estado.suporte[turno];
  if (lista.includes(tecnicoId)) {
    estado.suporte[turno] = lista.filter((x) => x !== tecnicoId);
    return { ok: true };
  }
  if (!tecnicoLivre(estado, tecnicoId, estado.dia, null, turno)) return { ok: false, motivo: 'Esse servidor já tem um turno hoje (cada um trabalha só um turno por dia).' };
  lista.push(tecnicoId);
  return { ok: true };
}

// ---------- Projetos de evolução ----------
// Para evoluir o equipamento de um espaço: paga o recurso (⭐) e o projeto precisa ser elaborado
// no posto de projeto da sala do setor (até 2 servidores por turno; o tempo depende do atributo Projetos).
export const espacoDoEvento = (ev) => (ev.sala === 'externo' ? 'externo' : ev.sala);
export const nivelNoEspaco = (estado, espaco, linha) => estado.equipamentos?.[espaco]?.[linha] ?? 1;
export function precoProjeto(estado, espaco, linha) {
  const n = nivelNoEspaco(estado, espaco, linha);
  if (n >= EVOLUCOES[linha].niveis.length) return null;
  return Math.round((EVOLUCOES[linha].preco[n] * ESPACOS_EVOLUCAO[espaco].fator) / 5) * 5;
}
export const trabalhoProjeto = (espaco, nivel) => Math.round(TRABALHO_NIVEL * nivel * (0.5 + ESPACOS_EVOLUCAO[espaco].fator / 2));
// Quanto um servidor rende num turno no posto de projeto (o computador da sala do setor acelera).
export const rendimentoProjeto = (t, estado) => t.atributos.projetos * (0.5 + t.energia / 200) * (estado ? VELOCIDADE_PC_PROJETO[nivelNoEspaco(estado, 's', 'computador') - 1] : 1);

export function iniciarProjeto(estado, espaco, linha) {
  if (!ESPACOS_EVOLUCAO[espaco] || !EVOLUCOES[linha] || !linhasDoEspaco(espaco).includes(linha)) return { ok: false, motivo: 'Projeto não encontrado.' };
  if (estado.projeto) return { ok: false, motivo: 'Já tem um projeto em elaboração. O posto de projeto faz um de cada vez.' };
  const preco = precoProjeto(estado, espaco, linha);
  if (preco == null) return { ok: false, motivo: 'Esse equipamento já está no último nível.' };
  if (estado.reconhecimento < preco) return { ok: false, motivo: 'Falta Reconhecimento para o recurso do projeto.' };
  estado.reconhecimento -= preco;
  const nivel = nivelNoEspaco(estado, espaco, linha) + 1;
  estado.projeto = { espaco, linha, nivel, total: trabalhoProjeto(espaco, nivel), feito: 0 };
  noticia(estado, `Recurso garantido para ${EVOLUCOES[linha].niveis[nivel - 1]} (${ESPACOS_EVOLUCAO[espaco].nome}). Agora falta elaborar o projeto.`);
  return { ok: true };
}

export function projetoDoServidor(estado, tecnicoId) {
  const i = (estado.projetoEquipe ?? []).findIndex((lista) => lista.includes(tecnicoId));
  return i < 0 ? null : i;
}

// Coloca ou tira um servidor do posto de projeto num turno de hoje (no máximo 2 por turno).
export function alternarProjeto(estado, turno, tecnicoId) {
  if (estado.fase !== 'planejamento') return { ok: false, motivo: 'O dia já começou: a escala está fechada.' };
  estado.projetoEquipe ??= [[], [], []];
  const lista = estado.projetoEquipe[turno];
  if (lista.includes(tecnicoId)) {
    estado.projetoEquipe[turno] = lista.filter((x) => x !== tecnicoId);
    return { ok: true };
  }
  if (!estado.projeto) return { ok: false, motivo: 'Nenhum projeto em elaboração. Comece um na aba Projetos.' };
  if (lista.length >= MAX_PROJETO) return { ok: false, motivo: `O posto de projeto comporta no máximo ${MAX_PROJETO} servidores.` };
  if (!tecnicoLivre(estado, tecnicoId, estado.dia, null, null, turno)) return { ok: false, motivo: 'Esse servidor já tem um turno hoje (cada um trabalha só um turno por dia).' };
  lista.push(tecnicoId);
  return { ok: true };
}

// Trabalho do posto de projeto no turno. Devolve { ganho, quem, concluido } ou null.
function trabalharNoProjeto(estado, turno) {
  const ids = (estado.projetoEquipe ?? [])[turno] ?? [];
  const pj = estado.projeto;
  if (!pj || !ids.length) return null;
  const equipe = ids.map((id) => estado.equipe.find((t) => t.id === id)).filter(Boolean);
  const ganho = equipe.reduce((s, t) => s + rendimentoProjeto(t, estado), 0);
  pj.feito = Math.min(pj.total, pj.feito + ganho);
  for (const t of equipe) {
    t.energia = limitar(t.energia - 12, 0, 100);
    t.xp.projetos = (t.xp.projetos ?? 0) + 4;
  }
  const r = { turno, ganho, quem: equipe.map((t) => t.id), espaco: pj.espaco, linha: pj.linha, nivel: pj.nivel, pct: Math.round((pj.feito / pj.total) * 100), concluido: false };
  if (pj.feito >= pj.total) {
    estado.equipamentos[pj.espaco][pj.linha] = pj.nivel;
    r.concluido = true;
    noticia(estado, `Evolução concluída: ${EVOLUCOES[pj.linha].niveis[pj.nivel - 1]} no ${ESPACOS_EVOLUCAO[pj.espaco].nome}! 🎉`);
    estado.projeto = null;
    // Sem projeto, quem estava escalado no posto nos próximos turnos fica livre.
    for (let tn = turno + 1; tn < estado.projetoEquipe.length; tn++) estado.projetoEquipe[tn] = [];
  }
  return r;
}

// Em que evento do dia o servidor está escalado (ou null).
export function eventoDoServidor(estado, tecnicoId, dia) {
  return estado.agenda.find((e) => e.dia === dia && e.escala.includes(tecnicoId)) ?? null;
}

// ---------- Postos da cabine ----------
// Cada evento tem os postos de operação do espaço: { audio: id, video: id } ou { av: id }.
// Quem está na escala e não está em nenhum posto fica de apoio.
export const postosVazios = (tipo) => Object.fromEntries(LOCAIS[TIPOS_EVENTO[tipo].local].postos.map((p) => [p, null]));
export function postosDoEvento(ev) {
  ev.postos ??= postosVazios(ev.tipo);
  for (const [p, id] of Object.entries(ev.postos)) if (id && !ev.escala.includes(id)) ev.postos[p] = null;
  return ev.postos;
}
export const postoDoServidor = (ev, id) => Object.entries(postosDoEvento(ev)).find(([, x]) => x === id)?.[0] ?? null;
const notaNoPosto = (t, posto) => POSTOS[posto].areas.reduce((s, a) => s + t.atributos[a], 0) / POSTOS[posto].areas.length;

function tirarDaEscala(ev, id) {
  ev.escala = ev.escala.filter((x) => x !== id);
  postosDoEvento(ev);
}

export function alternarEscala(estado, eventoId, tecnicoId) {
  if (estado.fase !== 'planejamento') return { ok: false, motivo: 'O dia já começou: a escala está fechada.' };
  const ev = estado.agenda.find((e) => e.id === eventoId);
  if (!ev) return { ok: false, motivo: 'Evento não encontrado.' };
  if (ev.escala.includes(tecnicoId)) {
    tirarDaEscala(ev, tecnicoId);
    return { ok: true };
  }
  const max = maxEquipe(ev.tipo);
  if (ev.escala.length >= max) {
    const cabine = LOCAIS[TIPOS_EVENTO[ev.tipo].local].cabine;
    return { ok: false, motivo: cabine ? `A cabine só comporta ${max} servidores. Para reforçar, escale suporte no turno.` : `Esse evento comporta no máximo ${max} servidores.` };
  }
  if (!tecnicoLivre(estado, tecnicoId, ev.dia, ev.id)) return { ok: false, motivo: 'Esse servidor já tem um turno hoje (cada um trabalha só um turno por dia).' };
  ev.escala.push(tecnicoId);
  // Já senta num posto livre (o que combina mais com ele). Se não sobrar posto, fica de apoio.
  const t = estado.equipe.find((x) => x.id === tecnicoId);
  const livres = Object.entries(postosDoEvento(ev)).filter(([, x]) => !x).map(([p]) => p);
  if (t && livres.length) ev.postos[livres.reduce((a, b) => (notaNoPosto(t, b) > notaNoPosto(t, a) ? b : a))] = tecnicoId;
  return { ok: true };
}

// Máximo de gente num evento: o da equipe do tipo, limitado ao tamanho da cabine do espaço.
export function maxEquipe(tipo) {
  const t = TIPOS_EVENTO[tipo];
  return Math.min(t.equipe[1], LOCAIS[t.local].cabine ?? Infinity);
}

// Coloca um servidor escalado num posto (posto null = apoio). Se o posto tiver alguém, os dois trocam.
export function definirPosto(estado, eventoId, tecnicoId, posto) {
  if (estado.fase !== 'planejamento') return { ok: false, motivo: 'O dia já começou: a escala está fechada.' };
  const ev = estado.agenda.find((e) => e.id === eventoId);
  if (!ev || !ev.escala.includes(tecnicoId)) return { ok: false, motivo: 'Escale o servidor no evento primeiro.' };
  const postos = postosDoEvento(ev);
  if (posto != null && !(posto in postos)) return { ok: false, motivo: 'Esse espaço não tem esse posto.' };
  const atual = postoDoServidor(ev, tecnicoId);
  if (atual === posto) return { ok: true };
  const outro = posto != null ? postos[posto] : null;
  if (atual) postos[atual] = outro;
  if (posto != null) postos[posto] = tecnicoId;
  return { ok: true };
}

// ---------- Qualidade ----------
const escalados = (estado, ev) => ev.escala.map((id) => estado.equipe.find((t) => t.id === id)).filter(Boolean);
const media = (lista, attr) => (lista.length ? lista.reduce((s, t) => s + t.atributos[attr], 0) / lista.length : 0);
const melhor = (lista, attr) => lista.reduce((m, t) => (!m || t.atributos[attr] > m.atributos[attr] ? t : m), null);

// Quanto o equipamento soma em cada área.
// O equipamento é de cada espaço (espaco: 'p', 'a', '1' a '5' ou 'externo').
export const bonusLinha = (estado, linha, espaco = 'p') => EVOLUCOES[linha].bonus[nivelNoEspaco(estado, espaco, linha) - 1];
export function bonusEquipamento(estado, area, espaco = 'p') {
  return (LINHAS_POR_AREA[area] ?? []).reduce((s, l) => s + bonusLinha(estado, l, espaco), 0); // Projetos é só cabeça
}
// Num recurso ou imprevisto, só contam as linhas de equipamento envolvidas (média delas).
function bonusDesafio(estado, linhas, espaco) {
  return linhas?.length ? (linhas.reduce((s, l) => s + bonusLinha(estado, l, espaco), 0) / linhas.length) * 1.5 : 0;
}
// Equipamento no nível de entrada quebra mais: basta uma linha da área no nível 1.
// Quão evoluído está o equipamento da área no espaço: 0 (tudo no nível 1) a 1 (tudo no último nível).
export function evolucaoDaArea(estado, area, espaco) {
  const linhas = LINHAS_POR_AREA[area];
  return linhas.reduce((s, l) => s + (nivelNoEspaco(estado, espaco, l) - 1) / (EVOLUCOES[l].niveis.length - 1), 0) / linhas.length;
}

// atrasados: ids de quem chegou atrasado (rende metade).
// Quem está no posto da área (o de áudio, o de vídeo ou o unificado) é quem conta de verdade.
// O apoio ajuda um pouco, e o operador do outro posto ajuda bem pouco.
const PESOS_APOIO = [0.6, 0.35, 0.2, 0.1];
export function coberturaArea(estado, ev, area, atrasados = new Set()) {
  const valor = (t) => t.atributos[area] * (0.5 + t.energia / 200) * (atrasados.has(t.id) ? 0.5 : 1);
  const postos = postosDoEvento(ev);
  const equipe = escalados(estado, ev);
  const porId = (id) => equipe.find((t) => t.id === id);
  let soma = 0;
  const noPosto = new Set();
  for (const [p, id] of Object.entries(postos)) {
    const t = id && porId(id);
    if (!t) continue;
    noPosto.add(t.id);
    soma += valor(t) * (POSTOS[p].areas.includes(area) ? 1 : 0.25);
  }
  const apoio = equipe.filter((t) => !noPosto.has(t.id)).map(valor).sort((a, b) => b - a);
  soma += apoio.reduce((s, v, i) => s + v * (PESOS_APOIO[i] ?? 0.1), 0);
  return soma + bonusEquipamento(estado, area, espacoDoEvento(ev));
}

// Quanto mais famoso o setor, mais a Casa exige (até 90% a mais).
// e com o tempo (as semanas passam e a Casa fica mais exigente).
export const exigencia = (estado) => 1 + estado.reputacao / 110 + semanaDoJogo(estado.dia) * 0.01;

// Chance de cada servidor chegar atrasado (Pontualidade 10 = nunca; 1 = 32%).
export const chanceAtraso = (t) => Math.max(0, (9 - t.atributos.pontualidade) * 0.04);

// Quanto um servidor rende num desafio (recurso ou imprevisto): média dos atributos testados,
// com cansaço e atraso pesando, mais metade do bônus do equipamento.
export function forcaNoDesafio(estado, t, desafio, atrasado = false, espaco = 'p') {
  const base = desafio.testa.reduce((s, a) => s + t.atributos[a], 0) / desafio.testa.length;
  return base * (0.6 + t.energia / 250) * (atrasado ? 0.5 : 1) + bonusDesafio(estado, desafio.equip, espaco);
}

// O melhor de uma lista de servidores para um desafio. Devolve { quem, valor }.
export function melhorPara(estado, lista, desafio, atrasados = new Set(), espaco = 'p') {
  let quem = null, valor = 0;
  for (const t of lista) {
    const v = forcaNoDesafio(estado, t, desafio, atrasados.has(t.id), espaco);
    if (v > valor) { valor = v; quem = t; }
  }
  return { quem, valor };
}

// Resultado de um desafio: 'ok', 'parcial' ou 'falhou'. A Casa exige mais conforme a fama do setor.
export function resultadoDesafio(estado, valor, dif) {
  const alvo = DIFICULDADES[dif].alvo * (1 + estado.reputacao / 300);
  return valor >= alvo ? 'ok' : valor >= alvo - 2 ? 'parcial' : 'falhou';
}
const perdaDesafio = (dif, r) => (r === 'ok' ? 0 : DIFICULDADES[dif].perda[r === 'parcial' ? 0 : 1]);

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
  // Recursos já conhecidos: dá para ver na hora se a equipe escalada dá conta.
  const equipeEv = escalados(estado, ev);
  const recursos = (ev.recursos ?? []).map((id) => {
    const r = RECURSOS[id];
    const { quem, valor } = melhorPara(estado, equipeEv, r, atrasados, espacoDoEvento(ev));
    const res = quem ? resultadoDesafio(estado, valor, r.dif) : 'falhou';
    qualidade -= perdaDesafio(r.dif, res);
    return { id, res, quem: quem?.id ?? null };
  });
  if (ev.escala.length === 0) qualidade = Math.min(qualidade, 10);
  const postosSemNinguem = Object.entries(postosDoEvento(ev)).filter(([, id]) => !id).map(([p]) => p);
  // Riscos que a tela mostra como aviso (não entram na barra).
  const equipe = escalados(estado, ev);
  const riscos = {
    atraso: equipe.length ? 1 - equipe.reduce((p, x) => p * (1 - chanceAtraso(x)), 1) : 0,
    foco: media(equipe, 'foco'),
    reparo: melhor(equipe, 'reparo')?.atributos.reparo ?? 0,
    relacionamento: melhor(equipe, 'relacionamento')?.atributos.relacionamento ?? 0,
    organizacao: media(equipe, 'organizacao'),
  };
  return { qualidade: Math.round(limitar(qualidade, 0, 100)), porArea, faltam, riscos, recursos, postosSemNinguem };
}

// Satisfação do organizador do evento.
export function conceito(q) {
  if (q >= 85) return { nome: 'Encantado', icone: '😍', classe: 'otimo' };
  if (q >= 70) return { nome: 'Satisfeito', icone: '🙂', classe: 'bom' };
  if (q >= 50) return { nome: 'Insatisfeito', icone: '😐', classe: 'medio' };
  return { nome: 'Furioso', icone: '😠', classe: 'ruim' };
}

// ---------- Realizar evento ----------
// O evento acontece em duas etapas. Na primeira (prepararEvento), sai quem atrasou, os incidentes e os
// imprevistos. Aí o gestor decide quem resolve cada imprevisto (designarImprevisto). Na segunda
// (concluirEvento), sai o resultado.
export function prepararEvento(estado, ev, sorteio) {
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

  // Evento externo: não tem imprevisto nem atuação do gestor durante o evento. O que conta é o que foi
  // planejado (carregar a van e operar os recursos) e quem foi escalado.
  if (t.local === 'externo') {
    ev.andamento = { atrasados: [...atrasados], incidentes, imprevistos: [], cedidos: [] };
    return ev.andamento;
  }

  // 📐 Projetos: evento grande sem planejamento vira bagunça.
  if (prev.porArea.projetos != null && sorteio.chance((1 - prev.porArea.projetos) * 0.8)) {
    incidentes.push({ area: 'projetos', texto: 'O roteiro do evento mudou três vezes e ninguém tinha planejado isso.', peso: 8 });
  }

  // ⚠️ Imprevistos durante o evento. 🎯 Foco e equipamento bom diminuem as falhas técnicas.
  const fatorFoco = equipe.length ? 1.25 - media(equipe, 'foco') * 0.07 : 1.3;
  const tem = (g) => (ev.recursos ?? []).some((id) => RECURSOS[id].grupo === g);
  const sorteados = [];
  // Equipamento evoluído reduz os problemas: técnicos (falhas) e operacionais (a mídia ou a música de
  // última hora entra sem drama com switch/processadora e mesa digital, e nem vira imprevisto).
  const esp = espacoDoEvento(ev);
  const evoVideo = evolucaoDaArea(estado, 'video', esp);
  const evoAudio = evolucaoDaArea(estado, 'audio', esp);
  if (sorteio.chance((0.1 + (tem('midias') ? 0.1 : 0)) * (1 - 0.6 * evoVideo))) sorteados.push('midia_ultima');
  // Música de última hora: bem mais comum no Plenário e no Auditório (e mais ainda em sessão solene).
  const chanceMusica = { plenario: 0.1, auditorio: 0.1, externo: 0.04, multiuso: 0.02 }[t.local] + (ev.tipo === 'solene' ? 0.06 : 0);
  if (sorteio.chance(chanceMusica * (1 - 0.5 * evoAudio))) sorteados.push(sorteio.chance(0.35) ? 'musica_ultima_complexa' : 'musica_ultima_simples');
  for (const area of ['audio', 'video']) {
    const evo = area === 'audio' ? evoAudio : evoVideo;
    const chance = ((1 - (prev.porArea[area] ?? 1)) * 0.6 + 0.1 - 0.08 * evo) * fatorFoco;
    if (sorteio.chance(chance)) sorteados.push(`falha_${area}_${sorteio.chance(0.45 - 0.3 * evo) ? 'complexa' : 'simples'}`);
  }
  const imprevistos = sorteados.map((id) => {
    const im = IMPREVISTOS[id];
    const lista = Array.isArray(im.textos) ? im.textos : INCIDENTES[im.textos === 'video' ? sorteio.escolher(['video', 'transmissao', 'projecao']) : im.textos];
    return { id, texto: sorteio.escolher(lista), escolha: undefined };
  });
  ev.andamento = { atrasados: [...atrasados], incidentes, imprevistos, cedidos: [] };
  return ev.andamento;
}

// Quem pode resolver um imprevisto (o gestor escolhe). origem:
//   suporte: plantão do turno, vem da sala do setor (rápido)
//   apoio: quem está de apoio no próprio evento
//   outro: alguém de outro espaço do mesmo turno (demora mais; se for operador, larga o posto de lá)
//   operador: um operador do próprio evento larga o posto (a operação dele fica descoberta)
// Suporte e gente de outro espaço só atendem um imprevisto cada (é tudo ao mesmo tempo).
const DEMORA_OUTRO_ESPACO = 1.5;
export function opcoesImprevisto(estado, evId, idx) {
  const ev = eventosDoTurno(estado).find((e) => e.id === evId);
  return ev ? opcoesDe(estado, ev, idx) : [];
}
function opcoesDe(estado, ev, idx, doTurno = eventosDoTurno(estado)) {
  if (!doTurno.includes(ev)) doTurno = [ev];
  const evId = ev.id;
  const im = ev?.andamento?.imprevistos[idx];
  if (!im) return [];
  const desafio = IMPREVISTOS[im.id];
  const porId = (id) => estado.equipe.find((t) => t.id === id);
  const atrasadosDe = (e) => new Set(e.andamento?.atrasados ?? []);
  // Quem já foi mandado para outro imprevisto (suporte e gente de outro espaço só atendem um).
  const ocupados = new Set();
  for (const e of doTurno) (e.andamento?.imprevistos ?? []).forEach((x, j) => {
    if (x.escolha && (e.id !== evId || j !== idx) && x.origem && ['suporte', 'outro'].includes(x.origem)) ocupados.add(x.escolha);
  });
  const opcoes = [];
  const add = (t, origem, extra = {}) => {
    if (!t || ocupados.has(t.id)) return;
    let valor = forcaNoDesafio(estado, t, desafio, extra.atrasado, espacoDoEvento(ev));
    if (origem === 'outro') valor -= DEMORA_OUTRO_ESPACO;
    opcoes.push({ quem: t.id, nome: t.nome.split(' ')[0], origem, valor, previsto: resultadoDesafio(estado, valor, desafio.dif), ...extra });
  };
  for (const id of (estado.suporte ?? [])[estado.turno] ?? []) add(porId(id), 'suporte');
  const at = atrasadosDe(ev);
  const area = (p) => POSTOS[p].areas.filter((a) => TIPOS_EVENTO[ev.tipo].demanda[a]);
  for (const id of ev.escala) {
    if (at.has(id)) continue;
    const posto = postoDoServidor(ev, id);
    add(porId(id), posto ? 'operador' : 'apoio', posto ? { posto, descobre: area(posto) } : {});
  }
  // Outros espaços da Casa no mesmo turno (externos estão longe demais).
  if (ev.sala !== 'externo') {
    for (const o of doTurno) {
      if (o.id === ev.id || o.sala === 'externo') continue;
      const ato = atrasadosDe(o);
      for (const id of o.escala) {
        if (ato.has(id)) continue;
        // Quem já está resolvendo coisa no próprio espaço não sai de lá.
        if ((o.andamento?.imprevistos ?? []).some((x) => x.escolha === id)) continue;
        const posto = postoDoServidor(o, id);
        add(porId(id), 'outro', { de: o.id, sala: nomeLocal(o), posto, descobre: posto ? POSTOS[posto].areas.filter((a) => TIPOS_EVENTO[o.tipo].demanda[a]) : [] });
      }
    }
  }
  const ordem = { suporte: 0, apoio: 1, outro: 2, operador: 3 };
  return opcoes.sort((a, b) => ordem[a.origem] - ordem[b.origem] || b.valor - a.valor);
}

// O gestor manda alguém resolver o imprevisto (quem = null: deixa a equipe do evento se virar).
export function designarImprevisto(estado, evId, idx, quem) {
  const ev = eventosDoTurno(estado).find((e) => e.id === evId);
  const im = ev?.andamento?.imprevistos[idx];
  if (!im) return { ok: false, motivo: 'Imprevisto não encontrado.' };
  if (quem == null) { im.escolha = undefined; im.origem = undefined; return { ok: true }; }
  const op = opcoesImprevisto(estado, evId, idx).find((o) => o.quem === quem);
  if (!op) return { ok: false, motivo: 'Essa pessoa não pode ir agora (já está resolvendo outro imprevisto ou chegou atrasada).' };
  im.escolha = quem;
  im.origem = op.origem;
  return { ok: true };
}

// Sem escolha do gestor, a equipe do evento se vira: o apoio, se der, senão o melhor operador.
function escolhaPadrao(estado, ev, idx) {
  const ops = opcoesDe(estado, ev, idx).filter((o) => o.origem === 'apoio' || o.origem === 'operador');
  const melhorOp = ops.reduce((m, o) => (!m || o.valor > m.valor ? o : m), null);
  const apoio = ops.filter((o) => o.origem === 'apoio').reduce((m, o) => (!m || o.valor > m.valor ? o : m), null);
  return apoio && melhorOp && apoio.valor >= melhorOp.valor - 2 ? apoio : melhorOp;
}

export function concluirEvento(estado, ev, sorteio, ctx = {}) {
  const t = TIPOS_EVENTO[ev.tipo];
  const equipe = escalados(estado, ev);
  const primeiro = (n) => n.split(' ')[0];
  const and = ev.andamento ?? prepararEvento(estado, ev, sorteio);
  const atrasados = new Set(and.atrasados);
  const incidentes = [...and.incidentes];
  const prev = previsao(estado, ev, atrasados);
  const recursos = prev.recursos.map((r) => ({ ...r, perda: perdaDesafio(RECURSOS[r.id].dif, r.res) }));
  // Van mal carregada: o que ficou para trás (a perda já está no recurso).
  for (const r of recursos) if (r.id.startsWith('van_') && r.res !== 'ok') incidentes.push({ area: 'organizacao', texto: sorteio.escolher(ESQUECIMENTOS), peso: 0 });

  // Quem saiu daqui para ajudar em outro espaço deixou a operação descoberta.
  for (const c of and.cedidos) {
    if (c.descobre.length) incidentes.push({ area: 'outro', texto: `${c.nome} saiu para ajudar em ${c.para} e ${c.descobre.map((a) => (a === 'audio' ? 'o áudio' : 'o vídeo')).join(' e ')} ${c.descobre.length > 1 ? 'ficaram' : 'ficou'} sem operação.`, peso: c.descobre.length * 4 });
  }

  const imprevistos = [];
  const emDescoberto = new Set();
  and.imprevistos.forEach((x, idx) => {
    const im = IMPREVISTOS[x.id];
    const op = (x.escolha && opcoesDe(estado, ev, idx).find((o) => o.quem === x.escolha)) || escolhaPadrao(estado, ev, idx);
    const quem = op ? estado.equipe.find((s) => s.id === op.quem) : null;
    const descoberto = [];
    if (op?.origem === 'operador' && !emDescoberto.has(op.posto)) {
      emDescoberto.add(op.posto);
      descoberto.push(...op.descobre);
    }
    if (op?.origem === 'outro') {
      const de = ctx.eventos?.find((e) => e.id === op.de);
      if (de?.andamento && op.descobre.length) de.andamento.cedidos.push({ nome: op.nome, para: nomeLocal(ev), descobre: op.descobre });
    }
    if (op && (op.origem === 'suporte' || op.origem === 'outro')) ctx.usos?.set(op.quem, (ctx.usos.get(op.quem) ?? 0) + 1);
    const valor = op ? op.valor + sorteio.inteiro(-1, 1) : 0;
    const res = op ? resultadoDesafio(estado, valor, im.dif) : 'falhou';
    imprevistos.push({
      id: x.id, texto: x.texto, res, quem: op?.quem ?? null, nome: quem ? primeiro(quem.nome) : null,
      origem: op?.origem ?? null, suporte: op?.origem === 'suporte', descoberto, posto: op?.origem === 'operador' ? op.posto : null,
      deOutraCabine: op?.origem === 'outro' ? op.sala : null, decidido: !!x.escolha,
      perda: (res === 'ok' ? 2 : perdaDesafio(im.dif, res)) + descoberto.length * (equipe.length > 1 ? 4 : 8) + (op?.origem === 'outro' ? 2 : 0),
    });
  });

  // prev.qualidade já desconta os recursos; aqui entram os imprevistos e os incidentes.
  const perda = incidentes.reduce((s, i) => s + i.peso, 0) + imprevistos.reduce((s, i) => s + i.perda, 0);
  const qualidade = Math.round(limitar(prev.qualidade - perda + sorteio.inteiro(-3, 3), 0, 100));
  const c = conceito(qualidade);
  let deltaRep = { otimo: Math.ceil(t.premio / 2), bom: t.premio >= 4 ? 1 : 0, medio: 0, ruim: -t.premio }[c.classe];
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
  const ganho = Math.round(t.premio * 5 * { otimo: 1, bom: 0.6, medio: 0.25, ruim: 0 }[c.classe] + (deltaRep > 0 && conversa ? 5 : 0));
  estado.reconhecimento += ganho;

  const evolucoes = [];
  for (const tec of equipe) {
    // 🗂️ Organização também poupa energia.
    const gasto = Math.round(t.cansaco * (1.15 - tec.atributos.organizacao * 0.04));
    tec.energia = limitar(tec.energia - gasto, 0, 100);
    tec.eventos++;
    // Experiência: as áreas do evento, mais um pouquinho de Foco e de Reparo quando teve conserto.
    const ganhos = { ...t.demanda, foco: 3 };
    if (imprevistos.some((i) => i.quem === tec.id && i.res !== 'falhou')) ganhos.reparo = 6;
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
  const resultado = { id: ev.id, titulo: ev.titulo, tipo: ev.tipo, sala: ev.sala, dia: ev.dia, turno: ev.turno, parte: ev.parte, qualidade, conceito: c, deltaRep, ganho, incidentes, recursos, imprevistos, evolucoes, elogio, conversa, escala: [...ev.escala], postos: { ...postosDoEvento(ev) } };
  estado.historico.unshift(resultado);
  estado.historico.length = Math.min(estado.historico.length, 60);
  return resultado;
}

// Atalho: prepara e conclui o evento de uma vez (a equipe se vira sozinha).
export function realizarEvento(estado, ev, sorteio, ctx = {}) {
  prepararEvento(estado, ev, sorteio);
  return concluirEvento(estado, ev, sorteio, ctx);
}

// ---------- Gestão ----------
// Quanto maior a equipe, mais difícil convencer a Casa a ceder mais alguém (+35% por servidor além de 3).
export function custoRequisicao(estado, candidato) {
  return Math.round((candidato.custo * (1 + 0.35 * Math.max(0, estado.equipe.length - 3))) / 5) * 5;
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
  for (const ev of estado.agenda) tirarDaEscala(ev, tecnicoId);
  estado.suporte = (estado.suporte ?? [[], [], []]).map((l) => l.filter((x) => x !== tecnicoId));
  estado.projetoEquipe = (estado.projetoEquipe ?? [[], [], []]).map((l) => l.filter((x) => x !== tecnicoId));
  noticia(estado, `${t.nome} foi dispensado e voltou para a lotação de origem.`);
  return { ok: true };
}

export const CUSTO_CURSO = 30; // em ⭐ Reconhecimento
export const DIAS_CURSO = 3;

export function treinar(estado, tecnicoId, area) {
  const t = estado.equipe.find((x) => x.id === tecnicoId);
  if (!t) return { ok: false, motivo: 'Servidor não encontrado.' };
  if (emCurso(estado, t)) return { ok: false, motivo: 'Já está em um curso.' };
  if (estado.fase === 'operacao' && estado.agenda.some((e) => e.dia === estado.dia && e.escala.includes(tecnicoId))) return { ok: false, motivo: 'Está trabalhando hoje. Mande para o curso no planejamento.' };
  if (area === 'pontualidade') return { ok: false, motivo: 'Pontualidade não se aprende em curso. 😅' };
  if (t.atributos[area] >= 10) return { ok: false, motivo: 'Já está no máximo nesse atributo.' };
  if (estado.reconhecimento < CUSTO_CURSO) return { ok: false, motivo: 'Falta Reconhecimento para o curso.' };
  estado.reconhecimento -= CUSTO_CURSO;
  t.treinandoAte = estado.dia + DIAS_CURSO;
  t.cursoArea = area;
  for (const ev of estado.agenda) if (ev.dia < t.treinandoAte) tirarDaEscala(ev, tecnicoId);
  if (estado.fase === 'planejamento') {
    estado.suporte = (estado.suporte ?? [[], [], []]).map((l) => l.filter((x) => x !== tecnicoId));
    estado.projetoEquipe = (estado.projetoEquipe ?? [[], [], []]).map((l) => l.filter((x) => x !== tecnicoId));
  }
  if (estado.fase === 'operacao') t.treinandoAte++; // o curso começa amanhã
  noticia(estado, `${t.nome} foi fazer um curso de ${ATRIBUTOS[area].nome} (volta em ${DIAS_CURSO} dias).`);
  return { ok: true };
}

// Bônus do mês: a Mesa Diretora reconhece o setor conforme a reputação.
export function bonusMensal(reputacao) {
  return Math.round(reputacao / 2);
}

// ---------- O dia rodando ----------
export function iniciarDia(estado) {
  if (estado.fim || estado.fase !== 'planejamento') return false;
  estado.fase = 'operacao';
  estado.turno = 0;
  estado.hojeResultados = [];
  return true;
}

// Eventos do turno que está rodando.
export const eventosDoTurno = (estado) => estado.agenda.filter((e) => e.dia === estado.dia && e.turno === estado.turno);

// 1ª etapa do turno: os eventos começam e surgem os imprevistos. Devolve a lista de imprevistos
// ([{ evento, idx }]) para o gestor decidir quem resolve.
export function abrirTurno(estado, sorteio) {
  if (estado.fim || estado.fase !== 'operacao') return null;
  if (!estado.turnoAberto) {
    for (const ev of eventosDoTurno(estado)) prepararEvento(estado, ev, sorteio);
    estado.turnoAberto = true;
  }
  return pendentesDoTurno(estado);
}
export const pendentesDoTurno = (estado) => eventosDoTurno(estado).flatMap((ev) => (ev.andamento?.imprevistos ?? []).map((_, idx) => ({ evento: ev.id, idx })));

// 2ª etapa: os eventos terminam. Depois da noite, fecha o dia e lança a agenda do dia seguinte.
export function fecharTurno(estado, sorteio) {
  if (estado.fim || estado.fase !== 'operacao') return null;
  if (!estado.turnoAberto) abrirTurno(estado, sorteio);
  const turno = estado.turno;
  const doTurno = eventosDoTurno(estado);
  const idsSuporte = (estado.suporte ?? [])[turno] ?? [];
  const suporte = idsSuporte.map((id) => estado.equipe.find((t) => t.id === id)).filter(Boolean);
  const usos = new Map();
  const trabalharam = new Set([...doTurno.flatMap((e) => e.escala), ...idsSuporte, ...((estado.projetoEquipe ?? [])[turno] ?? [])]);
  // Primeiro registra quem saiu de um espaço para ajudar outro, depois conclui (para a perda aparecer lá).
  const ordem = [...doTurno].sort((a, b) => (cedeAlguem(estado, a, doTurno) ? 1 : 0) - (cedeAlguem(estado, b, doTurno) ? 1 : 0));
  const porId = new Map(ordem.map((ev) => [ev.id, concluirEvento(estado, ev, sorteio, { usos, eventos: doTurno })]));
  const eventos = doTurno.map((ev) => porId.get(ev.id));
  estado.agenda = estado.agenda.filter((e) => !doTurno.includes(e));
  estado.turnoAberto = false;
  // O plantão de suporte cansa pouco, a não ser quando precisa correr para algum evento.
  for (const t of suporte) {
    t.energia = limitar(t.energia - 6 - (usos.get(t.id) ?? 0) * 10, 0, 100);
    if (usos.get(t.id)) t.eventos++;
  }
  estado.hojeResultados.push(...eventos);
  const projeto = trabalharNoProjeto(estado, turno);
  if (projeto) (estado.hojeProjeto ??= []).push(projeto);
  // Quem ficou na sala do setor nesse turno descansa um pouco.
  for (const t of estado.equipe) if (!trabalharam.has(t.id)) t.energia = limitar(t.energia + 8, 0, 100);
  estado.turno++;
  const fimDoDia = estado.turno >= TURNOS.length ? fecharDia(estado, sorteio) : null;
  return { turno, eventos, projeto, fimDoDia };
}
// Algum servidor desse evento foi mandado para outro espaço? (esse evento é concluído por último)
function cedeAlguem(estado, ev, doTurno) {
  return doTurno.some((o) => o !== ev && (o.andamento?.imprevistos ?? []).some((x) => x.origem === 'outro' && ev.escala.includes(x.escolha)));
}

// As duas etapas de uma vez, sem decisões do gestor.
export function realizarTurno(estado, sorteio) {
  if (!abrirTurno(estado, sorteio)) return null;
  return fecharTurno(estado, sorteio);
}

function fecharDia(estado, sorteio) {
  const hoje = estado.dia;
  const relatorio = { dia: hoje, eventos: estado.hojeResultados, projeto: estado.hojeProjeto ?? [], avisos: [] };
  estado.hojeProjeto = [];

  const turnos = {};
  for (const r of estado.hojeResultados) for (const id of r.escala) turnos[id] = (turnos[id] ?? 0) + 1;
  for (const lista of estado.suporte ?? []) for (const id of lista) turnos[id] = (turnos[id] ?? 0) + 1;
  estado.suporte = [[], [], []];
  for (const lista of estado.projetoEquipe ?? []) for (const id of lista) turnos[id] = (turnos[id] ?? 0) + 1;
  estado.projetoEquipe = [[], [], []];

  estado.dia++;
  estado.fase = 'planejamento';
  estado.turno = 0;
  estado.hojeResultados = [];

  // A noite de sono (e o fim de semana) recupera energia; cursos terminam.
  for (const t of estado.equipe) {
    t.energia = limitar(t.energia + (fimDeSemana(hoje) && !turnos[t.id] ? 45 : 25), 0, 100);
    if (t.treinandoAte && estado.dia >= t.treinandoAte) {
      t.atributos[t.cursoArea] = Math.min(10, t.atributos[t.cursoArea] + 2);
      relatorio.avisos.push(`${t.nome} voltou do curso: ${ATRIBUTOS[t.cursoArea].nome} agora é ${t.atributos[t.cursoArea]}.`);
      t.treinandoAte = null;
      t.cursoArea = null;
    }
  }

  // Virada de mês: bônus de reconhecimento da Mesa Diretora e servidores novos disponíveis.
  if (mesDoDia(estado.dia) !== mesDoDia(hoje)) {
    const bonus = bonusMensal(estado.reputacao);
    estado.reconhecimento += bonus;
    // A Mesa Diretora sempre quer mais: a reputação esfria um pouco todo mês.
    estado.reputacao = limitar(estado.reputacao - 5, 0, 100);
    relatorio.mes = { bonus };
    estado.candidatos = sortearCandidatos(estado, sorteio);
  }

  // Fim de jogo, ou a agenda de amanhã é lançada nos espaços.
  if (estado.reputacao <= 0) estado.fim = { tipo: 'derrota', texto: 'A reputação do SUAV chegou a zero. A Mesa Diretora nomeou outra pessoa para a chefia.' };
  else if (dataDoDia(estado.dia).getTime() >= FIM) estado.fim = { tipo: 'vitoria', texto: `Chegou o recesso! Você terminou o ano como "${cargoAtual(estado.reputacao)}".` };
  if (estado.fim) relatorio.fim = estado.fim;
  else gerarAgenda(estado, sorteio, estado.dia);
  relatorio.amanha = estado.agenda.filter((e) => e.dia === estado.dia).length;

  for (const a of relatorio.avisos) noticia(estado, a);
  mensagensDoDia(estado, relatorio);
  return relatorio;
}

// 📨 Mensagens da noite: o mini relatório do dia, a cobrança da Administração quando falta gente e o
// alerta de tecnologia quando o setor só cresce em pessoas.
export const niveisEvoluidos = (estado) => Object.values(estado.equipamentos).reduce((s, linhas) => s + Object.values(linhas).reduce((x, n) => x + n - 1, 0), 0);
function mensagensDoDia(estado, rel) {
  const primeiro = (id) => estado.equipe.find((t) => t.id === id)?.nome.split(' ')[0];
  const evs = rel.eventos ?? [];
  if (evs.length) {
    const linhas = evs.map((r) => `${r.conceito.icone} ${r.titulo}: organizador ${r.conceito.nome.toLowerCase()} (${r.qualidade}%).`);
    // Destaque: quem resolveu imprevisto, ou quem estava no melhor evento.
    const resolveu = evs.flatMap((r) => r.imprevistos ?? []).find((i) => i.res === 'ok' && i.quem);
    const melhor = [...evs].sort((a, b) => b.qualidade - a.qualidade)[0];
    const pior = [...evs].sort((a, b) => a.qualidade - b.qualidade)[0];
    if (resolveu && primeiro(resolveu.quem)) linhas.push(`Destaque: ${primeiro(resolveu.quem)} resolveu "${IMPREVISTOS[resolveu.id].nome.toLowerCase()}" sem drama.`);
    else if (melhor.escala.length && primeiro(melhor.escala[0])) linhas.push(`Destaque: ${primeiro(melhor.escala[0])} brilhou em ${melhor.titulo}.`);
    if (pior.qualidade < 50) {
      const motivo = pior.incidentes?.[0]?.texto ?? pior.imprevistos?.find((i) => i.res !== 'ok')?.texto;
      linhas.push(`Ponto de atenção: ${pior.titulo}.${motivo ? ` ${motivo}` : ''}`);
    }
    mensagem(estado, { de: 'SEM · Relatório do dia', tipo: 'relatorio', dia: rel.dia, assunto: `Resumo do dia: ${evs.length} evento${evs.length > 1 ? 's' : ''}`, texto: linhas.join('\n') });
  }
  estado.avisos ??= {};
  const desde = (tipo) => estado.dia - (estado.avisos[tipo] ?? -99);
  // A Casa pediu mais eventos do que o setor dava conta.
  if ((estado.reprimida ?? 0) >= 4 && desde('equipe') >= 7) {
    mensagem(estado, {
      de: 'Administração', tipo: 'administracao', assunto: 'O seu setor está pequeno demais',
      texto: `Nesta semana, ${estado.reprimida} pedidos de evento ficaram sem atendimento porque o SUAV não tinha gente. `
        + 'A Casa tem mais eventos para fazer e o setor precisa crescer. Dê seu jeito de conseguir novos servidores (aba Equipe).',
    });
    estado.avisos.equipe = estado.dia;
    estado.reprimida = 0;
  }
  // Muita gente e equipamento parado no tempo.
  if (estado.equipe.length >= 5 && estado.equipe.length - 3 > niveisEvoluidos(estado) + 1 && !estado.projeto && desde('tecnologia') >= 10) {
    mensagem(estado, {
      de: 'Administração', tipo: 'tecnologia', assunto: 'E a modernização dos equipamentos?',
      texto: 'O setor ganhou gente, mas os equipamentos continuam os mesmos do século passado. Gente boa com projetor de lâmpada gasta '
        + 'continua tendo problema técnico. Invista em projetos de evolução (aba Projetos).',
    });
    estado.avisos.tecnologia = estado.dia;
  }
  if (semanaDoJogo(estado.dia) !== semanaDoJogo(rel.dia)) estado.reprimida = Math.floor((estado.reprimida ?? 0) / 2); // a semana vira, a pressão diminui
}

// Atalho (testes e simulações): começa o dia e roda os 3 turnos.
export function jogarDia(estado, sorteio) {
  if (!iniciarDia(estado)) return null;
  let r;
  do r = realizarTurno(estado, sorteio); while (r && !r.fimDoDia);
  return r?.fimDoDia ?? null;
}
