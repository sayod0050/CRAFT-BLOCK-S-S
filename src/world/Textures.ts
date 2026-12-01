import * as THREE from 'three';
import { BLOCKS, BlockId } from './Blocks';

export const ATLAS_TILES_PER_ROW = 16;
export const TILE_PX = 16;
export const ATLAS_PX = ATLAS_TILES_PER_ROW * TILE_PX; // 256x256

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function drawTile(
  ctx: CanvasRenderingContext2D,
  tileIndex: number,
  drawer: (ox: number, oy: number, rand: () => number) => void
) {
  const tx = (tileIndex % ATLAS_TILES_PER_ROW) * TILE_PX;
  const ty = Math.floor(tileIndex / ATLAS_TILES_PER_ROW) * TILE_PX;
  ctx.clearRect(tx, ty, TILE_PX, TILE_PX);
  drawer(tx, ty, seededRand(tileIndex * 9973 + 17));
}

function px(ctx: CanvasRenderingContext2D, ox: number, oy: number, x: number, y: number, color: string, w = 1, h = 1) {
  ctx.fillStyle = color;
  ctx.fillRect(ox + x, oy + y, w, h);
}

function noisyFill(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  rand: () => number,
  palette: string[],
  alpha = 1
) {
  ctx.globalAlpha = alpha;
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
      ctx.fillRect(ox + x, oy + y, 1, 1);
    }
  }
  ctx.globalAlpha = 1;
}

export interface VoxelAtlasResult {
  atlasTexture: THREE.CanvasTexture;
  atlasCanvas: HTMLCanvasElement;
  crackTextures: THREE.CanvasTexture[];
}

export function createProceduralAtlas(maxAnisotropy = 4): VoxelAtlasResult {
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_PX;
  canvas.height = ATLAS_PX;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  // 0: Grass Top
  drawTile(ctx, 0, (ox, oy, r) => noisyFill(ctx, ox, oy, r, ['#45a849', '#3f9c43', '#52b856', '#378c3b']));
  // 1: Grass Side
  drawTile(ctx, 1, (ox, oy, r) => {
    noisyFill(ctx, ox, oy, r, ['#7a5233', '#6d472b', '#875c3a', '#613e24']);
    for (let x = 0; x < 16; x++) {
      const depth = 3 + Math.floor(r() * 3);
      for (let y = 0; y < depth; y++) {
        px(ctx, ox, oy, x, y, r() > 0.5 ? '#45a849' : '#52b856');
      }
    }
  });
  // 2: Dirt
  drawTile(ctx, 2, (ox, oy, r) => noisyFill(ctx, ox, oy, r, ['#7a5233', '#6d472b', '#875c3a', '#5c3b22']));
  // 3: Stone
  drawTile(ctx, 3, (ox, oy, r) => {
    noisyFill(ctx, ox, oy, r, ['#7e858c', '#747b82', '#899098', '#6b7279']);
    for (let i = 0; i < 10; i++) {
      px(ctx, ox, oy, Math.floor(r() * 14), Math.floor(r() * 15), '#5f656c', 2, 1);
    }
  });
  // 4: Cobblestone
  drawTile(ctx, 4, (ox, oy, r) => {
    noisyFill(ctx, ox, oy, r, ['#585e65', '#686e75']);
    const stones = [
      [1, 1, 6, 5], [8, 1, 7, 4], [1, 7, 4, 4], [6, 6, 5, 5], [12, 6, 3, 5], [1, 12, 7, 3], [9, 12, 6, 3],
    ];
    for (const [x, y, w, h] of stones) {
      px(ctx, ox, oy, x, y, r() > 0.5 ? '#878e96' : '#7b828a', w, h);
      px(ctx, ox, oy, x, y, '#9ca3ab', w, 1);
    }
  });
  // 5: Sand
  drawTile(ctx, 5, (ox, oy, r) => noisyFill(ctx, ox, oy, r, ['#e6d298', '#dec88a', '#ecd9a4', '#d4be7f']));
  // 6: Sandstone Top
  drawTile(ctx, 6, (ox, oy, r) => noisyFill(ctx, ox, oy, r, ['#dcc17e', '#d2b470', '#e5cd90']));
  // 7: Sandstone Side
  drawTile(ctx, 7, (ox, oy, r) => {
    noisyFill(ctx, ox, oy, r, ['#d8bb76', '#cca964', '#e3c987']);
    px(ctx, ox, oy, 0, 3, '#b89250', 16, 1);
    px(ctx, ox, oy, 0, 10, '#b89250', 16, 1);
  });
  // 8: Gravel
  drawTile(ctx, 8, (ox, oy, r) => noisyFill(ctx, ox, oy, r, ['#7d7774', '#948d89', '#67625f', '#a8a09b']));
  // 9: Clay
  drawTile(ctx, 9, (ox, oy, r) => noisyFill(ctx, ox, oy, r, ['#8f9bab', '#8490a0', '#9ba7b7']));
  // 10: Snow Top
  drawTile(ctx, 10, (ox, oy, r) => noisyFill(ctx, ox, oy, r, ['#f1f7fc', '#e4eff9', '#ffffff']));
  // 11: Snow Side
  drawTile(ctx, 11, (ox, oy, r) => {
    noisyFill(ctx, ox, oy, r, ['#7a5233', '#6d472b', '#875c3a']);
    for (let x = 0; x < 16; x++) {
      const depth = 4 + Math.floor(r() * 3);
      for (let y = 0; y < depth; y++) px(ctx, ox, oy, x, y, '#f4f9fe');
    }
  });
  // 12: Ice
  drawTile(ctx, 12, (ox, oy, r) => {
    noisyFill(ctx, ox, oy, r, ['#8cd3f8', '#7ac7f0', '#a5e1ff'], 0.85);
    px(ctx, ox, oy, 3, 2, '#e0f6ff', 5, 1);
    px(ctx, ox, oy, 9, 10, '#e0f6ff', 4, 1);
  });
  // 13-20: Wood Logs (Oak, Birch, Spruce, Jungle)
  const drawLogTop = (tile: number, bark: string, ring: string, core: string) => {
    drawTile(ctx, tile, (ox, oy) => {
      px(ctx, ox, oy, 0, 0, bark, 16, 16);
      px(ctx, ox, oy, 2, 2, ring, 12, 12);
      px(ctx, ox, oy, 4, 4, core, 8, 8);
      px(ctx, ox, oy, 6, 6, ring, 4, 4);
    });
  };
  const drawLogSide = (tile: number, p: string[]) => {
    drawTile(ctx, tile, (ox, oy, r) => {
      for (let x = 0; x < 16; x++) {
        const base = p[x % p.length];
        for (let y = 0; y < 16; y++) {
          px(ctx, ox, oy, x, y, r() > 0.8 ? p[(x + 1) % p.length] : base);
        }
      }
    });
  };
  drawLogTop(13, '#573d24', '#be955c', '#9d7644');
  drawLogSide(14, ['#63462a', '#553b22', '#705032', '#4c341d']);
  drawLogTop(15, '#d7d5ce', '#ccb07d', '#b39562');
  drawTile(ctx, 16, (ox, oy, r) => {
    noisyFill(ctx, ox, oy, r, ['#e6e4dd', '#d9d6ce', '#f2f0ea']);
    for (let i = 0; i < 8; i++) px(ctx, ox, oy, Math.floor(r() * 12), Math.floor(r() * 16), '#35373a', 3 + Math.floor(r() * 3), 1);
  });
  drawLogTop(17, '#3c2918', '#9c7344', '#7e5932');
  drawLogSide(18, ['#422d1a', '#352314', '#4e3620', '#2d1e10']);
  drawLogTop(19, '#514222', '#b88c56', '#946d3d');
  drawLogSide(20, ['#574624', '#4a3b1e', '#65532c', '#3d5724']);

  // 21-23: Leaves (Oak, Spruce, Jungle)
  const drawLeaves = (tile: number, p: string[]) => {
    drawTile(ctx, tile, (ox, oy, r) => {
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          if (r() > 0.16) {
            px(ctx, ox, oy, x, y, p[Math.floor(r() * p.length)]);
          }
        }
      }
    });
  };
  drawLeaves(21, ['#2d7f32', '#39963f', '#246828', '#48ab4e']);
  drawLeaves(22, ['#1e5938', '#266e46', '#16452a', '#2f8254']);
  drawLeaves(23, ['#2e8f27', '#3eab36', '#216e1b', '#50bf46']);

  // 24: Water
  drawTile(ctx, 24, (ox, oy, r) => {
    noisyFill(ctx, ox, oy, r, ['#1d78c2', '#2385d4', '#1a6bb0', '#3196e6'], 0.82);
    px(ctx, ox, oy, 2, 4, '#8bd3ff', 5, 1);
    px(ctx, ox, oy, 9, 11, '#8bd3ff', 4, 1);
  });
  // 25: Lava
  drawTile(ctx, 25, (ox, oy, r) => {
    noisyFill(ctx, ox, oy, r, ['#ea580c', '#dc2626', '#f97316', '#facc15']);
    px(ctx, ox, oy, 3, 4, '#fef08a', 4, 2);
    px(ctx, ox, oy, 9, 10, '#fef08a', 3, 2);
  });

  // 26-31: Ores
  const drawOre = (tile: number, speckColors: string[]) => {
    drawTile(ctx, tile, (ox, oy, r) => {
      noisyFill(ctx, ox, oy, r, ['#7e858c', '#747b82', '#899098', '#6b7279']);
      const spots = [[3, 3], [10, 2], [6, 7], [11, 9], [2, 11], [8, 12]];
      for (const [sx, sy] of spots) {
        const c = speckColors[Math.floor(r() * speckColors.length)];
        px(ctx, ox, oy, sx, sy, c, 2, 2);
        px(ctx, ox, oy, sx + 1, sy - 1, speckColors[0], 1, 1);
      }
    });
  };
  drawOre(26, ['#1e2024', '#2d3138']); // Coal
  drawOre(27, ['#d8b094', '#b88565']); // Iron
  drawOre(28, ['#e07a42', '#34d399']); // Copper + oxidized patina speck
  drawOre(29, ['#facc15', '#eab308']); // Gold
  drawOre(30, ['#22d3ee', '#818cf8']); // Sapphirite (diamond-tier original)
  drawOre(31, ['#fb7185', '#e11d48']); // Rubellite

  // 32: Bedrock
  drawTile(ctx, 32, (ox, oy, r) => noisyFill(ctx, ox, oy, r, ['#1a1d21', '#2b2f36', '#101214', '#383d45']));
  // 33: Stone Bricks
  drawTile(ctx, 33, (ox, oy, r) => {
    noisyFill(ctx, ox, oy, r, ['#868e96', '#7a828a', '#9199a1']);
    px(ctx, ox, oy, 0, 7, '#50565c', 16, 1);
    px(ctx, ox, oy, 0, 15, '#50565c', 16, 1);
    px(ctx, ox, oy, 7, 0, '#50565c', 1, 7);
    px(ctx, ox, oy, 15, 8, '#50565c', 1, 7);
  });
  // 34-36: Planks
  const drawPlanks = (tile: number, p: string[], seam: string) => {
    drawTile(ctx, tile, (ox, oy, r) => {
      noisyFill(ctx, ox, oy, r, p);
      for (let y = 0; y < 16; y += 4) px(ctx, ox, oy, 0, y, seam, 16, 1);
      px(ctx, ox, oy, 5, 1, seam, 1, 3);
      px(ctx, ox, oy, 12, 5, seam, 1, 3);
      px(ctx, ox, oy, 3, 9, seam, 1, 3);
      px(ctx, ox, oy, 10, 13, seam, 1, 3);
    });
  };
  drawPlanks(34, ['#b5854b', '#a87a42', '#c19054'], '#7b562b');
  drawPlanks(35, ['#dfd0a7', '#d4c397', '#e8dab4'], '#a8966b');
  drawPlanks(36, ['#785332', '#6c492b', '#845d3a'], '#4a311b');

  // 37: Glass
  drawTile(ctx, 37, (ox, oy) => {
    px(ctx, ox, oy, 0, 0, '#c7ecff', 16, 1);
    px(ctx, ox, oy, 0, 15, '#c7ecff', 16, 1);
    px(ctx, ox, oy, 0, 0, '#c7ecff', 1, 16);
    px(ctx, ox, oy, 15, 0, '#c7ecff', 1, 16);
    px(ctx, ox, oy, 3, 3, '#e8f7ff', 4, 1);
    px(ctx, ox, oy, 3, 4, '#e8f7ff', 1, 3);
    px(ctx, ox, oy, 10, 10, '#e8f7ff', 3, 1);
  });
  // 38: Door
  drawTile(ctx, 38, (ox, oy, r) => {
    noisyFill(ctx, ox, oy, r, ['#8c5b2f', '#7d4f27', '#996637']);
    px(ctx, ox, oy, 3, 2, '#b8e1ff', 4, 4);
    px(ctx, ox, oy, 9, 2, '#b8e1ff', 4, 4);
    px(ctx, ox, oy, 12, 9, '#fbbf24', 2, 2);
  });
  // 39: Amber Glow Lamp
  drawTile(ctx, 39, (ox, oy) => {
    px(ctx, ox, oy, 0, 0, '#4a3520', 16, 16);
    px(ctx, ox, oy, 2, 2, '#fbbf24', 12, 12);
    px(ctx, ox, oy, 4, 4, '#fef08a', 8, 8);
    px(ctx, ox, oy, 6, 6, '#ffffff', 4, 4);
  });
  // 40: Lantern
  drawTile(ctx, 40, (ox, oy) => {
    px(ctx, ox, oy, 4, 2, '#334155', 8, 2);
    px(ctx, ox, oy, 4, 4, '#fde047', 8, 9);
    px(ctx, ox, oy, 6, 6, '#ffffff', 4, 5);
    px(ctx, ox, oy, 4, 13, '#334155', 8, 2);
  });
  // 41: Terracotta Roof
  drawTile(ctx, 41, (ox, oy, r) => {
    noisyFill(ctx, ox, oy, r, ['#b85035', '#a6442b', '#c95c3f']);
    for (let y = 0; y < 16; y += 4) px(ctx, ox, oy, 0, y, '#7d2f1c', 16, 1);
  });
  // 42: Slate Roof
  drawTile(ctx, 42, (ox, oy, r) => {
    noisyFill(ctx, ox, oy, r, ['#3d4856', '#333d4a', '#485464']);
    for (let y = 0; y < 16; y += 4) px(ctx, ox, oy, 0, y, '#232a33', 16, 1);
  });
  // 43-44: Crafting Table Top & Side
  drawTile(ctx, 43, (ox, oy) => {
    px(ctx, ox, oy, 0, 0, '#9c6b3b', 16, 16);
    px(ctx, ox, oy, 2, 2, '#c8975d', 12, 12);
    for (let i = 2; i <= 14; i += 4) {
      px(ctx, ox, oy, i, 2, '#5c3c1e', 1, 12);
      px(ctx, ox, oy, 2, i, '#5c3c1e', 12, 1);
    }
  });
  drawTile(ctx, 44, (ox, oy) => {
    px(ctx, ox, oy, 0, 0, '#8b5c31', 16, 16);
    px(ctx, ox, oy, 0, 0, '#5e3c1d', 16, 3);
    px(ctx, ox, oy, 3, 5, '#cbd5e1', 3, 8);
    px(ctx, ox, oy, 9, 5, '#fbbf24', 4, 3);
    px(ctx, ox, oy, 10, 8, '#5e3c1d', 2, 5);
  });
  // 45-46: Furnace Top & Front
  drawTile(ctx, 45, (ox, oy, r) => noisyFill(ctx, ox, oy, r, ['#646b73', '#575e66', '#727982']));
  drawTile(ctx, 46, (ox, oy, r) => {
    noisyFill(ctx, ox, oy, r, ['#646b73', '#575e66', '#727982']);
    px(ctx, ox, oy, 3, 2, '#272a2e', 10, 4);
    px(ctx, ox, oy, 4, 8, '#1c1917', 8, 7);
    px(ctx, ox, oy, 5, 10, '#f97316', 6, 4);
    px(ctx, ox, oy, 6, 11, '#fde047', 4, 2);
  });
  // 47-48: Chest Top & Front
  drawTile(ctx, 47, (ox, oy) => {
    px(ctx, ox, oy, 0, 0, '#784c23', 16, 16);
    px(ctx, ox, oy, 2, 2, '#b0783f', 12, 12);
  });
  drawTile(ctx, 48, (ox, oy) => {
    px(ctx, ox, oy, 0, 0, '#784c23', 16, 16);
    px(ctx, ox, oy, 1, 1, '#b0783f', 14, 14);
    px(ctx, ox, oy, 0, 5, '#472c12', 16, 2);
    px(ctx, ox, oy, 6, 4, '#fbbf24', 4, 4);
  });
  // 49-50: Bed Top & Side
  drawTile(ctx, 49, (ox, oy) => {
    px(ctx, ox, oy, 0, 0, '#dc2626', 16, 16);
    px(ctx, ox, oy, 1, 1, '#f8fafc', 14, 5);
    px(ctx, ox, oy, 0, 6, '#b91c1c', 16, 2);
  });
  drawTile(ctx, 50, (ox, oy) => {
    px(ctx, ox, oy, 0, 0, '#dc2626', 16, 10);
    px(ctx, ox, oy, 0, 10, '#7c4d25', 16, 6);
  });
  // 51: Torch
  drawTile(ctx, 51, (ox, oy) => {
    px(ctx, ox, oy, 7, 6, '#7c4d25', 2, 10);
    px(ctx, ox, oy, 6, 3, '#f97316', 4, 4);
    px(ctx, ox, oy, 7, 2, '#fef08a', 2, 3);
  });
  // 52: Farmland
  drawTile(ctx, 52, (ox, oy, r) => {
    noisyFill(ctx, ox, oy, r, ['#57381f', '#4a2f1a', '#634125']);
    for (let y = 2; y < 16; y += 4) px(ctx, ox, oy, 0, y, '#382211', 16, 1);
  });
  // 53-56: Wheat 0..3
  [53, 54, 55, 56].forEach((tile, stage) => {
    drawTile(ctx, tile, (ox, oy) => {
      const h = 4 + stage * 3;
      const color = stage === 3 ? '#eab308' : stage === 2 ? '#84cc16' : '#4ade80';
      const tip = stage === 3 ? '#fef08a' : '#86efac';
      for (const sx of [3, 7, 11]) {
        px(ctx, ox, oy, sx, 16 - h, color, 2, h);
        px(ctx, ox, oy, sx, 16 - h, tip, 2, 2);
      }
    });
  });
  // 57-58: Cactus Top & Side
  drawTile(ctx, 57, (ox, oy, r) => noisyFill(ctx, ox, oy, r, ['#2e7d32', '#388e3c', '#1b5e20']));
  drawTile(ctx, 58, (ox, oy, r) => {
    noisyFill(ctx, ox, oy, r, ['#2e7d32', '#388e3c', '#1b5e20']);
    for (let x = 2; x < 16; x += 4) px(ctx, ox, oy, x, 0, '#144718', 1, 16);
    for (let i = 0; i < 6; i++) px(ctx, ox, oy, Math.floor(r() * 15), Math.floor(r() * 15), '#dcedc8', 1, 1);
  });
  // 59: Tall Grass
  drawTile(ctx, 59, (ox, oy) => {
    for (const [x, h] of [[2, 9], [5, 12], [8, 10], [11, 13], [14, 8]]) {
      px(ctx, ox, oy, x, 16 - h, '#4ade80', 1, h);
      px(ctx, ox, oy, x + 1, 16 - h + 2, '#22c55e', 1, h - 2);
    }
  });
  // 60: Wildflower
  drawTile(ctx, 60, (ox, oy) => {
    px(ctx, ox, oy, 7, 7, '#22c55e', 2, 9);
    px(ctx, ox, oy, 5, 11, '#4ade80', 2, 2);
    px(ctx, ox, oy, 9, 10, '#4ade80', 2, 2);
    px(ctx, ox, oy, 5, 3, '#fbbf24', 6, 5);
    px(ctx, ox, oy, 7, 5, '#ea580c', 2, 2);
  });
  // 61: Mushroom
  drawTile(ctx, 61, (ox, oy) => {
    px(ctx, ox, oy, 6, 10, '#e2e8f0', 4, 6);
    px(ctx, ox, oy, 3, 5, '#ef4444', 10, 5);
    px(ctx, ox, oy, 5, 6, '#ffffff', 2, 2);
    px(ctx, ox, oy, 10, 7, '#ffffff', 2, 1);
  });
  // 62: Glow Crystal
  drawTile(ctx, 62, (ox, oy) => {
    px(ctx, ox, oy, 6, 3, '#22d3ee', 4, 13);
    px(ctx, ox, oy, 3, 7, '#06b6d4', 3, 9);
    px(ctx, ox, oy, 10, 6, '#38bdf8', 3, 10);
    px(ctx, ox, oy, 7, 4, '#ecfeff', 2, 6);
  });
  // 63: Bookshelf
  drawTile(ctx, 63, (ox, oy, r) => {
    px(ctx, ox, oy, 0, 0, '#9c6b3b', 16, 16);
    px(ctx, ox, oy, 1, 2, '#291b0e', 14, 5);
    px(ctx, ox, oy, 1, 9, '#291b0e', 14, 5);
    const colors = ['#ef4444', '#3b82f6', '#eab308', '#10b981', '#a855f7'];
    for (let x = 2; x < 14; x += 2) {
      px(ctx, ox, oy, x, 2, colors[Math.floor(r() * colors.length)], 2, 5);
      px(ctx, ox, oy, x, 9, colors[Math.floor(r() * colors.length)], 2, 5);
    }
  });
  // 64-65: Savanna Grass
  drawTile(ctx, 64, (ox, oy, r) => noisyFill(ctx, ox, oy, r, ['#a39f3e', '#928f34', '#b3ae48']));
  drawTile(ctx, 65, (ox, oy, r) => {
    noisyFill(ctx, ox, oy, r, ['#7a5233', '#6d472b']);
    for (let x = 0; x < 16; x++) {
      for (let y = 0; y < 3 + Math.floor(r() * 3); y++) px(ctx, ox, oy, x, y, '#a39f3e');
    }
  });
  // 66-67: Swamp Grass
  drawTile(ctx, 66, (ox, oy, r) => noisyFill(ctx, ox, oy, r, ['#45693c', '#3b5c33', '#527848']));
  drawTile(ctx, 67, (ox, oy, r) => {
    noisyFill(ctx, ox, oy, r, ['#5c422c', '#4f3825']);
    for (let x = 0; x < 16; x++) {
      for (let y = 0; y < 3 + Math.floor(r() * 3); y++) px(ctx, ox, oy, x, y, '#45693c');
    }
  });
  // 68-70: Acacia Log & Leaves
  drawLogTop(68, '#696259', '#b86839', '#995228');
  drawLogSide(69, ['#6b635a', '#5e574e', '#786f66']);
  drawLeaves(70, ['#658f2b', '#75a334', '#567a23']);
  // 71: Wool
  drawTile(ctx, 71, (ox, oy, r) => noisyFill(ctx, ox, oy, r, ['#f1f5f9', '#e2e8f0', '#ffffff']));
  // 72: Obsidian
  drawTile(ctx, 72, (ox, oy, r) => noisyFill(ctx, ox, oy, r, ['#1a1026', '#261738', '#120b1a', '#3a2257']));

  const atlasTexture = new THREE.CanvasTexture(canvas);
  atlasTexture.colorSpace = THREE.SRGBColorSpace;
  atlasTexture.magFilter = THREE.NearestFilter;
  atlasTexture.minFilter = THREE.NearestFilter;
  atlasTexture.generateMipmaps = false;
  atlasTexture.anisotropy = maxAnisotropy;
  atlasTexture.needsUpdate = true;

  // Crack overlay textures (5 stages)
  const crackTextures: THREE.CanvasTexture[] = [];
  for (let stage = 0; stage < 5; stage++) {
    const cCanvas = document.createElement('canvas');
    cCanvas.width = 16;
    cCanvas.height = 16;
    const cCtx = cCanvas.getContext('2d')!;
    cCtx.strokeStyle = 'rgba(15, 18, 22, 0.85)';
    cCtx.lineWidth = 1.2;
    const r = seededRand(800 + stage * 31);
    const lines = 2 + stage * 3;
    for (let i = 0; i < lines; i++) {
      cCtx.beginPath();
      let cx = 4 + r() * 8;
      let cy = 4 + r() * 8;
      cCtx.moveTo(cx, cy);
      for (let s = 0; s < 3; s++) {
        cx += (r() - 0.5) * 9;
        cy += (r() - 0.5) * 9;
        cCtx.lineTo(cx, cy);
      }
      cCtx.stroke();
    }
    const ct = new THREE.CanvasTexture(cCanvas);
    ct.magFilter = THREE.NearestFilter;
    ct.minFilter = THREE.NearestFilter;
    crackTextures.push(ct);
  }

  return { atlasTexture, atlasCanvas: canvas, crackTextures };
}

const iconCache = new Map<string, string>();

/**
 * Generates a crisp isometric block or pixel-art item data URL from the procedural atlas.
 */
export function getBlockTileDataUrl(atlasCanvas: HTMLCanvasElement, blockId: BlockId): string {
  const key = `block_${blockId}`;
  const cached = iconCache.get(key);
  if (cached) return cached;

  const def = BLOCKS[blockId];
  const c = document.createElement('canvas');
  c.width = 40;
  c.height = 40;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const [topTile, sideTile] = def.tiles;

  if (def.shape === 'cross' || def.shape === 'torch' || def.shape === 'lantern') {
    const tx = (sideTile % ATLAS_TILES_PER_ROW) * TILE_PX;
    const ty = Math.floor(sideTile / ATLAS_TILES_PER_ROW) * TILE_PX;
    ctx.drawImage(atlasCanvas, tx, ty, TILE_PX, TILE_PX, 4, 4, 32, 32);
  } else {
    // Draw isometric 3-face cube preview
    const drawFace = (tileIdx: number, a: number, b: number, c2: number, d: number, e: number, f: number, shade: string | null) => {
      ctx.save();
      ctx.setTransform(a, b, c2, d, e, f);
      const tx = (tileIdx % ATLAS_TILES_PER_ROW) * TILE_PX;
      const ty = Math.floor(tileIdx / ATLAS_TILES_PER_ROW) * TILE_PX;
      ctx.drawImage(atlasCanvas, tx, ty, TILE_PX, TILE_PX, 0, 0, 16, 16);
      if (shade) {
        ctx.fillStyle = shade;
        ctx.fillRect(0, 0, 16, 16);
      }
      ctx.restore();
    };
    // Top diamond
    drawFace(topTile, 1, 0.5, -1, 0.5, 20, 4, null);
    // Left face
    drawFace(sideTile, 1, 0.5, 0, 1.05, 4, 12, 'rgba(0,0,0,0.18)');
    // Right face
    drawFace(sideTile, 1, -0.5, 0, 1.05, 20, 20, 'rgba(0,0,0,0.36)');
  }

  const url = c.toDataURL();
  iconCache.set(key, url);
  return url;
}
