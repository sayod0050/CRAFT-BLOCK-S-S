import { BiomeId } from '../types/GameTypes';
import { BlockId } from './Blocks';
import { SeededNoise } from './Noise';

export interface BiomeDefinition {
  id: BiomeId;
  name: string;
  surfaceBlock: BlockId;
  subBlock: BlockId;
  treeDensity: number; // 0..1
  treeType: 'oak' | 'birch' | 'spruce' | 'jungle' | 'acacia' | 'cactus' | 'none';
  grassDensity: number;
  flowerDensity: number;
  skyTint: string;
  fogTint: string;
  canSnow: boolean;
  friendlyMobs: string[];
}

export const BIOMES: Record<BiomeId, BiomeDefinition> = {
  forest: {
    id: 'forest', name: 'Emerald Forest',
    surfaceBlock: BlockId.GRASS, subBlock: BlockId.DIRT,
    treeDensity: 0.045, treeType: 'oak', grassDensity: 0.14, flowerDensity: 0.025,
    skyTint: '#6bb6ff', fogTint: '#9dd0ff', canSnow: false,
    friendlyMobs: ['sheep', 'cow', 'chicken', 'pig', 'rabbit'],
  },
  dense_forest: {
    id: 'dense_forest', name: 'Ancient Deepwood',
    surfaceBlock: BlockId.GRASS, subBlock: BlockId.DIRT,
    treeDensity: 0.095, treeType: 'oak', grassDensity: 0.18, flowerDensity: 0.01,
    skyTint: '#5b9fe3', fogTint: '#7db7e8', canSnow: false,
    friendlyMobs: ['pig', 'chicken', 'rabbit'],
  },
  plains: {
    id: 'plains', name: 'Sunlit Plains',
    surfaceBlock: BlockId.GRASS, subBlock: BlockId.DIRT,
    treeDensity: 0.005, treeType: 'oak', grassDensity: 0.22, flowerDensity: 0.05,
    skyTint: '#74beff', fogTint: '#a8d8ff', canSnow: false,
    friendlyMobs: ['horse', 'cow', 'sheep', 'pig', 'chicken'],
  },
  desert: {
    id: 'desert', name: 'Golden Dunes',
    surfaceBlock: BlockId.SAND, subBlock: BlockId.SANDSTONE,
    treeDensity: 0.012, treeType: 'cactus', grassDensity: 0.0, flowerDensity: 0.0,
    skyTint: '#8cc6ff', fogTint: '#e3d5b8', canSnow: false,
    friendlyMobs: ['rabbit'],
  },
  snowy: {
    id: 'snowy', name: 'Frostpeak Tundra',
    surfaceBlock: BlockId.SNOW, subBlock: BlockId.DIRT,
    treeDensity: 0.018, treeType: 'spruce', grassDensity: 0.0, flowerDensity: 0.0,
    skyTint: '#9ec9ef', fogTint: '#d6e9f7', canSnow: true,
    friendlyMobs: ['rabbit', 'sheep'],
  },
  mountains: {
    id: 'mountains', name: 'Skyward Peaks',
    surfaceBlock: BlockId.STONE, subBlock: BlockId.STONE,
    treeDensity: 0.01, treeType: 'spruce', grassDensity: 0.02, flowerDensity: 0.005,
    skyTint: '#7ab5eb', fogTint: '#bad7f2', canSnow: true,
    friendlyMobs: ['sheep', 'rabbit'],
  },
  jungle: {
    id: 'jungle', name: 'Verdant Jungle',
    surfaceBlock: BlockId.GRASS, subBlock: BlockId.DIRT,
    treeDensity: 0.085, treeType: 'jungle', grassDensity: 0.26, flowerDensity: 0.035,
    skyTint: '#59b5f2', fogTint: '#86d1b6', canSnow: false,
    friendlyMobs: ['chicken', 'pig'],
  },
  swamp: {
    id: 'swamp', name: 'Mirewood Swamp',
    surfaceBlock: BlockId.SWAMP_GRASS, subBlock: BlockId.CLAY,
    treeDensity: 0.032, treeType: 'oak', grassDensity: 0.16, flowerDensity: 0.015,
    skyTint: '#658fa8', fogTint: '#799990', canSnow: false,
    friendlyMobs: ['pig', 'chicken'],
  },
  beach: {
    id: 'beach', name: 'Coral Shore',
    surfaceBlock: BlockId.SAND, subBlock: BlockId.SAND,
    treeDensity: 0.004, treeType: 'jungle', grassDensity: 0.01, flowerDensity: 0.0,
    skyTint: '#77c5ff', fogTint: '#aee0ff', canSnow: false,
    friendlyMobs: ['chicken', 'rabbit'],
  },
  ocean: {
    id: 'ocean', name: 'Azure Ocean',
    surfaceBlock: BlockId.SAND, subBlock: BlockId.GRAVEL,
    treeDensity: 0, treeType: 'none', grassDensity: 0, flowerDensity: 0,
    skyTint: '#64b8ff', fogTint: '#8acdff', canSnow: false,
    friendlyMobs: [],
  },
  river: {
    id: 'river', name: 'Winding River',
    surfaceBlock: BlockId.SAND, subBlock: BlockId.CLAY,
    treeDensity: 0, treeType: 'none', grassDensity: 0, flowerDensity: 0,
    skyTint: '#74beff', fogTint: '#a2d5ff', canSnow: false,
    friendlyMobs: ['cow', 'pig'],
  },
  savanna: {
    id: 'savanna', name: 'Amber Savanna',
    surfaceBlock: BlockId.SAVANNA_GRASS, subBlock: BlockId.DIRT,
    treeDensity: 0.016, treeType: 'acacia', grassDensity: 0.18, flowerDensity: 0.01,
    skyTint: '#88c1f2', fogTint: '#d8cfa6', canSnow: false,
    friendlyMobs: ['horse', 'cow', 'pig'],
  },
  taiga: {
    id: 'taiga', name: 'Boreal Taiga',
    surfaceBlock: BlockId.GRASS, subBlock: BlockId.DIRT,
    treeDensity: 0.06, treeType: 'spruce', grassDensity: 0.1, flowerDensity: 0.01,
    skyTint: '#6ea8dc', fogTint: '#a5c6e0', canSnow: true,
    friendlyMobs: ['rabbit', 'sheep'],
  },
  underground_caves: {
    id: 'underground_caves', name: 'Subterranean Caverns',
    surfaceBlock: BlockId.STONE, subBlock: BlockId.STONE,
    treeDensity: 0, treeType: 'none', grassDensity: 0, flowerDensity: 0,
    skyTint: '#11161f', fogTint: '#171d28', canSnow: false,
    friendlyMobs: [],
  },
};

export const SEA_LEVEL = 30;

export interface TerrainSample {
  height: number;
  biome: BiomeId;
  isRiver: boolean;
  temperature: number;
  moisture: number;
}

export function sampleTerrain(noise: SeededNoise, wx: number, wz: number): TerrainSample {
  const continental = noise.fbm2D(wx * 0.0022, wz * 0.0022, 4);
  const temp = noise.fbm2D(wx * 0.0018 + 317.4, wz * 0.0018 - 192.1, 3);
  const moist = noise.fbm2D(wx * 0.0021 - 512.7, wz * 0.0021 + 411.3, 3);
  const riverNoise = Math.abs(noise.fbm2D(wx * 0.0035 + 91.2, wz * 0.0035 - 45.8, 3));
  const detail = noise.fbm2D(wx * 0.014, wz * 0.014, 3);
  const mountainRidge = noise.ridged2D(wx * 0.0055, wz * 0.0055, 4);

  // Keep spawn area around (0,0) gentle land so player never spawns in middle of deep ocean
  const distFromOrigin = Math.hypot(wx, wz);
  const spawnBias = distFromOrigin < 80 ? (1 - distFromOrigin / 80) * 0.38 : 0;
  const cont = continental + spawnBias;

  let biome: BiomeId = 'plains';
  let baseH = SEA_LEVEL + 4;

  if (cont < -0.22) {
    biome = 'ocean';
    baseH = SEA_LEVEL - 10 + (cont + 0.22) * 28;
  } else if (cont < -0.15) {
    biome = 'beach';
    baseH = SEA_LEVEL + 1 + (cont + 0.15) * 14;
  } else if (cont > 0.36 || mountainRidge > 0.68) {
    biome = 'mountains';
    const peak = Math.max(0, mountainRidge - 0.35) * 52 + Math.max(0, cont - 0.2) * 28;
    baseH = SEA_LEVEL + 10 + peak;
  } else {
    if (temp < -0.18) {
      biome = moist > 0.05 ? 'taiga' : 'snowy';
      baseH = SEA_LEVEL + 5 + detail * 8;
    } else if (temp > 0.2) {
      if (moist < -0.1) {
        biome = 'desert';
        baseH = SEA_LEVEL + 4 + detail * 7;
      } else if (moist > 0.22) {
        biome = 'jungle';
        baseH = SEA_LEVEL + 6 + detail * 10;
      } else {
        biome = 'savanna';
        baseH = SEA_LEVEL + 4 + detail * 6;
      }
    } else {
      if (moist > 0.25 && cont < 0.04) {
        biome = 'swamp';
        baseH = SEA_LEVEL + 1 + detail * 2.5;
      } else if (moist > 0.14) {
        biome = moist > 0.28 ? 'dense_forest' : 'forest';
        baseH = SEA_LEVEL + 5 + detail * 9;
      } else {
        biome = 'plains';
        baseH = SEA_LEVEL + 4 + detail * 5;
      }
    }
  }

  let isRiver = false;
  if (biome !== 'ocean' && biome !== 'mountains' && riverNoise < 0.032) {
    isRiver = true;
    const t = 1 - riverNoise / 0.032;
    baseH = Math.min(baseH, SEA_LEVEL - 2 - t * 3);
    if (baseH <= SEA_LEVEL) biome = 'river';
  }

  const height = Math.max(6, Math.min(86, Math.round(baseH + detail * 2.5)));
  return { height, biome, isRiver, temperature: temp, moisture: moist };
}
