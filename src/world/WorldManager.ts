import * as THREE from 'three';
import { BiomeId, TileEntityData } from '../types/GameTypes';
import { BlockId, BLOCKS } from './Blocks';
import { BIOMES, sampleTerrain, SEA_LEVEL } from './Biomes';
import { Chunk, CHUNK_HEIGHT, CHUNK_SIZE } from './Chunk';
import { hash2D, SeededNoise } from './Noise';
import { generateChunkStructures } from './Structures';

export interface RaycastHit {
  wx: number;
  wy: number;
  wz: number;
  nx: number;
  ny: number;
  nz: number;
  blockId: BlockId;
  distance: number;
}

export class WorldManager {
  readonly seed: number;
  readonly noise: SeededNoise;
  readonly rootGroup = new THREE.Group();

  chunks = new Map<string, Chunk>();
  modifiedChunks = new Map<string, Map<number, BlockId>>();
  tileEntities = new Map<string, TileEntityData>();

  private genQueue: Array<{ cx: number; cz: number; distSq: number }> = [];
  private genQueuedSet = new Set<string>();
  private foliageUniforms = { uTime: { value: 0 } };
  private waterUniforms = { uTime: { value: 0 } };

  opaqueMaterial: THREE.MeshStandardMaterial;
  cutoutMaterial: THREE.MeshStandardMaterial;
  waterMaterial: THREE.MeshStandardMaterial;
  shadowsEnabled = true;

  private lastPlayerCx = Number.NaN;
  private lastPlayerCz = Number.NaN;
  private lastRenderDistance = 4;

  constructor(
    seed: number,
    atlasTexture: THREE.Texture,
    initialDeltas?: Record<string, Array<[number, number]>>,
    initialTileEntities?: TileEntityData[]
  ) {
    this.seed = seed;
    this.noise = new SeededNoise(seed);

    if (initialDeltas) {
      for (const [ck, entries] of Object.entries(initialDeltas)) {
        const m = new Map<number, BlockId>();
        for (const [idx, bid] of entries) m.set(idx, bid as BlockId);
        this.modifiedChunks.set(ck, m);
      }
    }
    if (initialTileEntities) {
      for (const te of initialTileEntities) {
        this.tileEntities.set(te.key, te);
      }
    }

    this.opaqueMaterial = new THREE.MeshStandardMaterial({
      map: atlasTexture,
      vertexColors: true,
      roughness: 0.88,
      metalness: 0.04,
    });

    this.cutoutMaterial = new THREE.MeshStandardMaterial({
      map: atlasTexture,
      vertexColors: true,
      alphaTest: 0.42,
      side: THREE.DoubleSide,
      roughness: 0.85,
      metalness: 0.0,
    });
    // Gentle breeze sway on foliage/plants using onBeforeCompile
    this.cutoutMaterial.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = this.foliageUniforms.uTime;
      shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float sway = sin(uTime * 1.9 + position.x * 1.4 + position.z * 1.1) * 0.035;
        transformed.x += sway * fract(position.y);`
      );
    };

    this.waterMaterial = new THREE.MeshStandardMaterial({
      map: atlasTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.78,
      roughness: 0.16,
      metalness: 0.12,
      depthWrite: false,
    });
    this.waterMaterial.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = this.waterUniforms.uTime;
      shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        if (normal.y > 0.5) {
          transformed.y += sin(uTime * 2.4 + position.x * 1.6 + position.z * 1.3) * 0.045;
        }`
      );
    };
  }

  static chunkKey(cx: number, cz: number): string {
    return `${cx},${cz}`;
  }

  getBiomeAt(wx: number, wz: number): BiomeId {
    return sampleTerrain(this.noise, wx, wz).biome;
  }

  getSurfaceHeightAt(wx: number, wz: number): number {
    const cx = Math.floor(wx / CHUNK_SIZE);
    const cz = Math.floor(wz / CHUNK_SIZE);
    const chunk = this.chunks.get(WorldManager.chunkKey(cx, cz));
    if (chunk && chunk.generated) {
      const lx = ((wx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
      const lz = ((wz % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
      for (let y = CHUNK_HEIGHT - 2; y >= 1; y--) {
        const b = chunk.getLocal(lx, y, lz);
        if (b !== BlockId.AIR && BLOCKS[b].solid) {
          return y + 1;
        }
      }
    }
    return sampleTerrain(this.noise, wx, wz).height + 1;
  }

  getBlock(wx: number, y: number, wz: number): BlockId {
    if (y < 0) return BlockId.BEDROCK;
    if (y >= CHUNK_HEIGHT) return BlockId.AIR;
    const cx = Math.floor(wx / CHUNK_SIZE);
    const cz = Math.floor(wz / CHUNK_SIZE);
    const chunk = this.chunks.get(WorldManager.chunkKey(cx, cz));
    if (!chunk) return BlockId.AIR;
    const lx = ((wx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const lz = ((wz % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    return chunk.getLocal(lx, y, lz);
  }

  setBlock(wx: number, y: number, wz: number, id: BlockId, recordDelta = true) {
    if (y < 1 || y >= CHUNK_HEIGHT - 1) return;
    const cx = Math.floor(wx / CHUNK_SIZE);
    const cz = Math.floor(wz / CHUNK_SIZE);
    const key = WorldManager.chunkKey(cx, cz);
    const chunk = this.chunks.get(key);
    const lx = ((wx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const lz = ((wz % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;

    if (chunk) {
      chunk.setLocal(lx, y, lz, id);
      if (lx === 0) this.markDirty(cx - 1, cz);
      if (lx === CHUNK_SIZE - 1) this.markDirty(cx + 1, cz);
      if (lz === 0) this.markDirty(cx, cz - 1);
      if (lz === CHUNK_SIZE - 1) this.markDirty(cx, cz + 1);
    }

    if (recordDelta) {
      let map = this.modifiedChunks.get(key);
      if (!map) {
        map = new Map<number, BlockId>();
        this.modifiedChunks.set(key, map);
      }
      map.set(Chunk.index(lx, y, lz), id);
    }

    // Manage tile entities
    const teKey = `${wx},${y},${wz}`;
    if (id === BlockId.AIR) {
      this.tileEntities.delete(teKey);
    } else if (id === BlockId.FURNACE && !this.tileEntities.has(teKey)) {
      this.tileEntities.set(teKey, {
        key: teKey, type: 'furnace', input: null, fuel: null, output: null,
        smeltProgress: 0, fuelRemaining: 0, fuelMax: 0,
      });
    } else if (id === BlockId.CHEST && !this.tileEntities.has(teKey)) {
      this.tileEntities.set(teKey, {
        key: teKey, type: 'chest', slots: new Array(18).fill(null),
      });
    } else if (id === BlockId.WHEAT_0) {
      this.tileEntities.set(teKey, {
        key: teKey, type: 'crop', cropStage: 0, cropTimer: 0,
      });
    }
  }

  private markDirty(cx: number, cz: number) {
    const c = this.chunks.get(WorldManager.chunkKey(cx, cz));
    if (c) c.dirty = true;
  }

  generateChunkSync(cx: number, cz: number): Chunk {
    const key = WorldManager.chunkKey(cx, cz);
    const existing = this.chunks.get(key);
    if (existing && existing.generated) return existing;

    const chunk = existing ?? new Chunk(cx, cz);
    const baseWx = cx * CHUNK_SIZE;
    const baseWz = cz * CHUNK_SIZE;

    const heights = new Uint8Array(CHUNK_SIZE * CHUNK_SIZE);
    const biomes: BiomeId[] = new Array(CHUNK_SIZE * CHUNK_SIZE);

    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const wx = baseWx + lx;
        const wz = baseWz + lz;
        const sample = sampleTerrain(this.noise, wx, wz);
        const h = sample.height;
        heights[lz * CHUNK_SIZE + lx] = h;
        biomes[lz * CHUNK_SIZE + lx] = sample.biome;
        const bDef = BIOMES[sample.biome];

        chunk.setLocal(lx, 0, lz, BlockId.BEDROCK);

        for (let y = 1; y < CHUNK_HEIGHT; y++) {
          if (y <= h) {
            let block = BlockId.STONE;
            if (y === h) {
              if (h < SEA_LEVEL - 1) {
                block = sample.biome === 'swamp' || sample.isRiver ? BlockId.CLAY : BlockId.SAND;
              } else if (h >= 60 && sample.biome === 'mountains') {
                block = BlockId.SNOW;
              } else {
                block = bDef.surfaceBlock;
              }
            } else if (y >= h - 3) {
              block = h < SEA_LEVEL ? BlockId.SAND : bDef.subBlock;
            } else {
              // Ores & Caves underground
              const cave = this.noise.noise3D(wx * 0.065, y * 0.08, wz * 0.065);
              const cave2 = this.noise.noise3D(wx * 0.035 + 100, y * 0.04, wz * 0.035 - 50);
              if (y > 4 && Math.abs(cave) < 0.09 && cave2 > 0.12 && h - y > 4) {
                block = y <= 7 ? BlockId.LAVA : BlockId.AIR;
              } else {
                const oreR = hash2D(wx * 13 + y, wz * 17 - y, this.seed + y * 31);
                if (y <= 14 && oreR > 0.992) block = BlockId.SAPPHIRITE_ORE;
                else if (y <= 12 && oreR > 0.988 && oreR <= 0.992) block = BlockId.RUBELLITE_ORE;
                else if (y <= 24 && oreR > 0.982) block = BlockId.GOLD_ORE;
                else if (y <= 42 && oreR > 0.968) block = BlockId.IRON_ORE;
                else if (y <= 54 && oreR > 0.956) block = BlockId.COPPER_ORE;
                else if (oreR > 0.942) block = BlockId.COAL_ORE;
                else if (y <= 20 && oreR < 0.035) block = BlockId.GRAVEL;
              }
            }
            chunk.setLocal(lx, y, lz, block);
          } else if (y <= SEA_LEVEL) {
            chunk.setLocal(
              lx,
              y,
              lz,
              sample.biome === 'snowy' && y === SEA_LEVEL ? BlockId.ICE : BlockId.WATER
            );
          }
        }

        // Glow crystals inside deep caves
        for (let y = 8; y < Math.min(26, h - 5); y++) {
          if (chunk.getLocal(lx, y, lz) === BlockId.AIR && chunk.getLocal(lx, y - 1, lz) === BlockId.STONE) {
            if (hash2D(wx + y, wz - y, this.seed + 911) > 0.985) {
              chunk.setLocal(lx, y, lz, BlockId.GLOW_CRYSTAL);
            }
          }
        }
      }
    }

    // Flora & Trees (keep inside 2..13 margin so canopies stay cleanly inside chunk)
    for (let lz = 2; lz < CHUNK_SIZE - 2; lz++) {
      for (let lx = 2; lx < CHUNK_SIZE - 2; lx++) {
        const wx = baseWx + lx;
        const wz = baseWz + lz;
        const h = heights[lz * CHUNK_SIZE + lx];
        const biome = biomes[lz * CHUNK_SIZE + lx];
        const bDef = BIOMES[biome];
        if (h <= SEA_LEVEL) continue;
        if (chunk.getLocal(lx, h, lz) === BlockId.AIR) continue;

        const r = hash2D(wx, wz, this.seed + 313);
        if (r < bDef.treeDensity && (wx * wx + wz * wz > 25)) {
          this.placeTree(chunk, lx, h + 1, lz, bDef.treeType, r);
        } else if (r < bDef.treeDensity + bDef.grassDensity) {
          if (biome === 'dense_forest' && r > bDef.treeDensity + bDef.grassDensity * 0.85) {
            chunk.setLocal(lx, h + 1, lz, BlockId.MUSHROOM);
          } else {
            chunk.setLocal(lx, h + 1, lz, BlockId.TALL_GRASS);
          }
        } else if (r < bDef.treeDensity + bDef.grassDensity + bDef.flowerDensity) {
          chunk.setLocal(lx, h + 1, lz, BlockId.WILDFLOWER);
        }
      }
    }

    // Procedural Biome Structures
    const centerBiome = biomes[8 * CHUNK_SIZE + 8];
    const centerHeight = heights[8 * CHUNK_SIZE + 8];
    generateChunkStructures({
      chunkX: cx,
      chunkZ: cz,
      seed: this.seed,
      centerBiome,
      centerHeight,
      setLocal: (lx, y, lz, block) => chunk.setLocal(lx, y, lz, block),
      addTileEntity: (wx, y, wz, data) => {
        if (!this.tileEntities.has(data.key)) {
          this.tileEntities.set(data.key, data);
        }
      },
    });

    // Apply saved player/world modifications
    const deltas = this.modifiedChunks.get(key);
    if (deltas) {
      for (const [idx, bid] of deltas.entries()) {
        chunk.data[idx] = bid;
      }
    }

    chunk.generated = true;
    chunk.dirty = true;
    if (!existing) {
      this.chunks.set(key, chunk);
      this.rootGroup.add(chunk.group);
    }
    this.markDirty(cx - 1, cz);
    this.markDirty(cx + 1, cz);
    this.markDirty(cx, cz - 1);
    this.markDirty(cx, cz + 1);
    return chunk;
  }

  private placeTree(
    chunk: Chunk,
    lx: number,
    y: number,
    lz: number,
    type: 'oak' | 'birch' | 'spruce' | 'jungle' | 'acacia' | 'cactus' | 'none',
    r: number
  ) {
    if (type === 'none') return;
    if (type === 'cactus') {
      const h = 2 + Math.floor((r * 100) % 2);
      for (let i = 0; i < h; i++) chunk.setLocal(lx, y + i, lz, BlockId.CACTUS);
      return;
    }

    const log =
      type === 'spruce' ? BlockId.SPRUCE_LOG :
      type === 'jungle' ? BlockId.JUNGLE_LOG :
      type === 'acacia' ? BlockId.ACACIA_LOG :
      (r * 1000) % 3 > 2 ? BlockId.BIRCH_LOG : BlockId.OAK_LOG;
    const leaves =
      type === 'spruce' ? BlockId.SPRUCE_LEAVES :
      type === 'jungle' ? BlockId.JUNGLE_LEAVES :
      type === 'acacia' ? BlockId.ACACIA_LEAVES :
      BlockId.OAK_LEAVES;

    const trunkH = type === 'jungle' ? 7 : type === 'spruce' ? 6 : 4 + (Math.floor(r * 100) % 2);
    for (let i = 0; i < trunkH; i++) {
      chunk.setLocal(lx, y + i, lz, log);
    }

    if (type === 'spruce') {
      for (let dy = 2; dy <= trunkH + 1; dy++) {
        const rad = dy >= trunkH ? 1 : dy % 2 === 0 ? 2 : 1;
        for (let dx = -rad; dx <= rad; dx++) {
          for (let dz = -rad; dz <= rad; dz++) {
            if (Math.abs(dx) === rad && Math.abs(dz) === rad && rad === 2) continue;
            if (dx === 0 && dz === 0 && dy < trunkH) continue;
            chunk.setLocal(lx + dx, y + dy, lz + dz, leaves);
          }
        }
      }
      chunk.setLocal(lx, y + trunkH + 1, lz, leaves);
    } else if (type === 'acacia') {
      for (let dx = -2; dx <= 2; dx++) {
        for (let dz = -2; dz <= 2; dz++) {
          if (Math.abs(dx) + Math.abs(dz) <= 3) {
            chunk.setLocal(lx + dx, y + trunkH, lz + dz, leaves);
          }
        }
      }
      for (let dx = -1; dx <= 1; dx++) {
        for (let dz = -1; dz <= 1; dz++) {
          chunk.setLocal(lx + dx, y + trunkH + 1, lz + dz, leaves);
        }
      }
    } else {
      for (let dy = trunkH - 2; dy <= trunkH + 1; dy++) {
        const rad = dy === trunkH + 1 ? 1 : 2;
        for (let dx = -rad; dx <= rad; dx++) {
          for (let dz = -rad; dz <= rad; dz++) {
            if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
            if (dx === 0 && dz === 0 && dy < trunkH) continue;
            if (chunk.getLocal(lx + dx, y + dy, lz + dz) === BlockId.AIR) {
              chunk.setLocal(lx + dx, y + dy, lz + dz, leaves);
            }
          }
        }
      }
    }
  }

  /**
   * Synchronous initial radius generation around spawn so player starts on solid world immediately.
   */
  generateInitialArea(centerWx: number, centerWz: number, radiusChunks: number, onProgress?: (pct: number) => void) {
    const cx0 = Math.floor(centerWx / CHUNK_SIZE);
    const cz0 = Math.floor(centerWz / CHUNK_SIZE);
    const coords: Array<{ cx: number; cz: number; d: number }> = [];
    for (let dz = -radiusChunks; dz <= radiusChunks; dz++) {
      for (let dx = -radiusChunks; dx <= radiusChunks; dx++) {
        if (dx * dx + dz * dz <= radiusChunks * radiusChunks + 1) {
          coords.push({ cx: cx0 + dx, cz: cz0 + dz, d: dx * dx + dz * dz });
        }
      }
    }
    coords.sort((a, b) => a.d - b.d);

    for (let i = 0; i < coords.length; i++) {
      this.generateChunkSync(coords[i].cx, coords[i].cz);
      if (onProgress) onProgress((i / coords.length) * 0.6);
    }

    let built = 0;
    for (const c of this.chunks.values()) {
      if (c.dirty) {
        c.buildMesh(
          (x, y, z) => this.getBlock(x, y, z),
          this.opaqueMaterial,
          this.cutoutMaterial,
          this.waterMaterial,
          this.shadowsEnabled
        );
      }
      built++;
      if (onProgress) onProgress(0.6 + (built / coords.length) * 0.4);
    }
  }

  /**
   * Streams chunks in & out as player moves, plus animates foliage/water & ticks crops/furnaces.
   */
  update(dt: number, elapsed: number, playerX: number, playerZ: number, renderDistance: number) {
    this.foliageUniforms.uTime.value = elapsed;
    this.waterUniforms.uTime.value = elapsed;

    const pcx = Math.floor(playerX / CHUNK_SIZE);
    const pcz = Math.floor(playerZ / CHUNK_SIZE);

    if (pcx !== this.lastPlayerCx || pcz !== this.lastPlayerCz || renderDistance !== this.lastRenderDistance) {
      this.lastPlayerCx = pcx;
      this.lastPlayerCz = pcz;
      this.lastRenderDistance = renderDistance;

      // Queue missing chunks within renderDistance
      for (let dz = -renderDistance; dz <= renderDistance; dz++) {
        for (let dx = -renderDistance; dx <= renderDistance; dx++) {
          if (dx * dx + dz * dz > renderDistance * renderDistance + 1) continue;
          const cx = pcx + dx;
          const cz = pcz + dz;
          const key = WorldManager.chunkKey(cx, cz);
          if (!this.chunks.has(key) && !this.genQueuedSet.has(key)) {
            this.genQueuedSet.add(key);
            this.genQueue.push({ cx, cz, distSq: dx * dx + dz * dz });
          }
        }
      }
      this.genQueue.sort((a, b) => a.distSq - b.distSq);

      // Unload distant chunks
      const unloadRadSq = (renderDistance + 2) * (renderDistance + 2);
      for (const [key, chunk] of this.chunks.entries()) {
        const dx = chunk.cx - pcx;
        const dz = chunk.cz - pcz;
        if (dx * dx + dz * dz > unloadRadSq) {
          this.rootGroup.remove(chunk.group);
          chunk.dispose();
          this.chunks.delete(key);
        }
      }
    }

    // Generate up to 2 chunks per frame
    let genBudget = 2;
    while (genBudget > 0 && this.genQueue.length > 0) {
      const next = this.genQueue.shift()!;
      const key = WorldManager.chunkKey(next.cx, next.cz);
      this.genQueuedSet.delete(key);
      if (!this.chunks.has(key)) {
        this.generateChunkSync(next.cx, next.cz);
        genBudget--;
      }
    }

    // Rebuild up to 3 dirty chunk meshes per frame (nearest first)
    let meshBudget = 3;
    const dirtyChunks: Array<{ chunk: Chunk; d: number }> = [];
    for (const chunk of this.chunks.values()) {
      if (chunk.dirty && chunk.generated) {
        const dx = chunk.cx - pcx;
        const dz = chunk.cz - pcz;
        dirtyChunks.push({ chunk, d: dx * dx + dz * dz });
      }
    }
    if (dirtyChunks.length > 0) {
      dirtyChunks.sort((a, b) => a.d - b.d);
      for (let i = 0; i < Math.min(meshBudget, dirtyChunks.length); i++) {
        dirtyChunks[i].chunk.buildMesh(
          (x, y, z) => this.getBlock(x, y, z),
          this.opaqueMaterial,
          this.cutoutMaterial,
          this.waterMaterial,
          this.shadowsEnabled
        );
      }
    }

    // Tick crops and furnaces
    this.tickTileEntities(dt);
  }

  private tickTileEntities(dt: number) {
    for (const te of this.tileEntities.values()) {
      if (te.type === 'crop') {
        if ((te.cropStage ?? 0) < 3) {
          te.cropTimer = (te.cropTimer ?? 0) + dt;
          if (te.cropTimer >= 22) {
            te.cropTimer = 0;
            te.cropStage = (te.cropStage ?? 0) + 1;
            const [wx, wy, wz] = te.key.split(',').map(Number);
            const stageBlock =
              te.cropStage === 1 ? BlockId.WHEAT_1 :
              te.cropStage === 2 ? BlockId.WHEAT_2 : BlockId.WHEAT_3;
            this.setBlock(wx, wy, wz, stageBlock, true);
          }
        }
      } else if (te.type === 'furnace') {
        if (te.fuelRemaining && te.fuelRemaining > 0) {
          te.fuelRemaining = Math.max(0, te.fuelRemaining - dt);
        }
      }
    }
  }

  setShadowsEnabled(enabled: boolean) {
    if (this.shadowsEnabled === enabled) return;
    this.shadowsEnabled = enabled;
    for (const chunk of this.chunks.values()) {
      if (chunk.opaqueMesh) {
        chunk.opaqueMesh.castShadow = enabled;
        chunk.opaqueMesh.receiveShadow = enabled;
      }
      if (chunk.cutoutMesh) {
        chunk.cutoutMesh.castShadow = enabled;
        chunk.cutoutMesh.receiveShadow = enabled;
      }
      if (chunk.waterMesh) {
        chunk.waterMesh.receiveShadow = enabled;
      }
    }
  }

  /**
   * Exact 3D DDA voxel traversal raycast.
   */
  raycast(origin: THREE.Vector3, dir: THREE.Vector3, maxDist = 5.5): RaycastHit | null {
    let x = Math.floor(origin.x);
    let y = Math.floor(origin.y);
    let z = Math.floor(origin.z);

    const stepX = dir.x > 0 ? 1 : -1;
    const stepY = dir.y > 0 ? 1 : -1;
    const stepZ = dir.z > 0 ? 1 : -1;

    const tDeltaX = dir.x !== 0 ? Math.abs(1 / dir.x) : 1e9;
    const tDeltaY = dir.y !== 0 ? Math.abs(1 / dir.y) : 1e9;
    const tDeltaZ = dir.z !== 0 ? Math.abs(1 / dir.z) : 1e9;

    let tMaxX = dir.x > 0 ? (x + 1 - origin.x) * tDeltaX : (origin.x - x) * tDeltaX;
    let tMaxY = dir.y > 0 ? (y + 1 - origin.y) * tDeltaY : (origin.y - y) * tDeltaY;
    let tMaxZ = dir.z > 0 ? (z + 1 - origin.z) * tDeltaZ : (origin.z - z) * tDeltaZ;

    let nx = 0;
    let ny = 0;
    let nz = 0;
    let dist = 0;

    for (let i = 0; i < 64; i++) {
      const b = this.getBlock(x, y, z);
      if (b !== BlockId.AIR && !BLOCKS[b].liquid) {
        return { wx: x, wy: y, wz: z, nx, ny, nz, blockId: b, distance: dist };
      }

      if (tMaxX < tMaxY && tMaxX < tMaxZ) {
        dist = tMaxX;
        tMaxX += tDeltaX;
        x += stepX;
        nx = -stepX; ny = 0; nz = 0;
      } else if (tMaxY < tMaxZ) {
        dist = tMaxY;
        tMaxY += tDeltaY;
        y += stepY;
        nx = 0; ny = -stepY; nz = 0;
      } else {
        dist = tMaxZ;
        tMaxZ += tDeltaZ;
        z += stepZ;
        nx = 0; ny = 0; nz = -stepZ;
      }

      if (dist > maxDist) break;
    }
    return null;
  }

  exportDeltas(): Record<string, Array<[number, number]>> {
    const out: Record<string, Array<[number, number]>> = {};
    for (const [key, map] of this.modifiedChunks.entries()) {
      out[key] = Array.from(map.entries());
    }
    return out;
  }

  exportTileEntities(): TileEntityData[] {
    return Array.from(this.tileEntities.values());
  }

  dispose() {
    for (const chunk of this.chunks.values()) {
      this.rootGroup.remove(chunk.group);
      chunk.dispose();
    }
    this.chunks.clear();
    this.opaqueMaterial.dispose();
    this.cutoutMaterial.dispose();
    this.waterMaterial.dispose();
  }
}
