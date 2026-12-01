import { BiomeId, TileEntityData } from '../types/GameTypes';
import { BlockId } from './Blocks';
import { hash2D } from './Noise';

export type SetBlockFn = (lx: number, y: number, lz: number, block: BlockId) => void;
export type AddTileEntityFn = (wx: number, y: number, wz: number, data: TileEntityData) => void;

export interface StructureContext {
  chunkX: number;
  chunkZ: number;
  seed: number;
  centerBiome: BiomeId;
  centerHeight: number;
  setLocal: SetBlockFn;
  addTileEntity: AddTileEntityFn;
}

function makeStarterLootChest(wx: number, y: number, wz: number, r: number): TileEntityData {
  const slots = new Array(18).fill(null);
  slots[0] = { itemId: 'item_bread', count: 2 + Math.floor(r * 3) };
  slots[1] = { itemId: 'item_iron_ingot', count: 1 + Math.floor(r * 4) };
  slots[2] = { itemId: 'item_coal', count: 3 + Math.floor(r * 5) };
  slots[3] = { itemId: 'block_torch', count: 4 + Math.floor(r * 6) };
  if (r > 0.55) {
    slots[4] = { itemId: 'item_sapphirite', count: 1 };
  } else {
    slots[4] = { itemId: 'item_copper_ingot', count: 3 };
  }
  slots[5] = { itemId: 'item_seeds', count: 4 };
  return { key: `${wx},${y},${wz}`, type: 'chest', slots };
}

/**
 * Generates biome-matched procedural structures inside a 16x16 chunk footprint.
 */
export function generateChunkStructures(ctx: StructureContext) {
  const { chunkX, chunkZ, seed, centerBiome, centerHeight, setLocal, addTileEntity } = ctx;
  const h = hash2D(chunkX, chunkZ, seed + 701);

  // Keep origin chunk (0,0) clean of huge structures right on top of player spawn, put a helpful village cabin at (1,0) or (-1,1)
  if (chunkX === 0 && chunkZ === 0) return;

  // Surface structures (require dry land above sea level)
  if (centerHeight >= 31 && centerHeight <= 68 && centerBiome !== 'ocean' && centerBiome !== 'river') {
    // Small Village House / Cabin (~3% of dry chunks + guaranteed cabin near spawn at chunk (1,1))
    const isSpawnNeighbor = chunkX === 1 && chunkZ === 1;
    if (isSpawnNeighbor || (h > 0.968 && (centerBiome === 'plains' || centerBiome === 'forest' || centerBiome === 'savanna' || centerBiome === 'taiga'))) {
      buildCabinOrHouse(ctx, isSpawnNeighbor);
      return;
    }

    // Desert Temple / Sandstone Shrine
    if (h > 0.955 && centerBiome === 'desert') {
      buildDesertShrine(ctx);
      return;
    }

    // Watchtower / Stone Ruin
    if (h < 0.025 && (centerBiome === 'mountains' || centerBiome === 'forest' || centerBiome === 'plains' || centerBiome === 'snowy')) {
      buildStoneTower(ctx);
      return;
    }
  }

  // Underground crystal chamber / mine (~6% of chunks deep underground)
  if (h > 0.44 && h < 0.50) {
    buildUndergroundChamber(ctx);
  }
}

function buildCabinOrHouse(ctx: StructureContext, guaranteedStarter: boolean) {
  const { chunkX, chunkZ, seed, centerBiome, centerHeight, setLocal, addTileEntity } = ctx;
  const baseY = centerHeight;
  const wallMat = centerBiome === 'savanna' ? BlockId.ACACIA_LOG : centerBiome === 'taiga' ? BlockId.SPRUCE_PLANKS : BlockId.OAK_PLANKS;
  const roofMat = centerBiome === 'plains' ? BlockId.ROOF_TERRACOTTA : BlockId.ROOF_SLATE;
  const pillarMat = centerBiome === 'taiga' ? BlockId.SPRUCE_LOG : BlockId.OAK_LOG;

  // Foundation & Floor (5..11 in X and Z)
  for (let x = 5; x <= 11; x++) {
    for (let z = 5; z <= 11; z++) {
      for (let fy = baseY - 3; fy < baseY; fy++) {
        setLocal(x, fy, z, BlockId.COBBLESTONE);
      }
      setLocal(x, baseY, z, BlockId.STONE_BRICKS);
      for (let cy = baseY + 1; cy <= baseY + 6; cy++) {
        setLocal(x, cy, z, BlockId.AIR);
      }
    }
  }

  // Walls (4 blocks high)
  for (let y = baseY + 1; y <= baseY + 4; y++) {
    for (let x = 5; x <= 11; x++) {
      for (let z = 5; z <= 11; z++) {
        const edgeX = x === 5 || x === 11;
        const edgeZ = z === 5 || z === 11;
        if (!edgeX && !edgeZ) continue;
        if (edgeX && edgeZ) {
          setLocal(x, y, z, pillarMat);
        } else if (y === baseY + 2 && (x === 8 || z === 8) && !(x === 8 && z === 5)) {
          setLocal(x, y, z, BlockId.GLASS);
        } else {
          setLocal(x, y, z, wallMat);
        }
      }
    }
  }

  // Doorway on south face (z = 5, x = 8)
  setLocal(8, baseY + 1, 5, BlockId.DOOR_CLOSED);
  setLocal(8, baseY + 2, 5, BlockId.AIR);
  setLocal(8, baseY, 4, BlockId.COBBLESTONE);

  // Pitched Roof
  for (let layer = 0; layer <= 2; layer++) {
    for (let x = 4 + layer; x <= 12 - layer; x++) {
      for (let z = 4 + layer; z <= 12 - layer; z++) {
        setLocal(x, baseY + 5 + layer, z, roofMat);
      }
    }
  }

  // Interior functional blocks & loot
  setLocal(6, baseY + 1, 10, BlockId.CRAFTING_TABLE);
  setLocal(7, baseY + 1, 10, BlockId.FURNACE);
  setLocal(10, baseY + 1, 10, BlockId.BED);
  setLocal(6, baseY + 1, 6, BlockId.BOOKSHELF);
  setLocal(10, baseY + 1, 6, BlockId.CHEST);
  setLocal(8, baseY + 3, 8, BlockId.LANTERN);
  setLocal(7, baseY + 2, 4, BlockId.TORCH);
  setLocal(9, baseY + 2, 4, BlockId.TORCH);

  const wx = chunkX * 16 + 10;
  const wz = chunkZ * 16 + 6;
  const r = guaranteedStarter ? 0.8 : hash2D(wx, wz, seed);
  addTileEntity(wx, baseY + 1, wz, makeStarterLootChest(wx, baseY + 1, wz, r));
  addTileEntity(chunkX * 16 + 7, baseY + 1, chunkZ * 16 + 10, {
    key: `${chunkX * 16 + 7},${baseY + 1},${chunkZ * 16 + 10}`,
    type: 'furnace',
    input: null,
    fuel: null,
    output: null,
    smeltProgress: 0,
    fuelRemaining: 0,
    fuelMax: 0,
  });
}

function buildDesertShrine(ctx: StructureContext) {
  const { chunkX, chunkZ, seed, centerHeight, setLocal, addTileEntity } = ctx;
  const baseY = centerHeight;

  for (let layer = 0; layer < 4; layer++) {
    const min = 4 + layer;
    const max = 12 - layer;
    for (let x = min; x <= max; x++) {
      for (let z = min; z <= max; z++) {
        const isWall = x === min || x === max || z === min || z === max || layer === 3;
        setLocal(x, baseY + layer, z, isWall ? BlockId.SANDSTONE : BlockId.AIR);
      }
    }
  }
  // Entrance & treasure chest
  setLocal(8, baseY + 1, 4, BlockId.AIR);
  setLocal(8, baseY + 2, 4, BlockId.AIR);
  setLocal(8, baseY + 1, 8, BlockId.CHEST);
  setLocal(7, baseY + 2, 8, BlockId.TORCH);
  setLocal(9, baseY + 2, 8, BlockId.TORCH);

  const wx = chunkX * 16 + 8;
  const wz = chunkZ * 16 + 8;
  addTileEntity(wx, baseY + 1, wz, makeStarterLootChest(wx, baseY + 1, wz, hash2D(wx, wz, seed + 12) + 0.3));
}

function buildStoneTower(ctx: StructureContext) {
  const { chunkX, chunkZ, seed, centerHeight, setLocal, addTileEntity } = ctx;
  const baseY = centerHeight;

  for (let y = baseY - 2; y <= baseY + 10; y++) {
    for (let x = 6; x <= 10; x++) {
      for (let z = 6; z <= 10; z++) {
        const edge = x === 6 || x === 10 || z === 6 || z === 10;
        if (y <= baseY) {
          setLocal(x, y, z, BlockId.STONE_BRICKS);
        } else if (y === baseY + 10) {
          if (edge && (x + z) % 2 === 0) setLocal(x, y, z, BlockId.STONE_BRICKS);
          else setLocal(x, y, z, BlockId.AIR);
        } else if (edge) {
          setLocal(x, y, z, y % 4 === 0 && (x === 8 || z === 8) ? BlockId.GLASS : BlockId.STONE_BRICKS);
        } else {
          setLocal(x, y, z, BlockId.AIR);
        }
      }
    }
  }
  setLocal(8, baseY + 1, 6, BlockId.DOOR_CLOSED);
  setLocal(8, baseY + 2, 6, BlockId.AIR);
  setLocal(8, baseY + 9, 8, BlockId.LAMP);
  setLocal(8, baseY + 1, 8, BlockId.CHEST);

  const wx = chunkX * 16 + 8;
  const wz = chunkZ * 16 + 8;
  addTileEntity(wx, baseY + 1, wz, makeStarterLootChest(wx, baseY + 1, wz, hash2D(wx, wz, seed + 55)));
}

function buildUndergroundChamber(ctx: StructureContext) {
  const { chunkX, chunkZ, seed, setLocal, addTileEntity } = ctx;
  const y0 = 12;
  for (let x = 5; x <= 11; x++) {
    for (let z = 5; z <= 11; z++) {
      setLocal(x, y0 - 1, z, BlockId.STONE_BRICKS);
      for (let y = y0; y <= y0 + 3; y++) {
        const edge = x === 5 || x === 11 || z === 5 || z === 11;
        setLocal(x, y, z, edge && (x + z) % 2 === 0 ? BlockId.OAK_LOG : BlockId.AIR);
      }
      setLocal(x, y0 + 4, z, BlockId.OAK_PLANKS);
    }
  }
  setLocal(6, y0, 6, BlockId.GLOW_CRYSTAL);
  setLocal(10, y0, 10, BlockId.GLOW_CRYSTAL);
  setLocal(8, y0, 8, BlockId.CHEST);
  setLocal(7, y0 + 1, 8, BlockId.TORCH);

  const wx = chunkX * 16 + 8;
  const wz = chunkZ * 16 + 8;
  addTileEntity(wx, y0, wz, makeStarterLootChest(wx, y0, wz, 0.9));
}
