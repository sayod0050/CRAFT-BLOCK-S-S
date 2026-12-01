import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  GameMode,
  GameScreen,
  GameSettings,
  PlayerSaveData,
  SlotOrNull,
  WeatherType,
  WorldMetadata,
} from '../types/GameTypes';
import { BlockId, BLOCKS, ITEM_TO_BLOCK } from '../world/Blocks';
import { createProceduralAtlas, VoxelAtlasResult } from '../world/Textures';
import { WorldManager, RaycastHit } from '../world/WorldManager';
import { SkyWeatherSystem } from '../world/SkyWeather';
import { MobManager } from '../entities/MobManager';
import { SoundEngine } from '../audio/SoundEngine';
import { ITEMS } from '../systems/Items';
import { CraftingRecipe, RECIPES } from '../systems/Crafting';
import {
  createDefaultPlayerData,
  deleteWorld,
  listSavedWorlds,
  loadSettings,
  loadWorld,
  saveSettings,
  saveWorld,
} from '../storage/WorldStorage';
import { GameHUD } from '../ui/HUD';
import { InventoryModal } from '../ui/InventoryModal';
import { GameMenus } from '../ui/Menus';
import { BIOMES } from '../world/Biomes';

// Pre-allocated math helpers for zero-GC game loop
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _rayOrigin = new THREE.Vector3();
const _rayDir = new THREE.Vector3();
const _knockDir = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

const PLAYER_HALF_W = 0.3;
const PLAYER_HEIGHT = 1.74;
const PLAYER_EYE_H = 1.54;

export class GameEngine {
  private mountEl: HTMLElement;
  private uiRoot: HTMLElement;

  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private envRT: THREE.WebGLRenderTarget;

  private atlas: VoxelAtlasResult;
  private skyWeather: SkyWeatherSystem;
  private world: WorldManager | null = null;
  private mobs: MobManager;
  private sound: SoundEngine;

  private settings: GameSettings;
  private hud: GameHUD;
  private invModal: InventoryModal;
  private menus: GameMenus;

  private highlightBox: THREE.LineSegments;
  private crackBox: THREE.Mesh;
  private crackMat: THREE.MeshBasicMaterial;
  private handTorchLight: THREE.PointLight;

  // Active World & Player State
  private screen: GameScreen = 'loading';
  private activeMeta: WorldMetadata | null = null;
  private player: PlayerSaveData | null = null;
  private discoveredSet = new Set<string>();

  private playerPos = new THREE.Vector3(0.5, 40, 0.5);
  private playerVel = new THREE.Vector3();
  private onGround = false;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private fallPeakY = 0;
  private inWater = false;
  private footstepDist = 0;
  private hungerTick = 0;
  private weatherTimer = 90;
  private autoSaveTimer = 25;
  private hitstopTimer = 0;
  private shakeAmp = 0;
  private attackCooldown = 0;

  // Mining State
  private miningHit: { x: number; y: number; z: number } | null = null;
  private miningElapsed = 0;
  private miningRequired = 1;
  private miningHitSoundTimer = 0;

  // Input State
  private heldKeys = new Set<string>();
  private mouseDownLeft = false;
  private mobileMoveX = 0;
  private mobileMoveZ = 0;
  private mobileJumpHeld = false;
  private mobileBreakHeld = false;
  private lastSpaceTap = 0;
  private pointerLocked = false;

  // Loop & Timing
  private frameId = 0;
  private lastTime = performance.now();
  private elapsed = 0;
  private fpsSmooth = 60;
  private menuOrbitAngle = 0;

  constructor(mountEl: HTMLElement, uiRoot: HTMLElement) {
    this.mountEl = mountEl;
    this.uiRoot = uiRoot;
    this.settings = loadSettings();

    // Detect software WebGL (SwiftShader / llvmpipe / WARP)
    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && this.settings.graphicsQuality === 'ultra',
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.applyRendererSettings();
    this.mountEl.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(this.settings.fov, window.innerWidth / window.innerHeight, 0.1, 240);
    this.camera.rotation.order = 'YXZ';

    // Mandatory Studio PBR RoomEnvironment IBL
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmrem.dispose();

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.atlas = createProceduralAtlas(maxAniso);

    const shadowsOn = !this.isSoftwareGl && (this.settings.graphicsQuality === 'high' || this.settings.graphicsQuality === 'ultra');
    this.skyWeather = new SkyWeatherSystem(this.scene, shadowsOn);
    this.mobs = new MobManager(this.scene);
    this.sound = new SoundEngine();
    this.sound.setVolumes(this.settings.soundVolume, this.settings.musicVolume);

    // Block Target Highlight & Crack Overlay
    const edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.006, 1.006, 1.006));
    this.highlightBox = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: '#0f172a', transparent: true, opacity: 0.7 }));
    this.highlightBox.visible = false;
    this.scene.add(this.highlightBox);

    this.crackMat = new THREE.MeshBasicMaterial({
      map: this.atlas.crackTextures[0],
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    this.crackBox = new THREE.Mesh(new THREE.BoxGeometry(1.008, 1.008, 1.008), this.crackMat);
    this.crackBox.visible = false;
    this.scene.add(this.crackBox);

    // Subtle warm hand-held torch/lamp light
    this.handTorchLight = new THREE.PointLight('#ffbe6b', 0, 12, 1.6);
    this.scene.add(this.handTorchLight);

    // Initialize UI
    this.hud = new GameHUD(this.uiRoot, this.atlas.atlasCanvas, {
      onSelectSlot: (idx) => {
        if (this.player) this.player.selectedSlot = idx;
      },
      onOpenInventory: () => this.openInventory('inventory'),
      onTogglePause: () => this.togglePause(),
      onToggleMute: () => {
        this.sound.setMuted(!this.sound.isMuted());
      },
      onMobileMove: (mx, mz) => {
        this.mobileMoveX = mx;
        this.mobileMoveZ = mz;
      },
      onMobileLook: (dx, dy) => {
        if (!this.player || this.screen !== 'playing') return;
        const sens = 0.004 * this.settings.mouseSensitivity;
        const ySign = this.settings.invertY ? 1 : -1;
        this.player.yaw -= dx * sens;
        this.player.pitch = THREE.MathUtils.clamp(this.player.pitch + dy * sens * ySign, -1.52, 1.52);
      },
      onMobileJump: (down) => {
        this.mobileJumpHeld = down;
        if (down) this.jumpBufferTimer = 0.14;
      },
      onMobileBreak: (down) => {
        this.mobileBreakHeld = down;
        if (!down) this.resetMining();
      },
      onMobilePlace: () => this.handleRightClickAction(),
      onLockPointerPrompt: () => this.requestPointerLock(),
    });

    this.invModal = new InventoryModal(this.uiRoot, this.atlas.atlasCanvas, {
      getInventory: () => this.player?.inventory ?? [],
      getArmor: () => this.player?.armor ?? [null, null],
      getDiscoveredRecipes: () => this.discoveredSet,
      getGameMode: () => this.activeMeta?.gameMode ?? 'survival',
      onInventoryChanged: () => this.checkRecipeDiscoveries(),
      onDropSlotItem: (slot) => {
        if (!slot) return;
        _rayDir.set(0, 0, -1).applyEuler(this.camera.rotation).normalize();
        this.mobs.spawnDrop(
          slot.itemId,
          slot.count,
          this.playerPos.x + _rayDir.x * 1.4,
          this.playerPos.y + 1.2,
          this.playerPos.z + _rayDir.z * 1.4,
          '#fbbf24'
        );
      },
      onCraftRecipe: (recipe, times) => this.craftRecipe(recipe, times),
      onClose: () => {
        this.screen = 'playing';
        this.hud.setVisible(true);
        this.requestPointerLock();
      },
    });

    this.menus = new GameMenus(this.uiRoot, this.settings, {
      onContinue: async () => {
        const list = await listSavedWorlds();
        if (list.length > 0) await this.loadAndPlayWorld(list[0].id);
        else this.menus.setScreen('create_world');
      },
      onCreateWorld: (name, seed, mode) => this.createAndPlayWorld(name, seed, mode),
      onLoadWorld: (id) => this.loadAndPlayWorld(id),
      onDeleteWorld: async (id) => {
        await deleteWorld(id);
      },
      onGetWorlds: () => listSavedWorlds(),
      onSettingsChange: (s) => this.applyNewSettings(s),
      onResume: () => this.resumeGame(),
      onSaveWorld: () => this.saveCurrentWorld(true),
      onExitToMenu: () => this.exitToMainMenu(),
      onRespawn: () => this.respawnPlayer(),
      onPlayClickSound: () => this.sound.playUiClick(),
    });

    this.bindEvents();
    this.bootShowcaseAndStartLoop();
  }

  private async bootShowcaseAndStartLoop() {
    this.menus.setLoading(0.15, 'Generating Procedural Voxel Showcase...');
    await new Promise((r) => setTimeout(r, 40));

    this.loadMenuShowcaseWorld();
    this.menus.setLoading(0.95, 'Compiling Shaders...');
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
    this.menus.setLoading(1.0, 'Ready');
    await new Promise((r) => setTimeout(r, 150));

    this.screen = 'main_menu';
    this.menus.setScreen('main_menu');
    this.startLoop();
  }

  private loadMenuShowcaseWorld() {
    this.clearActiveWorld();
    const w = new WorldManager(202607, this.atlas.atlasTexture);
    w.setShadowsEnabled(!this.isSoftwareGl && (this.settings.graphicsQuality === 'high' || this.settings.graphicsQuality === 'ultra'));
    w.generateInitialArea(0, 0, 3);
    this.world = w;
    this.scene.add(w.rootGroup);
  }

  private clearActiveWorld() {
    if (this.world) {
      this.scene.remove(this.world.rootGroup);
      this.world.dispose();
      this.world = null;
    }
    this.mobs.dispose();
    this.mobs = new MobManager(this.scene);
    this.highlightBox.visible = false;
    this.crackBox.visible = false;
  }

  private async createAndPlayWorld(name: string, seed: number, mode: GameMode) {
    this.screen = 'loading';
    this.menus.setScreen('loading');
    this.menus.setLoading(0.1, `Generating "${name}" (Seed ${seed})...`);
    await new Promise((r) => setTimeout(r, 30));

    this.clearActiveWorld();
    const world = new WorldManager(seed, this.atlas.atlasTexture);
    world.setShadowsEnabled(!this.isSoftwareGl && (this.settings.graphicsQuality === 'high' || this.settings.graphicsQuality === 'ultra'));
    world.generateInitialArea(0, 0, Math.min(this.settings.renderDistance, 3), (p) => {
      this.menus.setLoading(0.1 + p * 0.85, 'Building Voxel Terrain & Biomes...');
    });

    const spawnY = world.getSurfaceHeightAt(0, 0);
    const meta: WorldMetadata = {
      id: `world_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      name,
      seed,
      gameMode: mode,
      createdAt: Date.now(),
      lastPlayed: Date.now(),
      playTimeSeconds: 0,
      dayCount: 1,
    };
    const player = createDefaultPlayerData(mode, spawnY);

    await saveWorld({
      meta,
      player,
      deltas: world.exportDeltas(),
      tileEntities: world.exportTileEntities(),
    });

    this.enterWorld(world, meta, player);
  }

  private async loadAndPlayWorld(worldId: string) {
    this.screen = 'loading';
    this.menus.setScreen('loading');
    this.menus.setLoading(0.1, 'Loading Saved World...');
    await new Promise((r) => setTimeout(r, 30));

    const payload = await loadWorld(worldId);
    if (!payload) {
      this.screen = 'main_menu';
      this.menus.setScreen('main_menu');
      return;
    }

    this.clearActiveWorld();
    const world = new WorldManager(
      payload.meta.seed,
      this.atlas.atlasTexture,
      payload.deltas,
      payload.tileEntities
    );
    world.setShadowsEnabled(!this.isSoftwareGl && (this.settings.graphicsQuality === 'high' || this.settings.graphicsQuality === 'ultra'));
    world.generateInitialArea(
      payload.player.position[0],
      payload.player.position[2],
      Math.min(this.settings.renderDistance, 3),
      (p) => this.menus.setLoading(0.1 + p * 0.85, 'Restoring Modified Chunks...')
    );

    this.enterWorld(world, payload.meta, payload.player);
  }

  private enterWorld(world: WorldManager, meta: WorldMetadata, player: PlayerSaveData) {
    this.world = world;
    this.scene.add(world.rootGroup);
    this.activeMeta = meta;
    this.player = player;
    this.discoveredSet = new Set(player.discoveredRecipes || []);
    this.playerPos.set(player.position[0], player.position[1], player.position[2]);
    this.playerVel.set(0, 0, 0);
    this.fallPeakY = this.playerPos.y;
    this.onGround = false;

    this.sound.ensureStarted();
    this.screen = 'playing';
    this.menus.setScreen('playing');
    this.hud.setVisible(true);
    this.hud.showToast(`Welcome to ${meta.name}! (${meta.gameMode.toUpperCase()})`);
    this.requestPointerLock();
  }

  private async saveCurrentWorld(showToast = false) {
    if (!this.world || !this.activeMeta || !this.player) return;
    this.player.position = [this.playerPos.x, this.playerPos.y, this.playerPos.z];
    this.player.discoveredRecipes = Array.from(this.discoveredSet);
    this.activeMeta.lastPlayed = Date.now();
    this.activeMeta.dayCount = this.player.dayCount;

    await saveWorld({
      meta: this.activeMeta,
      player: this.player,
      deltas: this.world.exportDeltas(),
      tileEntities: this.world.exportTileEntities(),
    });
    if (showToast) this.hud.showToast('World Saved');
  }

  private async exitToMainMenu() {
    await this.saveCurrentWorld(false);
    this.invModal.backdrop.style.display = 'none';
    this.hud.setVisible(false);
    this.activeMeta = null;
    this.player = null;
    if (document.pointerLockElement) document.exitPointerLock?.();
    this.loadMenuShowcaseWorld();
    this.screen = 'main_menu';
    this.menus.setScreen('main_menu');
  }

  private applyRendererSettings() {
    const perfMult = this.settings.performanceMode ? 1 : 2;
    const dpr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, perfMult);
    this.renderer.setPixelRatio(dpr);
    const shadowsOn = !this.isSoftwareGl && (this.settings.graphicsQuality === 'high' || this.settings.graphicsQuality === 'ultra');
    this.renderer.shadowMap.enabled = shadowsOn;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }

  private applyNewSettings(s: GameSettings) {
    this.settings = s;
    saveSettings(s);
    this.applyRendererSettings();
    this.camera.fov = s.fov;
    this.camera.updateProjectionMatrix();
    this.sound.setVolumes(s.soundVolume, s.musicVolume);
    const shadowsOn = !this.isSoftwareGl && (s.graphicsQuality === 'high' || s.graphicsQuality === 'ultra');
    const mapSz = s.graphicsQuality === 'ultra' ? 2048 : 1024;
    this.skyWeather.setShadowQuality(shadowsOn, mapSz);
    this.world?.setShadowsEnabled(shadowsOn);
  }

  private requestPointerLock() {
    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    if (isTouch && this.settings.mobileControls !== 'off') return;
    if (this.screen === 'playing' && document.pointerLockElement !== this.renderer.domElement) {
      this.renderer.domElement.requestPointerLock?.();
    }
  }

  private openInventory(mode: 'inventory' | 'crafting_table' | 'furnace' | 'chest', teKey?: string) {
    if (!this.player || !this.world) return;
    this.screen = mode;
    if (document.pointerLockElement) document.exitPointerLock?.();
    this.heldKeys.clear();
    this.mouseDownLeft = false;
    this.resetMining();
    const te = teKey ? this.world.tileEntities.get(teKey) ?? null : null;
    this.invModal.open(mode, te);
  }

  private togglePause() {
    if (this.screen === 'playing') {
      this.screen = 'paused';
      this.heldKeys.clear();
      this.mouseDownLeft = false;
      this.resetMining();
      if (document.pointerLockElement) document.exitPointerLock?.();
      this.menus.setScreen('paused');
    } else if (this.screen === 'paused') {
      this.resumeGame();
    }
  }

  private resumeGame() {
    this.screen = 'playing';
    this.menus.setScreen('playing');
    this.requestPointerLock();
  }

  private respawnPlayer() {
    if (!this.player || !this.world) return;
    const sp = this.player.spawnPoint;
    const sy = Math.max(sp[1], this.world.getSurfaceHeightAt(Math.floor(sp[0]), Math.floor(sp[2])));
    this.playerPos.set(sp[0], sy + 0.2, sp[2]);
    this.playerVel.set(0, 0, 0);
    this.player.health = this.player.maxHealth;
    this.player.hunger = this.player.maxHunger;
    this.fallPeakY = this.playerPos.y;
    this.screen = 'playing';
    this.menus.setScreen('playing');
    this.requestPointerLock();
  }

  private bindEvents() {
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    window.addEventListener('blur', () => {
      this.heldKeys.clear();
      this.mouseDownLeft = false;
      this.resetMining();
    });

    window.addEventListener('beforeunload', () => {
      this.saveCurrentWorld(false);
    });

    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    });

    window.addEventListener('mousemove', (e) => {
      if (!this.pointerLocked || this.screen !== 'playing' || !this.player) return;
      const sens = 0.0022 * this.settings.mouseSensitivity;
      const ySign = this.settings.invertY ? 1 : -1;
      this.player.yaw -= e.movementX * sens;
      this.player.pitch = THREE.MathUtils.clamp(this.player.pitch + e.movementY * sens * ySign, -1.52, 1.52);
    });

    this.renderer.domElement.addEventListener('mousedown', (e) => {
      if (this.screen !== 'playing') return;
      this.sound.ensureStarted();
      if (!this.pointerLocked) {
        this.requestPointerLock();
        return;
      }
      if (e.button === 0) {
        this.mouseDownLeft = true;
        this.tryAttackMob();
      } else if (e.button === 2) {
        this.handleRightClickAction();
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) {
        this.mouseDownLeft = false;
        this.resetMining();
      }
    });

    this.renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());

    window.addEventListener(
      'wheel',
      (e) => {
        if (this.screen !== 'playing' || !this.player) return;
        const dir = e.deltaY > 0 ? 1 : -1;
        this.player.selectedSlot = (this.player.selectedSlot + dir + 9) % 9;
      },
      { passive: true }
    );

    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape') {
        if (this.invModal.isOpen()) {
          this.invModal.close();
          return;
        }
        if (this.screen === 'playing' || this.screen === 'paused') {
          this.togglePause();
          return;
        }
      }

      if (e.code === 'KeyE') {
        if (this.screen === 'playing') {
          this.openInventory('inventory');
          return;
        } else if (this.invModal.isOpen()) {
          this.invModal.close();
          return;
        }
      }

      if (this.screen !== 'playing' || !this.player) return;

      this.heldKeys.add(e.code);

      if (e.code >= 'Digit1' && e.code <= 'Digit9') {
        this.player.selectedSlot = Number(e.code.slice(5)) - 1;
      }

      if (e.code === 'KeyQ') {
        const idx = this.player.selectedSlot;
        const slot = this.player.inventory[idx];
        if (slot) {
          _rayDir.set(0, 0, -1).applyEuler(this.camera.rotation).normalize();
          this.mobs.spawnDrop(
            slot.itemId,
            1,
            this.playerPos.x + _rayDir.x * 1.4,
            this.playerPos.y + 1.2,
            this.playerPos.z + _rayDir.z * 1.4,
            '#fbbf24'
          );
          slot.count--;
          if (slot.count <= 0) this.player.inventory[idx] = null;
        }
      }

      if (e.code === 'Space') {
        this.jumpBufferTimer = 0.14;
        const now = performance.now();
        if (this.activeMeta?.gameMode === 'creative' && now - this.lastSpaceTap < 280) {
          this.player.flying = !this.player.flying;
          this.playerVel.y = 0;
          this.hud.showToast(this.player.flying ? 'Flight Enabled' : 'Flight Disabled');
        }
        this.lastSpaceTap = now;
      }

      if (e.code === 'KeyF' && this.activeMeta?.gameMode === 'creative') {
        this.player.flying = !this.player.flying;
        this.playerVel.y = 0;
        this.hud.showToast(this.player.flying ? 'Flight Enabled' : 'Flight Disabled');
      }
    });

    window.addEventListener('keyup', (e) => {
      this.heldKeys.delete(e.code);
    });
  }

  private getCurrentRaycast(maxDist = 5.5): RaycastHit | null {
    if (!this.world) return null;
    _rayOrigin.copy(this.camera.position);
    _rayDir.set(0, 0, -1).applyEuler(this.camera.rotation).normalize();
    return this.world.raycast(_rayOrigin, _rayDir, maxDist);
  }

  private tryAttackMob(): boolean {
    if (!this.player || this.attackCooldown > 0) return false;
    _rayOrigin.copy(this.camera.position);
    _rayDir.set(0, 0, -1).applyEuler(this.camera.rotation).normalize();
    const mob = this.mobs.raycastMob(_rayOrigin, _rayDir, 4.0);
    if (!mob) return false;

    const held = this.player.inventory[this.player.selectedSlot];
    const heldDef = held ? ITEMS[held.itemId] : undefined;
    const dmg = heldDef?.attackDamage ?? 2;

    _knockDir.subVectors(mob.pos, this.playerPos).setY(0).normalize();
    const res = this.mobs.damageMob(mob, dmg, _knockDir);
    this.sound.playHurt();
    this.shakeAmp = 0.04;
    this.attackCooldown = 0.28;

    if (held && held.durability !== undefined && this.activeMeta?.gameMode !== 'creative') {
      held.durability--;
      if (held.durability <= 0) {
        this.player.inventory[this.player.selectedSlot] = null;
        this.hud.showToast(`${heldDef?.name} broke!`, '#f87171');
      }
    }

    if (res.killed) {
      this.hitstopTimer = 0.045;
      this.player.creaturesDefeated++;
      for (const drop of res.drops) {
        this.mobs.spawnDrop(drop.itemId, drop.count, mob.pos.x, mob.pos.y + 0.6, mob.pos.z, drop.color);
      }
    }
    return true;
  }

  private handleRightClickAction() {
    if (!this.player || !this.world) return;
    const held = this.player.inventory[this.player.selectedSlot];
    const heldDef = held ? ITEMS[held.itemId] : undefined;

    // 1. Check Mob interaction (Feed / Breed friendly animals)
    _rayOrigin.copy(this.camera.position);
    _rayDir.set(0, 0, -1).applyEuler(this.camera.rotation).normalize();
    const mob = this.mobs.raycastMob(_rayOrigin, _rayDir, 4.0);
    if (
      mob &&
      !mob.hostile &&
      held &&
      (held.itemId === 'item_wheat' || held.itemId === 'item_seeds' || held.itemId === 'item_berries')
    ) {
      if (this.mobs.tryFeedOrBreed(mob)) {
        this.sound.playAnimalCall(mob.kind);
        if (this.activeMeta?.gameMode !== 'creative') {
          held.count--;
          if (held.count <= 0) this.player.inventory[this.player.selectedSlot] = null;
        }
        return;
      }
    }

    // 2. Raycast Block interaction
    const hit = this.getCurrentRaycast(5.5);
    if (hit) {
      const targetDef = BLOCKS[hit.blockId];
      if (targetDef.interactable) {
        if (targetDef.interactable === 'crafting') {
          this.openInventory('crafting_table');
          return;
        }
        if (targetDef.interactable === 'furnace') {
          this.openInventory('furnace', `${hit.wx},${hit.wy},${hit.wz}`);
          return;
        }
        if (targetDef.interactable === 'chest') {
          this.openInventory('chest', `${hit.wx},${hit.wy},${hit.wz}`);
          return;
        }
        if (targetDef.interactable === 'door') {
          const next = hit.blockId === BlockId.DOOR_CLOSED ? BlockId.DOOR_OPEN : BlockId.DOOR_CLOSED;
          this.world.setBlock(hit.wx, hit.wy, hit.wz, next);
          this.sound.playBlockPlace('wood');
          return;
        }
        if (targetDef.interactable === 'bed') {
          this.player.spawnPoint = [hit.wx + 0.5, hit.wy + 1.1, hit.wz + 0.5];
          const isNight = this.player.timeOfDay < 0.24 || this.player.timeOfDay > 0.74;
          if (isNight) {
            this.player.timeOfDay = 0.28;
            this.player.dayCount++;
            this.hud.showToast(`Slept until Dawn — Day ${this.player.dayCount} (Spawn Set)`);
          } else {
            this.hud.showToast('Respawn Point Set at Bed');
          }
          return;
        }
      }

      // Hoe tilling
      if (heldDef?.toolCategory === 'hoe' && (hit.blockId === BlockId.GRASS || hit.blockId === BlockId.DIRT)) {
        this.world.setBlock(hit.wx, hit.wy, hit.wz, BlockId.FARMLAND);
        this.sound.playBlockPlace('dirt');
        return;
      }

      // Planting Seeds on Farmland
      if (held?.itemId === 'item_seeds' && hit.blockId === BlockId.FARMLAND && this.world.getBlock(hit.wx, hit.wy + 1, hit.wz) === BlockId.AIR) {
        this.world.setBlock(hit.wx, hit.wy + 1, hit.wz, BlockId.WHEAT_0);
        this.sound.playBlockPlace('foliage');
        if (this.activeMeta?.gameMode !== 'creative') {
          held.count--;
          if (held.count <= 0) this.player.inventory[this.player.selectedSlot] = null;
        }
        return;
      }

      // Placing a Block
      if (held && ITEM_TO_BLOCK[held.itemId] !== undefined) {
        const px = hit.wx + hit.nx;
        const py = hit.wy + hit.ny;
        const pz = hit.wz + hit.nz;
        const blockToPlace = ITEM_TO_BLOCK[held.itemId];

        // Prevent trapping self inside solid placed block
        if (BLOCKS[blockToPlace].solid && this.aabbIntersectsBlock(this.playerPos, px, py, pz)) {
          return;
        }
        const existing = this.world.getBlock(px, py, pz);
        if (existing === BlockId.AIR || BLOCKS[existing].liquid || existing === BlockId.TALL_GRASS) {
          this.world.setBlock(px, py, pz, blockToPlace);
          this.sound.playBlockPlace(BLOCKS[blockToPlace].sound);
          this.player.blocksPlaced++;
          if (this.activeMeta?.gameMode !== 'creative') {
            held.count--;
            if (held.count <= 0) this.player.inventory[this.player.selectedSlot] = null;
          }
          return;
        }
      }
    }

    // 3. Eat Food if holding food and hungry/injured
    if (held && heldDef?.category === 'food') {
      if (this.player.hunger < this.player.maxHunger || this.player.health < this.player.maxHealth) {
        this.player.hunger = Math.min(this.player.maxHunger, this.player.hunger + (heldDef.hungerRestore ?? 2));
        this.player.health = Math.min(this.player.maxHealth, this.player.health + (heldDef.healthRestore ?? 0));
        this.sound.playEat();
        held.count--;
        if (held.count <= 0) this.player.inventory[this.player.selectedSlot] = null;
      }
    }
  }

  private resetMining() {
    this.miningHit = null;
    this.miningElapsed = 0;
    this.crackBox.visible = false;
  }

  private updateMining(dt: number, hit: RaycastHit | null) {
    const breaking = this.mouseDownLeft || this.mobileBreakHeld;
    if (!breaking || !hit || !this.player || !this.world) {
      this.resetMining();
      return;
    }

    const def = BLOCKS[hit.blockId];
    if (def.hardness === Infinity && this.activeMeta?.gameMode !== 'creative') {
      this.resetMining();
      return;
    }

    if (
      !this.miningHit ||
      this.miningHit.x !== hit.wx ||
      this.miningHit.y !== hit.wy ||
      this.miningHit.z !== hit.wz
    ) {
      this.miningHit = { x: hit.wx, y: hit.wy, z: hit.wz };
      this.miningElapsed = 0;
      const held = this.player.inventory[this.player.selectedSlot];
      const heldDef = held ? ITEMS[held.itemId] : undefined;
      let speed = 1.0;
      if (heldDef?.toolCategory === def.tool) {
        speed = heldDef.miningSpeed ?? 1.5;
      } else if (def.minTier > 0 && heldDef?.toolCategory !== 'pickaxe') {
        speed = 0.35; // wrong tool penalty on stone/ores
      }
      this.miningRequired = this.activeMeta?.gameMode === 'creative' ? 0.04 : Math.max(0.08, def.hardness / speed);
    }

    this.miningElapsed += dt;
    this.miningHitSoundTimer -= dt;
    if (this.miningHitSoundTimer <= 0) {
      this.miningHitSoundTimer = 0.24;
      this.sound.playBlockHit(def.sound);
    }

    const progress = Math.min(1, this.miningElapsed / this.miningRequired);
    const stage = Math.min(4, Math.floor(progress * 5));
    this.crackMat.map = this.atlas.crackTextures[stage];
    this.crackMat.needsUpdate = true;
    this.crackBox.position.set(hit.wx + 0.5, hit.wy + 0.5, hit.wz + 0.5);
    this.crackBox.visible = true;

    if (this.miningElapsed >= this.miningRequired) {
      // Break block!
      this.world.setBlock(hit.wx, hit.wy, hit.wz, BlockId.AIR);
      this.sound.playBlockBreak(def.sound);
      this.player.blocksBroken++;
      this.shakeAmp = 0.025;

      const pColor =
        def.category === 'flora' ? '#4ade80' :
        def.sound === 'stone' ? '#94a3b8' :
        def.sound === 'wood' ? '#a16207' :
        def.sound === 'sand' ? '#e6d298' : '#7a5233';
      this.mobs.spawnBlockParticles(hit.wx, hit.wy, hit.wz, pColor, 10);

      // Drop item if Survival/Peaceful/Hardcore and tool tier is high enough
      if (this.activeMeta?.gameMode !== 'creative') {
        const held = this.player.inventory[this.player.selectedSlot];
        const heldDef = held ? ITEMS[held.itemId] : undefined;
        const toolTier = heldDef?.toolCategory === def.tool ? (heldDef.toolTier ?? 0) : 0;
        if (toolTier >= def.minTier || def.minTier === 0) {
          const dropId = def.dropItemId ?? def.itemId;
          const dropCount = def.dropCount ?? 1;
          this.mobs.spawnDrop(dropId, dropCount, hit.wx + 0.5, hit.wy + 0.45, hit.wz + 0.5, pColor);
        }
        if (held && held.durability !== undefined) {
          held.durability--;
          if (held.durability <= 0) {
            this.player.inventory[this.player.selectedSlot] = null;
            this.hud.showToast(`${heldDef?.name} broke!`, '#f87171');
          }
        }
      }

      this.resetMining();
    }
  }

  private addItemToInventory(itemId: string, count: number): boolean {
    if (!this.player) return false;
    const def = ITEMS[itemId];
    const maxStack = def?.stackSize ?? 64;
    let remaining = count;

    // 1. Stack onto existing slots
    for (let i = 0; i < 36 && remaining > 0; i++) {
      const s = this.player.inventory[i];
      if (s && s.itemId === itemId && s.count < maxStack) {
        const add = Math.min(remaining, maxStack - s.count);
        s.count += add;
        remaining -= add;
      }
    }
    // 2. Fill empty slots
    for (let i = 0; i < 36 && remaining > 0; i++) {
      if (!this.player.inventory[i]) {
        const add = Math.min(remaining, maxStack);
        this.player.inventory[i] = {
          itemId,
          count: add,
          durability: def?.maxDurability,
          maxDurability: def?.maxDurability,
        };
        remaining -= add;
      }
    }

    if (remaining < count) {
      this.sound.playPickup();
      this.checkRecipeDiscoveries();
      return true;
    }
    return false;
  }

  private checkRecipeDiscoveries() {
    if (!this.player) return;
    const ownedIds = new Set<string>();
    for (const s of this.player.inventory) {
      if (s) ownedIds.add(s.itemId);
    }
    for (const r of RECIPES) {
      if (this.discoveredSet.has(r.id)) continue;
      if (r.ingredients.some((ing) => ownedIds.has(ing.itemId))) {
        this.discoveredSet.add(r.id);
        const outName = ITEMS[r.outputItemId]?.name ?? r.outputItemId;
        this.hud.showToast(`Recipe Discovered: ${outName}`, '#fbbf24');
      }
    }
  }

  private craftRecipe(recipe: CraftingRecipe, times: number): boolean {
    if (!this.player) return false;
    const isCreative = this.activeMeta?.gameMode === 'creative';
    let craftedAny = false;

    for (let t = 0; t < times; t++) {
      if (!isCreative) {
        const hasAll = recipe.ingredients.every((ing) => {
          let total = 0;
          for (const s of this.player!.inventory) if (s && s.itemId === ing.itemId) total += s.count;
          return total >= ing.count;
        });
        if (!hasAll) break;

        for (const ing of recipe.ingredients) {
          let rem = ing.count;
          for (let i = 0; i < 36 && rem > 0; i++) {
            const s = this.player.inventory[i];
            if (s && s.itemId === ing.itemId) {
              const take = Math.min(rem, s.count);
              s.count -= take;
              rem -= take;
              if (s.count <= 0) this.player.inventory[i] = null;
            }
          }
        }
      }

      this.addItemToInventory(recipe.outputItemId, recipe.outputCount);
      craftedAny = true;
    }

    if (craftedAny) {
      this.sound.playCraft();
    }
    return craftedAny;
  }

  private getArmorDefense(): number {
    if (!this.player) return 0;
    let total = 0;
    for (const a of this.player.armor) {
      if (a) total += ITEMS[a.itemId]?.armorDefense ?? 0;
    }
    return Math.min(0.75, total);
  }

  private applyPlayerDamage(rawAmount: number, reason: string) {
    if (!this.player || !this.activeMeta) return;
    if (this.activeMeta.gameMode === 'creative' || this.player.invulnerable) return;

    const def = this.getArmorDefense();
    const dmg = Math.max(0.5, rawAmount * (1 - def));
    this.player.health = Math.max(0, this.player.health - dmg);
    this.sound.playHurt();
    this.hud.triggerHurtFlash();
    this.shakeAmp = 0.08;

    if (this.player.health <= 0) {
      this.screen = 'dead';
      this.heldKeys.clear();
      this.mouseDownLeft = false;
      this.hud.setVisible(false);
      if (document.pointerLockElement) document.exitPointerLock?.();
      this.hud.showToast(reason, '#ef4444');
      this.menus.setScreen('dead', {
        gameMode: this.activeMeta.gameMode,
        stats: {
          days: this.player.dayCount,
          broken: this.player.blocksBroken,
          placed: this.player.blocksPlaced,
          mobs: this.player.creaturesDefeated,
        },
      });
    }
  }

  private aabbIntersectsBlock(pos: THREE.Vector3, bx: number, by: number, bz: number): boolean {
    const pMinX = pos.x - PLAYER_HALF_W;
    const pMaxX = pos.x + PLAYER_HALF_W;
    const pMinY = pos.y;
    const pMaxY = pos.y + PLAYER_HEIGHT;
    const pMinZ = pos.z - PLAYER_HALF_W;
    const pMaxZ = pos.z + PLAYER_HALF_W;

    return (
      pMaxX > bx && pMinX < bx + 1 &&
      pMaxY > by && pMinY < by + 1 &&
      pMaxZ > bz && pMinZ < bz + 1
    );
  }

  private collidesAt(pos: THREE.Vector3): boolean {
    if (!this.world) return false;
    const minX = Math.floor(pos.x - PLAYER_HALF_W);
    const maxX = Math.floor(pos.x + PLAYER_HALF_W);
    const minY = Math.floor(pos.y);
    const maxY = Math.floor(pos.y + PLAYER_HEIGHT);
    const minZ = Math.floor(pos.z - PLAYER_HALF_W);
    const maxZ = Math.floor(pos.z + PLAYER_HALF_W);

    for (let y = minY; y <= maxY; y++) {
      for (let z = minZ; z <= maxZ; z++) {
        for (let x = minX; x <= maxX; x++) {
          const b = this.world.getBlock(x, y, z);
          if (BLOCKS[b].solid) return true;
        }
      }
    }
    return false;
  }

  private updatePlayerPhysics(dt: number) {
    if (!this.player || !this.world || !this.activeMeta) return;

    const headBlock = this.world.getBlock(
      Math.floor(this.playerPos.x),
      Math.floor(this.playerPos.y + PLAYER_EYE_H),
      Math.floor(this.playerPos.z)
    );
    const feetBlock = this.world.getBlock(
      Math.floor(this.playerPos.x),
      Math.floor(this.playerPos.y + 0.2),
      Math.floor(this.playerPos.z)
    );
    const wasInWater = this.inWater;
    this.inWater = feetBlock === BlockId.WATER || headBlock === BlockId.WATER;
    if (!wasInWater && this.inWater) this.sound.playSplash();

    if (feetBlock === BlockId.LAVA) {
      this.applyPlayerDamage(4 * dt, 'Melted in Lava');
    }

    // Horizontal Movement Vectors
    _forward.set(-Math.sin(this.player.yaw), 0, -Math.cos(this.player.yaw)).normalize();
    _right.crossVectors(_forward, _up).normalize();

    let moveF = (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp') ? 1 : 0) -
      (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown') ? 1 : 0) + this.mobileMoveZ;
    let moveR = (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight') ? 1 : 0) -
      (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft') ? 1 : 0) + this.mobileMoveX;

    const mag = Math.hypot(moveF, moveR);
    if (mag > 1) {
      moveF /= mag;
      moveR /= mag;
    }

    const sprinting = this.heldKeys.has('ShiftLeft') || this.heldKeys.has('ShiftRight');
    const baseSpeed = this.player.flying ? 11.5 : sprinting && !this.inWater ? 7.2 : this.inWater ? 3.2 : 4.7;

    const targetVx = (_forward.x * moveF + _right.x * moveR) * baseSpeed;
    const targetVz = (_forward.z * moveF + _right.z * moveR) * baseSpeed;
    const accel = this.onGround || this.player.flying ? 18 : 7;
    const blend = 1 - Math.exp(-accel * dt);
    this.playerVel.x = THREE.MathUtils.lerp(this.playerVel.x, targetVx, blend);
    this.playerVel.z = THREE.MathUtils.lerp(this.playerVel.z, targetVz, blend);

    // Vertical Movement
    if (this.coyoteTimer > 0) this.coyoteTimer -= dt;
    if (this.jumpBufferTimer > 0) this.jumpBufferTimer -= dt;

    const jumpHeld = this.heldKeys.has('Space') || this.mobileJumpHeld;

    if (this.player.flying) {
      const targetVy = (jumpHeld ? 8.5 : 0) - (sprinting ? 8.5 : 0);
      this.playerVel.y = THREE.MathUtils.lerp(this.playerVel.y, targetVy, 1 - Math.exp(-12 * dt));
      this.fallPeakY = this.playerPos.y;
    } else if (this.inWater) {
      this.playerVel.y -= 6.5 * dt;
      if (jumpHeld) this.playerVel.y = Math.min(4.6, this.playerVel.y + 18 * dt);
      this.playerVel.y = THREE.MathUtils.clamp(this.playerVel.y, -4.5, 4.6);
      this.fallPeakY = this.playerPos.y;
    } else {
      this.playerVel.y -= 24.0 * dt;
      if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
        this.playerVel.y = 8.4;
        this.onGround = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.sound.playJump();
      }
      if (this.playerVel.y > 0) this.fallPeakY = Math.max(this.fallPeakY, this.playerPos.y);
    }

    // Resolve X, Y, Z separately against voxel AABBs
    const testPos = this.playerPos.clone();

    testPos.x += this.playerVel.x * dt;
    if (this.collidesAt(testPos)) {
      testPos.x = this.playerPos.x;
      this.playerVel.x = 0;
    }

    testPos.z += this.playerVel.z * dt;
    if (this.collidesAt(testPos)) {
      testPos.z = this.playerPos.z;
      this.playerVel.z = 0;
    }

    const prevOnGround = this.onGround;
    testPos.y += this.playerVel.y * dt;
    if (this.collidesAt(testPos)) {
      if (this.playerVel.y < 0) {
        this.onGround = true;
        this.coyoteTimer = 0.1;
        const fallDist = this.fallPeakY - testPos.y;
        if (!prevOnGround && fallDist > 4.2 && !this.inWater && !this.player.flying) {
          this.applyPlayerDamage(Math.floor((fallDist - 3.5) * 1.6), 'Fell from high ground');
        }
        this.fallPeakY = testPos.y;
        testPos.y = Math.floor(testPos.y) + 1.001;
      }
      this.playerVel.y = 0;
    } else {
      this.onGround = false;
    }

    this.playerPos.copy(testPos);

    // Footstep Audio
    const horizSpeed = Math.hypot(this.playerVel.x, this.playerVel.z);
    if (this.onGround && horizSpeed > 0.6 && !this.player.flying) {
      this.footstepDist += horizSpeed * dt;
      if (this.footstepDist >= 1.85) {
        this.footstepDist = 0;
        const under = this.world.getBlock(Math.floor(this.playerPos.x), Math.floor(this.playerPos.y - 0.15), Math.floor(this.playerPos.z));
        this.sound.playFootstep(BLOCKS[under]?.sound ?? 'grass');
      }
    }

    // Survival Hunger & Regeneration
    if (this.activeMeta.gameMode !== 'creative') {
      this.hungerTick += dt;
      const drainRate = this.activeMeta.gameMode === 'hardcore' ? 14 : 22;
      if (this.hungerTick >= drainRate) {
        this.hungerTick = 0;
        if (this.activeMeta.gameMode === 'peaceful') {
          this.player.hunger = Math.min(this.player.maxHunger, this.player.hunger + 1);
          this.player.health = Math.min(this.player.maxHealth, this.player.health + 1);
        } else {
          if (horizSpeed > 5.5) this.player.hunger = Math.max(0, this.player.hunger - 1);
          else if (Math.random() > 0.5) this.player.hunger = Math.max(0, this.player.hunger - 1);

          if (this.player.hunger >= 14 && this.player.health < this.player.maxHealth) {
            this.player.health = Math.min(this.player.maxHealth, this.player.health + 1);
          } else if (this.player.hunger <= 0) {
            this.applyPlayerDamage(1, 'Starvation');
          }
        }
      }
    }

    // Camera Placement + Subtle Hand Torch Light
    if (this.shakeAmp > 0) this.shakeAmp = Math.max(0, this.shakeAmp - dt * 0.35);
    const sx = (Math.random() - 0.5) * this.shakeAmp;
    const sy = (Math.random() - 0.5) * this.shakeAmp;
    this.camera.position.set(this.playerPos.x + sx, this.playerPos.y + PLAYER_EYE_H + sy, this.playerPos.z);
    this.camera.rotation.set(this.player.pitch, this.player.yaw, 0, 'YXZ');

    const held = this.player.inventory[this.player.selectedSlot];
    const isLightItem = held && (held.itemId === 'block_torch' || held.itemId === 'block_lantern' || held.itemId === 'block_lamp');
    this.handTorchLight.position.copy(this.camera.position);
    this.handTorchLight.intensity = isLightItem ? 2.1 : 0;
  }

  private startLoop() {
    let lastFrameSent = performance.now();

    const tick = () => {
      const now = performance.now();
      const targetInterval = this.settings.targetFps > 0 ? 1000 / this.settings.targetFps : 0;
      if (!this.isSoftwareGl && targetInterval > 0 && now - lastFrameSent < targetInterval * 0.92) {
        this.frameId = requestAnimationFrame(tick);
        return;
      }
      lastFrameSent = now;

      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
      if (rawDt > 0) {
        this.fpsSmooth = THREE.MathUtils.lerp(this.fpsSmooth, 1 / rawDt, 0.1);
      }

      if (this.hitstopTimer > 0) {
        this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      } else {
        this.elapsed += dt;
        this.stepSimulation(dt);
      }

      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.afterDraw(tick);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private stepSimulation(dt: number) {
    // Menu Live Camera Showcase
    if (this.screen !== 'playing' && !this.player) {
      this.menuOrbitAngle += dt * 0.08;
      const r = 24;
      const cx = Math.cos(this.menuOrbitAngle) * r;
      const cz = Math.sin(this.menuOrbitAngle) * r;
      const ground = this.world ? this.world.getSurfaceHeightAt(Math.round(cx), Math.round(cz)) : 34;
      this.camera.position.set(cx, Math.max(46, ground + 12), cz);
      this.camera.lookAt(0, 34, 0);
      this.world?.update(dt, this.elapsed, cx, cz, 3);
      this.skyWeather.update(dt, this.elapsed, 0.42, 'clear', this.camera.position, 4, this.scene);
      return;
    }

    if (!this.world || !this.player || !this.activeMeta) return;

    // Day/Night & Weather Progression
    if (this.screen === 'playing') {
      this.activeMeta.playTimeSeconds += dt;
      this.player.timeOfDay += dt / 720; // 12-minute full day/night cycle
      if (this.player.timeOfDay >= 1) {
        this.player.timeOfDay -= 1;
        this.player.dayCount++;
        this.hud.showToast(`Dawn of Day ${this.player.dayCount}`);
      }

      const biome = this.world.getBiomeAt(Math.floor(this.playerPos.x), Math.floor(this.playerPos.z));
      this.weatherTimer -= dt;
      if (this.weatherTimer <= 0) {
        this.weatherTimer = 60 + Math.random() * 90;
        const r = Math.random();
        if (r < 0.62) this.player.weather = 'clear';
        else if (BIOMES[biome].canSnow) this.player.weather = 'snow';
        else if (r < 0.88) this.player.weather = 'rain';
        else this.player.weather = 'thunderstorm';
      }

      if (this.attackCooldown > 0) this.attackCooldown -= dt;
      this.updatePlayerPhysics(dt);

      const hit = this.getCurrentRaycast(5.5);
      if (hit) {
        this.highlightBox.position.set(hit.wx + 0.5, hit.wy + 0.5, hit.wz + 0.5);
        this.highlightBox.visible = true;
      } else {
        this.highlightBox.visible = false;
      }
      this.updateMining(dt, hit);

      this.world.update(dt, this.elapsed, this.playerPos.x, this.playerPos.z, this.settings.renderDistance);
      this.mobs.update(dt, this.world, this.playerPos, this.activeMeta.gameMode, this.player.timeOfDay, {
        onPickupItem: (itemId, count) => this.addItemToInventory(itemId, count),
        onPlayerDamaged: (amt) => this.applyPlayerDamage(amt, 'Defeated by a Night Creature'),
        onAnimalSound: (kind) => this.sound.playAnimalCall(kind),
        onHostileSound: () => this.sound.playHostileAlert(),
      });

      this.autoSaveTimer -= dt;
      if (this.autoSaveTimer <= 0) {
        this.autoSaveTimer = 30;
        this.saveCurrentWorld(false);
      }

      const headB = this.world.getBlock(
        Math.floor(this.playerPos.x),
        Math.floor(this.playerPos.y + PLAYER_EYE_H),
        Math.floor(this.playerPos.z)
      );

      this.hud.update({
        worldName: this.activeMeta.name,
        mode: this.activeMeta.gameMode,
        biome: this.playerPos.y < 24 ? 'underground_caves' : biome,
        dayCount: this.player.dayCount,
        timeOfDay: this.player.timeOfDay,
        weather: this.player.weather,
        health: this.player.health,
        maxHealth: this.player.maxHealth,
        hunger: this.player.hunger,
        maxHunger: this.player.maxHunger,
        armorDefense: this.getArmorDefense(),
        hotbar: this.player.inventory.slice(0, 9),
        selectedSlot: this.player.selectedSlot,
        miningProgress: this.miningHit ? Math.min(1, this.miningElapsed / this.miningRequired) : 0,
        underwater: headB === BlockId.WATER,
        pointerLocked: this.pointerLocked,
        settings: this.settings,
        fps: this.fpsSmooth,
        muted: this.sound.isMuted(),
        flying: this.player.flying,
      });
    }

    this.skyWeather.update(
      dt,
      this.elapsed,
      this.player.timeOfDay,
      this.player.weather,
      this.playerPos,
      this.settings.renderDistance,
      this.scene,
      () => this.sound.playThunder()
    );
  }

  dispose() {
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.world?.dispose();
    this.mobs.dispose();
    this.skyWeather.dispose();
    this.sound.dispose();
    this.envRT.dispose();
    this.atlas.atlasTexture.dispose();
    this.renderer.dispose();
  }
}
