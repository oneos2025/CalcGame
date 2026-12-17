import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { formatRaceTime } from '../../games/apex-circuit/engine';
import { soundEngine } from '../../utils/audio';
import { getGamepadInput } from '../../utils/gamepad';
import {
  addThreePointLighting,
  createCorduroySnowTextures,
  createParticlePool,
  createSkyGradientDome,
} from '../../utils/threeMaterials';
import {
  addAtmosphericSkyElements,
  createBeveledBox,
  createSculptedBoulderGeometry,
} from '../../utils/threePrimitives';
import { createStudioScene } from '../../utils/threeSetup';
import { RunOutcome, ShellPhase } from '../GameShell';

interface GlacierDownhill3DProps {
  phase: ShellPhase;
  runId: number;
  touchControls: boolean;
  onGameOver: (outcome: RunOutcome) => void;
}

interface SlalomGate {
  z: number;
  x: number;
  width: number;
  isRed: boolean;
  cleared: boolean;
  missed: boolean;
  mesh: THREE.Group;
}

interface SkiJumpRamp {
  z: number;
  x: number;
  mesh: THREE.Mesh;
}

function buildSkierModel(): THREE.Group {
  const g = new THREE.Group();
  const suitMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.42 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.32 });
  const helmetMat = new THREE.MeshPhysicalMaterial({
    color: 0x2563eb,
    roughness: 0.18,
    metalness: 0.38,
    clearcoat: 0.85,
  });
  const skiMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.2, metalness: 0.65 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });

  // Carved hourglass racing skis with upturned shovel tips + bindings
  const skiProfile = new THREE.Shape();
  skiProfile.moveTo(-1.05, 0);
  skiProfile.lineTo(0.82, 0);
  skiProfile.quadraticCurveTo(1.06, 0.04, 1.18, 0.24);
  skiProfile.lineTo(1.12, 0.28);
  skiProfile.quadraticCurveTo(0.98, 0.08, 0.82, 0.05);
  skiProfile.lineTo(-1.05, 0.05);
  skiProfile.closePath();

  const skiGeo = new THREE.ExtrudeGeometry(skiProfile, {
    depth: 0.13,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.015,
    bevelThickness: 0.015,
  });
  skiGeo.rotateY(Math.PI * 0.5);
  skiGeo.center();

  const legGeo = new THREE.CapsuleGeometry(0.095, 0.42, 4, 8);
  const bootGeo = createBeveledBox(0.14, 0.16, 0.34, 0.04, 2);

  for (const sx of [-0.24, 0.24]) {
    const ski = new THREE.Mesh(skiGeo, skiMat);
    ski.position.set(sx, 0.06, 0);
    ski.castShadow = true;
    const boot = new THREE.Mesh(bootGeo, bootMat);
    boot.position.set(sx, 0.16, 0.05);
    const leg = new THREE.Mesh(legGeo, suitMat);
    leg.position.set(sx, 0.46, 0.04);
    leg.rotation.x = 0.26;
    leg.castShadow = true;
    g.add(ski, boot, leg);
  }

  // Aerodynamic tucked torso & spine
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.46, 6, 12), accentMat);
  torso.position.set(0, 0.96, -0.08);
  torso.rotation.x = 0.46;
  torso.scale.set(1.22, 1.0, 0.86);
  torso.castShadow = true;
  g.add(torso);

  // Aero downhill helmet + fairing + wraparound chrome goggle
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 12), helmetMat);
  head.position.set(0, 1.38, -0.28);
  head.scale.set(0.95, 0.98, 1.15);
  const visor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 0.11, 14, 1, false, -Math.PI * 0.36, Math.PI * 0.72),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.55,
      roughness: 0.12,
      metalness: 0.85,
    })
  );
  visor.rotation.y = Math.PI;
  visor.position.set(0, 1.37, -0.32);
  g.add(head, visor);

  // Tucked forearms & curved aerodynamic speed-skiing poles with snow baskets
  const armGeo = new THREE.CapsuleGeometry(0.07, 0.36, 4, 8);
  const basketGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.02, 10);
  for (const sx of [-0.32, 0.32]) {
    const arm = new THREE.Mesh(armGeo, suitMat);
    arm.position.set(sx, 0.98, -0.18);
    arm.rotation.x = -0.82;
    arm.rotation.z = sx > 0 ? -0.22 : 0.22;

    const poleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 1.18, 0.9, -0.32),
      new THREE.Vector3(sx * 1.32, 0.92, 0.25),
      new THREE.Vector3(sx * 1.35, 0.78, 0.88),
    ]);
    const pole = new THREE.Mesh(new THREE.TubeGeometry(poleCurve, 10, 0.018, 6, false), helmetMat);
    const basket = new THREE.Mesh(basketGeo, accentMat);
    basket.position.set(sx * 1.35, 0.8, 0.82);
    basket.rotation.x = Math.PI * 0.42;
    g.add(arm, pole, basket);
  }

  return g;
}

export function GlacierDownhill3D({ phase, runId, touchControls, onGameOver }: GlacierDownhill3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const onGameOverRef = useRef(onGameOver);
  onGameOverRef.current = onGameOver;

  const [hud, setHud] = useState({
    distPct: 0,
    speed: 48,
    gatesHit: 0,
    totalGates: 24,
    elapsed: 0,
    penalty: 0,
  });

  const vInputRef = useRef({ steer: 0, tuck: false, jump: false });

  useEffect(() => {
    const mountEl = mountRef.current;
    if (!mountEl) return;

    const studio = createStudioScene(mountEl, {
      backgroundColor: 0x7cb9e8,
      fogColor: 0xcbe7fb,
      fogNear: 52,
      fogFar: 225,
      exposure: 1.08,
    });
    const { scene, renderer, isSoftwareGl, maxAnisotropy } = studio;

    scene.add(createSkyGradientDome('#1e5ea8', '#7cb9e8', '#e2f1fc'));
    addAtmosphericSkyElements(scene, {
      sunPos: [75, 82, -160],
      sunColor: 'rgba(255, 250, 232, 0.96)',
      cloudCount: 10,
      cloudRadius: 190,
      cloudY: 64,
    });

    const rig = addThreePointLighting(scene, {
      keyColor: 0xfff8ea,
      keyIntensity: 2.35,
      keyPos: [32, 46, 22],
      hemiSky: 0xdbeafe,
      hemiGround: 0x64748b,
      hemiIntensity: 0.82,
      rimColor: 0x38bdf8,
      rimIntensity: 0.75,
      shadowBounds: 46,
      castShadow: !isSoftwareGl,
    });

    const courseLength = 1260;
    const slopeAngle = 0.19;
    const trackHalfW = 14.5;

    const { map: snowMap, bumpMap: snowBump } = createCorduroySnowTextures(maxAnisotropy, 6, 120);

    const worldTilt = new THREE.Group();
    worldTilt.rotation.x = slopeAngle;
    scene.add(worldTilt);

    // Groomed corduroy piste + sculpted glacial snowbanks along outer edges
    const pisteGeo = new THREE.PlaneGeometry(trackHalfW * 2 + 28, courseLength + 120, 20, 80);
    pisteGeo.rotateX(-Math.PI * 0.5);
    const pPos = pisteGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pPos.count; i++) {
      const px = pPos.getX(i);
      const pz = pPos.getZ(i);
      if (Math.abs(px) > trackHalfW + 1.2) {
        const bank = Math.min(4.2, (Math.abs(px) - (trackHalfW + 1.2)) * 0.35);
        pPos.setY(i, bank + Math.sin(pz * 0.08 + px * 0.3) * 0.35);
      }
    }
    pisteGeo.computeVertexNormals();
    const piste = new THREE.Mesh(
      pisteGeo,
      new THREE.MeshStandardMaterial({
        map: snowMap,
        bumpMap: snowBump,
        bumpScale: 0.22,
        roughness: 0.62,
        metalness: 0.05,
      })
    );
    piste.position.z = -courseLength * 0.5;
    piste.receiveShadow = true;
    worldTilt.add(piste);

    // Instanced snow-frosted multi-whorl LatheGeometry pines lining both flanks
    const pineCount = 150;
    const pineProfile = [
      new THREE.Vector2(0.24, 0),
      new THREE.Vector2(0.2, 1.3),
      new THREE.Vector2(1.65, 1.25),
      new THREE.Vector2(0.85, 2.7),
      new THREE.Vector2(1.32, 2.65),
      new THREE.Vector2(0.55, 4.0),
      new THREE.Vector2(0.92, 3.95),
      new THREE.Vector2(0.01, 5.4),
    ];
    const pineGeo = new THREE.LatheGeometry(pineProfile, 14);
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x1b4d38, roughness: 0.85 });
    const snowCapProfile = [
      new THREE.Vector2(0.86, 2.72),
      new THREE.Vector2(0.56, 4.02),
      new THREE.Vector2(0.86, 3.98),
      new THREE.Vector2(0.01, 5.44),
    ];
    const snowCapGeo = new THREE.LatheGeometry(snowCapProfile, 14);
    const snowCapMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.55 });
    const pines = new THREE.InstancedMesh(pineGeo, pineMat, pineCount);
    const pineCaps = new THREE.InstancedMesh(snowCapGeo, snowCapMat, pineCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < pineCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const pz = -(i / pineCount) * (courseLength + 60);
      const px = side * (trackHalfW + 2.5 + ((i * 17) % 9));
      const sc = 0.82 + (i % 4) * 0.24;
      dummy.position.set(px, 0.2, pz);
      dummy.rotation.y = i * 0.8;
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      pines.setMatrixAt(i, dummy.matrix);
      pineCaps.setMatrixAt(i, dummy.matrix);
    }
    pines.instanceMatrix.needsUpdate = true;
    pineCaps.instanceMatrix.needsUpdate = true;
    worldTilt.add(pines, pineCaps);

    // Sculpted craggy alpine peaks (replacing 6-sided cones)
    const peakCount = 24;
    const peakGeo = createSculptedBoulderGeometry(20, 2, 23, {
      flattenBottom: true,
      squashY: 2.1,
      crag: 0.4,
    });
    const peakMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.88, metalness: 0.05 });
    const peaks = new THREE.InstancedMesh(peakGeo, peakMat, peakCount);
    for (let i = 0; i < peakCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      dummy.position.set(side * (48 + (i % 3) * 18), 8, -(i / peakCount) * courseLength - 40);
      dummy.rotation.y = i * 0.6;
      dummy.scale.set(1.2, 0.85 + (i % 3) * 0.35, 1.2);
      dummy.updateMatrix();
      peaks.setMatrixAt(i, dummy.matrix);
    }
    peaks.instanceMatrix.needsUpdate = true;
    worldTilt.add(peaks);

    // Slalom gates (24 alternating crimson & cobalt flex-pole gates)
    const gates: SlalomGate[] = [];
    const poleGeo = new THREE.CylinderGeometry(0.075, 0.085, 2.75, 10);
    const poleBaseGeo = new THREE.CylinderGeometry(0.16, 0.2, 0.14, 10);
    const bannerGeo = createBeveledBox(0.95, 0.6, 0.06, 0.02, 1);
    const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.32 });
    const blueMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.32 });

    for (let i = 0; i < 24; i++) {
      const gz = -48 - i * 48;
      const gx = Math.sin(i * 1.15) * 6.8;
      const isRed = i % 2 === 0;
      const mat = isRed ? redMat : blueMat;
      const gg = new THREE.Group();
      gg.position.set(gx, 0, gz);

      const width = 4.6;
      const lp = new THREE.Mesh(poleGeo, mat);
      lp.position.set(-width * 0.5, 1.38, 0);
      const lb = new THREE.Mesh(poleBaseGeo, mat);
      lb.position.set(-width * 0.5, 0.06, 0);
      const rp = new THREE.Mesh(poleGeo, mat);
      rp.position.set(width * 0.5, 1.38, 0);
      const rb = new THREE.Mesh(poleBaseGeo, mat);
      rb.position.set(width * 0.5, 0.06, 0);
      const flag = new THREE.Mesh(bannerGeo, mat);
      flag.position.set(0, 2.35, 0);
      gg.add(lp, lb, rp, rb, flag);
      worldTilt.add(gg);

      gates.push({ z: gz, x: gx, width, isRed, cleared: false, missed: false, mesh: gg });
    }

    // 4 Sculpted curved icy kicker jump ramps
    const ramps: SkiJumpRamp[] = [];
    const rampShape = new THREE.Shape();
    rampShape.moveTo(2.4, 0);
    rampShape.quadraticCurveTo(0, 0.16, -2.4, 1.05);
    rampShape.lineTo(-2.4, 0);
    rampShape.closePath();
    const rampGeo = new THREE.ExtrudeGeometry(rampShape, {
      depth: 4.2,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.06,
      bevelThickness: 0.06,
    });
    rampGeo.center();
    rampGeo.rotateY(-Math.PI * 0.5);
    const rampMat = new THREE.MeshPhysicalMaterial({
      color: 0xbae6fd,
      roughness: 0.22,
      clearcoat: 0.85,
    });
    for (let i = 0; i < 4; i++) {
      const rz = -170 - i * 270;
      const rx = ((i % 2) * 2 - 1) * 3.8;
      const m = new THREE.Mesh(rampGeo, rampMat);
      m.position.set(rx, 0.42, rz);
      worldTilt.add(m);
      ramps.push({ z: rz, x: rx, mesh: m });
    }

    // Tubular arched Finish Line gantry
    const finishArch = new THREE.Group();
    finishArch.position.set(0, 0, -courseLength);
    const finCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-9.2, 0, 0),
      new THREE.Vector3(-8.8, 4.6, 0),
      new THREE.Vector3(0, 5.8, 0),
      new THREE.Vector3(8.8, 4.6, 0),
      new THREE.Vector3(9.2, 0, 0),
    ]);
    const finTube = new THREE.Mesh(
      new THREE.TubeGeometry(finCurve, 26, 0.34, 10, false),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.32, metalness: 0.45 })
    );
    const fBar = new THREE.Mesh(createBeveledBox(17.6, 1.05, 0.44, 0.08, 2), redMat);
    fBar.position.set(0, 5.0, 0);
    finishArch.add(finTube, fBar);
    worldTilt.add(finishArch);

    const skier = buildSkierModel();
    worldTilt.add(skier);

    const particles = createParticlePool(worldTilt as unknown as THREE.Scene, 120);

    const camera = new THREE.PerspectiveCamera(64, 1, 0.3, 280);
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

    let sx = 0;
    let sy = 0;
    let svy = 0;
    let sz = -6;
    let latVel = 0;
    let speed = 28;
    let gatesHit = 0;
    let penalty = 0;
    let raceTime = 0;
    let hudTimer = 0;
    let ended = false;

    const resetRun = () => {
      sx = 0;
      sy = 0;
      svy = 0;
      sz = -6;
      latVel = 0;
      speed = 28;
      gatesHit = 0;
      penalty = 0;
      raceTime = 0;
      ended = false;
      particles.reset();
      for (const g of gates) {
        g.cleared = false;
        g.missed = false;
      }
      skier.position.set(0, 0, -6);
      worldTilt.updateMatrixWorld(true);
      const initPos = new THREE.Vector3();
      skier.getWorldPosition(initPos);
      camera.position.set(initPos.x * 0.85, initPos.y + 6.8, initPos.z + 7.2);
      camera.lookAt(initPos.x, initPos.y - 1.4, initPos.z - 14);
      setHud({ distPct: 0, speed: 68, gatesHit: 0, totalGates: gates.length, elapsed: 0, penalty: 0 });
    };
    resetRun();

    const finishRun = () => {
      if (ended) return;
      ended = true;
      const officialTime = raceTime + penalty;
      const score = Math.max(400, Math.round(3200 - officialTime * 38 + gatesHit * 95));
      onGameOverRef.current({
        score,
        won: gatesHit >= 18,
        timeMs: Math.round(officialTime * 1000),
        summaryLabel: `${gatesHit}/${gates.length} gates carved · Official time ${formatRaceTime(officialTime)}`,
        metrics: [
          { label: 'Time', value: formatRaceTime(officialTime) },
          { label: 'Gates', value: `${gatesHit}/${gates.length}` },
          { label: 'Score', value: score.toLocaleString() },
        ],
      });
    };

    const camWorldTarget = new THREE.Vector3();
    const skierWorldPos = new THREE.Vector3();

    const stopLoop = studio.startLoop((dt, elapsed) => {
      if (phaseRef.current === 'title') {
        skier.position.set(Math.sin(elapsed * 0.9) * 3, 0, -18);
        skier.getWorldPosition(skierWorldPos);
        camera.position.set(skierWorldPos.x + 5, skierWorldPos.y + 3.2, skierWorldPos.z + 6);
        camera.lookAt(skierWorldPos.x, skierWorldPos.y + 1, skierWorldPos.z - 8);
        renderer.render(scene, camera);
        return;
      }

      if (phaseRef.current !== 'playing') {
        renderer.render(scene, camera);
        return;
      }

      raceTime += dt;
      const vi = vInputRef.current;
      const gp = getGamepadInput();
      let steer = vi.steer + (gp.connected ? gp.lx : 0);
      if (keys['KeyA'] || keys['ArrowLeft']) steer -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) steer += 1;
      steer = THREE.MathUtils.clamp(steer, -1, 1);
      const tucking = keys['KeyW'] || keys['ArrowUp'] || vi.tuck || (gp.connected && (gp.zr || gp.ly < -0.35));
      const braking = keys['KeyS'] || keys['ArrowDown'] || (gp.connected && (gp.zl || gp.ly > 0.35));

      const targetSpeed = tucking ? 46 : braking ? 22 : 35;
      speed += (targetSpeed - speed) * Math.min(1, dt * 2.5);

      latVel = THREE.MathUtils.lerp(latVel, steer * 15.5, Math.min(1, dt * 8.5));
      sx = THREE.MathUtils.clamp(sx + latVel * dt, -trackHalfW + 0.8, trackHalfW - 0.8);
      sz -= speed * dt;

      if ((keys['Space'] || vi.jump || (gp.connected && gp.a)) && sy <= 0.02) {
        svy = 9.2;
        soundEngine.play('click');
      }
      for (const r of ramps) {
        if (Math.abs(sz - r.z) < 2.2 && Math.abs(sx - r.x) < 2.2 && sy < 0.8) {
          svy = 12.5;
          speed = Math.min(50, speed + 5);
          soundEngine.play('collect');
        }
      }
      if (sy > 0 || svy > 0) {
        sy += svy * dt;
        svy -= 24 * dt;
        if (sy <= 0) {
          sy = 0;
          svy = 0;
        }
      }

      if (sy <= 0.05 && (Math.abs(latVel) > 3.5 || speed > 36)) {
        particles.spawn(
          sx,
          0.18,
          sz + 0.8,
          -latVel * 0.35 + (Math.random() - 0.5) * 2,
          1.8 + Math.random() * 1.4,
          4,
          0xe0f2fe,
          0.55,
          0.32
        );
      }

      for (const g of gates) {
        if (!g.cleared && !g.missed && sz <= g.z) {
          if (Math.abs(sx - g.x) <= g.width * 0.58) {
            g.cleared = true;
            gatesHit++;
            soundEngine.play('collect');
          } else {
            g.missed = true;
            penalty += 2.0;
            soundEngine.play('hit');
          }
        }
      }

      skier.position.set(sx, sy, sz);
      skier.rotation.set(tucking ? 0.14 : 0, -latVel * 0.032, -latVel * 0.045);

      particles.update(dt, -10);

      skier.getWorldPosition(skierWorldPos);
      camWorldTarget.set(skierWorldPos.x * 0.85, skierWorldPos.y + 6.8, skierWorldPos.z + 7.2);
      camera.position.lerp(camWorldTarget, Math.min(1, dt * 10));
      camera.lookAt(skierWorldPos.x, skierWorldPos.y - 1.4, skierWorldPos.z - 14);
      rig.updateKeyTarget(skierWorldPos.x, skierWorldPos.y, skierWorldPos.z, 32, 46, 22);

      hudTimer += dt;
      if (hudTimer >= 0.07) {
        hudTimer = 0;
        setHud({
          distPct: Math.min(100, Math.round((-sz / courseLength) * 100)),
          speed: Math.round(speed * 2.5),
          gatesHit,
          totalGates: gates.length,
          elapsed: raceTime,
          penalty,
        });
      }

      if (sz <= -courseLength) {
        finishRun();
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
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Run Time</div>
              <div className="font-mono text-base font-bold text-amber-400 tabular-nums">
                {formatRaceTime(hud.elapsed + hud.penalty)}
              </div>
            </div>
            <div className="bg-[#0E131D]/90 border border-white/15 rounded-lg px-3 py-1.5">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Gates</div>
              <div className="font-mono text-base font-bold text-emerald-400 tabular-nums">
                {hud.gatesHit}/{hud.totalGates}
              </div>
            </div>
            <div className="bg-[#0E131D]/90 border border-white/15 rounded-lg px-3 py-1.5">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Speed · Progress</div>
              <div className="font-mono text-sm font-semibold text-white tabular-nums">
                {hud.speed} km/h · {hud.distPct}%
              </div>
            </div>
          </div>

          {touchControls && (
            <div className="fixed bottom-4 left-4 right-4 z-10 flex justify-between pointer-events-none">
              <div className="flex gap-2 pointer-events-auto">
                <button
                  type="button"
                  onPointerDown={() => (vInputRef.current.steer = -1)}
                  onPointerUp={() => (vInputRef.current.steer = 0)}
                  className="w-16 h-12 rounded-lg bg-[#131924]/90 border border-white/20 text-xs font-bold text-white"
                >
                  Carve L
                </button>
                <button
                  type="button"
                  onPointerDown={() => (vInputRef.current.steer = 1)}
                  onPointerUp={() => (vInputRef.current.steer = 0)}
                  className="w-16 h-12 rounded-lg bg-[#131924]/90 border border-white/20 text-xs font-bold text-white"
                >
                  Carve R
                </button>
              </div>
              <div className="flex gap-2 pointer-events-auto">
                <button
                  type="button"
                  onPointerDown={() => (vInputRef.current.tuck = true)}
                  onPointerUp={() => (vInputRef.current.tuck = false)}
                  className="px-4 h-12 rounded-lg bg-sky-500 text-[#0A0D13] text-xs font-bold"
                >
                  Tuck
                </button>
                <button
                  type="button"
                  onPointerDown={() => (vInputRef.current.jump = true)}
                  onPointerUp={() => (vInputRef.current.jump = false)}
                  className="px-4 h-12 rounded-lg bg-amber-500 text-[#0A0D13] text-xs font-bold"
                >
                  Jump
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
