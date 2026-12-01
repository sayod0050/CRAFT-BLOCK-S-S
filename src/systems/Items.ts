import { BlockId, BLOCKS, ToolCategory } from '../world/Blocks';
import { getBlockTileDataUrl } from '../world/Textures';

export type ItemCategory = 'block' | 'tool' | 'weapon' | 'armor' | 'food' | 'material' | 'seed';

export interface ItemDefinition {
  id: string;
  name: string;
  category: ItemCategory;
  stackSize: number;
  blockId?: BlockId;
  toolCategory?: ToolCategory;
  toolTier?: number; // 1=wood, 2=stone, 3=copper, 4=iron, 5=sapphirite, 6=gold(fast)
  miningSpeed?: number;
  maxDurability?: number;
  attackDamage?: number;
  armorDefense?: number; // % reduction (0.12 - 0.35)
  armorSlot?: 'helmet' | 'chestplate';
  hungerRestore?: number;
  healthRestore?: number;
  fuelTime?: number; // seconds in furnace
  smeltResult?: string;
  iconColor?: string;
  iconAccent?: string;
  iconShape?: 'pickaxe' | 'axe' | 'shovel' | 'hoe' | 'sword' | 'helmet' | 'chestplate' | 'ingot' | 'gem' | 'stick' | 'coal' | 'food' | 'bread' | 'seed' | 'wheat' | 'feather' | 'leather' | 'bone' | 'clay';
}

export const ITEMS: Record<string, ItemDefinition> = {};

// Register all placeable/collectible blocks as items automatically
for (const def of Object.values(BLOCKS)) {
  if (def.id === BlockId.AIR || def.id === BlockId.DOOR_OPEN || def.itemId.startsWith('item_')) continue;
  ITEMS[def.itemId] = {
    id: def.itemId,
    name: def.name,
    category: 'block',
    stackSize: 64,
    blockId: def.id,
    fuelTime:
      def.itemId.includes('log') ? 15 :
      def.itemId.includes('planks') || def.itemId.includes('fence') || def.itemId.includes('door') ? 10 : undefined,
    smeltResult:
      def.itemId === 'block_iron_ore' ? 'item_iron_ingot' :
      def.itemId === 'block_copper_ore' ? 'item_copper_ingot' :
      def.itemId === 'block_gold_ore' ? 'item_gold_ingot' :
      def.itemId === 'block_sand' ? 'block_glass' :
      def.itemId === 'block_cobblestone' ? 'block_stone' : undefined,
  };
}

// Materials & Resources
const EXTRA_ITEMS: ItemDefinition[] = [
  { id: 'item_stick', name: 'Wooden Stick', category: 'material', stackSize: 64, fuelTime: 5, iconShape: 'stick', iconColor: '#a16207', iconAccent: '#ca8a04' },
  { id: 'item_coal', name: 'Coal Chunk', category: 'material', stackSize: 64, fuelTime: 40, iconShape: 'coal', iconColor: '#1e293b', iconAccent: '#475569' },
  { id: 'item_clay', name: 'Soft Clay', category: 'material', stackSize: 64, smeltResult: 'block_roof_terracotta', iconShape: 'clay', iconColor: '#94a3b8', iconAccent: '#cbd5e1' },
  { id: 'item_copper_ingot', name: 'Copper Ingot', category: 'material', stackSize: 64, iconShape: 'ingot', iconColor: '#ea580c', iconAccent: '#fdba74' },
  { id: 'item_iron_ingot', name: 'Iron Ingot', category: 'material', stackSize: 64, iconShape: 'ingot', iconColor: '#cbd5e1', iconAccent: '#f8fafc' },
  { id: 'item_gold_ingot', name: 'Gold Ingot', category: 'material', stackSize: 64, iconShape: 'ingot', iconColor: '#eab308', iconAccent: '#fef08a' },
  { id: 'item_sapphirite', name: 'Sapphirite Gem', category: 'material', stackSize: 64, iconShape: 'gem', iconColor: '#06b6d4', iconAccent: '#a5f3fc' },
  { id: 'item_rubellite', name: 'Rubellite Crystal', category: 'material', stackSize: 64, iconShape: 'gem', iconColor: '#e11d48', iconAccent: '#fda4af' },
  { id: 'item_leather', name: 'Animal Hide', category: 'material', stackSize: 64, iconShape: 'leather', iconColor: '#92400e', iconAccent: '#d97706' },
  { id: 'item_feather', name: 'Feather', category: 'material', stackSize: 64, iconShape: 'feather', iconColor: '#f1f5f9', iconAccent: '#cbd5e1' },
  { id: 'item_bone', name: 'Ancient Bone', category: 'material', stackSize: 64, iconShape: 'bone', iconColor: '#e2e8f0', iconAccent: '#94a3b8' },
  { id: 'item_aether_shard', name: 'Shadow Shard', category: 'material', stackSize: 64, iconShape: 'gem', iconColor: '#8b5cf6', iconAccent: '#ddd6fe' },

  // Farming & Food
  { id: 'item_seeds', name: 'Wheat Seeds', category: 'seed', stackSize: 64, iconShape: 'seed', iconColor: '#84cc16', iconAccent: '#bef264' },
  { id: 'item_wheat', name: 'Golden Wheat', category: 'material', stackSize: 64, iconShape: 'wheat', iconColor: '#eab308', iconAccent: '#fef08a' },
  { id: 'item_bread', name: 'Artisan Bread', category: 'food', stackSize: 32, hungerRestore: 6, healthRestore: 2, iconShape: 'bread', iconColor: '#d97706', iconAccent: '#fde68a' },
  { id: 'item_berries', name: 'Wild Berries', category: 'food', stackSize: 64, hungerRestore: 3, healthRestore: 1, iconShape: 'food', iconColor: '#e11d48', iconAccent: '#fda4af' },
  { id: 'item_raw_beef', name: 'Raw Beef', category: 'food', stackSize: 32, hungerRestore: 3, smeltResult: 'item_cooked_beef', iconShape: 'food', iconColor: '#b91c1c', iconAccent: '#fca5a5' },
  { id: 'item_cooked_beef', name: 'Seared Steak', category: 'food', stackSize: 32, hungerRestore: 8, healthRestore: 4, iconShape: 'food', iconColor: '#7c2d12', iconAccent: '#fdba74' },
  { id: 'item_raw_pork', name: 'Raw Porkchop', category: 'food', stackSize: 32, hungerRestore: 3, smeltResult: 'item_cooked_pork', iconShape: 'food', iconColor: '#f43f5e', iconAccent: '#fecdd3' },
  { id: 'item_cooked_pork', name: 'Roast Pork', category: 'food', stackSize: 32, hungerRestore: 8, healthRestore: 3, iconShape: 'food', iconColor: '#9a3412', iconAccent: '#fed7aa' },
  { id: 'item_raw_mutton', name: 'Raw Mutton', category: 'food', stackSize: 32, hungerRestore: 2, smeltResult: 'item_cooked_mutton', iconShape: 'food', iconColor: '#be123c', iconAccent: '#fda4af' },
  { id: 'item_cooked_mutton', name: 'Grilled Mutton', category: 'food', stackSize: 32, hungerRestore: 6, healthRestore: 3, iconShape: 'food', iconColor: '#854d0e', iconAccent: '#fde047' },
  { id: 'item_raw_chicken', name: 'Raw Poultry', category: 'food', stackSize: 32, hungerRestore: 2, smeltResult: 'item_cooked_chicken', iconShape: 'food', iconColor: '#fb7185', iconAccent: '#ffe4e6' },
  { id: 'item_cooked_chicken', name: 'Roast Poultry', category: 'food', stackSize: 32, hungerRestore: 6, healthRestore: 3, iconShape: 'food', iconColor: '#b45309', iconAccent: '#fde68a' },
  { id: 'item_golden_berry', name: 'Sunlit Elixir Berry', category: 'food', stackSize: 16, hungerRestore: 10, healthRestore: 8, iconShape: 'food', iconColor: '#f59e0b', iconAccent: '#fef08a' },
];

for (const item of EXTRA_ITEMS) ITEMS[item.id] = item;

// Tools & Weapons across 6 tiers
const TIERS = [
  { id: 'wood', name: 'Wooden', tier: 1, speed: 2.2, dur: 65, dmg: 3, color: '#b47b42', accent: '#dcb37d' },
  { id: 'stone', name: 'Stone', tier: 2, speed: 3.6, dur: 140, dmg: 4.5, color: '#94a3b8', accent: '#cbd5e1' },
  { id: 'copper', name: 'Copper', tier: 3, speed: 4.8, dur: 220, dmg: 5.5, color: '#ea580c', accent: '#fdba74' },
  { id: 'iron', name: 'Iron', tier: 4, speed: 6.5, dur: 360, dmg: 7, color: '#cbd5e1', accent: '#ffffff' },
  { id: 'gold', name: 'Gold', tier: 3, speed: 9.0, dur: 95, dmg: 5, color: '#eab308', accent: '#fef08a' },
  { id: 'sapphirite', name: 'Sapphirite', tier: 5, speed: 9.5, dur: 900, dmg: 10, color: '#06b6d4', accent: '#a5f3fc' },
];

const TOOL_TYPES: Array<{ key: ToolCategory; label: string; shape: ItemDefinition['iconShape']; dmgBonus: number }> = [
  { key: 'pickaxe', label: 'Pickaxe', shape: 'pickaxe', dmgBonus: 0 },
  { key: 'axe', label: 'Axe', shape: 'axe', dmgBonus: 1 },
  { key: 'shovel', label: 'Shovel', shape: 'shovel', dmgBonus: -0.5 },
  { key: 'hoe', label: 'Hoe', shape: 'hoe', dmgBonus: -1 },
  { key: 'sword', label: 'Sword', shape: 'sword', dmgBonus: 3 },
];

for (const t of TIERS) {
  for (const tt of TOOL_TYPES) {
    const id = `tool_${t.id}_${tt.key}`;
    ITEMS[id] = {
      id,
      name: `${t.name} ${tt.label}`,
      category: tt.key === 'sword' ? 'weapon' : 'tool',
      stackSize: 1,
      toolCategory: tt.key,
      toolTier: t.tier,
      miningSpeed: t.speed,
      maxDurability: t.dur,
      attackDamage: Math.max(2, t.dmg + tt.dmgBonus),
      iconShape: tt.shape,
      iconColor: t.color,
      iconAccent: t.accent,
    };
  }
}

// Armor Sets
const ARMOR_TIERS = [
  { id: 'copper', name: 'Copper', dur: 180, helmDef: 0.12, chestDef: 0.2, color: '#ea580c', accent: '#fdba74' },
  { id: 'iron', name: 'Iron', dur: 320, helmDef: 0.18, chestDef: 0.28, color: '#cbd5e1', accent: '#ffffff' },
  { id: 'sapphirite', name: 'Sapphirite', dur: 750, helmDef: 0.25, chestDef: 0.38, color: '#06b6d4', accent: '#a5f3fc' },
];

for (const a of ARMOR_TIERS) {
  ITEMS[`armor_${a.id}_helmet`] = {
    id: `armor_${a.id}_helmet`,
    name: `${a.name} Helmet`,
    category: 'armor',
    stackSize: 1,
    armorSlot: 'helmet',
    armorDefense: a.helmDef,
    maxDurability: a.dur,
    iconShape: 'helmet',
    iconColor: a.color,
    iconAccent: a.accent,
  };
  ITEMS[`armor_${a.id}_chestplate`] = {
    id: `armor_${a.id}_chestplate`,
    name: `${a.name} Chestplate`,
    category: 'armor',
    stackSize: 1,
    armorSlot: 'chestplate',
    armorDefense: a.chestDef,
    maxDurability: a.dur + 80,
    iconShape: 'chestplate',
    iconColor: a.color,
    iconAccent: a.accent,
  };
}

const itemIconCache = new Map<string, string>();

export function getItemIconUrl(itemId: string, atlasCanvas: HTMLCanvasElement): string {
  const cached = itemIconCache.get(itemId);
  if (cached) return cached;

  const def = ITEMS[itemId];
  if (!def) return '';
  if (def.blockId !== undefined) {
    const url = getBlockTileDataUrl(atlasCanvas, def.blockId);
    itemIconCache.set(itemId, url);
    return url;
  }

  const c = document.createElement('canvas');
  c.width = 40;
  c.height = 40;
  const ctx = c.getContext('2d')!;
  const col = def.iconColor || '#cbd5e1';
  const acc = def.iconAccent || '#ffffff';

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  switch (def.iconShape) {
    case 'pickaxe': {
      ctx.strokeStyle = '#784c23';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(9, 31); ctx.lineTo(29, 11); ctx.stroke();
      ctx.strokeStyle = col;
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(15, 8); ctx.quadraticCurveTo(28, 10, 32, 24); ctx.stroke();
      ctx.strokeStyle = acc;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(17, 9); ctx.quadraticCurveTo(27, 11, 30, 21); ctx.stroke();
      break;
    }
    case 'axe': {
      ctx.strokeStyle = '#784c23';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(10, 31); ctx.lineTo(29, 10); ctx.stroke();
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(21, 7); ctx.lineTo(33, 12); ctx.lineTo(29, 22); ctx.lineTo(20, 15); ctx.closePath(); ctx.fill();
      ctx.fillStyle = acc;
      ctx.fillRect(26, 11, 4, 8);
      break;
    }
    case 'shovel': {
      ctx.strokeStyle = '#784c23';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(9, 31); ctx.lineTo(25, 15); ctx.stroke();
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(22, 11); ctx.lineTo(33, 7); ctx.lineTo(29, 18); ctx.closePath(); ctx.fill();
      break;
    }
    case 'hoe': {
      ctx.strokeStyle = '#784c23';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(9, 31); ctx.lineTo(28, 12); ctx.stroke();
      ctx.strokeStyle = col;
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(20, 8); ctx.lineTo(31, 12); ctx.lineTo(29, 18); ctx.stroke();
      break;
    }
    case 'sword': {
      ctx.strokeStyle = '#784c23';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(8, 32); ctx.lineTo(15, 25); ctx.stroke();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(11, 21); ctx.lineTo(19, 29); ctx.stroke();
      ctx.strokeStyle = col;
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(15, 25); ctx.lineTo(33, 7); ctx.stroke();
      ctx.strokeStyle = acc;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(16, 24); ctx.lineTo(32, 8); ctx.stroke();
      break;
    }
    case 'helmet': {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(20, 21, 11, Math.PI, 0); ctx.lineTo(31, 29); ctx.lineTo(25, 29); ctx.lineTo(25, 22); ctx.lineTo(15, 22); ctx.lineTo(15, 29); ctx.lineTo(9, 29); ctx.closePath(); ctx.fill();
      ctx.fillStyle = acc;
      ctx.fillRect(14, 13, 12, 3);
      break;
    }
    case 'chestplate': {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(8, 10); ctx.lineTo(16, 8); ctx.lineTo(20, 13); ctx.lineTo(24, 8); ctx.lineTo(32, 10); ctx.lineTo(34, 19); ctx.lineTo(29, 20); ctx.lineTo(29, 32); ctx.lineTo(11, 32); ctx.lineTo(11, 20); ctx.lineTo(6, 19); ctx.closePath(); ctx.fill();
      ctx.fillStyle = acc;
      ctx.fillRect(15, 16, 10, 4);
      break;
    }
    case 'ingot': {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(8, 25); ctx.lineTo(15, 13); ctx.lineTo(32, 15); ctx.lineTo(26, 28); ctx.closePath(); ctx.fill();
      ctx.fillStyle = acc;
      ctx.beginPath(); ctx.moveTo(13, 16); ctx.lineTo(28, 17); ctx.lineTo(25, 21); ctx.lineTo(11, 20); ctx.closePath(); ctx.fill();
      break;
    }
    case 'gem': {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(20, 6); ctx.lineTo(32, 18); ctx.lineTo(20, 34); ctx.lineTo(8, 18); ctx.closePath(); ctx.fill();
      ctx.fillStyle = acc;
      ctx.beginPath(); ctx.moveTo(20, 9); ctx.lineTo(27, 17); ctx.lineTo(20, 23); ctx.lineTo(13, 17); ctx.closePath(); ctx.fill();
      break;
    }
    case 'stick': {
      ctx.strokeStyle = col;
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(11, 30); ctx.lineTo(29, 10); ctx.stroke();
      ctx.strokeStyle = acc;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(13, 28); ctx.lineTo(27, 12); ctx.stroke();
      break;
    }
    case 'coal': {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(20, 21, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = acc;
      ctx.fillRect(15, 15, 5, 4);
      break;
    }
    case 'bread': {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.roundRect(7, 14, 26, 14, 7); ctx.fill();
      ctx.fillStyle = acc;
      ctx.fillRect(12, 17, 4, 5);
      ctx.fillRect(19, 17, 4, 5);
      ctx.fillRect(25, 17, 4, 5);
      break;
    }
    case 'wheat': {
      ctx.strokeStyle = col;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(11, 32); ctx.lineTo(27, 10); ctx.stroke();
      ctx.fillStyle = acc;
      for (let i = 0; i < 4; i++) {
        ctx.fillRect(18 + i * 2, 22 - i * 4, 5, 3);
      }
      break;
    }
    case 'seed': {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.ellipse(15, 22, 4, 6, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(25, 18, 4, 6, 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = acc;
      ctx.fillRect(14, 20, 2, 2); ctx.fillRect(24, 16, 2, 2);
      break;
    }
    default: {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(20, 21, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = acc;
      ctx.beginPath(); ctx.arc(17, 17, 4, 0, Math.PI * 2); ctx.fill();
      break;
    }
  }

  const url = c.toDataURL();
  itemIconCache.set(itemId, url);
  return url;
}
