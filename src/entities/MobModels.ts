import * as THREE from 'three';

export interface MobRig {
  group: THREE.Group;
  head: THREE.Object3D;
  legs: THREE.Object3D[];
  wings?: THREE.Object3D[];
  bodyMeshes: THREE.Mesh[];
  shadowMesh: THREE.Mesh;
  height: number;
  radius: number;
}

let sharedShadowTex: THREE.CanvasTexture | null = null;
function getContactShadowTexture(): THREE.CanvasTexture {
  if (sharedShadowTex) return sharedShadowTex;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  grad.addColorStop(0, 'rgba(0,0,0,0.52)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  sharedShadowTex = new THREE.CanvasTexture(c);
  return sharedShadowTex;
}

function makePart(
  w: number,
  h: number,
  d: number,
  color: string,
  roughness = 0.85,
  metalness = 0.05,
  emissive?: string
): THREE.Mesh {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    emissive: emissive ? new THREE.Color(emissive) : new THREE.Color(0x000000),
    emissiveIntensity: emissive ? 0.9 : 0,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function addEyes(head: THREE.Object3D, zPos: number, yPos: number, spread: number, color: string, glowing = false) {
  const eyeL = makePart(0.08, 0.08, 0.05, color, 0.25, 0.1, glowing ? color : undefined);
  eyeL.position.set(-spread, yPos, zPos);
  const eyeR = makePart(0.08, 0.08, 0.05, color, 0.25, 0.1, glowing ? color : undefined);
  eyeR.position.set(spread, yPos, zPos);
  head.add(eyeL, eyeR);
}

export function createMobRig(kind: string, scale = 1): MobRig {
  const group = new THREE.Group();
  const bodyMeshes: THREE.Mesh[] = [];
  const legs: THREE.Object3D[] = [];
  const wings: THREE.Object3D[] = [];
  let head: THREE.Object3D = new THREE.Group();
  let height = 1.2;
  let radius = 0.45;

  const track = (m: THREE.Mesh) => {
    bodyMeshes.push(m);
    return m;
  };

  // Contact shadow grounded at y=0.02
  const shadowGeo = new THREE.PlaneGeometry(1.1, 1.1);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: getContactShadowTexture(),
    transparent: true,
    depthWrite: false,
  });
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.02;
  group.add(shadowMesh);

  if (kind === 'cow' || kind === 'pig' || kind === 'sheep' || kind === 'horse') {
    const isHorse = kind === 'horse';
    const isSheep = kind === 'sheep';
    const isPig = kind === 'pig';
    const torsoCol = isHorse ? '#8b5a2b' : isSheep ? '#f1f5f9' : isPig ? '#f4a4b8' : '#5c3c24';
    const legCol = isHorse ? '#5c3a1b' : isSheep ? '#cbd5e1' : isPig ? '#e88aa1' : '#3e2716';
    const legH = isHorse ? 0.72 : isPig ? 0.36 : 0.48;
    const bodyW = isSheep ? 0.72 : isPig ? 0.56 : 0.65;
    const bodyH = isSheep ? 0.64 : isPig ? 0.48 : 0.58;
    const bodyL = isHorse ? 1.25 : isPig ? 0.92 : 1.08;

    const torso = track(makePart(bodyW, bodyH, bodyL, torsoCol, isSheep ? 0.95 : 0.8));
    torso.position.set(0, legH + bodyH * 0.5, 0);
    group.add(torso);

    // Secondary details: spots / fleece / saddle
    if (kind === 'cow') {
      const spot = track(makePart(bodyW + 0.02, 0.28, 0.42, '#f8fafc', 0.85));
      spot.position.set(0, legH + bodyH * 0.58, 0.12);
      group.add(spot);
    } else if (isHorse) {
      const mane = track(makePart(0.14, 0.45, 0.22, '#2d1c0d', 0.9));
      mane.position.set(0, legH + bodyH + 0.25, bodyL * 0.35);
      group.add(mane);
    }

    // 4 articulated legs
    const legOffsets: Array<[number, number]> = [
      [-bodyW * 0.32, bodyL * 0.32],
      [bodyW * 0.32, bodyL * 0.32],
      [-bodyW * 0.32, -bodyL * 0.32],
      [bodyW * 0.32, -bodyL * 0.32],
    ];
    for (const [lx, lz] of legOffsets) {
      const pivot = new THREE.Group();
      pivot.position.set(lx, legH, lz);
      const legMesh = track(makePart(0.18, legH, 0.18, legCol, 0.88));
      legMesh.position.y = -legH * 0.5;
      pivot.add(legMesh);
      group.add(pivot);
      legs.push(pivot);
    }

    // Head + Snout + Ears/Horns
    head = new THREE.Group();
    head.position.set(0, legH + bodyH * (isHorse ? 1.15 : 0.72), bodyL * 0.54);
    const headSize = isPig ? 0.44 : 0.48;
    const headMesh = track(makePart(headSize, headSize, headSize, isSheep ? '#e2e8f0' : torsoCol, 0.78));
    head.add(headMesh);
    addEyes(head, headSize * 0.51, 0.05, 0.12, '#0f172a');

    const snout = track(makePart(0.28, 0.18, 0.14, isPig ? '#f9a8d4' : '#d6b29a', 0.7));
    snout.position.set(0, -0.08, headSize * 0.5 + 0.05);
    head.add(snout);

    if (kind === 'cow') {
      const hornL = track(makePart(0.08, 0.18, 0.08, '#e2e8f0', 0.4, 0.2));
      hornL.position.set(-0.22, 0.26, 0);
      const hornR = track(makePart(0.08, 0.18, 0.08, '#e2e8f0', 0.4, 0.2));
      hornR.position.set(0.22, 0.26, 0);
      head.add(hornL, hornR);
    }

    // Tail
    const tail = track(makePart(0.1, 0.34, 0.1, legCol, 0.9));
    tail.position.set(0, legH + bodyH * 0.5, -bodyL * 0.54);
    tail.rotation.x = 0.3;
    group.add(tail, head);
    height = isHorse ? 1.65 : 1.15;
    radius = 0.52;
  } else if (kind === 'chicken' || kind === 'rabbit') {
    const isRabbit = kind === 'rabbit';
    const col = isRabbit ? '#d6cfc2' : '#f8fafc';
    const body = track(makePart(isRabbit ? 0.34 : 0.38, 0.34, isRabbit ? 0.48 : 0.44, col, 0.85));
    body.position.set(0, 0.36, 0);
    group.add(body);

    const legCol = isRabbit ? '#b8b0a2' : '#f59e0b';
    for (const lx of [-0.11, 0.11]) {
      const pivot = new THREE.Group();
      pivot.position.set(lx, 0.2, 0);
      const lm = track(makePart(0.09, 0.2, 0.09, legCol, 0.7));
      lm.position.y = -0.1;
      pivot.add(lm);
      group.add(pivot);
      legs.push(pivot);
    }

    head = new THREE.Group();
    head.position.set(0, 0.58, 0.22);
    head.add(track(makePart(0.28, 0.28, 0.28, col, 0.82)));
    addEyes(head, 0.15, 0.04, 0.08, isRabbit ? '#be123c' : '#0f172a');

    if (isRabbit) {
      const earL = track(makePart(0.08, 0.26, 0.06, col, 0.85));
      earL.position.set(-0.08, 0.24, -0.04);
      const earR = track(makePart(0.08, 0.26, 0.06, col, 0.85));
      earR.position.set(0.08, 0.24, -0.04);
      head.add(earL, earR);
    } else {
      const beak = track(makePart(0.14, 0.08, 0.14, '#f59e0b', 0.4));
      beak.position.set(0, -0.02, 0.18);
      const comb = track(makePart(0.08, 0.1, 0.16, '#ef4444', 0.7));
      comb.position.set(0, 0.18, 0.02);
      head.add(beak, comb);

      for (const sx of [-0.23, 0.23]) {
        const wp = new THREE.Group();
        wp.position.set(sx, 0.45, 0);
        const wm = track(makePart(0.07, 0.24, 0.34, '#e2e8f0', 0.85));
        wm.position.y = -0.08;
        wp.add(wm);
        group.add(wp);
        wings.push(wp);
      }
    }
    group.add(head);
    height = 0.85;
    radius = 0.3;
  } else if (kind === 'shadow_stalker') {
    // Tall original nocturnal obsidian-violet hunter with glowing eyes & shoulder spikes
    const legH = 0.82;
    for (const lx of [-0.18, 0.18]) {
      const pivot = new THREE.Group();
      pivot.position.set(lx, legH, 0);
      const lm = track(makePart(0.18, legH, 0.18, '#1e1b2e', 0.55, 0.3));
      lm.position.y = -legH * 0.5;
      pivot.add(lm);
      group.add(pivot);
      legs.push(pivot);
    }
    const torso = track(makePart(0.54, 0.88, 0.34, '#2a1f3d', 0.45, 0.35));
    torso.position.set(0, legH + 0.44, 0);
    const chestCore = track(makePart(0.24, 0.28, 0.38, '#a855f7', 0.2, 0.1, '#9333ea'));
    chestCore.position.set(0, legH + 0.52, 0);
    group.add(torso, chestCore);

    for (const sx of [-0.38, 0.38]) {
      const arm = new THREE.Group();
      arm.position.set(sx, legH + 0.8, 0);
      const am = track(makePart(0.16, 0.82, 0.16, '#1e1b2e', 0.5, 0.25));
      am.position.y = -0.35;
      arm.add(am);
      group.add(arm);
      legs.push(arm);
    }

    head = new THREE.Group();
    head.position.set(0, legH + 1.12, 0);
    head.add(track(makePart(0.46, 0.46, 0.46, '#141120', 0.4, 0.3)));
    addEyes(head, 0.24, 0.04, 0.11, '#e879f9', true);
    const crownL = track(makePart(0.08, 0.26, 0.08, '#c084fc', 0.25, 0.2, '#a855f7'));
    crownL.position.set(-0.18, 0.32, 0);
    const crownR = track(makePart(0.08, 0.26, 0.08, '#c084fc', 0.25, 0.2, '#a855f7'));
    crownR.position.set(0.18, 0.32, 0);
    head.add(crownL, crownR);
    group.add(head);
    height = 2.15;
    radius = 0.42;
  } else if (kind === 'crag_brute') {
    // Heavy rocky mountain/cave golem
    const legH = 0.65;
    for (const lx of [-0.26, 0.26]) {
      const pivot = new THREE.Group();
      pivot.position.set(lx, legH, 0);
      const lm = track(makePart(0.28, legH, 0.28, '#475569', 0.92, 0.1));
      lm.position.y = -legH * 0.5;
      pivot.add(lm);
      group.add(pivot);
      legs.push(pivot);
    }
    const torso = track(makePart(0.95, 0.85, 0.62, '#64748b', 0.92, 0.08));
    torso.position.set(0, legH + 0.45, 0);
    const crystal = track(makePart(0.26, 0.26, 0.66, '#fb7185', 0.2, 0.2, '#e11d48'));
    crystal.position.set(0.15, legH + 0.55, 0);
    group.add(torso, crystal);

    for (const sx of [-0.62, 0.62]) {
      const arm = new THREE.Group();
      arm.position.set(sx, legH + 0.78, 0);
      const am = track(makePart(0.24, 0.76, 0.24, '#475569', 0.9, 0.1));
      am.position.y = -0.34;
      arm.add(am);
      group.add(arm);
      legs.push(arm);
    }

    head = new THREE.Group();
    head.position.set(0, legH + 1.05, 0.08);
    head.add(track(makePart(0.5, 0.42, 0.48, '#525f70', 0.9, 0.1)));
    addEyes(head, 0.25, 0.04, 0.12, '#fb923c', true);
    group.add(head);
    height = 1.95;
    radius = 0.58;
  } else {
    // Moss Crawler / Cinder Imp compact quadruped
    const isImp = kind === 'cinder_imp';
    const col = isImp ? '#ea580c' : '#3f6212';
    const acc = isImp ? '#fde047' : '#84cc16';
    const body = track(makePart(0.58, 0.42, 0.78, col, 0.78, isImp ? 0.25 : 0.05, isImp ? '#c2410c' : undefined));
    body.position.set(0, 0.52, 0);
    group.add(body);
    for (const [lx, lz] of [[-0.24, 0.26], [0.24, 0.26], [-0.24, -0.26], [0.24, -0.26]]) {
      const pivot = new THREE.Group();
      pivot.position.set(lx, 0.34, lz);
      const lm = track(makePart(0.14, 0.34, 0.14, col, 0.8));
      lm.position.y = -0.17;
      pivot.add(lm);
      group.add(pivot);
      legs.push(pivot);
    }
    head = new THREE.Group();
    head.position.set(0, 0.62, 0.46);
    head.add(track(makePart(0.38, 0.34, 0.36, col, 0.75)));
    addEyes(head, 0.19, 0.04, 0.1, acc, true);
    group.add(head);
    height = 0.95;
    radius = 0.42;
  }

  group.scale.setScalar(scale);
  shadowMesh.scale.setScalar(radius * 2.1);

  return { group, head, legs, wings, bodyMeshes, shadowMesh, height: height * scale, radius: radius * scale };
}
