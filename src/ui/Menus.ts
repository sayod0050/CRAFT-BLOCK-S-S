import { GameMode, GameScreen, GameSettings, WorldMetadata } from '../types/GameTypes';
import { createSSLogoSVG, createTitleLockupSVG } from './Logo';

export interface MenuCallbacks {
  onContinue: () => void;
  onCreateWorld: (name: string, seed: number, mode: GameMode) => void;
  onLoadWorld: (worldId: string) => void;
  onDeleteWorld: (worldId: string) => Promise<void>;
  onGetWorlds: () => Promise<WorldMetadata[]>;
  onSettingsChange: (s: GameSettings) => void;
  onResume: () => void;
  onSaveWorld: () => Promise<void>;
  onExitToMenu: () => Promise<void>;
  onRespawn: () => void;
  onPlayClickSound: () => void;
}

const MODE_INFO: Array<{ id: GameMode; title: string; color: string; rules: string }> = [
  {
    id: 'survival',
    title: 'SURVIVAL',
    color: '#34d399',
    rules: 'Gather resources, craft tools, farm crops, manage health & hunger, build shelters, and battle night creatures.',
  },
  {
    id: 'creative',
    title: 'CREATIVE',
    color: '#38bdf8',
    rules: 'Unlimited blocks & items, instant break, free flight (double-tap Space or F), no hunger, and invulnerability.',
  },
  {
    id: 'peaceful',
    title: 'PEACEFUL',
    color: '#fbbf24',
    rules: 'No hostile creatures spawn. Focus on relaxing exploration, farming, crafting, and scenic building.',
  },
  {
    id: 'hardcore',
    title: 'HARDCORE',
    color: '#f87171',
    rules: 'Tougher & faster enemies, faster hunger drain, harsher survival odds, and permanent world fate on death.',
  },
];

export class GameMenus {
  readonly root: HTMLDivElement;
  private cb: MenuCallbacks;
  private settings: GameSettings;
  private currentScreen: GameScreen = 'loading';
  private returnScreen: GameScreen = 'main_menu';

  private loadProgress = 0;
  private loadLabel = 'Initializing Voxel Engine...';

  private newWorldName = 'Aether Valley';
  private newWorldSeed = String(Math.floor(Math.random() * 899999 + 100000));
  private newWorldMode: GameMode = 'survival';

  constructor(parent: HTMLElement, settings: GameSettings, cb: MenuCallbacks) {
    this.settings = { ...settings };
    this.cb = cb;

    this.root = document.createElement('div');
    this.root.style.cssText = 'position:fixed;inset:0;z-index:25;pointer-events:none;';
    parent.appendChild(this.root);
    this.render();
  }

  setLoading(pct: number, label: string) {
    this.loadProgress = pct;
    this.loadLabel = label;
    if (this.currentScreen === 'loading') {
      const fill = this.root.querySelector('#cb-load-fill') as HTMLDivElement | null;
      const lbl = this.root.querySelector('#cb-load-lbl') as HTMLDivElement | null;
      if (fill) fill.style.width = `${Math.round(pct * 100)}%`;
      if (lbl) lbl.textContent = label;
    }
  }

  setScreen(screen: GameScreen, extra?: { gameMode?: GameMode; stats?: { days: number; broken: number; placed: number; mobs: number } }) {
    if (screen === 'settings') {
      this.returnScreen = this.currentScreen === 'paused' ? 'paused' : 'main_menu';
    }
    this.currentScreen = screen;
    this.render(extra);
  }

  getScreen(): GameScreen {
    return this.currentScreen;
  }

  private btn(label: string, cls: string, onClick: () => void): HTMLButtonElement {
    const b = document.createElement('button');
    b.className = `cb-btn ${cls}`;
    b.textContent = label;
    b.onclick = () => {
      this.cb.onPlayClickSound();
      onClick();
    };
    return b;
  }

  async render(extra?: { gameMode?: GameMode; stats?: { days: number; broken: number; placed: number; mobs: number } }) {
    this.root.innerHTML = '';
    const screen = this.currentScreen;

    if (screen === 'playing' || screen === 'inventory' || screen === 'crafting_table' || screen === 'furnace' || screen === 'chest') {
      this.root.style.pointerEvents = 'none';
      return;
    }

    this.root.style.pointerEvents = 'auto';

    if (screen === 'loading') {
      const wrap = document.createElement('div');
      wrap.style.cssText =
        'position:fixed;inset:0;background:radial-gradient(circle at 50% 35%, #16242b 0%, #090d11 100%);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:24px;padding:24px;';
      wrap.innerHTML = `
        ${createTitleLockupSVG()}
        <div class="loading-bar-track"><div id="cb-load-fill" class="loading-bar-fill" style="width:${Math.round(this.loadProgress * 100)}%"></div></div>
        <div id="cb-load-lbl" style="font-family:var(--font-mono);font-size:12px;color:#94a3b8;">${this.loadLabel}</div>
      `;
      this.root.appendChild(wrap);
      return;
    }

    if (screen === 'main_menu') {
      const worlds = await this.cb.onGetWorlds();
      const hasContinue = worlds.length > 0;

      const shell = document.createElement('div');
      shell.style.cssText =
        'position:fixed;inset:0;display:flex;flex-direction:column;justify-content:space-between;padding:clamp(20px,4vw,44px);background:linear-gradient(90deg, rgba(8,12,16,0.88) 0%, rgba(8,12,16,0.52) 48%, rgba(8,12,16,0.12) 100%);';

      const topBlock = document.createElement('div');
      topBlock.innerHTML = createTitleLockupSVG();

      const navCol = document.createElement('div');
      navCol.style.cssText = 'display:flex;flex-direction:column;gap:12px;width:min(340px, 86vw);margin:auto 0;';

      if (hasContinue) {
        const contBtn = this.btn(`Continue: ${worlds[0].name}`, 'cb-btn-primary', () => this.cb.onContinue());
        contBtn.style.justifyContent = 'flex-start';
        navCol.appendChild(contBtn);
      }

      const playBtn = this.btn(hasContinue ? 'Saved Worlds' : 'Play — Create World', hasContinue ? '' : 'cb-btn-primary', () => {
        this.setScreen(hasContinue ? 'worlds' : 'create_world');
      });
      playBtn.style.justifyContent = 'flex-start';

      const createBtn = this.btn('Create New World', '', () => this.setScreen('create_world'));
      createBtn.style.justifyContent = 'flex-start';

      const settingsBtn = this.btn('Settings', '', () => this.setScreen('settings'));
      settingsBtn.style.justifyContent = 'flex-start';

      const creditsBtn = this.btn('Credits (S&S)', '', () => this.setScreen('credits'));
      creditsBtn.style.justifyContent = 'flex-start';

      const exitBtn = this.btn('Exit Game', 'cb-btn-danger', () => {
        const toast = document.createElement('div');
        toast.className = 'cb-overlay-backdrop';
        toast.innerHTML = `<div class="cb-modal" style="padding:28px;max-width:400px;text-align:center;gap:14px;">
          ${createSSLogoSVG(56)}
          <div style="font-family:var(--font-display);font-size:20px;font-weight:700;">Thank you for playing CRAFT BLOCK S&amp;S!</div>
          <p style="margin:0;font-size:13px;color:#94a3b8;">Your worlds and settings are safely stored in your browser. You may close this tab or return to the menu.</p>
          <button id="cb-stay" class="cb-btn cb-btn-primary">Return to Main Menu</button>
        </div>`;
        this.root.appendChild(toast);
        toast.querySelector('#cb-stay')!.addEventListener('click', () => toast.remove());
      });
      exitBtn.style.justifyContent = 'flex-start';

      navCol.append(playBtn, createBtn, settingsBtn, creditsBtn, exitBtn);

      const footer = document.createElement('div');
      footer.style.cssText =
        'display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;font-family:var(--font-mono);font-size:11px;color:#94a3b8;';
      footer.innerHTML = `
        <span>WASD Move · Space Jump · Shift Sprint · LMB Break · RMB Place/Use · E Bag · Esc Pause</span>
        <span style="color:#fbbf24;">S&amp;S STUDIO • SAYOD &amp; SUBHON</span>
      `;

      shell.append(topBlock, navCol, footer);
      this.root.appendChild(shell);
      return;
    }

    if (screen === 'worlds') {
      const worlds = await this.cb.onGetWorlds();
      const backdrop = document.createElement('div');
      backdrop.className = 'cb-overlay-backdrop';
      const modal = document.createElement('div');
      modal.className = 'cb-modal';
      modal.style.width = 'min(720px, 94vw)';

      modal.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;padding:16px 22px;border-bottom:1px solid var(--border-subtle);">
          <div style="display:flex;align-items:center;gap:12px;">
            ${createSSLogoSVG(34)}
            <div style="font-family:var(--font-display);font-size:20px;font-weight:700;">SAVED WORLDS</div>
          </div>
          <div id="cb-w-head-btns" style="display:flex;gap:8px;"></div>
        </div>
        <div id="cb-w-list" class="cb-scroll" style="padding:18px;display:flex;flex-direction:column;gap:10px;max-height:65vh;"></div>
      `;

      const headBtns = modal.querySelector('#cb-w-head-btns')!;
      headBtns.append(
        this.btn('+ New World', 'cb-btn-primary', () => this.setScreen('create_world')),
        this.btn('Back', '', () => this.setScreen('main_menu'))
      );

      const listEl = modal.querySelector('#cb-w-list')!;
      if (worlds.length === 0) {
        listEl.innerHTML = `<div style="padding:36px;text-align:center;color:#94a3b8;">No saved worlds yet. Create your first world to begin exploring!</div>`;
      } else {
        for (const w of worlds) {
          const card = document.createElement('div');
          card.style.cssText =
            'display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;padding:14px 16px;border-radius:12px;background:var(--bg-card);border:1px solid var(--border-subtle);';
          const dateStr = new Date(w.lastPlayed).toLocaleString();
          card.innerHTML = `
            <div>
              <div style="font-family:var(--font-display);font-weight:700;font-size:17px;color:#f8fafc;">${w.name}</div>
              <div class="tabular-nums" style="font-size:12px;color:#94a3b8;">Mode: <strong style="color:#34d399;text-transform:uppercase;">${w.gameMode}</strong> • Day ${w.dayCount} • Seed ${w.seed} • Last played ${dateStr}</div>
            </div>
            <div class="w-actions" style="display:flex;gap:8px;"></div>
          `;
          const acts = card.querySelector('.w-actions')!;
          acts.append(
            this.btn('Play World', 'cb-btn-primary', () => this.cb.onLoadWorld(w.id)),
            this.btn('Delete', 'cb-btn-danger', async () => {
              await this.cb.onDeleteWorld(w.id);
              this.render();
            })
          );
          listEl.appendChild(card);
        }
      }

      backdrop.appendChild(modal);
      this.root.appendChild(backdrop);
      return;
    }

    if (screen === 'create_world') {
      const backdrop = document.createElement('div');
      backdrop.className = 'cb-overlay-backdrop';
      const modal = document.createElement('div');
      modal.className = 'cb-modal';
      modal.style.width = 'min(780px, 95vw)';

      modal.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;padding:16px 22px;border-bottom:1px solid var(--border-subtle);">
          <div style="display:flex;align-items:center;gap:12px;">
            ${createSSLogoSVG(34)}
            <div style="font-family:var(--font-display);font-size:20px;font-weight:700;">CREATE NEW WORLD</div>
          </div>
          <div id="cb-cw-back"></div>
        </div>
        <div class="cb-scroll" style="padding:20px;display:flex;flex-direction:column;gap:16px;">
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;">
            <div>
              <label style="display:block;font-size:12px;color:#94a3b8;margin-bottom:6px;">WORLD NAME</label>
              <input id="cb-cw-name" class="cb-input" value="${this.newWorldName}" maxlength="32"/>
            </div>
            <div>
              <label style="display:block;font-size:12px;color:#94a3b8;margin-bottom:6px;">WORLD SEED (NUMBER OR TEXT)</label>
              <input id="cb-cw-seed" class="cb-input" value="${this.newWorldSeed}" maxlength="20"/>
            </div>
          </div>
          <div>
            <label style="display:block;font-size:12px;color:#94a3b8;margin-bottom:8px;">SELECT GAME MODE</label>
            <div id="cb-mode-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:10px;"></div>
          </div>
          <div id="cb-cw-submit" style="display:flex;justify-content:flex-end;gap:10px;padding-top:6px;"></div>
        </div>
      `;

      modal.querySelector('#cb-cw-back')!.appendChild(this.btn('Back', '', () => this.setScreen('main_menu')));

      const nameIn = modal.querySelector('#cb-cw-name') as HTMLInputElement;
      const seedIn = modal.querySelector('#cb-cw-seed') as HTMLInputElement;
      nameIn.oninput = () => (this.newWorldName = nameIn.value);
      seedIn.oninput = () => (this.newWorldSeed = seedIn.value);

      const modeGrid = modal.querySelector('#cb-mode-grid')!;
      const renderModeCards = () => {
        modeGrid.innerHTML = '';
        for (const m of MODE_INFO) {
          const active = this.newWorldMode === m.id;
          const card = document.createElement('div');
          card.style.cssText = `padding:14px;border-radius:12px;cursor:pointer;background:${active ? 'rgba(16,185,129,0.12)' : 'var(--bg-card)'};border:2px solid ${active ? m.color : 'var(--border-subtle)'};transition:border-color 0.12s ease;`;
          card.innerHTML = `
            <div style="font-family:var(--font-display);font-weight:700;font-size:15px;color:${m.color};margin-bottom:4px;">${m.title}</div>
            <div style="font-size:12px;line-height:1.45;color:#cbd5e1;">${m.rules}</div>
          `;
          card.onclick = () => {
            this.cb.onPlayClickSound();
            this.newWorldMode = m.id;
            renderModeCards();
          };
          modeGrid.appendChild(card);
        }
      };
      renderModeCards();

      modal.querySelector('#cb-cw-submit')!.append(
        this.btn('Random Seed', '', () => {
          this.newWorldSeed = String(Math.floor(Math.random() * 899999 + 100000));
          seedIn.value = this.newWorldSeed;
        }),
        this.btn('Generate & Play World', 'cb-btn-primary', () => {
          const name = (nameIn.value || 'New World').trim();
          const rawSeed = seedIn.value.trim();
          let numericSeed = Number(rawSeed);
          if (!Number.isFinite(numericSeed) || rawSeed === '') {
            numericSeed = 0;
            for (let i = 0; i < rawSeed.length; i++) {
              numericSeed = (Math.imul(31, numericSeed) + rawSeed.charCodeAt(i)) | 0;
            }
            if (!numericSeed) numericSeed = Math.floor(Math.random() * 999999);
          }
          this.cb.onCreateWorld(name, Math.abs(numericSeed), this.newWorldMode);
        })
      );

      backdrop.appendChild(modal);
      this.root.appendChild(backdrop);
      return;
    }

    if (screen === 'settings') {
      const backdrop = document.createElement('div');
      backdrop.className = 'cb-overlay-backdrop';
      const modal = document.createElement('div');
      modal.className = 'cb-modal';
      modal.style.width = 'min(700px, 95vw)';

      modal.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;padding:16px 22px;border-bottom:1px solid var(--border-subtle);">
          <div style="display:flex;align-items:center;gap:12px;">
            ${createSSLogoSVG(34)}
            <div style="font-family:var(--font-display);font-size:20px;font-weight:700;">GAME SETTINGS</div>
          </div>
          <div id="cb-set-btns" style="display:flex;gap:8px;"></div>
        </div>
        <div id="cb-set-body" class="cb-scroll" style="padding:20px;display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px;max-height:70vh;"></div>
      `;

      modal.querySelector('#cb-set-btns')!.append(
        this.btn('Toggle Fullscreen', '', () => {
          if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
          else document.exitFullscreen?.().catch(() => {});
        }),
        this.btn('Done', 'cb-btn-primary', () => this.setScreen(this.returnScreen))
      );

      const body = modal.querySelector('#cb-set-body')!;
      const addSelect = <T extends string | number>(label: string, val: T, opts: Array<{ value: T; label: string }>, onChange: (v: T) => void) => {
        const box = document.createElement('div');
        box.innerHTML = `<label style="display:block;font-size:12px;color:#94a3b8;margin-bottom:6px;">${label}</label>`;
        const sel = document.createElement('select');
        sel.className = 'cb-select';
        for (const o of opts) {
          const op = document.createElement('option');
          op.value = String(o.value);
          op.textContent = o.label;
          if (String(o.value) === String(val)) op.selected = true;
          sel.appendChild(op);
        }
        sel.onchange = () => {
          const parsed = typeof val === 'number' ? (Number(sel.value) as T) : (sel.value as T);
          onChange(parsed);
          this.cb.onSettingsChange({ ...this.settings });
        };
        box.appendChild(sel);
        body.appendChild(box);
      };

      const addSlider = (label: string, val: number, min: number, max: number, step: number, fmt: (v: number) => string, onChange: (v: number) => void) => {
        const box = document.createElement('div');
        box.innerHTML = `<div style="display:flex;justify-content:space-between;font-size:12px;color:#94a3b8;margin-bottom:6px;"><span>${label}</span><span class="tabular-nums" style="color:#34d399;">${fmt(val)}</span></div>`;
        const inp = document.createElement('input');
        inp.type = 'range';
        inp.className = 'cb-range';
        inp.min = String(min);
        inp.max = String(max);
        inp.step = String(step);
        inp.value = String(val);
        const valSpan = box.querySelector('span:last-child')!;
        inp.oninput = () => {
          const n = Number(inp.value);
          valSpan.textContent = fmt(n);
          onChange(n);
          this.cb.onSettingsChange({ ...this.settings });
        };
        box.appendChild(inp);
        body.appendChild(box);
      };

      const addToggle = (label: string, val: boolean, onChange: (v: boolean) => void) => {
        const box = document.createElement('div');
        box.style.cssText = 'display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-radius:10px;background:var(--bg-card);border:1px solid var(--border-subtle);';
        box.innerHTML = `<span style="font-size:13px;">${label}</span>`;
        const b = document.createElement('button');
        b.className = `cb-btn ${val ? 'cb-btn-primary' : ''}`;
        b.style.padding = '5px 12px';
        b.style.fontSize = '12px';
        b.textContent = val ? 'ON' : 'OFF';
        b.onclick = () => {
          const next = !val;
          val = next;
          b.textContent = next ? 'ON' : 'OFF';
          b.className = `cb-btn ${next ? 'cb-btn-primary' : ''}`;
          onChange(next);
          this.cb.onSettingsChange({ ...this.settings });
        };
        box.appendChild(b);
        body.appendChild(box);
      };

      addSelect(
        'GRAPHICS QUALITY',
        this.settings.graphicsQuality,
        [
          { value: 'low', label: 'Low (Fastest)' },
          { value: 'medium', label: 'Medium (Balanced)' },
          { value: 'high', label: 'High (Dynamic Shadows)' },
          { value: 'ultra', label: 'Ultra (High-Res Shadows + AA)' },
        ],
        (v) => (this.settings.graphicsQuality = v)
      );

      addSlider('RENDER DISTANCE', this.settings.renderDistance, 2, 6, 1, (v) => `${v} Chunks`, (v) => (this.settings.renderDistance = v));

      addSelect(
        'FPS LIMIT',
        this.settings.targetFps,
        [
          { value: 30, label: '30 FPS (Battery Saver)' },
          { value: 60, label: '60 FPS (Standard)' },
          { value: 0, label: 'Unlimited (Monitor Refresh)' },
        ],
        (v) => (this.settings.targetFps = v)
      );

      addSlider('SOUND VOLUME', this.settings.soundVolume, 0, 1, 0.05, (v) => `${Math.round(v * 100)}%`, (v) => (this.settings.soundVolume = v));
      addSlider('MUSIC VOLUME', this.settings.musicVolume, 0, 1, 0.05, (v) => `${Math.round(v * 100)}%`, (v) => (this.settings.musicVolume = v));
      addSlider('MOUSE SENSITIVITY', this.settings.mouseSensitivity, 0.2, 2.5, 0.1, (v) => `${v.toFixed(1)}x`, (v) => (this.settings.mouseSensitivity = v));
      addSlider('FIELD OF VIEW (FOV)', this.settings.fov, 60, 100, 1, (v) => `${v}°`, (v) => (this.settings.fov = v));

      addSelect(
        'MOBILE TOUCH CONTROLS',
        this.settings.mobileControls,
        [
          { value: 'auto', label: 'Auto (Detect Touch)' },
          { value: 'on', label: 'Always Show' },
          { value: 'off', label: 'Always Hide' },
        ],
        (v) => (this.settings.mobileControls = v)
      );

      addToggle('Performance Mode (Lower DPR)', this.settings.performanceMode, (v) => (this.settings.performanceMode = v));
      addToggle('Invert Mouse Y-Axis', this.settings.invertY, (v) => (this.settings.invertY = v));
      addToggle('Show FPS Counter', this.settings.showFps, (v) => (this.settings.showFps = v));

      backdrop.appendChild(modal);
      this.root.appendChild(backdrop);
      return;
    }

    if (screen === 'credits') {
      const backdrop = document.createElement('div');
      backdrop.className = 'cb-overlay-backdrop';
      const modal = document.createElement('div');
      modal.className = 'cb-modal';
      modal.style.cssText = 'width:min(540px,94vw);padding:28px;text-align:center;gap:16px;align-items:center;';
      modal.innerHTML = `
        ${createSSLogoSVG(76)}
        <div style="font-family:var(--font-display);font-size:26px;font-weight:700;letter-spacing:0.06em;">CRAFT BLOCK <span style="color:#34d399;">S&amp;S</span></div>
        <div style="font-family:var(--font-mono);font-size:13px;color:#fbbf24;">CREATED BY SAYOD AND SUBHON</div>
        <div style="width:100%;padding:14px;border-radius:12px;background:var(--bg-card);border:1px solid var(--border-subtle);text-align:left;font-size:13px;line-height:1.6;color:#cbd5e1;">
          <div><strong style="color:#34d399;">Lead Creators &amp; Studio:</strong> SAYOD &amp; SUBHON (S&amp;S)</div>
          <div><strong style="color:#34d399;">Engine &amp; Voxel World:</strong> Custom Three.js Chunk Mesher, 14 Procedural Biomes, Cave &amp; Structure Generator</div>
          <div><strong style="color:#34d399;">Audio &amp; Textures:</strong> 100% Original Procedural Canvas Atlas &amp; Web Audio Synthesizer</div>
          <div><strong style="color:#34d399;">Persistence:</strong> Local IndexedDB Infinite World Deltas &amp; Tile Entities</div>
        </div>
      `;
      modal.appendChild(this.btn('Back to Main Menu', 'cb-btn-primary', () => this.setScreen('main_menu')));
      backdrop.appendChild(modal);
      this.root.appendChild(backdrop);
      return;
    }

    if (screen === 'paused') {
      const backdrop = document.createElement('div');
      backdrop.className = 'cb-overlay-backdrop';
      const modal = document.createElement('div');
      modal.className = 'cb-modal';
      modal.style.cssText = 'width:min(420px,92vw);padding:26px;gap:12px;align-items:stretch;';
      modal.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:center;gap:12px;margin-bottom:6px;">
          ${createSSLogoSVG(42)}
          <div style="font-family:var(--font-display);font-size:22px;font-weight:700;">GAME PAUSED</div>
        </div>
      `;
      const saveBtn = this.btn('Save World Now', '', async () => {
        saveBtn.textContent = 'Saving...';
        await this.cb.onSaveWorld();
        saveBtn.textContent = 'World Saved!';
        setTimeout(() => (saveBtn.textContent = 'Save World Now'), 1500);
      });
      modal.append(
        this.btn('Resume Game', 'cb-btn-primary', () => this.cb.onResume()),
        saveBtn,
        this.btn('Settings', '', () => this.setScreen('settings')),
        this.btn('Save & Exit to Main Menu', 'cb-btn-danger', () => this.cb.onExitToMenu())
      );
      backdrop.appendChild(modal);
      this.root.appendChild(backdrop);
      return;
    }

    if (screen === 'dead') {
      const isHardcore = extra?.gameMode === 'hardcore';
      const stats = extra?.stats ?? { days: 1, broken: 0, placed: 0, mobs: 0 };
      const backdrop = document.createElement('div');
      backdrop.className = 'cb-overlay-backdrop';
      backdrop.style.background = 'rgba(45, 10, 12, 0.84)';
      const modal = document.createElement('div');
      modal.className = 'cb-modal';
      modal.style.cssText = 'width:min(440px,92vw);padding:28px;gap:14px;text-align:center;align-items:center;';
      modal.innerHTML = `
        ${createSSLogoSVG(48)}
        <div style="font-family:var(--font-display);font-size:28px;font-weight:700;color:#f87171;">${isHardcore ? 'HARDCORE JOURNEY ENDED' : 'YOU FELL IN BATTLE'}</div>
        <div class="tabular-nums" style="width:100%;padding:12px;border-radius:10px;background:rgba(15,23,30,0.8);font-size:13px;color:#cbd5e1;display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <div>Days Survived: <strong>${stats.days}</strong></div>
          <div>Blocks Mined: <strong>${stats.broken}</strong></div>
          <div>Blocks Placed: <strong>${stats.placed}</strong></div>
          <div>Creatures Slain: <strong>${stats.mobs}</strong></div>
        </div>
      `;
      if (!isHardcore) {
        modal.appendChild(this.btn('Respawn at Spawn / Bed', 'cb-btn-primary', () => this.cb.onRespawn()));
      }
      modal.appendChild(this.btn('Return to Main Menu', 'cb-btn-danger', () => this.cb.onExitToMenu()));
      backdrop.appendChild(modal);
      this.root.appendChild(backdrop);
    }
  }
}
