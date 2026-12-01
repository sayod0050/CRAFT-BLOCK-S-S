import {
  DEFAULT_SETTINGS,
  GameMode,
  GameSettings,
  PlayerSaveData,
  SlotOrNull,
  TileEntityData,
  WorldMetadata,
} from '../types/GameTypes';
import { RECIPES } from '../systems/Crafting';

const DB_NAME = 'CraftBlockSS_DB';
const DB_VERSION = 1;
const SETTINGS_KEY = 'craftblock_ss_settings_v1';

export interface SavedWorldPayload {
  meta: WorldMetadata;
  player: PlayerSaveData;
  deltas: Record<string, Array<[number, number]>>;
  tileEntities: TileEntityData[];
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('worlds')) {
        db.createObjectStore('worlds', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('worldData')) {
        db.createObjectStore('worldData', { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: GameSettings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function createDefaultPlayerData(mode: GameMode, spawnY: number): PlayerSaveData {
  const inventory: SlotOrNull[] = new Array(36).fill(null);

  if (mode === 'creative') {
    inventory[0] = { itemId: 'block_grass', count: 64 };
    inventory[1] = { itemId: 'block_stone_bricks', count: 64 };
    inventory[2] = { itemId: 'block_oak_planks', count: 64 };
    inventory[3] = { itemId: 'block_glass', count: 64 };
    inventory[4] = { itemId: 'block_torch', count: 64 };
    inventory[5] = { itemId: 'block_roof_terracotta', count: 64 };
    inventory[6] = { itemId: 'block_door', count: 64 };
    inventory[7] = { itemId: 'block_lamp', count: 64 };
    inventory[8] = { itemId: 'tool_sapphirite_sword', count: 1, durability: 900, maxDurability: 900 };
  } else if (mode === 'hardcore') {
    inventory[0] = { itemId: 'tool_wood_pickaxe', count: 1, durability: 65, maxDurability: 65 };
    inventory[1] = { itemId: 'block_torch', count: 4 };
    inventory[2] = { itemId: 'item_berries', count: 3 };
  } else {
    // Survival / Peaceful starter kit
    inventory[0] = { itemId: 'tool_wood_pickaxe', count: 1, durability: 65, maxDurability: 65 };
    inventory[1] = { itemId: 'tool_wood_axe', count: 1, durability: 65, maxDurability: 65 };
    inventory[2] = { itemId: 'tool_wood_sword', count: 1, durability: 65, maxDurability: 65 };
    inventory[3] = { itemId: 'block_torch', count: 8 };
    inventory[4] = { itemId: 'item_bread', count: 3 };
    inventory[5] = { itemId: 'block_oak_planks', count: 12 };
  }

  const defaultRecipes = RECIPES.filter((r) => r.unlockByDefault).map((r) => r.id);

  return {
    position: [0.5, spawnY + 0.1, 0.5],
    yaw: 0,
    pitch: 0,
    health: 20,
    maxHealth: 20,
    hunger: 20,
    maxHunger: 20,
    selectedSlot: 0,
    flying: mode === 'creative',
    invulnerable: mode === 'creative',
    inventory,
    armor: [null, null],
    spawnPoint: [0.5, spawnY + 0.1, 0.5],
    discoveredRecipes: mode === 'creative' ? RECIPES.map((r) => r.id) : defaultRecipes,
    timeOfDay: 0.36, // Fresh sunny morning
    dayCount: 1,
    weather: 'clear',
    blocksBroken: 0,
    blocksPlaced: 0,
    creaturesDefeated: 0,
  };
}

export async function listSavedWorlds(): Promise<WorldMetadata[]> {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('worlds', 'readonly');
      const req = tx.objectStore('worlds').getAll();
      req.onsuccess = () => {
        const list = (req.result as WorldMetadata[]) || [];
        list.sort((a, b) => b.lastPlayed - a.lastPlayed);
        resolve(list);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function saveWorld(payload: SavedWorldPayload): Promise<void> {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(['worlds', 'worldData'], 'readwrite');
    tx.objectStore('worlds').put(payload.meta);
    tx.objectStore('worldData').put({
      id: payload.meta.id,
      player: payload.player,
      deltas: payload.deltas,
      tileEntities: payload.tileEntities,
    });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadWorld(id: string): Promise<SavedWorldPayload | null> {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(['worlds', 'worldData'], 'readonly');
      const mReq = tx.objectStore('worlds').get(id);
      const dReq = tx.objectStore('worldData').get(id);
      tx.oncomplete = () => {
        if (!mReq.result || !dReq.result) {
          resolve(null);
          return;
        }
        const d = dReq.result as {
          player: PlayerSaveData;
          deltas: Record<string, Array<[number, number]>>;
          tileEntities: TileEntityData[];
        };
        resolve({
          meta: mReq.result as WorldMetadata,
          player: d.player,
          deltas: d.deltas || {},
          tileEntities: d.tileEntities || [],
        });
      };
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    return null;
  }
}

export async function deleteWorld(id: string): Promise<void> {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(['worlds', 'worldData'], 'readwrite');
    tx.objectStore('worlds').delete(id);
    tx.objectStore('worldData').delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
