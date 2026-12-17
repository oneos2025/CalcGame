import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/**
 * Rounded beveled box geometry — eliminates harsh 90° edges on crates, hulls, slabs, and walls.
 */
export function createBeveledBox(
  w: number,
  h: number,
  d: number,
  radius = Math.min(w, h, d) * 0.14,
  segments = 2
): RoundedBoxGeometry {
  const safeRadius = Math.max(0.01, Math.min(radius, w * 0.45, h * 0.45, d * 0.45));
  return new RoundedBoxGeometry(w, h, d, segments, safeRadius);
}

/**
 * Tapered, swept cambered airfoil wing extending along the Z axis (span), chord along X, camber up +Y.
 * Useful for aircraft wings, tailplanes, spoilers, starfighter wings, and fins.
 */
export function createAirfoilWingGeometry(
  span: number,
  chordRoot: number,
  chordTip: number,
  thickness = 0.22,
  sweepX = -0.35
): THREE.BufferGeometry {
  const stations = 8;
  const ringSegs = 16;
  const positions: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= stations; i++) {
    const t = i / stations; // 0 = center, 1 = wingtip
    const z = (t - 0.5) * span;
    const tipDist = Math.abs(t - 0.5) * 2; // 0 at center, 1 at tips
    const chord = THREE.MathUtils.lerp(chordRoot, chordTip, tipDist);
    const thick = thickness * THREE.MathUtils.lerp(1.0, 0.48, tipDist);
    const xOff = sweepX * tipDist;
    const dihedralY = tipDist * tipDist * 0.18;

    for (let j = 0; j < ringSegs; j++) {
      const th = (j / ringSegs) * Math.PI * 2;
      // NACA-style teardrop airfoil cross section: rounded leading edge (+X), sharp trailing edge (-X)
      const cosT = Math.cos(th);
      const sinT = Math.sin(th);
      const u = (cosT + 1) * 0.5; // 0 (trailing) -> 1 (leading)
      const x = xOff + (u - 0.5) * chord;
      const foilEnv = Math.sin(Math.acos(THREE.MathUtils.clamp(1 - u * 2, -1, 1))) * Math.pow(u, 0.35);
      const camber = Math.sin(u * Math.PI) * thick * 0.28;
      const y = dihedralY + camber + sinT * thick * 0.5 * foilEnv;
      positions.push(x, y, z);
    }
  }

  for (let i = 0; i < stations; i++) {
    const r0 = i * ringSegs;
    const r1 = (i + 1) * ringSegs;
    for (let j = 0; j < ringSegs; j++) {
      const jn = (j + 1) % ringSegs;
      indices.push(r0 + j, r1 + j, r0 + jn, r1 + j, r1 + jn, r0 + jn);
    }
  }

  // Cap both wingtips cleanly
  const leftCenterIdx = positions.length / 3;
  positions.push(sweepX, 0.18, -span * 0.5);
  const rightCenterIdx = positions.length / 3;
  positions.push(sweepX, 0.18, span * 0.5);
  const lastRing = stations * ringSegs;
  for (let j = 0; j < ringSegs; j++) {
    const jn = (j + 1) % ringSegs;
    indices.push(leftCenterIdx, jn, j);
    indices.push(rightCenterIdx, lastRing + j, lastRing + jn);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Deterministic sculpted geological boulder / sea-stack / asteroid geometry
 * (replaces blocky 7-sided cones and bare dodecahedrons).
 */
export function createSculptedBoulderGeometry(
  radius: number,
  detail = 2,
  seed = 1,
  options: { flattenBottom?: boolean; squashY?: number; crag?: number } = {}
): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(radius, detail);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const crag = options.crag ?? 0.28;
  const squashY = options.squashY ?? 1.0;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const len = Math.hypot(x, y, z) || 1;
    const nx = x / len;
    const ny = y / len;
    const nz = z / len;

    const ridge1 = Math.sin(nx * 3.7 + seed * 1.9) * Math.cos(nz * 3.3 - seed * 0.7);
    const ridge2 = Math.sin((ny * 4.5 + nx * 2.6) + seed * 3.1) * 0.5;
    const strata = Math.sin(ny * 7.5 + seed) * 0.2;
    const disp = 1 + (ridge1 + ridge2 + strata) * crag;

    let finalY = y * disp * squashY;
    if (options.flattenBottom && finalY < -radius * 0.25) {
      finalY = -radius * 0.25 + (finalY + radius * 0.25) * 0.15;
    }
    pos.setXYZ(i, x * disp, finalY, z * disp);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Multi-tier sculpted conifer / alpine pine tree with curved drooping LatheGeometry needle whorls.
 */
export function createConiferTreeGroup(options: {
  trunkMat?: THREE.Material;
  foliageMat?: THREE.Material;
  snowMat?: THREE.Material;
  scale?: number;
  snowCapped?: boolean;
} = {}): THREE.Group {
  const group = new THREE.Group();
  const s = options.scale ?? 1;
  const trunkMat =
    options.trunkMat ?? new THREE.MeshStandardMaterial({ color: 0x5b3b24, roughness: 0.9 });
  const foliageMat =
    options.foliageMat ?? new THREE.MeshStandardMaterial({ color: 0x1c5938, roughness: 0.78 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * s, 0.34 * s, 2.4 * s, 10), trunkMat);
  trunk.position.y = 1.2 * s;
  trunk.castShadow = true;
  group.add(trunk);

  const tierSpecs = [
    { y: 1.5, rBase: 1.85, h: 2.15 },
    { y: 2.9, rBase: 1.45, h: 1.95 },
    { y: 4.15, rBase: 1.0, h: 1.65 },
  ];

  for (const spec of tierSpecs) {
    const r = spec.rBase * s;
    const h = spec.h * s;
    const pts = [
      new THREE.Vector2(0.05 * s, 0.15 * s),
      new THREE.Vector2(r * 0.65, 0.05 * s),
      new THREE.Vector2(r, 0),
      new THREE.Vector2(r * 0.62, h * 0.48),
      new THREE.Vector2(r * 0.24, h * 0.85),
      new THREE.Vector2(0, h),
    ];
    const whorlGeo = new THREE.LatheGeometry(pts, 16);
    const whorl = new THREE.Mesh(whorlGeo, foliageMat);
    whorl.position.y = spec.y * s;
    whorl.castShadow = true;
    whorl.receiveShadow = true;
    group.add(whorl);

    if (options.snowCapped && options.snowMat) {
      const capPts = [
        new THREE.Vector2(r * 0.82, h * 0.32),
        new THREE.Vector2(r * 0.56, h * 0.54),
        new THREE.Vector2(r * 0.25, h * 0.86),
        new THREE.Vector2(0, h + 0.03 * s),
      ];
      const cap = new THREE.Mesh(new THREE.LatheGeometry(capPts, 14), options.snowMat);
      cap.position.y = spec.y * s;
      group.add(cap);
    }
  }

  return group;
}

/**
 * Multi-lobe organic broadleaf tree (replaces bare cone/sphere trees).
 */
export function createBroadleafTreeGroup(
  trunkMat: THREE.Material,
  canopyMat: THREE.Material,
  scale = 1
): THREE.Group {
  const group = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * scale, 0.34 * scale, 2.1 * scale, 10), trunkMat);
  trunk.position.y = 1.05 * scale;
  trunk.castShadow = true;
  group.add(trunk);

  const puffGeo = new THREE.IcosahedronGeometry(1.0 * scale, 2);
  const puffs: [number, number, number, number][] = [
    [0, 2.55 * scale, 0, 1.05],
    [-0.58 * scale, 2.2 * scale, 0.38 * scale, 0.78],
    [0.56 * scale, 2.25 * scale, -0.32 * scale, 0.82],
    [0.12 * scale, 2.15 * scale, 0.58 * scale, 0.74],
    [0, 3.05 * scale, -0.1 * scale, 0.7],
  ];
  for (const [px, py, pz, r] of puffs) {
    const m = new THREE.Mesh(puffGeo, canopyMat);
    m.position.set(px, py, pz);
    m.scale.set(r, r * 0.86, r);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
  }
  return group;
}

/**
 * Ribbed curved Saguaro desert cactus with curved TubeGeometry arms.
 */
export function createSaguaroCactusGroup(mat: THREE.Material, height = 4.2): THREE.Group {
  const group = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, height - 0.64, 6, 12), mat);
  trunk.position.y = height * 0.5;
  trunk.castShadow = true;
  group.add(trunk);

  const armCurveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.22, height * 0.44, 0),
    new THREE.Vector3(-0.88, height * 0.46, 0.05),
    new THREE.Vector3(-1.02, height * 0.66, 0.05),
    new THREE.Vector3(-1.02, height * 0.84, 0.04),
  ]);
  const armL = new THREE.Mesh(new THREE.TubeGeometry(armCurveL, 12, 0.21, 10, false), mat);
  armL.castShadow = true;
  const tipL = new THREE.Mesh(new THREE.SphereGeometry(0.21, 10, 8), mat);
  tipL.position.set(-1.02, height * 0.84, 0.04);

  const armCurveR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.22, height * 0.34, 0),
    new THREE.Vector3(0.84, height * 0.36, -0.05),
    new THREE.Vector3(0.96, height * 0.55, -0.05),
    new THREE.Vector3(0.96, height * 0.72, -0.04),
  ]);
  const armR = new THREE.Mesh(new THREE.TubeGeometry(armCurveR, 12, 0.19, 10, false), mat);
  armR.castShadow = true;
  const tipR = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), mat);
  tipR.position.set(0.96, height * 0.72, -0.04);

  group.add(armL, tipL, armR, tipR);
  return group;
}

/**
 * Animated physical ocean/water shader material with vertex swells and foam sparkle.
 */
export function createAnimatedWaterMaterial(options: {
  color?: number;
  emissive?: number;
  roughness?: number;
  metalness?: number;
  waveAmp?: number;
  waveFreq?: number;
  opacity?: number;
} = {}): THREE.MeshPhysicalMaterial {
  const waveAmp = options.waveAmp ?? 0.28;
  const waveFreq = options.waveFreq ?? 0.14;
  const mat = new THREE.MeshPhysicalMaterial({
    color: options.color ?? 0x0b5b88,
    emissive: options.emissive ?? 0x041d30,
    emissiveIntensity: 0.45,
    roughness: options.roughness ?? 0.14,
    metalness: options.metalness ?? 0.28,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transparent: options.opacity !== undefined && options.opacity < 1,
    opacity: options.opacity ?? 1,
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = { value: 0 };
    mat.userData.shader = shader;
    shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      float w1 = sin(position.x * ${waveFreq.toFixed(4)} + uTime * 1.9) * cos(position.z * ${(waveFreq * 0.85).toFixed(4)} - uTime * 1.4);
      float w2 = sin((position.x + position.z) * ${(waveFreq * 1.9).toFixed(4)} - uTime * 2.7) * 0.42;
      transformed.y += (w1 + w2) * ${waveAmp.toFixed(4)};
      `
    );
  };

  return mat;
}

export function updateShaderTime(mat: THREE.Material | null | undefined, elapsed: number): void {
  const shader = mat?.userData?.shader as { uniforms?: { uTime?: { value: number } } } | undefined;
  if (shader?.uniforms?.uTime) {
    shader.uniforms.uTime.value = elapsed;
  }
}

/**
 * Adds a painted atmospheric sun/moon glow disc + soft volumetric cloud billboards to the upper sky.
 */
export function addAtmosphericSkyElements(
  scene: THREE.Scene,
  options: {
    sunPos?: [number, number, number];
    sunColor?: string;
    cloudCount?: number;
    cloudRadius?: number;
    cloudY?: number;
    cloudTint?: string;
  } = {}
): void {
  // Soft radial sun glow sprite
  const sunC = document.createElement('canvas');
  sunC.width = 256;
  sunC.height = 256;
  const sCtx = sunC.getContext('2d')!;
  const grad = sCtx.createRadialGradient(128, 128, 8, 128, 128, 126);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.2, options.sunColor ?? 'rgba(255, 244, 214, 0.92)');
  grad.addColorStop(0.55, 'rgba(255, 210, 140, 0.35)');
  grad.addColorStop(1, 'rgba(255, 210, 140, 0)');
  sCtx.fillStyle = grad;
  sCtx.fillRect(0, 0, 256, 256);
  const sunTex = new THREE.CanvasTexture(sunC);
  sunTex.colorSpace = THREE.SRGBColorSpace;
  const sunSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: sunTex, transparent: true, fog: false, depthWrite: false })
  );
  const sp = options.sunPos ?? [-80, 62, -160];
  sunSprite.position.set(sp[0], sp[1], sp[2]);
  sunSprite.scale.set(52, 52, 1);
  scene.add(sunSprite);

  // Soft painted clouds
  const cloudCount = options.cloudCount ?? 10;
  if (cloudCount <= 0) return;

  const cc = document.createElement('canvas');
  cc.width = 256;
  cc.height = 128;
  const cCtx = cc.getContext('2d')!;
  const tint = options.cloudTint ?? '248, 250, 252';
  const puffs: [number, number, number, number][] = [
    [62, 82, 46, 0.5],
    [108, 62, 58, 0.68],
    [152, 66, 52, 0.64],
    [194, 82, 42, 0.45],
    [126, 86, 66, 0.46],
  ];
  for (const [px, py, r, alpha] of puffs) {
    const cg = cCtx.createRadialGradient(px, py, r * 0.1, px, py, r);
    cg.addColorStop(0, `rgba(${tint}, ${alpha})`);
    cg.addColorStop(0.58, `rgba(${tint}, ${alpha * 0.52})`);
    cg.addColorStop(1, `rgba(${tint}, 0)`);
    cCtx.fillStyle = cg;
    cCtx.beginPath();
    cCtx.arc(px, py, r, 0, Math.PI * 2);
    cCtx.fill();
  }
  const cloudTex = new THREE.CanvasTexture(cc);
  cloudTex.colorSpace = THREE.SRGBColorSpace;
  const cloudMat = new THREE.SpriteMaterial({
    map: cloudTex,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    fog: false,
  });

  const rad = options.cloudRadius ?? 185;
  const baseY = options.cloudY ?? 56;
  for (let i = 0; i < cloudCount; i++) {
    const ang = (i / cloudCount) * Math.PI * 2;
    const sprite = new THREE.Sprite(cloudMat);
    sprite.position.set(
      Math.cos(ang) * (rad + (i % 3) * 18),
      baseY + ((i * 7) % 24),
      Math.sin(ang) * (rad + (i % 2) * 22)
    );
    const w = 44 + (i % 3) * 16;
    sprite.scale.set(w, w * 0.5, 1);
    scene.add(sprite);
  }
}
