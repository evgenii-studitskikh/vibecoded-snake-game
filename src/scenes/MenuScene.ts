import Phaser from 'phaser';
import { GAME_CONFIG, COLORS } from '../config/constants';
import { AudioManager } from '../managers/AudioManager';
import { ScoreManager } from '../managers/ScoreManager';

export class MenuScene extends Phaser.Scene {
  private audioManager!: AudioManager;

  constructor() {
    super({ key: 'MenuScene' });
  }

  create(): void {
    this.audioManager = new AudioManager(this);
    this.audioManager.init();

    const centerX = GAME_CONFIG.WIDTH / 2;
    const centerY = GAME_CONFIG.HEIGHT / 2;

    // Title
    const title = this.add.text(centerX, 100, 'SNAKE', {
      fontFamily: 'Arial Black, Arial',
      fontSize: '72px',
      color: '#4ecdc4',
      stroke: '#000000',
      strokeThickness: 6,
    });
    title.setOrigin(0.5);

    // Subtitle
    const subtitle = this.add.text(centerX, 160, 'Multiplayer Edition', {
      fontFamily: 'Arial',
      fontSize: '24px',
      color: '#ffffff',
    });
    subtitle.setOrigin(0.5);

    // High score display
    const highScore = ScoreManager.getInstance().getHighestScore();
    const highScoreText = this.add.text(centerX, 200, `High Score: ${highScore}`, {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#888888',
    });
    highScoreText.setOrigin(0.5);

    // Menu buttons
    const buttonY = centerY - 30;
    const buttonSpacing = 70;

    this.createButton(centerX, buttonY, 'Single Player', () => {
      this.audioManager.playSound('menu_select');
      this.scene.start('GameScene', { multiplayer: false });
    });

    this.createButton(centerX, buttonY + buttonSpacing, 'Multiplayer', () => {
      this.audioManager.playSound('menu_select');
      this.scene.start('LobbyScene');
    });

    this.createButton(centerX, buttonY + buttonSpacing * 2, 'Customize Snake', () => {
      this.audioManager.playSound('menu_select');
      this.scene.start('CustomizeScene');
    });

    this.createButton(centerX, buttonY + buttonSpacing * 3, 'High Scores', () => {
      this.audioManager.playSound('menu_select');
      this.showHighScores();
    });

    // Controls hint
    const controlsText = this.add.text(
      centerX,
      GAME_CONFIG.HEIGHT - 60,
      'Use Arrow Keys or WASD to move',
      {
        fontFamily: 'Arial',
        fontSize: '16px',
        color: '#666666',
      }
    );
    controlsText.setOrigin(0.5);

    // Version
    const versionText = this.add.text(
      GAME_CONFIG.WIDTH - 10,
      GAME_CONFIG.HEIGHT - 10,
      'v1.0.0',
      {
        fontFamily: 'Arial',
        fontSize: '12px',
        color: '#444444',
      }
    );
    versionText.setOrigin(1);

    // Animate title
    this.tweens.add({
      targets: title,
      scaleX: 1.05,
      scaleY: 1.05,
      duration: 1000,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private createButton(
    x: number,
    y: number,
    text: string,
    callback: () => void
  ): Phaser.GameObjects.Container {
    const container = this.add.container(x, y);

    const buttonWidth = 250;
    const buttonHeight = 50;

    // Button background
    const bg = this.add.graphics();
    bg.fillStyle(COLORS.BUTTON_BG, 1);
    bg.fillRoundedRect(-buttonWidth / 2, -buttonHeight / 2, buttonWidth, buttonHeight, 10);

    // Button text
    const buttonText = this.add.text(0, 0, text, {
      fontFamily: 'Arial',
      fontSize: '20px',
      color: '#ffffff',
    });
    buttonText.setOrigin(0.5);

    container.add([bg, buttonText]);

    // Make interactive
    const hitArea = new Phaser.Geom.Rectangle(
      -buttonWidth / 2,
      -buttonHeight / 2,
      buttonWidth,
      buttonHeight
    );
    container.setInteractive(hitArea, Phaser.Geom.Rectangle.Contains);

    container.on('pointerover', () => {
      bg.clear();
      bg.fillStyle(COLORS.BUTTON_HOVER, 1);
      bg.fillRoundedRect(-buttonWidth / 2, -buttonHeight / 2, buttonWidth, buttonHeight, 10);
      this.tweens.add({
        targets: container,
        scaleX: 1.05,
        scaleY: 1.05,
        duration: 100,
      });
    });

    container.on('pointerout', () => {
      bg.clear();
      bg.fillStyle(COLORS.BUTTON_BG, 1);
      bg.fillRoundedRect(-buttonWidth / 2, -buttonHeight / 2, buttonWidth, buttonHeight, 10);
      this.tweens.add({
        targets: container,
        scaleX: 1,
        scaleY: 1,
        duration: 100,
      });
    });

    container.on('pointerdown', callback);

    return container;
  }

  private showHighScores(): void {
    const scores = ScoreManager.getInstance().getHighScores();
    const centerX = GAME_CONFIG.WIDTH / 2;
    const centerY = GAME_CONFIG.HEIGHT / 2;

    // Overlay
    const overlay = this.add.graphics();
    overlay.fillStyle(0x000000, 0.8);
    overlay.fillRect(0, 0, GAME_CONFIG.WIDTH, GAME_CONFIG.HEIGHT);
    overlay.setInteractive(
      new Phaser.Geom.Rectangle(0, 0, GAME_CONFIG.WIDTH, GAME_CONFIG.HEIGHT),
      Phaser.Geom.Rectangle.Contains
    );

    // Panel
    const panelWidth = 400;
    const panelHeight = 500;
    const panel = this.add.graphics();
    panel.fillStyle(COLORS.BUTTON_BG, 1);
    panel.fillRoundedRect(
      centerX - panelWidth / 2,
      centerY - panelHeight / 2,
      panelWidth,
      panelHeight,
      15
    );

    // Title
    const title = this.add.text(centerX, centerY - panelHeight / 2 + 40, 'High Scores', {
      fontFamily: 'Arial',
      fontSize: '32px',
      color: '#4ecdc4',
    });
    title.setOrigin(0.5);

    // Scores list
    const startY = centerY - panelHeight / 2 + 100;
    const scoreTexts: Phaser.GameObjects.Text[] = [];

    if (scores.length === 0) {
      const noScores = this.add.text(centerX, startY + 100, 'No scores yet!', {
        fontFamily: 'Arial',
        fontSize: '18px',
        color: '#888888',
      });
      noScores.setOrigin(0.5);
      scoreTexts.push(noScores);
    } else {
      scores.forEach((score, index) => {
        const yPos = startY + index * 35;
        const rankText = this.add.text(centerX - 150, yPos, `${index + 1}.`, {
          fontFamily: 'Arial',
          fontSize: '18px',
          color: index < 3 ? '#ffd700' : '#ffffff',
        });
        const nameText = this.add.text(centerX - 120, yPos, score.name, {
          fontFamily: 'Arial',
          fontSize: '18px',
          color: '#ffffff',
        });
        const scoreText = this.add.text(centerX + 80, yPos, score.score.toString(), {
          fontFamily: 'Arial',
          fontSize: '18px',
          color: '#4ecdc4',
        });
        const dateText = this.add.text(centerX + 140, yPos, score.date, {
          fontFamily: 'Arial',
          fontSize: '14px',
          color: '#666666',
        });
        scoreTexts.push(rankText, nameText, scoreText, dateText);
      });
    }

    // Close button
    const closeBtn = this.add.text(centerX, centerY + panelHeight / 2 - 50, 'Close', {
      fontFamily: 'Arial',
      fontSize: '20px',
      color: '#ffffff',
      backgroundColor: '#4a5568',
      padding: { x: 20, y: 10 },
    });
    closeBtn.setOrigin(0.5);
    closeBtn.setInteractive({ useHandCursor: true });

    closeBtn.on('pointerover', () => {
      closeBtn.setBackgroundColor('#5a6578');
    });

    closeBtn.on('pointerout', () => {
      closeBtn.setBackgroundColor('#4a5568');
    });

    const closeModal = () => {
      overlay.destroy();
      panel.destroy();
      title.destroy();
      scoreTexts.forEach((t) => t.destroy());
      closeBtn.destroy();
    };

    closeBtn.on('pointerdown', closeModal);
    overlay.on('pointerdown', closeModal);
  }
}
