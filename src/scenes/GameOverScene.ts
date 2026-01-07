import Phaser from 'phaser';
import { GAME_CONFIG, COLORS } from '../config/constants';
import { ScoreManager } from '../managers/ScoreManager';
import { AudioManager } from '../managers/AudioManager';

export class GameOverScene extends Phaser.Scene {
  private score: number = 0;
  private isMultiplayer: boolean = false;
  private playerScores: [string, number][] = [];
  private audioManager!: AudioManager;
  private nameInput: HTMLInputElement | null = null;

  constructor() {
    super({ key: 'GameOverScene' });
  }

  init(data: { score: number; isMultiplayer?: boolean; playerScores?: [string, number][] }): void {
    this.score = data.score || 0;
    this.isMultiplayer = data.isMultiplayer || false;
    this.playerScores = data.playerScores || [];
  }

  create(): void {
    this.audioManager = new AudioManager(this);
    this.audioManager.init();

    const centerX = GAME_CONFIG.WIDTH / 2;
    const centerY = GAME_CONFIG.HEIGHT / 2;

    // Game Over title
    const title = this.add.text(centerX, 80, 'GAME OVER', {
      fontFamily: 'Arial Black, Arial',
      fontSize: '56px',
      color: '#ff6b6b',
      stroke: '#000000',
      strokeThickness: 4,
    });
    title.setOrigin(0.5);

    if (this.isMultiplayer) {
      this.showMultiplayerResults(centerX, centerY);
    } else {
      this.showSinglePlayerResults(centerX, centerY);
    }

    // Buttons
    const buttonY = GAME_CONFIG.HEIGHT - 120;

    this.createButton(centerX - 140, buttonY, 'Play Again', () => {
      this.cleanupInput();
      this.audioManager.playSound('menu_select');
      this.scene.start('GameScene', { multiplayer: this.isMultiplayer });
    });

    this.createButton(centerX + 140, buttonY, 'Main Menu', () => {
      this.cleanupInput();
      this.audioManager.playSound('menu_select');
      this.scene.start('MenuScene');
    });

    // Animate title
    this.tweens.add({
      targets: title,
      alpha: 0.7,
      duration: 500,
      yoyo: true,
      repeat: -1,
    });
  }

  private showSinglePlayerResults(centerX: number, centerY: number): void {
    // Score display
    const scoreText = this.add.text(centerX, centerY - 100, `Your Score: ${this.score}`, {
      fontFamily: 'Arial',
      fontSize: '36px',
      color: '#4ecdc4',
    });
    scoreText.setOrigin(0.5);

    const scoreManager = ScoreManager.getInstance();
    const isNewHighScore = scoreManager.isHighScore(this.score);

    if (isNewHighScore && this.score > 0) {
      // New high score!
      const highScoreLabel = this.add.text(centerX, centerY - 40, 'NEW HIGH SCORE!', {
        fontFamily: 'Arial',
        fontSize: '28px',
        color: '#ffd700',
      });
      highScoreLabel.setOrigin(0.5);

      this.tweens.add({
        targets: highScoreLabel,
        scaleX: 1.1,
        scaleY: 1.1,
        duration: 300,
        yoyo: true,
        repeat: -1,
      });

      // Name input
      const inputLabel = this.add.text(centerX, centerY + 20, 'Enter your name:', {
        fontFamily: 'Arial',
        fontSize: '18px',
        color: '#ffffff',
      });
      inputLabel.setOrigin(0.5);

      this.createNameInput(centerX, centerY + 60, (name) => {
        scoreManager.addScore(name, this.score);
        this.showSavedMessage(centerX, centerY + 120);
      });
    } else {
      // Show current high score
      const highScore = scoreManager.getHighestScore();
      const highScoreText = this.add.text(centerX, centerY - 40, `High Score: ${highScore}`, {
        fontFamily: 'Arial',
        fontSize: '24px',
        color: '#888888',
      });
      highScoreText.setOrigin(0.5);
    }
  }

  private showMultiplayerResults(centerX: number, centerY: number): void {
    // Sort scores
    const sortedScores = [...this.playerScores].sort((a, b) => b[1] - a[1]);

    const resultsLabel = this.add.text(centerX, centerY - 120, 'Final Standings', {
      fontFamily: 'Arial',
      fontSize: '28px',
      color: '#ffffff',
    });
    resultsLabel.setOrigin(0.5);

    sortedScores.forEach(([playerId, score], index) => {
      const yPos = centerY - 60 + index * 40;
      const rank = index + 1;
      const rankColors = ['#ffd700', '#c0c0c0', '#cd7f32', '#ffffff', '#ffffff', '#ffffff'];
      const isWinner = index === 0;

      const text = this.add.text(
        centerX,
        yPos,
        `${rank}. ${playerId.substring(0, 8)}... - ${score} pts`,
        {
          fontFamily: 'Arial',
          fontSize: isWinner ? '24px' : '20px',
          color: rankColors[index] || '#ffffff',
        }
      );
      text.setOrigin(0.5);

      if (isWinner) {
        this.tweens.add({
          targets: text,
          scaleX: 1.05,
          scaleY: 1.05,
          duration: 500,
          yoyo: true,
          repeat: -1,
        });
      }
    });
  }

  private createNameInput(x: number, y: number, onSubmit: (name: string) => void): void {
    // Create HTML input element
    this.nameInput = document.createElement('input');
    this.nameInput.type = 'text';
    this.nameInput.maxLength = 10;
    this.nameInput.placeholder = 'Your name';
    this.nameInput.style.cssText = `
      position: absolute;
      width: 200px;
      padding: 10px;
      font-size: 18px;
      text-align: center;
      border: 2px solid #4ecdc4;
      border-radius: 8px;
      background: #2d3748;
      color: white;
      outline: none;
    `;

    // Position the input
    const canvas = this.game.canvas;
    const canvasRect = canvas.getBoundingClientRect();
    const scaleX = canvasRect.width / GAME_CONFIG.WIDTH;
    const scaleY = canvasRect.height / GAME_CONFIG.HEIGHT;

    this.nameInput.style.left = `${canvasRect.left + (x - 100) * scaleX}px`;
    this.nameInput.style.top = `${canvasRect.top + y * scaleY}px`;
    this.nameInput.style.transform = `scale(${scaleX}, ${scaleY})`;
    this.nameInput.style.transformOrigin = 'top left';

    document.body.appendChild(this.nameInput);
    this.nameInput.focus();

    // Submit button
    const submitBtn = this.add.text(x + 130, y + 15, 'Save', {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#ffffff',
      backgroundColor: '#4ecdc4',
      padding: { x: 15, y: 8 },
    });
    submitBtn.setOrigin(0.5);
    submitBtn.setInteractive({ useHandCursor: true });

    const handleSubmit = () => {
      const name = this.nameInput?.value.trim() || 'Player';
      onSubmit(name);
      this.cleanupInput();
      submitBtn.destroy();
    };

    submitBtn.on('pointerdown', handleSubmit);

    this.nameInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        handleSubmit();
      }
    });
  }

  private showSavedMessage(x: number, y: number): void {
    const savedText = this.add.text(x, y, 'Score saved!', {
      fontFamily: 'Arial',
      fontSize: '20px',
      color: '#4ecdc4',
    });
    savedText.setOrigin(0.5);

    this.tweens.add({
      targets: savedText,
      alpha: 0,
      delay: 2000,
      duration: 500,
    });
  }

  private cleanupInput(): void {
    if (this.nameInput && this.nameInput.parentNode) {
      this.nameInput.parentNode.removeChild(this.nameInput);
      this.nameInput = null;
    }
  }

  private createButton(
    x: number,
    y: number,
    text: string,
    callback: () => void
  ): Phaser.GameObjects.Container {
    const container = this.add.container(x, y);

    const buttonWidth = 180;
    const buttonHeight = 45;

    const bg = this.add.graphics();
    bg.fillStyle(COLORS.BUTTON_BG, 1);
    bg.fillRoundedRect(-buttonWidth / 2, -buttonHeight / 2, buttonWidth, buttonHeight, 8);

    const buttonText = this.add.text(0, 0, text, {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#ffffff',
    });
    buttonText.setOrigin(0.5);

    container.add([bg, buttonText]);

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
      bg.fillRoundedRect(-buttonWidth / 2, -buttonHeight / 2, buttonWidth, buttonHeight, 8);
    });

    container.on('pointerout', () => {
      bg.clear();
      bg.fillStyle(COLORS.BUTTON_BG, 1);
      bg.fillRoundedRect(-buttonWidth / 2, -buttonHeight / 2, buttonWidth, buttonHeight, 8);
    });

    container.on('pointerdown', callback);

    return container;
  }

  shutdown(): void {
    this.cleanupInput();
  }
}
