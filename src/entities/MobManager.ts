import * as THREE from 'three';
import { GameMode } from '../types/GameTypes';
import { BlockId, BLOCKS } from '../world/Blocks';
import { BIOMES } from '../world/Biomes';
import { WorldManager } from '../world/WorldManager';
import { createMobRig, MobRig } from './MobModels';

export interface MobEntity {
  id: number;
  kind: string;
  hostile: boolean;
  isBaby: boolean;
  rig: MobRig;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  yaw: number;
  hp: number;
  maxHp: number;
  wanderTimer: number;
  wanderAngle: number;
  hurtFlash: number;
  attackCooldown: number;
  windupTimer: number;
  breedCooldown: number;
  loveTimer: number;
  soundTimer: number;
  animPhase: number;
}

export interface DroppedItemEntity {
  id: number;
  itemId: string;
  count: number;
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  age: number;
}

interface BurstParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

const HOSTILE_KINDS = ['shadow_stalker', 'crag_brute', 'moss_crawler', 'cinder_imp'];

export class MobManager {
  readonly group = new THREE.Group();
  mobs: MobEntity[] = [];
  drops: DroppedItemEntity[] = [];
  private particles: BurstParticle[] = [];

  private nextId = 1;
  private spawnTimer = 2.0;
  private dropGeo = new THREE.BoxGeometry(0.28, 0.28, 0.28);
  private particleGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);

  constructor(scene: THREE.Scene) {
    scene.add(this.group);
  }

  spawnDrop(itemId: string, count: number, x: number, y: number, z: number, colorHex = '#cbd5e1') {
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: 0.65,
      metalness: 0.15,
    });
    const mesh = new THREE.Mesh(this.dropGeo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    this.group.add(mesh);

    this.drops.push({
      id: this.nextId++,
      itemId,
      count,
      mesh,
      pos: new THREE.Vector3(x, y, z),
      vel: new THREE.Vector3((Math.random() - 0.5) * 2.6, 3.2, (Math.random() - 0.5) * 2.6),
      age: 0,
    });
  }

  spawnBlockParticles(x: number, y: number, z: number, colorHex: string, count = 10) {
    const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.85 });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.particleGeo, mat);
      m.position.set(
        x + 0.2 + Math.random() * 0.6,
        y + 0.2 + Math.random() * 0.6,
        z + 0.2 + Math.random() * 0.6
      );
      this.group.add(m);
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 4.5,
          1.8 + Math.random() * 3.2,
          (Math.random() - 0.5) * 4.5
        ),
        life: 0.55 + Math.random() * 0.35,
        maxLife: 0.9,
      });
    }
  }

  spawnMob(kind: string, x: number, y: number, z: number, isBaby = false, difficultyMult = 1): MobEntity {
    const hostile = HOSTILE_KINDS.includes(kind);
    const rig = createMobRig(kind, isBaby ? 0.58 : 1.0);
    rig.group.position.set(x, y, z);
    this.group.add(rig.group);

    const baseHp =
      kind === 'crag_brute' ? 28 :
      kind === 'shadow_stalker' ? 22 :
      hostile ? 16 :
      kind === 'horse' ? 18 : 10;

    const mob: MobEntity = {
      id: this.nextId++,
      kind,
      hostile,
      isBaby,
      rig,
      pos: new THREE.Vector3(x, y, z),
      vel: new THREE.Vector3(),
      yaw: Math.random() * Math.PI * 2,
      hp: Math.round(baseHp * (hostile ? difficultyMult : 1)),
      maxHp: Math.round(baseHp * (hostile ? difficultyMult : 1)),
      wanderTimer: 1 + Math.random() * 3,
      wanderAngle: Math.random() * Math.PI * 2,
      hurtFlash: 0,
      attackCooldown: 0,
      windupTimer: 0,
      breedCooldown: 0,
      loveTimer: 0,
      soundTimer: 4 + Math.random() * 10,
      animPhase: Math.random() * 6,
    };
    this.mobs.push(mob);
    return mob;
  }

  raycastMob(origin: THREE.Vector3, dir: THREE.Vector3, maxDist = 4.2): MobEntity | null {
    let best: MobEntity | null = null;
    let bestDist = maxDist;
    const toMob = new THREE.Vector3();

    for (const m of this.mobs) {
      const center = new THREE.Vector3(m.pos.x, m.pos.y + m.rig.height * 0.55, m.pos.z);
      toMob.subVectors(center, origin);
      const proj = toMob.dot(dir);
      if (proj < 0 || proj > bestDist) continue;
      const closestSq = toMob.lengthSq() - proj * proj;
      const hitRad = m.rig.radius + 0.3;
      if (closestSq <= hitRad * hitRad) {
        bestDist = proj;
        best = m;
      }
    }
    return best;
  }

  damageMob(mob: MobEntity, damage: number, knockDir: THREE.Vector3): { killed: boolean; drops: Array<{ itemId: string; count: number; color: string }> } {
    mob.hp -= damage;
    mob.hurtFlash = 0.28;
    mob.vel.x += knockDir.x * 5.2;
    mob.vel.z += knockDir.z * 5.2;
    mob.vel.y = 3.5;

    if (mob.hp <= 0) {
      this.spawnBlockParticles(mob.pos.x - 0.4, mob.pos.y + 0.4, mob.pos.z - 0.4, mob.hostile ? '#a855f7' : '#f8fafc', 12);
      const drops: Array<{ itemId: string; count: number; color: string }> = [];
      if (mob.kind === 'cow') {
        drops.push({ itemId: 'item_raw_beef', count: 1 + Math.floor(Math.random() * 2), color: '#b91c1c' });
        drops.push({ itemId: 'item_leather', count: 1, color: '#92400e' });
      } else if (mob.kind === 'sheep') {
        drops.push({ itemId: 'block_wool', count: 1, color: '#f8fafc' });
        drops.push({ itemId: 'item_raw_mutton', count: 1, color: '#be123c' });
      } else if (mob.kind === 'pig') {
        drops.push({ itemId: 'item_raw_pork', count: 1 + Math.floor(Math.random() * 2), color: '#f43f5e' });
      } else if (mob.kind === 'chicken') {
        drops.push({ itemId: 'item_raw_chicken', count: 1, color: '#fb7185' });
        drops.push({ itemId: 'item_feather', count: 1 + Math.floor(Math.random() * 2), color: '#f1f5f9' });
      } else if (mob.kind === 'rabbit') {
        drops.push({ itemId: 'item_leather', count: 1, color: '#a16207' });
      } else if (mob.kind === 'shadow_stalker') {
        drops.push({ itemId: 'item_aether_shard', count: 1 + Math.floor(Math.random() * 2), color: '#8b5cf6' });
      } else if (mob.kind === 'crag_brute') {
        drops.push({ itemId: 'item_iron_ingot', count: 1, color: '#cbd5e1' });
        drops.push({ itemId: 'item_coal', count: 2, color: '#1e293b' });
      } else {
        drops.push({ itemId: 'item_bone', count: 1, color: '#e2e8f0' });
      }
      this.removeMob(mob);
      return { killed: true, drops };
    }
    return { killed: false, drops: [] };
  }

  tryFeedOrBreed(mob: MobEntity): boolean {
    if (mob.hostile || mob.isBaby || mob.breedCooldown > 0) return false;
    mob.loveTimer = 10;
    mob.breedCooldown = 25;
    this.spawnBlockParticles(mob.pos.x - 0.3, mob.pos.y + mob.rig.height, mob.pos.z - 0.3, '#fb7185', 6);

    // Look for a nearby partner of the same kind in love state
    for (const other of this.mobs) {
      if (other.id !== mob.id && other.kind === mob.kind && other.loveTimer > 0 && other.pos.distanceTo(mob.pos) < 8) {
        mob.loveTimer = 0;
        other.loveTimer = 0;
        this.spawnMob(mob.kind, (mob.pos.x + other.pos.x) * 0.5, mob.pos.y + 0.5, (mob.pos.z + other.pos.z) * 0.5, true);
        return true;
      }
    }
    return true;
  }

  private removeMob(mob: MobEntity) {
    this.group.remove(mob.rig.group);
    for (const m of mob.rig.bodyMeshes) {
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    }
    mob.rig.shadowMesh.geometry.dispose();
    (mob.rig.shadowMesh.material as THREE.Material).dispose();
    this.mobs = this.mobs.filter((x) => x.id !== mob.id);
  }

  update(
    dt: number,
    world: WorldManager,
    playerPos: THREE.Vector3,
    gameMode: GameMode,
    timeOfDay: number,
    callbacks: {
      onPickupItem: (itemId: string, count: number) => boolean;
      onPlayerDamaged: (amount: number, sourcePos: THREE.Vector3) => void;
      onAnimalSound: (kind: string) => void;
      onHostileSound: () => void;
    }
  ) {
    const isNight = timeOfDay < 0.23 || timeOfDay > 0.77;
    const isHardcore = gameMode === 'hardcore';
    const isPeaceful = gameMode === 'peaceful' || gameMode === 'creative';

    // Spawning & Despawning
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = 3.2;
      const friendlyCount = this.mobs.filter((m) => !m.hostile).length;
      const hostileCount = this.mobs.filter((m) => m.hostile).length;

      if (friendlyCount < 14) {
        const ang = Math.random() * Math.PI * 2;
        const dist = 14 + Math.random() * 24;
        const sx = Math.round(playerPos.x + Math.cos(ang) * dist);
        const sz = Math.round(playerPos.z + Math.sin(ang) * dist);
        const sy = world.getSurfaceHeightAt(sx, sz);
        const bBelow = world.getBlock(sx, sy - 1, sz);
        if (bBelow !== BlockId.WATER && bBelow !== BlockId.LAVA && bBelow !== BlockId.AIR) {
          const biome = world.getBiomeAt(sx, sz);
          const list = BIOMES[biome].friendlyMobs;
          if (list.length > 0) {
            const kind = list[Math.floor(Math.random() * list.length)];
            this.spawnMob(kind, sx + 0.5, sy, sz + 0.5);
          }
        }
      }

      if (!isPeaceful && (isNight || playerPos.y < 26) && hostileCount < (isHardcore ? 10 : 6)) {
        const ang = Math.random() * Math.PI * 2;
        const dist = 16 + Math.random() * 20;
        const sx = Math.round(playerPos.x + Math.cos(ang) * dist);
        const sz = Math.round(playerPos.z + Math.sin(ang) * dist);
        const sy = world.getSurfaceHeightAt(sx, sz);
        const bBelow = world.getBlock(sx, sy - 1, sz);
        if (bBelow !== BlockId.WATER && bBelow !== BlockId.LAVA && bBelow !== BlockId.AIR) {
          const kind = HOSTILE_KINDS[Math.floor(Math.random() * HOSTILE_KINDS.length)];
          this.spawnMob(kind, sx + 0.5, sy, sz + 0.5, false, isHardcore ? 1.45 : 1.0);
        }
      }
    }

    // Update Mobs
    for (let i = this.mobs.length - 1; i >= 0; i--) {
      const m = this.mobs[i];
      const distToPlayer = m.pos.distanceTo(playerPos);
      if (distToPlayer > 68) {
        this.removeMob(m);
        continue;
      }

      // Despawn hostile mobs gradually in peaceful or bright sunlight (except crag_brute)
      if (m.hostile && isPeaceful) {
        this.removeMob(m);
        continue;
      }

      if (m.hurtFlash > 0) {
        m.hurtFlash = Math.max(0, m.hurtFlash - dt);
        for (const bm of m.rig.bodyMeshes) {
          const mat = bm.material as THREE.MeshStandardMaterial;
          if (m.hurtFlash > 0) mat.emissive.set('#ef4444');
          else mat.emissive.set('#000000');
        }
      }

      if (m.breedCooldown > 0) m.breedCooldown -= dt;
      if (m.loveTimer > 0) m.loveTimer -= dt;
      if (m.attackCooldown > 0) m.attackCooldown -= dt;

      // Ambient sound
      m.soundTimer -= dt;
      if (m.soundTimer <= 0) {
        m.soundTimer = 7 + Math.random() * 12;
        if (distToPlayer < 22) {
          if (m.hostile) callbacks.onHostileSound();
          else callbacks.onAnimalSound(m.kind);
        }
      }

      let moveSpeed = m.isBaby ? 1.7 : 1.4;
      let targetYaw = m.wanderAngle;

      if (m.hostile && !isPeaceful && distToPlayer < 18) {
        const dx = playerPos.x - m.pos.x;
        const dz = playerPos.z - m.pos.z;
        targetYaw = Math.atan2(dx, dz);
        moveSpeed = m.kind === 'shadow_stalker' ? 3.5 : 2.7;
        if (isHardcore) moveSpeed *= 1.2;

        if (distToPlayer < 1.85 && m.attackCooldown <= 0) {
          if (m.windupTimer <= 0) {
            m.windupTimer = 0.28; // visible windup telegraph
          }
        }
        if (m.windupTimer > 0) {
          m.windupTimer -= dt;
          m.rig.head.rotation.x = -0.35;
          if (m.windupTimer <= 0 && distToPlayer < 2.2) {
            const baseDmg = m.kind === 'crag_brute' ? 4.5 : 3.0;
            callbacks.onPlayerDamaged(isHardcore ? baseDmg * 1.5 : baseDmg, m.pos);
            m.attackCooldown = isHardcore ? 1.0 : 1.35;
            m.rig.head.rotation.x = 0;
          }
        }
      } else {
        m.wanderTimer -= dt;
        if (m.wanderTimer <= 0) {
          m.wanderTimer = 2.0 + Math.random() * 3.5;
          m.wanderAngle = Math.random() * Math.PI * 2;
        }
        if (m.wanderTimer < 1.0) moveSpeed = 0; // pause and graze
      }

      m.yaw = targetYaw;
      const vx = Math.sin(m.yaw) * moveSpeed;
      const vz = Math.cos(m.yaw) * moveSpeed;

      // Gravity & Terrain Step
      m.vel.y -= 20 * dt;
      m.vel.x = THREE.MathUtils.lerp(m.vel.x, vx, 0.16);
      m.vel.z = THREE.MathUtils.lerp(m.vel.z, vz, 0.16);

      const nextX = m.pos.x + m.vel.x * dt;
      const nextZ = m.pos.z + m.vel.z * dt;
      const bx = Math.floor(nextX);
      const bz = Math.floor(nextZ);
      const footY = Math.floor(m.pos.y + 0.1);
      const blockedAhead = BLOCKS[world.getBlock(bx, footY, bz)].solid;
      const headClear = !BLOCKS[world.getBlock(bx, footY + 1, bz)].solid && !BLOCKS[world.getBlock(bx, footY + 2, bz)].solid;

      if (blockedAhead && headClear && m.vel.y <= 0.1) {
        m.vel.y = 6.2; // auto step/jump up 1 block
      } else if (!blockedAhead) {
        m.pos.x = nextX;
        m.pos.z = nextZ;
      } else {
        m.wanderAngle += Math.PI * 0.7;
      }

      m.pos.y += m.vel.y * dt;
      const groundBlock = world.getBlock(Math.floor(m.pos.x), Math.floor(m.pos.y), Math.floor(m.pos.z));
      if (BLOCKS[groundBlock].solid) {
        m.pos.y = Math.floor(m.pos.y) + 1;
        m.vel.y = 0;
      }

      // Update Rig transform & limb animation
      m.rig.group.position.copy(m.pos);
      m.rig.group.rotation.y = m.yaw;

      const horizSpeed = Math.hypot(m.vel.x, m.vel.z);
      if (horizSpeed > 0.2) {
        m.animPhase += dt * horizSpeed * 4.5;
        const swing = Math.sin(m.animPhase) * 0.55;
        m.rig.legs.forEach((leg, idx) => {
          leg.rotation.x = idx % 2 === 0 ? swing : -swing;
        });
        if (m.rig.wings) {
          m.rig.wings.forEach((w, idx) => {
            w.rotation.z = (idx === 0 ? 1 : -1) * (0.25 + Math.abs(Math.sin(m.animPhase * 1.4)) * 0.55);
          });
        }
      } else {
        m.rig.legs.forEach((leg) => {
          leg.rotation.x = THREE.MathUtils.lerp(leg.rotation.x, 0, 0.2);
        });
      }
    }

    // Update Dropped Items
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.age += dt;
      d.vel.y -= 18 * dt;
      d.pos.addScaledVector(d.vel, dt);
      const bAt = world.getBlock(Math.floor(d.pos.x), Math.floor(d.pos.y - 0.14), Math.floor(d.pos.z));
      if (BLOCKS[bAt].solid) {
        d.pos.y = Math.floor(d.pos.y - 0.14) + 1.15;
        d.vel.set(0, 0, 0);
      }

      const dist = d.pos.distanceTo(playerPos);
      if (d.age > 0.35 && dist < 2.6) {
        d.pos.lerp(new THREE.Vector3(playerPos.x, playerPos.y + 0.9, playerPos.z), 0.22);
        if (dist < 1.25) {
          if (callbacks.onPickupItem(d.itemId, d.count)) {
            this.group.remove(d.mesh);
            (d.mesh.material as THREE.Material).dispose();
            this.drops.splice(i, 1);
            continue;
          }
        }
      }

      if (d.age > 180) {
        this.group.remove(d.mesh);
        (d.mesh.material as THREE.Material).dispose();
        this.drops.splice(i, 1);
        continue;
      }

      d.mesh.position.set(d.pos.x, d.pos.y + Math.sin(d.age * 3.5) * 0.08, d.pos.z);
      d.mesh.rotation.y += dt * 2.2;
    }

    // Update Particle Bursts
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.group.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.y -= 16 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      const s = Math.max(0.1, p.life / p.maxLife);
      p.mesh.scale.setScalar(s);
    }
  }

  dispose() {
    for (const m of [...this.mobs]) this.removeMob(m);
    for (const d of this.drops) {
      this.group.remove(d.mesh);
      (d.mesh.material as THREE.Material).dispose();
    }
    this.drops = [];
    for (const p of this.particles) this.group.remove(p.mesh);
    this.particles = [];
    this.dropGeo.dispose();
    this.particleGeo.dispose();
  }
}
