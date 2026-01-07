import Peer, { DataConnection } from 'peerjs';
import { PlayerData, Position, LobbyPlayer, PlayerCustomization, SNAKE_COLORS } from '../types';
import { GAME_CONFIG } from '../config/constants';

type MessageType = 'join' | 'leave' | 'ready' | 'start' | 'state' | 'gameOver' | 'food' | 'playerList' | 'kick';

interface MultiplayerMessage {
  type: MessageType;
  data: unknown;
  senderId: string;
}

export class MultiplayerManager {
  private peer: Peer | null = null;
  private connections: Map<string, DataConnection> = new Map();
  private isHost: boolean = false;
  private roomCode: string = '';
  private players: Map<string, LobbyPlayer> = new Map();
  private localPlayerId: string = '';
  private localPlayerName: string = '';
  private localCustomization: PlayerCustomization;

  // Callbacks
  private onPlayerJoinCallback: ((player: LobbyPlayer) => void) | null = null;
  private onPlayerLeaveCallback: ((peerId: string) => void) | null = null;
  private onPlayerReadyCallback: ((peerId: string, ready: boolean) => void) | null = null;
  private onGameStartCallback: (() => void) | null = null;
  private onPlayerStateCallback: ((peerId: string, data: Partial<PlayerData>) => void) | null = null;
  private onFoodUpdateCallback: ((position: Position) => void) | null = null;
  private onGameOverCallback: (() => void) | null = null;
  private onErrorCallback: ((error: string) => void) | null = null;
  private onConnectedCallback: (() => void) | null = null;
  private onPlayersUpdateCallback: ((players: LobbyPlayer[]) => void) | null = null;

  constructor() {
    this.localCustomization = { color: SNAKE_COLORS[0], texture: 'solid' };
    this.loadLocalData();
  }

  private loadLocalData(): void {
    try {
      const name = localStorage.getItem(GAME_CONFIG.STORAGE_KEYS.PLAYER_NAME);
      if (name) {
        this.localPlayerName = name;
      } else {
        this.localPlayerName = `Player${Math.floor(Math.random() * 1000)}`;
      }

      const customization = localStorage.getItem(GAME_CONFIG.STORAGE_KEYS.CUSTOMIZATION);
      if (customization) {
        this.localCustomization = JSON.parse(customization);
      }
    } catch {
      // Use defaults
    }
  }

  setPlayerName(name: string): void {
    this.localPlayerName = name;
    try {
      localStorage.setItem(GAME_CONFIG.STORAGE_KEYS.PLAYER_NAME, name);
    } catch {
      // Ignore
    }
  }

  getPlayerName(): string {
    return this.localPlayerName;
  }

  async createRoom(): Promise<string> {
    this.isHost = true;
    this.roomCode = this.generateRoomCode();

    return new Promise((resolve, reject) => {
      // Create peer with room code as ID (for host)
      this.peer = new Peer(`snake-${this.roomCode}`, {
        debug: 1,
      });

      this.peer.on('open', (id) => {
        this.localPlayerId = id;

        // Add self to players
        const localPlayer: LobbyPlayer = {
          id: this.localPlayerId,
          name: this.localPlayerName,
          customization: this.localCustomization,
          ready: true, // Host is always ready
        };
        this.players.set(this.localPlayerId, localPlayer);

        // Listen for incoming connections
        this.peer!.on('connection', (conn) => {
          this.handleIncomingConnection(conn);
        });

        this.onConnectedCallback?.();
        resolve(this.roomCode);
      });

      this.peer.on('error', (err) => {
        console.error('Peer error:', err);
        this.onErrorCallback?.(err.message || 'Connection error');
        reject(err);
      });
    });
  }

  async joinRoom(roomCode: string): Promise<void> {
    this.isHost = false;
    this.roomCode = roomCode.toUpperCase();

    return new Promise((resolve, reject) => {
      // Create peer with random ID
      this.peer = new Peer({
        debug: 1,
      });

      this.peer.on('open', (id) => {
        this.localPlayerId = id;

        // Connect to host
        const hostPeerId = `snake-${this.roomCode}`;
        const conn = this.peer!.connect(hostPeerId, {
          reliable: true,
        });

        conn.on('open', () => {
          this.connections.set(hostPeerId, conn);
          this.setupConnectionListeners(conn);

          // Send join message to host
          this.sendToHost({
            type: 'join',
            data: {
              name: this.localPlayerName,
              customization: this.localCustomization,
            },
            senderId: this.localPlayerId,
          });

          this.onConnectedCallback?.();
          resolve();
        });

        conn.on('error', (err) => {
          console.error('Connection error:', err);
          this.onErrorCallback?.('Failed to connect to room');
          reject(err);
        });
      });

      this.peer.on('error', (err) => {
        console.error('Peer error:', err);
        if (err.type === 'peer-unavailable') {
          this.onErrorCallback?.('Room not found');
        } else {
          this.onErrorCallback?.(err.message || 'Connection error');
        }
        reject(err);
      });

      // Timeout
      setTimeout(() => {
        if (!this.connections.size) {
          this.onErrorCallback?.('Connection timeout');
          reject(new Error('Connection timeout'));
        }
      }, 10000);
    });
  }

  private handleIncomingConnection(conn: DataConnection): void {
    // Check player limit
    if (this.players.size >= GAME_CONFIG.MAX_PLAYERS) {
      conn.on('open', () => {
        conn.send({
          type: 'kick',
          data: { reason: 'Room is full' },
          senderId: this.localPlayerId,
        });
        setTimeout(() => conn.close(), 100);
      });
      return;
    }

    conn.on('open', () => {
      this.connections.set(conn.peer, conn);
      this.setupConnectionListeners(conn);
    });
  }

  private setupConnectionListeners(conn: DataConnection): void {
    conn.on('data', (data) => {
      this.handleMessage(data as MultiplayerMessage, conn.peer);
    });

    conn.on('close', () => {
      this.handleDisconnect(conn.peer);
    });

    conn.on('error', (err) => {
      console.error('Connection error:', err);
      this.handleDisconnect(conn.peer);
    });
  }

  private handleMessage(message: MultiplayerMessage, _fromPeerId: string): void {
    switch (message.type) {
      case 'join':
        if (this.isHost) {
          this.handlePlayerJoin(message.senderId, message.data as { name: string; customization: PlayerCustomization });
        }
        break;

      case 'leave':
        this.handleDisconnect(message.senderId);
        break;

      case 'ready':
        this.handlePlayerReady(message.senderId, message.data as boolean);
        break;

      case 'start':
        this.onGameStartCallback?.();
        break;

      case 'state':
        this.onPlayerStateCallback?.(message.senderId, message.data as Partial<PlayerData>);
        break;

      case 'food':
        this.onFoodUpdateCallback?.(message.data as Position);
        break;

      case 'gameOver':
        this.onGameOverCallback?.();
        break;

      case 'playerList':
        if (!this.isHost) {
          const playerList = message.data as LobbyPlayer[];
          this.players.clear();
          playerList.forEach((p) => this.players.set(p.id, p));
          this.onPlayersUpdateCallback?.(playerList);
        }
        break;

      case 'kick':
        const kickData = message.data as { reason: string };
        this.onErrorCallback?.(kickData.reason);
        this.disconnect();
        break;
    }
  }

  private handlePlayerJoin(peerId: string, data: { name: string; customization: PlayerCustomization }): void {
    const player: LobbyPlayer = {
      id: peerId,
      name: data.name,
      customization: data.customization,
      ready: false,
    };

    this.players.set(peerId, player);
    this.onPlayerJoinCallback?.(player);
    this.broadcastPlayerList();
  }

  private handlePlayerReady(peerId: string, ready: boolean): void {
    const player = this.players.get(peerId);
    if (player) {
      player.ready = ready;
      this.onPlayerReadyCallback?.(peerId, ready);
      if (this.isHost) {
        this.broadcastPlayerList();
      }
    }
  }

  private handleDisconnect(peerId: string): void {
    this.connections.delete(peerId);
    this.players.delete(peerId);
    this.onPlayerLeaveCallback?.(peerId);

    if (this.isHost) {
      this.broadcastPlayerList();
    }
  }

  private broadcastPlayerList(): void {
    if (!this.isHost) return;

    const playerList = Array.from(this.players.values());
    this.broadcast({
      type: 'playerList',
      data: playerList,
      senderId: this.localPlayerId,
    });
    this.onPlayersUpdateCallback?.(playerList);
  }

  private generateRoomCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < GAME_CONFIG.ROOM_CODE_LENGTH; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  }

  private sendToHost(message: MultiplayerMessage): void {
    const hostConn = this.connections.get(`snake-${this.roomCode}`);
    if (hostConn && hostConn.open) {
      hostConn.send(message);
    }
  }

  private broadcast(message: MultiplayerMessage): void {
    this.connections.forEach((conn) => {
      if (conn.open) {
        conn.send(message);
      }
    });
  }

  // Public methods for game communication
  broadcastState(state: Partial<PlayerData>): void {
    const message: MultiplayerMessage = {
      type: 'state',
      data: state,
      senderId: this.localPlayerId,
    };

    if (this.isHost) {
      this.broadcast(message);
    } else {
      this.sendToHost(message);
      // Also send to other peers for mesh network
      this.broadcast(message);
    }
  }

  broadcastFood(position: Position): void {
    if (!this.isHost) return;

    this.broadcast({
      type: 'food',
      data: position,
      senderId: this.localPlayerId,
    });
  }

  broadcastGameOver(): void {
    this.broadcast({
      type: 'gameOver',
      data: null,
      senderId: this.localPlayerId,
    });
  }

  setReady(ready: boolean): void {
    const player = this.players.get(this.localPlayerId);
    if (player) {
      player.ready = ready;
    }

    if (this.isHost) {
      this.broadcastPlayerList();
    } else {
      this.sendToHost({
        type: 'ready',
        data: ready,
        senderId: this.localPlayerId,
      });
    }
  }

  startGame(): void {
    if (!this.isHost) return;

    this.broadcast({
      type: 'start',
      data: null,
      senderId: this.localPlayerId,
    });

    this.onGameStartCallback?.();
  }

  // Getters
  getPeerId(): string {
    return this.localPlayerId;
  }

  getRoomCode(): string {
    return this.roomCode;
  }

  getIsHost(): boolean {
    return this.isHost;
  }

  getPlayers(): LobbyPlayer[] {
    return Array.from(this.players.values());
  }

  getPlayerCount(): number {
    return this.players.size;
  }

  getPlayerIndex(peerId: string): number {
    const players = Array.from(this.players.keys());
    return players.indexOf(peerId);
  }

  areAllPlayersReady(): boolean {
    if (this.players.size < 2) return false;
    return Array.from(this.players.values()).every((p) => p.ready);
  }

  // Callback setters
  onPlayerJoin(callback: (player: LobbyPlayer) => void): void {
    this.onPlayerJoinCallback = callback;
  }

  onPlayerLeave(callback: (peerId: string) => void): void {
    this.onPlayerLeaveCallback = callback;
  }

  onPlayerReady(callback: (peerId: string, ready: boolean) => void): void {
    this.onPlayerReadyCallback = callback;
  }

  onGameStart(callback: () => void): void {
    this.onGameStartCallback = callback;
  }

  onPlayerState(callback: (peerId: string, data: Partial<PlayerData>) => void): void {
    this.onPlayerStateCallback = callback;
  }

  onFoodUpdate(callback: (position: Position) => void): void {
    this.onFoodUpdateCallback = callback;
  }

  onGameOver(callback: () => void): void {
    this.onGameOverCallback = callback;
  }

  onError(callback: (error: string) => void): void {
    this.onErrorCallback = callback;
  }

  onConnected(callback: () => void): void {
    this.onConnectedCallback = callback;
  }

  onPlayersUpdate(callback: (players: LobbyPlayer[]) => void): void {
    this.onPlayersUpdateCallback = callback;
  }

  disconnect(): void {
    this.broadcast({
      type: 'leave',
      data: null,
      senderId: this.localPlayerId,
    });

    this.connections.forEach((conn) => conn.close());
    this.connections.clear();
    this.players.clear();

    if (this.peer) {
      this.peer.destroy();
      this.peer = null;
    }
  }
}
