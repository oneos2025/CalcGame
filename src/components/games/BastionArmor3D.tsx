import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { soundEngine } from '../../utils/audio';
import { getGamepadInput } from '../../utils/gamepad';
import {
  addThreePointLighting,
  createBrushedMetalTexture,
  createGridTileTexture,
  createParticlePool,
  createSkyGradientDome,
  createStoneMasonryTextures,
} from '../../utils/threeMaterials';
import { createBeveledBox } from '../../utils/threePrimitives';
import { createStudioScene } from '../../utils/threeSetup';
import { RunOutcome, ShellPhase } from '../GameShell';

interface BastionArmor3DProps {
  phase: ShellPhase;
  runId: number;
  touchControls: boolean;
  onGameOver: (outcome: RunOutcome) => void;
}

interface TankRig {
  root: THREE.Group;
  hull: THREE.Group;
  turret: THREE.Group;
  barrel: THREE.Mesh;
}

interface EnemyTank {
  rig: TankRig;
  x: number;
  z: number;
  heading: number;
  turretYaw: number;
  hp: number;
  maxHp: number;
  heavy: boolean;
  fireCd: number;
  recoil: number;
  active: boolean;
}

interface Shell {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  fromPlayer: boolean;
  bounces: number;
  life: number;
  active: boolean;
}

interface CoverBox {
  x: number;
  z: number;
  hw: number;
  hd: number;
  destructible: boolean;
  hp: number;
  mesh: THREE.Object3D;
}

function buildTankRig(
  armorColor: number,
  stripeColor: number,
  metalTex: THREE.CanvasTexture
): TankRig {
  const root = new THREE.Group();
  const hull = new THREE.Group();
  root.add(hull);

  const armorMat = new THREE.MeshPhysicalMaterial({
    color: armorColor,
    map: metalTex,
    roughness: 0.36,
    metalness: 0.62,
    clearcoat: 0.35,
  });
  const treadMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.85,
    metalness: 0.25,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: stripeColor,
    roughness: 0.32,
    metalness: 0.45,
  });
  const gunMetalMat = new THREE.MeshStandardMaterial({
    color: 0x1f2937,
    roughness: 0.35,
    metalness: 0.84,
  });

  // Sculpted sloped-glacis hull extruded from side profile with chamfered bevels
  const hullProfile = new THREE.Shape();
  hullProfile.moveTo(-1.45, 0.28);
  hullProfile.lineTo(1.38, 0.28);
  hullProfile.lineTo(1.66, 0.62); // front lower glacis
  hullProfile.lineTo(1.06, 0.96); // sloped upper glacis
  hullProfile.lineTo(-1.26, 0.96);
  hullProfile.lineTo(-1.58, 0.72); // sloped engine rear deck
  hullProfile.closePath();

  const hullGeo = new THREE.ExtrudeGeometry(hullProfile, {
    depth: 1.76,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.08,
    bevelSegments: 2,
  });
  hullGeo.rotateY(-Math.PI * 0.5);
  hullGeo.translate(0.88, 0, 0);
  const body = new THREE.Mesh(hullGeo, armorMat);
  body.castShadow = true;
  body.receiveShadow = true;
  hull.add(body);

  // Armored side skirts & reactive trim
  const skirtGeo = createBeveledBox(0.24, 0.36, 3.12, 0.06, 2);
  const stripeGeo = createBeveledBox(0.26, 0.11, 1.85, 0.03, 2);
  for (const side of [-1, 1]) {
    const skirt = new THREE.Mesh(skirtGeo, armorMat);
    skirt.position.set(side * 1.16, 0.56, 0);
    skirt.castShadow = true;
    const stripe = new THREE.Mesh(stripeGeo, accentMat);
    stripe.position.set(side * 1.18, 0.6, 0.12);
    hull.add(skirt, stripe);
  }

  // Looped caterpillar track belt + dished LatheGeometry road wheels
  const beltShape = new THREE.Shape();
  beltShape.moveTo(-1.35, -0.26);
  beltShape.lineTo(1.35, -0.26);
  beltShape.absarc(1.35, 0.04, 0.3, -Math.PI * 0.5, Math.PI * 0.5, false);
  beltShape.lineTo(-1.35, 0.34);
  beltShape.absarc(-1.35, 0.04, 0.3, Math.PI * 0.5, Math.PI * 1.5, false);
  const beltGeo = new THREE.ExtrudeGeometry(beltShape, {
    depth: 0.42,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  beltGeo.rotateY(-Math.PI * 0.5);
  beltGeo.translate(0.21, 0.32, 0);

  const wheelPts = [
    new THREE.Vector2(0.06, -0.24),
    new THREE.Vector2(0.25, -0.24),
    new THREE.Vector2(0.26, -0.18),
    new THREE.Vector2(0.18, 0),
    new THREE.Vector2(0.26, 0.18),
    new THREE.Vector2(0.25, 0.24),
    new THREE.Vector2(0.06, 0.24),
  ];
  const wheelGeo = new THREE.LatheGeometry(wheelPts, 16);
  wheelGeo.rotateZ(Math.PI * 0.5);

  for (const side of [-1, 1]) {
    const belt = new THREE.Mesh(beltGeo, treadMat);
    belt.position.set(side * 1.12, 0, 0);
    belt.castShadow = true;
    hull.add(belt);
    for (let wi = -2; wi <= 2; wi++) {
      const w = new THREE.Mesh(wheelGeo, armorMat);
      w.position.set(side * 1.13, 0.34, wi * 0.6);
      hull.add(w);
    }
  }

  // Rear engine deck vents & fuel drums
  const vent = new THREE.Mesh(createBeveledBox(1.25, 0.1, 0.55, 0.03, 2), treadMat);
  vent.position.set(0, 1.0, -0.95);
  hull.add(vent);

  // Articulated cast dome turret + chamfered bustle + mantlet + rifled gun barrel
  const turret = new THREE.Group();
  turret.position.set(0, 1.06, -0.06);
  root.add(turret);

  const turretPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(1.02, 0.0),
    new THREE.Vector2(0.95, 0.28),
    new THREE.Vector2(0.76, 0.52),
    new THREE.Vector2(0.42, 0.6),
    new THREE.Vector2(0.0, 0.62),
  ];
  const turretGeo = new THREE.LatheGeometry(turretPts, 18);
  const turretCore = new THREE.Mesh(turretGeo, armorMat);
  turretCore.scale.set(1.0, 1.0, 1.16);
  turretCore.castShadow = true;
  turret.add(turretCore);

  const bustle = new THREE.Mesh(createBeveledBox(1.16, 0.44, 0.88, 0.11, 2), armorMat);
  bustle.position.set(0, 0.28, -0.76);
  bustle.castShadow = true;
  turret.add(bustle);

  const mantlet = new THREE.Mesh(createBeveledBox(0.62, 0.36, 0.44, 0.1, 2), gunMetalMat);
  mantlet.position.set(0, 0.28, 0.92);
  turret.add(mantlet);

  const cupola = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.31, 0.2, 14), accentMat);
  cupola.position.set(0.32, 0.62, -0.16);
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.025, 1.1, 6), treadMat);
  antenna.position.set(-0.42, 0.86, -0.72);
  turret.add(cupola, antenna);

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 2.32, 14), gunMetalMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.28, 1.42);
  barrel.castShadow = true;
  const evacuator = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.42, 14), armorMat);
  evacuator.position.set(0, -0.15, 0);
  const brake = new THREE.Mesh(createBeveledBox(0.34, 0.28, 0.36, 0.07, 2), accentMat);
  brake.position.set(0, 1.14, 0);
  barrel.add(evacuator, brake);
  turret.add(barrel);

  return { root, hull, turret, barrel };
}

export function BastionArmor3D({ phase, runId, touchControls, onGameOver }: BastionArmor3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const onGameOverRef = useRef(onGameOver);
  onGameOverRef.current = onGameOver;

  const [hud, setHud] = useState({ score: 0, hp: 100, wave: 1, destroyed: 0, reloadPct: 100 });
  const vInRef = useRef({ move: 0, turn: 0, fire: false });

  useEffect(() => {
    const mountEl = mountRef.current;
    if (!mountEl) return;

    const studio = createStudioScene(mountEl, {
      backgroundColor: 0x1a141c,
      fogColor: 0x2b1d24,
      fogNear: 45,
      fogFar: 135,
      exposure: 1.12,
    });
    const { scene, renderer, isSoftwareGl, maxAnisotropy } = studio;

    scene.add(createSkyGradientDome('#13111c', '#4c262d', '#b4532a'));
    const rig = addThreePointLighting(scene, {
      keyColor: 0xffcf99,
      keyIntensity: 2.5,
      keyPos: [28, 42, 22],
      hemiSky: 0xfba979,
      hemiGround: 0x1f2937,
      hemiIntensity: 0.65,
      rimColor: 0x38bdf8,
      rimIntensity: 0.85,
      shadowBounds: 46,
      castShadow: !isSoftwareGl,
    });

    const metalTex = createBrushedMetalTexture('#64748b', maxAnisotropy, 2, 2);
    const floorTex = createGridTileTexture('#1e2430', '#2b3344', '#f59e0b', maxAnisotropy, 16, 16);
    const stoneTex = createStoneMasonryTextures(maxAnisotropy, 10, 2, [74, 86, 104]);

    const arenaHalf = 34;
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(arenaHalf * 2 + 8, arenaHalf * 2 + 8),
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.78, metalness: 0.16 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // Beveled stone masonry perimeter walls & fluted watchtowers with beacon roofs
    const wallMat = new THREE.MeshStandardMaterial({
      map: stoneTex.map,
      bumpMap: stoneTex.bumpMap,
      bumpScale: 0.12,
      roughness: 0.78,
      metalness: 0.18,
    });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.36, metalness: 0.68 });
    const sides: [number, number, number, number][] = [
      [0, -arenaHalf - 1, arenaHalf * 2 + 4, 2.1],
      [0, arenaHalf + 1, arenaHalf * 2 + 4, 2.1],
      [-arenaHalf - 1, 0, 2.1, arenaHalf * 2 + 4],
      [arenaHalf + 1, 0, 2.1, arenaHalf * 2 + 4],
    ];
    for (const [wx, wz, ww, wd] of sides) {
      const m = new THREE.Mesh(createBeveledBox(ww, 3.6, wd, 0.25, 2), wallMat);
      m.position.set(wx, 1.8, wz);
      m.receiveShadow = true;
      m.castShadow = !isSoftwareGl;
      const capStrip = new THREE.Mesh(createBeveledBox(ww + 0.2, 0.35, wd + 0.2, 0.08, 2), trimMat);
      capStrip.position.set(wx, 3.68, wz);
      scene.add(m, capStrip);
    }
    const towerProfile = [
      new THREE.Vector2(3.15, 0),
      new THREE.Vector2(2.75, 1.5),
      new THREE.Vector2(2.4, 8.2),
      new THREE.Vector2(2.95, 9.0),
      new THREE.Vector2(2.95, 9.8),
      new THREE.Vector2(0, 11.4),
    ];
    const towerGeo = new THREE.LatheGeometry(towerProfile, 16);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const tower = new THREE.Mesh(towerGeo, wallMat);
        tower.position.set(sx * (arenaHalf + 1), 0, sz * (arenaHalf + 1));
        tower.castShadow = !isSoftwareGl;
        const beacon = new THREE.Mesh(
          new THREE.TorusGeometry(2.6, 0.14, 8, 20),
          new THREE.MeshBasicMaterial({ color: 0xf59e0b })
        );
        beacon.rotation.x = Math.PI * 0.5;
        beacon.position.set(sx * (arenaHalf + 1), 9.4, sz * (arenaHalf + 1));
        scene.add(tower, beacon);
      }
    }

    // Beveled concrete bunkers with armored cap & strapped wooden supply crates
    const covers: CoverBox[] = [];
    const bunkerMat = new THREE.MeshStandardMaterial({
      map: stoneTex.map,
      bumpMap: stoneTex.bumpMap,
      bumpScale: 0.08,
      color: 0x94a3b8,
      roughness: 0.68,
      metalness: 0.25,
    });
    const crateMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.62, metalness: 0.12 });
    const strapMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.72 });
    const coverLayout: [number, number, number, number, boolean][] = [
      [-13, -12, 5.2, 2.6, false],
      [13, -12, 5.2, 2.6, false],
      [-13, 12, 5.2, 2.6, false],
      [13, 12, 5.2, 2.6, false],
      [0, -19, 6.0, 2.4, false],
      [0, 19, 6.0, 2.4, false],
      [-21, 0, 2.6, 6.0, false],
      [21, 0, 2.6, 6.0, false],
      [-6, 0, 2.0, 2.0, true],
      [6, 0, 2.0, 2.0, true],
      [0, -7, 2.0, 2.0, true],
      [0, 7, 2.0, 2.0, true],
    ];
    for (const [cx, cz, cw, cd, dest] of coverLayout) {
      const h = dest ? 1.85 : 2.6;
      const g = new THREE.Group();
      g.position.set(cx, 0, cz);
      if (dest) {
        const body = new THREE.Mesh(createBeveledBox(cw, h, cd, 0.14, 2), crateMat);
        body.position.y = h * 0.5;
        body.castShadow = !isSoftwareGl;
        body.receiveShadow = true;
        const band1 = new THREE.Mesh(createBeveledBox(cw + 0.08, 0.16, cd + 0.08, 0.04, 1), strapMat);
        band1.position.y = h * 0.28;
        const band2 = band1.clone();
        band2.position.y = h * 0.72;
        g.add(body, band1, band2);
      } else {
        const plinth = new THREE.Mesh(createBeveledBox(cw + 0.35, 0.5, cd + 0.35, 0.12, 2), strapMat);
        plinth.position.y = 0.25;
        const body = new THREE.Mesh(createBeveledBox(cw, h - 0.3, cd, 0.24, 2), bunkerMat);
        body.position.y = h * 0.5 + 0.1;
        body.castShadow = !isSoftwareGl;
        body.receiveShadow = true;
        const roof = new THREE.Mesh(createBeveledBox(cw - 0.4, 0.28, cd - 0.4, 0.1, 2), trimMat);
        roof.position.y = h + 0.05;
        g.add(plinth, body, roof);
      }
      scene.add(g);
      covers.push({ x: cx, z: cz, hw: cw * 0.5, hd: cd * 0.5, destructible: dest, hp: 2, mesh: g });
    }

    const playerRig = buildTankRig(0x475569, 0xf59e0b, metalTex);
    scene.add(playerRig.root);

    // Reticle ring on ground
    const reticle = new THREE.Mesh(
      new THREE.RingGeometry(0.7, 0.92, 24),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide })
    );
    reticle.rotation.x = -Math.PI / 2;
    reticle.position.y = 0.08;
    scene.add(reticle);

    // Enemy tanks pool (8)
    const enemies: EnemyTank[] = [];
    for (let i = 0; i < 8; i++) {
      const heavy = i % 3 === 2;
      const er = buildTankRig(heavy ? 0x7f1d1d : 0x3f6212, heavy ? 0xfbbf24 : 0xef4444, metalTex);
      if (heavy) er.root.scale.setScalar(1.18);
      er.root.visible = false;
      scene.add(er.root);
      enemies.push({
        rig: er,
        x: 0,
        z: 0,
        heading: 0,
        turretYaw: 0,
        hp: heavy ? 3 : 2,
        maxHp: heavy ? 3 : 2,
        heavy,
        fireCd: 2,
        recoil: 0,
        active: false,
      });
    }

    // Shells pool (32)
    const shells: Shell[] = [];
    const shellGeo = new THREE.SphereGeometry(0.24, 10, 8);
    const pShellMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 1.0 });
    const eShellMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 1.0 });
    for (let i = 0; i < 32; i++) {
      const m = new THREE.Mesh(shellGeo, i < 16 ? pShellMat : eShellMat);
      m.visible = false;
      scene.add(m);
      shells.push({
        mesh: m,
        x: 0,
        y: 1.32,
        z: 0,
        vx: 0,
        vz: 0,
        fromPlayer: i < 16,
        bounces: 0,
        life: 0,
        active: false,
      });
    }

    const particles = createParticlePool(scene, 140);

    const camera = new THREE.PerspectiveCamera(54, 1, 0.5, 240);
    const handleResize = () => studio.resize(mountEl.clientWidth, mountEl.clientHeight, camera);
    handleResize();
    const ro = new ResizeObserver(handleResize);
    ro.observe(mountEl);

    const keys: Record<string, boolean> = {};
    const onKeyDown = (e: KeyboardEvent) => {
      keys[e.code] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const raycaster = new THREE.Raycaster();
    const mouseNdc = new THREE.Vector2(0, 0);
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.2);
    const aimPoint = new THREE.Vector3(0, 1.2, 8);
    let mouseDown = false;

    const updateMouseAim = (clientX: number, clientY: number) => {
      const rect = mountEl.getBoundingClientRect();
      mouseNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      mouseNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouseNdc, camera);
      raycaster.ray.intersectPlane(groundPlane, aimPoint);
    };

    const onPointerMove = (e: PointerEvent) => {
      updateMouseAim(e.clientX, e.clientY);
    };
    const onPointerDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement)?.closest('button')) return;
      updateMouseAim(e.clientX, e.clientY);
      mouseDown = true;
    };
    const onPointerUp = () => {
      mouseDown = false;
    };
    mountEl.addEventListener('pointermove', onPointerMove);
    mountEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);

    let px = 0;
    let pz = 14;
    let pHeading = Math.PI;
    let pTurretYaw = Math.PI;
    let pHp = 100;
    let pRecoil = 0;
    let fireCd = 0;
    let wave = 1;
    let score = 0;
    let destroyed = 0;
    let hudTimer = 0;
    let ended = false;

    const resolveBoxPush = (x: number, z: number, radius: number): [number, number] => {
      let nx = THREE.MathUtils.clamp(x, -arenaHalf + radius, arenaHalf - radius);
      let nz = THREE.MathUtils.clamp(z, -arenaHalf + radius, arenaHalf - radius);
      for (const c of covers) {
        if (c.hp <= 0) continue;
        const closestX = THREE.MathUtils.clamp(nx, c.x - c.hw, c.x + c.hw);
        const closestZ = THREE.MathUtils.clamp(nz, c.z - c.hd, c.z + c.hd);
        const dx = nx - closestX;
        const dz = nz - closestZ;
        const d2 = dx * dx + dz * dz;
        if (d2 < radius * radius) {
          const d = Math.sqrt(d2);
          if (d > 0.001) {
            const push = radius - d;
            nx += (dx / d) * push;
            nz += (dz / d) * push;
          } else {
            nx += radius;
          }
        }
      }
      return [nx, nz];
    };

    const spawnWave = (w: number) => {
      const count = Math.min(7, 2 + w);
      const corners: [number, number][] = [
        [-27, -27],
        [27, -27],
        [-27, 27],
        [27, 27],
        [0, -29],
        [-29, 0],
        [29, 0],
      ];
      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        if (i < count) {
          const [sx, sz] = corners[i % corners.length];
          e.x = sx;
          e.z = sz;
          e.heading = Math.atan2(px - sx, pz - sz);
          e.turretYaw = e.heading;
          e.hp = (e.heavy ? 3 : 2) + Math.floor((w - 1) / 2);
          e.maxHp = e.hp;
          e.fireCd = 1.4 + i * 0.35;
          e.recoil = 0;
          e.active = true;
          e.rig.root.visible = true;
          e.rig.root.position.set(sx, 0, sz);
        } else {
          e.active = false;
          e.rig.root.visible = false;
        }
      }
    };

    const spawnShell = (fromPlayer: boolean, x: number, z: number, angle: number, spd: number) => {
      const start = fromPlayer ? 0 : 16;
      const end = fromPlayer ? 16 : 32;
      for (let i = start; i < end; i++) {
        const s = shells[i];
        if (!s.active) {
          s.active = true;
          s.fromPlayer = fromPlayer;
          s.x = x;
          s.y = 1.32;
          s.z = z;
          s.vx = Math.sin(angle) * spd;
          s.vz = Math.cos(angle) * spd;
          s.bounces = fromPlayer ? 1 : 0;
          s.life = 2.4;
          s.mesh.position.set(x, s.y, z);
          s.mesh.visible = true;
          return;
        }
      }
    };

    const resetRun = () => {
      px = 0;
      pz = 14;
      pHeading = Math.PI;
      pTurretYaw = Math.PI;
      pHp = 100;
      pRecoil = 0;
      fireCd = 0;
      wave = 1;
      score = 0;
      destroyed = 0;
      ended = false;
      particles.reset();
      for (const c of covers) {
        c.hp = 2;
        c.mesh.visible = true;
      }
      for (const s of shells) {
        s.active = false;
        s.mesh.visible = false;
      }
      spawnWave(1);
      playerRig.root.position.set(px, 0, pz);
      camera.position.set(px * 0.72, 23, pz * 0.72 + 21);
      camera.lookAt(px * 0.85, 0.6, pz * 0.85 - 2);
      setHud({ score: 0, hp: 100, wave: 1, destroyed: 0, reloadPct: 100 });
    };
    resetRun();

    const finishRun = () => {
      if (ended) return;
      ended = true;
      onGameOverRef.current({
        score: Math.round(score),
        won: wave >= 4 || destroyed >= 10,
        summaryLabel: `Reached Wave ${wave} · Destroyed ${destroyed} armored units`,
        metrics: [
          { label: 'Score', value: Math.round(score).toLocaleString() },
          { label: 'Wave', value: `${wave}` },
          { label: 'Destroyed', value: `${destroyed}` },
        ],
      });
    };

    const camScratch = new THREE.Vector3();

    const stopLoop = studio.startLoop((dt, elapsed) => {
      if (phaseRef.current === 'title') {
        const a = elapsed * 0.3;
        camera.position.set(Math.cos(a) * 26, 20, Math.sin(a) * 26);
        camera.lookAt(0, 1, 0);
        playerRig.turret.rotation.y = a + Math.PI * 0.5;
        renderer.render(scene, camera);
        return;
      }

      if (phaseRef.current !== 'playing') {
        renderer.render(scene, camera);
        return;
      }

      const vi = vInRef.current;
      const gp = getGamepadInput();
      let move = vi.move - (gp.connected ? gp.ly : 0);
      if (keys['KeyW'] || keys['ArrowUp']) move += 1;
      if (keys['KeyS'] || keys['ArrowDown']) move -= 0.75;
      move = THREE.MathUtils.clamp(move, -1, 1);
      let turn = vi.turn - (gp.connected ? gp.lx : 0);
      if (keys['KeyA'] || keys['ArrowLeft']) turn += 1;
      if (keys['KeyD'] || keys['ArrowRight']) turn -= 1;
      turn = THREE.MathUtils.clamp(turn, -1, 1);

      pHeading += turn * 2.15 * dt;
      const spd = 12.5 * move;
      px += Math.sin(pHeading) * spd * dt;
      pz += Math.cos(pHeading) * spd * dt;
      [px, pz] = resolveBoxPush(px, pz, 1.55);

      if (gp.connected && Math.hypot(gp.rx, gp.ry) > 0.16) {
        aimPoint.set(px + gp.rx * 14, 1.2, pz + gp.ry * 14);
      }

      pTurretYaw = Math.atan2(aimPoint.x - px, aimPoint.z - pz);
      if (keys['KeyQ']) pTurretYaw += 2.2 * dt;
      if (keys['KeyE']) pTurretYaw -= 2.2 * dt;

      reticle.position.set(aimPoint.x, 0.08, aimPoint.z);

      pRecoil = Math.max(0, pRecoil - dt * 1.4);
      playerRig.root.position.set(px, 0, pz);
      playerRig.hull.rotation.y = pHeading;
      playerRig.turret.rotation.y = pTurretYaw;
      playerRig.barrel.position.z = 1.38 - pRecoil * 0.35;

      // Firing
      fireCd = Math.max(0, fireCd - dt);
      if ((mouseDown || keys['Space'] || vi.fire || (gp.connected && (gp.zr || gp.a))) && fireCd <= 0) {
        fireCd = 0.55;
        pRecoil = 1;
        const muzzleX = px + Math.sin(pTurretYaw) * 2.45;
        const muzzleZ = pz + Math.cos(pTurretYaw) * 2.45;
        spawnShell(true, muzzleX, muzzleZ, pTurretYaw, 36);
        soundEngine.play('shoot');
        particles.spawn(muzzleX, 1.32, muzzleZ, Math.sin(pTurretYaw) * 6, 1.5, Math.cos(pTurretYaw) * 6, 0xfbbf24, 0.9, 0.28);
      }

      // Update enemy tanks
      let aliveEnemies = 0;
      for (const e of enemies) {
        if (!e.active) continue;
        aliveEnemies++;
        const dx = px - e.x;
        const dz = pz - e.z;
        const dist = Math.max(0.1, Math.hypot(dx, dz));
        const targetAng = Math.atan2(dx, dz);

        let diff = targetAng - e.heading;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        e.heading += THREE.MathUtils.clamp(diff, -1.3 * dt, 1.3 * dt);
        e.turretYaw = targetAng;

        const eSpd = e.heavy ? 4.8 : 6.8;
        if (dist > 10.5) {
          e.x += Math.sin(e.heading) * eSpd * dt;
          e.z += Math.cos(e.heading) * eSpd * dt;
          [e.x, e.z] = resolveBoxPush(e.x, e.z, 1.65);
        }

        e.recoil = Math.max(0, e.recoil - dt * 1.4);
        e.rig.root.position.set(e.x, 0, e.z);
        e.rig.hull.rotation.y = e.heading;
        e.rig.turret.rotation.y = e.turretYaw;
        e.rig.barrel.position.z = 1.38 - e.recoil * 0.3;

        e.fireCd -= dt;
        if (e.fireCd <= 0 && dist < 44) {
          e.fireCd = Math.max(1.2, (e.heavy ? 2.1 : 2.6) - wave * 0.12);
          e.recoil = 1;
          const mx = e.x + Math.sin(e.turretYaw) * 2.5;
          const mz = e.z + Math.cos(e.turretYaw) * 2.5;
          spawnShell(false, mx, mz, e.turretYaw, 24);
        }
      }

      if (aliveEnemies === 0) {
        wave++;
        pHp = Math.min(100, pHp + 25);
        score += 400 * wave;
        spawnWave(wave);
        soundEngine.play('win');
      }

      // Shells update & collisions
      for (const s of shells) {
        if (!s.active) continue;
        s.life -= dt;
        const nextX = s.x + s.vx * dt;
        const nextZ = s.z + s.vz * dt;
        if (s.life <= 0) {
          s.active = false;
          s.mesh.visible = false;
          continue;
        }

        // Wall bounce or expire
        if (Math.abs(nextX) > arenaHalf - 0.35 || Math.abs(nextZ) > arenaHalf - 0.35) {
          if (s.bounces > 0) {
            s.bounces--;
            if (Math.abs(nextX) > arenaHalf - 0.35) s.vx *= -1;
            if (Math.abs(nextZ) > arenaHalf - 0.35) s.vz *= -1;
          } else {
            s.active = false;
            s.mesh.visible = false;
            particles.spawn(s.x, 1.2, s.z, 0, 3, 0, 0xf59e0b, 0.8, 0.3);
            continue;
          }
        } else {
          s.x = nextX;
          s.z = nextZ;
        }

        // Cover collision
        let hitCover = false;
        for (const c of covers) {
          if (c.hp <= 0) continue;
          if (Math.abs(s.x - c.x) < c.hw + 0.25 && Math.abs(s.z - c.z) < c.hd + 0.25) {
            hitCover = true;
            if (c.destructible) {
              c.hp--;
              if (c.hp <= 0) {
                c.mesh.visible = false;
                score += 60;
                pHp = Math.min(100, pHp + 8);
                soundEngine.play('collect');
              }
            }
            particles.spawn(s.x, 1.2, s.z, (Math.random() - 0.5) * 8, 5, (Math.random() - 0.5) * 8, 0xfbbf24, 0.9, 0.35);
            break;
          }
        }
        if (hitCover) {
          s.active = false;
          s.mesh.visible = false;
          continue;
        }

        s.mesh.position.set(s.x, s.y, s.z);

        if (s.fromPlayer) {
          for (const e of enemies) {
            if (!e.active) continue;
            if (Math.hypot(s.x - e.x, s.z - e.z) < 1.85) {
              s.active = false;
              s.mesh.visible = false;
              e.hp--;
              soundEngine.play('hit');
              particles.spawn(e.x, 1.4, e.z, (Math.random() - 0.5) * 8, 6, (Math.random() - 0.5) * 8, 0xf97316, 1.0, 0.35);
              if (e.hp <= 0) {
                e.active = false;
                e.rig.root.visible = false;
                destroyed++;
                score += (e.heavy ? 350 : 200) * wave;
                soundEngine.play('collect');
                for (let k = 0; k < 14; k++) {
                  particles.spawn(
                    e.x,
                    1.2,
                    e.z,
                    (Math.random() - 0.5) * 16,
                    3 + Math.random() * 10,
                    (Math.random() - 0.5) * 16,
                    k % 2 === 0 ? 0xf97316 : 0xfef08a,
                    1.3,
                    0.55
                  );
                }
              }
              break;
            }
          }
        } else if (Math.hypot(s.x - px, s.z - pz) < 1.65) {
          s.active = false;
          s.mesh.visible = false;
          pHp = Math.max(0, pHp - 15);
          soundEngine.play('hit');
          particles.spawn(px, 1.3, pz, 0, 5, 0, 0xf43f5e, 1.1, 0.4);
          if (pHp <= 0) {
            finishRun();
          }
        }
      }

      particles.update(dt, -14);

      // Tactical elevated isometric chase camera
      camera.position.lerp(camScratch.set(px * 0.72, 23, pz * 0.72 + 21), Math.min(1, dt * 6));
      camera.lookAt(px * 0.85, 0.6, pz * 0.85 - 2);
      rig.updateKeyTarget(px, 0, pz, 28, 42, 22);

      hudTimer += dt;
      if (hudTimer >= 0.08) {
        hudTimer = 0;
        setHud({
          score: Math.round(score),
          hp: Math.round(pHp),
          wave,
          destroyed,
          reloadPct: Math.round(Math.max(0, 1 - fireCd / 0.55) * 100),
        });
      }

      renderer.render(scene, camera);
    });

    return () => {
      stopLoop();
      ro.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      mountEl.removeEventListener('pointermove', onPointerMove);
      mountEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      studio.dispose();
    };
  }, [runId]);

  return (
    <div className="relative w-full h-full">
      <div ref={mountRef} className="w-full h-full cursor-crosshair" />

      {phase === 'playing' && (
        <>
          <div className="fixed top-3 left-3 sm:top-4 sm:left-4 z-10 pointer-events-none flex flex-wrap gap-2">
            <div className="bg-[#0E131D]/90 border border-white/15 rounded-lg px-3 py-1.5">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Score</div>
              <div className="font-mono text-base font-bold text-white tabular-nums">
                {hud.score.toLocaleString()}
              </div>
            </div>
            <div className="bg-[#0E131D]/90 border border-white/15 rounded-lg px-3 py-1.5">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Armor</div>
              <div
                className={`font-mono text-base font-bold tabular-nums ${
                  hud.hp > 50 ? 'text-emerald-400' : hud.hp > 25 ? 'text-amber-400' : 'text-red-400'
                }`}
              >
                {hud.hp}%
              </div>
            </div>
            <div className="bg-[#0E131D]/90 border border-white/15 rounded-lg px-3 py-1.5">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Wave · Kills</div>
              <div className="font-mono text-base font-bold text-amber-400 tabular-nums">
                W{hud.wave} · {hud.destroyed}
              </div>
            </div>
          </div>

          {touchControls && (
            <div className="fixed bottom-4 left-4 right-4 z-10 flex items-end justify-between pointer-events-none">
              <div className="grid grid-cols-3 gap-1.5 pointer-events-auto">
                <div />
                <button
                  type="button"
                  onPointerDown={() => (vInRef.current.move = 1)}
                  onPointerUp={() => (vInRef.current.move = 0)}
                  className="w-12 h-11 rounded-lg bg-[#131924]/90 border border-white/20 text-xs font-bold text-white"
                >
                  Fwd
                </button>
                <div />
                <button
                  type="button"
                  onPointerDown={() => (vInRef.current.turn = 1)}
                  onPointerUp={() => (vInRef.current.turn = 0)}
                  className="w-12 h-11 rounded-lg bg-[#131924]/90 border border-white/20 text-xs font-bold text-white"
                >
                  Left
                </button>
                <button
                  type="button"
                  onPointerDown={() => (vInRef.current.move = -0.8)}
                  onPointerUp={() => (vInRef.current.move = 0)}
                  className="w-12 h-11 rounded-lg bg-[#131924]/90 border border-white/20 text-xs font-bold text-white"
                >
                  Rev
                </button>
                <button
                  type="button"
                  onPointerDown={() => (vInRef.current.turn = -1)}
                  onPointerUp={() => (vInRef.current.turn = 0)}
                  className="w-12 h-11 rounded-lg bg-[#131924]/90 border border-white/20 text-xs font-bold text-white"
                >
                  Right
                </button>
              </div>
              <button
                type="button"
                onPointerDown={() => (vInRef.current.fire = true)}
                onPointerUp={() => (vInRef.current.fire = false)}
                className="pointer-events-auto px-6 h-12 rounded-lg bg-amber-500 text-[#0A0D13] text-xs font-bold"
              >
                Fire Shell
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
