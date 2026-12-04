// Telas do SUAV: barra do topo, mapa isométrico, painel lateral com abas e janelas.
import '@fontsource/baloo-2/700.css';
import '@fontsource/baloo-2/800.css';
import '@fontsource/nunito/600.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import './estilo.css';
import { AREAS, ATRIBUTOS, LISTA_ATRIBUTOS, TIPOS_EVENTO, EQUIPAMENTOS, NOME_EQUIPAMENTO, DIAS_SEMANA, MESES } from './logica/dados.js';
import {
  criarSorteio, novoJogo, aceitarPedido, recusarPedido, alternarEscala, previsao, conceito, encerrarDia,
  contratar, dispensar, treinar, melhorarEquipamento, precoMelhoria, bonusMensal, custoRequisicao,
  cargoAtual, mesDoDia, diaDaSemana, tecnicoLivreNoDia, melhorArea, CUSTO_CURSO, DIAS_CURSO, exigencia, nomeLocal,
} from './logica/jogo.js';
import { criarCena } from './mapa/iso.js';
import { SALA_BASE, SALA_TREINO, SALA_DOCA } from './mapa/planta.js';

const CHAVE = 'suav-jogo-v3';
let estado = null;
let sorteio = criarSorteio();
let aba = 'pedidos';
let cena = null;

const $ = (sel) => document.querySelector(sel);
const estrelas = (v) => `⭐ ${v.toLocaleString('pt-BR')}`;
const nomeDia = (d) => `${DIAS_SEMANA[diaDaSemana(d)]}, dia ${d}`;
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
  try { return JSON.parse(localStorage.getItem(CHAVE)); } catch { return null; }
}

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
  const mes = MESES[Math.min(mesDoDia(estado.dia), MESES.length - 1)];
  $('#topo').innerHTML = `
    <div class="logo"><h1>SUAV</h1><span>Suporte Audiovisual</span></div>
    <div class="indicador">${esc(mes)}<b>${nomeDia(estado.dia)}</b></div>
    <div class="indicador" title="A moeda do jogo: vem do trabalho bem feito e compra servidores, cursos e equipamento">Reconhecimento<b>${estrelas(estado.reconhecimento)}</b></div>
    <div class="indicador">Reputação: ${cargoAtual(estado.reputacao)}
      <div class="barra-rep"><div style="width:${estado.reputacao}%"></div></div></div>
    <div class="espaco"></div>
    <button class="btn-menu" data-acao="menu">☰ Menu</button>
    <button class="btn-dia" data-acao="encerrar" ${estado.fim ? 'disabled' : ''}>Encerrar o dia ▶</button>`;
}

// ---------- Abas ----------
const ABAS = [
  ['pedidos', '📨 Pedidos'],
  ['agenda', '📅 Agenda'],
  ['equipe', '👥 Equipe'],
  ['compras', '🛒 Compras'],
  ['noticias', '📰 Notícias'],
];

function pendencias() {
  return {
    pedidos: estado.pedidos.length,
    agenda: estado.agenda.filter((e) => e.escala.length < TIPOS_EVENTO[e.tipo].equipe[0] && e.dia - estado.dia <= 1).length,
  };
}

function desenharAbas() {
  const p = pendencias();
  $('#abas').innerHTML = ABAS.map(([id, nome]) => `
    <button data-acao="aba" data-id="${id}" class="${aba === id ? 'ativa' : ''}">${nome}${p[id] ? `<span class="bolinha">${p[id]}</span>` : ''}</button>`).join('');
}

function demandaHtml(tipo) {
  const t = TIPOS_EVENTO[tipo];
  return `<div class="demandas">${Object.entries(t.demanda).map(([a, v]) => `<span>${AREAS[a].icone} ${v}</span>`).join('')}
    <span>👥 ${t.equipe[0]}–${t.equipe[1]}</span></div>`;
}

function quandoTexto(dia) {
  const falta = dia - estado.dia;
  if (falta === 0) return '<span class="etiqueta hoje">HOJE</span>';
  if (falta === 1) return '<span class="etiqueta urgente">amanhã</span>';
  return `<span class="etiqueta">${DIAS_SEMANA[diaDaSemana(dia)]} (em ${falta} dias)</span>`;
}

function medidor(q) {
  const c = conceito(q);
  return `<div class="medidor"><div class="q-${c.classe}" style="width:${q}%"></div></div><b class="t-${c.classe}">${q}%</b>`;
}

function conteudoPedidos() {
  if (!estado.pedidos.length) return '<p class="vazio">Nenhum pedido novo. Aproveite o cafezinho. ☕</p>';
  return `<p class="dica">Pedidos precisam de resposta até o fim do dia seguinte. Recusar custa um pouco de reputação; ignorar custa mais.</p>` +
    estado.pedidos.map((p) => {
      const t = TIPOS_EVENTO[p.tipo];
      return `<div class="cartao">
        <h3>${t.icone} ${esc(p.titulo)}</h3>
        <div class="sub">${esc(p.solicitante)} · ${esc(nomeLocal(p))}</div>
        <div class="linha">${quandoTexto(p.dia)} ${p.respondaAte === estado.dia ? '<span class="etiqueta urgente">responda hoje</span>' : ''}</div>
        <div class="linha">${demandaHtml(p.tipo)}</div>
        <div class="linha"><button class="btn sim" data-acao="aceitar" data-id="${p.id}">Aceitar</button>
          <button class="btn nao" data-acao="recusar" data-id="${p.id}">Recusar</button></div>
      </div>`;
    }).join('');
}

function conteudoAgenda() {
  if (!estado.agenda.length) return '<p class="vazio">Agenda vazia. Aceite pedidos na aba Pedidos.</p>';
  return `<p class="dica">Escale a equipe de cada evento. A barra mostra a qualidade esperada; imprevistos ainda podem acontecer.</p>` +
    estado.agenda.map((e) => {
      const t = TIPOS_EVENTO[e.tipo];
      const q = previsao(estado, e).qualidade;
      const nomes = e.escala.map((id) => estado.equipe.find((x) => x.id === id)?.nome.split(' ')[0]).filter(Boolean).join(', ');
      return `<div class="cartao ${e.dia === estado.dia ? 'hoje' : ''}">
        <h3>${t.icone} ${esc(e.titulo)}</h3>
        <div class="sub">${esc(nomeLocal(e))} · ${esc(e.solicitante)}</div>
        <div class="linha">${quandoTexto(e.dia)} <span class="sub">${nomes ? `Equipe: ${esc(nomes)}` : 'Ninguém escalado ainda'}</span></div>
        <div class="linha">${medidor(q)}</div>
        <div class="linha"><button class="btn azul" data-acao="escalar" data-id="${e.id}">Escalar equipe</button></div>
      </div>`;
    }).join('');
}

function ondeEsta(t) {
  if (t.treinandoAte && estado.dia < t.treinandoAte) return `📚 Em curso de ${ATRIBUTOS[t.cursoArea].nome} até o dia ${t.treinandoAte}`;
  const ev = estado.agenda.find((e) => e.dia === estado.dia && e.escala.includes(t.id));
  if (ev) return `🎬 Hoje: ${nomeLocal(ev)}`;
  return '🛠️ Na sala do SUAV';
}

function cartaoTecnico(t, { botoes = '' } = {}) {
  return `<div class="tecnico">
      <div class="avatar" style="background:${corDoNome(t.nome)}">${iniciais(t.nome)}</div>
      <div><h3>${esc(t.nome)}</h3><div class="sub">Forte em ${ATRIBUTOS[melhorArea(t)].nome}</div></div>
    </div>
    <div class="habs">${LISTA_ATRIBUTOS.map((a) => `<span title="${ATRIBUTOS[a].nome}: ${ATRIBUTOS[a].efeito}" class="${t.atributos[a] >= 8 ? 'alto' : t.atributos[a] <= 3 ? 'baixo' : ''}">${ATRIBUTOS[a].icone} <small>${ATRIBUTOS[a].nome.slice(0, 5)}</small> ${t.atributos[a]}</span>`).join('')}</div>
    ${t.energia != null && t.eventos != null ? `<div class="estado-tec"><span>⚡ Energia ${t.energia}%</span><span>🙂 Ânimo ${t.moral}%</span><span>🎬 ${t.eventos} eventos</span></div>` : ''}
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

function conteudoCompras() {
  return `<p class="dica">Equipamento melhor ajuda em todos os eventos e diminui as chances de pane. Você tem <b>${estrelas(estado.reconhecimento)}</b>.</p>` +
    Object.keys(EQUIPAMENTOS).map((a) => {
      const n = estado.equipamentos[a];
      const preco = precoMelhoria(estado, a);
      return `<div class="cartao">
        <h3>${NOME_EQUIPAMENTO[a].icone} ${NOME_EQUIPAMENTO[a].nome} · nível ${n}</h3>
        <div class="sub">Hoje: ${EQUIPAMENTOS[a][n - 1]}</div>
        ${preco != null ? `<div class="linha"><span class="sub">Próximo: <b>${EQUIPAMENTOS[a][n]}</b></span></div>
        <div class="linha"><button class="btn sim" data-acao="comprar" data-id="${a}" ${estado.reconhecimento < preco ? 'disabled' : ''}>Investir ${estrelas(preco)}</button></div>`
        : '<div class="linha"><span class="etiqueta">Melhor equipamento possível</span></div>'}
      </div>`;
    }).join('');
}

function conteudoNoticias() {
  let h = '';
  if (estado.historico.length) {
    h += '<h3 style="margin-bottom:6px">Últimos eventos</h3>';
    h += estado.historico.slice(0, 8).map((r) => `<div class="noticia"><small>Dia ${r.dia}</small>${TIPOS_EVENTO[r.tipo].icone} ${esc(r.titulo)}: <b class="t-${r.conceito.classe}">${r.conceito.nome} (${r.qualidade}%)</b></div>`).join('');
    h += '<h3 style="margin:14px 0 6px">Corredores da Casa</h3>';
  }
  return h + estado.noticias.map((n) => `<div class="noticia"><small>Dia ${n.dia}</small>${esc(n.texto)}</div>`).join('');
}

function desenharConteudo() {
  const f = { pedidos: conteudoPedidos, agenda: conteudoAgenda, equipe: conteudoEquipe, compras: conteudoCompras, noticias: conteudoNoticias }[aba];
  $('#conteudo').innerHTML = f();
}

// ---------- Mapa ----------
function sincronizarMapa() {
  if (!cena) return;
  const hoje = estado.agenda.filter((e) => e.dia === estado.dia);
  cena.sincronizarEquipe(estado.equipe.map((t) => {
    if (t.treinandoAte && estado.dia < t.treinandoAte) return { id: t.id, nome: t.nome, sala: SALA_TREINO };
    const ev = hoje.find((e) => e.escala.includes(t.id));
    return { id: t.id, nome: t.nome, sala: ev ? ev.sala : SALA_BASE };
  }));
  const publico = {};
  for (const s of ['p', 'a', '1', '2', '3', '4', '5', SALA_DOCA]) cena.definirRotulo(s, null);
  const externos = hoje.filter((e) => e.sala === 'externo');
  if (externos.length) cena.definirRotulo(SALA_DOCA, `Hoje: ${externos.length} evento${externos.length > 1 ? 's' : ''} externo${externos.length > 1 ? 's' : ''}`);
  for (const e of hoje) {
    if (e.sala === 'externo') continue;
    publico[e.sala] = 4 + TIPOS_EVENTO[e.tipo].equipe[1] * 4;
    cena.definirRotulo(e.sala, `Hoje: ${TIPOS_EVENTO[e.tipo].nome}`);
  }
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
    const livre = marcado || tecnicoLivreNoDia(estado, tec.id, e.dia, e.id);
    const motivo = !livre ? (tec.treinandoAte && e.dia < tec.treinandoAte ? 'em curso' : 'ocupado nesse dia') : '';
    return `<div class="escolha ${marcado ? 'marcado' : ''} ${!livre ? 'bloqueado' : ''}" data-acao="${livre ? 'alternar' : ''}" data-id="${tec.id}">
      <div class="avatar" style="background:${corDoNome(tec.nome)}">${iniciais(tec.nome)}</div>
      <div class="info"><b>${esc(tec.nome)}</b> ${motivo ? `<span class="etiqueta">${motivo}</span>` : ''}
        <div class="demandas">${[...Object.keys(t.demanda), 'foco', 'reparo', 'relacionamento', 'pontualidade'].map((a) => `<span title="${ATRIBUTOS[a].nome}">${ATRIBUTOS[a].icone} ${tec.atributos[a]}</span>`).join('')}
        <span>⚡ ${tec.energia}%</span><span>🙂 ${tec.moral}%</span></div></div>
      <div>${marcado ? '✅' : '⬜'}</div></div>`;
  }).join('');
  abrirJanela(`
    <h2>${t.icone} ${esc(e.titulo)}</h2>
    <div class="sub">${esc(nomeLocal(e))} · ${nomeDia(e.dia)} · precisa de ${t.equipe[0]} a ${t.equipe[1]} servidores · cada um gasta ${t.cansaco}% de energia</div>
    <div class="previsao">
      <div class="area"><span><b>Qualidade esperada</b></span>${medidor(prev.qualidade)}</div>
      ${Object.entries(t.demanda).map(([a, d]) => `<div class="area"><span>${AREAS[a].icone} ${AREAS[a].nome} (${Math.round(d * ex)})</span>${medidor(Math.round(prev.porArea[a] * 100))}</div>`).join('')}
      ${prev.faltam ? `<div class="sub" style="margin-top:6px;color:#ffb4b4">Falta${prev.faltam > 1 ? 'm' : ''} ${prev.faltam} servidor${prev.faltam > 1 ? 'es' : ''} para o mínimo.</div>` : ''}
      ${riscosHtml(prev.riscos, t)}
    </div>
    ${linhas}
    <div class="rodape"><button class="btn sim" data-acao="fechar">Pronto</button></div>`);
}

function riscosHtml(r, t) {
  if (!r || !t) return '';
  const itens = [];
  if (r.atraso >= 0.15) itens.push(`⏰ ${Math.round(r.atraso * 100)}% de chance de alguém atrasar`);
  if (r.foco && r.foco < 4) itens.push('🎯 Equipe pouco focada: mais chance de imprevisto');
  if (r.reparo && r.reparo < 4) itens.push('🔧 Ninguém bom de reparo: se quebrar, vai doer');
  if (TIPOS_EVENTO[eventoEscaladoTipo]?.local === 'externo' && r.organizacao && r.organizacao < 5) itens.push('🗂️ Organização baixa: risco de esquecer equipamento na Casa');
  if (r.relacionamento >= 8) itens.push('🤝 Tem gente boa de conversa: o gabinete vai sair feliz');
  return itens.length ? `<div class="sub" style="margin-top:8px">${itens.map((i) => `<div>${i}</div>`).join('')}</div>` : '';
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

function janelaRelatorio(rel) {
  const evs = rel.eventos.map((r) => `
    <div class="resultado" style="border-color:var(--${{ otimo: 'verde', bom: 'azul', medio: 'laranja', ruim: 'vermelho' }[r.conceito.classe]})">
      <b>${TIPOS_EVENTO[r.tipo].icone} ${esc(r.titulo)}</b><br>
      <span class="t-${r.conceito.classe}"><b>${r.conceito.nome}</b> · qualidade ${r.qualidade}%</span>
      · reputação ${r.deltaRep > 0 ? '+' : ''}${r.deltaRep}${r.ganho ? ` · <b style="color:var(--destaque)">+${estrelas(r.ganho)}</b>` : ''}
      <ul>${[...r.incidentes.map((i) => `${ATRIBUTOS[i.area].icone} ${esc(i.texto)}${i.consertado ? ` <b class="t-otimo">${esc(i.consertado)}</b>` : ''}`), r.conversa && esc(r.conversa), r.elogio, ...r.evolucoes.map((x) => `⭐ ${esc(x)}`)].filter(Boolean).map((x) => `<li>${x}</li>`).join('')}</ul>
    </div>`).join('');
  const mes = rel.mes ? `<div class="resultado"><b>📅 Virada do mês</b><ul><li>A Mesa Diretora reconheceu o setor: +${estrelas(rel.mes.bonus)}</li><li>Tem servidores novos disponíveis na aba Equipe.</li></ul></div>` : '';
  const avisos = rel.avisos.length ? `<div class="resultado"><b>📌 Avisos</b><ul>${rel.avisos.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></div>` : '';
  const fim = rel.fim ? `<div class="resultado" style="border-color:var(--destaque)"><b>${rel.fim.tipo === 'vitoria' ? '🏆' : '📉'} ${esc(rel.fim.texto)}</b></div>` : '';
  abrirJanela(`
    <h2>Fim do expediente</h2>
    <div class="sub">${nomeDia(rel.dia)}</div>
    ${evs || '<p class="dica" style="margin-top:10px">Nenhum evento hoje. A equipe organizou os cabos (de novo).</p>'}
    ${mes}${avisos}${fim}
    <div class="rodape">${rel.fim ? '<button class="btn azul" data-acao="novo">Jogar de novo</button>' : ''}
      <button class="btn sim" data-acao="fechar">${rel.fim ? 'Ver o setor' : 'Próximo dia ▶'}</button></div>`);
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
        Você assumiu a chefia do setor de audiovisual da Casa. Todo dia chegam pedidos de
        comissões, gabinetes e da Mesa Diretora. <b>Aceite</b> os eventos, <b>escale</b> a equipe certa,
        cuide do cansaço e do ânimo do pessoal. Trabalho bem feito rende <b>⭐ Reconhecimento</b>, que você troca por
        <b>novos servidores</b>, <b>cursos</b> e <b>investimento em equipamento</b>. Eventos bons também dão reputação,
        que abre eventos maiores. Chegue ao fim do ano com a reputação de pé.
      </div>
      <div class="versao">versão ${__VERSAO__}</div>
    </div>`);
}

// ---------- Ações ----------
function encerrar() {
  if (estado.fim) return;
  const semEquipe = estado.agenda.filter((e) => e.dia === estado.dia && e.escala.length === 0);
  if (semEquipe.length && !encerrar.confirmado) {
    encerrar.confirmado = true;
    avisar(`Tem evento hoje sem ninguém escalado! Toque de novo em "Encerrar o dia" para seguir assim mesmo.`);
    setTimeout(() => { encerrar.confirmado = false; }, 4000);
    return;
  }
  encerrar.confirmado = false;
  const rel = encerrarDia(estado, sorteio);
  for (const r of rel.eventos) {
    cena?.balao(r.sala === 'externo' ? SALA_DOCA : r.sala, `${r.conceito.nome} ${r.qualidade}%`, r.conceito.classe);
  }
  desenharTopo();
  desenharAbas();
  desenharConteudo();
  salvar();
  janelaRelatorio(rel);
}

function comecar(novo) {
  const nome = $('#nome')?.value.trim() || 'Gestor(a)';
  if (novo || !carregar()) {
    sorteio = criarSorteio();
    estado = novoJogo(sorteio, nome);
  } else {
    estado = carregar();
    sorteio = criarSorteio(Date.now());
  }
  aba = 'pedidos';
  fecharJanela();
  atualizarTudo();
}

document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-acao]');
  if (!el || !el.dataset.acao) return;
  const { acao, id } = el.dataset;
  switch (acao) {
    case 'aba': aba = id; desenharAbas(); desenharConteudo(); break;
    case 'aceitar': aceitarPedido(estado, id); atualizarTudo(); break;
    case 'recusar': recusarPedido(estado, id); atualizarTudo(); break;
    case 'escalar': janelaEscala(id); break;
    case 'alternar': resultado(alternarEscala(estado, eventoEscalando, id)); janelaEscala(eventoEscalando); atualizarTudo(); break;
    case 'ficha': janelaFicha(id); break;
    case 'treinar': if (resultado(treinar(estado, id, el.dataset.area))) { atualizarTudo(); janelaFicha(id); } break;
    case 'dispensar': if (resultado(dispensar(estado, id))) { fecharJanela(); atualizarTudo(); } break;
    case 'contratar': if (resultado(contratar(estado, id))) atualizarTudo(); break;
    case 'comprar': if (resultado(melhorarEquipamento(estado, id))) atualizarTudo(); break;
    case 'encerrar': encerrar(); break;
    case 'fechar': fecharJanela(); atualizarTudo(); break;
    case 'menu': janelaTitulo(); break;
    case 'novo': comecar(true); break;
    case 'continuar': comecar(false); break;
    case 'zoom-mais': cena?.zoom(1.2); break;
    case 'zoom-menos': cena?.zoom(1 / 1.2); break;
    case 'zoom-centro': cena?.centralizar(); break;
  }
});
$('#janela').addEventListener('click', (ev) => {
  if (ev.target.id === 'janela' && estado) { fecharJanela(); atualizarTudo(); }
});

// ---------- Começo ----------
document.fonts.ready.then(() => {
  cena = criarCena($('#mapa'), {
    aoClicarPessoa: (id) => janelaFicha(id),
    aoClicarSala: () => {},
  });
  const salvo = carregar();
  estado = salvo ?? novoJogo(sorteio, 'Gestor(a)');
  atualizarTudo();
  janelaTitulo();
});

// Só no `npm run dev`: deixa o estado acessível no console do navegador, para testar.
if (import.meta.env.DEV) window.suav = { get estado() { return estado; }, atualizarTudo, sorteio: () => sorteio };
