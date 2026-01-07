import Phaser from 'phaser';
import { COLORS } from '../config/constants';
import { AudioManager } from '../managers/AudioManager';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload(): void {
    // Create loading bar
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    const progressBar = this.add.graphics();
    const progressBox = this.add.graphics();
    progressBox.fillStyle(0x222222, 0.8);
    progressBox.fillRect(width / 2 - 160, height / 2 - 25, 320, 50);

    const loadingText = this.add.text(width / 2, height / 2 - 50, 'Loading...', {
      fontFamily: 'Arial',
      fontSize: '20px',
      color: '#ffffff',
    });
    loadingText.setOrigin(0.5, 0.5);

    // Update progress bar
    this.load.on('progress', (value: number) => {
      progressBar.clear();
      progressBar.fillStyle(COLORS.UI_PRIMARY, 1);
      progressBar.fillRect(width / 2 - 150, height / 2 - 15, 300 * value, 30);
    });

    this.load.on('complete', () => {
      progressBar.destroy();
      progressBox.destroy();
      loadingText.destroy();
    });

    // Load a minimal asset to trigger progress
    this.load.image('pixel', this.createPixelTexture());
  }

  create(): void {
    // Generate procedural sounds (uses Web Audio API directly, not Phaser)
    AudioManager.generateSounds();

    // Create textures for the game
    this.createGameTextures();

    // Transition to menu
    this.scene.start('MenuScene');
  }

  private createPixelTexture(): string {
    // Create a 1x1 white pixel as data URL
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 1, 1);
    return canvas.toDataURL();
  }

  private createGameTextures(): void {
    // Create food texture
    const foodGraphics = this.add.graphics();
    foodGraphics.fillStyle(COLORS.FOOD, 1);
    foodGraphics.fillCircle(16, 16, 14);
    foodGraphics.generateTexture('food', 32, 32);
    foodGraphics.destroy();

    // Create snake head texture (rounded square)
    const headGraphics = this.add.graphics();
    headGraphics.fillStyle(0xffffff, 1);
    headGraphics.fillRoundedRect(2, 2, 36, 36, 8);
    headGraphics.generateTexture('snake_head', 40, 40);
    headGraphics.destroy();

    // Create snake body texture
    const bodyGraphics = this.add.graphics();
    bodyGraphics.fillStyle(0xffffff, 1);
    bodyGraphics.fillRoundedRect(4, 4, 32, 32, 4);
    bodyGraphics.generateTexture('snake_body', 40, 40);
    bodyGraphics.destroy();

    // Create button texture
    const buttonGraphics = this.add.graphics();
    buttonGraphics.fillStyle(COLORS.BUTTON_BG, 1);
    buttonGraphics.fillRoundedRect(0, 0, 250, 50, 10);
    buttonGraphics.generateTexture('button', 250, 50);
    buttonGraphics.destroy();

    // Create button hover texture
    const buttonHoverGraphics = this.add.graphics();
    buttonHoverGraphics.fillStyle(COLORS.BUTTON_HOVER, 1);
    buttonHoverGraphics.fillRoundedRect(0, 0, 250, 50, 10);
    buttonHoverGraphics.generateTexture('button_hover', 250, 50);
    buttonHoverGraphics.destroy();
  }
}
