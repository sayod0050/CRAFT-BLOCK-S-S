import { GameMode, SlotOrNull, TileEntityData } from '../types/GameTypes';
import { CraftingRecipe, RECIPES, RecipeCategory } from '../systems/Crafting';
import { getItemIconUrl, ITEMS } from '../systems/Items';

export type InventoryMode = 'inventory' | 'crafting_table' | 'furnace' | 'chest';

export interface InventoryModalCallbacks {
  getInventory: () => SlotOrNull[];
  getArmor: () => [SlotOrNull, SlotOrNull];
  getDiscoveredRecipes: () => Set<string>;
  getGameMode: () => GameMode;
  onInventoryChanged: () => void;
  onDropSlotItem: (slot: SlotOrNull) => void;
  onCraftRecipe: (recipe: CraftingRecipe, times: number) => boolean;
  onClose: () => void;
}

export class InventoryModal {
  readonly backdrop: HTMLDivElement;
  private modal: HTMLDivElement;
  private atlasCanvas: HTMLCanvasElement;
  private cb: InventoryModalCallbacks;

  private mode: InventoryMode = 'inventory';
  private activeTileEntity: TileEntityData | null = null;
  private heldItem: SlotOrNull = null;
  private cursorGhost: HTMLDivElement;
  private selectedCategory: RecipeCategory | 'all' = 'all';
  private creativeFilter = '';
  private selectedRecipeId: string = RECIPES[0].id;

  constructor(parent: HTMLElement, atlasCanvas: HTMLCanvasElement, cb: InventoryModalCallbacks) {
    this.atlasCanvas = atlasCanvas;
    this.cb = cb;

    this.backdrop = document.createElement('div');
    this.backdrop.className = 'cb-overlay-backdrop';
    this.backdrop.style.display = 'none';
    this.backdrop.addEventListener('contextmenu', (e) => e.preventDefault());

    this.modal = document.createElement('div');
    this.modal.className = 'cb-modal';
    this.modal.style.width = 'min(960px, 95vw)';
    this.backdrop.appendChild(this.modal);

    this.cursorGhost = document.createElement('div');
    this.cursorGhost.style.cssText =
      'position:fixed;pointer-events:none;z-index:80;display:none;transform:translate(-50%,-50%);';
    parent.appendChild(this.backdrop);
    parent.appendChild(this.cursorGhost);

    window.addEventListener('mousemove', (e) => {
      if (this.heldItem) {
        this.cursorGhost.style.left = `${e.clientX}px`;
        this.cursorGhost.style.top = `${e.clientY}px`;
      }
    });
  }

  open(mode: InventoryMode, tileEntity: TileEntityData | null = null) {
    this.mode = mode;
    this.activeTileEntity = tileEntity;
    this.backdrop.style.display = 'flex';
    this.render();
  }

  close() {
    if (this.heldItem) {
      // Return held item to first open slot or drop
      const inv = this.cb.getInventory();
      let placed = false;
      for (let i = 0; i < inv.length; i++) {
        if (!inv[i]) {
          inv[i] = this.heldItem;
          placed = true;
          break;
        }
      }
      if (!placed) this.cb.onDropSlotItem(this.heldItem);
      this.heldItem = null;
      this.updateCursorGhost();
      this.cb.onInventoryChanged();
    }
    this.backdrop.style.display = 'none';
    this.cb.onClose();
  }

  isOpen(): boolean {
    return this.backdrop.style.display !== 'none';
  }

  private updateCursorGhost() {
    if (!this.heldItem) {
      this.cursorGhost.style.display = 'none';
      return;
    }
    this.cursorGhost.style.display = 'flex';
    const url = getItemIconUrl(this.heldItem.itemId, this.atlasCanvas);
    this.cursorGhost.innerHTML = `
      <div style="position:relative;width:44px;height:44px;display:flex;align-items:center;justify-content:center;">
        <img src="${url}" width="38" height="38" style="image-rendering:pixelated;" alt=""/>
        ${this.heldItem.count > 1 ? `<span class="slot-count">${this.heldItem.count}</span>` : ''}
      </div>
    `;
  }

  private handleSlotInteraction(
    getSlot: () => SlotOrNull,
    setSlot: (s: SlotOrNull) => void,
    isRightClick: boolean,
    filter?: (itemId: string) => boolean
  ) {
    const current = getSlot();

    if (!this.heldItem) {
      if (!current) return;
      if (isRightClick && current.count > 1) {
        const take = Math.ceil(current.count / 2);
        this.heldItem = { ...current, count: take };
        current.count -= take;
        if (current.count <= 0) setSlot(null);
      } else {
        this.heldItem = current;
        setSlot(null);
      }
    } else {
      if (filter && !filter(this.heldItem.itemId)) return;
      const def = ITEMS[this.heldItem.itemId];
      const maxStack = def?.stackSize ?? 64;

      if (!current) {
        if (isRightClick && this.heldItem.count > 1) {
          setSlot({ ...this.heldItem, count: 1 });
          this.heldItem.count--;
        } else {
          setSlot(this.heldItem);
          this.heldItem = null;
        }
      } else if (current.itemId === this.heldItem.itemId && maxStack > 1 && current.count < maxStack) {
        const addAmt = isRightClick ? 1 : Math.min(this.heldItem.count, maxStack - current.count);
        current.count += addAmt;
        this.heldItem.count -= addAmt;
        if (this.heldItem.count <= 0) this.heldItem = null;
      } else {
        // Swap
        const tmp = current;
        setSlot(this.heldItem);
        this.heldItem = tmp;
      }
    }

    this.updateCursorGhost();
    this.cb.onInventoryChanged();
    this.render();
  }

  private countItem(itemId: string): number {
    let total = 0;
    for (const s of this.cb.getInventory()) {
      if (s && s.itemId === itemId) total += s.count;
    }
    return total;
  }

  private canCraft(r: CraftingRecipe): boolean {
    if (this.cb.getGameMode() === 'creative') return true;
    return r.ingredients.every((ing) => this.countItem(ing.itemId) >= ing.count);
  }

  private sortInventory() {
    const inv = this.cb.getInventory();
    const backpack = inv.slice(9);
    const merged: SlotOrNull[] = [];
    for (const s of backpack) {
      if (!s) continue;
      const def = ITEMS[s.itemId];
      const maxStack = def?.stackSize ?? 64;
      const existing = merged.find((m) => m && m.itemId === s.itemId && m.count < maxStack);
      if (existing) {
        const add = Math.min(s.count, maxStack - existing.count);
        existing.count += add;
        if (s.count - add > 0) merged.push({ ...s, count: s.count - add });
      } else {
        merged.push(s);
      }
    }
    merged.sort((a, b) => (a?.itemId ?? '').localeCompare(b?.itemId ?? ''));
    for (let i = 0; i < 27; i++) {
      inv[9 + i] = merged[i] ?? null;
    }
    this.cb.onInventoryChanged();
    this.render();
  }

  private renderSlotButton(
    slot: SlotOrNull,
    onInteract: (rightClick: boolean) => void,
    placeholder?: string
  ): HTMLDivElement {
    const el = document.createElement('div');
    el.className = 'inv-slot';
    if (slot) {
      const def = ITEMS[slot.itemId];
      el.title = def ? def.name : slot.itemId;
      const url = getItemIconUrl(slot.itemId, this.atlasCanvas);
      let durHtml = '';
      if (slot.durability !== undefined && slot.maxDurability) {
        const pct = Math.max(0, Math.min(100, (slot.durability / slot.maxDurability) * 100));
        durHtml = `<div class="slot-durability"><div class="slot-durability-fill" style="width:${pct}%;background:${pct > 50 ? '#34d399' : '#fbbf24'};"></div></div>`;
      }
      el.innerHTML = `
        <img src="${url}" width="34" height="34" style="image-rendering:pixelated;pointer-events:none;" alt=""/>
        ${slot.count > 1 ? `<span class="slot-count tabular-nums">${slot.count}</span>` : ''}
        ${durHtml}
      `;
    } else if (placeholder) {
      el.innerHTML = `<span style="font-size:10px;color:rgba(148,163,184,0.45);text-align:center;">${placeholder}</span>`;
    }
    el.addEventListener('mousedown', (e) => {
      e.preventDefault();
      onInteract(e.button === 2);
    });
    return el;
  }

  render() {
    const inv = this.cb.getInventory();
    const armor = this.cb.getArmor();
    const gameMode = this.cb.getGameMode();
    const discovered = this.cb.getDiscoveredRecipes();

    this.modal.innerHTML = '';

    // Header
    const header = document.createElement('div');
    header.style.cssText =
      'display:flex;align-items:center;justify-content:space-between;padding:14px 20px;border-bottom:1px solid var(--border-subtle);background:rgba(10,14,18,0.65);';
    const titleText =
      this.mode === 'crafting_table' ? 'CRAFTING WORKBENCH' :
      this.mode === 'furnace' ? 'SMELTING FURNACE' :
      this.mode === 'chest' ? 'STORAGE CHEST' :
      gameMode === 'creative' ? 'CREATIVE CATALOG & BAG' : 'INVENTORY & CRAFTING';

    header.innerHTML = `
      <div style="font-family:var(--font-display);font-weight:700;font-size:18px;letter-spacing:0.06em;color:#f8fafc;">${titleText}</div>
      <div style="display:flex;gap:8px;align-items:center;">
        <span style="font-size:11px;color:#94a3b8;">LMB: Move/Stack • RMB: Split/Single</span>
      </div>
    `;
    const closeBtn = document.createElement('button');
    closeBtn.className = 'cb-btn';
    closeBtn.style.padding = '6px 14px';
    closeBtn.textContent = 'Close (E)';
    closeBtn.onclick = () => this.close();
    header.querySelector('div:last-child')!.appendChild(closeBtn);
    this.modal.appendChild(header);

    // Body grid
    const body = document.createElement('div');
    body.className = 'cb-scroll';
    body.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit, minmax(320px, 1fr));gap:18px;padding:18px;';
    this.modal.appendChild(body);

    // LEFT COLUMN: Backpack + Hotbar + Armor + Actions
    const leftCol = document.createElement('div');
    leftCol.style.cssText = 'display:flex;flex-direction:column;gap:14px;';

    // Armor + Utility Actions Row
    const topBar = document.createElement('div');
    topBar.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px;border-radius:10px;background:rgba(15,23,30,0.65);border:1px solid var(--border-subtle);';

    const armorBox = document.createElement('div');
    armorBox.style.cssText = 'display:flex;align-items:center;gap:8px;';
    armorBox.appendChild(
      this.renderSlotButton(
        armor[0],
        (r) => this.handleSlotInteraction(() => armor[0], (s) => (armor[0] = s), r, (id) => ITEMS[id]?.armorSlot === 'helmet'),
        'HELM'
      )
    );
    armorBox.appendChild(
      this.renderSlotButton(
        armor[1],
        (r) => this.handleSlotInteraction(() => armor[1], (s) => (armor[1] = s), r, (id) => ITEMS[id]?.armorSlot === 'chestplate'),
        'CHEST'
      )
    );

    const utilBtns = document.createElement('div');
    utilBtns.style.cssText = 'display:flex;gap:8px;';
    const sortBtn = document.createElement('button');
    sortBtn.className = 'cb-btn';
    sortBtn.style.padding = '7px 12px';
    sortBtn.style.fontSize = '12px';
    sortBtn.textContent = 'Sort Bag';
    sortBtn.onclick = () => this.sortInventory();

    const dropBtn = document.createElement('button');
    dropBtn.className = 'cb-btn cb-btn-danger';
    dropBtn.style.padding = '7px 12px';
    dropBtn.style.fontSize = '12px';
    dropBtn.textContent = 'Drop Held';
    dropBtn.onclick = () => {
      if (this.heldItem) {
        this.cb.onDropSlotItem(this.heldItem);
        this.heldItem = null;
        this.updateCursorGhost();
        this.render();
      }
    };
    utilBtns.append(sortBtn, dropBtn);
    topBar.append(armorBox, utilBtns);
    leftCol.appendChild(topBar);

    // Backpack 3x9
    const backpackLabel = document.createElement('div');
    backpackLabel.style.cssText = 'font-size:11px;font-weight:700;letter-spacing:0.08em;color:#94a3b8;text-transform:uppercase;';
    backpackLabel.textContent = 'Backpack';
    leftCol.appendChild(backpackLabel);

    const backpackGrid = document.createElement('div');
    backpackGrid.style.cssText = 'display:grid;grid-template-columns:repeat(9, minmax(0, 1fr));gap:5px;';
    for (let i = 9; i < 36; i++) {
      backpackGrid.appendChild(
        this.renderSlotButton(inv[i], (r) => this.handleSlotInteraction(() => inv[i], (s) => (inv[i] = s), r))
      );
    }
    leftCol.appendChild(backpackGrid);

    // Hotbar 1x9
    const hotbarLabel = document.createElement('div');
    hotbarLabel.style.cssText = 'font-size:11px;font-weight:700;letter-spacing:0.08em;color:#34d399;text-transform:uppercase;';
    hotbarLabel.textContent = 'Hotbar (Keys 1 - 9)';
    leftCol.appendChild(hotbarLabel);

    const hotbarGrid = document.createElement('div');
    hotbarGrid.style.cssText = 'display:grid;grid-template-columns:repeat(9, minmax(0, 1fr));gap:5px;';
    for (let i = 0; i < 9; i++) {
      hotbarGrid.appendChild(
        this.renderSlotButton(inv[i], (r) => this.handleSlotInteraction(() => inv[i], (s) => (inv[i] = s), r))
      );
    }
    leftCol.appendChild(hotbarGrid);
    body.appendChild(leftCol);

    // RIGHT COLUMN: Context Panel (Crafting / Furnace / Chest / Creative Catalog)
    const rightCol = document.createElement('div');
    rightCol.style.cssText = 'display:flex;flex-direction:column;gap:12px;background:rgba(15,23,30,0.58);border:1px solid var(--border-subtle);border-radius:12px;padding:14px;';

    if (this.mode === 'furnace' && this.activeTileEntity) {
      this.renderFurnacePanel(rightCol, this.activeTileEntity);
    } else if (this.mode === 'chest' && this.activeTileEntity) {
      this.renderChestPanel(rightCol, this.activeTileEntity);
    } else if (gameMode === 'creative' && this.mode === 'inventory') {
      this.renderCreativeCatalog(rightCol);
    } else {
      this.renderCraftingPanel(rightCol, discovered);
    }

    body.appendChild(rightCol);
  }

  private renderFurnacePanel(container: HTMLElement, te: TileEntityData) {
    container.innerHTML = `<div style="font-family:var(--font-display);font-weight:700;color:#fbbf24;">SMELTING & COOKING</div>
    <p style="margin:0;font-size:12px;color:#94a3b8;">Place Iron/Copper/Gold Ore, Sand, Clay, or Raw Meat in Input, and Coal or Wood in Fuel.</p>`;

    const row = document.createElement('div');
    row.style.cssText = 'display:flex;align-items:center;justify-content:center;gap:18px;padding:18px 0;';

    const leftSlots = document.createElement('div');
    leftSlots.style.cssText = 'display:flex;flex-direction:column;gap:10px;align-items:center;';
    leftSlots.appendChild(
      this.renderSlotButton(te.input ?? null, (r) =>
        this.handleSlotInteraction(() => te.input ?? null, (s) => (te.input = s), r), 'INPUT')
    );
    leftSlots.appendChild(
      this.renderSlotButton(te.fuel ?? null, (r) =>
        this.handleSlotInteraction(() => te.fuel ?? null, (s) => (te.fuel = s), r), 'FUEL')
    );

    const smeltBtn = document.createElement('button');
    smeltBtn.className = 'cb-btn cb-btn-amber';
    smeltBtn.textContent = 'Smelt ->';
    smeltBtn.onclick = () => this.processFurnaceSmelt(te);

    const outSlot = this.renderSlotButton(te.output ?? null, (r) =>
      this.handleSlotInteraction(() => te.output ?? null, (s) => (te.output = s), r), 'OUT');

    row.append(leftSlots, smeltBtn, outSlot);
    container.appendChild(row);
  }

  private processFurnaceSmelt(te: TileEntityData) {
    if (!te.input) return;
    const inDef = ITEMS[te.input.itemId];
    if (!inDef?.smeltResult) return;

    if ((te.fuelRemaining ?? 0) <= 0) {
      if (!te.fuel) return;
      const fuelDef = ITEMS[te.fuel.itemId];
      if (!fuelDef?.fuelTime) return;
      te.fuelRemaining = fuelDef.fuelTime;
      te.fuel.count--;
      if (te.fuel.count <= 0) te.fuel = null;
    }

    const resId = inDef.smeltResult;
    if (te.output && (te.output.itemId !== resId || te.output.count >= 64)) return;

    te.input.count--;
    if (te.input.count <= 0) te.input = null;
    if (!te.output) te.output = { itemId: resId, count: 1 };
    else te.output.count++;
    te.fuelRemaining = Math.max(0, (te.fuelRemaining ?? 10) - 10);

    this.cb.onInventoryChanged();
    this.render();
  }

  private renderChestPanel(container: HTMLElement, te: TileEntityData) {
    container.innerHTML = `<div style="font-family:var(--font-display);font-weight:700;color:#fbbf24;">STORAGE CHEST (18 SLOTS)</div>`;
    if (!te.slots) te.slots = new Array(18).fill(null);
    const grid = document.createElement('div');
    grid.style.cssText = 'display:grid;grid-template-columns:repeat(6, minmax(0, 1fr));gap:6px;';
    for (let i = 0; i < 18; i++) {
      grid.appendChild(
        this.renderSlotButton(te.slots[i], (r) =>
          this.handleSlotInteraction(() => te.slots![i], (s) => (te.slots![i] = s), r))
      );
    }
    container.appendChild(grid);
  }

  private renderCreativeCatalog(container: HTMLElement) {
    const search = document.createElement('input');
    search.className = 'cb-input';
    search.placeholder = 'Search blocks, tools, armor, food...';
    search.value = this.creativeFilter;
    search.oninput = () => {
      this.creativeFilter = search.value;
      this.render();
    };
    container.appendChild(search);

    const grid = document.createElement('div');
    grid.className = 'cb-scroll';
    grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill, minmax(52px, 1fr));gap:6px;max-height:330px;padding-right:4px;';

    const q = this.creativeFilter.trim().toLowerCase();
    for (const item of Object.values(ITEMS)) {
      if (q && !item.name.toLowerCase().includes(q)) continue;
      const el = document.createElement('div');
      el.className = 'inv-slot';
      el.title = `${item.name} (Click to take stack)`;
      const url = getItemIconUrl(item.id, this.atlasCanvas);
      el.innerHTML = `<img src="${url}" width="34" height="34" style="image-rendering:pixelated;" alt=""/>`;
      el.onclick = () => {
        this.heldItem = {
          itemId: item.id,
          count: item.stackSize,
          durability: item.maxDurability,
          maxDurability: item.maxDurability,
        };
        this.updateCursorGhost();
      };
      grid.appendChild(el);
    }
    container.appendChild(grid);
  }

  private renderCraftingPanel(container: HTMLElement, discovered: Set<string>) {
    const isTable = this.mode === 'crafting_table';
    const cats: Array<{ id: RecipeCategory | 'all'; label: string }> = [
      { id: 'all', label: 'All' },
      { id: 'basic', label: 'Basic' },
      { id: 'tools', label: 'Tools' },
      { id: 'building', label: 'Build' },
      { id: 'stations', label: 'Stations' },
      { id: 'equipment', label: 'Armor' },
      { id: 'food', label: 'Food' },
    ];

    const tabs = document.createElement('div');
    tabs.style.cssText = 'display:flex;flex-wrap:wrap;gap:5px;';
    for (const c of cats) {
      const b = document.createElement('button');
      b.className = 'cb-btn';
      b.style.cssText = `padding:5px 10px;font-size:11px;${this.selectedCategory === c.id ? 'border-color:#34d399;color:#34d399;' : ''}`;
      b.textContent = c.label;
      b.onclick = () => {
        this.selectedCategory = c.id;
        this.render();
      };
      tabs.appendChild(b);
    }
    container.appendChild(tabs);

    const visibleRecipes = RECIPES.filter((r) => {
      if (!isTable && r.requiresTable) return false;
      if (this.selectedCategory !== 'all' && r.category !== this.selectedCategory) return false;
      return discovered.has(r.id) || this.canCraft(r);
    });

    const list = document.createElement('div');
    list.className = 'cb-scroll';
    list.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill, minmax(56px, 1fr));gap:6px;max-height:190px;';
    for (const r of visibleRecipes) {
      const craftable = this.canCraft(r);
      const slot = document.createElement('div');
      slot.className = `inv-slot ${r.id === this.selectedRecipeId ? 'selected' : ''}`;
      slot.style.opacity = craftable ? '1' : '0.45';
      const outDef = ITEMS[r.outputItemId];
      slot.title = outDef?.name ?? r.outputItemId;
      slot.innerHTML = `
        <img src="${getItemIconUrl(r.outputItemId, this.atlasCanvas)}" width="34" height="34" style="image-rendering:pixelated;" alt=""/>
        ${r.outputCount > 1 ? `<span class="slot-count">${r.outputCount}</span>` : ''}
      `;
      slot.onclick = () => {
        this.selectedRecipeId = r.id;
        this.render();
      };
      list.appendChild(slot);
    }
    container.appendChild(list);

    // Recipe Preview & Craft Action
    const active = RECIPES.find((r) => r.id === this.selectedRecipeId) ?? visibleRecipes[0];
    if (active) {
      const outDef = ITEMS[active.outputItemId];
      const can = this.canCraft(active);
      const preview = document.createElement('div');
      preview.style.cssText = 'padding:12px;border-radius:10px;background:rgba(9,13,17,0.85);border:1px solid var(--border-subtle);display:flex;flex-direction:column;gap:10px;';

      const ingHtml = active.ingredients
        .map((ing) => {
          const owned = this.countItem(ing.itemId);
          const ok = owned >= ing.count;
          const name = ITEMS[ing.itemId]?.name ?? ing.itemId;
          return `<div style="display:flex;align-items:center;justify-content:space-between;font-size:12px;color:${ok ? '#a7f3d0' : '#fca5a5'};">
            <span style="display:flex;align-items:center;gap:6px;"><img src="${getItemIconUrl(ing.itemId, this.atlasCanvas)}" width="18" height="18" style="image-rendering:pixelated;" alt=""/>${name}</span>
            <span class="tabular-nums">${owned} / ${ing.count}</span>
          </div>`;
        })
        .join('');

      preview.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;">
          <div style="font-family:var(--font-display);font-weight:700;color:#f8fafc;">${outDef?.name ?? active.outputItemId} <span style="color:#fbbf24;">x${active.outputCount}</span></div>
          ${active.requiresTable && !isTable ? '<span style="font-size:11px;color:#f87171;">Needs Workbench</span>' : ''}
        </div>
        <div style="display:flex;flex-direction:column;gap:4px;">${ingHtml}</div>
      `;

      const btnRow = document.createElement('div');
      btnRow.style.cssText = 'display:flex;gap:8px;';
      const craft1 = document.createElement('button');
      craft1.className = 'cb-btn cb-btn-primary';
      craft1.style.flex = '1';
      craft1.disabled = !can;
      craft1.textContent = 'Craft';
      craft1.onclick = () => {
        if (this.cb.onCraftRecipe(active, 1)) this.render();
      };
      const craft5 = document.createElement('button');
      craft5.className = 'cb-btn';
      craft5.disabled = !can;
      craft5.textContent = 'Craft x5';
      craft5.onclick = () => {
        if (this.cb.onCraftRecipe(active, 5)) this.render();
      };
      btnRow.append(craft1, craft5);
      preview.appendChild(btnRow);
      container.appendChild(preview);
    } else if (!isTable) {
      const tip = document.createElement('div');
      tip.style.cssText = 'font-size:12px;color:#94a3b8;';
      tip.textContent = 'Craft a Crafting Workbench (4 Oak Planks) and place + right-click it to unlock advanced tools, armor, and building blocks!';
      container.appendChild(tip);
    }
  }
}
