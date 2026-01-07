import Phaser from 'phaser';
import { Direction, Position, SnakeSegment, PlayerCustomization } from '../types';
import { GAME_CONFIG } from '../config/constants';

export class Snake {
  private segments: SnakeSegment[] = [];
  private direction: Direction = 'RIGHT';
  private nextDirection: Direction = 'RIGHT';
  private graphics: Phaser.GameObjects.Graphics;
  private customization: PlayerCustomization;
  private alive: boolean = true;
  private score: number = 0;

  constructor(
    scene: Phaser.Scene,
    startX: number,
    startY: number,
    customization: PlayerCustomization
  ) {
    this.customization = customization;
    this.graphics = scene.add.graphics();

    // Initialize snake with starting segments
    for (let i = 0; i < GAME_CONFIG.INITIAL_SNAKE_LENGTH; i++) {
      this.segments.push({ x: startX - i, y: startY });
    }

    this.draw();
  }

  update(): boolean {
    if (!this.alive) return false;

    // Apply queued direction change
    this.direction = this.nextDirection;

    // Calculate new head position
    const head = this.segments[0];
    const newHead: Position = { x: head.x, y: head.y };

    switch (this.direction) {
      case 'UP':
        newHead.y -= 1;
        break;
      case 'DOWN':
        newHead.y += 1;
        break;
      case 'LEFT':
        newHead.x -= 1;
        break;
      case 'RIGHT':
        newHead.x += 1;
        break;
    }

    // Wrap around screen (Pac-Man style)
    if (newHead.x < 0) {
      newHead.x = GAME_CONFIG.GRID_SIZE - 1;
    } else if (newHead.x >= GAME_CONFIG.GRID_SIZE) {
      newHead.x = 0;
    }
    if (newHead.y < 0) {
      newHead.y = GAME_CONFIG.GRID_SIZE - 1;
    } else if (newHead.y >= GAME_CONFIG.GRID_SIZE) {
      newHead.y = 0;
    }

    // Check self collision
    if (this.checkSelfCollision(newHead)) {
      this.die();
      return false;
    }

    // Move snake
    this.segments.unshift(newHead);
    this.segments.pop();

    this.draw();
    return true;
  }

  setDirection(newDirection: Direction): void {
    // Prevent reversing direction
    const opposites: { [key in Direction]: Direction } = {
      UP: 'DOWN',
      DOWN: 'UP',
      LEFT: 'RIGHT',
      RIGHT: 'LEFT',
    };

    if (opposites[newDirection] !== this.direction) {
      this.nextDirection = newDirection;
    }
  }

  grow(): void {
    // Add a segment at the tail position
    const tail = this.segments[this.segments.length - 1];
    this.segments.push({ x: tail.x, y: tail.y });
    this.score += GAME_CONFIG.POINTS_PER_FOOD;
  }

  getHeadPosition(): Position {
    return { ...this.segments[0] };
  }

  getSegments(): SnakeSegment[] {
    return [...this.segments];
  }

  getDirection(): Direction {
    return this.direction;
  }

  getScore(): number {
    return this.score;
  }

  isAlive(): boolean {
    return this.alive;
  }

  checkCollisionWith(position: Position): boolean {
    return this.segments.some(
      (segment) => segment.x === position.x && segment.y === position.y
    );
  }

  checkCollisionWithSnake(other: Snake): boolean {
    const head = this.getHeadPosition();
    return other.getSegments().some(
      (segment) => segment.x === head.x && segment.y === head.y
    );
  }

  private checkSelfCollision(newHead: Position): boolean {
    // Skip the last segment as it will move
    return this.segments
      .slice(0, -1)
      .some((segment) => segment.x === newHead.x && segment.y === newHead.y);
  }

  die(): void {
    this.alive = false;
    this.draw();
  }

  private draw(): void {
    this.graphics.clear();

    const cellSize = GAME_CONFIG.CELL_SIZE;
    const color = Phaser.Display.Color.HexStringToColor(this.customization.color).color;
    const alpha = this.alive ? 1 : 0.4;

    this.segments.forEach((segment, index) => {
      const x = segment.x * cellSize;
      const y = segment.y * cellSize;
      const isHead = index === 0;
      const padding = isHead ? 2 : 4;
      const radius = isHead ? 8 : 4;

      // Apply texture pattern
      switch (this.customization.texture) {
        case 'striped':
          if (index % 2 === 0) {
            this.graphics.fillStyle(color, alpha);
          } else {
            this.graphics.fillStyle(
              Phaser.Display.Color.ValueToColor(color).darken(30).color,
              alpha
            );
          }
          break;
        case 'gradient':
          const gradientFactor = 1 - (index / this.segments.length) * 0.5;
          const gradientColor = Phaser.Display.Color.ValueToColor(color);
          gradientColor.darken((1 - gradientFactor) * 50);
          this.graphics.fillStyle(gradientColor.color, alpha);
          break;
        default: // solid
          this.graphics.fillStyle(color, alpha);
      }

      this.graphics.fillRoundedRect(
        x + padding,
        y + padding,
        cellSize - padding * 2,
        cellSize - padding * 2,
        radius
      );

      // Draw eyes on head
      if (isHead && this.alive) {
        this.drawEyes(x, y, cellSize);
      }
    });
  }

  private drawEyes(x: number, y: number, cellSize: number): void {
    const eyeSize = 6;
    const eyeOffset = 10;

    this.graphics.fillStyle(0xffffff, 1);

    let eye1X: number, eye1Y: number, eye2X: number, eye2Y: number;

    switch (this.direction) {
      case 'UP':
        eye1X = x + cellSize / 2 - eyeOffset;
        eye1Y = y + cellSize / 2 - eyeOffset / 2;
        eye2X = x + cellSize / 2 + eyeOffset;
        eye2Y = y + cellSize / 2 - eyeOffset / 2;
        break;
      case 'DOWN':
        eye1X = x + cellSize / 2 - eyeOffset;
        eye1Y = y + cellSize / 2 + eyeOffset / 2;
        eye2X = x + cellSize / 2 + eyeOffset;
        eye2Y = y + cellSize / 2 + eyeOffset / 2;
        break;
      case 'LEFT':
        eye1X = x + cellSize / 2 - eyeOffset / 2;
        eye1Y = y + cellSize / 2 - eyeOffset;
        eye2X = x + cellSize / 2 - eyeOffset / 2;
        eye2Y = y + cellSize / 2 + eyeOffset;
        break;
      case 'RIGHT':
      default:
        eye1X = x + cellSize / 2 + eyeOffset / 2;
        eye1Y = y + cellSize / 2 - eyeOffset;
        eye2X = x + cellSize / 2 + eyeOffset / 2;
        eye2Y = y + cellSize / 2 + eyeOffset;
        break;
    }

    this.graphics.fillCircle(eye1X, eye1Y, eyeSize);
    this.graphics.fillCircle(eye2X, eye2Y, eyeSize);

    // Pupils
    this.graphics.fillStyle(0x000000, 1);
    this.graphics.fillCircle(eye1X, eye1Y, eyeSize / 2);
    this.graphics.fillCircle(eye2X, eye2Y, eyeSize / 2);
  }

  destroy(): void {
    this.graphics.destroy();
  }

  // For multiplayer sync
  setSegments(segments: SnakeSegment[]): void {
    this.segments = segments;
    this.draw();
  }

  setAlive(alive: boolean): void {
    this.alive = alive;
    this.draw();
  }

  setScore(score: number): void {
    this.score = score;
  }
}
