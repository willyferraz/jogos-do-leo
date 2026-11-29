// Ponto de entrada do jogo: aqui configuramos o Phaser e dizemos quais cenas existem.
import Phaser from 'phaser';
import '@fontsource/baloo-2/600.css';
import '@fontsource/baloo-2/700.css';
import '@fontsource/baloo-2/800.css';
import '@fontsource/nunito/600.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import { ligarSom, som } from './som.js';
import CenaTitulo from './scenes/CenaTitulo.js';
import CenaJogadores from './scenes/CenaJogadores.js';
import CenaMontagem from './scenes/CenaMontagem.js';
import CenaPartida from './scenes/CenaPartida.js';
import CenaPausa from './scenes/CenaPausa.js';
import CenaPenaltis from './scenes/CenaPenaltis.js';
import CenaFim from './scenes/CenaFim.js';
import CenaEstatisticas from './scenes/CenaEstatisticas.js';
import CenaAdmin from './scenes/CenaAdmin.js';
import CenaConfig from './scenes/CenaConfig.js';

const config = {
  type: Phaser.AUTO,
  parent: 'jogo',
  width: 1920, // Full HD; as cenas usam medidas de 1280x720 e a câmera aumenta (veja telaHD em ui.js)
  height: 1080,
  backgroundColor: '#070b1f',
  render: { antialias: true, roundPixels: false },
  scale: {
    mode: Phaser.Scale.FIT, // o jogo se ajusta ao tamanho da tela (bom para celular no futuro)
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  // A primeira cena da lista é a que abre primeiro.
  // A CenaPausa fica depois da CenaPartida para aparecer por cima dela.
  scene: [CenaTitulo, CenaJogadores, CenaMontagem, CenaPartida, CenaPausa, CenaPenaltis, CenaFim, CenaEstatisticas, CenaAdmin, CenaConfig], // CenaConfig por último: fica por cima de todas
  callbacks: {
    // Rede de segurança: se algum quadro der erro, o Phaser pararia o jogo inteiro (a tela congela).
    // Assim o erro só aparece no console (F12) e o jogo continua no quadro seguinte.
    postBoot: (game) => {
      const passo = game.step.bind(game);
      game.step = (tempo, delta) => {
        try {
          passo(tempo, delta);
        } catch (erro) {
          console.error('Erro num quadro do jogo (o jogo continua):', erro);
        }
      };
    },
  },
};

// "window.jogo" ajuda a investigar problemas pelo console do navegador (F12).
// Espera as fontes carregarem antes de abrir o jogo (senão os textos aparecem com a fonte errada).
const fontes = ['600 20px "Baloo 2"', '700 20px "Baloo 2"', '800 20px "Baloo 2"', '600 20px Nunito', '700 20px Nunito', '800 20px Nunito'];
Promise.all(fontes.map((f) => document.fonts.load(f)))
  .catch(() => {})
  .then(() => {
    window.jogo = new Phaser.Game(config);
  });

// Sons (música, torcida, apito) e a engrenagem de configurações no canto da tela.
window.som = som; // ajuda a testar pelo console (F12)
ligarSom(() => {
  const j = window.jogo;
  if (j && !j.scene.isActive('CenaConfig')) j.scene.start('CenaConfig');
});
