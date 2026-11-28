// Janelinha de configurações (som ligado/desligado, volume e estilo da música).
// Abre pela engrenagem pequena no canto da tela, por cima de qualquer tela.
// Durante a partida, o jogo fica parado enquanto ela está aberta.
import Phaser from 'phaser';
import { ESTILOS_MUSICA, VOLUME_MAXIMO, som } from '../som.js';
import { TEMA, botao, caixa, estilo, estiloForte, telaHD } from '../ui.js';

export default class CenaConfig extends Phaser.Scene {
  constructor() {
    super('CenaConfig');
  }

  create() {
    telaHD(this, { fundo: false });
    this.cameras.main.resetFX(); // sem o escurecer de entrada: a tela de baixo continua aparecendo
    // Para o jogo de baixo (só a partida e os pênaltis têm relógio).
    this.pausadas = this.scene.manager.getScenes(true).filter((c) => c !== this && ['CenaPartida', 'CenaPenaltis'].includes(c.scene.key));
    this.pausadas.forEach((c) => c.scene.pause());
    const c = this.add.container(640, 360);
    c.add(this.add.rectangle(0, 0, 1280, 720, 0x000000, 0.6).setInteractive());
    c.add(caixa(this, 0, 0, 600, 460, { cor: TEMA.painelEscuro, raio: 28, borda: 0xffd54f, bordaAlfa: 0.8, larguraBorda: 3, sombra: 0.6 }));
    c.add(this.add.text(0, -186, 'Configurações', estiloForte(34, '#ffd54f')).setOrigin(0.5));
    const partes = this.add.container(0, 0);
    c.add(partes);
    const desenhar = () => {
      partes.removeAll(true);
      // Som ligado / desligado
      partes.add(this.add.text(-250, -110, 'Som', estiloForte(24)).setOrigin(0, 0.5));
      [
        [true, '🔊 Ligado', 30],
        [false, '🔇 Desligado', 170],
      ].forEach(([ligado, nome, x]) => {
        const ativo = som.ligado === ligado;
        const escolher = () => {
          som.configurar({ ligado });
          som.acordar();
          desenhar();
        };
        partes.add(botao(this, x, -110, nome, escolher, { largura: 130, altura: 46, tamanho: 16, cor: ativo ? 0xffd54f : 0x3a4675, corTexto: ativo ? '#1d2b53' : '#ffffff' }));
      });
      // Volume: menos, barrinhas, mais
      partes.add(this.add.text(-250, -30, 'Volume', estiloForte(24)).setOrigin(0, 0.5).setAlpha(som.ligado ? 1 : 0.4));
      const mudar = (d) => {
        som.configurar({ volume: som.volume + d, ligado: true });
        som.acordar();
        som.apito('curto'); // para ouvir como ficou
        desenhar();
      };
      partes.add(botao(this, -40, -30, '−', () => mudar(-1), { largura: 50, altura: 46, tamanho: 26, cor: 0xdfe6f5 }));
      for (let k = 1; k <= VOLUME_MAXIMO; k++) {
        const cheio = som.ligado && k <= som.volume;
        partes.add(this.add.rectangle(-4 + k * 26, -30 + (VOLUME_MAXIMO - k) * 3, 18, 14 + k * 6, cheio ? 0x69f0ae : 0xffffff, cheio ? 1 : 0.15));
      }
      partes.add(botao(this, 200, -30, '+', () => mudar(1), { largura: 50, altura: 46, tamanho: 26, cor: 0xdfe6f5 }));
      // Música das telas de escolha: calma, média ou animada.
      partes.add(this.add.text(-250, 50, 'Música', estiloForte(24)).setOrigin(0, 0.5).setAlpha(som.ligado ? 1 : 0.4));
      const NOMES = { calma: '🌙 Calma', media: '🎵 Média', animada: '🎉 Animada' };
      ESTILOS_MUSICA.forEach((estilo, k) => {
        const ativo = som.estiloMusica === estilo;
        const escolher = () => {
          som.configurar({ musica: estilo, ligado: true });
          som.acordar();
          desenhar();
        };
        partes.add(botao(this, -30 + k * 124, 50, NOMES[estilo], escolher, { largura: 116, altura: 46, tamanho: 16, cor: ativo ? 0xffd54f : 0x3a4675, corTexto: ativo ? '#1d2b53' : '#ffffff' }));
      });
    };
    desenhar();
    c.add(this.add.text(0, 118, 'A música toca nas telas de escolha. No jogo, torcida e apito.', estilo(15, TEMA.textoSuave)).setOrigin(0.5));
    c.add(botao(this, 0, 176, 'Fechar', () => this.fechar(), { icone: 'ok', largura: 180, altura: 44, tamanho: 18, cor: 0xdfe6f5 }));
    c.setScale(0.6);
    this.tweens.add({ targets: c, scale: 1, duration: 220, ease: 'Back.easeOut' });
  }

  fechar() {
    this.pausadas.forEach((c) => c.scene.resume());
    this.scene.stop();
  }
}
