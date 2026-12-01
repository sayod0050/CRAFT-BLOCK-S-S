import * as THREE from 'three';
import { WeatherType } from '../types/GameTypes';

const _skyDay = new THREE.Color('#6ec0ff');
const _skySunrise = new THREE.Color('#f58a51');
const _skySunset = new THREE.Color('#e0635a');
const _skyNight = new THREE.Color('#091020');
const _skyStorm = new THREE.Color('#354454');
const _tmpSky = new THREE.Color();
const _tmpFog = new THREE.Color();
const _mat4 = new THREE.Matrix4();
const _vec3 = new THREE.Vector3();

export class SkyWeatherSystem {
  readonly group = new THREE.Group();
  readonly sunLight: THREE.DirectionalLight;
  readonly hemiLight: THREE.HemisphereLight;
  readonly fog: THREE.Fog;

  private sunMesh: THREE.Mesh;
  private moonMesh: THREE.Mesh;
  private starsPoints: THREE.Points;
  private cloudMesh: THREE.InstancedMesh;
  private cloudOffsets: Array<{ x: number; z: number; sx: number; sz: number; y: number }> = [];

  private weatherPoints: THREE.Points;
  private weatherPositions: Float32Array;
  private weatherMat: THREE.PointsMaterial;
  private weatherCount = 1200;

  private lightningTimer = 8;
  private lightningFlash = 0;

  constructor(scene: THREE.Scene, shadowsEnabled: boolean) {
    this.fog = new THREE.Fog('#8acdff', 26, 92);
    scene.fog = this.fog;
    scene.background = _skyDay.clone();

    // Warm key sun light + cool hemisphere fill
    this.sunLight = new THREE.DirectionalLight('#fff4de', 1.45);
    this.sunLight.castShadow = shadowsEnabled;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 140;
    const d = 38;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    scene.add(this.sunLight);
    scene.add(this.sunLight.target);

    this.hemiLight = new THREE.HemisphereLight('#9ad1ff', '#4b5548', 0.72);
    scene.add(this.hemiLight);

    // Sun & Moon
    const sunGeo = new THREE.BoxGeometry(10, 10, 2);
    const sunMat = new THREE.MeshBasicMaterial({ color: '#fef08a', fog: false });
    this.sunMesh = new THREE.Mesh(sunGeo, sunMat);
    this.group.add(this.sunMesh);

    const moonGeo = new THREE.BoxGeometry(7.5, 7.5, 2);
    const moonMat = new THREE.MeshBasicMaterial({ color: '#e2e8f0', fog: false });
    this.moonMesh = new THREE.Mesh(moonGeo, moonMat);
    this.group.add(this.moonMesh);

    // Stars
    const starCount = 450;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 0.9 + 0.1);
      const r = 135;
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi);
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      color: '#f8fafc',
      size: 1.1,
      transparent: true,
      opacity: 0,
      fog: false,
    });
    this.starsPoints = new THREE.Points(starGeo, starMat);
    this.group.add(this.starsPoints);

    // Volumetric-style Voxel Clouds (InstancedMesh)
    const cloudCount = 42;
    const cloudGeo = new THREE.BoxGeometry(1, 1, 1);
    const cloudMat = new THREE.MeshLambertMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.88,
      fog: true,
    });
    this.cloudMesh = new THREE.InstancedMesh(cloudGeo, cloudMat, cloudCount);
    this.cloudMesh.frustumCulled = false;
    for (let i = 0; i < cloudCount; i++) {
      this.cloudOffsets.push({
        x: (Math.random() - 0.5) * 180,
        z: (Math.random() - 0.5) * 180,
        y: 74 + Math.random() * 6,
        sx: 8 + Math.random() * 14,
        sz: 6 + Math.random() * 10,
      });
    }
    this.group.add(this.cloudMesh);

    // Weather Particle System (Rain / Snow)
    this.weatherPositions = new Float32Array(this.weatherCount * 3);
    for (let i = 0; i < this.weatherCount; i++) {
      this.weatherPositions[i * 3] = (Math.random() - 0.5) * 44;
      this.weatherPositions[i * 3 + 1] = Math.random() * 28;
      this.weatherPositions[i * 3 + 2] = (Math.random() - 0.5) * 44;
    }
    const wGeo = new THREE.BufferGeometry();
    wGeo.setAttribute('position', new THREE.BufferAttribute(this.weatherPositions, 3));
    this.weatherMat = new THREE.PointsMaterial({
      color: '#bae6fd',
      size: 0.22,
      transparent: true,
      opacity: 0.72,
    });
    this.weatherPoints = new THREE.Points(wGeo, this.weatherMat);
    this.weatherPoints.visible = false;
    this.weatherPoints.frustumCulled = false;
    this.group.add(this.weatherPoints);

    scene.add(this.group);
  }

  update(
    dt: number,
    elapsed: number,
    timeOfDay: number,
    weather: WeatherType,
    playerPos: THREE.Vector3,
    renderDistance: number,
    scene: THREE.Scene,
    onThunder?: () => void
  ) {
    // 0.0 = midnight, 0.25 = sunrise, 0.5 = noon, 0.75 = sunset
    const sunAngle = (timeOfDay - 0.25) * Math.PI * 2;
    const sunSin = Math.sin(sunAngle);
    const sunCos = Math.cos(sunAngle);

    const orbitR = 115;
    this.sunMesh.position.set(
      playerPos.x + sunCos * orbitR,
      playerPos.y + sunSin * orbitR,
      playerPos.z - 28
    );
    this.sunMesh.lookAt(playerPos);

    this.moonMesh.position.set(
      playerPos.x - sunCos * orbitR,
      playerPos.y - sunSin * orbitR,
      playerPos.z + 28
    );
    this.moonMesh.lookAt(playerPos);

    // Sky color blending
    if (sunSin > 0.25) {
      _tmpSky.copy(_skyDay);
    } else if (sunSin > -0.15) {
      const t = (sunSin + 0.15) / 0.4;
      const horizonCol = sunCos > 0 ? _skySunrise : _skySunset;
      if (t > 0.5) {
        _tmpSky.copy(horizonCol).lerp(_skyDay, (t - 0.5) * 2);
      } else {
        _tmpSky.copy(_skyNight).lerp(horizonCol, t * 2);
      }
    } else {
      _tmpSky.copy(_skyNight);
    }

    const isStormy = weather === 'rain' || weather === 'thunderstorm';
    if (isStormy) {
      _tmpSky.lerp(_skyStorm, weather === 'thunderstorm' ? 0.7 : 0.48);
    }

    // Lightning flash
    if (weather === 'thunderstorm') {
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) {
        this.lightningTimer = 7 + Math.random() * 14;
        this.lightningFlash = 1.0;
        if (onThunder) onThunder();
      }
    }
    if (this.lightningFlash > 0) {
      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 3.8);
      _tmpSky.lerp(new THREE.Color('#e0f2fe'), this.lightningFlash * 0.75);
    }

    (scene.background as THREE.Color).copy(_tmpSky);
    _tmpFog.copy(_tmpSky);
    this.fog.color.copy(_tmpFog);
    const maxFog = Math.max(38, renderDistance * 15.5);
    this.fog.near = isStormy ? maxFog * 0.22 : maxFog * 0.36;
    this.fog.far = isStormy ? maxFog * 0.78 : maxFog;

    // Directional Sun/Moon light following player
    const dayFactor = THREE.MathUtils.clamp((sunSin + 0.12) / 0.42, 0, 1);
    const lightDirY = Math.max(0.22, Math.abs(sunSin));
    const lightDirX = sunSin >= 0 ? sunCos : -sunCos;
    this.sunLight.position.set(
      playerPos.x + lightDirX * 52,
      playerPos.y + lightDirY * 58,
      playerPos.z - 22
    );
    this.sunLight.target.position.set(playerPos.x, playerPos.y, playerPos.z);
    this.sunLight.target.updateMatrixWorld();

    this.sunLight.intensity =
      (0.28 + dayFactor * 1.25) * (isStormy ? 0.65 : 1.0) + this.lightningFlash * 2.2;
    this.sunLight.color.set(dayFactor > 0.3 ? '#fff3d6' : '#94b8ff');
    this.hemiLight.intensity = (0.32 + dayFactor * 0.45) * (isStormy ? 0.75 : 1.0);
    this.hemiLight.color.copy(_tmpSky).lerp(new THREE.Color('#ffffff'), 0.35);

    // Stars visibility at night
    (this.starsPoints.material as THREE.PointsMaterial).opacity = Math.max(0, 1 - dayFactor * 1.4) * (isStormy ? 0.15 : 0.9);
    this.starsPoints.position.copy(playerPos);

    // Drifting clouds
    const cloudShade = 0.32 + dayFactor * 0.68 - (isStormy ? 0.25 : 0);
    (this.cloudMesh.material as THREE.MeshLambertMaterial).color.setRGB(cloudShade, cloudShade, cloudShade * 1.02);
    for (let i = 0; i < this.cloudOffsets.length; i++) {
      const c = this.cloudOffsets[i];
      const wx = ((c.x + elapsed * 0.8 + 90) % 180) - 90 + playerPos.x;
      const wz = c.z + playerPos.z;
      _vec3.set(c.sx, 1.8, c.sz);
      _mat4.makeScale(_vec3.x, _vec3.y, _vec3.z);
      _mat4.setPosition(wx, c.y, wz);
      this.cloudMesh.setMatrixAt(i, _mat4);
    }
    this.cloudMesh.instanceMatrix.needsUpdate = true;

    // Weather particles
    if (weather === 'clear') {
      this.weatherPoints.visible = false;
    } else {
      this.weatherPoints.visible = true;
      const isSnow = weather === 'snow';
      this.weatherMat.color.set(isSnow ? '#f8fafc' : '#93c5fd');
      this.weatherMat.size = isSnow ? 0.28 : 0.18;
      this.weatherMat.opacity = isSnow ? 0.85 : 0.65;

      const fallSpeed = isSnow ? 4.2 : 21.0;
      const driftX = isSnow ? Math.sin(elapsed * 1.3) * 1.4 : -2.2;
      const posAttr = this.weatherPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < this.weatherCount; i++) {
        let px = this.weatherPositions[i * 3];
        let py = this.weatherPositions[i * 3 + 1];
        let pz = this.weatherPositions[i * 3 + 2];
        py -= fallSpeed * dt;
        px += driftX * dt;
        if (py < -8) {
          py = 22 + Math.random() * 6;
          px = (Math.random() - 0.5) * 44;
          pz = (Math.random() - 0.5) * 44;
        }
        this.weatherPositions[i * 3] = px;
        this.weatherPositions[i * 3 + 1] = py;
        this.weatherPositions[i * 3 + 2] = pz;
      }
      posAttr.needsUpdate = true;
      this.weatherPoints.position.set(playerPos.x, playerPos.y, playerPos.z);
    }
  }

  setShadowQuality(enabled: boolean, mapSize = 2048) {
    this.sunLight.castShadow = enabled;
    if (this.sunLight.shadow.mapSize.width !== mapSize) {
      this.sunLight.shadow.mapSize.set(mapSize, mapSize);
      this.sunLight.shadow.map?.dispose();
      this.sunLight.shadow.map = null;
    }
  }

  dispose() {
    this.sunMesh.geometry.dispose();
    (this.sunMesh.material as THREE.Material).dispose();
    this.moonMesh.geometry.dispose();
    (this.moonMesh.material as THREE.Material).dispose();
    this.starsPoints.geometry.dispose();
    (this.starsPoints.material as THREE.Material).dispose();
    this.cloudMesh.geometry.dispose();
    (this.cloudMesh.material as THREE.Material).dispose();
    this.weatherPoints.geometry.dispose();
    this.weatherMat.dispose();
  }
}
