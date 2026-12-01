export enum BlockId {
  AIR = 0,
  GRASS = 1,
  DIRT = 2,
  STONE = 3,
  COBBLESTONE = 4,
  SAND = 5,
  SANDSTONE = 6,
  GRAVEL = 7,
  CLAY = 8,
  SNOW = 9,
  ICE = 10,
  OAK_LOG = 11,
  BIRCH_LOG = 12,
  SPRUCE_LOG = 13,
  JUNGLE_LOG = 14,
  OAK_LEAVES = 15,
  SPRUCE_LEAVES = 16,
  JUNGLE_LEAVES = 17,
  WATER = 18,
  LAVA = 19,
  COAL_ORE = 20,
  IRON_ORE = 21,
  COPPER_ORE = 22,
  GOLD_ORE = 23,
  SAPPHIRITE_ORE = 24, // Original diamond-tier gem ore
  RUBELLITE_ORE = 25, // Original rare crimson crystal ore
  BEDROCK = 26,
  STONE_BRICKS = 27,
  OAK_PLANKS = 28,
  BIRCH_PLANKS = 29,
  SPRUCE_PLANKS = 30,
  GLASS = 31,
  DOOR_CLOSED = 32,
  DOOR_OPEN = 33,
  FENCE = 34,
  STAIRS_OAK = 35,
  SLAB_STONE = 36,
  WALL_STONE = 37,
  LAMP = 38,
  LANTERN = 39,
  ROOF_TERRACOTTA = 40,
  ROOF_SLATE = 41,
  CRAFTING_TABLE = 42,
  FURNACE = 43,
  CHEST = 44,
  BED = 45,
  TORCH = 46,
  FARMLAND = 47,
  WHEAT_0 = 48,
  WHEAT_1 = 49,
  WHEAT_2 = 50,
  WHEAT_3 = 51,
  CACTUS = 52,
  TALL_GRASS = 53,
  WILDFLOWER = 54,
  MUSHROOM = 55,
  GLOW_CRYSTAL = 56,
  BOOKSHELF = 57,
  SAVANNA_GRASS = 58,
  SWAMP_GRASS = 59,
  ACACIA_LOG = 60,
  ACACIA_LEAVES = 61,
  WOOL_WHITE = 62,
  OBSIDIAN = 63,
}

export type ToolCategory = 'any' | 'pickaxe' | 'axe' | 'shovel' | 'hoe' | 'sword';
export type SoundMaterial = 'stone' | 'dirt' | 'grass' | 'wood' | 'sand' | 'glass' | 'water' | 'snow' | 'foliage';

export interface BlockDefinition {
  id: BlockId;
  itemId: string;
  name: string;
  solid: boolean;
  transparent: boolean;
  cutout: boolean; // cross-plant / leaves / torch / crop
  liquid: boolean;
  emissive: number; // 0..15 light level
  hardness: number; // seconds by hand; Infinity = unbreakable
  tool: ToolCategory;
  minTier: number; // 0=hand, 1=wood, 2=stone, 3=copper, 4=iron, 5=sapphirite
  sound: SoundMaterial;
  dropItemId?: string;
  dropCount?: number;
  tiles: [number, number, number]; // [top, side, bottom] index in 16x16 atlas (0..255)
  shape?: 'cube' | 'cross' | 'slab' | 'torch' | 'fence' | 'door_open' | 'bed' | 'lantern';
  interactable?: 'crafting' | 'furnace' | 'chest' | 'bed' | 'door';
  category: 'natural' | 'building' | 'functional' | 'flora';
}

export const BLOCKS: Record<BlockId, BlockDefinition> = {
  [BlockId.AIR]: {
    id: BlockId.AIR, itemId: 'air', name: 'Air',
    solid: false, transparent: true, cutout: false, liquid: false, emissive: 0,
    hardness: 0, tool: 'any', minTier: 0, sound: 'dirt', tiles: [0, 0, 0], category: 'natural',
  },
  [BlockId.GRASS]: {
    id: BlockId.GRASS, itemId: 'block_grass', name: 'Grass Block',
    solid: true, transparent: false, cutout: false, liquid: false, emissive: 0,
    hardness: 0.75, tool: 'shovel', minTier: 0, sound: 'grass', dropItemId: 'block_dirt',
    tiles: [0, 1, 2], category: 'natural',
  },
  [BlockId.DIRT]: {
    id: BlockId.DIRT, itemId: 'block_dirt', name: 'Dirt',
    solid: true, transparent: false, cutout: false, liquid: false, emissive: 0,
    hardness: 0.65, tool: 'shovel', minTier: 0, sound: 'dirt',
    tiles: [2, 2, 2], category: 'natural',
  },
  [BlockId.STONE]: {
    id: BlockId.STONE, itemId: 'block_stone', name: 'Stone',
    solid: true, transparent: false, cutout: false, liquid: false, emissive: 0,
    hardness: 2.2, tool: 'pickaxe', minTier: 1, sound: 'stone', dropItemId: 'block_cobblestone',
    tiles: [3, 3, 3], category: 'natural',
  },
  [BlockId.COBBLESTONE]: {
    id: BlockId.COBBLESTONE, itemId: 'block_cobblestone', name: 'Cobblestone',
    solid: true, transparent: false, cutout: false, liquid: false, emissive: 0,
    hardness: 2.4, tool: 'pickaxe', minTier: 1, sound: 'stone',
    tiles: [4, 4, 4], category: 'building',
  },
  [BlockId.SAND]: {
    id: BlockId.SAND, itemId: 'block_sand', name: 'Sand',
    solid: true, transparent: false, cutout: false, liquid: false, emissive: 0,
    hardness: 0.6, tool: 'shovel', minTier: 0, sound: 'sand',
    tiles: [5, 5, 5], category: 'natural',
  },
  [BlockId.SANDSTONE]: {
    id: BlockId.SANDSTONE, itemId: 'block_sandstone', name: 'Sandstone',
    solid: true, transparent: false, cutout: false, liquid: false, emissive: 0,
    hardness: 1.6, tool: 'pickaxe', minTier: 1, sound: 'stone',
    tiles: [6, 7, 6], category: 'natural',
  },
  [BlockId.GRAVEL]: {
    id: BlockId.GRAVEL, itemId: 'block_gravel', name: 'Gravel',
    solid: true, transparent: false, cutout: false, liquid: false, emissive: 0,
    hardness: 0.75, tool: 'shovel', minTier: 0, sound: 'sand',
    tiles: [8, 8, 8], category: 'natural',
  },
  [BlockId.CLAY]: {
    id: BlockId.CLAY, itemId: 'block_clay', name: 'Clay Block',
    solid: true, transparent: false, cutout: false, liquid: false, emissive: 0,
    hardness: 0.85, tool: 'shovel', minTier: 0, sound: 'dirt', dropItemId: 'item_clay', dropCount: 2,
    tiles: [9, 9, 9], category: 'natural',
  },
  [BlockId.SNOW]: {
    id: BlockId.SNOW, itemId: 'block_snow', name: 'Snow Block',
    solid: true, transparent: false, cutout: false, liquid: false, emissive: 0,
    hardness: 0.5, tool: 'shovel', minTier: 0, sound: 'snow',
    tiles: [10, 11, 2], category: 'natural',
  },
  [BlockId.ICE]: {
    id: BlockId.ICE, itemId: 'block_ice', name: 'Glacier Ice',
    solid: true, transparent: true, cutout: false, liquid: false, emissive: 0,
    hardness: 0.8, tool: 'pickaxe', minTier: 0, sound: 'glass',
    tiles: [12, 12, 12], category: 'natural',
  },
  [BlockId.OAK_LOG]: {
    id: BlockId.OAK_LOG, itemId: 'block_oak_log', name: 'Oak Timber Log',
    solid: true, transparent: false, cutout: false, liquid: false, emissive: 0,
    hardness: 1.5, tool: 'axe', minTier: 0, sound: 'wood',
    tiles: [13, 14, 13], category: 'natural',
  },
  [BlockId.BIRCH_LOG]: {
    id: BlockId.BIRCH_LOG, itemId: 'block_birch_log', name: 'Birch Timber Log',
    solid: true, transparent: false, cutout: false, liquid: false, emissive: 0,
    hardness: 1.5, tool: 'axe', minTier: 0, sound: 'wood',
    tiles: [15, 16, 15], category: 'natural',
  },
  [BlockId.SPRUCE_LOG]: {
    id: BlockId.SPRUCE_LOG, itemId: 'block_spruce_log', name: 'Spruce Timber Log',
    solid: true, transparent: false, cutout: false, liquid: false, emissive: 0,
    hardness: 1.6, tool: 'axe', minTier: 0, sound: 'wood',
    tiles: [17, 18, 17], category: 'natural',
  },
  [BlockId.JUNGLE_LOG]: {
    id: BlockId.JUNGLE_LOG, itemId: 'block_jungle_log', name: 'Jungle Timber Log',
    solid: true, transparent: false, cutout: false, liquid: false, emissive: 0,
    hardness: 1.6, tool: 'axe', minTier: 0, sound: 'wood',
    tiles: [19, 20, 19], category: 'natural',
  },
  [BlockId.OAK_LEAVES]: {
    id: BlockId.OAK_LEAVES, itemId: 'block_oak_leaves', name: 'Oak Leaves',
    solid: true, transparent: true, cutout: true, liquid: false, emissive: 0,
    hardness: 0.3, tool: 'hoe', minTier: 0, sound: 'foliage', dropItemId: 'item_seeds',
    tiles: [21, 21, 21], category: 'natural',
  },
  [BlockId.SPRUCE_LEAVES]: {
    id: BlockId.SPRUCE_LEAVES, itemId: 'block_spruce_leaves', name: 'Spruce Needles',
    solid: true, transparent: true, cutout: true, liquid: false, emissive: 0,
    hardness: 0.3, tool: 'hoe', minTier: 0, sound: 'foliage', dropItemId: 'item_berries',
    tiles: [22, 22, 22], category: 'natural',
  },
  [BlockId.JUNGLE_LEAVES]: {
    id: BlockId.JUNGLE_LEAVES, itemId: 'block_jungle_leaves', name: 'Jungle Canopy',
    solid: true, transparent: true, cutout: true, liquid: false, emissive: 0,
    hardness: 0.3, tool: 'hoe', minTier: 0, sound: 'foliage', dropItemId: 'item_berries',
    tiles: [23, 23, 23], category: 'natural',
  },
  [BlockId.WATER]: {
    id: BlockId.WATER, itemId: 'block_water', name: 'Water',
    solid: false, transparent: true, cutout: false, liquid: true, emissive: 0,
    hardness: Infinity, tool: 'any', minTier: 0, sound: 'water',
    tiles: [24, 24, 24], category: 'natural',
  },
  [BlockId.LAVA]: {
    id: BlockId.LAVA, itemId: 'block_lava', name: 'Molten Lava',
    solid: false, transparent: false, cutout: false, liquid: true, emissive: 14,
    hardness: Infinity, tool: 'any', minTier: 0, sound: 'water',
    tiles: [25, 25, 25], category: 'natural',
  },
  [BlockId.COAL_ORE]: {
    id: BlockId.COAL_ORE, itemId: 'block_coal_ore', name: 'Coal Ore',
    solid: true, transparent: false, cutout: false, liquid: false, emissive: 0,
    hardness: 2.5, tool: 'pickaxe', minTier: 1, sound: 'stone', dropItemId: 'item_coal', dropCount: 2,
    tiles: [26, 26, 26], category: 'natural',
  },
  [BlockId.IRON_ORE]: {
    id: BlockId.IRON_ORE, itemId: 'block_iron_ore', name: 'Iron Ore',
    solid: true, transparent: false, cutout: false, liquid: false, emissive: 0,
    hardness: 3.0, tool: 'pickaxe', minTier: 2, sound: 'stone',
    tiles: [27, 27, 27], category: 'natural',
  },
  [BlockId.COPPER_ORE]: {
    id: BlockId.COPPER_ORE, itemId: 'block_copper_ore', name: 'Copper Ore',
    solid: true, transparent: false, cutout: false, liquid: false, emissive: 0,
    hardness: 2.7, tool: 'pickaxe', minTier: 1, sound: 'stone',
    tiles: [28, 28, 28], category: 'natural',
  },
  [BlockId.GOLD_ORE]: {
    id: BlockId.GOLD_ORE, itemId: 'block_gold_ore', name: 'Gold Ore',
    solid: true, transparent: false, cutout: false, liquid: false, emissive: 0,
    hardness: 3.2, tool: 'pickaxe', minTier: 3, sound: 'stone',
    tiles: [29, 29, 29], category: 'natural',
  },
  [BlockId.SAPPHIRITE_ORE]: {
    id: BlockId.SAPPHIRITE_ORE, itemId: 'block_sapphirite_ore', name: 'Sapphirite Gem Ore',
    solid: true, transparent: false, cutout: false, liquid: false, emissive: 4,
    hardness: 4.0, tool: 'pickaxe', minTier: 4, sound: 'stone', dropItemId: 'item_sapphirite',
    tiles: [30, 30, 30], category: 'natural',
  },
  [BlockId.RUBELLITE_ORE]: {
    id: BlockId.RUBELLITE_ORE, itemId: 'block_rubellite_ore', name: 'Crimson Rubellite Ore',
    solid: true, transparent: false, cutout: false, liquid: false, emissive: 5,
    hardness: 4.2, tool: 'pickaxe', minTier: 4, sound: 'stone', dropItemId: 'item_rubellite',
    tiles: [31, 31, 31], category: 'natural',
  },
  [BlockId.BEDROCK]: {
    id: BlockId.BEDROCK, itemId: 'block_bedrock', name: 'Abyssal Bedrock',
    solid: true, transparent: false, cutout: false, liquid: false, emissive: 0,
    hardness: Infinity, tool: 'pickaxe', minTier: 99, sound: 'stone',
    tiles: [32, 32, 32], category: 'natural',
  },
  [BlockId.STONE_BRICKS]: {
    id: BlockId.STONE_BRICKS, itemId: 'block_stone_bricks', name: 'Carved Stone Bricks',
    solid: true, transparent: false, cutout: false, liquid: false, emissive: 0,
    hardness: 2.2, tool: 'pickaxe', minTier: 1, sound: 'stone',
    tiles: [33, 33, 33], category: 'building',
  },
  [BlockId.OAK_PLANKS]: {
    id: BlockId.OAK_PLANKS, itemId: 'block_oak_planks', name: 'Oak Planks',
    solid: true, transparent: false, cutout: false, liquid: false, emissive: 0,
    hardness: 1.2, tool: 'axe', minTier: 0, sound: 'wood',
    tiles: [34, 34, 34], category: 'building',
  },
  [BlockId.BIRCH_PLANKS]: {
    id: BlockId.BIRCH_PLANKS, itemId: 'block_birch_planks', name: 'Birch Planks',
    solid: true, transparent: false, cutout: false, liquid: false, emissive: 0,
    hardness: 1.2, tool: 'axe', minTier: 0, sound: 'wood',
    tiles: [35, 35, 35], category: 'building',
  },
  [BlockId.SPRUCE_PLANKS]: {
    id: BlockId.SPRUCE_PLANKS, itemId: 'block_spruce_planks', name: 'Spruce Planks',
    solid: true, transparent: false, cutout: false, liquid: false, emissive: 0,
    hardness: 1.2, tool: 'axe', minTier: 0, sound: 'wood',
    tiles: [36, 36, 36], category: 'building',
  },
  [BlockId.GLASS]: {
    id: BlockId.GLASS, itemId: 'block_glass', name: 'Crystal Glass',
    solid: true, transparent: true, cutout: false, liquid: false, emissive: 0,
    hardness: 0.45, tool: 'any', minTier: 0, sound: 'glass',
    tiles: [37, 37, 37], category: 'building',
  },
  [BlockId.DOOR_CLOSED]: {
    id: BlockId.DOOR_CLOSED, itemId: 'block_door', name: 'Timber Door',
    solid: true, transparent: true, cutout: true, liquid: false, emissive: 0,
    hardness: 1.2, tool: 'axe', minTier: 0, sound: 'wood', interactable: 'door',
    tiles: [34, 38, 34], category: 'building',
  },
  [BlockId.DOOR_OPEN]: {
    id: BlockId.DOOR_OPEN, itemId: 'block_door', name: 'Timber Door (Open)',
    solid: false, transparent: true, cutout: true, liquid: false, emissive: 0,
    hardness: 1.2, tool: 'axe', minTier: 0, sound: 'wood', dropItemId: 'block_door', interactable: 'door',
    tiles: [34, 38, 34], shape: 'door_open', category: 'building',
  },
  [BlockId.FENCE]: {
    id: BlockId.FENCE, itemId: 'block_fence', name: 'Oak Fence',
    solid: true, transparent: true, cutout: true, liquid: false, emissive: 0,
    hardness: 1.1, tool: 'axe', minTier: 0, sound: 'wood',
    tiles: [34, 34, 34], shape: 'fence', category: 'building',
  },
  [BlockId.STAIRS_OAK]: {
    id: BlockId.STAIRS_OAK, itemId: 'block_stairs_oak', name: 'Oak Step Block',
    solid: true, transparent: true, cutout: false, liquid: false, emissive: 0,
    hardness: 1.2, tool: 'axe', minTier: 0, sound: 'wood',
    tiles: [34, 34, 34], shape: 'slab', category: 'building',
  },
  [BlockId.SLAB_STONE]: {
    id: BlockId.SLAB_STONE, itemId: 'block_slab_stone', name: 'Stone Slab',
    solid: true, transparent: true, cutout: false, liquid: false, emissive: 0,
    hardness: 1.8, tool: 'pickaxe', minTier: 1, sound: 'stone',
    tiles: [33, 33, 33], shape: 'slab', category: 'building',
  },
  [BlockId.WALL_STONE]: {
    id: BlockId.WALL_STONE, itemId: 'block_wall_stone', name: 'Cobble Wall',
    solid: true, transparent: true, cutout: true, liquid: false, emissive: 0,
    hardness: 2.0, tool: 'pickaxe', minTier: 1, sound: 'stone',
    tiles: [4, 4, 4], shape: 'fence', category: 'building',
  },
  [BlockId.LAMP]: {
    id: BlockId.LAMP, itemId: 'block_lamp', name: 'Amber Glow Lamp',
    solid: true, transparent: false, cutout: false, liquid: false, emissive: 15,
    hardness: 0.7, tool: 'any', minTier: 0, sound: 'glass',
    tiles: [39, 39, 39], category: 'building',
  },
  [BlockId.LANTERN]: {
    id: BlockId.LANTERN, itemId: 'block_lantern', name: 'Iron Lantern',
    solid: false, transparent: true, cutout: true, liquid: false, emissive: 15,
    hardness: 0.6, tool: 'pickaxe', minTier: 0, sound: 'stone',
    tiles: [40, 40, 40], shape: 'lantern', category: 'building',
  },
  [BlockId.ROOF_TERRACOTTA]: {
    id: BlockId.ROOF_TERRACOTTA, itemId: 'block_roof_terracotta', name: 'Terracotta Shingles',
    solid: true, transparent: false, cutout: false, liquid: false, emissive: 0,
    hardness: 1.6, tool: 'pickaxe', minTier: 1, sound: 'stone',
    tiles: [41, 41, 41], category: 'building',
  },
  [BlockId.ROOF_SLATE]: {
    id: BlockId.ROOF_SLATE, itemId: 'block_roof_slate', name: 'Slate Roof Tile',
    solid: true, transparent: false, cutout: false, liquid: false, emissive: 0,
    hardness: 1.8, tool: 'pickaxe', minTier: 1, sound: 'stone',
    tiles: [42, 42, 42], category: 'building',
  },
  [BlockId.CRAFTING_TABLE]: {
    id: BlockId.CRAFTING_TABLE, itemId: 'block_crafting_table', name: 'Crafting Workbench',
    solid: true, transparent: false, cutout: false, liquid: false, emissive: 0,
    hardness: 1.4, tool: 'axe', minTier: 0, sound: 'wood', interactable: 'crafting',
    tiles: [43, 44, 34], category: 'functional',
  },
  [BlockId.FURNACE]: {
    id: BlockId.FURNACE, itemId: 'block_furnace', name: 'Smelting Furnace',
    solid: true, transparent: false, cutout: false, liquid: false, emissive: 4,
    hardness: 2.2, tool: 'pickaxe', minTier: 1, sound: 'stone', interactable: 'furnace',
    tiles: [45, 46, 45], category: 'functional',
  },
  [BlockId.CHEST]: {
    id: BlockId.CHEST, itemId: 'block_chest', name: 'Storage Chest',
    solid: true, transparent: false, cutout: false, liquid: false, emissive: 0,
    hardness: 1.5, tool: 'axe', minTier: 0, sound: 'wood', interactable: 'chest',
    tiles: [47, 48, 47], category: 'functional',
  },
  [BlockId.BED]: {
    id: BlockId.BED, itemId: 'block_bed', name: 'Traveler Bed',
    solid: true, transparent: true, cutout: false, liquid: false, emissive: 0,
    hardness: 0.6, tool: 'axe', minTier: 0, sound: 'wood', interactable: 'bed',
    tiles: [49, 50, 34], shape: 'bed', category: 'functional',
  },
  [BlockId.TORCH]: {
    id: BlockId.TORCH, itemId: 'block_torch', name: 'Torch',
    solid: false, transparent: true, cutout: true, liquid: false, emissive: 14,
    hardness: 0.1, tool: 'any', minTier: 0, sound: 'wood',
    tiles: [51, 51, 51], shape: 'torch', category: 'functional',
  },
  [BlockId.FARMLAND]: {
    id: BlockId.FARMLAND, itemId: 'block_farmland', name: 'Tilled Farmland',
    solid: true, transparent: false, cutout: false, liquid: false, emissive: 0,
    hardness: 0.65, tool: 'shovel', minTier: 0, sound: 'dirt', dropItemId: 'block_dirt',
    tiles: [52, 2, 2], category: 'functional',
  },
  [BlockId.WHEAT_0]: {
    id: BlockId.WHEAT_0, itemId: 'item_seeds', name: 'Sprouting Wheat',
    solid: false, transparent: true, cutout: true, liquid: false, emissive: 0,
    hardness: 0.1, tool: 'any', minTier: 0, sound: 'foliage', dropItemId: 'item_seeds',
    tiles: [53, 53, 53], shape: 'cross', category: 'flora',
  },
  [BlockId.WHEAT_1]: {
    id: BlockId.WHEAT_1, itemId: 'item_seeds', name: 'Growing Wheat',
    solid: false, transparent: true, cutout: true, liquid: false, emissive: 0,
    hardness: 0.1, tool: 'any', minTier: 0, sound: 'foliage', dropItemId: 'item_seeds',
    tiles: [54, 54, 54], shape: 'cross', category: 'flora',
  },
  [BlockId.WHEAT_2]: {
    id: BlockId.WHEAT_2, itemId: 'item_seeds', name: 'Budding Wheat',
    solid: false, transparent: true, cutout: true, liquid: false, emissive: 0,
    hardness: 0.1, tool: 'any', minTier: 0, sound: 'foliage', dropItemId: 'item_seeds',
    tiles: [55, 55, 55], shape: 'cross', category: 'flora',
  },
  [BlockId.WHEAT_3]: {
    id: BlockId.WHEAT_3, itemId: 'item_wheat', name: 'Ripe Golden Wheat',
    solid: false, transparent: true, cutout: true, liquid: false, emissive: 0,
    hardness: 0.15, tool: 'any', minTier: 0, sound: 'foliage', dropItemId: 'item_wheat', dropCount: 2,
    tiles: [56, 56, 56], shape: 'cross', category: 'flora',
  },
  [BlockId.CACTUS]: {
    id: BlockId.CACTUS, itemId: 'block_cactus', name: 'Desert Cactus',
    solid: true, transparent: false, cutout: false, liquid: false, emissive: 0,
    hardness: 0.55, tool: 'any', minTier: 0, sound: 'foliage',
    tiles: [57, 58, 57], category: 'flora',
  },
  [BlockId.TALL_GRASS]: {
    id: BlockId.TALL_GRASS, itemId: 'block_tall_grass', name: 'Wild Grass',
    solid: false, transparent: true, cutout: true, liquid: false, emissive: 0,
    hardness: 0.08, tool: 'any', minTier: 0, sound: 'foliage', dropItemId: 'item_seeds',
    tiles: [59, 59, 59], shape: 'cross', category: 'flora',
  },
  [BlockId.WILDFLOWER]: {
    id: BlockId.WILDFLOWER, itemId: 'block_wildflower', name: 'Sunpetal Flower',
    solid: false, transparent: true, cutout: true, liquid: false, emissive: 0,
    hardness: 0.08, tool: 'any', minTier: 0, sound: 'foliage',
    tiles: [60, 60, 60], shape: 'cross', category: 'flora',
  },
  [BlockId.MUSHROOM]: {
    id: BlockId.MUSHROOM, itemId: 'block_mushroom', name: 'Forest Mushroom',
    solid: false, transparent: true, cutout: true, liquid: false, emissive: 2,
    hardness: 0.1, tool: 'any', minTier: 0, sound: 'foliage',
    tiles: [61, 61, 61], shape: 'cross', category: 'flora',
  },
  [BlockId.GLOW_CRYSTAL]: {
    id: BlockId.GLOW_CRYSTAL, itemId: 'block_glow_crystal', name: 'Aether Glow Crystal',
    solid: false, transparent: true, cutout: true, liquid: false, emissive: 13,
    hardness: 0.9, tool: 'pickaxe', minTier: 1, sound: 'glass',
    tiles: [62, 62, 62], shape: 'cross', category: 'natural',
  },
  [BlockId.BOOKSHELF]: {
    id: BlockId.BOOKSHELF, itemId: 'block_bookshelf', name: 'Scholar Bookshelf',
    solid: true, transparent: false, cutout: false, liquid: false, emissive: 0,
    hardness: 1.3, tool: 'axe', minTier: 0, sound: 'wood',
    tiles: [34, 63, 34], category: 'building',
  },
  [BlockId.SAVANNA_GRASS]: {
    id: BlockId.SAVANNA_GRASS, itemId: 'block_savanna_grass', name: 'Savanna Turf',
    solid: true, transparent: false, cutout: false, liquid: false, emissive: 0,
    hardness: 0.7, tool: 'shovel', minTier: 0, sound: 'grass', dropItemId: 'block_dirt',
    tiles: [64, 65, 2], category: 'natural',
  },
  [BlockId.SWAMP_GRASS]: {
    id: BlockId.SWAMP_GRASS, itemId: 'block_swamp_grass', name: 'Marsh Turf',
    solid: true, transparent: false, cutout: false, liquid: false, emissive: 0,
    hardness: 0.7, tool: 'shovel', minTier: 0, sound: 'grass', dropItemId: 'block_dirt',
    tiles: [66, 67, 2], category: 'natural',
  },
  [BlockId.ACACIA_LOG]: {
    id: BlockId.ACACIA_LOG, itemId: 'block_acacia_log', name: 'Acacia Timber Log',
    solid: true, transparent: false, cutout: false, liquid: false, emissive: 0,
    hardness: 1.5, tool: 'axe', minTier: 0, sound: 'wood',
    tiles: [68, 69, 68], category: 'natural',
  },
  [BlockId.ACACIA_LEAVES]: {
    id: BlockId.ACACIA_LEAVES, itemId: 'block_acacia_leaves', name: 'Acacia Canopy',
    solid: true, transparent: true, cutout: true, liquid: false, emissive: 0,
    hardness: 0.3, tool: 'hoe', minTier: 0, sound: 'foliage', dropItemId: 'item_seeds',
    tiles: [70, 70, 70], category: 'natural',
  },
  [BlockId.WOOL_WHITE]: {
    id: BlockId.WOOL_WHITE, itemId: 'block_wool', name: 'Soft Fleece Wool',
    solid: true, transparent: false, cutout: false, liquid: false, emissive: 0,
    hardness: 0.65, tool: 'any', minTier: 0, sound: 'snow',
    tiles: [71, 71, 71], category: 'building',
  },
  [BlockId.OBSIDIAN]: {
    id: BlockId.OBSIDIAN, itemId: 'block_obsidian', name: 'Obsidian Monolith',
    solid: true, transparent: false, cutout: false, liquid: false, emissive: 2,
    hardness: 8.5, tool: 'pickaxe', minTier: 5, sound: 'stone',
    tiles: [72, 72, 72], category: 'natural',
  },
};

export const ITEM_TO_BLOCK: Record<string, BlockId> = {};
for (const def of Object.values(BLOCKS)) {
  if (def.id !== BlockId.AIR && def.id !== BlockId.DOOR_OPEN && !def.itemId.startsWith('item_')) {
    ITEM_TO_BLOCK[def.itemId] = def.id;
  }
}
