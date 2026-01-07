import Phaser from 'phaser';
import { Position } from '../types';
import { GAME_CONFIG, COLORS } from '../config/constants';

export class Food {
  private scene: Phaser.Scene;
  private position: Position;
  private graphics: Phaser.GameObjects.Graphics;
  private pulseTimer: Phaser.Time.TimerEvent | null = null;
  private scale: number = 1;

  constructor(scene: Phaser.Scene, excludePositions: Position[] = []) {
    this.scene = scene;
    this.graphics = scene.add.graphics();
    this.position = this.findValidPosition(excludePositions);
    this.draw();
    this.startPulseAnimation();
  }

  private findValidPosition(excludePositions: Position[]): Position {
    let position: Position;
    let attempts = 0;
    const maxAttempts = 100;

    do {
      position = {
        x: Math.floor(Math.random() * GAME_CONFIG.GRID_SIZE),
        y: Math.floor(Math.random() * GAME_CONFIG.GRID_SIZE),
      };
      attempts++;
    } while (
      attempts < maxAttempts &&
      excludePositions.some(
        (excluded) => excluded.x === position.x && excluded.y === position.y
      )
    );

    return position;
  }

  getPosition(): Position {
    return { ...this.position };
  }

  respawn(excludePositions: Position[]): void {
    this.position = this.findValidPosition(excludePositions);
    this.draw();
  }

  setPosition(position: Position): void {
    this.position = { ...position };
    this.draw();
  }

  private draw(): void {
    this.graphics.clear();

    const cellSize = GAME_CONFIG.CELL_SIZE;
    const x = this.position.x * cellSize + cellSize / 2;
    const y = this.position.y * cellSize + cellSize / 2;
    const radius = (cellSize / 2 - 4) * this.scale;

    // Glow effect
    this.graphics.fillStyle(COLORS.FOOD, 0.3);
    this.graphics.fillCircle(x, y, radius + 4);

    // Main food
    this.graphics.fillStyle(COLORS.FOOD, 1);
    this.graphics.fillCircle(x, y, radius);

    // Highlight
    this.graphics.fillStyle(0xffffff, 0.4);
    this.graphics.fillCircle(x - radius / 3, y - radius / 3, radius / 3);
  }

  private startPulseAnimation(): void {
    this.pulseTimer = this.scene.time.addEvent({
      delay: 50,
      callback: () => {
        this.scale = 0.9 + Math.sin(Date.now() / 200) * 0.1;
        this.draw();
      },
      loop: true,
    });
  }

  destroy(): void {
    if (this.pulseTimer) {
      this.pulseTimer.destroy();
    }
    this.graphics.destroy();
  }
}
