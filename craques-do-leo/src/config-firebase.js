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

// ID do cliente Web do Google (Authentication > Google > Configuração do SDK da Web).
// Com ele, o login usa o botão oficial do Google dentro do jogo (funciona no app instalado no tablet).
// null = usa a janelinha do Firebase (funciona no computador).
export const GOOGLE_CLIENT_ID = '430206128454-hm7pdo3e8otass75jpmn03r3p3bjsf3c.apps.googleusercontent.com';

// Contas de administrador (o UID está em Authentication > Users > User UID).
// Só essas contas veem a tela "Admin" com todos os usuários. As regras do Firestore precisam ter os mesmos UIDs.
export const ADMIN_UIDS = ['p8ufI3VD9TNaxQAEyyXhKNXL8xO2'];
