import * as THREE from 'three';
import { BlockId, BLOCKS } from './Blocks';
import { ATLAS_TILES_PER_ROW } from './Textures';

export const CHUNK_SIZE = 16;
export const CHUNK_HEIGHT = 96;

interface MeshBuffers {
  pos: number[];
  norm: number[];
  uv: number[];
  col: number[];
  idx: number[];
}

function createBuffers(): MeshBuffers {
  return { pos: [], norm: [], uv: [], col: [], idx: [] };
}

const FACE_DIRS: Array<{
  dir: [number, number, number];
  corners: Array<[number, number, number, number, number]>; // [x,y,z, u, v]
  faceSlot: 0 | 1 | 2; // 0=top, 1=side, 2=bottom
  shade: number;
}> = [
  // +Y Top
  {
    dir: [0, 1, 0],
    corners: [
      [0, 1, 1, 0, 0],
      [1, 1, 1, 1, 0],
      [1, 1, 0, 1, 1],
      [0, 1, 0, 0, 1],
    ],
    faceSlot: 0,
    shade: 1.0,
  },
  // -Y Bottom
  {
    dir: [0, -1, 0],
    corners: [
      [0, 0, 0, 0, 0],
      [1, 0, 0, 1, 0],
      [1, 0, 1, 1, 1],
      [0, 0, 1, 0, 1],
    ],
    faceSlot: 2,
    shade: 0.56,
  },
  // +X East
  {
    dir: [1, 0, 0],
    corners: [
      [1, 0, 1, 0, 0],
      [1, 0, 0, 1, 0],
      [1, 1, 0, 1, 1],
      [1, 1, 1, 0, 1],
    ],
    faceSlot: 1,
    shade: 0.84,
  },
  // -X West
  {
    dir: [-1, 0, 0],
    corners: [
      [0, 0, 0, 0, 0],
      [0, 0, 1, 1, 0],
      [0, 1, 1, 1, 1],
      [0, 1, 0, 0, 1],
    ],
    faceSlot: 1,
    shade: 0.78,
  },
  // +Z South
  {
    dir: [0, 0, 1],
    corners: [
      [0, 0, 1, 0, 0],
      [1, 0, 1, 1, 0],
      [1, 1, 1, 1, 1],
      [0, 1, 1, 0, 1],
    ],
    faceSlot: 1,
    shade: 0.9,
  },
  // -Z North
  {
    dir: [0, 0, -1],
    corners: [
      [1, 0, 0, 0, 0],
      [0, 0, 0, 1, 0],
      [0, 1, 0, 1, 1],
      [1, 1, 0, 0, 1],
    ],
    faceSlot: 1,
    shade: 0.74,
  },
];

const TILE_UV_SIZE = 1 / ATLAS_TILES_PER_ROW;
const UV_PAD = 0.0012;

export class Chunk {
  readonly cx: number;
  readonly cz: number;
  readonly key: string;
  readonly data: Uint8Array;
  dirty = true;
  generated = false;

  group: THREE.Group;
  opaqueMesh?: THREE.Mesh;
  cutoutMesh?: THREE.Mesh;
  waterMesh?: THREE.Mesh;

  constructor(cx: number, cz: number) {
    this.cx = cx;
    this.cz = cz;
    this.key = `${cx},${cz}`;
    this.data = new Uint8Array(CHUNK_SIZE * CHUNK_HEIGHT * CHUNK_SIZE);
    this.group = new THREE.Group();
    this.group.position.set(cx * CHUNK_SIZE, 0, cz * CHUNK_SIZE);
  }

  static index(lx: number, y: number, lz: number): number {
    return (y * CHUNK_SIZE + lz) * CHUNK_SIZE + lx;
  }

  getLocal(lx: number, y: number, lz: number): BlockId {
    if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE || y < 0 || y >= CHUNK_HEIGHT) {
      return BlockId.AIR;
    }
    return this.data[(y * CHUNK_SIZE + lz) * CHUNK_SIZE + lx] as BlockId;
  }

  setLocal(lx: number, y: number, lz: number, id: BlockId) {
    if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE || y < 0 || y >= CHUNK_HEIGHT) {
      return;
    }
    this.data[(y * CHUNK_SIZE + lz) * CHUNK_SIZE + lx] = id;
    this.dirty = true;
  }

  private pushTileUV(uv: number[], tileIndex: number, u: number, v: number) {
    const col = tileIndex % ATLAS_TILES_PER_ROW;
    const row = Math.floor(tileIndex / ATLAS_TILES_PER_ROW);
    const u0 = col * TILE_UV_SIZE + UV_PAD;
    const u1 = (col + 1) * TILE_UV_SIZE - UV_PAD;
    // Canvas top is row=0, Three.js flipY=true maps V=1 to top
    const vTop = 1 - row * TILE_UV_SIZE - UV_PAD;
    const vBot = 1 - (row + 1) * TILE_UV_SIZE + UV_PAD;
    uv.push(u ? u1 : u0, v ? vTop : vBot);
  }

  private addBox(
    buf: MeshBuffers,
    x0: number, y0: number, z0: number,
    x1: number, y1: number, z1: number,
    tiles: [number, number, number],
    lightBoost: number
  ) {
    const boxes: Array<{
      n: [number, number, number];
      pts: Array<[number, number, number, number, number]>;
      slot: 0 | 1 | 2;
      shade: number;
    }> = [
      { n: [0, 1, 0], pts: [[x0, y1, z1, 0, 0], [x1, y1, z1, 1, 0], [x1, y1, z0, 1, 1], [x0, y1, z0, 0, 1]], slot: 0, shade: 1.0 },
      { n: [0, -1, 0], pts: [[x0, y0, z0, 0, 0], [x1, y0, z0, 1, 0], [x1, y0, z1, 1, 1], [x0, y0, z1, 0, 1]], slot: 2, shade: 0.6 },
      { n: [1, 0, 0], pts: [[x1, y0, z1, 0, 0], [x1, y0, z0, 1, 0], [x1, y1, z0, 1, 1], [x1, y1, z1, 0, 1]], slot: 1, shade: 0.85 },
      { n: [-1, 0, 0], pts: [[x0, y0, z0, 0, 0], [x0, y0, z1, 1, 0], [x0, y1, z1, 1, 1], [x0, y1, z0, 0, 1]], slot: 1, shade: 0.8 },
      { n: [0, 0, 1], pts: [[x0, y0, z1, 0, 0], [x1, y0, z1, 1, 0], [x1, y1, z1, 1, 1], [x0, y1, z1, 0, 1]], slot: 1, shade: 0.9 },
      { n: [0, 0, -1], pts: [[x1, y0, z0, 0, 0], [x0, y0, z0, 1, 0], [x0, y1, z0, 1, 1], [x1, y1, z0, 0, 1]], slot: 1, shade: 0.75 },
    ];
    for (const f of boxes) {
      const base = buf.pos.length / 3;
      const tile = tiles[f.slot];
      const s = Math.min(1.25, f.shade + lightBoost);
      for (const [px, py, pz, u, v] of f.pts) {
        buf.pos.push(px, py, pz);
        buf.norm.push(f.n[0], f.n[1], f.n[2]);
        this.pushTileUV(buf.uv, tile, u, v);
        buf.col.push(s, s, s);
      }
      buf.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }

  private addCross(buf: MeshBuffers, x: number, y: number, z: number, tile: number, lightBoost: number) {
    const quads = [
      [[x + 0.12, y, z + 0.12, 0, 0], [x + 0.88, y, z + 0.88, 1, 0], [x + 0.88, y + 0.92, z + 0.88, 1, 1], [x + 0.12, y + 0.92, z + 0.12, 0, 1]],
      [[x + 0.12, y, z + 0.88, 0, 0], [x + 0.88, y, z + 0.12, 1, 0], [x + 0.88, y + 0.92, z + 0.12, 1, 1], [x + 0.12, y + 0.92, z + 0.88, 0, 1]],
    ];
    const s = Math.min(1.3, 0.92 + lightBoost);
    for (const q of quads) {
      const base = buf.pos.length / 3;
      for (const [px, py, pz, u, v] of q) {
        buf.pos.push(px, py, pz);
        buf.norm.push(0, 1, 0);
        this.pushTileUV(buf.uv, tile, u, v);
        buf.col.push(s, s, s);
      }
      buf.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }

  buildMesh(
    getWorldBlock: (wx: number, y: number, wz: number) => BlockId,
    opaqueMat: THREE.Material,
    cutoutMat: THREE.Material,
    waterMat: THREE.Material,
    shadowsEnabled: boolean
  ) {
    const opaque = createBuffers();
    const cutout = createBuffers();
    const water = createBuffers();

    const baseWx = this.cx * CHUNK_SIZE;
    const baseWz = this.cz * CHUNK_SIZE;

    const isSolidOpaque = (wx: number, y: number, wz: number): boolean => {
      if (y < 0) return true;
      if (y >= CHUNK_HEIGHT) return false;
      const b = getWorldBlock(wx, y, wz);
      if (b === BlockId.AIR) return false;
      const def = BLOCKS[b];
      return def.solid && !def.transparent;
    };

    const computeAO = (wx: number, y: number, wz: number, dir: [number, number, number], cx: number, cy: number, cz: number): number => {
      // Check 3 neighbor blocks adjacent to this vertex on the face plane
      const sx = cx === 0 ? -1 : 1;
      const sy = cy === 0 ? -1 : 1;
      const sz = cz === 0 ? -1 : 1;
      let occ = 0;
      if (dir[1] !== 0) {
        const ny = y + dir[1];
        const s1 = isSolidOpaque(wx + sx, ny, wz) ? 1 : 0;
        const s2 = isSolidOpaque(wx, ny, wz + sz) ? 1 : 0;
        const c = isSolidOpaque(wx + sx, ny, wz + sz) ? 1 : 0;
        occ = (s1 && s2) ? 3 : s1 + s2 + c;
      } else if (dir[0] !== 0) {
        const nx = wx + dir[0];
        const s1 = isSolidOpaque(nx, y + sy, wz) ? 1 : 0;
        const s2 = isSolidOpaque(nx, y, wz + sz) ? 1 : 0;
        const c = isSolidOpaque(nx, y + sy, wz + sz) ? 1 : 0;
        occ = (s1 && s2) ? 3 : s1 + s2 + c;
      } else {
        const nz = wz + dir[2];
        const s1 = isSolidOpaque(wx + sx, y, nz) ? 1 : 0;
        const s2 = isSolidOpaque(wx, y + sy, nz) ? 1 : 0;
        const c = isSolidOpaque(wx + sx, y + sy, nz) ? 1 : 0;
        occ = (s1 && s2) ? 3 : s1 + s2 + c;
      }
      return 1 - occ * 0.14;
    };

    for (let y = 0; y < CHUNK_HEIGHT; y++) {
      for (let lz = 0; lz < CHUNK_SIZE; lz++) {
        for (let lx = 0; lx < CHUNK_SIZE; lx++) {
          const id = this.getLocal(lx, y, lz);
          if (id === BlockId.AIR) continue;

          const def = BLOCKS[id];
          const wx = baseWx + lx;
          const wz = baseWz + lz;
          const lightBoost = def.emissive > 0 ? 0.35 : 0;

          if (def.shape === 'cross') {
            this.addCross(cutout, lx, y, lz, def.tiles[1], lightBoost);
            continue;
          }
          if (def.shape === 'torch') {
            this.addBox(cutout, lx + 0.42, y, lz + 0.42, lx + 0.58, y + 0.68, lz + 0.58, def.tiles, 0.45);
            continue;
          }
          if (def.shape === 'lantern') {
            this.addBox(cutout, lx + 0.3, y + 0.08, lz + 0.3, lx + 0.7, y + 0.78, lz + 0.7, def.tiles, 0.45);
            continue;
          }
          if (def.shape === 'fence') {
            this.addBox(cutout, lx + 0.36, y, lz + 0.36, lx + 0.64, y + 1.0, lz + 0.64, def.tiles, 0);
            this.addBox(cutout, lx, y + 0.35, lz + 0.42, lx + 1, y + 0.52, lz + 0.58, def.tiles, 0);
            this.addBox(cutout, lx, y + 0.7, lz + 0.42, lx + 1, y + 0.87, lz + 0.58, def.tiles, 0);
            continue;
          }
          if (def.shape === 'slab') {
            this.addBox(opaque, lx, y, lz, lx + 1, y + 0.5, lz + 1, def.tiles, 0);
            continue;
          }
          if (def.shape === 'bed') {
            this.addBox(opaque, lx + 0.04, y, lz + 0.04, lx + 0.96, y + 0.52, lz + 0.96, def.tiles, 0);
            continue;
          }
          if (def.shape === 'door_open') {
            this.addBox(cutout, lx, y, lz, lx + 0.18, y + 1, lz + 1, def.tiles, 0);
            continue;
          }

          const targetBuf = def.liquid || id === BlockId.GLASS || id === BlockId.ICE ? water : def.cutout ? cutout : opaque;
          const isWater = id === BlockId.WATER;

          for (const face of FACE_DIRS) {
            const nx = wx + face.dir[0];
            const ny = y + face.dir[1];
            const nz = wz + face.dir[2];
            const neighbor = ny < 0 ? BlockId.BEDROCK : ny >= CHUNK_HEIGHT ? BlockId.AIR : getWorldBlock(nx, ny, nz);
            const nDef = BLOCKS[neighbor];

            // Cull hidden faces
            if (isWater) {
              if (neighbor === BlockId.WATER) continue;
              if (nDef.solid && !nDef.transparent) continue;
            } else if (def.cutout) {
              // Leaves: cull against solid opaque, keep some internal leaf occlusion culled if same leaf
              if (nDef.solid && !nDef.transparent) continue;
              if (neighbor === id && face.dir[1] === 0 && (lx + lz) % 2 === 0) continue;
            } else if (id === BlockId.GLASS || id === BlockId.ICE) {
              if (neighbor === id) continue;
              if (nDef.solid && !nDef.transparent) continue;
            } else {
              if (neighbor !== BlockId.AIR && nDef.solid && !nDef.transparent) continue;
            }

            const base = targetBuf.pos.length / 3;
            const tile = def.tiles[face.faceSlot];
            const yTopDrop = isWater && getWorldBlock(wx, y + 1, wz) !== BlockId.WATER ? -0.14 : 0;

            const aos: number[] = [];
            for (const [cx, cy, cz, u, v] of face.corners) {
              const py = y + cy + (cy === 1 ? yTopDrop : 0);
              targetBuf.pos.push(lx + cx, py, lz + cz);
              targetBuf.norm.push(face.dir[0], face.dir[1], face.dir[2]);
              this.pushTileUV(targetBuf.uv, tile, u, v);
              const ao = isWater || def.cutout ? 1.0 : computeAO(wx, y, wz, face.dir, cx, cy, cz);
              aos.push(ao);
              const shade = Math.min(1.25, face.shade * ao + lightBoost);
              targetBuf.col.push(shade, shade, shade);
            }

            // Flip quad diagonal for smoother AO interpolation
            if (aos[0] + aos[2] > aos[1] + aos[3]) {
              targetBuf.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
            } else {
              targetBuf.idx.push(base + 1, base + 2, base + 3, base + 1, base + 3, base);
            }
          }
        }
      }
    }

    this.disposeMeshes();

    const makeMesh = (buf: MeshBuffers, mat: THREE.Material, castShadow: boolean, receiveShadow: boolean) => {
      if (buf.idx.length === 0) return undefined;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(buf.norm, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(buf.uv, 2));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(buf.col, 3));
      geo.setIndex(buf.idx);
      geo.computeBoundingSphere();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = castShadow && shadowsEnabled;
      mesh.receiveShadow = receiveShadow && shadowsEnabled;
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      this.group.add(mesh);
      return mesh;
    };

    this.opaqueMesh = makeMesh(opaque, opaqueMat, true, true);
    this.cutoutMesh = makeMesh(cutout, cutoutMat, true, true);
    this.waterMesh = makeMesh(water, waterMat, false, true);
    this.dirty = false;
  }

  disposeMeshes() {
    for (const m of [this.opaqueMesh, this.cutoutMesh, this.waterMesh]) {
      if (m) {
        this.group.remove(m);
        m.geometry.dispose();
      }
    }
    this.opaqueMesh = undefined;
    this.cutoutMesh = undefined;
    this.waterMesh = undefined;
  }

  dispose() {
    this.disposeMeshes();
  }
}
