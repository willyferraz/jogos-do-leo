// Telas do SUAV: barra do topo, mapa isométrico, painel lateral com abas e janelas.
import '@fontsource/baloo-2/700.css';
import '@fontsource/baloo-2/800.css';
import '@fontsource/nunito/600.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import './estilo.css';
import { AREAS, ATRIBUTOS, LISTA_ATRIBUTOS, TIPOS_EVENTO, EVOLUCOES, ESPACOS_EVOLUCAO, MAX_PROJETO, linhasDoEspaco, VELOCIDADE_PC_PROJETO, DIAS_SEMANA, MESES, TURNOS, RECURSOS, IMPREVISTOS, DIFICULDADES, POSTOS } from './logica/dados.js';
import {
  criarSorteio, novoJogo, alternarEscala, previsao, conceito, iniciarDia, 
  contratar, dispensar, treinar, bonusMensal, custoRequisicao,
  cargoAtual, dataDoDia, diaDaSemana, fimDeSemana, tecnicoLivre, eventoDoServidor, emCurso, melhorArea,
  CUSTO_CURSO, DIAS_CURSO, exigencia, nomeLocal, alternarSuporte, suporteDoServidor,
  definirPosto, postosDoEvento, postoDoServidor, maxEquipe,
  abrirTurno, fecharTurno, opcoesImprevisto, designarImprevisto, eventosDoTurno, pendentesDoTurno,
  naoLidas, marcarLidas, iniciarProjeto, alternarProjeto, projetoDoServidor, precoProjeto, nivelNoEspaco, rendimentoProjeto,
} from './logica/jogo.js';
import { criarCena } from './mapa/iso.js';
import { SALA_BASE, SALA_TREINO, SALA_DOCA } from './mapa/planta.js';

const CHAVE = 'suav-jogo-v10';
const DURACAO_TURNO = 7000; // milissegundos de cada turno na tela (dá tempo da equipe andar)
let estado = null;
let sorteio = criarSorteio();
let aba = 'agenda';
let relogio = null; // controla o dia rodando: { fim, timer }
let cena = null;

const $ = (sel) => document.querySelector(sel);
const estrelas = (v) => `⭐ ${v.toLocaleString('pt-BR')}`;
const nomeDia = (d) => {
  const data = dataDoDia(d);
  return `${DIAS_SEMANA[diaDaSemana(d)]}, ${data.getUTCDate()} de ${MESES[data.getUTCMonth()]}`;
};
const turnoNome = (t) => `${TURNOS[t].icone} ${TURNOS[t].nome}`;
const doDia = () => estado.agenda.filter((e) => e.dia === estado.dia);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const iniciais = (n) => n.split(' ').map((p) => p[0]).join('').slice(0, 2);
function corDoNome(texto) {
  let h = 0;
  for (const ch of texto) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return `hsl(${h % 360}, 55%, 50%)`;
}

function salvar() {
  try { localStorage.setItem(CHAVE, JSON.stringify(estado)); } catch { /* sem espaço: segue o jogo */ }
}
function carregar() {
  try {
    const e = JSON.parse(localStorage.getItem(CHAVE));
    for (const t of e?.equipe ?? []) { t.felicidade ??= 70; delete t.moral; } // jogos salvos antes da felicidade
    return e;
  } catch { return null; }
}

// 😊 Felicidade do servidor (0 a 100).
const rostoFelicidade = (f) => (f >= 80 ? '😄' : f >= 60 ? '🙂' : f >= 40 ? '😐' : f >= 20 ? '😟' : '😢');

function avisar(texto) {
  const a = $('#aviso');
  a.textContent = texto;
  a.classList.remove('escondido');
  clearTimeout(avisar.t);
  avisar.t = setTimeout(() => a.classList.add('escondido'), 2600);
}

function resultado(r) {
  if (!r.ok) avisar(r.motivo);
  return r.ok;
}

// ---------- Topo ----------
function desenharTopo() {
  const operando = estado.fase === 'operacao';
  const nImp = operando && relogio?.pausado ? pendentesDoTurno(estado).length : 0;
  const fase = estado.fim ? 'Fim do ano' : nImp ? `⚠️ ${nImp} imprevisto${nImp > 1 ? 's' : ''}: clique no ❗ do mapa`
    : operando ? `${turnoNome(Math.min(estado.turno, 2))} em andamento` : 'Planejamento do dia';
  const botao = estado.fim ? '<button class="btn-dia" disabled>Fim do ano</button>'
    : operando && relogio?.pausado ? '<button class="btn-dia" data-acao="adiantar">Seguir o turno ▶</button>'
    : operando ? '<button class="btn-dia" data-acao="adiantar">⏩ Adiantar o turno</button>'
    : '<button class="btn-dia" data-acao="comecar-dia">Começar o dia ▶</button>';
  $('#topo').innerHTML = `
    <div class="logo"><h1>SUAV</h1><span>Suporte Audiovisual</span></div>
    <div class="indicador">${fase}<b>${nomeDia(estado.dia)}</b>
      ${operando ? '<div class="barra-turno"><div id="progresso-turno"></div></div>' : ''}</div>
    <div class="indicador" title="A moeda do jogo: vem do trabalho bem feito e compra servidores, cursos e equipamento">Reconhecimento<b>${estrelas(estado.reconhecimento)}</b></div>
    <div class="indicador">Reputação: ${cargoAtual(estado.reputacao)}
      <div class="barra-rep"><div style="width:${estado.reputacao}%"></div></div></div>
    <div class="espaco"></div>
    <button class="btn-menu" data-acao="menu">☰ Menu</button>
    ${botao}`;
}

// ---------- Abas ----------
const ABAS = [
  ['agenda', '📅 Agenda'],
  ['equipe', '👥 Equipe'],
  ['compras', '🛠️ Projetos'],
  ['noticias', '📨 SEM'],
];

function pendencias() {
  const sem = aba === 'noticias' ? 0 : naoLidas(estado);
  if (estado.fase !== 'planejamento') return { noticias: sem };
  return { noticias: sem, agenda: doDia().filter((e) => e.escala.length < TIPOS_EVENTO[e.tipo].equipe[0]).length };
}

function desenharAbas() {
  const p = pendencias();
  $('#abas').innerHTML = ABAS.map(([id, nome]) => `
    <button data-acao="aba" data-id="${id}" class="${aba === id ? 'ativa' : ''}">${nome}${p[id] ? `<span class="bolinha">${p[id]}</span>` : ''}</button>`).join('');
}

function demandaHtml(tipo) {
  const t = TIPOS_EVENTO[tipo];
  return `<div class="demandas">${Object.entries(t.demanda).map(([a, v]) => `<span>${AREAS[a].icone} ${v}</span>`).join('')}
    <span>👥 ${t.equipe[0] === maxEquipe(tipo) ? t.equipe[0] : `${t.equipe[0]}–${maxEquipe(tipo)}`}</span></div>`;
}

const ROTULO_RES = { ok: 'a equipe dá conta', parcial: 'vai ser no sufoco', falhou: 'a equipe não dá conta' };
function recursosHtml(e, prev) {
  if (!e.recursos?.length) return '';
  const status = Object.fromEntries((prev?.recursos ?? []).map((r) => [r.id, r]));
  return `<div class="recursos">${e.recursos.map((id) => {
    const r = RECURSOS[id];
    const st = e.escala.length ? status[id]?.res : null;
    return `<span class="recurso ${st ? `r-${st}` : ''}" title="${r.nome} (${DIFICULDADES[r.dif].nome})${st ? `: ${ROTULO_RES[st]}` : ''}">${r.icone}<i>${'●'.repeat(r.dif)}</i></span>`;
  }).join('')}</div>`;
}

function medidor(q) {
  const c = conceito(q);
  return `<div class="medidor"><div class="q-${c.classe}" style="width:${q}%"></div></div><b class="t-${c.classe}">${q}%</b>`;
}

function conteudoAgenda() {
  const eventos = doDia();
  const planejando = estado.fase === 'planejamento';
  const livres = estado.equipe.filter((t) => !emCurso(estado, t) && !eventoDoServidor(estado, t.id, estado.dia) && suporteDoServidor(estado, t.id) == null).length;
  let h = planejando
    ? `<p class="dica">A agenda de hoje já foi lançada nos espaços. Escale a equipe de cada evento e toque em <b>Começar o dia</b>.
       Cada servidor trabalha <b>um turno por dia</b>, num evento ou de 🛟 suporte (corre para onde der problema). Livres agora: <b>${livres} de ${estado.equipe.length}</b>.</p>`
    : `<p class="dica">O dia está rodando. A escala fica fechada até o planejamento de amanhã.</p>`;
  const feitos = estado.hojeResultados ?? [];
  if (!eventos.length && !feitos.length) {
    h += `<p class="vazio">${fimDeSemana(estado.dia) ? 'Fim de semana sem eventos. A equipe agradece. 😴' : 'Nenhum evento hoje. Dia de organizar cabos.'}</p>`;
    return h;
  }
  for (let turno = 0; turno < 3; turno++) {
    const doTurno = eventos.filter((e) => e.turno === turno);
    const prontos = feitos.filter((r) => r.turno === turno);
    if (!doTurno.length && !prontos.length) continue;
    const agora = !planejando && estado.turno === turno;
    const sup = (estado.suporte?.[turno] ?? []).map((id) => estado.equipe.find((x) => x.id === id)?.nome.split(' ')[0]).filter(Boolean);
    h += `<h3 class="turno ${agora ? 'agora' : ''}">${turnoNome(turno)}${agora ? ' · agora' : ''}</h3>`;
    h += `<div class="suporte-linha"><span>🛟 Suporte: ${sup.length ? `<b>${esc(sup.join(', '))}</b>` : '<span class="sub">ninguém de plantão</span>'}</span>
      ${planejando ? `<button class="btn" data-acao="suporte" data-id="${turno}">Escalar suporte</button>` : ''}</div>`;
    if (estado.projeto || (estado.projetoEquipe?.[turno] ?? []).length) {
      const pj = (estado.projetoEquipe?.[turno] ?? []).map((id) => estado.equipe.find((x) => x.id === id)?.nome.split(' ')[0]).filter(Boolean);
      h += `<div class="suporte-linha"><span>📐 Projeto: ${pj.length ? `<b>${esc(pj.join(', '))}</b>` : '<span class="sub">ninguém no posto</span>'}</span>
        ${planejando && estado.projeto ? `<button class="btn" data-acao="projeto-turno" data-id="${turno}">Escalar no projeto</button>` : ''}</div>`;
    }
    h += prontos.map((r) => `<div class="cartao feito">
        <h3>${TIPOS_EVENTO[r.tipo].icone} ${esc(r.titulo)}</h3>
        <div class="linha"><b class="t-${r.conceito.classe}">${r.conceito.icone} ${r.conceito.nome} · ${r.qualidade}%</b>${r.ganho ? `<span class="sub">+${estrelas(r.ganho)}</span>` : ''}</div></div>`).join('');
    h += doTurno.map((e) => {
      const t = TIPOS_EVENTO[e.tipo];
      const prev = previsao(estado, e);
      const q = prev.qualidade;
      const nomes = equipeComPostos(e);
      return `<div class="cartao ${agora ? 'hoje' : ''}">
        <h3>${t.icone} ${esc(e.titulo)}</h3>
        <div class="sub">${esc(nomeLocal(e))} · ${esc(e.solicitante)}${e.parte ? ` · <b>evento de dois turnos</b>, cada parte com a sua equipe` : ''}</div>
        <div class="linha">${demandaHtml(e.tipo)}${recursosHtml(e, prev)}</div>
        <div class="linha"><span class="sub">${nomes || 'Ninguém escalado ainda'}</span></div>
        <div class="linha"><span class="sub">Satisfação esperada</span>${medidor(q)}</div>
        ${planejando ? `<div class="linha"><button class="btn azul" data-acao="escalar" data-id="${e.id}">Escalar equipe</button></div>` : ''}
      </div>`;
    }).join('');
  }
  return h;
}

// "🎙️ Ana · 🎥 Beto · apoio: Caio", com aviso de posto vazio.
function equipeComPostos(e) {
  if (!e.escala.length) return '';
  const nome = (id) => esc(estado.equipe.find((x) => x.id === id)?.nome.split(' ')[0] ?? '?');
  const partes = Object.entries(postosDoEvento(e)).map(([p, id]) => (id ? `${POSTOS[p].icone} ${nome(id)}` : `${POSTOS[p].icone} <span class="r-falhou">vazio</span>`));
  const apoio = e.escala.filter((id) => !postoDoServidor(e, id));
  if (apoio.length) partes.push(`🙋 apoio: ${apoio.map(nome).join(', ')}`);
  return partes.join(' · ');
}

function ondeEsta(t) {
  if (emCurso(estado, t)) return `📚 Em curso de ${ATRIBUTOS[t.cursoArea].nome} até ${nomeDia(t.treinandoAte - 1)}`;
  const ev = eventoDoServidor(estado, t.id, estado.dia);
  if (ev) return `🎬 Hoje: ${turnoNome(ev.turno)}, ${nomeLocal(ev)}`;
  const sup = suporteDoServidor(estado, t.id);
  if (sup != null) return `🛟 Hoje: suporte da ${TURNOS[sup].nome.toLowerCase()}`;
  return '🛠️ Na sala do SUAV';
}

function cartaoTecnico(t, { botoes = '' } = {}) {
  return `<div class="tecnico">
      <div class="avatar" style="background:${corDoNome(t.nome)}">${iniciais(t.nome)}</div>
      <div><h3>${esc(t.nome)}</h3><div class="sub">Forte em ${ATRIBUTOS[melhorArea(t)].nome}</div></div>
    </div>
    <div class="habs">${LISTA_ATRIBUTOS.map((a) => `<span title="${ATRIBUTOS[a].nome}: ${ATRIBUTOS[a].efeito}" class="${t.atributos[a] >= 8 ? 'alto' : t.atributos[a] <= 3 ? 'baixo' : ''}">${ATRIBUTOS[a].icone} <small>${ATRIBUTOS[a].nome.slice(0, 5)}</small> ${t.atributos[a]}</span>`).join('')}</div>
    ${t.energia != null && t.eventos != null ? `<div class="estado-tec"><span>⚡ Energia ${t.energia}%</span><span title="Felicidade">${rostoFelicidade(t.felicidade)} Felicidade ${t.felicidade}%</span><span>🎬 ${t.eventos} eventos</span></div>` : ''}
    ${botoes}`;
}

function conteudoEquipe() {
  let h = `<p class="dica">Você tem <b>${estrelas(estado.reconhecimento)}</b> de Reconhecimento. No fim do mês a Mesa Diretora reconhece o setor com mais <b>${estrelas(bonusMensal(estado.reputacao))}</b>. Toque num servidor no mapa para ver a ficha.</p>`;
  h += estado.equipe.map((t) => `<div class="cartao">${cartaoTecnico(t)}
      <div class="sub" style="margin-top:6px">${ondeEsta(t)}</div>
      <div class="linha"><button class="btn" data-acao="ficha" data-id="${t.id}">Ficha e cursos</button></div></div>`).join('');
  h += `<h3 style="margin:16px 0 8px">Servidores disponíveis este mês</h3><p class="dica">Cada servidor a mais custa mais caro (a Casa cede gente com cada vez mais dor no coração). Máximo de 10.</p>`;
  h += estado.candidatos.length
    ? estado.candidatos.map((c) => `<div class="cartao">${cartaoTecnico({ ...c, energia: null })}
      <div class="linha"><button class="btn sim" data-acao="contratar" data-id="${c.id}" ${estado.reconhecimento < custoRequisicao(estado, c) || estado.equipe.length >= 10 ? 'disabled' : ''}>Trazer para o setor por ${estrelas(custoRequisicao(estado, c))}</button></div></div>`).join('')
    : '<p class="vazio">Novos currículos chegam no começo do mês.</p>';
  return h;
}

// ---------- Projetos de evolução ----------
let espacoProjetos = 'p';
function projetoAtualHtml() {
  const pj = estado.projeto;
  if (!pj) return '<div class="cartao"><h3>📐 Posto de projeto livre</h3><div class="sub">Escolha um espaço e uma evolução abaixo para começar.</div></div>';
  const pct = Math.round((pj.feito / pj.total) * 100);
  const quem = (estado.projetoEquipe ?? []).flatMap((l, tn) => l.map((id) => `${TURNOS[tn].icone} ${esc(estado.equipe.find((x) => x.id === id)?.nome.split(' ')[0] ?? '?')}`));
  return `<div class="cartao hoje">
    <h3>📐 Em elaboração: ${esc(EVOLUCOES[pj.linha].niveis[pj.nivel - 1])}</h3>
    <div class="sub">${esc(ESPACOS_EVOLUCAO[pj.espaco].nome)} · recurso já pago · falta elaborar o projeto</div>
    <div class="linha"><span class="sub">Projeto</span>${medidor(pct)}</div>
    <div class="linha"><span class="sub">${quem.length ? `No posto hoje: ${quem.join(', ')}` : 'Ninguém no posto de projeto hoje. Escale na aba Agenda (até 2 por turno).'}</span></div>
  </div>`;
}

function conteudoCompras() {
  const esp = espacoProjetos;
  const fator = ESPACOS_EVOLUCAO[esp].fator;
  const linha = (l) => {
    const ev = EVOLUCOES[l];
    const n = nivelNoEspaco(estado, esp, l);
    const preco = precoProjeto(estado, esp, l);
    const emAndamento = estado.projeto?.espaco === esp && estado.projeto?.linha === l;
    const degraus = ev.niveis.map((nome, i) => `<div class="degrau ${i < n ? 'feito' : ''} ${i === n ? 'proximo' : ''}">
      <span>${i < n ? '✅' : i === n ? (emAndamento ? '📐' : '➡️') : '🔒'}</span> ${esc(nome)}${i > 0 ? ` <span class="sub">${estrelas(Math.round((ev.preco[i] * fator) / 5) * 5)}</span>` : ''}</div>`).join('');
    let botao = '<span class="etiqueta">Último nível</span>';
    if (emAndamento) botao = '<span class="etiqueta hoje">Projeto em elaboração</span>';
    else if (preco != null) botao = `<button class="btn sim" data-acao="comprar" data-id="${l}" ${estado.reconhecimento < preco || estado.projeto ? 'disabled' : ''}>Pagar ${estrelas(preco)} e começar o projeto</button>`;
    return `<div class="cartao">
      <h3>${ev.icone} ${ev.nome} · nível ${n} de ${ev.niveis.length}</h3>
      <div class="degraus">${degraus}</div>
      <div class="linha">${botao}</div>
    </div>`;
  };
  const grupo = (area, titulo) => {
    const ls = linhasDoEspaco(esp).filter((l) => EVOLUCOES[l].area === area);
    return ls.length ? `<h3 class="turno">${titulo}</h3>` + ls.map(linha).join('') : '';
  };
  const abas = ['p', 'a', '1', '2', '3', '4', '5', 'externo', 's'].map((k) => [k, ESPACOS_EVOLUCAO[k]]).map(([k, v]) => `<button class="chip ${k === esp ? 'ativo' : ''}" data-acao="espaco-projeto" data-id="${k}">${esc(v.nome)}</button>`).join('');
  return `<p class="dica">Cada espaço tem o seu equipamento, e todos começam no nível 1. Uma evolução precisa de duas coisas:
    o <b>recurso</b> (⭐ Reconhecimento trocado por dinheiro) e o <b>projeto</b>, elaborado por até ${MAX_PROJETO} servidores no
    posto de projeto da sala do SUAV (em vez de operar). Quanto mais ${ATRIBUTOS.projetos.icone} Projetos, mais rápido.
    Não dá para pular nível, e o posto faz um projeto de cada vez. Você tem <b>${estrelas(estado.reconhecimento)}</b>.</p>
    ${projetoAtualHtml()}
    <div class="postos-escolha" style="margin:10px 0">${abas}</div>`
    + (esp === 's' ? `<p class="dica">O computador do posto de projeto acelera todos os projetos: ${VELOCIDADE_PC_PROJETO.map((v, i) => `nível ${i + 1} ×${String(v).replace('.', ',')}`).join(', ')}.</p>` : '')
    + grupo('audio', `🎙️ Áudio · ${esc(ESPACOS_EVOLUCAO[esp].nome)}`) + grupo('video', `${esp === 's' ? '💻 Posto de projeto' : '🎥 Vídeo'} · ${esc(ESPACOS_EVOLUCAO[esp].nome)}`);
}

// 📨 SEM: o Sistema Eletrônico de Mensagens. Abrir a aba marca tudo como lido (as novas ficam destacadas).
const ICONE_SEM = { historia: '🏛️', relatorio: '📋', administracao: '📢', tecnologia: '🛠️', sistema: '💬' };
const textoSem = (t) => esc(t).replace(/\n/g, '<br>');
function conteudoNoticias() {
  const lista = estado.sem ?? [];
  const html = lista.map((m) => `<div class="mensagem ${m.lida ? '' : 'nova'} m-${m.tipo}">
      <div class="linha"><b>${ICONE_SEM[m.tipo] ?? '💬'} ${esc(m.assunto)}</b><small>${m.lida ? '' : '<span class="etiqueta hoje">nova</span> '}${nomeDia(m.dia)}</small></div>
      <div class="sub">De: ${esc(m.de)}</div>
      ${m.texto !== m.assunto ? `<div class="corpo">${textoSem(m.texto)}</div>` : ''}
    </div>`).join('');
  marcarLidas(estado);
  return `<p class="dica">📨 <b>SEM</b>, o Sistema Eletrônico de Mensagens da Casa. Toda noite chega o resumo do dia; a Administração escreve quando quer cobrar alguma coisa.</p>${html || '<p class="vazio">Nenhuma mensagem.</p>'}`;
}

function janelaMensagem(m) {
  if (!m) return;
  m.lida = true;
  abrirJanela(`<h2>📨 Nova mensagem no SEM</h2>
    <div class="mensagem m-${m.tipo}"><div class="linha"><b>${ICONE_SEM[m.tipo] ?? '💬'} ${esc(m.assunto)}</b></div>
    <div class="sub">De: ${esc(m.de)} · ${nomeDia(m.dia)}</div><div class="corpo">${textoSem(m.texto)}</div></div>
    <div class="rodape"><button class="btn sim" data-acao="fechar">Vamos ao trabalho ▶</button></div>`);
}

function desenharConteudo() {
  const f = { agenda: conteudoAgenda, equipe: conteudoEquipe, compras: conteudoCompras, noticias: conteudoNoticias }[aba];
  $('#conteudo').innerHTML = f();
}

// ---------- Mapa ----------
// No planejamento a equipe fica na sala do setor e cada espaço mostra a sua agenda do dia.
// Com o dia rodando, quem trabalha no turno atual vai até o espaço do evento (ou sai de van).
function sincronizarMapa() {
  if (!cena) return;
  const eventos = doDia();
  const operando = estado.fase === 'operacao' && estado.turno < 3;
  const agora = operando ? eventos.filter((e) => e.turno === estado.turno) : [];
  // Assento extra da cabine: nas grandes é o lugar do apoio; nas multiuso é o PC, quando há um segundo operador.
  // O primeiro da escala sem posto senta lá.
  const apoioNaCabine = new Set(agora.filter((e) => e.sala !== 'externo')
    .map((e) => e.escala.find((id) => !postoDoServidor(e, id))).filter(Boolean));
  // Na sala do SUAV: quem está no projeto do turno senta numa das 2 mesas de projeto; os demais, cada um na sua estação.
  const noProjeto = operando ? (estado.projetoEquipe?.[estado.turno] ?? []) : [];
  cena.definirEstacoes(estado.equipe.length);
  cena.definirExibicao(Object.fromEntries(['p', 'a', '1', '2', '3', '4', '5'].map((s) => [s, estado.equipamentos?.[s]?.exibicao ?? 1])));
  cena.definirMesas(Object.fromEntries(['p', 'a', '1', '2', '3', '4', '5'].map((s) => [s, estado.equipamentos?.[s]?.mesa ?? 1])));
  cena.sincronizarEquipe(estado.equipe.map((t, i) => {
    if (emCurso(estado, t)) return { id: t.id, nome: t.nome, sala: SALA_TREINO };
    const ev = agora.find((e) => e.escala.includes(t.id));
    if (!ev) {
      const k = noProjeto.indexOf(t.id);
      return { id: t.id, nome: t.nome, sala: SALA_BASE, posto: k >= 0 ? `projeto${k}` : `mesa${i}` };
    }
    const posto = postoDoServidor(ev, t.id) ?? (apoioNaCabine.has(t.id) ? 'apoio' : null);
    return { id: t.id, nome: t.nome, sala: ev.sala, posto };
  }));
  const publico = {};
  const linhas = {};
  for (const e of eventos) {
    const sala = e.sala === 'externo' ? SALA_DOCA : e.sala;
    const marca = operando && e.turno === estado.turno ? '▶ ' : operando && e.turno < estado.turno ? '✓ ' : '';
    const nome = e.sala === 'externo' ? 'Externo' : TIPOS_EVENTO[e.tipo].nome;
    (linhas[sala] ??= []).push(`${marca}${TURNOS[e.turno].icone} ${nome}${e.parte ? ` (${e.parte}ª)` : ''}`);
  }
  for (const s of ['p', 'a', '1', '2', '3', '4', '5', SALA_DOCA]) cena.definirRotulo(s, linhas[s]?.join('\n') ?? null);
  for (const e of agora) if (e.sala !== 'externo') publico[e.sala] = 4 + TIPOS_EVENTO[e.tipo].equipe[1] * 4;
  cena.definirPublico(publico);
}

function atualizarTudo() {
  desenharTopo();
  desenharAbas();
  desenharConteudo();
  sincronizarMapa();
  salvar();
}

// ---------- Janelas ----------
function abrirJanela(html) {
  const j = $('#janela');
  j.innerHTML = `<div class="caixa">${html}</div>`;
  j.classList.remove('escondido');
}
function fecharJanela() {
  $('#janela').classList.add('escondido');
  $('#janela').innerHTML = '';
  cena?.destacar(null);
}

let eventoEscalando = null;
let eventoEscaladoTipo = null;
function janelaEscala(id) {
  eventoEscalando = id;
  const e = estado.agenda.find((x) => x.id === id);
  if (!e) return fecharJanela();
  const t = TIPOS_EVENTO[e.tipo];
  const prev = previsao(estado, e);
  const ex = exigencia(estado);
  eventoEscaladoTipo = e.tipo;
  const linhas = estado.equipe.map((tec) => {
    const marcado = e.escala.includes(tec.id);
    const livre = marcado || tecnicoLivre(estado, tec.id, e.dia, e.id);
    const motivo = !livre ? motivoOcupado(tec, e.dia) : '';
    return `<div class="escolha ${marcado ? 'marcado' : ''} ${!livre ? 'bloqueado' : ''}" data-acao="${livre ? 'alternar' : ''}" data-id="${tec.id}">
      <div class="avatar" style="background:${corDoNome(tec.nome)}">${iniciais(tec.nome)}</div>
      <div class="info"><b>${esc(tec.nome)}</b> ${motivo ? `<span class="etiqueta">${motivo}</span>` : ''}
        <div class="demandas">${[...Object.keys(t.demanda), 'foco', 'reparo', 'relacionamento', 'pontualidade'].map((a) => `<span title="${ATRIBUTOS[a].nome}">${ATRIBUTOS[a].icone} ${tec.atributos[a]}</span>`).join('')}
        <span>⚡ ${tec.energia}%</span><span title="Felicidade">${rostoFelicidade(tec.felicidade)} ${tec.felicidade}%</span></div></div>
      <div>${marcado ? '✅' : '⬜'}</div></div>
      ${marcado ? `<div class="postos-escolha">${[...Object.keys(postosDoEvento(e)), null].map((p) => {
        const ativo = postoDoServidor(e, tec.id) === p;
        return `<button class="chip ${ativo ? 'ativo' : ''}" data-acao="posto" data-id="${tec.id}" data-posto="${p ?? ''}">${p ? `${POSTOS[p].icone} ${POSTOS[p].curto}` : '🙋 Apoio'}</button>`;
      }).join('')}</div>` : ''}`;
  }).join('');
  const postos = postosDoEvento(e);
  const externo = t.local === 'externo';
  const cabine = `<div class="cabine"><b>${externo ? '🚐 Postos no externo' : '🎚️ Cabine'}</b> ${Object.entries(postos).map(([p, idp]) => {
    const quem = idp ? estado.equipe.find((x) => x.id === idp) : null;
    return `<span class="posto ${quem ? '' : 'vazio'}">${POSTOS[p].icone} ${POSTOS[p].nome}: <b>${quem ? esc(quem.nome.split(' ')[0]) : 'vazio'}</b></span>`;
  }).join('')}
    <div class="sub">${externo ? 'Evento externo: não tem imprevisto durante o evento. Conta o que já está planejado: carregar a van e operar os recursos. Quem não está num posto fica de apoio.' : Object.keys(postos).length > 1 ? 'Um operador no posto de áudio e outro no de vídeo.' : 'Sala multiuso: um posto só, que opera áudio e vídeo.'}${externo ? '' : ' Quem sobra fica de apoio e é o primeiro a correr quando surge um imprevisto. Se um operador precisar largar o posto, a operação dele fica descoberta.'}</div></div>`;
  abrirJanela(`
    <h2>${t.icone} ${esc(e.titulo)}</h2>
    <div class="sub">${esc(nomeLocal(e))} · ${turnoNome(e.turno)} · ${t.equipe[0] === maxEquipe(e.tipo) ? `precisa de ${t.equipe[0]} servidores` : `precisa de ${t.equipe[0]} a ${maxEquipe(e.tipo)} servidores`}${t.local !== 'externo' ? ` (cabem ${maxEquipe(e.tipo)} na cabine)` : ''} · cada um gasta ${t.cansaco}% de energia</div>
    <div class="previsao">
      <div class="area"><span><b>Satisfação esperada do organizador</b></span>${medidor(prev.qualidade)}</div>
      ${Object.entries(t.demanda).map(([a, d]) => `<div class="area"><span>${AREAS[a].icone} ${AREAS[a].nome} (${Math.round(d * ex)})</span>${medidor(Math.round(prev.porArea[a] * 100))}</div>`).join('')}
      ${e.escala.length && prev.postosSemNinguem.length ? `<div class="sub" style="margin-top:6px;color:#ffb4b4">${prev.postosSemNinguem.map((p) => POSTOS[p].nome).join(' e ')} sem operador!</div>` : ''}
      ${prev.faltam ? `<div class="sub" style="margin-top:6px;color:#ffb4b4">Falta${prev.faltam > 1 ? 'm' : ''} ${prev.faltam} servidor${prev.faltam > 1 ? 'es' : ''} para o mínimo.</div>` : ''}
      ${e.recursos?.length ? `<div class="sub" style="margin-top:8px"><b>Recursos do evento</b></div>${e.recursos.map((id) => {
        const r = RECURSOS[id];
        const st = prev.recursos.find((x) => x.id === id);
        const quem = st?.quem ? estado.equipe.find((x) => x.id === st.quem)?.nome.split(' ')[0] : null;
        return `<div class="area"><span>${r.icone} ${r.nome} <i class="dif">${'●'.repeat(r.dif)}</i></span>
          <span class="r-${st?.res ?? 'falhou'}">${e.escala.length ? `${ROTULO_RES[st.res]}${quem ? ` (${esc(quem)})` : ''}` : 'escale alguém'}</span>
          <span class="sub">${r.testa.map((a) => ATRIBUTOS[a].icone).join(' ')}</span></div>`;
      }).join('')}` : ''}
      ${riscosHtml(prev.riscos, t)}
    </div>
    ${cabine}
    ${linhas}
    <div class="rodape"><button class="btn sim" data-acao="fechar">Pronto</button></div>`);
}

function riscosHtml(r, t) {
  if (!r || !t) return '';
  const itens = [];
  if (r.atraso >= 0.15) itens.push(`⏰ ${Math.round(r.atraso * 100)}% de chance de alguém atrasar`);
  if (t.local !== 'externo' && r.foco && r.foco < 4) itens.push('🎯 Equipe pouco focada: mais chance de imprevisto');
  if (t.local !== 'externo' && r.reparo && r.reparo < 4) itens.push('🔧 Ninguém bom de reparo: se quebrar, vai doer');
  if (r.relacionamento >= 8) itens.push('🤝 Tem gente boa de conversa: o gabinete vai sair feliz');
  return itens.length ? `<div class="sub" style="margin-top:8px">${itens.map((i) => `<div>${i}</div>`).join('')}</div>` : '';
}

function motivoOcupado(tec, dia) {
  if (emCurso(estado, tec, dia)) return 'em curso';
  const outro = eventoDoServidor(estado, tec.id, dia);
  if (outro) return `já trabalha: ${TURNOS[outro.turno].nome.toLowerCase()}, ${outro.sala === 'externo' ? 'externo' : nomeLocal(outro)}`;
  if (projetoDoServidor(estado, tec.id) != null) return `projeto da ${TURNOS[projetoDoServidor(estado, tec.id)].nome.toLowerCase()}`;
  const sup = suporteDoServidor(estado, tec.id);
  return sup != null ? `suporte da ${TURNOS[sup].nome.toLowerCase()}` : 'ocupado';
}

// Plantão de suporte: quem fica na sala do setor pronto para correr para onde der problema.
let turnoSuporte = null;
function janelaSuporte(turno) {
  turnoSuporte = turno;
  const lista = estado.suporte?.[turno] ?? [];
  const linhas = estado.equipe.map((tec) => {
    const marcado = lista.includes(tec.id);
    const livre = marcado || tecnicoLivre(estado, tec.id, estado.dia, null, turno);
    return `<div class="escolha ${marcado ? 'marcado' : ''} ${!livre ? 'bloqueado' : ''}" data-acao="${livre ? 'alternar-suporte' : ''}" data-id="${tec.id}">
      <div class="avatar" style="background:${corDoNome(tec.nome)}">${iniciais(tec.nome)}</div>
      <div class="info"><b>${esc(tec.nome)}</b> ${!livre ? `<span class="etiqueta">${motivoOcupado(tec, estado.dia)}</span>` : ''}
        <div class="demandas">${['audio', 'video', 'reparo', 'organizacao', 'projetos'].map((a) => `<span title="${ATRIBUTOS[a].nome}">${ATRIBUTOS[a].icone} ${tec.atributos[a]}</span>`).join('')}
        <span>⚡ ${tec.energia}%</span></div></div>
      <div>${marcado ? '✅' : '⬜'}</div></div>`;
  }).join('');
  abrirJanela(`
    <h2>🛟 Suporte da ${TURNOS[turno].nome.toLowerCase()}</h2>
    <p class="dica">Quem fica de suporte espera na sala do SUAV e corre para qualquer evento do turno quando acontece um imprevisto
      (mídia ou música de última hora, falha de áudio ou de vídeo).
      Os imprevistos de um turno acontecem ao mesmo tempo, então cada um atende só um. Se faltar suporte,
      quem resolve é alguém da equipe do evento, e a operação de áudio ou vídeo dele fica sem ninguém enquanto isso. Bons de suporte: ${ATRIBUTOS.reparo.icone} Reparo, ${ATRIBUTOS.audio.icone} Áudio e ${ATRIBUTOS.video.icone} Vídeo.</p>
    ${linhas}
    <div class="rodape"><button class="btn sim" data-acao="fechar">Pronto</button></div>`);
}

let turnoProjeto = null;
function janelaProjeto(turno) {
  turnoProjeto = turno;
  const pj = estado.projeto;
  if (!pj) return fecharJanela();
  const lista = estado.projetoEquipe?.[turno] ?? [];
  const falta = pj.total - pj.feito;
  const linhas = estado.equipe.map((tec) => {
    const marcado = lista.includes(tec.id);
    const livre = marcado || tecnicoLivre(estado, tec.id, estado.dia, null, null, turno);
    const turnos = Math.ceil(falta / Math.max(0.5, rendimentoProjeto(tec, estado)));
    return `<div class="escolha ${marcado ? 'marcado' : ''} ${!livre ? 'bloqueado' : ''}" data-acao="${livre ? 'alternar-projeto' : ''}" data-id="${tec.id}">
      <div class="avatar" style="background:${corDoNome(tec.nome)}">${iniciais(tec.nome)}</div>
      <div class="info"><b>${esc(tec.nome)}</b> ${!livre ? `<span class="etiqueta">${motivoOcupado(tec, estado.dia)}</span>` : ''}
        <div class="demandas"><span>${ATRIBUTOS.projetos.icone} Projetos ${tec.atributos.projetos}</span><span>⚡ ${tec.energia}%</span>
        <span>sozinho terminaria em ~${turnos} turno${turnos > 1 ? 's' : ''}</span></div></div>
      <div>${marcado ? '✅' : '⬜'}</div></div>`;
  }).join('');
  abrirJanela(`
    <h2>📐 Posto de projeto · ${TURNOS[turno].nome.toLowerCase()}</h2>
    <p class="dica">${esc(EVOLUCOES[pj.linha].niveis[pj.nivel - 1])} no ${esc(ESPACOS_EVOLUCAO[pj.espaco].nome)}: ${Math.round((pj.feito / pj.total) * 100)}% pronto.
      Quem fica no posto de projeto passa o turno na sala do SUAV elaborando o projeto, em vez de operar.
      Cabem até ${MAX_PROJETO}: com dois, o projeto anda no dobro da velocidade.</p>
    ${linhas}
    <div class="rodape"><button class="btn sim" data-acao="fechar">Pronto</button></div>`);
}

function janelaFicha(id) {
  const t = estado.equipe.find((x) => x.id === id);
  if (!t) return;
  cena?.destacar(id);
  const emCurso = t.treinandoAte && estado.dia < t.treinandoAte;
  abrirJanela(`
    ${cartaoTecnico(t)}
    <div class="sub" style="margin-top:8px">${ondeEsta(t)}</div>
    <div class="atributos-lista">${LISTA_ATRIBUTOS.map((a) => `<div><span>${ATRIBUTOS[a].icone} <b>${ATRIBUTOS[a].nome}</b></span>
      <div class="medidor"><div class="${t.atributos[a] >= 8 ? 'q-otimo' : t.atributos[a] >= 5 ? 'q-bom' : t.atributos[a] >= 3 ? 'q-medio' : 'q-ruim'}" style="width:${t.atributos[a] * 10}%"></div></div><b>${t.atributos[a]}</b>
      <small>${ATRIBUTOS[a].efeito}</small></div>`).join('')}</div>
    <h3 style="margin:14px 0 4px">Mandar para um curso</h3>
    <p class="dica">${estrelas(CUSTO_CURSO)}, ${DIAS_CURSO} dias na sala de Treinamento, +2 no atributo escolhido. Pontualidade não tem curso.</p>
    <div class="linha" style="display:flex;gap:6px;flex-wrap:wrap">
      ${LISTA_ATRIBUTOS.filter((a) => a !== 'pontualidade').map((a) => `<button class="btn azul" title="${ATRIBUTOS[a].efeito}" data-acao="treinar" data-id="${t.id}" data-area="${a}" ${emCurso || estado.reconhecimento < CUSTO_CURSO || t.atributos[a] >= 10 ? 'disabled' : ''}>${ATRIBUTOS[a].icone} ${ATRIBUTOS[a].nome}</button>`).join('')}
    </div>
    <div class="rodape">
      <button class="btn nao" data-acao="dispensar" data-id="${t.id}">Dispensar</button>
      <button class="btn sim" data-acao="fechar">Fechar</button>
    </div>`);
}

function imprevistoHtml(i) {
  const im = IMPREVISTOS[i.id];
  const quem = i.nome ? `${esc(i.nome)}${i.suporte ? ' (suporte, veio do setor)' : i.deOutraCabine ? ` (veio ${/^Sala/.test(i.deOutraCabine) ? 'da' : 'do'} ${esc(i.deOutraCabine)} e demorou mais)` : ''}` : 'ninguém';
  const fim = { ok: `✅ ${quem} resolveu`, parcial: `⚠️ ${quem} resolveu pela metade`, falhou: i.nome ? `❌ ${quem} não deu conta` : '❌ ninguém pôde ajudar' }[i.res];
  const larga = i.descoberto?.length ? ` <span class="r-parcial">${i.posto ? `Largou o ${POSTOS[i.posto].nome.toLowerCase()}. ` : ''}Enquanto isso, ${i.descoberto.map((a) => (a === 'audio' ? 'o áudio' : 'o vídeo')).join(' e ')} ${i.descoberto.length > 1 ? 'ficaram' : 'ficou'} sem operação.</span>` : '';
  return `${im.icone} <b>${im.nome}</b>: ${esc(i.texto)} <b class="r-${i.res}">${fim}</b>${larga}`;
}

function janelaRelatorio(rel) {
  const evs = rel.eventos.map((r) => `
    <div class="resultado" style="border-color:var(--${{ otimo: 'verde', bom: 'azul', medio: 'laranja', ruim: 'vermelho' }[r.conceito.classe]})">
      <b>${TURNOS[r.turno].icone} ${TIPOS_EVENTO[r.tipo].icone} ${esc(r.titulo)}</b><br>
      <span class="t-${r.conceito.classe}">Organizador ${r.conceito.icone} <b>${r.conceito.nome}</b> · satisfação ${r.qualidade}%</span>
      · reputação ${r.deltaRep > 0 ? '+' : ''}${r.deltaRep}${r.ganho ? ` · <b style="color:var(--destaque)">+${estrelas(r.ganho)}</b>` : ''}
      <ul>${[...(r.recursos ?? []).filter((x) => x.res !== 'ok').map((x) => `${RECURSOS[x.id].icone} ${RECURSOS[x.id].nome}: <b class="r-${x.res}">${ROTULO_RES[x.res].replace('vai ser', 'foi').replace('dá conta', 'deu conta')}</b>`),
        ...(r.imprevistos ?? []).map(imprevistoHtml),
        ...r.incidentes.map((i) => `${ATRIBUTOS[i.area]?.icone ?? '⚠️'} ${esc(i.texto)}`), r.conversa && esc(r.conversa), r.elogio, ...r.evolucoes.map((x) => `⭐ ${esc(x)}`)].filter(Boolean).map((x) => `<li>${x}</li>`).join('')}</ul>
    </div>`).join('');
  const mes = rel.mes ? `<div class="resultado"><b>📅 Virada do mês</b><ul><li>A Mesa Diretora reconheceu o setor: +${estrelas(rel.mes.bonus)}</li><li>Tem servidores novos disponíveis na aba Equipe.</li></ul></div>` : '';
  const pjs = (rel.projeto ?? []).map((p) => `<li>${TURNOS[p.turno ?? 0]?.icone ?? ''} ${esc(EVOLUCOES[p.linha].niveis[p.nivel - 1])} (${esc(ESPACOS_EVOLUCAO[p.espaco].nome)}): ${p.concluido ? '<b class="r-ok">concluído! 🎉</b>' : `${p.pct}% pronto`}</li>`).join('');
  const projetoHtml = pjs ? `<div class="resultado" style="border-color:var(--azul)"><b>📐 Posto de projeto</b><ul>${pjs}</ul></div>` : '';
  const novas = (estado.sem ?? []).filter((m) => !m.lida && m.dia === rel.dia + 1 && ['administracao', 'tecnologia'].includes(m.tipo));
  const semHtml = novas.length ? `<div class="resultado" style="border-color:var(--laranja)"><b>📨 Chegou no SEM</b><ul>${novas.map((m) => `<li>${ICONE_SEM[m.tipo]} <b>${esc(m.de)}</b>: ${esc(m.assunto)}</li>`).join('')}</ul></div>` : '';
  const avisos = rel.avisos.length ? `<div class="resultado"><b>📌 Avisos</b><ul>${rel.avisos.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></div>` : '';
  const fim = rel.fim ? `<div class="resultado" style="border-color:var(--destaque)"><b>${rel.fim.tipo === 'vitoria' ? '🏆' : '📉'} ${esc(rel.fim.texto)}</b></div>` : '';
  abrirJanela(`
    <h2>Fim do dia</h2>
    <div class="sub">${nomeDia(rel.dia)}</div>
    ${evs || '<p class="dica" style="margin-top:10px">Nenhum evento hoje. A equipe organizou os cabos (de novo).</p>'}
    ${!rel.fim ? `<div class="resultado" style="border-color:var(--destaque)"><b>📅 A agenda de amanhã foi lançada</b><ul><li>${nomeDia(rel.dia + 1)}: ${rel.amanha ? `${rel.amanha} ${rel.amanha > 1 ? 'eventos' : 'evento'} nos espaços. Hora de planejar quem vai em cada turno.` : 'nenhum evento. Folga merecida!'}</li></ul></div>` : ''}
    ${semHtml}${projetoHtml}${mes}${avisos}${fim}
    <div class="rodape">${rel.fim ? '<button class="btn azul" data-acao="novo">Jogar de novo</button>' : ''}
      <button class="btn sim" data-acao="fechar">${rel.fim ? 'Ver o setor' : 'Planejar o dia seguinte ▶'}</button></div>`);
}

function janelaTitulo() {
  const salvo = carregar();
  abrirJanela(`
    <div class="titulo">
      <h1>SUAV</h1>
      <div class="sub">Suporte Audiovisual da Assembleia Legislativa</div>
      <label class="sub" for="nome">Nome do(a) gestor(a)</label>
      <input id="nome" maxlength="24" value="${esc(salvo?.gestor ?? '')}" placeholder="Seu nome" />
      <div class="botoes">
        ${salvo && !salvo.fim ? `<button class="btn sim" data-acao="continuar">Continuar (${nomeDia(salvo.dia)})</button>` : ''}
        <button class="btn ${salvo && !salvo.fim ? 'azul' : 'sim'}" data-acao="novo">Começar um ano novo</button>
      </div>
      <div class="regras">
        Você é o gestor da equipe de audiovisual da Casa. No fim de cada dia, a agenda do dia seguinte
        é lançada nos espaços. <b>Planeje</b> quem trabalha em cada evento: o dia tem 3 turnos (manhã, tarde
        e noite) e cada servidor trabalha só um. Depois é só acompanhar o dia rodando. Trabalho bem feito rende <b>⭐ Reconhecimento</b>, que você troca por
        <b>novos servidores</b>, <b>cursos</b> e <b>investimento em equipamento</b>. Eventos bons também dão reputação,
        que abre eventos maiores. Chegue ao fim do ano com a reputação de pé.
      </div>
      <div class="versao">versão ${__VERSAO__}</div>
    </div>`);
}

// ---------- O dia rodando ----------
function comecarDia() {
  if (estado.fim || estado.fase !== 'planejamento') return;
  const semEquipe = doDia().filter((e) => e.escala.length === 0);
  if (semEquipe.length && !comecarDia.confirmado) {
    comecarDia.confirmado = true;
    avisar(`${semEquipe.length} evento${semEquipe.length > 1 ? 's' : ''} sem ninguém escalado! Toque de novo em "Começar o dia" para seguir assim mesmo.`);
    setTimeout(() => { comecarDia.confirmado = false; }, 4000);
    return;
  }
  comecarDia.confirmado = false;
  iniciarDia(estado);
  aba = 'agenda';
  atualizarTudo();
  agendarTurno();
}

function pararRelogio() {
  if (relogio) clearTimeout(relogio.timer);
  relogio = null;
}

// Cada turno dura alguns segundos na tela (menos quando não tem evento), com a barrinha andando.
// No meio do turno surgem os imprevistos: o relógio para e o gestor decide quem resolve cada um.
function agendarTurno() {
  pararRelogio();
  if (estado.turnoAberto) return meioTurno(); // recarregou a página no meio das decisões
  const temEvento = doDia().some((e) => e.turno === estado.turno);
  const duracao = temEvento ? DURACAO_TURNO : 1500;
  relogio = { inicio: performance.now(), duracao, timer: setTimeout(meioTurno, duracao / 2), meio: true };
  animarRelogio();
}
function animarRelogio() {
  const anima = () => {
    const barra = document.getElementById('progresso-turno');
    if (!relogio || relogio.seguir) return;
    if (barra) barra.style.width = `${Math.min(100, ((performance.now() - relogio.inicio) / relogio.duracao) * 100)}%`;
    if (!relogio.pausado) requestAnimationFrame(anima);
  };
  anima();
}

function meioTurno() {
  const duracao = relogio?.duracao ?? DURACAO_TURNO;
  pararRelogio();
  const pend = abrirTurno(estado, sorteio) ?? [];
  salvar();
  if (pend.length) {
    // O turno para e aparece um ❗ em cima de cada espaço com imprevisto. Clicar no ❗ mostra o que houve.
    relogio = { inicio: performance.now() - duracao / 2, duracao, pausado: true };
    atualizarAlertas();
    desenharTopo();
    animarRelogio();
  } else retomarTurno(duracao);
}

// ❗ no mapa: vermelho enquanto o imprevisto espera a decisão; amarelo com alguém indo resolver; some quando o turno fecha.
function atualizarAlertas() {
  const alertas = {};
  if (estado.turnoAberto) {
    for (const ev of eventosDoTurno(estado)) {
      if (!ev.andamento?.imprevistos?.length || ev.sala === 'externo') continue;
      alertas[ev.sala] = relogio?.pausado ? 'novo' : 'atendendo';
    }
  }
  cena?.definirAlertas(alertas);
}

function retomarTurno(duracao = DURACAO_TURNO) {
  pararRelogio();
  relogio = { inicio: performance.now() - duracao / 2, duracao, timer: setTimeout(passarTurno, duracao / 2) };
  animarRelogio();
}

const ORIGEM = {
  suporte: { icone: '🛟', texto: (o) => 'suporte, vem da sala do setor (rápido)' },
  apoio: { icone: '🙋', texto: (o) => 'apoio do próprio evento' },
  outro: { icone: '🏃', texto: (o) => `vem ${/^Sala/.test(o.sala) ? 'da' : 'do'} ${esc(o.sala)} e demora mais${o.descobre?.length ? `; lá ${descobreTexto(o.descobre)}` : ''}` },
  operador: { icone: '🎚️', texto: (o) => `larga o ${POSTOS[o.posto].nome.toLowerCase()}: ${descobreTexto(o.descobre)}` },
};
const descobreTexto = (areas) => (areas.length ? `${areas.map((a) => (a === 'audio' ? 'o áudio' : 'o vídeo')).join(' e ')} ${areas.length > 1 ? 'ficam' : 'fica'} sem operação` : 'ninguém fica sem operação');
const PREVISTO = { ok: '✅ dá conta', parcial: '⚠️ no sufoco', falhou: '❌ não dá conta' };

let salaImprevisto = null; // espaço do ❗ clicado (null: todos)
function janelaImprevistos(sala = salaImprevisto) {
  if (!estado.turnoAberto) return;
  salaImprevisto = sala;
  const blocos = eventosDoTurno(estado).filter((ev) => !sala || ev.sala === sala).flatMap((ev) => (ev.andamento?.imprevistos ?? []).map((x, idx) => {
    const im = IMPREVISTOS[x.id];
    const ops = opcoesImprevisto(estado, ev.id, idx);
    const linha = (o) => `<div class="escolha ${x.escolha === o.quem ? 'marcado' : ''}" data-acao="mandar" data-id="${o.quem}" data-ev="${ev.id}" data-idx="${idx}">
        <div class="avatar" style="background:${corDoNome(estado.equipe.find((t) => t.id === o.quem)?.nome ?? '')}">${ORIGEM[o.origem].icone}</div>
        <div class="info"><b>${esc(o.nome)}</b> <span class="sub">${ORIGEM[o.origem].texto(o)}</span>
          <div class="demandas"><span class="r-${o.previsto}">${PREVISTO[o.previsto]}</span></div></div>
        <div>${x.escolha === o.quem ? '✅' : '⬜'}</div></div>`;
    return `<div class="imprevisto-bloco">
      <h3>${im.icone} ${im.nome} <i class="dif">${'●'.repeat(im.dif)}</i></h3>
      <div class="sub">${TIPOS_EVENTO[ev.tipo].icone} ${esc(ev.titulo)} · ${esc(nomeLocal(ev))}</div>
      <div class="sub" style="margin:4px 0">${esc(x.texto)}</div>
      ${ops.map(linha).join('') || '<div class="sub r-falhou">Ninguém disponível para resolver.</div>'}
      <div class="escolha ${!x.escolha ? 'marcado' : ''}" data-acao="mandar" data-id="" data-ev="${ev.id}" data-idx="${idx}">
        <div class="avatar" style="background:#555">🤷</div>
        <div class="info"><b>Deixar a equipe do evento se virar</b> <div class="sub">o apoio resolve se der; senão, o melhor operador larga o posto</div></div>
        <div>${!x.escolha ? '✅' : '⬜'}</div></div>
    </div>`;
  }));
  abrirJanela(`
    <h2>⚠️ Imprevisto${blocos.length > 1 ? 's' : ''} no turno da ${TURNOS[estado.turno].nome.toLowerCase()}!</h2>
    <div class="sub">Decida quem resolve. O suporte vem rápido da sala do setor; puxar alguém de outro espaço demora mais
      e, se for operador, deixa a operação de lá descoberta. Suporte e gente de outro espaço só atendem um imprevisto cada.</div>
    ${blocos.join('')}
    <div class="rodape">${relogio?.pausado ? '<button class="btn" data-acao="fechar">Ver o mapa</button> <button class="btn sim" data-acao="seguir-turno">Seguir o turno ▶</button>' : '<button class="btn sim" data-acao="fechar">Fechar</button>'}</div>`);
}

function seguirTurno() {
  fecharJanela();
  if (!relogio?.pausado) return;
  relogio.pausado = false;
  // Quem foi mandado corre até o espaço do imprevisto.
  for (const ev of eventosDoTurno(estado)) {
    for (const x of ev.andamento?.imprevistos ?? []) {
      if (x.escolha && ev.sala !== 'externo' && x.origem !== 'apoio') cena?.enviarPara(x.escolha, ev.sala);
    }
  }
  salvar();
  retomarTurno(relogio?.duracao ?? DURACAO_TURNO);
  atualizarAlertas();
  desenharTopo();
}

function passarTurno() {
  pararRelogio();
  const r = fecharTurno(estado, sorteio);
  if (!r) return;
  atualizarAlertas(); // imprevistos resolvidos: o ❗ some
  // Quem largou o posto ou veio de longe aparece correndo; os balões mostram a satisfação.
  let correu = false;
  for (const ev of r.eventos) {
    const sala = ev.sala === 'externo' ? SALA_DOCA : ev.sala;
    for (const i of ev.imprevistos ?? []) {
      if (i.quem && ev.sala !== 'externo' && !i.decidido && i.descoberto?.length) { cena?.enviarPara(i.quem, sala); correu = true; }
    }
    cena?.balao(sala, `${ev.conceito.icone} ${ev.conceito.nome} ${ev.qualidade}%`, ev.conceito.classe);
  }
  if (r.projeto) cena?.balao(SALA_BASE, r.projeto.concluido ? '🎉 Projeto concluído!' : `📐 Projeto ${r.projeto.pct}%`, r.projeto.concluido ? 'otimo' : 'bom');
  salvar(); // a tela só muda para o próximo turno depois da pausa
  const seguir = () => {
    atualizarTudo();
    if (r.fimDoDia) janelaRelatorio(r.fimDoDia);
    else agendarTurno();
  };
  relogio = { inicio: performance.now(), duracao: 1, timer: setTimeout(seguir, correu ? 3000 : 1800), seguir };
}

// ---------- Ações ----------
function comecar(novo) {
  const nome = $('#nome')?.value.trim() || 'Gestor(a)';
  if (novo || !carregar()) {
    sorteio = criarSorteio();
    estado = novoJogo(sorteio, nome);
  } else {
    estado = carregar();
    sorteio = criarSorteio(Date.now());
  }
  aba = 'agenda';
  fecharJanela();
  atualizarTudo();
  if (novo) janelaMensagem(estado.sem?.find((m) => m.tipo === 'historia')); // a historinha de abertura
  if (estado.fase === 'operacao' && !estado.fim) agendarTurno(); // retoma o turno de onde parou
}

document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-acao]');
  if (!el || !el.dataset.acao) return;
  const { acao, id } = el.dataset;
  switch (acao) {
    case 'aba': aba = id; desenharAbas(); desenharConteudo(); break;
    case 'escalar': janelaEscala(id); break;
    case 'posto': resultado(definirPosto(estado, eventoEscalando, id, el.dataset.posto || null)); janelaEscala(eventoEscalando); atualizarTudo(); break;
    case 'alternar': resultado(alternarEscala(estado, eventoEscalando, id)); janelaEscala(eventoEscalando); atualizarTudo(); break;
    case 'ficha': janelaFicha(id); break;
    case 'suporte': janelaSuporte(Number(id)); break;
    case 'alternar-suporte': resultado(alternarSuporte(estado, turnoSuporte, id)); janelaSuporte(turnoSuporte); atualizarTudo(); break;
    case 'treinar': if (resultado(treinar(estado, id, el.dataset.area))) { atualizarTudo(); janelaFicha(id); } break;
    case 'dispensar': if (resultado(dispensar(estado, id))) { fecharJanela(); atualizarTudo(); } break;
    case 'contratar': if (resultado(contratar(estado, id))) atualizarTudo(); break;
    case 'comprar': if (resultado(iniciarProjeto(estado, espacoProjetos, id))) atualizarTudo(); break;
    case 'espaco-projeto': espacoProjetos = id; desenharConteudo(); break;
    case 'projeto-turno': janelaProjeto(Number(id)); break;
    case 'alternar-projeto': resultado(alternarProjeto(estado, turnoProjeto, id)); janelaProjeto(turnoProjeto); atualizarTudo(); break;
    case 'comecar-dia': comecarDia(); break;
    case 'adiantar':
      if (relogio?.seguir) { clearTimeout(relogio.timer); relogio.seguir(); }
      else if (relogio?.pausado) seguirTurno();
      else if (relogio?.meio) { clearTimeout(relogio.timer); meioTurno(); }
      else if (relogio) passarTurno();
      break;
    case 'mandar': resultado(designarImprevisto(estado, el.dataset.ev, Number(el.dataset.idx), id || null)); janelaImprevistos(); break;
    case 'seguir-turno': seguirTurno(); break;
    case 'fechar': fecharJanela(); atualizarTudo(); break;
    case 'menu': pararRelogio(); janelaTitulo(); break;
    case 'novo': comecar(true); break;
    case 'continuar': comecar(false); break;
    case 'zoom-mais': cena?.zoom(1.2); break;
    case 'zoom-menos': cena?.zoom(1 / 1.2); break;
    case 'zoom-centro': cena?.centralizar(); break;
  }
});
$('#janela').addEventListener('click', (ev) => {
  if (ev.target.id === 'janela' && estado && !$('#janela .titulo, #janela .bloqueia')) { fecharJanela(); atualizarTudo(); }
});

// ---------- Começo ----------
document.fonts.ready.then(() => {
  cena = criarCena($('#mapa'), {
    aoClicarPessoa: (id) => janelaFicha(id),
    aoClicarSala: () => {},
    aoClicarAlerta: (sala) => janelaImprevistos(sala),
  });
  const salvo = carregar();
  estado = salvo ?? novoJogo(sorteio, 'Gestor(a)');
  atualizarTudo();
  janelaTitulo();
});

// Só no `npm run dev`: deixa o estado acessível no console do navegador, para testar.
if (import.meta.env.DEV) window.suav = { get estado() { return estado; }, atualizarTudo, sorteio: () => sorteio };
