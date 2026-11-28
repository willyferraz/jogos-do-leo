// Configuração do Firebase (login com Google e banco das estatísticas).
// Estas chaves não são senha: ficam no site mesmo. Quem protege os dados são as regras em firestore.rules.
// null = ainda não configurado: o jogo funciona normal, só sem login e sem estatísticas.
export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyATK_wRFVCxSEqVIGBW9hpRIDI5QDbtWhs',
  authDomain: 'craques-do-leo.firebaseapp.com',
  projectId: 'craques-do-leo',
  storageBucket: 'craques-do-leo.firebasestorage.app',
  messagingSenderId: '430206128454',
  appId: '1:430206128454:web:60b1be5d59ee4687375547',
};
