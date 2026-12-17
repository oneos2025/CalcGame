import * as THREE from 'three';

export interface LightingRigOptions {
  keyColor?: number;
  keyIntensity?: number;
  keyPos?: [number, number, number];
  hemiSky?: number;
  hemiGround?: number;
  hemiIntensity?: number;
  rimColor?: number;
  rimIntensity?: number;
  rimPos?: [number, number, number];
  shadowBounds?: number;
  shadowMapSize?: number;
  castShadow?: boolean;
}

export interface LightingRig {
  hemi: THREE.HemisphereLight;
  key: THREE.DirectionalLight;
  rim: THREE.DirectionalLight;
  updateKeyTarget: (x: number, y: number, z: number, offsetX?: number, offsetY?: number, offsetZ?: number) => void;
}

export function addThreePointLighting(scene: THREE.Scene, opts: LightingRigOptions = {}): LightingRig {
  const hemi = new THREE.HemisphereLight(
    opts.hemiSky ?? 0xbad7ff,
    opts.hemiGround ?? 0x3b2d22,
    opts.hemiIntensity ?? 0.65
  );
  scene.add(hemi);

  const key = new THREE.DirectionalLight(opts.keyColor ?? 0xfff3dc, opts.keyIntensity ?? 2.35);
  const kpos = opts.keyPos ?? [28, 42, 22];
  key.position.set(kpos[0], kpos[1], kpos[2]);
  const bounds = opts.shadowBounds ?? 48;
  key.castShadow = opts.castShadow ?? true;
  if (key.castShadow) {
    const size = opts.shadowMapSize ?? 1536;
    key.shadow.mapSize.set(size, size);
    key.shadow.camera.near = 2;
    key.shadow.camera.far = 160;
    key.shadow.camera.left = -bounds;
    key.shadow.camera.right = bounds;
    key.shadow.camera.top = bounds;
    key.shadow.camera.bottom = -bounds;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.02;
  }
  scene.add(key);
  scene.add(key.target);

  const rim = new THREE.DirectionalLight(opts.rimColor ?? 0x67b8ff, opts.rimIntensity ?? 0.85);
  const rpos = opts.rimPos ?? [-24, 18, -28];
  rim.position.set(rpos[0], rpos[1], rpos[2]);
  scene.add(rim);

  return {
    hemi,
    key,
    rim,
    updateKeyTarget: (x: number, y: number, z: number, ox = kpos[0], oy = kpos[1], oz = kpos[2]) => {
      key.target.position.set(x, y, z);
      key.position.set(x + ox, y + oy, z + oz);
    },
  };
}

export function createSkyGradientDome(topHex: string, midHex: string, bottomHex: string): THREE.Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, topHex);
  grad.addColorStop(0.48, midHex);
  grad.addColorStop(0.76, bottomHex);
  grad.addColorStop(1.0, bottomHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 16, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;

  const geo = new THREE.SphereGeometry(280, 24, 16);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -10;
  return mesh;
}

export function createCanvasTexture(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, s: number) => void,
  options: { repeatX?: number; repeatY?: number; srgb?: boolean; anisotropy?: number } = {}
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(options.repeatX ?? 1, options.repeatY ?? 1);
  if (options.srgb !== false) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  if (options.anisotropy) {
    tex.anisotropy = options.anisotropy;
  }
  return tex;
}

export function createWoodGrainTexture(
  baseHex = '#6c4223',
  streakHex = '#482914',
  anisotropy = 4,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  return createCanvasTexture(
    256,
    (ctx, s) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = streakHex;
      for (let i = 0; i < 42; i++) {
        const y = (i / 42) * s;
        ctx.globalAlpha = 0.12 + ((i * 7) % 10) * 0.025;
        ctx.lineWidth = 1.5 + (i % 3);
        ctx.beginPath();
        ctx.moveTo(0, y);
        for (let x = 0; x <= s; x += 32) {
          ctx.lineTo(x, y + Math.sin(x * 0.03 + i) * 3.5);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    },
    { repeatX, repeatY, anisotropy, srgb: true }
  );
}

export function createBrushedMetalTexture(
  baseHex = '#7c8798',
  anisotropy = 4,
  repeatX = 2,
  repeatY = 2
): THREE.CanvasTexture {
  return createCanvasTexture(
    256,
    (ctx, s) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 2) {
        const shade = ((y * 19) % 28) - 14;
        ctx.fillStyle = shade > 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)';
        ctx.fillRect(0, y, s, 1);
      }
      ctx.strokeStyle = 'rgba(0,0,0,0.22)';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, s - 4, s - 4);
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      for (let rx = 16; rx < s; rx += 64) {
        for (let ry = 16; ry < s; ry += 64) {
          ctx.beginPath();
          ctx.arc(rx, ry, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    },
    { repeatX, repeatY, anisotropy, srgb: true }
  );
}

export function createGridTileTexture(
  bgHex = '#111827',
  lineHex = '#1e293b',
  accentHex = '#38bdf8',
  anisotropy = 4,
  repeatX = 8,
  repeatY = 8
): THREE.CanvasTexture {
  return createCanvasTexture(
    256,
    (ctx, s) => {
      ctx.fillStyle = bgHex;
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = lineHex;
      ctx.lineWidth = 4;
      ctx.strokeRect(0, 0, s, s);
      ctx.lineWidth = 1.5;
      ctx.strokeRect(s * 0.25, s * 0.25, s * 0.5, s * 0.5);
      ctx.fillStyle = accentHex;
      ctx.globalAlpha = 0.25;
      ctx.fillRect(0, 0, 10, 10);
      ctx.fillRect(s - 10, s - 10, 10, 10);
      ctx.globalAlpha = 1;
    },
    { repeatX, repeatY, anisotropy, srgb: true }
  );
}

export function createTerrainStripeTexture(
  c1 = '#c47b47',
  c2 = '#ab6233',
  anisotropy = 4,
  repeatX = 12,
  repeatY = 12
): THREE.CanvasTexture {
  return createCanvasTexture(
    256,
    (ctx, s) => {
      ctx.fillStyle = c1;
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 650; i++) {
        const x = (i * 53) % s;
        const y = (i * 97) % s;
        const w = 4 + (i % 9);
        const h = 3 + ((i * 3) % 6);
        ctx.fillStyle = c2;
        ctx.globalAlpha = 0.14 + (i % 5) * 0.04;
        ctx.fillRect(x, y, w, h);
      }
      ctx.globalAlpha = 1;
    },
    { repeatX, repeatY, anisotropy, srgb: true }
  );
}

export function createTurfTexture(anisotropy = 4, repeatX = 6, repeatY = 6): THREE.CanvasTexture {
  return createCanvasTexture(
    256,
    (ctx, s) => {
      ctx.fillStyle = '#1f6f3d';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#257d47';
      for (let x = 0; x < s; x += 64) {
        ctx.fillRect(x, 0, 32, s);
      }
      for (let i = 0; i < 500; i++) {
        const x = (i * 37) % s;
        const y = (i * 83) % s;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)';
        ctx.fillRect(x, y, 2, 3);
      }
    },
    { repeatX, repeatY, anisotropy, srgb: true }
  );
}

export interface ParticlePool {
  mesh: THREE.InstancedMesh;
  spawn: (x: number, y: number, z: number, vx: number, vy: number, vz: number, colorHex: number, size?: number, life?: number) => void;
  update: (dt: number, gravity?: number) => void;
  reset: () => void;
}

export function createParticlePool(scene: THREE.Scene, maxCount = 160): ParticlePool {
  const geo = new THREE.IcosahedronGeometry(0.16, 1);
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.32,
    metalness: 0.15,
    emissive: 0x333333,
    emissiveIntensity: 0.48,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, maxCount);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;

  const px = new Float32Array(maxCount);
  const py = new Float32Array(maxCount);
  const pz = new Float32Array(maxCount);
  const vx = new Float32Array(maxCount);
  const vy = new Float32Array(maxCount);
  const vz = new Float32Array(maxCount);
  const life = new Float32Array(maxCount);
  const maxLife = new Float32Array(maxCount);
  const sizes = new Float32Array(maxCount);

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  let cursor = 0;

  for (let i = 0; i < maxCount; i++) {
    dummy.scale.setScalar(0);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    mesh.setColorAt(i, color.setHex(0xffffff));
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  scene.add(mesh);

  const spawn = (
    x: number,
    y: number,
    z: number,
    velX: number,
    velY: number,
    velZ: number,
    colorHex: number,
    size = 1,
    duration = 0.55
  ) => {
    const i = cursor;
    cursor = (cursor + 1) % maxCount;
    px[i] = x;
    py[i] = y;
    pz[i] = z;
    vx[i] = velX;
    vy[i] = velY;
    vz[i] = velZ;
    life[i] = duration;
    maxLife[i] = duration;
    sizes[i] = size;
    color.setHex(colorHex);
    mesh.setColorAt(i, color);
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  };

  const update = (dt: number, gravity = -12) => {
    let dirty = false;
    for (let i = 0; i < maxCount; i++) {
      if (life[i] > 0) {
        life[i] -= dt;
        px[i] += vx[i] * dt;
        py[i] += vy[i] * dt;
        pz[i] += vz[i] * dt;
        vy[i] += gravity * dt;
        const ratio = Math.max(0, life[i] / maxLife[i]);
        const swell = ratio > 0.8 ? 1 + (1 - ratio) * 2.2 : ratio / 0.8;
        dummy.position.set(px[i], py[i], pz[i]);
        dummy.rotation.set(px[i] * 0.6, py[i] * 0.8, pz[i] * 0.5);
        dummy.scale.setScalar(sizes[i] * swell);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        dirty = true;
      } else if (sizes[i] > 0) {
        sizes[i] = 0;
        dummy.scale.setScalar(0);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        dirty = true;
      }
    }
    if (dirty) mesh.instanceMatrix.needsUpdate = true;
  };

  const reset = () => {
    for (let i = 0; i < maxCount; i++) {
      life[i] = 0;
      sizes[i] = 0;
      dummy.scale.setScalar(0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };

  return { mesh, spawn, update, reset };
}

function hash2d(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

export function createStoneMasonryTextures(
  anisotropy = 4,
  repeatX = 4,
  repeatY = 4,
  baseRgb: [number, number, number] = [92, 102, 118]
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const s = 256;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = s;
  b.height = s;
  const bCtx = b.getContext('2d')!;

  ctx.fillStyle = `rgb(${baseRgb[0] - 28}, ${baseRgb[1] - 28}, ${baseRgb[2] - 28})`;
  ctx.fillRect(0, 0, s, s);
  bCtx.fillStyle = '#303030';
  bCtx.fillRect(0, 0, s, s);

  const rows = 4;
  const rowH = s / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 4;
    const colW = s / cols;
    const offset = (r % 2) * (colW * 0.5);
    for (let col = -1; col <= cols; col++) {
      const bx = col * colW + offset + 3;
      const by = r * rowH + 3;
      const bw = colW - 6;
      const bh = rowH - 6;
      const shade = Math.round((hash2d(r * 7 + col, col * 11 + r) - 0.5) * 26);
      const rCol = Math.max(25, Math.min(230, baseRgb[0] + shade));
      const gCol = Math.max(25, Math.min(230, baseRgb[1] + shade));
      const bCol = Math.max(25, Math.min(230, baseRgb[2] + shade));
      ctx.fillStyle = `rgb(${rCol}, ${gCol}, ${bCol})`;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 5);
      ctx.fill();

      const bVal = 175 + Math.round(shade * 1.1);
      bCtx.fillStyle = `rgb(${bVal}, ${bVal}, ${bVal})`;
      bCtx.beginPath();
      bCtx.roundRect(bx, by, bw, bh, 5);
      bCtx.fill();
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  map.anisotropy = anisotropy;

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(repeatX, repeatY);
  bumpMap.anisotropy = anisotropy;

  return { map, bumpMap };
}

export function createSandstoneStrataTextures(
  anisotropy = 4,
  repeatX = 6,
  repeatY = 6
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const s = 256;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = s;
  b.height = s;
  const bCtx = b.getContext('2d')!;

  const cImg = ctx.createImageData(s, s);
  const bImg = bCtx.createImageData(s, s);
  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      const idx = (y * s + x) * 4;
      const u = (x / s) * Math.PI * 2;
      const v = (y / s) * Math.PI * 2;
      const ripple = Math.sin(v * 6 + Math.sin(u * 2) * 1.2) * 10 + Math.cos(u * 3 - v * 2) * 5;
      const grit = (hash2d(x, y) - 0.5) * 12;
      cImg.data[idx] = Math.max(90, Math.min(242, 206 + ripple + grit));
      cImg.data[idx + 1] = Math.max(60, Math.min(210, 138 + ripple * 0.8 + grit));
      cImg.data[idx + 2] = Math.max(40, Math.min(170, 88 + ripple * 0.5 + grit));
      cImg.data[idx + 3] = 255;

      const bv = Math.max(40, Math.min(225, 128 + ripple * 4.5 + grit * 2));
      bImg.data[idx] = bImg.data[idx + 1] = bImg.data[idx + 2] = bv;
      bImg.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(cImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  map.anisotropy = anisotropy;

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(repeatX, repeatY);
  bumpMap.anisotropy = anisotropy;

  return { map, bumpMap };
}

export function createCorduroySnowTextures(
  anisotropy = 4,
  repeatX = 8,
  repeatY = 18
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const s = 256;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = s;
  b.height = s;
  const bCtx = b.getContext('2d')!;

  const cImg = ctx.createImageData(s, s);
  const bImg = bCtx.createImageData(s, s);
  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      const idx = (y * s + x) * 4;
      const rib = Math.sin((x / s) * Math.PI * 32) * 8;
      const sparkle = hash2d(x * 1.7, y * 1.3) > 0.985 ? 16 : (hash2d(x, y) - 0.5) * 6;
      cImg.data[idx] = Math.max(200, Math.min(255, 232 + rib * 0.4 + sparkle));
      cImg.data[idx + 1] = Math.max(215, Math.min(255, 242 + rib * 0.35 + sparkle));
      cImg.data[idx + 2] = Math.max(225, Math.min(255, 251 + rib * 0.25 + sparkle));
      cImg.data[idx + 3] = 255;

      const bv = Math.max(40, Math.min(240, 128 + rib * 7));
      bImg.data[idx] = bImg.data[idx + 1] = bImg.data[idx + 2] = bv;
      bImg.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(cImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  map.anisotropy = anisotropy;

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(repeatX, repeatY);
  bumpMap.anisotropy = anisotropy;

  return { map, bumpMap };
}

export function createFeltBilliardTextures(
  anisotropy = 4,
  repeatX = 4,
  repeatY = 8
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const s = 256;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = s;
  b.height = s;
  const bCtx = b.getContext('2d')!;

  const cImg = ctx.createImageData(s, s);
  const bImg = bCtx.createImageData(s, s);
  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      const idx = (y * s + x) * 4;
      const weave = ((x + y) % 4 === 0 ? 3 : -2) + (hash2d(x, y) - 0.5) * 9;
      cImg.data[idx] = Math.max(8, Math.min(42, 16 + weave));
      cImg.data[idx + 1] = Math.max(70, Math.min(145, 108 + weave * 1.3));
      cImg.data[idx + 2] = Math.max(45, Math.min(100, 72 + weave));
      cImg.data[idx + 3] = 255;

      const bv = Math.max(70, Math.min(200, 128 + weave * 4));
      bImg.data[idx] = bImg.data[idx + 1] = bImg.data[idx + 2] = bv;
      bImg.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(cImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  map.anisotropy = anisotropy;

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(repeatX, repeatY);
  bumpMap.anisotropy = anisotropy;

  return { map, bumpMap };
}

export function createMapleLaneTextures(anisotropy = 4): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const w = 512;
  const h = 1024;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = w;
  b.height = h;
  const bCtx = b.getContext('2d')!;

  // 39 maple planks across lane width
  const boards = 39;
  const bw = w / boards;
  for (let i = 0; i < boards; i++) {
    const tone = ((i * 17) % 5) - 2;
    ctx.fillStyle = `rgb(${214 + tone * 6}, ${166 + tone * 5}, ${106 + tone * 4})`;
    ctx.fillRect(i * bw, 0, bw, h);
    ctx.fillStyle = 'rgba(110, 62, 24, 0.28)';
    ctx.fillRect(i * bw, 0, 1.2, h);

    bCtx.fillStyle = `rgb(${155 + tone * 12}, ${155 + tone * 12}, ${155 + tone * 12})`;
    bCtx.fillRect(i * bw + 1, 0, bw - 1, h);
    bCtx.fillStyle = '#484848';
    bCtx.fillRect(i * bw, 0, 1.5, h);
  }

  // Plank end-butt seams staggered along lane length
  ctx.fillStyle = 'rgba(92, 50, 18, 0.22)';
  bCtx.fillStyle = '#555555';
  for (let i = 0; i < boards; i++) {
    const offset = ((i * 73) % 160);
    for (let y = offset; y < h; y += 170) {
      ctx.fillRect(i * bw, y, bw, 1.5);
      bCtx.fillRect(i * bw, y, bw, 1.5);
    }
  }

  // Approach guide dots & dark-amber target chevrons (arrows)
  ctx.fillStyle = '#3b200d';
  const arrowBoardIndices = [4, 9, 14, 19, 24, 29, 34];
  for (let k = 0; k < arrowBoardIndices.length; k++) {
    const idx = arrowBoardIndices[k];
    const cx = (idx + 0.5) * bw;
    const distFromCenter = Math.abs(k - 3);
    const ay = 640 - distFromCenter * 22;
    ctx.beginPath();
    ctx.moveTo(cx, ay - 28);
    ctx.lineTo(cx + 8, ay + 6);
    ctx.lineTo(cx, ay - 2);
    ctx.lineTo(cx - 8, ay + 6);
    ctx.closePath();
    ctx.fill();

    // Approach dots near foul line
    ctx.beginPath();
    ctx.arc(cx, 855, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp black/crimson foul line near approach
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 895, w, 10);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(0, 905, w, 4);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = anisotropy;

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.anisotropy = anisotropy;

  return { map, bumpMap };
}

