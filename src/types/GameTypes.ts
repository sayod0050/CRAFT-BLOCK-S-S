export type GameMode = 'survival' | 'creative' | 'peaceful' | 'hardcore';

export type GraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';

export type MobileControlMode = 'auto' | 'on' | 'off';

export type WeatherType = 'clear' | 'rain' | 'snow' | 'thunderstorm';

export type BiomeId =
  | 'forest'
  | 'dense_forest'
  | 'plains'
  | 'desert'
  | 'snowy'
  | 'mountains'
  | 'jungle'
  | 'swamp'
  | 'beach'
  | 'ocean'
  | 'river'
  | 'savanna'
  | 'taiga'
  | 'underground_caves';

export interface GameSettings {
  graphicsQuality: GraphicsQuality;
  renderDistance: number; // 2 to 6 chunks radius
  targetFps: number; // 30 | 60 | 0 (unlimited)
  soundVolume: number; // 0..1
  musicVolume: number; // 0..1
  mouseSensitivity: number; // 0.2..2.5
  fov: number; // 60..100
  invertY: boolean;
  mobileControls: MobileControlMode;
  performanceMode: boolean;
  hudScale: number; // 0.85..1.15
  showFps: boolean;
}

export const DEFAULT_SETTINGS: GameSettings = {
  graphicsQuality: 'high',
  renderDistance: 4,
  targetFps: 60,
  soundVolume: 0.75,
  musicVolume: 0.4,
  mouseSensitivity: 1.0,
  fov: 75,
  invertY: false,
  mobileControls: 'auto',
  performanceMode: false,
  hudScale: 1.0,
  showFps: false,
};

export interface InventorySlot {
  itemId: string;
  count: number;
  durability?: number;
  maxDurability?: number;
}

export type SlotOrNull = InventorySlot | null;

export interface WorldMetadata {
  id: string;
  name: string;
  seed: number;
  gameMode: GameMode;
  createdAt: number;
  lastPlayed: number;
  playTimeSeconds: number;
  dayCount: number;
}

export interface PlayerSaveData {
  position: [number, number, number];
  yaw: number;
  pitch: number;
  health: number;
  maxHealth: number;
  hunger: number;
  maxHunger: number;
  selectedSlot: number;
  flying: boolean;
  invulnerable: boolean;
  inventory: SlotOrNull[]; // 36 slots: 0-8 hotbar, 9-35 backpack
  armor: [SlotOrNull, SlotOrNull]; // [helmet, chestplate]
  spawnPoint: [number, number, number];
  discoveredRecipes: string[];
  timeOfDay: number; // 0..1 (0.25 = sunrise, 0.5 = noon, 0.75 = sunset, 0.0/1.0 = midnight)
  dayCount: number;
  weather: WeatherType;
  blocksBroken: number;
  blocksPlaced: number;
  creaturesDefeated: number;
}

export interface TileEntityData {
  key: string; // "x,y,z"
  type: 'furnace' | 'chest' | 'crop';
  // Furnace
  input?: SlotOrNull;
  fuel?: SlotOrNull;
  output?: SlotOrNull;
  smeltProgress?: number;
  fuelRemaining?: number;
  fuelMax?: number;
  // Chest
  slots?: SlotOrNull[];
  // Crop
  cropStage?: number; // 0..3
  cropTimer?: number;
}

export type GameScreen =
  | 'loading'
  | 'main_menu'
  | 'worlds'
  | 'create_world'
  | 'settings'
  | 'credits'
  | 'playing'
  | 'paused'
  | 'inventory'
  | 'crafting_table'
  | 'furnace'
  | 'chest'
  | 'dead';
