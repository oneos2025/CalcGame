import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { soundEngine } from '../../utils/audio';
import {
  addThreePointLighting,
  createGridTileTexture,
  createParticlePool,
  createSkyGradientDome,
  createStoneMasonryTextures,
  createTurfPBRTextures,
} from '../../utils/threeMaterials';
import {
  createAnimatedWaterMaterial,
  createBeveledBox,
  createMountainRing,
  updateShaderTime,
} from '../../utils/threePrimitives';
import { createStudioScene } from '../../utils/threeSetup';
import { RunOutcome, ShellPhase } from '../GameShell';

interface CitadelSiege3DProps {
  phase: ShellPhase;
  runId: number;
  onGameOver: (outcome: RunOutcome) => void;
}

type TowerType = 'cannon' | 'frost' | 'tesla';

const TOWER_COST: Record<TowerType, number> = {
  cannon: 80,
  frost: 100,
  tesla: 140,
};

interface PadSlot {
  id: number;
  x: number;
  z: number;
  padMesh: THREE.Mesh;
  towerGroup: THREE.Group | null;
  type: TowerType | null;
  level: number;
  cooldown: number;
}

interface Creeper {
  mesh: THREE.Group;
  t: number;
  hp: number;
  maxHp: number;
  speed: number;
  slowTimer: number;
  reward: number;
  armored: boolean;
  active: boolean;
}

interface TowerShot {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  targetIdx: number;
  damage: number;
  slows: boolean;
  speed: number;
  active: boolean;
}

const WAYPOINTS: [number, number][] = [
  [-15, -14],
  [-4, -14],
  [-4, -5],
  [-13, -5],
  [-13, 5],
  [5, 5],
  [5, -9],
  [14, -9],
  [14, 12],
  [-6, 12],
  [-6, 16],
];

const PAD_COORDS: [number, number][] = [
  [-9, -10],
  [-8.5, 0],
  [-0.5, -10],
  [0, 0],
  [0.5, 9],
  [9.5, -4],
  [9.5, 5],
  [9.5, -13],
  [-10.5, 9],
  [4.5, 15.5],
];

function buildTurretMesh(type: TowerType, level: number): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.65, metalness: 0.3 });
  const accentColor = type === 'cannon' ? 0xf59e0b : type === 'frost' ? 0x38bdf8 : 0xa855f7;
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    roughness: 0.22,
    metalness: 0.78,
    emissive: accentColor,
    emissiveIntensity: 0.3 + level * 0.16,
  });

  // Fluted LatheGeometry stone pedestal
  const plinthPts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(1.36, 0),
    new THREE.Vector2(1.26, 0.25),
    new THREE.Vector2(1.06, 0.9),
    new THREE.Vector2(1.18, 1.15),
    new THREE.Vector2(0.01, 1.18),
  ];
  const plinth = new THREE.Mesh(new THREE.LatheGeometry(plinthPts, 16), stoneMat);
  plinth.castShadow = true;
  g.add(plinth);

  if (type === 'cannon') {
    const head = new THREE.Group();
    head.name = 'head';
    head.position.y = 1.48;
    const carriage = new THREE.Mesh(createBeveledBox(1.24, 0.62, 1.32, 0.14, 2), accentMat);
    const barrelPts = [
      new THREE.Vector2(0.18, -0.45),
      new THREE.Vector2(0.24, 0.1),
      new THREE.Vector2(0.16, 0.75),
      new THREE.Vector2(0.21, 0.92),
      new THREE.Vector2(0.12, 0.92),
    ];
    const barrelGeo = new THREE.LatheGeometry(barrelPts, 14);
    barrelGeo.rotateX(Math.PI * 0.5);
    const barrel = new THREE.Mesh(barrelGeo, stoneMat);
    barrel.position.set(0, 0.08, 0.52);
    head.add(carriage, barrel);
    g.add(head);
  } else if (type === 'frost') {
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), accentMat);
    crystal.name = 'head';
    crystal.scale.set(0.85, 1.35, 0.85);
    crystal.position.y = 2.18;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.09, 8, 24), stoneMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 1.4;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const shard = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.65, 6), accentMat);
      shard.position.set(Math.cos(a) * 0.76, 1.75, Math.sin(a) * 0.76);
      shard.rotation.z = Math.cos(a) * -0.25;
      g.add(shard);
    }
    g.add(crystal, ring);
  } else {
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.48, 1.75, 14), stoneMat);
    spire.position.y = 1.9;
    for (const cy of [1.65, 2.02, 2.38]) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.54 - (cy - 1.65) * 0.14, 0.085, 8, 20), accentMat);
      coil.rotation.x = Math.PI / 2;
      coil.position.y = cy;
      g.add(coil);
    }
    const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), accentMat);
    orb.name = 'head';
    orb.position.y = 2.95;
    g.add(spire, orb);
  }

  return g;
}

function buildRaiderModel(armored: boolean, castShadow: boolean): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: armored ? 0x9333ea : 0xef4444,
    roughness: 0.36,
    metalness: armored ? 0.72 : 0.42,
  });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.8 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

  const s = armored ? 1.18 : 1.0;
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.36 * s, 0.56 * s, 6, 12), bodyMat);
  torso.position.y = 0.68 * s;
  torso.castShadow = castShadow;

  const pauldronGeo = createBeveledBox(0.32 * s, 0.24 * s, 0.42 * s, 0.06, 2);
  for (const sx of [-0.46 * s, 0.46 * s]) {
    const p = new THREE.Mesh(pauldronGeo, ironMat);
    p.position.set(sx, 0.92 * s, 0);
    g.add(p);
  }

  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.28 * s, 14, 10), ironMat);
  helm.position.set(0, 1.24 * s, 0.04);
  const visor = new THREE.Mesh(createBeveledBox(0.36 * s, 0.1, 0.14 * s, 0.02, 1), eyeMat);
  visor.position.set(0, 1.23 * s, 0.26 * s);

  const hornGeo = new THREE.ConeGeometry(0.06 * s, 0.34 * s, 8);
  for (const hx of [-0.18 * s, 0.18 * s]) {
    const horn = new THREE.Mesh(hornGeo, bodyMat);
    horn.position.set(hx, 1.48 * s, 0.02);
    horn.rotation.z = hx > 0 ? -0.35 : 0.35;
    g.add(horn);
  }

  const shield = new THREE.Mesh(createBeveledBox(0.14 * s, 0.68 * s, 0.54 * s, 0.04, 2), ironMat);
  shield.position.set(-0.46 * s, 0.68 * s, 0.3 * s);
  shield.rotation.y = 0.42;

  g.add(torso, helm, visor, shield);
  return g;
}

export function CitadelSiege3D({ phase, runId, onGameOver }: CitadelSiege3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const onGameOverRef = useRef(onGameOver);
  onGameOverRef.current = onGameOver;

  const [selectedType, setSelectedType] = useState<TowerType>('cannon');
  const selectedTypeRef = useRef<TowerType>('cannon');
  selectedTypeRef.current = selectedType;

  const triggerNextWaveRef = useRef<() => void>(() => {});

  const [hud, setHud] = useState({
    gold: 200,
    lives: 15,
    wave: 1,
    score: 0,
    totalWaves: 7,
    hint: 'Click any stone foundation pad to build or upgrade a tower',
  });

  useEffect(() => {
    const mountEl = mountRef.current;
    if (!mountEl) return;

    const studio = createStudioScene(mountEl, {
      backgroundColor: 0x0d1828,
      fogColor: 0x1a2c44,
      fogExp2: 0.0052,
      exposure: 1.14,
      envTheme: 'coastal',
      bloom: { strength: 0.36, radius: 0.42, threshold: 0.86 },
    });
    const { scene, renderer, isSoftwareGl, maxAnisotropy } = studio;

    const skyDome = createSkyGradientDome('#0c192c', '#1e3a5f', '#4a6b8a');
    scene.add(skyDome);
    addThreePointLighting(scene, {
      keyColor: 0xffeacc,
      keyIntensity: 2.45,
      keyPos: [26, 40, 20],
      hemiSky: 0x93c5fd,
      hemiGround: 0x1e293b,
      hemiIntensity: 0.78,
      rimColor: 0x38bdf8,
      rimIntensity: 0.85,
      shadowBounds: 38,
      castShadow: !isSoftwareGl,
    });

    const turfPbr = createTurfPBRTextures(maxAnisotropy, 10, 10);
    const roadTex = createGridTileTexture('#3f3b36', '#2a2622', '#78716c', maxAnisotropy, 6, 6);
    const {
      map: stoneMap,
      bumpMap: stoneBump,
      normalMap: stoneNormal,
      roughnessMap: stoneRough,
    } = createStoneMasonryTextures(maxAnisotropy, 6, 2, [88, 98, 114]);

    // Highland fortress mountain range beyond the moat
    scene.add(
      createMountainRing({
        innerRadius: 62,
        outerRadius: 145,
        height: 36,
        seed: 5.2,
        baseColor: 0x263445,
        midColor: 0x45586e,
        peakColor: 0xdbeafe,
        snowLine: 0.7,
      })
    );

    // Animated moat ocean beneath the fortress plateau
    const moatGeo = new THREE.PlaneGeometry(148, 148, 52, 52);
    moatGeo.rotateX(-Math.PI * 0.5);
    const moatMat = createAnimatedWaterMaterial({
      color: 0x0a4a70,
      emissive: 0x041e30,
      waveAmp: 0.22,
      waveFreq: 0.22,
    });
    const moat = new THREE.Mesh(moatGeo, moatMat);
    moat.position.y = -2.0;
    scene.add(moat);

    // Beveled fortress island cliff + turf meadow with PBR normal/roughness
    const cliffMat = new THREE.MeshStandardMaterial({
      map: stoneMap,
      bumpMap: stoneBump,
      bumpScale: 0.35,
      normalMap: stoneNormal,
      roughnessMap: stoneRough,
      roughness: 0.88,
    });
    const cliffBase = new THREE.Mesh(createBeveledBox(39.4, 2.2, 39.4, 0.35, 2), cliffMat);
    cliffBase.position.y = -1.25;
    cliffBase.receiveShadow = true;
    const plateau = new THREE.Mesh(
      createBeveledBox(38, 0.3, 38, 0.12, 2),
      new THREE.MeshStandardMaterial({
        map: turfPbr.map,
        normalMap: turfPbr.normalMap,
        roughnessMap: turfPbr.roughnessMap,
        roughness: 0.86,
      })
    );
    plateau.position.y = -0.14;
    plateau.receiveShadow = true;
    scene.add(cliffBase, plateau);

    // Stone battlement merlons along fortress rim edges
    const merlonGeo = createBeveledBox(0.95, 0.68, 0.52, 0.06, 1);
    const merlons = new THREE.InstancedMesh(merlonGeo, cliffMat, 40);
    const mDummy = new THREE.Object3D();
    let mIdx = 0;
    for (let k = -16; k <= 16; k += 4) {
      for (const [mx, mz, ry] of [
        [k, -19.2, 0],
        [k, 19.2, 0],
        [-19.2, k, Math.PI * 0.5],
        [19.2, k, Math.PI * 0.5],
      ] as [number, number, number][]) {
        if (mIdx < 40) {
          mDummy.position.set(mx, 0.3, mz);
          mDummy.rotation.set(0, ry, 0);
          mDummy.updateMatrix();
          merlons.setMatrixAt(mIdx++, mDummy.matrix);
        }
      }
    }
    merlons.instanceMatrix.needsUpdate = true;
    scene.add(merlons);

    // Cobblestone road segments with beveled granite curb borders
    const roadMat = new THREE.MeshStandardMaterial({
      map: roadTex,
      normalMap: stoneNormal,
      roughness: 0.82,
      metalness: 0.08,
    });
    for (let i = 0; i < WAYPOINTS.length - 1; i++) {
      const [ax, az] = WAYPOINTS[i];
      const [bx, bz] = WAYPOINTS[i + 1];
      const cx = (ax + bx) * 0.5;
      const cz = (az + bz) * 0.5;
      const len = Math.hypot(bx - ax, bz - az) + 2.4;
      const seg = new THREE.Mesh(
        createBeveledBox(Math.abs(bx - ax) > 0.1 ? len : 2.6, 0.16, Math.abs(bz - az) > 0.1 ? len : 2.6, 0.04, 2),
        roadMat
      );
      seg.position.set(cx, 0.08, cz);
      seg.receiveShadow = true;
      scene.add(seg);
    }

    // Fluted Citadel Gate Portal with Masonry Gatehouse Pillars
    const portalArch = new THREE.Mesh(
      new THREE.TorusGeometry(2.1, 0.34, 12, 28, Math.PI),
      new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        emissive: 0xe11d48,
        emissiveIntensity: 1.25,
        roughness: 0.22,
      })
    );
    portalArch.position.set(WAYPOINTS[0][0], 0.3, WAYPOINTS[0][1]);
    portalArch.rotation.y = Math.PI / 2;
    scene.add(portalArch);
    const gatePillarGeo = createBeveledBox(0.72, 2.4, 0.72, 0.08, 2);
    for (const pzOff of [-2.1, 2.1]) {
      const gp = new THREE.Mesh(gatePillarGeo, cliffMat);
      gp.position.set(WAYPOINTS[0][0], 1.2, WAYPOINTS[0][1] + pzOff);
      gp.castShadow = !isSoftwareGl;
      scene.add(gp);
    }

    // Architectural Citadel Keep with corner turrets, conical slate roofs & floating crystal
    const keepGroup = new THREE.Group();
    keepGroup.position.set(WAYPOINTS[WAYPOINTS.length - 1][0], 0, WAYPOINTS[WAYPOINTS.length - 1][1]);
    const keepMat = new THREE.MeshStandardMaterial({
      map: stoneMap,
      bumpMap: stoneBump,
      bumpScale: 0.28,
      color: 0x64748b,
      roughness: 0.65,
      metalness: 0.22,
    });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.45, metalness: 0.25 });
    const keepBody = new THREE.Mesh(createBeveledBox(3.7, 3.6, 3.7, 0.22, 2), keepMat);
    keepBody.position.y = 1.8;
    keepBody.castShadow = !isSoftwareGl;
    keepGroup.add(keepBody);

    const turretGeo = new THREE.CylinderGeometry(0.55, 0.65, 4.3, 12);
    const turretRoofGeo = new THREE.ConeGeometry(0.76, 1.35, 12);
    for (const [tx, tz] of [
      [-1.7, -1.7],
      [1.7, -1.7],
      [-1.7, 1.7],
      [1.7, 1.7],
    ] as [number, number][]) {
      const t = new THREE.Mesh(turretGeo, keepMat);
      t.position.set(tx, 2.15, tz);
      const r = new THREE.Mesh(turretRoofGeo, roofMat);
      r.position.set(tx, 4.95, tz);
      keepGroup.add(t, r);
    }

    const keepCrystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.1, 0),
      new THREE.MeshPhysicalMaterial({
        color: 0xfbbf24,
        emissive: 0xd97706,
        emissiveIntensity: 0.95,
        roughness: 0.16,
        clearcoat: 1.0,
      })
    );
    keepCrystal.position.y = 5.1;
    keepGroup.add(keepCrystal);
    scene.add(keepGroup);

    // Multi-whorl LatheGeometry pines around island perimeter (no sharp 7-sided cones!)
    const treeCount = 34;
    const pineProfile = [
      new THREE.Vector2(0.18, 0),
      new THREE.Vector2(0.16, 0.85),
      new THREE.Vector2(1.15, 0.82),
      new THREE.Vector2(0.6, 1.75),
      new THREE.Vector2(0.92, 1.72),
      new THREE.Vector2(0.4, 2.55),
      new THREE.Vector2(0.68, 2.52),
      new THREE.Vector2(0.01, 3.45),
    ];
    const treeGeo = new THREE.LatheGeometry(pineProfile, 14);
    const treeMat = new THREE.MeshStandardMaterial({ color: 0x1e5c3a, roughness: 0.82 });
    const trees = new THREE.InstancedMesh(treeGeo, treeMat, treeCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < treeCount; i++) {
      const side = i % 4;
      const offset = -17 + ((i * 3.1) % 34);
      const edge = 17.5;
      const tx = side === 0 ? -edge : side === 1 ? edge : offset;
      const tz = side === 2 ? -edge : side === 3 ? edge : offset;
      const sc = 0.78 + (i % 4) * 0.22;
      dummy.position.set(tx, 0.02, tz);
      dummy.rotation.y = i;
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      trees.setMatrixAt(i, dummy.matrix);
    }
    trees.instanceMatrix.needsUpdate = true;
    scene.add(trees);

    // Sculpted Octagonal Beveled Foundation Pads (10 clickable build slots)
    const padPts = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(1.62, 0),
      new THREE.Vector2(1.54, 0.24),
      new THREE.Vector2(1.42, 0.3),
      new THREE.Vector2(0.01, 0.3),
    ];
    const padGeo = new THREE.LatheGeometry(padPts, 12);
    const pads: PadSlot[] = PAD_COORDS.map(([px, pz], idx) => {
      const m = new THREE.Mesh(
        padGeo,
        new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5, metalness: 0.32 })
      );
      m.position.set(px, 0.02, pz);
      m.receiveShadow = true;
      m.userData = { padId: idx };
      scene.add(m);
      return {
        id: idx,
        x: px,
        z: pz,
        padMesh: m,
        towerGroup: null,
        type: null,
        level: 0,
        cooldown: 0,
      };
    });

    // Articulated Armored Enemy Raiders (replacing BoxGeometry creepers)
    const creepers: Creeper[] = [];
    for (let i = 0; i < 24; i++) {
      const armored = i % 3 === 2;
      const g = buildRaiderModel(armored, !isSoftwareGl);
      g.visible = false;
      scene.add(g);
      creepers.push({
        mesh: g,
        t: 0,
        hp: 40,
        maxHp: 40,
        speed: 4.5,
        slowTimer: 0,
        reward: 22,
        armored,
        active: false,
      });
    }

    const shots: TowerShot[] = [];
    const shotGeo = new THREE.SphereGeometry(0.26, 12, 10);
    for (let i = 0; i < 28; i++) {
      const m = new THREE.Mesh(shotGeo, new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
      m.visible = false;
      scene.add(m);
      shots.push({
        mesh: m,
        x: 0,
        y: 2,
        z: 0,
        targetIdx: -1,
        damage: 15,
        slows: false,
        speed: 26,
        active: false,
      });
    }

    const particles = createParticlePool(scene, 120);

    const camera = new THREE.PerspectiveCamera(48, 1, 0.5, 480);
    camera.position.set(0, 29, 28);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.maxPolarAngle = Math.PI * 0.44;
    controls.minDistance = 16;
    controls.maxDistance = 48;

    const handleResize = () => studio.resize(mountEl.clientWidth, mountEl.clientHeight, camera);
    handleResize();
    const ro = new ResizeObserver(handleResize);
    ro.observe(mountEl);

    const segLens: number[] = [];
    let pathLen = 0;
    for (let i = 0; i < WAYPOINTS.length - 1; i++) {
      const d = Math.hypot(WAYPOINTS[i + 1][0] - WAYPOINTS[i][0], WAYPOINTS[i + 1][1] - WAYPOINTS[i][1]);
      segLens.push(d);
      pathLen += d;
    }

    const samplePath = (dist: number): [number, number, number] => {
      let rem = dist;
      for (let i = 0; i < segLens.length; i++) {
        if (rem <= segLens[i] || i === segLens.length - 1) {
          const frac = THREE.MathUtils.clamp(rem / segLens[i], 0, 1);
          const x = THREE.MathUtils.lerp(WAYPOINTS[i][0], WAYPOINTS[i + 1][0], frac);
          const z = THREE.MathUtils.lerp(WAYPOINTS[i][1], WAYPOINTS[i + 1][1], frac);
          const ang = Math.atan2(WAYPOINTS[i + 1][0] - WAYPOINTS[i][0], WAYPOINTS[i + 1][1] - WAYPOINTS[i][1]);
          return [x, z, ang];
        }
        rem -= segLens[i];
      }
      return [WAYPOINTS[0][0], WAYPOINTS[0][1], 0];
    };

    let gold = 200;
    let lives = 15;
    let wave = 1;
    const totalWaves = 7;
    let score = 0;
    let waveQueue = 0;
    let spawnTimer = 0;
    let waveBreak = 3.0;
    let hudTimer = 0;
    let ended = false;

    const buildOnPad = (padId: number) => {
      const p = pads[padId];
      if (!p) return;
      if (!p.type) {
        const chosen = selectedTypeRef.current;
        const cost = TOWER_COST[chosen];
        if (gold < cost) {
          setHud((h) => ({ ...h, hint: `Need ${cost}g for ${chosen} tower` }));
          soundEngine.play('hit');
          return;
        }
        gold -= cost;
        p.type = chosen;
        p.level = 1;
        p.towerGroup = buildTurretMesh(chosen, 1);
        p.towerGroup.position.set(p.x, 0.3, p.z);
        scene.add(p.towerGroup);
        soundEngine.play('collect');
        setHud((h) => ({ ...h, gold, hint: `Built ${chosen.toUpperCase()} Lv.1` }));
      } else if (p.level < 3) {
        const upgCost = Math.round(TOWER_COST[p.type] * (0.85 * p.level));
        if (gold < upgCost) {
          setHud((h) => ({ ...h, hint: `Need ${upgCost}g to upgrade Lv.${p.level + 1}` }));
          soundEngine.play('hit');
          return;
        }
        gold -= upgCost;
        p.level++;
        if (p.towerGroup) scene.remove(p.towerGroup);
        p.towerGroup = buildTurretMesh(p.type, p.level);
        p.towerGroup.position.set(p.x, 0.3, p.z);
        p.towerGroup.scale.setScalar(1 + (p.level - 1) * 0.12);
        scene.add(p.towerGroup);
        soundEngine.play('win');
        setHud((h) => ({ ...h, gold, hint: `Upgraded ${p.type?.toUpperCase()} to Lv.${p.level}` }));
      }
    };

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };
    const onPointerDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      if (phaseRef.current !== 'playing') return;
      if ((e.target as HTMLElement)?.closest('button')) return;
      if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 8) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(pads.map((p) => p.padMesh), false);
      if (hits.length > 0) {
        const padId = hits[0].object.userData.padId as number;
        buildOnPad(padId);
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const startWave = (w: number) => {
      waveQueue = 5 + w * 2;
      spawnTimer = 0.2;
    };

    triggerNextWaveRef.current = () => {
      if (waveBreak > 0 && waveQueue === 0) {
        waveBreak = 0;
        gold += 20;
        startWave(wave);
      }
    };

    const resetRun = () => {
      gold = 200;
      lives = 15;
      wave = 1;
      score = 0;
      waveQueue = 0;
      waveBreak = 1.5;
      ended = false;
      particles.reset();
      for (const p of pads) {
        if (p.towerGroup) scene.remove(p.towerGroup);
        p.towerGroup = null;
        p.type = null;
        p.level = 0;
      }
      for (const c of creepers) {
        c.active = false;
        c.mesh.visible = false;
      }
      for (const s of shots) {
        s.active = false;
        s.mesh.visible = false;
      }
      setHud({
        gold: 200,
        lives: 15,
        wave: 1,
        score: 0,
        totalWaves,
        hint: 'Click any stone foundation pad to build or upgrade a tower',
      });
    };
    resetRun();

    const finishRun = (won: boolean) => {
      if (ended) return;
      ended = true;
      onGameOverRef.current({
        score: Math.round(score + gold * 2 + lives * 50),
        won,
        summaryLabel: won ? `Citadel defended through all ${totalWaves} waves!` : `Citadel breached on Wave ${wave}`,
        metrics: [
          { label: 'Score', value: Math.round(score + gold * 2).toLocaleString() },
          { label: 'Wave', value: `${Math.min(wave, totalWaves)}/${totalWaves}` },
          { label: 'Lives Left', value: `${Math.max(0, lives)}` },
        ],
      });
    };

    const stopLoop = studio.startLoop((dt, elapsed) => {
      updateShaderTime(skyDome.material, elapsed);
      updateShaderTime(moatMat, elapsed);
      keepCrystal.rotation.y = elapsed * 1.4;
      controls.update();

      if (phaseRef.current !== 'playing') {
        studio.render(camera);
        return;
      }

      let activeCreepers = 0;
      for (const c of creepers) {
        if (c.active) activeCreepers++;
      }

      if (waveQueue > 0) {
        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          for (const c of creepers) {
            if (!c.active) {
              c.active = true;
              c.t = 0;
              c.slowTimer = 0;
              const hpScale = 45 + wave * 28;
              c.maxHp = c.armored ? hpScale * 1.7 : hpScale;
              c.hp = c.maxHp;
              c.speed = (c.armored ? 3.5 : 4.8) + wave * 0.2;
              c.reward = c.armored ? 28 : 18;
              c.mesh.visible = true;
              waveQueue--;
              spawnTimer = Math.max(0.55, 1.25 - wave * 0.08);
              break;
            }
          }
        }
      } else if (activeCreepers === 0) {
        if (wave >= totalWaves && score > 0) {
          finishRun(true);
        } else {
          waveBreak -= dt;
          if (waveBreak <= 0) {
            if (wave === 1 && score === 0) {
              startWave(1);
              waveBreak = 999;
            } else {
              wave++;
              gold += 45;
              score += 200;
              startWave(wave);
              waveBreak = 999;
            }
          }
        }
      } else {
        waveBreak = 3.5;
      }

      for (const c of creepers) {
        if (!c.active) continue;
        c.slowTimer = Math.max(0, c.slowTimer - dt);
        const curSpd = c.speed * (c.slowTimer > 0 ? 0.5 : 1);
        c.t += curSpd * dt;
        if (c.t >= pathLen) {
          c.active = false;
          c.mesh.visible = false;
          lives = Math.max(0, lives - (c.armored ? 2 : 1));
          soundEngine.play('hit');
          if (lives <= 0) finishRun(false);
          continue;
        }
        const [cx, cz, ang] = samplePath(c.t);
        c.mesh.position.set(cx, 0.14, cz);
        c.mesh.rotation.y = ang;
        const hpRatio = THREE.MathUtils.clamp(c.hp / c.maxHp, 0.35, 1);
        c.mesh.scale.set(1, hpRatio, 1);
      }

      for (const p of pads) {
        if (!p.type || !p.towerGroup) continue;
        const head = p.towerGroup.getObjectByName('head');
        if (head && p.type === 'frost') head.rotation.y += dt * 1.8;

        p.cooldown -= dt;
        const range = (p.type === 'cannon' ? 11.5 : p.type === 'frost' ? 10.0 : 12.5) + p.level * 1.2;

        let bestIdx = -1;
        let bestProgress = -1;
        for (let ci = 0; ci < creepers.length; ci++) {
          const c = creepers[ci];
          if (!c.active) continue;
          const d = Math.hypot(c.mesh.position.x - p.x, c.mesh.position.z - p.z);
          if (d <= range && c.t > bestProgress) {
            bestProgress = c.t;
            bestIdx = ci;
          }
        }

        if (bestIdx >= 0) {
          const target = creepers[bestIdx];
          if (head && p.type === 'cannon') {
            head.rotation.y = Math.atan2(target.mesh.position.x - p.x, target.mesh.position.z - p.z);
          }
          if (p.cooldown <= 0) {
            p.cooldown = p.type === 'cannon' ? 0.85 : p.type === 'frost' ? 1.05 : 0.42;
            for (const s of shots) {
              if (!s.active) {
                s.active = true;
                s.x = p.x;
                s.y = 2.1;
                s.z = p.z;
                s.targetIdx = bestIdx;
                s.damage = (p.type === 'cannon' ? 32 : p.type === 'frost' ? 18 : 22) * (1 + (p.level - 1) * 0.55);
                s.slows = p.type === 'frost';
                s.speed = p.type === 'tesla' ? 36 : 24;
                (s.mesh.material as THREE.MeshBasicMaterial).color.setHex(
                  p.type === 'cannon' ? 0xfbbf24 : p.type === 'frost' ? 0x38bdf8 : 0xc084fc
                );
                s.mesh.position.set(s.x, s.y, s.z);
                s.mesh.visible = true;
                break;
              }
            }
          }
        }
      }

      for (const s of shots) {
        if (!s.active) continue;
        const target = creepers[s.targetIdx];
        if (!target || !target.active) {
          s.active = false;
          s.mesh.visible = false;
          continue;
        }
        const tx = target.mesh.position.x;
        const ty = 1.0;
        const tz = target.mesh.position.z;
        const dx = tx - s.x;
        const dy = ty - s.y;
        const dz = tz - s.z;
        const dist = Math.hypot(dx, dy, dz);
        if (dist < 0.75) {
          s.active = false;
          s.mesh.visible = false;
          target.hp -= s.damage;
          if (s.slows) target.slowTimer = 2.4;
          particles.spawn(tx, 1.0, tz, (Math.random() - 0.5) * 6, 4, (Math.random() - 0.5) * 6, 0xfbbf24, 0.75, 0.3);
          if (target.hp <= 0) {
            target.active = false;
            target.mesh.visible = false;
            gold += target.reward;
            score += target.reward * 5;
            soundEngine.play('collect');
          }
        } else {
          s.x += (dx / dist) * s.speed * dt;
          s.y += (dy / dist) * s.speed * dt;
          s.z += (dz / dist) * s.speed * dt;
          s.mesh.position.set(s.x, s.y, s.z);
        }
      }

      particles.update(dt, -10);

      hudTimer += dt;
      if (hudTimer >= 0.1) {
        hudTimer = 0;
        setHud((prev) => ({
          ...prev,
          gold,
          lives,
          wave: Math.min(wave, totalWaves),
          score: Math.round(score),
        }));
      }

      studio.render(camera);
    });

    return () => {
      stopLoop();
      ro.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      studio.dispose();
    };
  }, [runId]);

  return (
    <div className="relative w-full h-full">
      <div ref={mountRef} className="w-full h-full" />

      {phase === 'playing' && (
        <>
          <div className="fixed top-3 left-3 sm:top-4 sm:left-4 z-10 pointer-events-none flex flex-wrap gap-2">
            <div className="bg-[#0E131D]/90 border border-white/15 rounded-lg px-3 py-1.5">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Gold</div>
              <div className="font-mono text-base font-bold text-amber-400 tabular-nums">{hud.gold}g</div>
            </div>
            <div className="bg-[#0E131D]/90 border border-white/15 rounded-lg px-3 py-1.5">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Citadel</div>
              <div className="font-mono text-base font-bold text-emerald-400 tabular-nums">{hud.lives} HP</div>
            </div>
            <div className="bg-[#0E131D]/90 border border-white/15 rounded-lg px-3 py-1.5">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Wave</div>
              <div className="font-mono text-base font-bold text-white tabular-nums">
                {hud.wave}/{hud.totalWaves}
              </div>
            </div>
          </div>

          <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-10 flex flex-wrap items-center justify-center gap-2 bg-[#0E131D]/95 border border-white/15 rounded-xl p-2">
            {(['cannon', 'frost', 'tesla'] as TowerType[]).map((t) => {
              const active = selectedType === t;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setSelectedType(t)}
                  className={`px-3 py-2 rounded-lg text-xs font-bold capitalize cursor-pointer ${
                    active ? 'bg-amber-500 text-[#0A0D13]' : 'bg-[#182030] text-slate-200 hover:bg-[#232e44]'
                  }`}
                >
                  {t} ({TOWER_COST[t]}g)
                </button>
              );
            })}
            <span className="hidden sm:inline text-xs text-slate-400 px-2">{hud.hint}</span>
          </div>
        </>
      )}
    </div>
  );
}
