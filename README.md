# CRAFT BLOCK S&S

**Official Game Name:** CRAFT BLOCK S&S  
**Creators:** SAYOD AND SUBHON (S&S Studio)  
**Genre:** 3D Open-World Voxel Sandbox, Survival, Crafting, Building & Exploration  

---

## Key Features

- **Infinite Procedural Voxel World**: 16×96×16 chunk streaming with face culling, smooth corner ambient occlusion, 3D cave systems, and async-budgeted chunk loading/unloading.
- **14 Distinct Biomes**: Emerald Forest, Ancient Deepwood, Sunlit Plains, Golden Dunes, Frostpeak Tundra, Skyward Peaks, Verdant Jungle, Mirewood Swamp, Coral Shore, Azure Ocean, Winding River, Amber Savanna, Boreal Taiga, and Subterranean Caverns.
- **4 Complete Game Modes**:
  - **Survival**: Mine ores, craft tools & armor, farm wheat, cook food, manage health & hunger, build shelters, and battle night creatures.
  - **Creative**: Unlimited blocks & full catalog search, instant break/place, double-tap `Space` or press `F` to fly, invulnerability.
  - **Peaceful**: No hostile creatures; focus on building, farming, and exploration.
  - **Hardcore**: Tougher enemies, faster hunger drain, and permanent fate on death.
- **64+ Functional Blocks & Workstations**: Natural ores (Coal, Iron, Copper, Gold, Sapphirite, Rubellite), Building blocks (Stone Bricks, Planks, Glass, Doors, Fences, Stairs/Slabs, Lamps, Lanterns, Roof Tiles), and Stations (Crafting Workbench, Smelting Furnace, 18-Slot Storage Chest, Bed, Farmland & Wheat Crops).
- **Articulated Voxel Ecosystem**: Friendly animals (Cow, Sheep, Chicken, Pig, Rabbit, Horse — breedable with Wheat/Seeds/Berries!) and original hostile creatures (Shadow Stalker, Crag Brute, Moss Crawler, Cinder Imp).
- **Dynamic Sky, Day/Night & Weather**: Sun, Moon, Stars, drifting instanced clouds, Clear, Rain, Snow, and Thunderstorms with lightning.
- **100% Procedural Assets**: Custom Canvas Texture Atlas (`SRGBColorSpace` + `NearestFilter`), bespoke S&S SVG brand emblem, and Web Audio API sound & ambient music synthesizer.
- **Persistent World Saving**: Saves worlds, player stats, inventory, armor, discovered recipes, modified chunk deltas, and chests/furnaces/crops in IndexedDB.

---

## Controls

### PC (Mouse & Keyboard)
- **Click Game View**: Lock mouse pointer for 3D look
- **W A S D / Arrow Keys**: Move
- **Space**: Jump (Double-tap `Space` or press `F` to toggle flight in Creative)
- **Shift**: Sprint (or descend while flying)
- **Left Mouse Button (Hold)**: Mine blocks / Attack creatures
- **Right Mouse Button**: Place block / Interact (Workbench, Furnace, Chest, Door, Bed) / Till with Hoe / Plant Seeds / Feed & Breed Animals / Eat Food
- **1 - 9 / Scroll Wheel**: Select Hotbar slot
- **E**: Open / Close Inventory & Crafting
- **Q**: Drop 1 held item
- **Esc**: Pause Menu

### Mobile / Touch
- **Left Virtual Joystick**: Move
- **Right Screen Swipe**: Camera look
- **MINE / PLACE / JUMP / BAG Buttons**: Full touch gameplay

---

## Build & Run Instructions

### Prerequisites
- Node.js 20+ and npm

### Development
```bash
npm install
npm run dev
```
Open `http://localhost:3000` in your browser.

### Type Check & Production Build
```bash
npm run lint
npm run build
npm run preview
```

### Packaging as Desktop Executable or Android APK
- **Desktop (Windows/macOS/Linux via Electron or Tauri)**: Build `dist/` with `npm run build` and point your Electron `BrowserWindow` or Tauri `frontendDist` to `dist/index.html`.
- **Android APK (via Capacitor)**:
  1. Run `npm run build` to generate `dist/`.
  2. Initialize Capacitor (`npx cap init "CRAFT BLOCK S&S" com.ssstudio.craftblockss --web-dir=dist`).
  3. Add Android (`npx cap add android && npx cap sync`).
  4. Build APK in Android Studio (`./gradlew assembleRelease`).
