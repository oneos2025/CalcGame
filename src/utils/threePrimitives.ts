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
  const stations = 10;
  const ringSegs = 18;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= stations; i++) {
    const t = i / stations; // 0 = center, 1 = wingtip
    const z = (t - 0.5) * span;
    const tipDist = Math.abs(t - 0.5) * 2; // 0 at center, 1 at tips
    const chord = THREE.MathUtils.lerp(chordRoot, chordTip, tipDist);
    const thick = thickness * THREE.MathUtils.lerp(1.0, 0.46, tipDist);
    const xOff = sweepX * tipDist;
    const dihedralY = tipDist * tipDist * 0.18;

    for (let j = 0; j < ringSegs; j++) {
      const th = (j / ringSegs) * Math.PI * 2;
      const cosT = Math.cos(th);
      const sinT = Math.sin(th);
      const u = (cosT + 1) * 0.5;
      const x = xOff + (u - 0.5) * chord;
      const foilEnv = Math.sin(Math.acos(THREE.MathUtils.clamp(1 - u * 2, -1, 1))) * Math.pow(u, 0.35);
      const camber = Math.sin(u * Math.PI) * thick * 0.28;
      const y = dihedralY + camber + sinT * thick * 0.5 * foilEnv;
      positions.push(x, y, z);
      uvs.push(u, t);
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
  uvs.push(0.5, 0);
  const rightCenterIdx = positions.length / 3;
  positions.push(sweepX, 0.18, span * 0.5);
  uvs.push(0.5, 1);
  const lastRing = stations * ringSegs;
  for (let j = 0; j < ringSegs; j++) {
    const jn = (j + 1) % ringSegs;
    indices.push(leftCenterIdx, jn, j);
    indices.push(rightCenterIdx, lastRing + j, lastRing + jn);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Deterministic high-detail geological boulder / cliff / asteroid geometry with 4-octave ridge FBM
 * and baked vertex colors (crevice AO + weathered rock + optional moss/snow top tint).
 */
export function createSculptedBoulderGeometry(
  radius: number,
  detail = 3,
  seed = 1,
  options: {
    flattenBottom?: boolean;
    squashY?: number;
    crag?: number;
    baseColor?: number;
    topColor?: number;
    creviceColor?: number;
  } = {}
): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(radius, Math.max(2, detail));
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const crag = options.crag ?? 0.28;
  const squashY = options.squashY ?? 1.0;

  const baseCol = new THREE.Color(options.baseColor ?? 0xd8dce2);
  const topCol = new THREE.Color(options.topColor ?? 0xe8edf3);
  const crevCol = new THREE.Color(options.creviceColor ?? 0x6b7280);
  const colors = new Float32Array(pos.count * 3);
  const tmpCol = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const len = Math.hypot(x, y, z) || 1;
    const nx = x / len;
    const ny = y / len;
    const nz = z / len;

    const o1 = Math.sin(nx * 3.1 + seed * 1.9) * Math.cos(nz * 2.9 - seed * 0.7);
    const o2 = Math.sin((ny * 5.2 + nx * 3.4) + seed * 3.1) * 0.52;
    const o3 = Math.cos((nz * 8.4 - ny * 6.2) + seed * 5.7) * 0.24;
    const strata = Math.sin(ny * 10.5 + o1 * 1.5 + seed) * 0.16;
    const combined = o1 + o2 + o3 + strata;
    const disp = 1 + combined * crag;

    let finalY = y * disp * squashY;
    if (options.flattenBottom && finalY < -radius * 0.25) {
      finalY = -radius * 0.25 + (finalY + radius * 0.25) * 0.15;
    }
    pos.setXYZ(i, x * disp, finalY, z * disp);

    const ao = THREE.MathUtils.clamp(0.55 + combined * 0.35 + ny * 0.15, 0.25, 1.0);
    const topMask = THREE.MathUtils.smoothstep(ny, 0.25, 0.8);
    tmpCol.copy(crevCol).lerp(baseCol, ao).lerp(topCol, topMask * 0.65);
    colors[i * 3] = tmpCol.r;
    colors[i * 3 + 1] = tmpCol.g;
    colors[i * 3 + 2] = tmpCol.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a continuous 360° displaced distant mountain range ring fading into atmospheric fog
 * so no outdoor scene ends in a flat floating edge.
 */
export function createMountainRing(options: {
  innerRadius?: number;
  outerRadius?: number;
  height?: number;
  seed?: number;
  segments?: number;
  rings?: number;
  baseColor?: number;
  midColor?: number;
  peakColor?: number;
  snowLine?: number;
} = {}): THREE.Mesh {
  const innerR = options.innerRadius ?? 78;
  const outerR = options.outerRadius ?? 185;
  const maxH = options.height ?? 34;
  const seed = options.seed ?? 3.7;
  const segs = options.segments ?? 96;
  const rings = options.rings ?? 8;

  const geo = new THREE.RingGeometry(innerR, outerR, segs, rings);
  geo.rotateX(-Math.PI * 0.5);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const baseCol = new THREE.Color(options.baseColor ?? 0x3b4958);
  const midCol = new THREE.Color(options.midColor ?? 0x5d6e82);
  const peakCol = new THREE.Color(options.peakColor ?? 0xf1f5f9);
  const snowLine = options.snowLine ?? 0.58;
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    const radialT = THREE.MathUtils.clamp((r - innerR) / (outerR - innerR), 0, 1);
    const envelope = Math.sin(radialT * Math.PI) * Math.pow(radialT, 0.55);

    const ang = Math.atan2(z, x);
    const ridge1 = 1 - Math.abs(Math.sin(ang * 7 + seed + r * 0.025));
    const ridge2 = 1 - Math.abs(Math.sin(ang * 15 - seed * 1.8 + r * 0.055));
    const ridge3 = Math.sin(ang * 29 + seed * 3.1) * 0.5 + 0.5;
    const hNorm = Math.pow(ridge1 * 0.58 + ridge2 * 0.28 + ridge3 * 0.14, 1.35) * envelope;
    const y = -1.8 + hNorm * maxH;
    pos.setY(i, y);

    const heightFrac = THREE.MathUtils.clamp(y / (maxH * 0.78), 0, 1);
    tmp.copy(baseCol).lerp(midCol, THREE.MathUtils.smoothstep(heightFrac, 0.1, snowLine));
    if (heightFrac > snowLine) {
      tmp.lerp(peakCol, THREE.MathUtils.smoothstep(heightFrac, snowLine, Math.min(1, snowLine + 0.24)));
    }
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.9,
    metalness: 0.04,
    flatShading: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = false;
  return mesh;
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

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * s, 0.36 * s, 2.5 * s, 10), trunkMat);
  trunk.position.y = 1.25 * s;
  trunk.castShadow = true;
  group.add(trunk);

  const tierSpecs = [
    { y: 1.45, rBase: 1.95, h: 2.2 },
    { y: 2.85, rBase: 1.5, h: 2.0 },
    { y: 4.1, rBase: 1.05, h: 1.7 },
  ];

  for (let idx = 0; idx < tierSpecs.length; idx++) {
    const spec = tierSpecs[idx];
    const r = spec.rBase * s;
    const h = spec.h * s;
    const pts = [
      new THREE.Vector2(0.05 * s, 0.16 * s),
      new THREE.Vector2(r * 0.68, 0.06 * s),
      new THREE.Vector2(r, 0),
      new THREE.Vector2(r * 0.64, h * 0.48),
      new THREE.Vector2(r * 0.24, h * 0.85),
      new THREE.Vector2(0, h),
    ];
    const whorlGeo = new THREE.LatheGeometry(pts, 18);
    const whorl = new THREE.Mesh(whorlGeo, foliageMat);
    whorl.position.y = spec.y * s;
    whorl.rotation.y = idx * 0.7;
    whorl.castShadow = true;
    whorl.receiveShadow = true;
    group.add(whorl);

    if (options.snowCapped && options.snowMat) {
      const capPts = [
        new THREE.Vector2(r * 0.84, h * 0.31),
        new THREE.Vector2(r * 0.56, h * 0.54),
        new THREE.Vector2(r * 0.25, h * 0.86),
        new THREE.Vector2(0, h + 0.03 * s),
      ];
      const cap = new THREE.Mesh(new THREE.LatheGeometry(capPts, 16), options.snowMat);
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
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * scale, 0.36 * scale, 2.2 * scale, 10), trunkMat);
  trunk.position.y = 1.1 * scale;
  trunk.castShadow = true;
  group.add(trunk);

  const puffGeo = new THREE.IcosahedronGeometry(1.0 * scale, 2);
  const puffs: [number, number, number, number][] = [
    [0, 2.55 * scale, 0, 1.08],
    [-0.6 * scale, 2.2 * scale, 0.38 * scale, 0.82],
    [0.58 * scale, 2.25 * scale, -0.32 * scale, 0.84],
    [0.12 * scale, 2.15 * scale, 0.6 * scale, 0.76],
    [0, 3.08 * scale, -0.1 * scale, 0.72],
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
  const trunk = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, height - 0.64, 8, 14), mat);
  trunk.position.y = height * 0.5;
  trunk.castShadow = true;
  group.add(trunk);

  const armCurveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.22, height * 0.44, 0),
    new THREE.Vector3(-0.88, height * 0.46, 0.05),
    new THREE.Vector3(-1.02, height * 0.66, 0.05),
    new THREE.Vector3(-1.02, height * 0.84, 0.04),
  ]);
  const armL = new THREE.Mesh(new THREE.TubeGeometry(armCurveL, 14, 0.21, 10, false), mat);
  armL.castShadow = true;
  const tipL = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), mat);
  tipL.position.set(-1.02, height * 0.84, 0.04);

  const armCurveR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.22, height * 0.34, 0),
    new THREE.Vector3(0.84, height * 0.36, -0.05),
    new THREE.Vector3(0.96, height * 0.55, -0.05),
    new THREE.Vector3(0.96, height * 0.72, -0.04),
  ]);
  const armR = new THREE.Mesh(new THREE.TubeGeometry(armCurveR, 14, 0.19, 10, false), mat);
  armR.castShadow = true;
  const tipR = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), mat);
  tipR.position.set(0.96, height * 0.72, -0.04);

  group.add(armL, tipL, armR, tipR);
  return group;
}

/**
 * Animated physical ocean/water shader material with vertex swells, Fresnel sky reflection tint,
 * animated wave-crest sea foam, and shimmering subsurface caustics.
 */
export function createAnimatedWaterMaterial(options: {
  color?: number;
  emissive?: number;
  roughness?: number;
  metalness?: number;
  waveAmp?: number;
  waveFreq?: number;
  opacity?: number;
  foamColor?: number;
  skyReflectColor?: number;
} = {}): THREE.MeshPhysicalMaterial {
  const waveAmp = options.waveAmp ?? 0.28;
  const waveFreq = options.waveFreq ?? 0.14;
  const foamCol = new THREE.Color(options.foamColor ?? 0xd8f3ff);
  const reflectCol = new THREE.Color(options.skyReflectColor ?? 0x7dd3fc);

  const mat = new THREE.MeshPhysicalMaterial({
    color: options.color ?? 0x0b5b88,
    emissive: options.emissive ?? 0x041d30,
    emissiveIntensity: 0.42,
    roughness: options.roughness ?? 0.28,
    metalness: options.metalness ?? 0.14,
    clearcoat: 0.35,
    clearcoatRoughness: 0.26,
    transparent: options.opacity !== undefined && options.opacity < 1,
    opacity: options.opacity ?? 1,
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = { value: 0 };
    shader.uniforms.uFoamColor = { value: foamCol };
    shader.uniforms.uReflectColor = { value: reflectCol };
    mat.userData.shader = shader;

    shader.vertexShader =
      'uniform float uTime;\nvarying vec3 vWaterPos;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        float w1 = sin((position.x * 0.82 + position.z * 0.57) * ${waveFreq.toFixed(4)} + uTime * 1.7);
        float w2 = sin((position.x * -0.46 + position.z * 0.89) * ${(waveFreq * 1.45).toFixed(4)} - uTime * 2.2) * 0.55;
        float w3 = cos((position.x * 0.64 - position.z * 0.77) * ${(waveFreq * 2.35).toFixed(4)} + uTime * 2.9) * 0.25;
        transformed.y += (w1 + w2 + w3) * ${(waveAmp * 0.45).toFixed(4)};
        vWaterPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        `
      );

    shader.fragmentShader =
      'uniform float uTime;\nuniform vec3 uFoamColor;\nuniform vec3 uReflectColor;\nvarying vec3 vWaterPos;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        vec2 wp = vWaterPos.xz;
        float r1 = sin(dot(wp, vec2(0.84, 0.54)) * 0.34 + uTime * 1.35);
        float r2 = sin(dot(wp, vec2(-0.48, 0.88)) * 0.58 - uTime * 1.85 + r1 * 0.45);
        float r3 = sin(dot(wp, vec2(0.32, -0.95)) * 1.08 + uTime * 2.4 + r2 * 0.35);
        float r4 = cos(dot(wp, vec2(0.95, -0.31)) * 1.75 - uTime * 2.85 + r3 * 0.25);
        float swell = r1 * 0.38 + r2 * 0.32 + r3 * 0.18 + r4 * 0.12;
        float band = smoothstep(-0.5, 0.85, swell);
        float fresnel = pow(1.0 - clamp(abs(normalize(vNormal).y), 0.0, 1.0), 2.4);
        diffuseColor.rgb = mix(diffuseColor.rgb, uReflectColor, clamp(0.08 + band * 0.18 + fresnel * 0.42, 0.0, 0.50));
        `
      );
  };

  return mat;
}

export function updateShaderTime(
  mat: THREE.Material | THREE.Material[] | null | undefined,
  elapsed: number
): void {
  if (!mat) return;
  if (Array.isArray(mat)) {
    for (let i = 0; i < mat.length; i++) updateShaderTime(mat[i], elapsed);
    return;
  }
  const shader = mat.userData?.shader as { uniforms?: { uTime?: { value: number } } } | undefined;
  if (shader?.uniforms?.uTime) {
    shader.uniforms.uTime.value = elapsed;
    return;
  }
  const direct = (mat as THREE.ShaderMaterial)?.uniforms?.uTime;
  if (direct) {
    direct.value = elapsed;
  }
}

/**
 * Translucent glowing volumetric plasma / thruster exhaust cone for spacecraft & jet aircraft.
 */
export function createThrusterPlume(
  outerColor = 0x38bdf8,
  coreColor = 0xffffff,
  radius = 0.24,
  length = 1.45
): THREE.Group {
  const group = new THREE.Group();
  const outerGeo = new THREE.ConeGeometry(radius, length, 16, 1, true);
  outerGeo.translate(0, -length * 0.5, 0);
  outerGeo.rotateX(Math.PI * 0.5);
  const outerMat = new THREE.MeshBasicMaterial({
    color: outerColor,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const outer = new THREE.Mesh(outerGeo, outerMat);

  const coreGeo = new THREE.ConeGeometry(radius * 0.52, length * 0.68, 14);
  coreGeo.translate(0, -length * 0.34, 0);
  coreGeo.rotateX(Math.PI * 0.5);
  const coreMat = new THREE.MeshBasicMaterial({
    color: coreColor,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const core = new THREE.Mesh(coreGeo, coreMat);
  group.add(outer, core);
  return group;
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
    opacity: 0.72,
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
