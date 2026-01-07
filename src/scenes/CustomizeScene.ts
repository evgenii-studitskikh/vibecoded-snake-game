import Phaser from 'phaser';
import { GAME_CONFIG, COLORS } from '../config/constants';
import { PlayerCustomization, SNAKE_COLORS, TEXTURE_TYPES } from '../types';
import { AudioManager } from '../managers/AudioManager';

export class CustomizeScene extends Phaser.Scene {
  private audioManager!: AudioManager;
  private customization: PlayerCustomization = {
    color: SNAKE_COLORS[0],
    texture: 'solid',
  };
  private previewGraphics!: Phaser.GameObjects.Graphics;
  private colorButtons: Phaser.GameObjects.Container[] = [];
  private textureButtons: Phaser.GameObjects.Container[] = [];

  constructor() {
    super({ key: 'CustomizeScene' });
  }

  create(): void {
    this.audioManager = new AudioManager(this);
    this.audioManager.init();

    // Load saved customization
    this.loadCustomization();

    const centerX = GAME_CONFIG.WIDTH / 2;

    // Title
    const title = this.add.text(centerX, 50, 'Customize Your Snake', {
      fontFamily: 'Arial',
      fontSize: '36px',
      color: '#ffffff',
    });
    title.setOrigin(0.5);

    // Preview area
    this.previewGraphics = this.add.graphics();
    this.drawPreview();

    // Color selection
    const colorLabel = this.add.text(centerX, 280, 'Color', {
      fontFamily: 'Arial',
      fontSize: '24px',
      color: '#ffffff',
    });
    colorLabel.setOrigin(0.5);

    this.createColorPicker(centerX, 330);

    // Texture selection
    const textureLabel = this.add.text(centerX, 420, 'Pattern', {
      fontFamily: 'Arial',
      fontSize: '24px',
      color: '#ffffff',
    });
    textureLabel.setOrigin(0.5);

    this.createTexturePicker(centerX, 480);

    // Back button
    this.createButton(centerX - 100, GAME_CONFIG.HEIGHT - 80, 'Back', () => {
      this.audioManager.playSound('menu_select');
      this.scene.start('MenuScene');
    });

    // Save button
    this.createButton(centerX + 100, GAME_CONFIG.HEIGHT - 80, 'Save', () => {
      this.audioManager.playSound('menu_select');
      this.saveCustomization();
      this.scene.start('MenuScene');
    });
  }

  private loadCustomization(): void {
    try {
      const saved = localStorage.getItem(GAME_CONFIG.STORAGE_KEYS.CUSTOMIZATION);
      if (saved) {
        this.customization = JSON.parse(saved);
      }
    } catch {
      // Use defaults
    }
  }

  private saveCustomization(): void {
    try {
      localStorage.setItem(
        GAME_CONFIG.STORAGE_KEYS.CUSTOMIZATION,
        JSON.stringify(this.customization)
      );
    } catch (e) {
      console.warn('Failed to save customization:', e);
    }
  }

  private createColorPicker(centerX: number, y: number): void {
    const buttonSize = 50;
    const spacing = 60;
    const startX = centerX - ((SNAKE_COLORS.length - 1) * spacing) / 2;

    SNAKE_COLORS.forEach((color, index) => {
      const x = startX + index * spacing;
      const container = this.createColorButton(x, y, color, buttonSize);
      this.colorButtons.push(container);
    });
  }

  private createColorButton(
    x: number,
    y: number,
    color: string,
    size: number
  ): Phaser.GameObjects.Container {
    const container = this.add.container(x, y);
    const colorValue = Phaser.Display.Color.HexStringToColor(color).color;

    const bg = this.add.graphics();
    bg.fillStyle(colorValue, 1);
    bg.fillRoundedRect(-size / 2, -size / 2, size, size, 8);

    // Selection indicator
    const selector = this.add.graphics();
    selector.lineStyle(3, 0xffffff, 1);
    selector.strokeRoundedRect(-size / 2 - 3, -size / 2 - 3, size + 6, size + 6, 10);
    selector.setVisible(this.customization.color === color);

    container.add([bg, selector]);
    container.setData('color', color);
    container.setData('selector', selector);

    const hitArea = new Phaser.Geom.Rectangle(-size / 2, -size / 2, size, size);
    container.setInteractive(hitArea, Phaser.Geom.Rectangle.Contains);

    container.on('pointerdown', () => {
      this.audioManager.playSound('menu_select');
      this.customization.color = color;
      this.updateColorSelection();
      this.drawPreview();
    });

    container.on('pointerover', () => {
      this.tweens.add({
        targets: container,
        scaleX: 1.15,
        scaleY: 1.15,
        duration: 100,
      });
    });

    container.on('pointerout', () => {
      this.tweens.add({
        targets: container,
        scaleX: 1,
        scaleY: 1,
        duration: 100,
      });
    });

    return container;
  }

  private updateColorSelection(): void {
    this.colorButtons.forEach((container) => {
      const selector = container.getData('selector') as Phaser.GameObjects.Graphics;
      const color = container.getData('color') as string;
      selector.setVisible(this.customization.color === color);
    });
  }

  private createTexturePicker(centerX: number, y: number): void {
    const buttonWidth = 120;
    const spacing = 140;
    const startX = centerX - ((TEXTURE_TYPES.length - 1) * spacing) / 2;

    TEXTURE_TYPES.forEach((texture, index) => {
      const x = startX + index * spacing;
      const container = this.createTextureButton(x, y, texture, buttonWidth);
      this.textureButtons.push(container);
    });
  }

  private createTextureButton(
    x: number,
    y: number,
    texture: typeof TEXTURE_TYPES[number],
    width: number
  ): Phaser.GameObjects.Container {
    const container = this.add.container(x, y);
    const height = 40;

    const bg = this.add.graphics();
    const isSelected = this.customization.texture === texture;
    bg.fillStyle(isSelected ? COLORS.UI_PRIMARY : COLORS.BUTTON_BG, 1);
    bg.fillRoundedRect(-width / 2, -height / 2, width, height, 8);

    const label = this.add.text(0, 0, texture.charAt(0).toUpperCase() + texture.slice(1), {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#ffffff',
    });
    label.setOrigin(0.5);

    container.add([bg, label]);
    container.setData('texture', texture);
    container.setData('bg', bg);

    const hitArea = new Phaser.Geom.Rectangle(-width / 2, -height / 2, width, height);
    container.setInteractive(hitArea, Phaser.Geom.Rectangle.Contains);

    container.on('pointerdown', () => {
      this.audioManager.playSound('menu_select');
      this.customization.texture = texture;
      this.updateTextureSelection();
      this.drawPreview();
    });

    container.on('pointerover', () => {
      if (this.customization.texture !== texture) {
        bg.clear();
        bg.fillStyle(COLORS.BUTTON_HOVER, 1);
        bg.fillRoundedRect(-width / 2, -height / 2, width, height, 8);
      }
    });

    container.on('pointerout', () => {
      if (this.customization.texture !== texture) {
        bg.clear();
        bg.fillStyle(COLORS.BUTTON_BG, 1);
        bg.fillRoundedRect(-width / 2, -height / 2, width, height, 8);
      }
    });

    return container;
  }

  private updateTextureSelection(): void {
    const width = 120;
    const height = 40;

    this.textureButtons.forEach((container) => {
      const bg = container.getData('bg') as Phaser.GameObjects.Graphics;
      const texture = container.getData('texture') as string;
      const isSelected = this.customization.texture === texture;

      bg.clear();
      bg.fillStyle(isSelected ? COLORS.UI_PRIMARY : COLORS.BUTTON_BG, 1);
      bg.fillRoundedRect(-width / 2, -height / 2, width, height, 8);
    });
  }

  private drawPreview(): void {
    this.previewGraphics.clear();

    const centerX = GAME_CONFIG.WIDTH / 2;
    const centerY = 170;
    const segmentSize = 40;
    const segments = 5;
    const startX = centerX - ((segments - 1) * segmentSize) / 2;

    const color = Phaser.Display.Color.HexStringToColor(this.customization.color).color;

    // Draw preview border
    this.previewGraphics.lineStyle(2, COLORS.GRID_LINE, 0.5);
    this.previewGraphics.strokeRoundedRect(
      centerX - 140,
      centerY - 50,
      280,
      100,
      10
    );

    // Draw snake segments
    for (let i = 0; i < segments; i++) {
      const x = startX + i * segmentSize - segmentSize / 2;
      const y = centerY - segmentSize / 2;
      const isHead = i === 0;
      const padding = isHead ? 2 : 4;
      const radius = isHead ? 8 : 4;

      let segmentColor = color;

      switch (this.customization.texture) {
        case 'striped':
          if (i % 2 !== 0) {
            segmentColor = Phaser.Display.Color.ValueToColor(color).darken(30).color;
          }
          break;
        case 'gradient':
          const gradientFactor = 1 - (i / segments) * 0.5;
          const gradientColorObj = Phaser.Display.Color.ValueToColor(color);
          gradientColorObj.darken((1 - gradientFactor) * 50);
          segmentColor = gradientColorObj.color;
          break;
      }

      this.previewGraphics.fillStyle(segmentColor, 1);
      this.previewGraphics.fillRoundedRect(
        x + padding,
        y + padding,
        segmentSize - padding * 2,
        segmentSize - padding * 2,
        radius
      );

      // Draw eyes on head
      if (isHead) {
        this.previewGraphics.fillStyle(0xffffff, 1);
        this.previewGraphics.fillCircle(x + segmentSize / 2 + 5, y + segmentSize / 2 - 8, 6);
        this.previewGraphics.fillCircle(x + segmentSize / 2 + 5, y + segmentSize / 2 + 8, 6);
        this.previewGraphics.fillStyle(0x000000, 1);
        this.previewGraphics.fillCircle(x + segmentSize / 2 + 5, y + segmentSize / 2 - 8, 3);
        this.previewGraphics.fillCircle(x + segmentSize / 2 + 5, y + segmentSize / 2 + 8, 3);
      }
    }
  }

  private createButton(
    x: number,
    y: number,
    text: string,
    callback: () => void
  ): Phaser.GameObjects.Container {
    const container = this.add.container(x, y);

    const buttonWidth = 150;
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
}
