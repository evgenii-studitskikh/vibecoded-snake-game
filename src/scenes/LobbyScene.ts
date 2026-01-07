import Phaser from 'phaser';
import { GAME_CONFIG, COLORS } from '../config/constants';
import { MultiplayerManager } from '../managers/MultiplayerManager';
import { AudioManager } from '../managers/AudioManager';
import { LobbyPlayer, SNAKE_COLORS } from '../types';

export class LobbyScene extends Phaser.Scene {
  private audioManager!: AudioManager;
  private multiplayerManager: MultiplayerManager | null = null;
  private playerListContainer!: Phaser.GameObjects.Container;
  private statusText!: Phaser.GameObjects.Text;
  private roomCodeText!: Phaser.GameObjects.Text;
  private startButton!: Phaser.GameObjects.Container;
  private readyButton!: Phaser.GameObjects.Container;
  private nameInput: HTMLInputElement | null = null;
  private codeInput: HTMLInputElement | null = null;
  private isInLobby: boolean = false;

  constructor() {
    super({ key: 'LobbyScene' });
  }

  create(): void {
    this.audioManager = new AudioManager();
    this.audioManager.init();

    const centerX = GAME_CONFIG.WIDTH / 2;

    // Title
    const title = this.add.text(centerX, 50, 'Multiplayer', {
      fontFamily: 'Arial',
      fontSize: '42px',
      color: '#4ecdc4',
    });
    title.setOrigin(0.5);

    // Status text
    this.statusText = this.add.text(centerX, 100, '', {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#ffffff',
    });
    this.statusText.setOrigin(0.5);

    // Room code display (hidden initially)
    this.roomCodeText = this.add.text(centerX, 140, '', {
      fontFamily: 'Arial',
      fontSize: '32px',
      color: '#ffd700',
    });
    this.roomCodeText.setOrigin(0.5);
    this.roomCodeText.setVisible(false);

    // Player list container
    this.playerListContainer = this.add.container(centerX, 250);

    // Show initial options
    this.showLobbyOptions();

    // Back button
    this.createButton(100, GAME_CONFIG.HEIGHT - 50, 'Back', () => {
      this.cleanup();
      this.scene.start('MenuScene');
    });
  }

  private showLobbyOptions(): void {
    const centerX = GAME_CONFIG.WIDTH / 2;
    const centerY = GAME_CONFIG.HEIGHT / 2;

    // Name input
    const nameLabel = this.add.text(centerX, centerY - 120, 'Your Name:', {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#ffffff',
    });
    nameLabel.setOrigin(0.5);

    this.createNameInput(centerX, centerY - 80);

    // Create Room button
    this.createButton(centerX, centerY, 'Create Room', () => {
      this.audioManager.playSound('menu_select');
      this.createRoom();
    });

    // OR text
    const orText = this.add.text(centerX, centerY + 50, '- OR -', {
      fontFamily: 'Arial',
      fontSize: '16px',
      color: '#666666',
    });
    orText.setOrigin(0.5);

    // Join Room section
    const joinLabel = this.add.text(centerX, centerY + 90, 'Enter Room Code:', {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#ffffff',
    });
    joinLabel.setOrigin(0.5);

    this.createCodeInput(centerX, centerY + 130);

    this.createButton(centerX, centerY + 200, 'Join Room', () => {
      this.audioManager.playSound('menu_select');
      this.joinRoom();
    });
  }

  private createNameInput(x: number, y: number): void {
    this.nameInput = document.createElement('input');
    this.nameInput.type = 'text';
    this.nameInput.maxLength = 10;
    this.nameInput.placeholder = 'Your name';

    const savedName = localStorage.getItem(GAME_CONFIG.STORAGE_KEYS.PLAYER_NAME);
    if (savedName) {
      this.nameInput.value = savedName;
    }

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

    this.positionInput(this.nameInput, x, y);
    document.body.appendChild(this.nameInput);
  }

  private createCodeInput(x: number, y: number): void {
    this.codeInput = document.createElement('input');
    this.codeInput.type = 'text';
    this.codeInput.maxLength = GAME_CONFIG.ROOM_CODE_LENGTH;
    this.codeInput.placeholder = 'ABC123';
    this.codeInput.style.cssText = `
      position: absolute;
      width: 150px;
      padding: 10px;
      font-size: 24px;
      text-align: center;
      text-transform: uppercase;
      letter-spacing: 4px;
      border: 2px solid #4ecdc4;
      border-radius: 8px;
      background: #2d3748;
      color: white;
      outline: none;
    `;

    this.positionInput(this.codeInput, x, y);
    document.body.appendChild(this.codeInput);

    this.codeInput.addEventListener('input', () => {
      if (this.codeInput) {
        this.codeInput.value = this.codeInput.value.toUpperCase();
      }
    });
  }

  private positionInput(input: HTMLInputElement, x: number, y: number): void {
    const canvas = this.game.canvas;
    const canvasRect = canvas.getBoundingClientRect();
    const scaleX = canvasRect.width / GAME_CONFIG.WIDTH;
    const scaleY = canvasRect.height / GAME_CONFIG.HEIGHT;
    const inputWidth = parseInt(input.style.width);

    input.style.left = `${canvasRect.left + (x - inputWidth / 2) * scaleX}px`;
    input.style.top = `${canvasRect.top + y * scaleY}px`;
    input.style.transform = `scale(${scaleX}, ${scaleY})`;
    input.style.transformOrigin = 'top left';
  }

  private async createRoom(): Promise<void> {
    const playerName = this.nameInput?.value.trim() || 'Host';
    this.cleanupInputs();

    this.multiplayerManager = new MultiplayerManager();
    this.multiplayerManager.setPlayerName(playerName);

    this.statusText.setText('Creating room...');
    this.setupMultiplayerCallbacks();

    try {
      const roomCode = await this.multiplayerManager.createRoom();
      this.isInLobby = true;
      this.showLobby(roomCode, true);
    } catch (error) {
      this.statusText.setText('Failed to create room. Please try again.');
      this.statusText.setColor('#ff6b6b');
    }
  }

  private async joinRoom(): Promise<void> {
    const roomCode = this.codeInput?.value.trim().toUpperCase();
    const playerName = this.nameInput?.value.trim() || 'Player';

    if (!roomCode || roomCode.length !== GAME_CONFIG.ROOM_CODE_LENGTH) {
      this.statusText.setText('Please enter a valid room code');
      this.statusText.setColor('#ff6b6b');
      return;
    }

    this.cleanupInputs();

    this.multiplayerManager = new MultiplayerManager();
    this.multiplayerManager.setPlayerName(playerName);

    this.statusText.setText('Joining room...');
    this.setupMultiplayerCallbacks();

    try {
      await this.multiplayerManager.joinRoom(roomCode);
      this.isInLobby = true;
      this.showLobby(roomCode, false);
    } catch (error) {
      this.statusText.setText('Failed to join room. Check the code and try again.');
      this.statusText.setColor('#ff6b6b');
    }
  }

  private showLobby(roomCode: string, isHost: boolean): void {
    // Clear previous UI elements
    this.children.each((child) => {
      if (child !== this.statusText && child !== this.roomCodeText && child !== this.playerListContainer) {
        // Keep status, room code, and player list
      }
    });

    const centerX = GAME_CONFIG.WIDTH / 2;

    this.statusText.setText(isHost ? 'Waiting for players...' : 'Connected!');
    this.statusText.setColor('#ffffff');

    // Show room code
    this.roomCodeText.setText(`Room: ${roomCode}`);
    this.roomCodeText.setVisible(true);

    // Copy code hint
    const copyHint = this.add.text(centerX, 175, 'Share this code with friends!', {
      fontFamily: 'Arial',
      fontSize: '14px',
      color: '#888888',
    });
    copyHint.setOrigin(0.5);

    // Player count
    const maxPlayersText = this.add.text(centerX, 210, `Players (0/${GAME_CONFIG.MAX_PLAYERS})`, {
      fontFamily: 'Arial',
      fontSize: '18px',
      color: '#ffffff',
    });
    maxPlayersText.setOrigin(0.5);
    maxPlayersText.setData('key', 'playerCount');

    // Update player list
    this.updatePlayerList(this.multiplayerManager?.getPlayers() || []);

    // Ready/Start buttons
    if (isHost) {
      this.startButton = this.createButton(centerX, GAME_CONFIG.HEIGHT - 120, 'Start Game', () => {
        if (this.multiplayerManager?.areAllPlayersReady()) {
          this.audioManager.playSound('menu_select');
          // This broadcasts start to all clients AND triggers onGameStartCallback
          this.multiplayerManager.startGame();
        }
      });
      this.updateStartButton();
    } else {
      this.readyButton = this.createButton(centerX, GAME_CONFIG.HEIGHT - 120, 'Ready', () => {
        this.audioManager.playSound('menu_select');
        this.toggleReady();
      });
    }
  }

  private setupMultiplayerCallbacks(): void {
    if (!this.multiplayerManager) return;

    this.multiplayerManager.onPlayersUpdate((players) => {
      this.updatePlayerList(players);
      this.updatePlayerCount(players.length);
      if (this.multiplayerManager?.getIsHost()) {
        this.updateStartButton();
      }
    });

    this.multiplayerManager.onPlayerJoin(() => {
      this.audioManager.playSound('menu_select');
    });

    this.multiplayerManager.onPlayerLeave(() => {
      if (this.multiplayerManager?.getIsHost()) {
        this.updateStartButton();
      }
    });

    this.multiplayerManager.onGameStart(() => {
      this.startGame();
    });

    this.multiplayerManager.onError((error) => {
      this.statusText.setText(error);
      this.statusText.setColor('#ff6b6b');
    });
  }

  private updatePlayerList(players: LobbyPlayer[]): void {
    this.playerListContainer.removeAll(true);

    const startY = 0;
    const itemHeight = 50;

    players.forEach((player, index) => {
      const y = startY + index * itemHeight;
      const isLocal = player.id === this.multiplayerManager?.getPeerId();

      // Background
      const bg = this.add.graphics();
      bg.fillStyle(isLocal ? 0x3d4758 : 0x2d3748, 1);
      bg.fillRoundedRect(-200, y, 400, 45, 8);

      // Color indicator
      const colorIndicator = this.add.graphics();
      const colorValue = Phaser.Display.Color.HexStringToColor(
        player.customization?.color || SNAKE_COLORS[index % SNAKE_COLORS.length]
      ).color;
      colorIndicator.fillStyle(colorValue, 1);
      colorIndicator.fillCircle(-170, y + 22, 15);

      // Name
      const nameText = this.add.text(-140, y + 12, player.name + (isLocal ? ' (You)' : ''), {
        fontFamily: 'Arial',
        fontSize: '18px',
        color: '#ffffff',
      });

      // Ready status
      const readyText = this.add.text(150, y + 12, player.ready ? 'Ready' : 'Not Ready', {
        fontFamily: 'Arial',
        fontSize: '16px',
        color: player.ready ? '#4ecdc4' : '#888888',
      });

      this.playerListContainer.add([bg, colorIndicator, nameText, readyText]);
    });
  }

  private updatePlayerCount(count: number): void {
    const text = this.children.getByName('playerCount') as Phaser.GameObjects.Text;
    if (text) {
      text.setText(`Players (${count}/${GAME_CONFIG.MAX_PLAYERS})`);
    }
    // Alternative: find by data
    this.children.each((child) => {
      if (child instanceof Phaser.GameObjects.Text && child.getData('key') === 'playerCount') {
        child.setText(`Players (${count}/${GAME_CONFIG.MAX_PLAYERS})`);
      }
    });
  }

  private updateStartButton(): void {
    if (!this.startButton || !this.multiplayerManager) return;

    const canStart = this.multiplayerManager.areAllPlayersReady();
    const playerCount = this.multiplayerManager.getPlayerCount();
    const bg = this.startButton.getAt(0) as Phaser.GameObjects.Graphics;
    const text = this.startButton.getAt(1) as Phaser.GameObjects.Text;

    if (canStart && playerCount >= 2) {
      bg.clear();
      bg.fillStyle(COLORS.UI_PRIMARY, 1);
      bg.fillRoundedRect(-100, -22, 200, 45, 8);
      text.setColor('#ffffff');
    } else {
      bg.clear();
      bg.fillStyle(COLORS.BUTTON_BG, 0.5);
      bg.fillRoundedRect(-100, -22, 200, 45, 8);
      text.setColor('#888888');
    }
  }

  private toggleReady(): void {
    if (!this.multiplayerManager) return;

    const players = this.multiplayerManager.getPlayers();
    const localPlayer = players.find((p) => p.id === this.multiplayerManager?.getPeerId());
    const newReady = !(localPlayer?.ready || false);

    this.multiplayerManager.setReady(newReady);

    // Update button text
    if (this.readyButton) {
      const text = this.readyButton.getAt(1) as Phaser.GameObjects.Text;
      text.setText(newReady ? 'Not Ready' : 'Ready');

      const bg = this.readyButton.getAt(0) as Phaser.GameObjects.Graphics;
      bg.clear();
      bg.fillStyle(newReady ? COLORS.UI_PRIMARY : COLORS.BUTTON_BG, 1);
      bg.fillRoundedRect(-100, -22, 200, 45, 8);
    }
  }

  private startGame(): void {
    if (!this.multiplayerManager) return;

    this.cleanup();

    this.scene.start('GameScene', {
      multiplayer: true,
      isHost: this.multiplayerManager.getIsHost(),
      multiplayerManager: this.multiplayerManager,
    });
  }

  private createButton(
    x: number,
    y: number,
    text: string,
    callback: () => void
  ): Phaser.GameObjects.Container {
    const container = this.add.container(x, y);

    const buttonWidth = 200;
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

  private cleanupInputs(): void {
    if (this.nameInput && this.nameInput.parentNode) {
      this.nameInput.parentNode.removeChild(this.nameInput);
      this.nameInput = null;
    }
    if (this.codeInput && this.codeInput.parentNode) {
      this.codeInput.parentNode.removeChild(this.codeInput);
      this.codeInput = null;
    }
  }

  private cleanup(): void {
    this.cleanupInputs();
    // Don't disconnect multiplayer manager here - it's passed to GameScene
  }

  shutdown(): void {
    this.cleanupInputs();
    if (!this.isInLobby && this.multiplayerManager) {
      this.multiplayerManager.disconnect();
    }
  }
}
