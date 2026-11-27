// Cena principal: um personagem que anda com as setas e pega estrelas.
// Tudo aqui é desenhado com código, então ainda não precisamos de imagens.
// Quando o Léo desenhar o personagem dele, colocamos a imagem em public/assets/imagens.
import Phaser from 'phaser';

const VELOCIDADE = 250;

export default class CenaJogo extends Phaser.Scene {
  constructor() {
    super('CenaJogo');
  }

  create() {
    const { width, height } = this.scale;
    this.criarTexturas();

    // Chão verde
    this.add.rectangle(width / 2, height - 30, width, 60, 0x4caf50);

    // Personagem
    this.heroi = this.physics.add.image(width / 2, height / 2, 'heroi');
    this.heroi.setCollideWorldBounds(true);

    // Estrela para pegar
    this.estrela = this.physics.add.image(0, 0, 'estrela');
    this.moverEstrela();
    this.tweens.add({ targets: this.estrela, angle: 360, duration: 3000, repeat: -1 });

    this.pontos = 0;
    this.textoPontos = this.add.text(16, 16, 'Estrelas: 0', {
      fontFamily: 'Arial Black, Arial, sans-serif',
      fontSize: '32px',
      color: '#ffffff',
      stroke: '#1d2b53',
      strokeThickness: 6,
    });

    this.physics.add.overlap(this.heroi, this.estrela, () => this.pegarEstrela());

    // Controles: setas do teclado
    this.setas = this.input.keyboard.createCursorKeys();

    // Controle por toque/clique: o personagem anda até onde clicar
    this.destino = null;
    this.input.on('pointerdown', (ponteiro) => {
      this.destino = new Phaser.Math.Vector2(ponteiro.x, ponteiro.y);
    });
  }

  update() {
    const corpo = this.heroi.body;
    let vx = 0;
    let vy = 0;

    if (this.setas.left.isDown) vx = -VELOCIDADE;
    else if (this.setas.right.isDown) vx = VELOCIDADE;
    if (this.setas.up.isDown) vy = -VELOCIDADE;
    else if (this.setas.down.isDown) vy = VELOCIDADE;

    if (vx !== 0 || vy !== 0) {
      this.destino = null; // teclado tem prioridade sobre o clique
      corpo.setVelocity(vx, vy);
    } else if (this.destino) {
      const distancia = Phaser.Math.Distance.Between(this.heroi.x, this.heroi.y, this.destino.x, this.destino.y);
      if (distancia < 8) {
        this.destino = null;
        corpo.setVelocity(0, 0);
      } else {
        this.physics.moveTo(this.heroi, this.destino.x, this.destino.y, VELOCIDADE);
      }
    } else {
      corpo.setVelocity(0, 0);
    }

    // Vira o personagem para o lado que está andando
    if (corpo.velocity.x < 0) this.heroi.setFlipX(true);
    else if (corpo.velocity.x > 0) this.heroi.setFlipX(false);
  }

  pegarEstrela() {
    this.pontos += 1;
    this.textoPontos.setText(`Estrelas: ${this.pontos}`);
    this.cameras.main.flash(150, 255, 255, 200);
    this.moverEstrela();
  }

  moverEstrela() {
    const { width, height } = this.scale;
    this.estrela.setPosition(
      Phaser.Math.Between(40, width - 40),
      Phaser.Math.Between(80, height - 100),
    );
  }

  // Desenha o personagem e a estrela com formas simples e transforma em "imagens".
  criarTexturas() {
    if (this.textures.exists('heroi')) return;

    const g = this.add.graphics();

    // Personagem: uma bolinha laranja sorridente
    g.fillStyle(0xff9800).fillCircle(32, 32, 30);
    g.fillStyle(0xffffff).fillCircle(42, 24, 8);
    g.fillStyle(0x000000).fillCircle(45, 24, 4);
    g.lineStyle(4, 0x000000).beginPath();
    g.arc(34, 36, 14, Phaser.Math.DegToRad(20), Phaser.Math.DegToRad(110));
    g.strokePath();
    g.generateTexture('heroi', 64, 64);
    g.clear();

    // Estrela amarela
    g.fillStyle(0xffeb3b);
    const pontas = [];
    for (let i = 0; i < 10; i++) {
      const raio = i % 2 === 0 ? 24 : 10;
      const angulo = (Math.PI / 5) * i - Math.PI / 2;
      pontas.push(new Phaser.Math.Vector2(24 + raio * Math.cos(angulo), 24 + raio * Math.sin(angulo)));
    }
    g.fillPoints(pontas, true);
    g.generateTexture('estrela', 48, 48);
    g.destroy();
  }
}
