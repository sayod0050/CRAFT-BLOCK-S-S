export interface RecipeIngredient {
  itemId: string;
  count: number;
}

export type RecipeCategory = 'basic' | 'tools' | 'building' | 'food' | 'stations' | 'equipment';

export interface CraftingRecipe {
  id: string;
  outputItemId: string;
  outputCount: number;
  ingredients: RecipeIngredient[];
  requiresTable: boolean;
  category: RecipeCategory;
  unlockByDefault?: boolean;
}

export const RECIPES: CraftingRecipe[] = [
  // Basic
  {
    id: 'planks_oak', outputItemId: 'block_oak_planks', outputCount: 4,
    ingredients: [{ itemId: 'block_oak_log', count: 1 }],
    requiresTable: false, category: 'basic', unlockByDefault: true,
  },
  {
    id: 'planks_birch', outputItemId: 'block_birch_planks', outputCount: 4,
    ingredients: [{ itemId: 'block_birch_log', count: 1 }],
    requiresTable: false, category: 'basic', unlockByDefault: true,
  },
  {
    id: 'planks_spruce', outputItemId: 'block_spruce_planks', outputCount: 4,
    ingredients: [{ itemId: 'block_spruce_log', count: 1 }],
    requiresTable: false, category: 'basic', unlockByDefault: true,
  },
  {
    id: 'planks_jungle', outputItemId: 'block_oak_planks', outputCount: 4,
    ingredients: [{ itemId: 'block_jungle_log', count: 1 }],
    requiresTable: false, category: 'basic', unlockByDefault: true,
  },
  {
    id: 'planks_acacia', outputItemId: 'block_oak_planks', outputCount: 4,
    ingredients: [{ itemId: 'block_acacia_log', count: 1 }],
    requiresTable: false, category: 'basic', unlockByDefault: true,
  },
  {
    id: 'sticks', outputItemId: 'item_stick', outputCount: 4,
    ingredients: [{ itemId: 'block_oak_planks', count: 2 }],
    requiresTable: false, category: 'basic', unlockByDefault: true,
  },
  {
    id: 'sticks_birch', outputItemId: 'item_stick', outputCount: 4,
    ingredients: [{ itemId: 'block_birch_planks', count: 2 }],
    requiresTable: false, category: 'basic', unlockByDefault: true,
  },
  {
    id: 'sticks_spruce', outputItemId: 'item_stick', outputCount: 4,
    ingredients: [{ itemId: 'block_spruce_planks', count: 2 }],
    requiresTable: false, category: 'basic', unlockByDefault: true,
  },
  {
    id: 'torch', outputItemId: 'block_torch', outputCount: 4,
    ingredients: [{ itemId: 'item_coal', count: 1 }, { itemId: 'item_stick', count: 1 }],
    requiresTable: false, category: 'basic', unlockByDefault: true,
  },

  // Stations
  {
    id: 'crafting_table', outputItemId: 'block_crafting_table', outputCount: 1,
    ingredients: [{ itemId: 'block_oak_planks', count: 4 }],
    requiresTable: false, category: 'stations', unlockByDefault: true,
  },
  {
    id: 'furnace', outputItemId: 'block_furnace', outputCount: 1,
    ingredients: [{ itemId: 'block_cobblestone', count: 8 }],
    requiresTable: true, category: 'stations', unlockByDefault: true,
  },
  {
    id: 'chest', outputItemId: 'block_chest', outputCount: 1,
    ingredients: [{ itemId: 'block_oak_planks', count: 8 }],
    requiresTable: true, category: 'stations', unlockByDefault: true,
  },
  {
    id: 'bed', outputItemId: 'block_bed', outputCount: 1,
    ingredients: [{ itemId: 'block_wool', count: 3 }, { itemId: 'block_oak_planks', count: 3 }],
    requiresTable: true, category: 'stations',
  },

  // Tools: Wood
  {
    id: 'wood_pickaxe', outputItemId: 'tool_wood_pickaxe', outputCount: 1,
    ingredients: [{ itemId: 'block_oak_planks', count: 3 }, { itemId: 'item_stick', count: 2 }],
    requiresTable: true, category: 'tools', unlockByDefault: true,
  },
  {
    id: 'wood_axe', outputItemId: 'tool_wood_axe', outputCount: 1,
    ingredients: [{ itemId: 'block_oak_planks', count: 3 }, { itemId: 'item_stick', count: 2 }],
    requiresTable: true, category: 'tools', unlockByDefault: true,
  },
  {
    id: 'wood_shovel', outputItemId: 'tool_wood_shovel', outputCount: 1,
    ingredients: [{ itemId: 'block_oak_planks', count: 1 }, { itemId: 'item_stick', count: 2 }],
    requiresTable: true, category: 'tools', unlockByDefault: true,
  },
  {
    id: 'wood_hoe', outputItemId: 'tool_wood_hoe', outputCount: 1,
    ingredients: [{ itemId: 'block_oak_planks', count: 2 }, { itemId: 'item_stick', count: 2 }],
    requiresTable: true, category: 'tools', unlockByDefault: true,
  },
  {
    id: 'wood_sword', outputItemId: 'tool_wood_sword', outputCount: 1,
    ingredients: [{ itemId: 'block_oak_planks', count: 2 }, { itemId: 'item_stick', count: 1 }],
    requiresTable: true, category: 'tools', unlockByDefault: true,
  },

  // Tools: Stone
  {
    id: 'stone_pickaxe', outputItemId: 'tool_stone_pickaxe', outputCount: 1,
    ingredients: [{ itemId: 'block_cobblestone', count: 3 }, { itemId: 'item_stick', count: 2 }],
    requiresTable: true, category: 'tools',
  },
  {
    id: 'stone_axe', outputItemId: 'tool_stone_axe', outputCount: 1,
    ingredients: [{ itemId: 'block_cobblestone', count: 3 }, { itemId: 'item_stick', count: 2 }],
    requiresTable: true, category: 'tools',
  },
  {
    id: 'stone_shovel', outputItemId: 'tool_stone_shovel', outputCount: 1,
    ingredients: [{ itemId: 'block_cobblestone', count: 1 }, { itemId: 'item_stick', count: 2 }],
    requiresTable: true, category: 'tools',
  },
  {
    id: 'stone_hoe', outputItemId: 'tool_stone_hoe', outputCount: 1,
    ingredients: [{ itemId: 'block_cobblestone', count: 2 }, { itemId: 'item_stick', count: 2 }],
    requiresTable: true, category: 'tools',
  },
  {
    id: 'stone_sword', outputItemId: 'tool_stone_sword', outputCount: 1,
    ingredients: [{ itemId: 'block_cobblestone', count: 2 }, { itemId: 'item_stick', count: 1 }],
    requiresTable: true, category: 'tools',
  },

  // Tools: Copper
  {
    id: 'copper_pickaxe', outputItemId: 'tool_copper_pickaxe', outputCount: 1,
    ingredients: [{ itemId: 'item_copper_ingot', count: 3 }, { itemId: 'item_stick', count: 2 }],
    requiresTable: true, category: 'tools',
  },
  {
    id: 'copper_axe', outputItemId: 'tool_copper_axe', outputCount: 1,
    ingredients: [{ itemId: 'item_copper_ingot', count: 3 }, { itemId: 'item_stick', count: 2 }],
    requiresTable: true, category: 'tools',
  },
  {
    id: 'copper_sword', outputItemId: 'tool_copper_sword', outputCount: 1,
    ingredients: [{ itemId: 'item_copper_ingot', count: 2 }, { itemId: 'item_stick', count: 1 }],
    requiresTable: true, category: 'tools',
  },

  // Tools: Iron
  {
    id: 'iron_pickaxe', outputItemId: 'tool_iron_pickaxe', outputCount: 1,
    ingredients: [{ itemId: 'item_iron_ingot', count: 3 }, { itemId: 'item_stick', count: 2 }],
    requiresTable: true, category: 'tools',
  },
  {
    id: 'iron_axe', outputItemId: 'tool_iron_axe', outputCount: 1,
    ingredients: [{ itemId: 'item_iron_ingot', count: 3 }, { itemId: 'item_stick', count: 2 }],
    requiresTable: true, category: 'tools',
  },
  {
    id: 'iron_shovel', outputItemId: 'tool_iron_shovel', outputCount: 1,
    ingredients: [{ itemId: 'item_iron_ingot', count: 1 }, { itemId: 'item_stick', count: 2 }],
    requiresTable: true, category: 'tools',
  },
  {
    id: 'iron_hoe', outputItemId: 'tool_iron_hoe', outputCount: 1,
    ingredients: [{ itemId: 'item_iron_ingot', count: 2 }, { itemId: 'item_stick', count: 2 }],
    requiresTable: true, category: 'tools',
  },
  {
    id: 'iron_sword', outputItemId: 'tool_iron_sword', outputCount: 1,
    ingredients: [{ itemId: 'item_iron_ingot', count: 2 }, { itemId: 'item_stick', count: 1 }],
    requiresTable: true, category: 'tools',
  },

  // Tools: Sapphirite
  {
    id: 'sapphirite_pickaxe', outputItemId: 'tool_sapphirite_pickaxe', outputCount: 1,
    ingredients: [{ itemId: 'item_sapphirite', count: 3 }, { itemId: 'item_stick', count: 2 }],
    requiresTable: true, category: 'tools',
  },
  {
    id: 'sapphirite_axe', outputItemId: 'tool_sapphirite_axe', outputCount: 1,
    ingredients: [{ itemId: 'item_sapphirite', count: 3 }, { itemId: 'item_stick', count: 2 }],
    requiresTable: true, category: 'tools',
  },
  {
    id: 'sapphirite_sword', outputItemId: 'tool_sapphirite_sword', outputCount: 1,
    ingredients: [{ itemId: 'item_sapphirite', count: 2 }, { itemId: 'item_stick', count: 1 }],
    requiresTable: true, category: 'tools',
  },

  // Armor / Equipment
  {
    id: 'copper_helmet', outputItemId: 'armor_copper_helmet', outputCount: 1,
    ingredients: [{ itemId: 'item_copper_ingot', count: 5 }],
    requiresTable: true, category: 'equipment',
  },
  {
    id: 'copper_chestplate', outputItemId: 'armor_copper_chestplate', outputCount: 1,
    ingredients: [{ itemId: 'item_copper_ingot', count: 8 }],
    requiresTable: true, category: 'equipment',
  },
  {
    id: 'iron_helmet', outputItemId: 'armor_iron_helmet', outputCount: 1,
    ingredients: [{ itemId: 'item_iron_ingot', count: 5 }],
    requiresTable: true, category: 'equipment',
  },
  {
    id: 'iron_chestplate', outputItemId: 'armor_iron_chestplate', outputCount: 1,
    ingredients: [{ itemId: 'item_iron_ingot', count: 8 }],
    requiresTable: true, category: 'equipment',
  },
  {
    id: 'sapphirite_helmet', outputItemId: 'armor_sapphirite_helmet', outputCount: 1,
    ingredients: [{ itemId: 'item_sapphirite', count: 5 }],
    requiresTable: true, category: 'equipment',
  },
  {
    id: 'sapphirite_chestplate', outputItemId: 'armor_sapphirite_chestplate', outputCount: 1,
    ingredients: [{ itemId: 'item_sapphirite', count: 8 }],
    requiresTable: true, category: 'equipment',
  },

  // Building & Decorative
  {
    id: 'stone_bricks', outputItemId: 'block_stone_bricks', outputCount: 4,
    ingredients: [{ itemId: 'block_stone', count: 4 }],
    requiresTable: true, category: 'building',
  },
  {
    id: 'door', outputItemId: 'block_door', outputCount: 2,
    ingredients: [{ itemId: 'block_oak_planks', count: 6 }],
    requiresTable: true, category: 'building',
  },
  {
    id: 'fence', outputItemId: 'block_fence', outputCount: 4,
    ingredients: [{ itemId: 'block_oak_planks', count: 4 }, { itemId: 'item_stick', count: 2 }],
    requiresTable: true, category: 'building',
  },
  {
    id: 'stairs_oak', outputItemId: 'block_stairs_oak', outputCount: 4,
    ingredients: [{ itemId: 'block_oak_planks', count: 3 }],
    requiresTable: true, category: 'building',
  },
  {
    id: 'slab_stone', outputItemId: 'block_slab_stone', outputCount: 6,
    ingredients: [{ itemId: 'block_stone_bricks', count: 3 }],
    requiresTable: true, category: 'building',
  },
  {
    id: 'wall_stone', outputItemId: 'block_wall_stone', outputCount: 6,
    ingredients: [{ itemId: 'block_cobblestone', count: 6 }],
    requiresTable: true, category: 'building',
  },
  {
    id: 'lamp', outputItemId: 'block_lamp', outputCount: 2,
    ingredients: [{ itemId: 'block_glass', count: 2 }, { itemId: 'block_torch', count: 2 }, { itemId: 'item_copper_ingot', count: 1 }],
    requiresTable: true, category: 'building',
  },
  {
    id: 'lantern', outputItemId: 'block_lantern', outputCount: 2,
    ingredients: [{ itemId: 'item_iron_ingot', count: 2 }, { itemId: 'block_torch', count: 2 }],
    requiresTable: true, category: 'building',
  },
  {
    id: 'roof_slate', outputItemId: 'block_roof_slate', outputCount: 4,
    ingredients: [{ itemId: 'block_cobblestone', count: 4 }, { itemId: 'item_coal', count: 1 }],
    requiresTable: true, category: 'building',
  },
  {
    id: 'bookshelf', outputItemId: 'block_bookshelf', outputCount: 1,
    ingredients: [{ itemId: 'block_oak_planks', count: 6 }, { itemId: 'item_leather', count: 2 }],
    requiresTable: true, category: 'building',
  },

  // Food
  {
    id: 'bread', outputItemId: 'item_bread', outputCount: 1,
    ingredients: [{ itemId: 'item_wheat', count: 3 }],
    requiresTable: false, category: 'food',
  },
  {
    id: 'golden_berry', outputItemId: 'item_golden_berry', outputCount: 1,
    ingredients: [{ itemId: 'item_berries', count: 2 }, { itemId: 'item_gold_ingot', count: 1 }],
    requiresTable: true, category: 'food',
  },
];
