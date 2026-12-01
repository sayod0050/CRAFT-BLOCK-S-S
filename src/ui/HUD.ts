import { BiomeId, GameMode, GameSettings, SlotOrNull, WeatherType } from '../types/GameTypes';
import { BIOMES } from '../world/Biomes';
import { getItemIconUrl, ITEMS } from '../systems/Items';
import { createSSLogoSVG, SVG_ICONS } from './Logo';

export interface HudCallbacks {
  onSelectSlot: (idx: number) => void;
  onOpenInventory: () => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onMobileMove: (mx: number, mz: number) => void;
  onMobileLook: (dx: number, dy: number) => void;
  onMobileJump: (down: boolean) => void;
  onMobileBreak: (down: boolean) => void;
  onMobilePlace: () => void;
  onLockPointerPrompt?: () => void;
}

export class GameHUD {
  readonly root: HTMLDivElement;
  private atlasCanvas: HTMLCanvasElement;
  private cb: HudCallbacks;

  private infoBadge: HTMLDivElement;
  private fpsEl: HTMLSpanElement;
  private muteBtn: HTMLButtonElement;
  private heartsRow: HTMLDivElement;
  private hungerRow: HTMLDivElement;
  private hotbarEl: HTMLDivElement;
  private itemLabelEl: HTMLDivElement;
  private miningWrap: HTMLDivElement;
  private miningFill: HTMLDivElement;
  private toastContainer: HTMLDivElement;
  private underwaterOverlay: HTMLDivElement;
  private hurtOverlay: HTMLDivElement;
  private pointerPrompt: HTMLDivElement;
  private mobileWrap: HTMLDivElement;

  private slotEls: HTMLDivElement[] = [];
  private lastSlotsKey = '';
  private lastStatusKey = '';
  private lastSelected = -1;

  constructor(parent: HTMLElement, atlasCanvas: HTMLCanvasElement, cb: HudCallbacks) {
    this.atlasCanvas = atlasCanvas;
    this.cb = cb;

    this.root = document.createElement('div');
    this.root.className = 'hud-layer';
    this.root.style.display = 'none';
    parent.appendChild(this.root);

    // Underwater & Hurt overlays
    this.underwaterOverlay = document.createElement('div');
    this.underwaterOverlay.style.cssText = 'position:fixed;inset:0;background:rgba(14,116,194,0.34);pointer-events:none;display:none;';
    this.root.appendChild(this.underwaterOverlay);

    this.hurtOverlay = document.createElement('div');
    this.hurtOverlay.style.cssText = 'position:fixed;inset:0;background:radial-gradient(circle, transparent 50%, rgba(220,38,38,0.5) 100%);pointer-events:none;opacity:0;transition:opacity 0.15s ease;';
    this.root.appendChild(this.hurtOverlay);

    // Top-left compact badge + S&S watermark
    this.infoBadge = document.createElement('div');
    this.infoBadge.style.cssText =
      'position:fixed;top:14px;left:14px;display:flex;align-items:center;gap:10px;padding:8px 12px;border-radius:10px;background:rgba(12,17,21,0.82);border:1px solid rgba(255,255,255,0.12);font-size:12px;';
    this.root.appendChild(this.infoBadge);

    this.fpsEl = document.createElement('span');
    this.fpsEl.className = 'tabular-nums';
    this.fpsEl.style.cssText = 'position:fixed;top:14px;left:50%;transform:translateX(-50%);padding:4px 10px;border-radius:8px;background:rgba(12,17,21,0.78);font-family:var(--font-mono);font-size:11px;color:#34d399;display:none;';
    this.root.appendChild(this.fpsEl);

    // Top-right quick utility buttons
    const topRight = document.createElement('div');
    topRight.style.cssText = 'position:fixed;top:14px;right:14px;display:flex;gap:8px;pointer-events:auto;';
    this.muteBtn = this.makeMiniBtn(SVG_ICONS.soundOn, 'Mute / Unmute', () => this.cb.onToggleMute());
    const bagBtn = this.makeMiniBtn(SVG_ICONS.bag, 'Inventory (E)', () => this.cb.onOpenInventory());
    const pauseBtn = this.makeMiniBtn(SVG_ICONS.pause, 'Pause (Esc)', () => this.cb.onTogglePause());
    topRight.append(this.muteBtn, bagBtn, pauseBtn);
    this.root.appendChild(topRight);

    // Crosshair
    const crosshair = document.createElement('div');
    crosshair.className = 'crosshair';
    crosshair.innerHTML = `<svg width="22" height="22" viewBox="0 0 22 22"><line x1="11" y1="3" x2="11" y2="19" stroke="rgba(255,255,255,0.88)" stroke-width="2"/><line x1="3" y1="11" x2="19" y2="11" stroke="rgba(255,255,255,0.88)" stroke-width="2"/><circle cx="11" cy="11" r="1.5" fill="#34d399"/></svg>`;
    this.root.appendChild(crosshair);

    // Mining Progress Bar
    this.miningWrap = document.createElement('div');
    this.miningWrap.style.cssText =
      'position:fixed;top:calc(50% + 20px);left:50%;transform:translateX(-50%);width:64px;height:6px;border-radius:4px;background:rgba(0,0,0,0.65);border:1px solid rgba(255,255,255,0.2);overflow:hidden;display:none;';
    this.miningFill = document.createElement('div');
    this.miningFill.style.cssText = 'width:0%;height:100%;background:linear-gradient(90deg,#34d399,#fbbf24);';
    this.miningWrap.appendChild(this.miningFill);
    this.root.appendChild(this.miningWrap);

    // Click-to-Lock Pointer Hint (Desktop only when unlocked)
    this.pointerPrompt = document.createElement('div');
    this.pointerPrompt.style.cssText =
      'position:fixed;top:58px;left:50%;transform:translateX(-50%);padding:6px 14px;border-radius:8px;background:rgba(15,23,30,0.88);border:1px solid rgba(52,211,153,0.45);font-size:12px;color:#e2e8f0;pointer-events:auto;cursor:pointer;display:none;';
    this.pointerPrompt.textContent = 'Click game view to lock mouse • WASD Move • LMB Break • RMB Place • E Bag • Esc Pause';
    this.pointerPrompt.onclick = () => this.cb.onLockPointerPrompt?.();
    this.root.appendChild(this.pointerPrompt);

    // Toasts
    this.toastContainer = document.createElement('div');
    this.toastContainer.style.cssText =
      'position:fixed;top:64px;right:14px;display:flex;flex-direction:column;gap:8px;align-items:flex-end;pointer-events:none;';
    this.root.appendChild(this.toastContainer);

    // Bottom HUD Cluster (Status Bars + Hotbar)
    const bottomDock = document.createElement('div');
    bottomDock.style.cssText =
      'position:fixed;bottom:14px;left:50%;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:6px;';

    this.itemLabelEl = document.createElement('div');
    this.itemLabelEl.style.cssText =
      'font-family:var(--font-display);font-size:13px;font-weight:600;color:#fef3c7;text-shadow:0 1px 4px #000;min-height:18px;';

    const statsBar = document.createElement('div');
    statsBar.style.cssText = 'width:100%;display:flex;justify-content:space-between;align-items:center;gap:14px;padding:0 4px;';
    this.heartsRow = document.createElement('div');
    this.heartsRow.style.cssText = 'display:flex;gap:2px;';
    this.hungerRow = document.createElement('div');
    this.hungerRow.style.cssText = 'display:flex;gap:2px;';
    statsBar.append(this.heartsRow, this.hungerRow);

    this.hotbarEl = document.createElement('div');
    this.hotbarEl.style.cssText =
      'display:flex;gap:5px;padding:6px;border-radius:12px;background:rgba(10,14,18,0.82);border:1px solid rgba(255,255,255,0.12);';
    for (let i = 0; i < 9; i++) {
      const slot = document.createElement('div');
      slot.className = 'hotbar-slot';
      slot.onclick = () => this.cb.onSelectSlot(i);
      this.slotEls.push(slot);
      this.hotbarEl.appendChild(slot);
    }

    bottomDock.append(this.itemLabelEl, statsBar, this.hotbarEl);
    this.root.appendChild(bottomDock);

    // Mobile Touch Controls
    this.mobileWrap = this.buildMobileControls();
    this.root.appendChild(this.mobileWrap);
  }

  private makeMiniBtn(svgHtml: string, title: string, onClick: () => void): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.title = title;
    btn.innerHTML = svgHtml;
    btn.style.cssText =
      'width:38px;height:38px;border-radius:10px;border:1px solid rgba(255,255,255,0.16);background:rgba(13,18,22,0.85);color:#f8fafc;display:flex;align-items:center;justify-content:center;cursor:pointer;';
    btn.onclick = onClick;
    return btn;
  }

  private buildMobileControls(): HTMLDivElement {
    const wrap = document.createElement('div');
    wrap.className = 'mobile-controls';
    wrap.style.display = 'none';

    // Left Look/Move Joystick
    const joyBase = document.createElement('div');
    joyBase.className = 'joystick-base';
    const joyKnob = document.createElement('div');
    joyKnob.className = 'joystick-knob';
    joyBase.appendChild(joyKnob);

    let joyId: number | null = null;
    const updateJoy = (clientX: number, clientY: number) => {
      const rect = joyBase.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const maxR = 40;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const d = Math.hypot(dx, dy);
      if (d > maxR) {
        dx = (dx / d) * maxR;
        dy = (dy / d) * maxR;
      }
      joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
      this.cb.onMobileMove(dx / maxR, -dy / maxR);
    };

    joyBase.addEventListener('touchstart', (e) => {
      e.preventDefault();
      if (joyId === null && e.changedTouches.length > 0) {
        const t = e.changedTouches[0];
        joyId = t.identifier;
        updateJoy(t.clientX, t.clientY);
      }
    });
    joyBase.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (const t of Array.from(e.changedTouches)) {
        if (t.identifier === joyId) updateJoy(t.clientX, t.clientY);
      }
    });
    const resetJoy = (e: TouchEvent) => {
      for (const t of Array.from(e.changedTouches)) {
        if (t.identifier === joyId) {
          joyId = null;
          joyKnob.style.transform = 'translate(0px, 0px)';
          this.cb.onMobileMove(0, 0);
        }
      }
    };
    joyBase.addEventListener('touchend', resetJoy);
    joyBase.addEventListener('touchcancel', resetJoy);

    // Right-half screen swipe for camera look
    const lookZone = document.createElement('div');
    lookZone.style.cssText = 'position:fixed;top:60px;right:0;bottom:180px;left:45%;pointer-events:auto;touch-action:none;';
    let lookId: number | null = null;
    let lastLx = 0;
    let lastLy = 0;
    lookZone.addEventListener('touchstart', (e) => {
      if (lookId === null && e.changedTouches.length > 0) {
        const t = e.changedTouches[0];
        lookId = t.identifier;
        lastLx = t.clientX;
        lastLy = t.clientY;
      }
    });
    lookZone.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (const t of Array.from(e.changedTouches)) {
        if (t.identifier === lookId) {
          this.cb.onMobileLook(t.clientX - lastLx, t.clientY - lastLy);
          lastLx = t.clientX;
          lastLy = t.clientY;
        }
      }
    });
    const endLook = (e: TouchEvent) => {
      for (const t of Array.from(e.changedTouches)) {
        if (t.identifier === lookId) lookId = null;
      }
    };
    lookZone.addEventListener('touchend', endLook);
    lookZone.addEventListener('touchcancel', endLook);

    // Action Buttons
    const actions = document.createElement('div');
    actions.className = 'mobile-action-cluster';

    const makeActBtn = (label: string, onDown: () => void, onUp?: () => void) => {
      const b = document.createElement('button');
      b.className = 'mobile-action-btn';
      b.textContent = label;
      b.addEventListener('touchstart', (e) => { e.preventDefault(); onDown(); });
      if (onUp) {
        b.addEventListener('touchend', (e) => { e.preventDefault(); onUp(); });
        b.addEventListener('touchcancel', (e) => { e.preventDefault(); onUp(); });
      }
      return b;
    };

    const breakBtn = makeActBtn('MINE', () => this.cb.onMobileBreak(true), () => this.cb.onMobileBreak(false));
    const placeBtn = makeActBtn('PLACE', () => this.cb.onMobilePlace());
    const jumpBtn = makeActBtn('JUMP', () => this.cb.onMobileJump(true), () => this.cb.onMobileJump(false));
    const bagBtn = makeActBtn('BAG', () => this.cb.onOpenInventory());

    actions.append(breakBtn, placeBtn, jumpBtn, bagBtn);
    wrap.append(lookZone, joyBase, actions);
    return wrap;
  }

  setVisible(v: boolean) {
    this.root.style.display = v ? 'block' : 'none';
  }

  showToast(text: string, accent = '#34d399') {
    const el = document.createElement('div');
    el.style.cssText = `padding:8px 14px;border-radius:9px;background:rgba(12,17,21,0.92);border-left:3px solid ${accent};font-size:12px;font-weight:600;color:#f8fafc;box-shadow:0 6px 20px rgba(0,0,0,0.45);`;
    el.textContent = text;
    this.toastContainer.appendChild(el);
    setTimeout(() => el.remove(), 3400);
  }

  triggerHurtFlash() {
    this.hurtOverlay.style.opacity = '1';
    setTimeout(() => {
      this.hurtOverlay.style.opacity = '0';
    }, 180);
  }

  update(params: {
    worldName: string;
    mode: GameMode;
    biome: BiomeId;
    dayCount: number;
    timeOfDay: number;
    weather: WeatherType;
    health: number;
    maxHealth: number;
    hunger: number;
    maxHunger: number;
    armorDefense: number;
    hotbar: SlotOrNull[];
    selectedSlot: number;
    miningProgress: number; // 0..1
    underwater: boolean;
    pointerLocked: boolean;
    settings: GameSettings;
    fps: number;
    muted: boolean;
    flying: boolean;
  }) {
    const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    const showMobile =
      params.settings.mobileControls === 'on' ||
      (params.settings.mobileControls === 'auto' && isTouchDevice);
    this.mobileWrap.style.display = showMobile ? 'block' : 'none';
    this.pointerPrompt.style.display = !showMobile && !params.pointerLocked ? 'block' : 'none';

    this.underwaterOverlay.style.display = params.underwater ? 'block' : 'none';
    this.muteBtn.innerHTML = params.muted ? SVG_ICONS.soundOff : SVG_ICONS.soundOn;

    if (params.settings.showFps) {
      this.fpsEl.style.display = 'block';
      this.fpsEl.textContent = `${Math.round(params.fps)} FPS`;
    } else {
      this.fpsEl.style.display = 'none';
    }

    if (params.miningProgress > 0.01) {
      this.miningWrap.style.display = 'block';
      this.miningFill.style.width = `${Math.min(100, params.miningProgress * 100)}%`;
    } else {
      this.miningWrap.style.display = 'none';
    }

    // Time label
    const hour = Math.floor(params.timeOfDay * 24);
    const min = Math.floor((params.timeOfDay * 24 - hour) * 60);
    const timeStr = `${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
    const infoKey = `${params.worldName}|${params.biome}|${params.dayCount}|${timeStr}|${params.weather}|${params.flying}`;
    if (infoKey !== this.lastStatusKey) {
      this.lastStatusKey = infoKey;
      const biomeName = BIOMES[params.biome]?.name ?? params.biome;
      const wLabel = params.weather === 'clear' ? '' : ` • ${params.weather.toUpperCase()}`;
      const flyBadge = params.flying ? ' • FLY' : '';
      this.infoBadge.innerHTML = `
        ${createSSLogoSVG(26)}
        <div style="display:flex;flex-direction:column;line-height:1.2;">
          <div style="font-family:var(--font-display);font-weight:700;color:#f8fafc;">${params.worldName} <span style="color:#34d399;font-size:11px;">[${params.mode.toUpperCase()}${flyBadge}]</span></div>
          <div class="tabular-nums" style="color:#94a3b8;font-size:11px;">${biomeName} • Day ${params.dayCount} • ${timeStr}${wLabel}</div>
        </div>
      `;
    }

    // Health & Hunger (hidden in creative unless hurt)
    const showVitals = params.mode !== 'creative';
    this.heartsRow.style.visibility = showVitals ? 'visible' : 'hidden';
    this.hungerRow.style.visibility = showVitals ? 'visible' : 'hidden';
    if (showVitals) {
      let hHtml = '';
      for (let i = 0; i < 10; i++) {
        const hpForHeart = params.health - i * 2;
        if (hpForHeart >= 2) hHtml += SVG_ICONS.heartFull;
        else if (hpForHeart >= 1) hHtml += SVG_ICONS.heartHalf;
        else hHtml += SVG_ICONS.heartEmpty;
      }
      if (params.armorDefense > 0) {
        hHtml += `<span class="tabular-nums" style="margin-left:6px;font-size:11px;font-family:var(--font-mono);color:#38bdf8;">+${Math.round(params.armorDefense * 100)}%</span>`;
      }
      this.heartsRow.innerHTML = hHtml;

      let fHtml = '';
      for (let i = 0; i < 10; i++) {
        const val = params.hunger - i * 2;
        fHtml += val >= 1 ? SVG_ICONS.hungerFull : SVG_ICONS.hungerEmpty;
      }
      this.hungerRow.innerHTML = fHtml;
    }

    // Hotbar
    const slotsKey = params.hotbar
      .map((s) => (s ? `${s.itemId}:${s.count}:${s.durability ?? ''}` : '_'))
      .join('|');
    if (slotsKey !== this.lastSlotsKey || params.selectedSlot !== this.lastSelected) {
      this.lastSlotsKey = slotsKey;
      this.lastSelected = params.selectedSlot;

      for (let i = 0; i < 9; i++) {
        const el = this.slotEls[i];
        el.className = i === params.selectedSlot ? 'hotbar-slot active' : 'hotbar-slot';
        const slot = params.hotbar[i];
        if (!slot) {
          el.innerHTML = `<span style="position:absolute;top:2px;left:4px;font-size:9px;color:rgba(148,163,184,0.45);font-family:var(--font-mono);">${i + 1}</span>`;
        } else {
          const url = getItemIconUrl(slot.itemId, this.atlasCanvas);
          const countHtml = slot.count > 1 ? `<span class="slot-count tabular-nums">${slot.count}</span>` : '';
          let durHtml = '';
          if (slot.durability !== undefined && slot.maxDurability) {
            const pct = Math.max(0, Math.min(100, (slot.durability / slot.maxDurability) * 100));
            const barCol = pct > 50 ? '#34d399' : pct > 22 ? '#fbbf24' : '#ef4444';
            durHtml = `<div class="slot-durability"><div class="slot-durability-fill" style="width:${pct}%;background:${barCol};"></div></div>`;
          }
          el.innerHTML = `
            <span style="position:absolute;top:2px;left:4px;font-size:9px;color:rgba(148,163,184,0.45);font-family:var(--font-mono);">${i + 1}</span>
            <img src="${url}" width="32" height="32" style="image-rendering:pixelated;pointer-events:none;" alt=""/>
            ${countHtml}${durHtml}
          `;
        }
      }

      const activeSlot = params.hotbar[params.selectedSlot];
      this.itemLabelEl.textContent = activeSlot ? ITEMS[activeSlot.itemId]?.name ?? activeSlot.itemId : '';
    }
  }
}
