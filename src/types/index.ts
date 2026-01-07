export type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export interface Position {
  x: number;
  y: number;
}

export interface SnakeSegment extends Position {}

export interface PlayerCustomization {
  color: string;
  texture: 'solid' | 'striped' | 'gradient';
}

export interface PlayerData {
  id: string;
  name: string;
  segments: SnakeSegment[];
  direction: Direction;
  score: number;
  alive: boolean;
  customization: PlayerCustomization;
}

export interface GameState {
  players: { [peerId: string]: PlayerData };
  food: Position[];
  tick: number;
  gameStarted: boolean;
  gameOver: boolean;
}

export interface HighScore {
  name: string;
  score: number;
  date: string;
}

export interface LobbyPlayer {
  id: string;
  name: string;
  customization: PlayerCustomization;
  ready: boolean;
}

export interface MultiplayerMessage {
  type: 'join' | 'leave' | 'ready' | 'start' | 'state' | 'gameOver' | 'food';
  data: unknown;
  senderId: string;
}

export const SNAKE_COLORS = [
  '#22c55e', // green
  '#3b82f6', // blue
  '#ef4444', // red
  '#eab308', // yellow
  '#a855f7', // purple
  '#f97316', // orange
  '#06b6d4', // cyan
  '#ec4899', // pink
] as const;

export const TEXTURE_TYPES = ['solid', 'striped', 'gradient'] as const;
