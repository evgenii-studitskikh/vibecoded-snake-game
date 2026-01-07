export const GAME_CONFIG = {
  // Grid settings
  GRID_SIZE: 20,
  CELL_SIZE: 40,

  // Canvas size (GRID_SIZE * CELL_SIZE)
  WIDTH: 800,
  HEIGHT: 800,

  // Game speed (ms between moves)
  TICK_RATE: 150,

  // Starting snake length
  INITIAL_SNAKE_LENGTH: 3,

  // Points per food
  POINTS_PER_FOOD: 10,

  // Multiplayer
  MAX_PLAYERS: 6,
  ROOM_CODE_LENGTH: 6,

  // High scores
  MAX_HIGH_SCORES: 10,

  // localStorage keys
  STORAGE_KEYS: {
    HIGH_SCORES: 'snake_high_scores',
    CUSTOMIZATION: 'snake_customization',
    PLAYER_NAME: 'snake_player_name',
  },
} as const;

export const COLORS = {
  BACKGROUND: 0x1a1a2e,
  GRID_LINE: 0x16213e,
  FOOD: 0xff6b6b,
  UI_PRIMARY: 0x4ecdc4,
  UI_SECONDARY: 0x45b7aa,
  TEXT_PRIMARY: 0xffffff,
  TEXT_SECONDARY: 0xcccccc,
  BUTTON_BG: 0x2d3748,
  BUTTON_HOVER: 0x4a5568,
} as const;
