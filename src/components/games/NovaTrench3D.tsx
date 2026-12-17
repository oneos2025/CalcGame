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
} from '../../utils/threeMaterials';
import { createAirfoilWingGeometry, createBeveledBox } from '../../utils/threePrimitives';
import { createStudioScene } from '../../utils/threeSetup';
import { RunOutcome, ShellPhase } from '../GameShell';

interface NovaTrench3DProps {
  phase: ShellPhase;
  runId: number;
  touchControls: boolean;
  onGameOver: (outcome: RunOutcome) => void;
}

interface TrenchObstacle {
  segIdx: number;
  kind: 'pylon' | 'turret' | 'crossbar' | 'core';
  x: number;
  y: number;
  hp: number;
  group: THREE.Group;
  hit: boolean;
}

interface LaserBolt {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vz: number;
  life: number;
  active: boolean;
}

function buildStarfighter(metalTex: THREE.CanvasTexture): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: 0xe2e8f0,
    map: metalTex,
    roughness: 0.24,
    metalness: 0.68,
    clearcoat: 0.78,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.3, metalness: 0.45 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.8 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 1.15,
    roughness: 0.16,
  });

  // Sculpted LatheGeometry needle-nose starfighter fuselage
  const hullPts = [
    new THREE.Vector2(0.0, -1.65),
    new THREE.Vector2(0.18, -1.15),
    new THREE.Vector2(0.36, -0.35),
    new THREE.Vector2(0.46, 0.35),
    new THREE.Vector2(0.42, 0.98),
    new THREE.Vector2(0.28, 1.32),
    new THREE.Vector2(0.0, 1.38),
  ];
  const hullGeo = new THREE.LatheGeometry(hullPts, 18);
  hullGeo.rotateX(Math.PI * 0.5);
  const hull = new THREE.Mesh(hullGeo, bodyMat);
  hull.scale.set(1.08, 0.76, 1.0);
  g.add(hull);

  // Tinted bubble canopy + dorsal spine
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), glowMat);
  canopy.scale.set(0.84, 0.62, 1.85);
  canopy.position.set(0, 0.24, -0.05);
  g.add(canopy);

  // Swept cambered airfoil main delta wings
  const mainWingGeo = createAirfoilWingGeometry(3.85, 1.25, 0.46, 0.14, 0.55);
  mainWingGeo.rotateY(Math.PI * 0.5);
  const mainWings = new THREE.Mesh(mainWingGeo, bodyMat);
  mainWings.position.set(0, -0.02, 0.42);
  g.add(mainWings);

  // Dorsal tail stabilizer fin
  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0);
  finShape.lineTo(0.75, 0);
  finShape.quadraticCurveTo(0.82, 0.48, 0.52, 0.68);
  finShape.quadraticCurveTo(0.25, 0.62, 0, 0.12);
  finShape.closePath();
  const finGeo = new THREE.ExtrudeGeometry(finShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  finGeo.rotateY(-Math.PI * 0.5);
  finGeo.translate(0.03, 0.16, 0.52);
  g.add(new THREE.Mesh(finGeo, trimMat));

  // Cheek intakes, wingtip laser pods & twin plasma exhaust cowlings
  for (const s of [-1, 1]) {
    const intake = new THREE.Mesh(createBeveledBox(0.28, 0.26, 0.78, 0.08, 2), darkMat);
    intake.position.set(s * 0.36, 0.02, 0.25);

    const tipPod = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.48, 12), trimMat);
    tipPod.rotation.x = Math.PI / 2;
    tipPod.position.set(s * 1.9, 0.12, 0.48);

    const tipGlow = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), glowMat);
    tipGlow.position.set(s * 1.9, 0.12, -0.28);

    const nozzle = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 8, 16), darkMat);
    nozzle.position.set(s * 0.32, 0.02, 1.18);
    const engine = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.62, 12), glowMat);
    engine.rotation.x = Math.PI / 2;
    engine.position.set(s * 0.32, 0.02, 1.46);
    g.add(intake, tipPod, tipGlow, nozzle, engine);
  }

  return g;
}

export function NovaTrench3D({ phase, runId, touchControls, onGameOver }: NovaTrench3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const onGameOverRef = useRef(onGameOver);
  onGameOverRef.current = onGameOver;

  const [hud, setHud] = useState({ score: 0, shield: 100, sector: 1, turretsDown: 0 });
  const vInRef = useRef({ x: 0, y: 0, fire: false, roll: false });

  useEffect(() => {
    const mountEl = mountRef.current;
    if (!mountEl) return;

    const studio = createStudioScene(mountEl, {
      backgroundColor: 0x040710,
      fogColor: 0x070d1d,
      fogNear: 28,
      fogFar: 118,
      exposure: 1.18,
    });
    const { scene, renderer, maxAnisotropy } = studio;

    scene.add(createSkyGradientDome('#020409', '#091124', '#162544'));
    addThreePointLighting(scene, {
      keyColor: 0xdbeafe,
      keyIntensity: 2.2,
      keyPos: [8, 22, 16],
      hemiSky: 0x38bdf8,
      hemiGround: 0x1e1b4b,
      hemiIntensity: 0.72,
      rimColor: 0xf97316,
      rimIntensity: 0.9,
      castShadow: false,
    });

    const trenchHalfW = 7.2;
    const trenchH = 9.0;
    const segLen = 9.0;
    const segCount = 16;

    const hullTex = createGridTileTexture('#141c2c', '#26344f', '#f97316', maxAnisotropy, 4, 4);
    const trenchMat = new THREE.MeshStandardMaterial({ map: hullTex, roughness: 0.46, metalness: 0.58 });
    const ribMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.36, metalness: 0.78 });
    const conduitMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.75,
      roughness: 0.25,
    });

    // Shared curved wall buttress rib geometry (ExtrudeGeometry)
    const ribShape = new THREE.Shape();
    ribShape.moveTo(0, 0);
    ribShape.lineTo(1.2, 0);
    ribShape.lineTo(0.82, 2.2);
    ribShape.lineTo(0.55, 7.6);
    ribShape.lineTo(0.85, trenchH);
    ribShape.lineTo(0, trenchH);
    ribShape.closePath();
    const ribGeo = new THREE.ExtrudeGeometry(ribShape, {
      depth: 0.55,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.06,
      bevelSegments: 2,
    });
    ribGeo.translate(0, 0, -0.275);
    const conduitGeo = new THREE.CylinderGeometry(0.11, 0.11, segLen, 10);
    conduitGeo.rotateX(Math.PI * 0.5);

    const segments: { group: THREE.Group; z: number }[] = [];
    for (let i = 0; i < segCount; i++) {
      const g = new THREE.Group();
      const floor = new THREE.Mesh(createBeveledBox(trenchHalfW * 2, 0.45, segLen, 0.08, 1), trenchMat);
      floor.position.y = -0.22;
      const lWall = new THREE.Mesh(createBeveledBox(1.25, trenchH, segLen, 0.12, 1), trenchMat);
      lWall.position.set(-trenchHalfW - 0.6, trenchH * 0.5 - 0.2, 0);
      const rWall = new THREE.Mesh(createBeveledBox(1.25, trenchH, segLen, 0.12, 1), trenchMat);
      rWall.position.set(trenchHalfW + 0.6, trenchH * 0.5 - 0.2, 0);

      const ribL = new THREE.Mesh(ribGeo, ribMat);
      ribL.position.set(-trenchHalfW, 0, 0);
      const ribR = new THREE.Mesh(ribGeo, ribMat);
      ribR.rotation.y = Math.PI;
      ribR.position.set(trenchHalfW, 0, 0);

      const pipeL = new THREE.Mesh(conduitGeo, conduitMat);
      pipeL.position.set(-trenchHalfW + 0.15, 2.2, 0);
      const pipeR = new THREE.Mesh(conduitGeo, conduitMat);
      pipeR.position.set(trenchHalfW - 0.15, 2.2, 0);
      g.add(floor, lWall, rWall, ribL, ribR, pipeL, pipeR);
      g.position.z = -i * segLen;
      scene.add(g);
      segments.push({ group: g, z: -i * segLen });
    }

    // Glowing Reactor Exhaust Core down trench horizon with orbital energy halo
    const reactorSun = new THREE.Mesh(
      new THREE.SphereGeometry(4.4, 24, 18),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    reactorSun.position.set(0, 4.2, -135);
    const reactorHalo = new THREE.Mesh(
      new THREE.TorusGeometry(6.2, 0.35, 10, 32),
      new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.72 })
    );
    reactorHalo.position.set(0, 4.2, -135);
    scene.add(reactorSun, reactorHalo);

    const metalTex = createBrushedMetalTexture('#cbd5e1', maxAnisotropy, 1, 1);
    const fighter = buildStarfighter(metalTex);
    scene.add(fighter);

    const particles = createParticlePool(scene, 120);

    // Obstacles & Turrets pool (sculpted beveled/curved assemblies)
    const pylonMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.38, metalness: 0.7 });
    const turretMat = new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xbe123c,
      emissiveIntensity: 0.85,
      roughness: 0.25,
    });
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.95,
      roughness: 0.14,
      clearcoat: 0.85,
    });

    const obstacles: TrenchObstacle[] = [];
    const populateObstacle = (ob: TrenchObstacle, segIdx: number) => {
      ob.segIdx = segIdx;
      ob.hit = false;
      ob.group.clear();

      const roll = Math.random();
      if (roll < 0.2) {
        ob.kind = 'core';
        ob.x = (Math.random() - 0.5) * (trenchHalfW * 1.4);
        ob.y = 1.6 + Math.random() * 3.8;
        ob.hp = 1;
        const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), coreMat);
        m.position.set(ob.x, ob.y, 0);
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.95, 0.06, 8, 22),
          new THREE.MeshBasicMaterial({ color: 0x7dd3fc })
        );
        ring.position.set(ob.x, ob.y, 0);
        ob.group.add(m, ring);
      } else if (roll < 0.48) {
        ob.kind = 'turret';
        ob.x = (Math.random() - 0.5) * (trenchHalfW * 1.4);
        ob.y = 1.4;
        ob.hp = 2;
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.25, 1.35, 14), pylonMat);
        base.position.set(ob.x, 0.68, 0);
        const dome = new THREE.Mesh(new THREE.SphereGeometry(0.76, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), turretMat);
        dome.position.set(ob.x, 1.35, 0);
        const barrelGeo = new THREE.CylinderGeometry(0.08, 0.09, 1.25, 8);
        barrelGeo.rotateX(Math.PI * 0.5);
        for (const sx of [-0.26, 0.26]) {
          const bMesh = new THREE.Mesh(barrelGeo, pylonMat);
          bMesh.position.set(ob.x + sx, 1.58, 0.62);
          ob.group.add(bMesh);
        }
        ob.group.add(base, dome);
      } else if (roll < 0.74) {
        ob.kind = 'pylon';
        ob.x = (Math.random() - 0.5) * (trenchHalfW * 1.35);
        ob.y = 3.2;
        ob.hp = 99;
        const col = new THREE.Mesh(createBeveledBox(2.05, 6.4, 1.55, 0.26, 2), pylonMat);
        col.position.set(ob.x, 3.2, 0);
        const warnRing = new THREE.Mesh(createBeveledBox(2.15, 0.36, 1.65, 0.08, 1), turretMat);
        warnRing.position.set(ob.x, 3.2, 0);
        ob.group.add(col, warnRing);
      } else {
        ob.kind = 'crossbar';
        ob.x = 0;
        ob.y = Math.random() < 0.5 ? 1.3 : 4.9;
        ob.hp = 99;
        const bar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.68, 0.68, trenchHalfW * 2, 16),
          pylonMat
        );
        bar.rotation.z = Math.PI * 0.5;
        bar.position.set(0, ob.y, 0);
        const pulseCore = new THREE.Mesh(
          new THREE.CylinderGeometry(0.22, 0.22, trenchHalfW * 2, 12),
          turretMat
        );
        pulseCore.rotation.z = Math.PI * 0.5;
        pulseCore.position.set(0, ob.y, 0.45);
        ob.group.add(bar, pulseCore);
      }
      ob.group.visible = true;
    };

    for (let i = 0; i < 12; i++) {
      const ob: TrenchObstacle = {
        segIdx: i + 4,
        kind: 'pylon',
        x: 0,
        y: 3,
        hp: 2,
        group: new THREE.Group(),
        hit: false,
      };
      scene.add(ob.group);
      obstacles.push(ob);
    }

    const bolts: LaserBolt[] = [];
    const boltGeo = new THREE.CapsuleGeometry(0.11, 1.45, 4, 8);
    boltGeo.rotateX(Math.PI * 0.5);
    const boltMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    for (let i = 0; i < 24; i++) {
      const m = new THREE.Mesh(boltGeo, boltMat);
      m.visible = false;
      scene.add(m);
      bolts.push({ mesh: m, x: 0, y: 0, z: 0, vz: -120, life: 0, active: false });
    }

    const camera = new THREE.PerspectiveCamera(68, 1, 0.2, 175);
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

    let px = 0;
    let py = 2.6;
    let rollTimer = 0;
    let invuln = 0;
    let shield = 100;
    let score = 0;
    let travel = 0;
    let turretsDown = 0;
    let fireCd = 0;
    let hudTimer = 0;
    let ended = false;

    const resetRun = () => {
      px = 0;
      py = 2.6;
      rollTimer = 0;
      invuln = 0;
      shield = 100;
      score = 0;
      travel = 0;
      turretsDown = 0;
      fireCd = 0;
      ended = false;
      particles.reset();
      segments.forEach((s, idx) => {
        s.z = -idx * segLen;
        s.group.position.z = s.z;
      });
      obstacles.forEach((ob, idx) => populateObstacle(ob, (idx + 4) % segCount));
      for (const b of bolts) {
        b.active = false;
        b.mesh.visible = false;
      }
      fighter.position.set(px, py, -5);
      camera.position.set(px * 0.55, py * 0.65 + 2.2, 1.4);
      camera.lookAt(px * 0.45, py * 0.8, -28);
      setHud({ score: 0, shield: 100, sector: 1, turretsDown: 0 });
    };
    resetRun();

    const finishRun = () => {
      if (ended) return;
      ended = true;
      const sector = 1 + Math.floor(travel / 320);
      onGameOverRef.current({
        score: Math.round(score),
        won: sector >= 4 || turretsDown >= 12,
        summaryLabel: `Trench Sector ${sector} · ${turretsDown} turrets destroyed`,
        metrics: [
          { label: 'Score', value: Math.round(score).toLocaleString() },
          { label: 'Sector', value: `${sector}` },
          { label: 'Turrets', value: `${turretsDown}` },
        ],
      });
    };

    const camScratch = new THREE.Vector3();

    const stopLoop = studio.startLoop((dt, elapsed) => {
      if (phaseRef.current === 'title') {
        fighter.position.set(Math.sin(elapsed) * 2.5, 2.8 + Math.cos(elapsed * 1.4) * 0.5, -5);
        fighter.rotation.set(0, 0, Math.sin(elapsed) * -0.25);
        camera.position.set(0, 4.2, 2.5);
        camera.lookAt(0, 2.6, -24);
        renderer.render(scene, camera);
        return;
      }

      if (phaseRef.current !== 'playing') {
        renderer.render(scene, camera);
        return;
      }

      const vi = vInRef.current;
      const gp = getGamepadInput();
      let mx = vi.x + (gp.connected ? gp.lx : 0);
      let my = vi.y - (gp.connected ? gp.ly : 0);
      if (keys['KeyA'] || keys['ArrowLeft']) mx -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) mx += 1;
      if (keys['KeyW'] || keys['ArrowUp']) my += 1;
      if (keys['KeyS'] || keys['ArrowDown']) my -= 1;
      mx = THREE.MathUtils.clamp(mx, -1, 1);
      my = THREE.MathUtils.clamp(my, -1, 1);

      px = THREE.MathUtils.clamp(px + mx * 11.5 * dt, -trenchHalfW + 1.85, trenchHalfW - 1.85);
      py = THREE.MathUtils.clamp(py + my * 8.5 * dt, 1.0, trenchH - 2.2);

      if ((keys['ShiftLeft'] || keys['KeyE'] || vi.roll || (gp.connected && (gp.b || gp.r))) && rollTimer <= 0) {
        rollTimer = 0.5;
        soundEngine.play('click');
      }
      if (rollTimer > 0) rollTimer = Math.max(0, rollTimer - dt);
      invuln = Math.max(0, invuln - dt);

      const sector = 1 + Math.floor(travel / 320);
      const fwdSpd = Math.min(58, 30 + (sector - 1) * 4.8);
      const dz = fwdSpd * dt;
      travel += dz;
      score += dz * (2 + sector * 0.3);

      fighter.position.set(px, py, -5.0);
      const rollAngle = rollTimer > 0 ? (1 - rollTimer / 0.5) * Math.PI * 2 : -mx * 0.36;
      fighter.rotation.set(my * 0.14, -mx * 0.1, rollAngle);

      // Fire twin wing lasers
      fireCd = Math.max(0, fireCd - dt);
      if ((keys['Space'] || vi.fire || (gp.connected && (gp.zr || gp.a))) && fireCd <= 0) {
        fireCd = 0.14;
        for (const side of [-1.4, 1.4]) {
          for (const b of bolts) {
            if (!b.active) {
              b.active = true;
              b.x = px + side;
              b.y = py;
              b.z = -6.0;
              b.vz = -115;
              b.life = 1.1;
              b.mesh.position.set(b.x, b.y, b.z);
              b.mesh.visible = true;
              break;
            }
          }
        }
        soundEngine.play('shoot');
      }

      // Advance segments
      for (let i = 0; i < segments.length; i++) {
        const seg = segments[i];
        seg.z += dz;
        if (seg.z > segLen * 1.5) {
          seg.z -= segCount * segLen;
          for (const ob of obstacles) {
            if (ob.segIdx === i) populateObstacle(ob, i);
          }
        }
        seg.group.position.z = seg.z;
      }

      // Bolts update
      for (const b of bolts) {
        if (!b.active) continue;
        b.life -= dt;
        b.z += b.vz * dt;
        b.mesh.position.set(b.x, b.y, b.z);
        if (b.life <= 0) {
          b.active = false;
          b.mesh.visible = false;
          continue;
        }
        for (const ob of obstacles) {
          if (ob.hit || ob.kind !== 'turret') continue;
          const oz = segments[ob.segIdx].z;
          if (Math.abs(b.z - oz) < 1.6 && Math.abs(b.x - ob.x) < 1.4 && Math.abs(b.y - ob.y) < 1.6) {
            b.active = false;
            b.mesh.visible = false;
            ob.hp--;
            if (ob.hp <= 0) {
              ob.hit = true;
              ob.group.visible = false;
              turretsDown++;
              score += 240;
              soundEngine.play('collect');
              for (let k = 0; k < 10; k++) {
                particles.spawn(ob.x, ob.y, oz, (Math.random() - 0.5) * 12, 4 + Math.random() * 6, (Math.random() - 0.5) * 12, 0xf97316, 1.0, 0.45);
              }
            }
            break;
          }
        }
      }

      // Ship vs obstacles collision
      for (const ob of obstacles) {
        const oz = segments[ob.segIdx].z;
        ob.group.position.z = oz;
        if (ob.hit || Math.abs(oz - -5.0) > 1.35) continue;

        if (ob.kind === 'core') {
          if (Math.hypot(px - ob.x, py - ob.y) < 1.9) {
            ob.hit = true;
            ob.group.visible = false;
            shield = Math.min(100, shield + 20);
            score += 200;
            soundEngine.play('collect');
          }
        } else if (invuln <= 0 && rollTimer <= 0) {
          const hitX = ob.kind === 'crossbar' ? true : Math.abs(px - ob.x) < 1.85;
          const hitY =
            ob.kind === 'crossbar'
              ? Math.abs(py - ob.y) < 1.25
              : ob.kind === 'turret'
              ? py < 2.3
              : Math.abs(py - ob.y) < 3.4;
          if (hitX && hitY) {
            ob.hit = true;
            shield = Math.max(0, shield - 26);
            invuln = 0.85;
            soundEngine.play('hit');
            particles.spawn(px, py, -5, (Math.random() - 0.5) * 10, 4, 4, 0xf43f5e, 1.2, 0.45);
            if (shield <= 0) finishRun();
          }
        }
      }

      particles.update(dt, -6);

      camera.position.lerp(camScratch.set(px * 0.55, py * 0.65 + 2.2, 1.4), Math.min(1, dt * 8));
      camera.lookAt(px * 0.45, py * 0.8, -28);

      hudTimer += dt;
      if (hudTimer >= 0.08) {
        hudTimer = 0;
        setHud({ score: Math.round(score), shield: Math.round(shield), sector, turretsDown });
      }

      renderer.render(scene, camera);
    });

    return () => {
      stopLoop();
      ro.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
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
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Score</div>
              <div className="font-mono text-base font-bold text-white tabular-nums">
                {hud.score.toLocaleString()}
              </div>
            </div>
            <div className="bg-[#0E131D]/90 border border-white/15 rounded-lg px-3 py-1.5">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Shields</div>
              <div
                className={`font-mono text-base font-bold tabular-nums ${
                  hud.shield > 45 ? 'text-emerald-400' : hud.shield > 20 ? 'text-amber-400' : 'text-red-400'
                }`}
              >
                {hud.shield}%
              </div>
            </div>
            <div className="bg-[#0E131D]/90 border border-white/15 rounded-lg px-3 py-1.5">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Sector · Turrets</div>
              <div className="font-mono text-base font-bold text-sky-400 tabular-nums">
                S{hud.sector} · {hud.turretsDown}
              </div>
            </div>
          </div>

          {touchControls && (
            <div className="fixed bottom-4 left-4 right-4 z-10 flex items-end justify-between pointer-events-none">
              <div className="grid grid-cols-3 gap-1.5 pointer-events-auto">
                <div />
                <button
                  type="button"
                  onPointerDown={() => (vInRef.current.y = 1)}
                  onPointerUp={() => (vInRef.current.y = 0)}
                  className="w-12 h-11 rounded-lg bg-[#131924]/90 border border-white/20 text-xs font-bold text-white"
                >
                  Up
                </button>
                <div />
                <button
                  type="button"
                  onPointerDown={() => (vInRef.current.x = -1)}
                  onPointerUp={() => (vInRef.current.x = 0)}
                  className="w-12 h-11 rounded-lg bg-[#131924]/90 border border-white/20 text-xs font-bold text-white"
                >
                  Left
                </button>
                <button
                  type="button"
                  onPointerDown={() => (vInRef.current.y = -1)}
                  onPointerUp={() => (vInRef.current.y = 0)}
                  className="w-12 h-11 rounded-lg bg-[#131924]/90 border border-white/20 text-xs font-bold text-white"
                >
                  Down
                </button>
                <button
                  type="button"
                  onPointerDown={() => (vInRef.current.x = 1)}
                  onPointerUp={() => (vInRef.current.x = 0)}
                  className="w-12 h-11 rounded-lg bg-[#131924]/90 border border-white/20 text-xs font-bold text-white"
                >
                  Right
                </button>
              </div>
              <div className="flex gap-2 pointer-events-auto">
                <button
                  type="button"
                  onPointerDown={() => (vInRef.current.roll = true)}
                  onPointerUp={() => (vInRef.current.roll = false)}
                  className="px-4 h-12 rounded-lg bg-sky-500 text-[#0A0D13] text-xs font-bold"
                >
                  Roll
                </button>
                <button
                  type="button"
                  onPointerDown={() => (vInRef.current.fire = true)}
                  onPointerUp={() => (vInRef.current.fire = false)}
                  className="px-5 h-12 rounded-lg bg-amber-500 text-[#0A0D13] text-xs font-bold"
                >
                  Lasers
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
