// Login com Google e banco de dados das estatísticas (Firebase).
// O Firebase só é carregado quando precisa, para o jogo abrir rápido (e funcionar sem internet).
// Quem joga sem entrar continua jogando normal: só os jogos de quem entrou contam nas estatísticas.
import { FIREBASE_CONFIG } from './config-firebase.js';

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
