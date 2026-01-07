import Phaser from 'phaser';
import { Snake } from '../objects/Snake';
import { Food } from '../objects/Food';
import { PlayerCustomization, PlayerData, Position, SNAKE_COLORS } from '../types';
import { GAME_CONFIG, COLORS } from '../config/constants';
import { AudioManager } from '../managers/AudioManager';
import { MultiplayerManager } from '../managers/MultiplayerManager';

export class GameScene extends Phaser.Scene {
  private snake!: Snake;
  private food!: Food;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasdKeys!: { W: Phaser.Input.Keyboard.Key; A: Phaser.Input.Keyboard.Key; S: Phaser.Input.Keyboard.Key; D: Phaser.Input.Keyboard.Key };
  private moveTimer!: Phaser.Time.TimerEvent;
  private scoreText!: Phaser.GameObjects.Text;
  private audioManager!: AudioManager;
  private gridGraphics!: Phaser.GameObjects.Graphics;
  private customization!: PlayerCustomization;
  private isPaused: boolean = false;
  private pauseText!: Phaser.GameObjects.Text;

  // Multiplayer
  private isMultiplayer: boolean = false;
  private isHost: boolean = false;
  private multiplayerManager: MultiplayerManager | null = null;
  private otherSnakes: Map<string, Snake> = new Map();
  private playerScores: Map<string, number> = new Map();
  private scoreboardTexts: Phaser.GameObjects.Text[] = [];

  constructor() {
    super({ key: 'GameScene' });
  }

  init(data: { multiplayer?: boolean; isHost?: boolean; multiplayerManager?: MultiplayerManager }): void {
    this.isMultiplayer = data.multiplayer || false;
    this.isHost = data.isHost || false;
    this.multiplayerManager = data.multiplayerManager || null;
    this.otherSnakes.clear();
    this.playerScores.clear();
  }

  create(): void {
    // Load customization
    this.loadCustomization();

    // Draw grid
    this.drawGrid();

    // Create snake with position based on player index in multiplayer
    const startPos = this.getStartPosition();
    this.snake = new Snake(this, startPos.x, startPos.y, this.customization);

    // Create food
    this.food = new Food(this, this.snake.getSegments());

    // Set up input
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.wasdKeys = this.input.keyboard!.addKeys('W,A,S,D') as {
      W: Phaser.Input.Keyboard.Key;
      A: Phaser.Input.Keyboard.Key;
      S: Phaser.Input.Keyboard.Key;
      D: Phaser.Input.Keyboard.Key;
    };

    // Pause key
    this.input.keyboard!.on('keydown-ESC', () => this.togglePause());
    this.input.keyboard!.on('keydown-P', () => this.togglePause());

    // Set up audio
    this.audioManager = new AudioManager();
    this.audioManager.init();

    // Create UI
    this.createUI();

    // Start game loop
    this.moveTimer = this.time.addEvent({
      delay: GAME_CONFIG.TICK_RATE,
      callback: this.gameTick,
      callbackScope: this,
      loop: true,
    });

    // Set up multiplayer if needed
    if (this.isMultiplayer && this.multiplayerManager) {
      this.setupMultiplayer();
    }
  }

  private loadCustomization(): void {
    try {
      const saved = localStorage.getItem(GAME_CONFIG.STORAGE_KEYS.CUSTOMIZATION);
      if (saved) {
        this.customization = JSON.parse(saved);
      } else {
        this.customization = { color: SNAKE_COLORS[0], texture: 'solid' };
      }
    } catch {
      this.customization = { color: SNAKE_COLORS[0], texture: 'solid' };
    }
  }

  private getStartPosition(): Position {
    // In single player, start at default position
    if (!this.isMultiplayer || !this.multiplayerManager) {
      return {
        x: Math.floor(GAME_CONFIG.GRID_SIZE / 4),
        y: Math.floor(GAME_CONFIG.GRID_SIZE / 2),
      };
    }

    // In multiplayer, each player gets a different starting position
    const playerIndex = this.multiplayerManager.getPlayerIndex(
      this.multiplayerManager.getPeerId()
    );

    // Define spawn positions for up to 6 players (spread around the grid)
    const spawnPositions = [
      { x: 4, y: 4 },                                           // Top-left
      { x: GAME_CONFIG.GRID_SIZE - 5, y: GAME_CONFIG.GRID_SIZE - 5 }, // Bottom-right
      { x: GAME_CONFIG.GRID_SIZE - 5, y: 4 },                   // Top-right
      { x: 4, y: GAME_CONFIG.GRID_SIZE - 5 },                   // Bottom-left
      { x: Math.floor(GAME_CONFIG.GRID_SIZE / 2), y: 4 },       // Top-center
      { x: Math.floor(GAME_CONFIG.GRID_SIZE / 2), y: GAME_CONFIG.GRID_SIZE - 5 }, // Bottom-center
    ];

    return spawnPositions[playerIndex % spawnPositions.length];
  }

  private drawGrid(): void {
    this.gridGraphics = this.add.graphics();
    this.gridGraphics.lineStyle(1, COLORS.GRID_LINE, 0.3);

    const cellSize = GAME_CONFIG.CELL_SIZE;
    const gridSize = GAME_CONFIG.GRID_SIZE;

    // Vertical lines
    for (let i = 0; i <= gridSize; i++) {
      this.gridGraphics.moveTo(i * cellSize, 0);
      this.gridGraphics.lineTo(i * cellSize, gridSize * cellSize);
    }

    // Horizontal lines
    for (let i = 0; i <= gridSize; i++) {
      this.gridGraphics.moveTo(0, i * cellSize);
      this.gridGraphics.lineTo(gridSize * cellSize, i * cellSize);
    }

    this.gridGraphics.strokePath();
  }

  private createUI(): void {
    // Score text
    this.scoreText = this.add.text(10, 10, 'Score: 0', {
      fontFamily: 'Arial',
      fontSize: '24px',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 2,
    });

    // Pause text (hidden initially)
    this.pauseText = this.add.text(
      GAME_CONFIG.WIDTH / 2,
      GAME_CONFIG.HEIGHT / 2,
      'PAUSED\n\nPress ESC or P to resume',
      {
        fontFamily: 'Arial',
        fontSize: '32px',
        color: '#ffffff',
        align: 'center',
        stroke: '#000000',
        strokeThickness: 4,
      }
    );
    this.pauseText.setOrigin(0.5);
    this.pauseText.setVisible(false);
    this.pauseText.setDepth(100);

    // Multiplayer scoreboard
    if (this.isMultiplayer) {
      this.updateScoreboard();
    }
  }

  private gameTick(): void {
    if (this.isPaused || !this.snake.isAlive()) return;

    // Handle input
    this.handleInput();

    // Move snake
    const moved = this.snake.update();

    if (!moved) {
      // Snake died
      this.audioManager.playSound('die');
      this.gameOver();
      return;
    }

    // Check multiplayer collisions
    if (this.isMultiplayer) {
      for (const [, otherSnake] of this.otherSnakes) {
        if (otherSnake.isAlive() && this.snake.checkCollisionWithSnake(otherSnake)) {
          this.snake.die();
          this.audioManager.playSound('die');
          this.gameOver();
          return;
        }
      }
    }

    // Check food collision
    const head = this.snake.getHeadPosition();
    const foodPos = this.food.getPosition();

    if (head.x === foodPos.x && head.y === foodPos.y) {
      this.snake.grow();
      this.audioManager.playSound('eat');
      this.updateScore();

      // Respawn food
      const allPositions = this.getAllSnakePositions();
      this.food.respawn(allPositions);

      // Broadcast food position if host
      if (this.isMultiplayer && this.isHost && this.multiplayerManager) {
        this.multiplayerManager.broadcastFood(this.food.getPosition());
      }
    }

    // Broadcast state in multiplayer
    if (this.isMultiplayer && this.multiplayerManager) {
      this.multiplayerManager.broadcastState({
        segments: this.snake.getSegments(),
        direction: this.snake.getDirection(),
        score: this.snake.getScore(),
        alive: this.snake.isAlive(),
      });
    }
  }

  private handleInput(): void {
    if (Phaser.Input.Keyboard.JustDown(this.cursors.up) || Phaser.Input.Keyboard.JustDown(this.wasdKeys.W)) {
      this.snake.setDirection('UP');
    } else if (Phaser.Input.Keyboard.JustDown(this.cursors.down) || Phaser.Input.Keyboard.JustDown(this.wasdKeys.S)) {
      this.snake.setDirection('DOWN');
    } else if (Phaser.Input.Keyboard.JustDown(this.cursors.left) || Phaser.Input.Keyboard.JustDown(this.wasdKeys.A)) {
      this.snake.setDirection('LEFT');
    } else if (Phaser.Input.Keyboard.JustDown(this.cursors.right) || Phaser.Input.Keyboard.JustDown(this.wasdKeys.D)) {
      this.snake.setDirection('RIGHT');
    }
  }

  private updateScore(): void {
    this.scoreText.setText(`Score: ${this.snake.getScore()}`);
    if (this.isMultiplayer && this.multiplayerManager) {
      this.playerScores.set(this.multiplayerManager.getPeerId(), this.snake.getScore());
      this.updateScoreboard();
    }
  }

  private togglePause(): void {
    this.isPaused = !this.isPaused;
    this.pauseText.setVisible(this.isPaused);
  }

  private getAllSnakePositions(): Position[] {
    const positions = [...this.snake.getSegments()];
    for (const [, snake] of this.otherSnakes) {
      positions.push(...snake.getSegments());
    }
    return positions;
  }

  private setupMultiplayer(): void {
    if (!this.multiplayerManager) return;

    // Handle incoming player states
    this.multiplayerManager.onPlayerState((peerId: string, data: Partial<PlayerData>) => {
      let snake = this.otherSnakes.get(peerId);

      if (!snake) {
        // Create new snake for this player
        const playerIndex = this.multiplayerManager!.getPlayerIndex(peerId);
        const colorIndex = playerIndex % SNAKE_COLORS.length;
        snake = new Snake(this, 0, 0, {
          color: SNAKE_COLORS[colorIndex],
          texture: 'solid',
        });
        this.otherSnakes.set(peerId, snake);
      }

      // Update snake state
      if (data.segments) snake.setSegments(data.segments);
      if (data.alive !== undefined) snake.setAlive(data.alive);
      if (data.score !== undefined) {
        snake.setScore(data.score);
        this.playerScores.set(peerId, data.score);
        this.updateScoreboard();
      }
    });

    // Handle food updates (from host)
    this.multiplayerManager.onFoodUpdate((position: Position) => {
      if (!this.isHost) {
        this.food.setPosition(position);
      }
    });

    // Handle player disconnect
    this.multiplayerManager.onPlayerLeave((peerId: string) => {
      const snake = this.otherSnakes.get(peerId);
      if (snake) {
        snake.destroy();
        this.otherSnakes.delete(peerId);
        this.playerScores.delete(peerId);
        this.updateScoreboard();
      }
    });

    // Handle game over from other players
    this.multiplayerManager.onGameOver(() => {
      this.gameOver();
    });
  }

  private updateScoreboard(): void {
    // Clear existing scoreboard texts
    this.scoreboardTexts.forEach((text) => text.destroy());
    this.scoreboardTexts = [];

    if (!this.isMultiplayer) return;

    const scores = Array.from(this.playerScores.entries()).sort((a, b) => b[1] - a[1]);
    const startY = 50;

    const header = this.add.text(GAME_CONFIG.WIDTH - 150, startY - 30, 'Players', {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#ffffff',
    });
    this.scoreboardTexts.push(header);

    scores.forEach(([peerId, score], index) => {
      const isLocal = this.multiplayerManager?.getPeerId() === peerId;
      const name = isLocal ? 'You' : `Player ${index + 1}`;
      const text = this.add.text(GAME_CONFIG.WIDTH - 150, startY + index * 25, `${name}: ${score}`, {
        fontFamily: 'Arial',
        fontSize: '16px',
        color: isLocal ? '#4ecdc4' : '#ffffff',
      });
      this.scoreboardTexts.push(text);
    });
  }

  private gameOver(): void {
    this.moveTimer.destroy();

    if (this.isMultiplayer && this.multiplayerManager) {
      this.multiplayerManager.broadcastGameOver();
    }

    // Clean up other snakes
    for (const [, snake] of this.otherSnakes) {
      snake.destroy();
    }
    this.otherSnakes.clear();

    this.scene.start('GameOverScene', {
      score: this.snake.getScore(),
      isMultiplayer: this.isMultiplayer,
      playerScores: this.isMultiplayer ? Array.from(this.playerScores.entries()) : undefined,
    });
  }

  shutdown(): void {
    if (this.moveTimer) {
      this.moveTimer.destroy();
    }
    if (this.snake) {
      this.snake.destroy();
    }
    if (this.food) {
      this.food.destroy();
    }
    for (const [, snake] of this.otherSnakes) {
      snake.destroy();
    }
    this.otherSnakes.clear();
  }
}
