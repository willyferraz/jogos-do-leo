// Login com Google e banco de dados das estatísticas (Firebase).
// O Firebase só é carregado quando precisa, para o jogo abrir rápido (e funcionar sem internet).
// Quem joga sem entrar continua jogando normal: só os jogos de quem entrou contam nas estatísticas.
import { ADMIN_UIDS, FIREBASE_CONFIG, GOOGLE_CLIENT_ID } from './config-firebase.js';

// As estatísticas começam na versão 1.0.0: jogos de versões antes dela não são guardados.
export const VERSAO_MINIMA_ESTATISTICAS = [1, 0, 0];
export const VERSAO = typeof __VERSAO__ === 'string' ? __VERSAO__ : '';

export const nuvemConfigurada = () => !!FIREBASE_CONFIG;

export function versaoConta(v = VERSAO) {
  const n = String(v).split('.').map((x) => parseInt(x, 10) || 0);
  for (let i = 0; i < 3; i++) {
    if ((n[i] ?? 0) !== VERSAO_MINIMA_ESTATISTICAS[i]) return (n[i] ?? 0) > VERSAO_MINIMA_ESTATISTICAS[i];
  }
  return true;
}

let carregando = null;
let usuarioAtual = null;
const ouvintes = new Set();

// Carrega o Firebase uma vez só (import dinâmico) e passa a acompanhar quem está logado.
function carregar() {
  if (!FIREBASE_CONFIG) return Promise.resolve(null);
  carregando ??= (async () => {
    const [{ initializeApp }, auth, fs] = await Promise.all([import('firebase/app'), import('firebase/auth'), import('firebase/firestore')]);
    const app = initializeApp(FIREBASE_CONFIG);
    const a = auth.getAuth(app);
    let db;
    try {
      // Guarda no aparelho o que ainda não subiu (jogo terminado sem internet sobe depois).
      db = fs.initializeFirestore(app, { localCache: fs.persistentLocalCache() });
    } catch {
      db = fs.getFirestore(app);
    }
    auth.onAuthStateChanged(a, (u) => {
      usuarioAtual = u ? { uid: u.uid, nome: u.displayName ?? '', email: u.email ?? '' } : null;
      if (u) registrarUsuario(fs, db, usuarioAtual).catch(() => {});
      for (const f of ouvintes) f(usuarioAtual);
    });
    try {
      await auth.getRedirectResult(a);
    } catch {
      // sem login pendente
    }
    return { auth, fs, a, db };
  })().catch((erro) => {
    carregando = null;
    throw erro;
  });
  return carregando;
}

// Só nome e e-mail de quem entrou, num lugar que só a própria pessoa lê.
async function registrarUsuario(fs, db, u) {
  await fs.setDoc(fs.doc(db, 'usuarios', u.uid), { nome: u.nome, email: u.email, ultimoAcesso: fs.serverTimestamp() }, { merge: true });
}

export const usuario = () => usuarioAtual;

// Chama f(usuario) agora e toda vez que alguém entra ou sai. Devolve a função para parar de ouvir.
export function aoMudarUsuario(f) {
  ouvintes.add(f);
  f(usuarioAtual);
  carregar().catch(() => {});
  return () => ouvintes.delete(f);
}

export async function entrar() {
  const fb = await carregar();
  if (!fb) return null;
  const { auth, a } = fb;
  if (GOOGLE_CLIENT_ID) {
    // Botão oficial do Google por cima do jogo: o login acontece aqui mesmo, sem sair da página.
    const token = await pedirTokenDoGoogle();
    if (!token) return null;
    await auth.signInWithCredential(a, auth.GoogleAuthProvider.credential(token));
    return usuarioAtual;
  }
  const provedor = new auth.GoogleAuthProvider();
  provedor.setCustomParameters({ prompt: 'select_account' });
  try {
    await auth.signInWithPopup(a, provedor);
  } catch (erro) {
    // Alguns aparelhos (app instalado no iPhone/iPad) não abrem janelinha: vai pela página do Google e volta.
    if (['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment', 'auth/cancelled-popup-request'].includes(erro?.code)) {
      await auth.signInWithRedirect(a, provedor);
    } else if (erro?.code !== 'auth/popup-closed-by-user') {
      throw erro;
    }
  }
  return usuarioAtual;
}

export async function sair() {
  const fb = await carregar();
  if (fb) await fb.auth.signOut(fb.a);
  if (gis) (await gis).disableAutoSelect();
}

// Guarda o resumo de uma partida (de estatisticas.js), só se a pessoa entrou e a versão conta.
export async function guardarPartida(resumo) {
  if (!usuarioAtual || !versaoConta(resumo.versao)) return false;
  const fb = await carregar();
  if (!fb) return false;
  const { fs, db } = fb;
  await fs.addDoc(fs.collection(db, 'partidas'), { ...resumo, uid: usuarioAtual.uid, criadaEm: fs.serverTimestamp() });
  return true;
}

// Busca as partidas guardadas (de todo mundo) para os rankings.
export async function buscarPartidas(maximo = 5000) {
  const fb = await carregar();
  if (!fb) return [];
  const { fs, db } = fb;
  const q = fs.query(fs.collection(db, 'partidas'), fs.orderBy('criadaEm', 'desc'), fs.limit(maximo));
  const snap = await fs.getDocs(q);
  return snap.docs.map((d) => d.data());
}

// Partidas com a data em que foram guardadas (para a tela do administrador).
export async function buscarPartidasComData(maximo = 50000) {
  const fb = await carregar();
  if (!fb) return [];
  const { fs, db } = fb;
  // Busca em lotes de 1000 (o banco não aceita pedir tudo de uma vez).
  const todas = [];
  let ultimo = null;
  while (todas.length < maximo) {
    const partes = [fs.collection(db, 'partidas'), fs.orderBy('criadaEm', 'desc')];
    if (ultimo) partes.push(fs.startAfter(ultimo));
    partes.push(fs.limit(1000));
    const snap = await fs.getDocs(fs.query(...partes));
    for (const d of snap.docs) {
      const p = d.data();
      todas.push({ uid: p.uid, versao: p.versao, quando: p.criadaEm?.toDate?.() ?? null });
    }
    if (snap.docs.length < 1000) break;
    ultimo = snap.docs[snap.docs.length - 1];
  }
  return todas;
}

// Administrador: vê todos os usuários e quantas partidas cada um jogou.
export const ehAdmin = () => !!usuarioAtual && ADMIN_UIDS.includes(usuarioAtual.uid);

export async function buscarUsuarios() {
  const fb = await carregar();
  if (!fb) return [];
  const { fs, db } = fb;
  const snap = await fs.getDocs(fs.collection(db, 'usuarios'));
  return snap.docs.map((d) => ({ uid: d.id, ...d.data() }));
}

// ---------- Botão oficial "Fazer login com o Google" (Google Identity Services) ----------
let gis = null;
function carregarGIS() {
  gis ??= new Promise((ok, falhar) => {
    const sc = document.createElement('script');
    sc.src = 'https://accounts.google.com/gsi/client';
    sc.async = true;
    sc.onload = () => ok(window.google.accounts.id);
    sc.onerror = () => {
      gis = null;
      falhar(new Error('sem acesso ao Google'));
    };
    document.head.appendChild(sc);
  });
  return gis;
}

// Mostra uma janelinha com o botão do Google. Devolve o token de quem entrou, ou null se cancelou.
async function pedirTokenDoGoogle() {
  const id = await carregarGIS();
  return new Promise((ok) => {
    const fundo = document.createElement('div');
    fundo.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;z-index:1000;font-family:Nunito,Arial,sans-serif';
    const caixa = document.createElement('div');
    caixa.style.cssText = 'background:#1d2b53;border:3px solid #ffd54f;border-radius:20px;padding:24px 28px;display:flex;flex-direction:column;align-items:center;gap:16px;color:#fff;max-width:90vw';
    const titulo = document.createElement('div');
    titulo.textContent = 'Entrar para contar nas estatísticas';
    titulo.style.cssText = 'font-size:20px;font-weight:800';
    const lugar = document.createElement('div');
    const cancelar = document.createElement('button');
    cancelar.textContent = 'Cancelar';
    cancelar.style.cssText = 'background:#dfe6f5;color:#1d2b53;border:0;border-radius:12px;padding:10px 22px;font-size:16px;font-weight:700;cursor:pointer';
    caixa.append(titulo, lugar, cancelar);
    fundo.append(caixa);
    document.body.append(fundo);
    const fechar = (token) => {
      fundo.remove();
      ok(token);
    };
    cancelar.onclick = () => fechar(null);
    fundo.onclick = (e) => e.target === fundo && fechar(null);
    id.initialize({ client_id: GOOGLE_CLIENT_ID, callback: (r) => fechar(r.credential ?? null), ux_mode: 'popup', use_fedcm_for_button: true });
    id.renderButton(lugar, { type: 'standard', theme: 'filled_blue', size: 'large', text: 'signin_with', shape: 'pill', locale: 'pt_BR' });
  });
}
