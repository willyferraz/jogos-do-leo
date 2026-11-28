// Ponto de entrada do jogo: aqui configuramos o Phaser e dizemos quais cenas existem.
import Phaser from 'phaser';
import '@fontsource/baloo-2/600.css';
import '@fontsource/baloo-2/700.css';
import '@fontsource/baloo-2/800.css';
import '@fontsource/nunito/600.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import CenaTitulo from './scenes/CenaTitulo.js';
import CenaJogadores from './scenes/CenaJogadores.js';
import CenaMontagem from './scenes/CenaMontagem.js';
import CenaPartida from './scenes/CenaPartida.js';
import CenaPausa from './scenes/CenaPausa.js';
import CenaFim from './scenes/CenaFim.js';

const config = {
  type: Phaser.AUTO,
  parent: 'jogo',
  width: 1920, // Full HD; as cenas usam medidas de 1280x720 e a câmera aumenta (veja telaHD em ui.js)
  height: 1080,
  backgroundColor: '#070b1f',
  render: { antialias: true, roundPixels: false },
  dom: { createContainer: true }, // permite caixas de texto (nomes dos times)
  scale: {
    mode: Phaser.Scale.FIT, // o jogo se ajusta ao tamanho da tela (bom para celular no futuro)
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  // A primeira cena da lista é a que abre primeiro.
  // A CenaPausa fica depois da CenaPartida para aparecer por cima dela.
  scene: [CenaTitulo, CenaJogadores, CenaMontagem, CenaPartida, CenaPausa, CenaFim],
};

// "window.jogo" ajuda a investigar problemas pelo console do navegador (F12).
// Espera as fontes carregarem antes de abrir o jogo (senão os textos aparecem com a fonte errada).
const fontes = ['600 20px "Baloo 2"', '700 20px "Baloo 2"', '800 20px "Baloo 2"', '600 20px Nunito', '700 20px Nunito', '800 20px Nunito'];
Promise.all(fontes.map((f) => document.fonts.load(f)))
  .catch(() => {})
  .then(() => {
    window.jogo = new Phaser.Game(config);
  });
