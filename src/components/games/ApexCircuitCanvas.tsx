import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ChevronLeft, ChevronRight, Zap } from 'lucide-react';
import {
  ApexCircuitState,
  calculateRaceScore,
  CHECKPOINT_SEGMENTS,
  createApexCircuitState,
  findNearestTrackSample,
  formatRaceTime,
  getPointAtDistance,
  getTrackTangent,
  stepApexCircuit,
  TRACK_HALF_WIDTH,
  TRACK_POINTS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from '../../games/apex-circuit/engine';
import { soundEngine } from '../../utils/audio';
import { createContactShadowTexture, createStudioScene } from '../../utils/threeSetup';
import { RunOutcome, ShellPhase } from '../GameShell';

interface ApexCircuitCanvasProps {
  phase: ShellPhase;
  runId: number;
  touchControls: boolean;
  onGameOver: (outcome: RunOutcome) => void;
}

const S = 0.2; // 1900x1300 world -> 380m x 260m 3D Grand Prix circuit
const MAX_SPARKS = 140;
const MAX_SKIDS = 240;

const _dummy = new THREE.Object3D();
const _camTarget = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _sparkColor = new THREE.Color();
const _treeColor = new THREE.Color();

function toWorldX(x: number): number {
  return (x - WORLD_WIDTH * 0.5) * S;
}

function toWorldZ(y: number): number {
  return (y - WORLD_HEIGHT * 0.5) * S;
}

function buildTrackRibbonGeometry(halfWidthWorld: number, yOffset: number, uvScale = 0.5): THREE.BufferGeometry {
  const n = TRACK_POINTS.length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= n; i++) {
    const idx = i % n;
    const prev = TRACK_POINTS[(idx - 1 + n) % n];
    const curr = TRACK_POINTS[idx];
    const next = TRACK_POINTS[(idx + 1) % n];
    const tx = next.x - prev.x;
    const tz = next.y - prev.y;
    const len = Math.hypot(tx, tz) || 1;
    const nx = -tz / len;
    const nz = tx / len;

    const cx = toWorldX(curr.x);
    const cz = toWorldZ(curr.y);

    positions.push(cx - nx * halfWidthWorld, yOffset, cz - nz * halfWidthWorld);
    positions.push(cx + nx * halfWidthWorld, yOffset, cz + nz * halfWidthWorld);

    const v = i * uvScale;
    uvs.push(0, v, 1, v);

    if (i < n) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function isPitWallSegment(idx: number): boolean {
  const pt = TRACK_POINTS[idx % TRACK_POINTS.length];
  return pt.y > 1035 && pt.x > 520 && pt.x < 1185;
}

function buildBarrierWallGeometry(
  offsetFromCenter: number,
  height: number,
  yBase = 0,
  skipPitInner = false
): THREE.BufferGeometry {
  const n = TRACK_POINTS.length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const sign = offsetFromCenter >= 0 ? 1 : -1;

  for (let i = 0; i <= n; i++) {
    const idx = i % n;
    const prev = TRACK_POINTS[(idx - 1 + n) % n];
    const curr = TRACK_POINTS[idx];
    const next = TRACK_POINTS[(idx + 1) % n];
    const tx = next.x - prev.x;
    const tz = next.y - prev.y;
    const len = Math.hypot(tx, tz) || 1;
    const nx = -tz / len;
    const nz = tx / len;

    const wx = toWorldX(curr.x) + nx * offsetFromCenter;
    const wz = toWorldZ(curr.y) + nz * offsetFromCenter;

    positions.push(wx, yBase, wz);
    positions.push(wx, yBase + height, wz);
    uvs.push(i * 0.45, 0, i * 0.45, 1);

    if (i < n) {
      if (skipPitInner && isPitWallSegment(i) && isPitWallSegment(i + 1)) {
        continue;
      }
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      if (sign > 0) {
        indices.push(a, b, c, b, d, c);
      } else {
        indices.push(a, c, b, b, c, d);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createAsphaltTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#2A303B';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle aggregate grain
  for (let i = 0; i < 4200; i++) {
    const v = 34 + Math.floor(Math.random() * 26);
    ctx.fillStyle = `rgb(${v},${v + 3},${v + 7})`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }

  // Rubbered twin racing grooves
  ctx.fillStyle = 'rgba(14, 17, 24, 0.36)';
  ctx.fillRect(96, 0, 110, 512);
  ctx.fillRect(306, 0, 110, 512);

  // Crisp white track-limit edge lines
  ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
  ctx.fillRect(10, 0, 12, 512);
  ctx.fillRect(490, 0, 12, 512);

  // Dashed center lane guide
  ctx.fillStyle = 'rgba(226, 232, 240, 0.36)';
  ctx.fillRect(252, 20, 8, 108);
  ctx.fillRect(252, 190, 8, 108);
  ctx.fillRect(252, 360, 8, 108);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

function createKerbTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, 128, 64);
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(0, 64, 128, 64);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
  ctx.fillRect(0, 0, 10, 128);
  ctx.fillRect(118, 0, 10, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

function createMowedGrassTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#2B5736';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#31623D';
  ctx.fillRect(0, 0, 128, 256);
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  ctx.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(20, 48, 26, 0.14)' : 'rgba(110, 180, 120, 0.08)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(48, 48);
  tex.anisotropy = maxAniso;
  return tex;
}

function createCheckeredLineTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const cell = 32;
  for (let y = 0; y < 512 / cell; y++) {
    for (let x = 0; x < 128 / cell; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#F8FAFC' : '#0F172A';
      ctx.fillRect(x * cell, y * cell, cell, cell);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createBannerTexture(label: string, accent: string, bg: string, maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 512, 16);
  ctx.fillRect(0, 112, 512, 16);
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '900 40px ui-sans-serif, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 256, 66, 464);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createBarrierTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(0, 0, 512, 128);
  // Armco horizontal steel ribs
  ctx.fillStyle = '#94A3B8';
  ctx.fillRect(0, 32, 512, 14);
  ctx.fillRect(0, 82, 512, 14);
  // Sponsor panels
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(28, 18, 196, 92);
  ctx.fillStyle = '#F97316';
  ctx.fillRect(28, 18, 196, 12);
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '800 30px ui-sans-serif, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('APEX GP', 126, 70);

  ctx.fillStyle = '#DC2626';
  ctx.fillRect(284, 18, 196, 92);
  ctx.fillStyle = '#F8FAFC';
  ctx.fillText('CIRCUIT', 382, 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

function createCrowdTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(0, 0, 512, 256);

  const colors = ['#F97316', '#38BDF8', '#F8FAFC', '#FBBF24', '#EF4444', '#10B981', '#94A3B8'];
  for (let row = 0; row < 12; row++) {
    const y = row * 21;
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, y + 17, 512, 4);
    for (let x = 6; x < 508; x += 11) {
      if (x > 246 && x < 268) continue; // central stair aisle
      ctx.fillStyle = colors[(row * 7 + x) % colors.length];
      ctx.fillRect(x, y + 4, 7, 11);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

function createSignTexture(text: string, maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#DC2626';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 118, 118);
  ctx.fillStyle = '#0F172A';
  ctx.font = '900 54px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 64, 66);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createGrandstand(
  width: number,
  crowdTex: THREE.CanvasTexture,
  roofColor: number
): THREE.Group {
  const group = new THREE.Group();
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 });
  const bleacherMat = new THREE.MeshStandardMaterial({ map: crowdTex, roughness: 0.65 });
  const roofMat = new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.35, metalness: 0.25 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.4, metalness: 0.7 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(width, 3.8, 13), concreteMat);
  base.position.set(0, 1.9, 0);
  base.castShadow = true;
  base.receiveShadow = true;

  const slope = new THREE.Mesh(new THREE.BoxGeometry(width - 1.5, 6.2, 11), bleacherMat);
  slope.position.set(0, 5.2, -0.4);
  slope.rotation.x = -0.38;
  slope.castShadow = true;

  const roof = new THREE.Mesh(new THREE.BoxGeometry(width + 3, 0.8, 15.5), roofMat);
  roof.position.set(0, 11.4, -0.6);
  roof.rotation.x = 0.1;
  roof.castShadow = true;

  group.add(base, slope, roof);

  const postCount = Math.max(3, Math.floor(width / 16));
  for (let i = 0; i < postCount; i++) {
    const px = -width * 0.45 + (i / (postCount - 1)) * width * 0.9;
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 8.8, 8), steelMat);
    strut.position.set(px, 7.2, 5.4);
    group.add(strut);
  }
  return group;
}

function createRaceCarGroup(isGhost: boolean): {
  group: THREE.Group;
  frontWheels: THREE.Object3D[];
  allWheels: THREE.Object3D[];
  boostFlame: THREE.Mesh;
} {
  const group = new THREE.Group();

  const bodyMat = isGhost
    ? new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.45,
        transparent: true,
        opacity: 0.45,
        roughness: 0.2,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0xf8fafc,
        roughness: 0.22,
        metalness: 0.15,
        clearcoat: 1.0,
        clearcoatRoughness: 0.12,
      });

  const accentMat = isGhost
    ? bodyMat
    : new THREE.MeshStandardMaterial({
        color: 0xf97316,
        roughness: 0.25,
        metalness: 0.3,
      });

  const carbonMat = isGhost
    ? bodyMat
    : new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.65,
        metalness: 0.4,
      });

  const tireMat = isGhost
    ? bodyMat
    : new THREE.MeshStandardMaterial({
        color: 0x11151d,
        roughness: 0.85,
        metalness: 0.05,
      });

  const hull = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.72, 2.1), bodyMat);
  hull.position.set(0, 0.72, 0);
  hull.castShadow = !isGhost;
  group.add(hull);

  const nose = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.52, 1.35), accentMat);
  nose.position.set(3.2, 0.56, 0);
  nose.rotation.z = -0.09;
  nose.castShadow = !isGhost;
  group.add(nose);

  const sidepods = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.56, 3.0), accentMat);
  sidepods.position.set(-0.2, 0.62, 0);
  sidepods.castShadow = !isGhost;
  group.add(sidepods);

  const frontWing = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.16, 3.8), accentMat);
  frontWing.position.set(4.15, 0.34, 0);
  frontWing.castShadow = !isGhost;
  group.add(frontWing);

  const rearWing = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.14, 3.6), carbonMat);
  rearWing.position.set(-3.15, 1.82, 0);
  rearWing.castShadow = !isGhost;
  group.add(rearWing);

  for (const zOff of [-0.95, 0.95]) {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.92, 0.12), carbonMat);
    strut.position.set(-3.0, 1.32, zOff);
    group.add(strut);
  }

  const cockpit = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.45, 1.05), carbonMat);
  cockpit.position.set(-0.3, 1.05, 0);
  group.add(cockpit);

  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.44, 16, 12),
    isGhost
      ? bodyMat
      : new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.18, metalness: 0.75 })
  );
  helmet.position.set(-0.25, 1.35, 0);
  group.add(helmet);

  const wheelGeo = new THREE.CylinderGeometry(0.58, 0.58, 0.56, 16);
  wheelGeo.rotateX(Math.PI * 0.5);
  const rimGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.59, 12);
  rimGeo.rotateX(Math.PI * 0.5);

  const frontWheels: THREE.Object3D[] = [];
  const allWheels: THREE.Object3D[] = [];

  const wheelCoords: [number, number, boolean][] = [
    [2.35, -1.75, true],
    [2.35, 1.75, true],
    [-2.25, -1.8, false],
    [-2.25, 1.8, false],
  ];

  for (const [wx, wz, isFront] of wheelCoords) {
    const pivot = new THREE.Group();
    pivot.position.set(wx, 0.58, wz);
    const tire = new THREE.Mesh(wheelGeo, tireMat);
    tire.castShadow = !isGhost;
    const rim = new THREE.Mesh(rimGeo, isGhost ? bodyMat : accentMat);
    pivot.add(tire, rim);
    group.add(pivot);
    allWheels.push(tire);
    if (isFront) frontWheels.push(pivot);
  }

  const flameGeo = new THREE.ConeGeometry(0.45, 2.4, 10);
  flameGeo.rotateZ(Math.PI * 0.5);
  const boostFlame = new THREE.Mesh(
    flameGeo,
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9 })
  );
  boostFlame.position.set(-4.3, 0.68, 0);
  boostFlame.visible = false;
  group.add(boostFlame);

  return { group, frontWheels, allWheels, boostFlame };
}

export function ApexCircuitCanvas({ phase, runId, touchControls: showTouch, onGameOver }: ApexCircuitCanvasProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const minimapCanvasRef = useRef<HTMLCanvasElement>(null);

  const lapRef = useRef<HTMLSpanElement>(null);
  const timeRef = useRef<HTMLSpanElement>(null);
  const bestLapRef = useRef<HTMLSpanElement>(null);
  const speedRef = useRef<HTMLSpanElement>(null);
  const boostBarRef = useRef<HTMLDivElement>(null);
  const sectorRef = useRef<HTMLSpanElement>(null);

  const phaseRef = useRef<ShellPhase>(phase);
  phaseRef.current = phase;

  const onGameOverRef = useRef(onGameOver);
  onGameOverRef.current = onGameOver;

  const stateRef = useRef<ApexCircuitState>(createApexCircuitState());
  const keysRef = useRef<Set<string>>(new Set());
  const touchInputRef = useRef({
    left: false,
    right: false,
    gas: false,
    brake: false,
    boost: false,
  });
  const [activeTouch, setActiveTouch] = useState({
    left: false,
    right: false,
    gas: false,
    brake: false,
    boost: false,
  });
  const reportedFinishRef = useRef(false);

  const clearAllTouch = () => {
    touchInputRef.current = { left: false, right: false, gas: false, brake: false, boost: false };
    setActiveTouch({ left: false, right: false, gas: false, brake: false, boost: false });
  };

  const setTouchControl = (key: keyof typeof touchInputRef.current, down: boolean) => {
    if (touchInputRef.current[key] === down) return;
    touchInputRef.current[key] = down;
    setActiveTouch((prev) => ({ ...prev, [key]: down }));
  };

  useEffect(() => {
    stateRef.current = createApexCircuitState();
    reportedFinishRef.current = false;
    keysRef.current.clear();
    clearAllTouch();
  }, [runId]);

  useEffect(() => {
    if (phase !== 'playing') {
      keysRef.current.clear();
      clearAllTouch();
    }
  }, [phase]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const studio = createStudioScene(mount, {
      backgroundColor: 0x7cb4eb,
      fogColor: 0x9ac8f2,
      fogNear: 155,
      fogFar: 460,
      exposure: 1.08,
    });
    const { scene, renderer, maxAnisotropy } = studio;

    const camera = new THREE.PerspectiveCamera(
      56,
      Math.max(1, mount.clientWidth) / Math.max(1, mount.clientHeight),
      0.5,
      650
    );

    // Warm daylight sun + cool sky/turf hemisphere fill
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x26412b, 0.9);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff4dc, 2.25);
    sun.position.set(80, 110, 60);
    sun.castShadow = !studio.isSoftwareGl;
    sun.shadow.mapSize.set(1024, 1024);
    const d = 120;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 320;
    sun.shadow.bias = -0.0005;
    scene.add(sun);
    scene.add(sun.target);

    // Mowed Grass Paddock Ground
    const grassTex = createMowedGrassTexture(maxAnisotropy);
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(1150, 1150),
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: grassTex, roughness: 0.92, metalness: 0.0 })
    );
    ground.rotation.x = -Math.PI * 0.5;
    ground.receiveShadow = true;
    scene.add(ground);

    // Track Corridors: Gravel Runoff -> Astroturf Apron -> FIA Kerbs -> Asphalt Tarmac
    const gravelRibbon = new THREE.Mesh(
      buildTrackRibbonGeometry((TRACK_HALF_WIDTH + 49) * S, 0.018, 0.35),
      new THREE.MeshStandardMaterial({ color: 0x6b5c4c, roughness: 0.96 })
    );
    gravelRibbon.receiveShadow = true;
    scene.add(gravelRibbon);

    const apronRibbon = new THREE.Mesh(
      buildTrackRibbonGeometry((TRACK_HALF_WIDTH + 22) * S, 0.032, 0.35),
      new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.85 })
    );
    apronRibbon.receiveShadow = true;
    scene.add(apronRibbon);

    const kerbTex = createKerbTexture(maxAnisotropy);
    const kerbRibbon = new THREE.Mesh(
      buildTrackRibbonGeometry((TRACK_HALF_WIDTH + 11) * S, 0.052, 0.5),
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: kerbTex, roughness: 0.62 })
    );
    kerbRibbon.receiveShadow = true;
    scene.add(kerbRibbon);

    const asphaltTex = createAsphaltTexture(maxAnisotropy);
    const asphaltRibbon = new THREE.Mesh(
      buildTrackRibbonGeometry(TRACK_HALF_WIDTH * S, 0.072, 0.45),
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: asphaltTex, roughness: 0.72, metalness: 0.05 })
    );
    asphaltRibbon.receiveShadow = true;
    scene.add(asphaltRibbon);

    // Continuous Steel Armco Guardrail Walls + Sponsor Panels
    const barrierTex = createBarrierTexture(maxAnisotropy);
    const barrierMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: barrierTex,
      roughness: 0.48,
      metalness: 0.35,
      side: THREE.DoubleSide,
    });
    const barrierDist = (TRACK_HALF_WIDTH + 52) * S;
    const outerWall = new THREE.Mesh(buildBarrierWallGeometry(barrierDist, 1.45), barrierMat);
    const innerWall = new THREE.Mesh(buildBarrierWallGeometry(-barrierDist, 1.45, 0, true), barrierMat);
    scene.add(outerWall, innerWall);

    // Trackside Guardrail Posts (InstancedMesh)
    const postGeo = new THREE.BoxGeometry(0.42, 1.65, 0.42);
    const postMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.45, metalness: 0.65 });
    const railPosts = new THREE.InstancedMesh(postGeo, postMat, TRACK_POINTS.length * 2);
    let postIdx = 0;
    const postDist = (TRACK_HALF_WIDTH + 53.5) * S;
    for (let i = 0; i < TRACK_POINTS.length; i++) {
      const a = TRACK_POINTS[i];
      const b = TRACK_POINTS[(i + 1) % TRACK_POINTS.length];
      const tx = b.x - a.x;
      const tz = b.y - a.y;
      const len = Math.hypot(tx, tz) || 1;
      const nx = -tz / len;
      const nz = tx / len;
      const cx = toWorldX(a.x);
      const cz = toWorldZ(a.y);

      for (const side of [-1, 1]) {
        if (side === -1 && isPitWallSegment(i)) continue;
        _dummy.position.set(cx + nx * postDist * side, 0.82, cz + nz * postDist * side);
        _dummy.rotation.set(0, -Math.atan2(tz, tx), 0);
        _dummy.scale.setScalar(1);
        _dummy.updateMatrix();
        railPosts.setMatrixAt(postIdx++, _dummy.matrix);
      }
    }
    railPosts.count = postIdx;
    railPosts.instanceMatrix.needsUpdate = true;
    railPosts.computeBoundingSphere();
    scene.add(railPosts);

    // Red & White Corner Tire Stack Barriers at Heavy Braking Zones
    const tireBarrierCoords: number[] = [36, 68, 102, 140, 206, 240];
    const tireStackGeo = new THREE.CylinderGeometry(0.95, 0.95, 1.35, 12);
    const tireStackMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 });
    const tireStacks = new THREE.InstancedMesh(tireStackGeo, tireStackMat, tireBarrierCoords.length * 6);
    let tsIdx = 0;
    for (const seg of tireBarrierCoords) {
      const a = TRACK_POINTS[seg % TRACK_POINTS.length];
      const b = TRACK_POINTS[(seg + 1) % TRACK_POINTS.length];
      const tx = b.x - a.x;
      const tz = b.y - a.y;
      const len = Math.hypot(tx, tz) || 1;
      const nx = -tz / len;
      const nz = tx / len;
      const ux = tx / len;
      const uz = tz / len;
      const baseX = toWorldX(a.x) + nx * (TRACK_HALF_WIDTH + 42) * S;
      const baseZ = toWorldZ(a.y) + nz * (TRACK_HALF_WIDTH + 42) * S;
      for (let k = 0; k < 6; k++) {
        _dummy.position.set(baseX + ux * (k - 2.5) * 2.1, 0.68, baseZ + uz * (k - 2.5) * 2.1);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.setScalar(1);
        _dummy.updateMatrix();
        tireStacks.setMatrixAt(tsIdx, _dummy.matrix);
        tireStacks.setColorAt(tsIdx, _sparkColor.setHex(k % 2 === 0 ? 0xdc2626 : 0xf8fafc));
        tsIdx++;
      }
    }
    tireStacks.instanceMatrix.needsUpdate = true;
    if (tireStacks.instanceColor) tireStacks.instanceColor.needsUpdate = true;
    tireStacks.computeBoundingSphere();
    scene.add(tireStacks);

    // Pit Lane Complex: Concrete Pit Wall + Pit Tarmac + Speed Limit Line + Pit Boxes + 5 Team Garages + Race Control Tower
    {
      const pitTarmacMat = new THREE.MeshStandardMaterial({ color: 0x242934, roughness: 0.74 });
      const pitTarmac = new THREE.Mesh(new THREE.BoxGeometry(132, 0.09, 8.2), pitTarmacMat);
      pitTarmac.position.set(toWorldX(855), 0.055, toWorldZ(938));
      pitTarmac.receiveShadow = true;

      // Angled Pit Entry & Pit Exit connector ramps
      const pitEntry = new THREE.Mesh(new THREE.BoxGeometry(18, 0.085, 5.2), pitTarmacMat);
      pitEntry.position.set(toWorldX(510), 0.052, toWorldZ(968));
      pitEntry.rotation.y = 0.42;

      const pitExit = new THREE.Mesh(new THREE.BoxGeometry(18, 0.085, 5.2), pitTarmacMat);
      pitExit.position.set(toWorldX(1200), 0.052, toWorldZ(968));
      pitExit.rotation.y = -0.42;

      const pitLine = new THREE.Mesh(
        new THREE.BoxGeometry(130, 0.1, 0.35),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.38 })
      );
      pitLine.position.set(toWorldX(855), 0.06, toWorldZ(952));

      // White concrete Pit Wall right along inner corridor (y=959) so nothing blocks Pit Lane behind it
      const pitWall = new THREE.Mesh(
        new THREE.BoxGeometry(126, 1.38, 1.1),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 })
      );
      pitWall.position.set(toWorldX(855), 0.69, toWorldZ(959));
      pitWall.castShadow = true;

      const pitWallStripe = new THREE.Mesh(
        new THREE.BoxGeometry(126.2, 0.24, 1.16),
        new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 })
      );
      pitWallStripe.position.set(toWorldX(855), 1.24, toWorldZ(959));
      scene.add(pitTarmac, pitEntry, pitExit, pitLine, pitWall, pitWallStripe);

      // 5 Pit Wall Strategy Stands / Telemetry Antennas
      const standMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45 });
      for (let sIdx = 0; sIdx < 5; sIdx++) {
        const sx = toWorldX(635 + sIdx * 108);
        const stand = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.2, 1.4), standMat);
        stand.position.set(sx, 2.1, toWorldZ(955));
        const canopy = new THREE.Mesh(
          new THREE.BoxGeometry(4.8, 0.2, 1.8),
          new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3 })
        );
        canopy.position.set(sx, 3.25, toWorldZ(955));
        scene.add(stand, canopy);
      }

      // 5 Motorsport Pit Garage Bays neatly behind the Pit Lane
      const teamColors = [0xf97316, 0x0ea5e9, 0x10b981, 0xef4444, 0xfbbf24];
      const paddockBody = new THREE.Mesh(
        new THREE.BoxGeometry(118, 6.4, 11.5),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65, metalness: 0.22 })
      );
      paddockBody.position.set(toWorldX(840), 3.2, toWorldZ(888));
      paddockBody.castShadow = true;
      paddockBody.receiveShadow = true;
      scene.add(paddockBody);

      const paddockRoof = new THREE.Mesh(
        new THREE.BoxGeometry(122, 0.8, 14.5),
        new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.45, metalness: 0.45 })
      );
      paddockRoof.position.set(toWorldX(840), 6.75, toWorldZ(891));
      scene.add(paddockRoof);

      const pitBoxMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
      for (let g = 0; g < 5; g++) {
        const gx = toWorldX(624 + g * 108);
        const awning = new THREE.Mesh(
          new THREE.BoxGeometry(18.5, 1.05, 2.6),
          new THREE.MeshStandardMaterial({ color: teamColors[g], roughness: 0.35 })
        );
        awning.position.set(gx, 5.2, toWorldZ(921));
        const shutter = new THREE.Mesh(
          new THREE.BoxGeometry(15.5, 4.2, 0.4),
          new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55, metalness: 0.4 })
        );
        shutter.position.set(gx, 2.1, toWorldZ(918));
        // Illuminated pit bay floor + white pit stop stall markings
        const bayGlow = new THREE.Mesh(
          new THREE.PlaneGeometry(13.5, 0.6),
          new THREE.MeshBasicMaterial({ color: 0xfef3c7 })
        );
        bayGlow.position.set(gx, 4.15, toWorldZ(919.5));
        const pitBox = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 3.2), pitBoxMat);
        pitBox.rotation.x = -Math.PI * 0.5;
        pitBox.position.set(gx, 0.11, toWorldZ(934));
        scene.add(awning, shutter, bayGlow, pitBox);
      }

      // Race Control Tower overlooking the Pit Lane & Turn 1
      const towerGroup = new THREE.Group();
      towerGroup.position.set(toWorldX(1168), 0, toWorldZ(886));
      const rcBase = new THREE.Mesh(
        new THREE.BoxGeometry(9.5, 14.5, 9.5),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.3 })
      );
      rcBase.position.y = 7.25;
      rcBase.castShadow = true;
      const rcGlass = new THREE.Mesh(
        new THREE.BoxGeometry(11.4, 3.4, 11.4),
        new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.35, roughness: 0.12 })
      );
      rcGlass.position.y = 14.2;
      const rcRoof = new THREE.Mesh(
        new THREE.BoxGeometry(12.4, 0.9, 12.4),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 })
      );
      rcRoof.position.y = 16.3;
      const rcMast = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.3, 5.5, 8),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7 })
      );
      rcMast.position.y = 19.2;
      towerGroup.add(rcBase, rcGlass, rcRoof, rcMast);
      scene.add(towerGroup);
    }

    // Checkered Start/Finish Line + Staggered F1 Grid Slots + Starting Light Gantry + Timing Tower
    const checkerTex = createCheckeredLineTexture(maxAnisotropy);
    const startBannerTex = createBannerTexture('APEX GP · START / FINISH', '#F97316', '#0F172A', maxAnisotropy);
    const crowdTex = createCrowdTexture(maxAnisotropy);

    {
      const startPt = TRACK_POINTS[0];
      const startAng = getTrackTangent(0);
      const gantry = new THREE.Group();
      gantry.position.set(toWorldX(startPt.x), 0, toWorldZ(startPt.y));
      gantry.rotation.y = -startAng;

      const pillarGeo = new THREE.BoxGeometry(1.5, 10.5, 1.5);
      const pillarMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35, metalness: 0.4 });
      const leftPillar = new THREE.Mesh(pillarGeo, pillarMat);
      leftPillar.position.set(0, 5.25, -TRACK_HALF_WIDTH * S - 1.5);
      leftPillar.castShadow = true;
      const rightPillar = new THREE.Mesh(pillarGeo, pillarMat);
      rightPillar.position.set(0, 5.25, TRACK_HALF_WIDTH * S + 1.5);
      rightPillar.castShadow = true;

      const header = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 2.8, TRACK_HALF_WIDTH * S * 2 + 5.0),
        new THREE.MeshStandardMaterial({ map: startBannerTex, roughness: 0.4 })
      );
      header.position.set(0, 9.8, 0);
      header.castShadow = true;
      gantry.add(leftPillar, rightPillar, header);

      // 5 FIA Starting Light Pods (glowing emerald green facing starting grid)
      const lightPodMat = new THREE.MeshBasicMaterial({ color: 0x10b981 });
      for (let lp = 0; lp < 5; lp++) {
        const pod = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), lightPodMat);
        pod.position.set(-1.18, 8.2, (lp - 2) * 2.8);
        gantry.add(pod);
      }

      // Checkered Finish Strip on Asphalt
      const finishLine = new THREE.Mesh(
        new THREE.PlaneGeometry(3.6, TRACK_HALF_WIDTH * S * 1.96),
        new THREE.MeshStandardMaterial({ map: checkerTex, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -1 })
      );
      finishLine.rotation.x = -Math.PI * 0.5;
      finishLine.position.set(0, 0.088, 0);
      gantry.add(finishLine);

      // 8 Staggered White Grid Boxes behind start line
      const gridMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
      for (let slot = 0; slot < 8; slot++) {
        const row = Math.floor(slot / 2);
        const col = slot % 2 === 0 ? -1 : 1;
        const bx = -7 - row * 7.5 - (col > 0 ? 3.2 : 0);
        const bz = col * 5.2;
        const box = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.4), gridMat);
        box.rotation.x = -Math.PI * 0.5;
        box.position.set(bx, 0.084, bz);
        gantry.add(box);
      }
      scene.add(gantry);

      // Tall Timing Scoring Pylon near Turn 1
      const pylonGroup = new THREE.Group();
      pylonGroup.position.set(toWorldX(1390), 0, toWorldZ(1170));
      const pylonBody = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 22, 3.2),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.5 })
      );
      pylonBody.position.y = 11;
      pylonBody.castShadow = true;
      const pylonCrown = new THREE.Mesh(
        new THREE.BoxGeometry(3.6, 2.2, 3.6),
        new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.4 })
      );
      pylonCrown.position.y = 22.5;
      pylonGroup.add(pylonBody, pylonCrown);
      for (let row = 0; row < 5; row++) {
        const led = new THREE.Mesh(
          new THREE.BoxGeometry(3.35, 0.85, 2.2),
          new THREE.MeshBasicMaterial({ color: row === 0 ? 0xfbbf24 : row % 2 === 0 ? 0x38bdf8 : 0x10b981 })
        );
        led.position.y = 17.5 - row * 2.5;
        pylonGroup.add(led);
      }
      scene.add(pylonGroup);
    }

    // 2 Overhead Sector Sponsor Bridges
    const s2BannerTex = createBannerTexture('SECTOR 2 · TURBO', '#38BDF8', '#1E293B', maxAnisotropy);
    const s3BannerTex = createBannerTexture('SECTOR 3 · APEX', '#10B981', '#1E293B', maxAnisotropy);
    const bridgeConfigs: { seg: number; tex: THREE.CanvasTexture; color: number }[] = [
      { seg: CHECKPOINT_SEGMENTS[0], tex: s2BannerTex, color: 0x0ea5e9 },
      { seg: CHECKPOINT_SEGMENTS[2], tex: s3BannerTex, color: 0x10b981 },
    ];
    for (const bc of bridgeConfigs) {
      const pt = TRACK_POINTS[bc.seg];
      const ang = getTrackTangent(bc.seg);
      const bridge = new THREE.Group();
      bridge.position.set(toWorldX(pt.x), 0, toWorldZ(pt.y));
      bridge.rotation.y = -ang;
      const legMat = new THREE.MeshStandardMaterial({ color: bc.color, roughness: 0.4, metalness: 0.4 });
      const lLeg = new THREE.Mesh(new THREE.BoxGeometry(1.4, 9.2, 1.4), legMat);
      lLeg.position.set(0, 4.6, -TRACK_HALF_WIDTH * S - 1.5);
      const rLeg = lLeg.clone();
      rLeg.position.z = TRACK_HALF_WIDTH * S + 1.5;
      const span = new THREE.Mesh(
        new THREE.BoxGeometry(1.9, 2.4, TRACK_HALF_WIDTH * S * 2 + 4.8),
        new THREE.MeshStandardMaterial({ map: bc.tex, roughness: 0.4 })
      );
      span.position.set(0, 8.6, 0);
      bridge.add(lLeg, rLeg, span);
      scene.add(bridge);
    }

    // 3 Packed Multi-Tier Grandstands
    const mainStand = createGrandstand(84, crowdTex, 0xf97316);
    mainStand.position.set(toWorldX(860), 0, toWorldZ(1235));
    scene.add(mainStand);

    const eastStand = createGrandstand(54, crowdTex, 0x0ea5e9);
    eastStand.position.set(toWorldX(1830), 0, toWorldZ(790));
    eastStand.rotation.y = Math.PI * 0.5;
    scene.add(eastStand);

    const northStand = createGrandstand(66, crowdTex, 0x10b981);
    northStand.position.set(toWorldX(790), 0, toWorldZ(35));
    northStand.rotation.y = Math.PI;
    scene.add(northStand);

    // Braking Distance Marker Boards (150, 100, 50) before Turn 1, Turn 7 & Final Hairpin
    const signTextures = [
      createSignTexture('150', maxAnisotropy),
      createSignTexture('100', maxAnisotropy),
      createSignTexture('50', maxAnisotropy),
    ];
    const signPostMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5 });
    for (const baseSeg of [22, 106, 224]) {
      signTextures.forEach((stex, idx) => {
        const seg = (baseSeg + idx * 4) % TRACK_POINTS.length;
        const a = TRACK_POINTS[seg];
        const b = TRACK_POINTS[(seg + 1) % TRACK_POINTS.length];
        const tx = b.x - a.x;
        const tz = b.y - a.y;
        const len = Math.hypot(tx, tz) || 1;
        const nx = -tz / len;
        const nz = tx / len;
        const sg = new THREE.Group();
        sg.position.set(
          toWorldX(a.x) + nx * (TRACK_HALF_WIDTH + 30) * S,
          0,
          toWorldZ(a.y) + nz * (TRACK_HALF_WIDTH + 30) * S
        );
        sg.rotation.y = -Math.atan2(tz, tx) - Math.PI * 0.5;
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.9, 6), signPostMat);
        pole.position.y = 1.45;
        const board = new THREE.Mesh(
          new THREE.BoxGeometry(2.6, 2.1, 0.2),
          new THREE.MeshStandardMaterial({ map: stex, roughness: 0.4 })
        );
        board.position.y = 2.65;
        sg.add(pole, board);
        scene.add(sg);
      });
    }

    // Trackside Sponsor Billboards & Corner Marshal Flag Booths
    const sponsorTexA = createBannerTexture('APEX GRAND PRIX', '#F97316', '#0F172A', maxAnisotropy);
    const sponsorTexB = createBannerTexture('TURBO MOTORSPORT', '#38BDF8', '#1E293B', maxAnisotropy);
    const sponsorBoardMatA = new THREE.MeshStandardMaterial({ map: sponsorTexA, roughness: 0.45 });
    const sponsorBoardMatB = new THREE.MeshStandardMaterial({ map: sponsorTexB, roughness: 0.45 });
    const billboardSegs = [18, 48, 86, 126, 166, 200, 246];
    billboardSegs.forEach((seg, bIdx) => {
      const a = TRACK_POINTS[seg % TRACK_POINTS.length];
      const b = TRACK_POINTS[(seg + 1) % TRACK_POINTS.length];
      const tx = b.x - a.x;
      const tz = b.y - a.y;
      const len = Math.hypot(tx, tz) || 1;
      const nx = -tz / len;
      const nz = tx / len;
      const bb = new THREE.Group();
      bb.position.set(
        toWorldX(a.x) + nx * (TRACK_HALF_WIDTH + 60) * S,
        0,
        toWorldZ(a.y) + nz * (TRACK_HALF_WIDTH + 60) * S
      );
      bb.rotation.y = -Math.atan2(tz, tx);
      const panel = new THREE.Mesh(
        new THREE.BoxGeometry(10.5, 2.5, 0.4),
        bIdx % 2 === 0 ? sponsorBoardMatA : sponsorBoardMatB
      );
      panel.position.y = 2.2;
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.35, 2.4, 0.35), signPostMat);
      legL.position.set(-4.2, 1.2, 0);
      const legR = legL.clone();
      legR.position.x = 4.2;
      bb.add(panel, legL, legR);
      scene.add(bb);
    });

    const marshalSegs = [34, 72, 114, 152, 190, 232, 266];
    const boothWallMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 });
    const boothRoofMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 });
    const flagLightMat = new THREE.MeshBasicMaterial({ color: 0x10b981 });
    for (const seg of marshalSegs) {
      const a = TRACK_POINTS[seg % TRACK_POINTS.length];
      const b = TRACK_POINTS[(seg + 1) % TRACK_POINTS.length];
      const tx = b.x - a.x;
      const tz = b.y - a.y;
      const len = Math.hypot(tx, tz) || 1;
      const nx = -tz / len;
      const nz = tx / len;
      const booth = new THREE.Group();
      booth.position.set(
        toWorldX(a.x) - nx * (TRACK_HALF_WIDTH + 64) * S,
        0,
        toWorldZ(a.y) - nz * (TRACK_HALF_WIDTH + 64) * S
      );
      booth.rotation.y = -Math.atan2(tz, tx);
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.6, 3.2), boothWallMat);
      cabin.position.y = 1.8;
      cabin.castShadow = true;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.45, 3.8), boothRoofMat);
      cap.position.y = 3.8;
      const signalLight = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.2, 0.6), flagLightMat);
      signalLight.position.set(0, 4.6, 0);
      booth.add(cabin, cap, signalLight);
      scene.add(booth);
    }

    // 8 Stadium Floodlight Towers Ringing the Circuit
    const floodTowerCoords: [number, number][] = [
      [500, 1210],
      [1260, 1210],
      [1780, 1060],
      [1780, 460],
      [1420, 40],
      [540, 40],
      [90, 380],
      [90, 960],
    ];
    const mastMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.45, metalness: 0.65 });
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
    for (const [fx, fz] of floodTowerCoords) {
      const tower = new THREE.Group();
      tower.position.set(toWorldX(fx), 0, toWorldZ(fz));
      tower.lookAt(0, 0, 0);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.65, 22, 8), mastMat);
      mast.position.y = 11;
      const head = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.2, 0.9), mastMat);
      head.position.set(0, 22.2, 0.5);
      head.rotation.x = 0.35;
      const lightPanel = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 1.8), lampMat);
      lightPanel.position.set(0, 22.0, 1.0);
      lightPanel.rotation.x = 0.35;
      tower.add(mast, head, lightPanel);
      scene.add(tower);
    }

    // Infield Retention Lake / Pond + VIP Hospitality Pavilions safely inside central grass island
    {
      const lakeGroup = new THREE.Group();
      lakeGroup.position.set(toWorldX(890), 0.03, toWorldZ(560));
      const shore = new THREE.Mesh(
        new THREE.CircleGeometry(21, 28),
        new THREE.MeshStandardMaterial({ color: 0x8a795d, roughness: 0.95 })
      );
      shore.rotation.x = -Math.PI * 0.5;
      shore.scale.set(1.45, 1, 0.85);
      const water = new THREE.Mesh(
        new THREE.CircleGeometry(18.5, 28),
        new THREE.MeshPhysicalMaterial({ color: 0x0284c7, roughness: 0.12, metalness: 0.15, clearcoat: 0.9 })
      );
      water.rotation.x = -Math.PI * 0.5;
      water.position.y = 0.03;
      water.scale.set(1.42, 1, 0.82);
      lakeGroup.add(shore, water);
      scene.add(lakeGroup);

      // VIP Paddock Hospitality Chalets overlooking infield lake
      for (const [hx, hz, rot] of [
        [780, 745, 0.25],
        [1020, 405, -0.4],
      ] as [number, number, number][]) {
        const chalet = new THREE.Group();
        chalet.position.set(toWorldX(hx), 0, toWorldZ(hz));
        chalet.rotation.y = rot;
        const cBody = new THREE.Mesh(
          new THREE.BoxGeometry(14, 4.2, 8.5),
          new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 })
        );
        cBody.position.y = 2.1;
        cBody.castShadow = true;
        const cRoof = new THREE.Mesh(
          new THREE.BoxGeometry(16, 0.7, 10.5),
          new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.35 })
        );
        cRoof.position.y = 4.5;
        chalet.add(cBody, cRoof);
        scene.add(chalet);
      }
    }

    // Rolling Distant Hills Ringing the Venue
    const hillCount = 34;
    const hillGeo = new THREE.ConeGeometry(46, 36, 7);
    const hillMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, metalness: 0.0 });
    const hillMesh = new THREE.InstancedMesh(hillGeo, hillMat, hillCount);
    for (let i = 0; i < hillCount; i++) {
      const ang = (i / hillCount) * Math.PI * 2;
      const rad = 285 + ((i * 29) % 55);
      const sc = 0.85 + ((i * 17) % 50) / 100;
      _dummy.position.set(Math.cos(ang) * rad * 1.25, 12 * sc, Math.sin(ang) * rad * 0.95);
      _dummy.rotation.set(0, i * 0.8, 0);
      _dummy.scale.set(sc * 1.4, sc, sc * 1.2);
      _dummy.updateMatrix();
      hillMesh.setMatrixAt(i, _dummy.matrix);
      hillMesh.setColorAt(i, _treeColor.setHex(i % 2 === 0 ? 0x3b6e52 : 0x4b7d63));
    }
    hillMesh.instanceMatrix.needsUpdate = true;
    if (hillMesh.instanceColor) hillMesh.instanceColor.needsUpdate = true;
    hillMesh.computeBoundingSphere();
    scene.add(hillMesh);

    // Sunlit 3D Cloud Clusters High in the Daylight Sky
    const cloudGroup = new THREE.Group();
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.95, fog: false });
    const cloudPuffGeo = new THREE.SphereGeometry(9, 10, 8);
    for (let c = 0; c < 14; c++) {
      const cg = new THREE.Group();
      const ang = (c / 14) * Math.PI * 2;
      const rad = 260 + (c % 3) * 45;
      cg.position.set(Math.cos(ang) * rad * 1.25, 82 + (c % 4) * 9, Math.sin(ang) * rad * 0.9);
      for (let p = 0; p < 3; p++) {
        const puff = new THREE.Mesh(cloudPuffGeo, cloudMat);
        puff.position.set((p - 1) * 9, p === 1 ? 3 : 0, (p % 2) * 3);
        puff.scale.set(1.4, 0.72, 1.0);
        cg.add(puff);
      }
      cloudGroup.add(cg);
    }
    scene.add(cloudGroup);

    // Rich Multi-Tier Pine & Broadleaf Forest Safely Outside Track Corridors
    const treePlacements: { wx: number; wz: number; scale: number; broadleaf: boolean }[] = [];
    for (let i = 0; i < 360 && treePlacements.length < 210; i++) {
      const rx = 60 + ((i * 293) % (WORLD_WIDTH - 120));
      const ry = 40 + ((i * 419) % (WORLD_HEIGHT - 80));
      // Keep out of central infield lake, hospitality chalets & pit complex
      if (rx > 480 && rx < 1230 && ry > 830 && ry < 1280) continue;
      if (Math.hypot(rx - 890, ry - 560) < 165) continue;
      if (Math.hypot(rx - 780, ry - 745) < 75 || Math.hypot(rx - 1020, ry - 405) < 75) continue;
      const nearest = findNearestTrackSample(rx, ry);
      if (nearest.dist > TRACK_HALF_WIDTH + 92) {
        treePlacements.push({
          wx: toWorldX(rx),
          wz: toWorldZ(ry),
          scale: 0.75 + ((i * 19) % 45) / 100,
          broadleaf: i % 4 === 0,
        });
      }
    }
    // Outer forest ring beyond circuit boundaries
    for (let i = 0; i < 95; i++) {
      const ang = (i / 95) * Math.PI * 2;
      const rad = 185 + ((i * 41) % 65);
      treePlacements.push({
        wx: Math.cos(ang) * rad * 1.28,
        wz: Math.sin(ang) * rad * 0.92,
        scale: 0.9 + ((i * 23) % 40) / 100,
        broadleaf: i % 3 === 0,
      });
    }

    const pineTrees = treePlacements.filter((t) => !t.broadleaf);
    const broadTrees = treePlacements.filter((t) => t.broadleaf);

    const trunkGeo = new THREE.CylinderGeometry(0.55, 0.85, 3.8, 7);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3d28, roughness: 0.9 });
    const allTrunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treePlacements.length);

    const pineLowGeo = new THREE.ConeGeometry(3.8, 7.6, 8);
    const pineTopGeo = new THREE.ConeGeometry(2.7, 6.2, 8);
    const foliageMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 });
    const pineLowMesh = new THREE.InstancedMesh(pineLowGeo, foliageMat, Math.max(1, pineTrees.length));
    const pineTopMesh = new THREE.InstancedMesh(pineTopGeo, foliageMat, Math.max(1, pineTrees.length));
    pineLowMesh.castShadow = !studio.isSoftwareGl;

    const broadCanopyGeo = new THREE.DodecahedronGeometry(3.5, 1);
    const broadCanopyMesh = new THREE.InstancedMesh(broadCanopyGeo, foliageMat, Math.max(1, broadTrees.length));
    broadCanopyMesh.castShadow = !studio.isSoftwareGl;

    let trIdx = 0;
    pineTrees.forEach((tp, idx) => {
      _dummy.position.set(tp.wx, 1.9 * tp.scale, tp.wz);
      _dummy.rotation.set(0, idx * 0.7, 0);
      _dummy.scale.setScalar(tp.scale);
      _dummy.updateMatrix();
      allTrunks.setMatrixAt(trIdx++, _dummy.matrix);

      _dummy.position.set(tp.wx, 6.4 * tp.scale, tp.wz);
      _dummy.updateMatrix();
      pineLowMesh.setMatrixAt(idx, _dummy.matrix);
      pineLowMesh.setColorAt(idx, _treeColor.setHex(idx % 2 === 0 ? 0x1e4d2b : 0x255c34));

      _dummy.position.set(tp.wx, 10.2 * tp.scale, tp.wz);
      _dummy.updateMatrix();
      pineTopMesh.setMatrixAt(idx, _dummy.matrix);
      pineTopMesh.setColorAt(idx, _treeColor.setHex(idx % 2 === 0 ? 0x28643a : 0x2e7041));
    });
    broadTrees.forEach((tp, idx) => {
      _dummy.position.set(tp.wx, 1.9 * tp.scale, tp.wz);
      _dummy.rotation.set(0, idx * 1.1, 0);
      _dummy.scale.setScalar(tp.scale);
      _dummy.updateMatrix();
      allTrunks.setMatrixAt(trIdx++, _dummy.matrix);

      _dummy.position.set(tp.wx, 5.6 * tp.scale, tp.wz);
      _dummy.scale.set(tp.scale * 1.1, tp.scale * 0.9, tp.scale * 1.1);
      _dummy.updateMatrix();
      broadCanopyMesh.setMatrixAt(idx, _dummy.matrix);
      broadCanopyMesh.setColorAt(idx, _treeColor.setHex(idx % 2 === 0 ? 0x3f7d3a : 0x4e8c45));
    });

    allTrunks.instanceMatrix.needsUpdate = true;
    pineLowMesh.instanceMatrix.needsUpdate = true;
    pineTopMesh.instanceMatrix.needsUpdate = true;
    broadCanopyMesh.instanceMatrix.needsUpdate = true;
    if (pineLowMesh.instanceColor) pineLowMesh.instanceColor.needsUpdate = true;
    if (pineTopMesh.instanceColor) pineTopMesh.instanceColor.needsUpdate = true;
    if (broadCanopyMesh.instanceColor) broadCanopyMesh.instanceColor.needsUpdate = true;
    allTrunks.computeBoundingSphere();
    pineLowMesh.computeBoundingSphere();
    pineTopMesh.computeBoundingSphere();
    broadCanopyMesh.computeBoundingSphere();
    scene.add(allTrunks, pineLowMesh, pineTopMesh, broadCanopyMesh);

    // Circling Broadcast Helicopter high above infield
    const heliGroup = new THREE.Group();
    const heliBody = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 1.8, 1.9),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 })
    );
    const heliTail = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.55, 0.55),
      new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35 })
    );
    heliTail.position.set(-3.6, 0.35, 0);
    const heliRotor = new THREE.Mesh(
      new THREE.BoxGeometry(8.5, 0.12, 0.4),
      new THREE.MeshStandardMaterial({ color: 0x0f172a })
    );
    heliRotor.position.y = 1.25;
    heliGroup.add(heliBody, heliTail, heliRotor);
    scene.add(heliGroup);

    // Checkpoint Gate Markers
    const checkpointMeshes: THREE.Mesh[] = CHECKPOINT_SEGMENTS.map((seg) => {
      const pt = TRACK_POINTS[seg];
      const ang = getTrackTangent(seg);
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.6, 0.14, TRACK_HALF_WIDTH * S * 1.9),
        new THREE.MeshStandardMaterial({
          color: 0x94a3b8,
          emissive: 0x10b981,
          emissiveIntensity: 0.15,
          roughness: 0.4,
        })
      );
      m.position.set(toWorldX(pt.x), 0.088, toWorldZ(pt.y));
      m.rotation.y = -ang;
      scene.add(m);
      return m;
    });

    // Boost Pads
    const boostPadMeshes: THREE.Mesh[] = [];
    for (const pad of stateRef.current.boostPads) {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(8.2, 0.12, 7.2),
        new THREE.MeshStandardMaterial({
          color: 0x0ea5e9,
          emissive: 0x38bdf8,
          emissiveIntensity: 0.9,
          roughness: 0.2,
        })
      );
      mesh.position.set(toWorldX(pad.x), 0.085, toWorldZ(pad.y));
      mesh.rotation.y = -pad.angle;
      scene.add(mesh);
      boostPadMeshes.push(mesh);
    }

    // Dynamic 3D Tire Skid Marks on Asphalt
    const skidMesh = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1, 0.55),
      new THREE.MeshBasicMaterial({ color: 0x11151d, transparent: true, opacity: 0.45, depthWrite: false }),
      MAX_SKIDS
    );
    skidMesh.frustumCulled = false;
    skidMesh.count = 0;
    scene.add(skidMesh);

    // Player Car + Ghost Car + Contact Shadow
    const playerCar = createRaceCarGroup(false);
    scene.add(playerCar.group);

    const shadowTex = createContactShadowTexture();
    const carShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(8.5, 4.8),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.55, depthWrite: false })
    );
    carShadow.rotation.x = -Math.PI * 0.5;
    carShadow.position.y = 0.095;
    scene.add(carShadow);

    const ghostCar = createRaceCarGroup(true);
    scene.add(ghostCar.group);

    // Pooled 3D Spark Particles
    const sparkMesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.45, 0.45, 0.45),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
      MAX_SPARKS
    );
    sparkMesh.frustumCulled = false;
    scene.add(sparkMesh);

    studio.resize(mount.clientWidth, mount.clientHeight, camera);
    const ro = new ResizeObserver(() => {
      studio.resize(mount.clientWidth, mount.clientHeight, camera);
    });
    ro.observe(mount);

    const onKeyDown = (e: KeyboardEvent) => {
      if (phaseRef.current !== 'playing') return;
      const k = e.key.toLowerCase();
      if (
        ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'shift'].includes(k)
      ) {
        if (k === ' ' || k.startsWith('arrow')) e.preventDefault();
        keysRef.current.add(k);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => keysRef.current.delete(e.key.toLowerCase());
    const clearInputs = () => {
      keysRef.current.clear();
      clearAllTouch();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearInputs);
    document.addEventListener('visibilitychange', clearInputs);

    if (!studio.isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const s0 = stateRef.current;
    camera.position.set(
      toWorldX(s0.car.x) - Math.cos(s0.car.angle) * 20,
      10.5,
      toWorldZ(s0.car.y) - Math.sin(s0.car.angle) * 20
    );
    camera.lookAt(toWorldX(s0.car.x), 1.4, toWorldZ(s0.car.y));

    let padSoundCooldown = 0;
    let hitSoundCooldown = 0;

    const stopLoop = studio.startLoop((dt, elapsed) => {
      padSoundCooldown = Math.max(0, padSoundCooldown - dt);
      hitSoundCooldown = Math.max(0, hitSoundCooldown - dt);

      const s = stateRef.current;

      if (phaseRef.current === 'playing' && !s.finished) {
        const keys = keysRef.current;
        const touch = touchInputRef.current;
        const ev = stepApexCircuit(s, dt, {
          throttle: keys.has('w') || keys.has('arrowup') || touch.gas || touch.boost,
          brake: keys.has('s') || keys.has('arrowdown') || touch.brake,
          steerLeft: keys.has('a') || keys.has('arrowleft') || touch.left,
          steerRight: keys.has('d') || keys.has('arrowright') || touch.right,
          boost: keys.has(' ') || keys.has('shift') || touch.boost,
        });

        if (ev.boostPadHit && padSoundCooldown <= 0) {
          soundEngine.play('pickup');
          padSoundCooldown = 0.4;
        }
        if (ev.barrierHit && hitSoundCooldown <= 0) {
          soundEngine.play('hit');
          hitSoundCooldown = 0.28;
        }
        if (ev.checkpointHit) soundEngine.play('click');
        if (ev.lapCompleted && !ev.raceFinished) soundEngine.play('lap');

        if (s.finished && !reportedFinishRef.current) {
          reportedFinishRef.current = true;
          const totalTimeSec = s.totalTime;
          const score = calculateRaceScore(totalTimeSec);
          const timeMs = Math.round(totalTimeSec * 1000);
          setTimeout(() => {
            onGameOverRef.current({
              score,
              won: true,
              timeMs,
              summaryLabel: `Completed ${s.totalLaps} Laps in ${formatRaceTime(totalTimeSec)}`,
              metrics: [
                { label: 'Total Time', value: formatRaceTime(totalTimeSec) },
                { label: 'Best Lap', value: s.bestLapTime ? formatRaceTime(s.bestLapTime) : '--' },
                { label: 'Score', value: score.toLocaleString() },
              ],
            });
          }, 420);
        }
      }

      // Sync ambient broadcast helicopter & slow clouds
      const hAng = elapsed * 0.16;
      heliGroup.position.set(Math.cos(hAng) * 95, 42, Math.sin(hAng) * 65);
      heliGroup.rotation.y = -hAng - Math.PI * 0.5;
      heliRotor.rotation.y = elapsed * 24;
      cloudGroup.rotation.y = elapsed * 0.008;

      // Sync player 3D car & wheels
      const px = toWorldX(s.car.x);
      const pz = toWorldZ(s.car.y);
      playerCar.group.position.set(px, 0.08, pz);
      playerCar.group.rotation.y = -s.car.angle;
      playerCar.group.rotation.x = -s.car.steerVisual * 0.05;
      playerCar.boostFlame.visible = s.car.isBoosting;
      if (s.car.isBoosting) {
        playerCar.boostFlame.scale.setScalar(0.85 + Math.sin(elapsed * 45) * 0.25);
      }

      for (const fw of playerCar.frontWheels) {
        fw.rotation.y = -s.car.steerVisual * 0.42;
      }
      const wheelSpin = s.car.speed * dt * 0.28;
      for (const w of playerCar.allWheels) {
        w.rotation.z -= wheelSpin;
      }

      carShadow.position.set(px, 0.09, pz);
      carShadow.rotation.z = s.car.angle;

      // Sync ghost 3D car
      const ghost = getPointAtDistance(s.ghostDist);
      ghostCar.group.visible = s.totalTime > 1.4 || s.lap > 1;
      ghostCar.group.position.set(toWorldX(ghost.x), 0.1, toWorldZ(ghost.y));
      ghostCar.group.rotation.y = -ghost.angle;

      // Sync checkpoints
      checkpointMeshes.forEach((cm, idx) => {
        const mat = cm.material as THREE.MeshStandardMaterial;
        mat.emissiveIntensity = s.nextCheckpoint > idx ? 1.1 : 0.15;
        mat.color.setHex(s.nextCheckpoint > idx ? 0x10b981 : 0x94a3b8);
      });

      // Boost pad pulse
      boostPadMeshes.forEach((bm, idx) => {
        (bm.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.65 + 0.45 * Math.sin(elapsed * 6 + idx);
      });

      // Sync Skid Marks
      let skCount = 0;
      for (let i = 0; i < s.skids.length && skCount < MAX_SKIDS; i++) {
        const sk = s.skids[i];
        if (!sk.active) continue;
        const sx1 = toWorldX(sk.x1);
        const sz1 = toWorldZ(sk.y1);
        const sx2 = toWorldX(sk.x2);
        const sz2 = toWorldZ(sk.y2);
        const segLen = Math.hypot(sx2 - sx1, sz2 - sz1);
        if (segLen < 0.05) continue;
        _dummy.position.set((sx1 + sx2) * 0.5, 0.081, (sz1 + sz2) * 0.5);
        _dummy.rotation.set(-Math.PI * 0.5, 0, -Math.atan2(sz2 - sz1, sx2 - sx1));
        _dummy.scale.set(segLen + 0.25, 1, 1);
        _dummy.updateMatrix();
        skidMesh.setMatrixAt(skCount++, _dummy.matrix);
      }
      skidMesh.count = skCount;
      skidMesh.instanceMatrix.needsUpdate = true;

      // Pooled sparks
      for (let i = 0; i < MAX_SPARKS; i++) {
        const pt = s.particles[i];
        if (!pt || !pt.active) {
          _dummy.scale.setScalar(0);
          _dummy.updateMatrix();
          sparkMesh.setMatrixAt(i, _dummy.matrix);
          continue;
        }
        const lifeFrac = Math.max(0.05, pt.life / pt.maxLife);
        _dummy.position.set(toWorldX(pt.x), 0.55 + (1 - lifeFrac) * 1.4, toWorldZ(pt.y));
        _dummy.rotation.set(elapsed * 3 + i, elapsed * 2, 0);
        _dummy.scale.setScalar(lifeFrac * 1.3);
        _dummy.updateMatrix();
        sparkMesh.setMatrixAt(i, _dummy.matrix);
        sparkMesh.setColorAt(i, _sparkColor.set(pt.color));
      }
      sparkMesh.instanceMatrix.needsUpdate = true;
      if (sparkMesh.instanceColor) sparkMesh.instanceColor.needsUpdate = true;

      // Smooth damped chase camera + speed FOV kick + impact trauma shake
      const fwdX = Math.cos(s.car.angle);
      const fwdZ = Math.sin(s.car.angle);
      const chaseDist = 19.5;
      const chaseHeight = 9.2;
      _camTarget.set(px - fwdX * chaseDist, chaseHeight, pz - fwdZ * chaseDist);
      _lookTarget.set(px + fwdX * 14, 1.6, pz + fwdZ * 14);

      const camDamp = 1 - Math.exp(-7.5 * Math.max(0.001, dt));
      camera.position.lerp(_camTarget, camDamp);
      if (s.trauma > 0) {
        const mag = s.trauma * s.trauma * 1.1;
        camera.position.x += (Math.random() - 0.5) * mag;
        camera.position.y += (Math.random() - 0.5) * mag;
      }
      camera.lookAt(_lookTarget);

      const targetFov = s.car.isBoosting ? 64 : 56;
      camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 6, dt);
      camera.updateProjectionMatrix();

      // Sun shadows follow player car
      sun.position.set(px + 65, 100, pz + 45);
      sun.target.position.set(px, 0, pz);

      renderer.render(scene, camera);

      // Update lightweight DOM HUD & Broadcast Circuit Map
      if (lapRef.current) lapRef.current.textContent = `${s.lap} / ${s.totalLaps}`;
      if (timeRef.current) timeRef.current.textContent = formatRaceTime(s.totalTime);
      if (bestLapRef.current) bestLapRef.current.textContent = s.bestLapTime ? formatRaceTime(s.bestLapTime) : '--';
      if (speedRef.current) speedRef.current.textContent = `${Math.round(s.car.speed * 0.56)} km/h`;
      if (boostBarRef.current) boostBarRef.current.style.transform = `scaleX(${(s.car.boostEnergy / 100).toFixed(3)})`;
      if (sectorRef.current) sectorRef.current.textContent = `S${Math.min(3, s.nextCheckpoint + 1)}/3`;

      drawMinimapCanvas(minimapCanvasRef.current, s);
    });

    return () => {
      stopLoop();
      ro.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearInputs);
      document.removeEventListener('visibilitychange', clearInputs);
      shadowTex.dispose();
      studio.dispose();
    };
  }, []);

  return (
    <div className="relative w-full h-full bg-[#0A0D13] overflow-hidden touch-none select-none">
      <div ref={mountRef} data-testid="apex-circuit-canvas" className="w-full h-full" />

      {phase !== 'title' && (
        <div className="fixed inset-0 pointer-events-none z-10">
          {/* Top-Left Telemetry Cluster */}
          <div className="absolute top-16 left-3 right-3 sm:top-4 sm:left-4 sm:right-auto inline-flex flex-col gap-1.5 sm:gap-2 bg-[#121620]/92 border border-white/15 rounded-lg px-3 py-2 sm:px-4 sm:py-3 shadow-lg">
            <div className="flex items-center justify-between sm:justify-start gap-3 sm:gap-4">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400">Lap</div>
                <span ref={lapRef} className="font-mono text-base sm:text-xl font-bold text-white tabular-nums leading-none">
                  1 / 3
                </span>
              </div>
              <div className="h-6 sm:h-7 w-px bg-white/10" />
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400">Time</div>
                <span ref={timeRef} className="font-mono text-base sm:text-xl font-bold text-orange-400 tabular-nums leading-none">
                  0.00s
                </span>
              </div>
              <div className="h-7 w-px bg-white/10 hidden sm:block" />
              <div className="hidden sm:block">
                <div className="text-[10px] uppercase tracking-wider text-slate-400">Best Lap</div>
                <span ref={bestLapRef} className="font-mono text-base font-semibold text-emerald-400 tabular-nums leading-none">
                  --
                </span>
              </div>
              <div className="h-6 sm:h-7 w-px bg-white/10" />
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400">Speed</div>
                <span ref={speedRef} className="font-mono text-sm sm:text-base font-semibold text-slate-100 tabular-nums leading-none">
                  0 km/h
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-[10px] uppercase tracking-wider text-slate-400 whitespace-nowrap">Boost</span>
              <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden min-w-[80px]">
                <div ref={boostBarRef} className="h-full bg-sky-400 origin-left" style={{ transform: 'scaleX(1)' }} />
              </div>
              <span ref={sectorRef} className="font-mono text-[11px] font-semibold text-slate-300 tabular-nums">
                S1/3
              </span>
            </div>
          </div>

          {/* Broadcast Circuit Map */}
          <div
            className={`absolute right-3 sm:right-4 rounded-xl bg-[#0F141D]/92 border border-white/15 p-2 shadow-lg ${
              showTouch ? 'top-[158px] sm:top-20' : 'top-[158px] sm:top-auto sm:bottom-4'
            }`}
          >
            <div className="flex items-center justify-between px-1 mb-1">
              <div className="flex items-center gap-1.5">
                <span className="text-[9px] font-bold uppercase tracking-wider text-slate-200">Apex GP</span>
                <span className="hidden sm:inline-flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />
                  <span className="w-1.5 h-1.5 rounded-full bg-orange-500" />
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                </span>
              </div>
              <span className="text-[9px] font-mono text-slate-400">15T</span>
            </div>
            <canvas ref={minimapCanvasRef} width={220} height={148} className="w-[116px] h-[78px] sm:w-[216px] sm:h-[146px] block" />
          </div>

          {/* Mobile / Tablet Touch Steering & Pedals */}
          {showTouch && phase === 'playing' && (
            <div data-testid="apex-touch-controls" className="absolute inset-x-0 bottom-0 p-4 flex items-end justify-between pointer-events-none">
              <div className="flex items-center gap-2.5 pointer-events-auto">
                <button
                  type="button"
                  aria-label="Steer Left"
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    setTouchControl('left', true);
                  }}
                  onPointerUp={() => setTouchControl('left', false)}
                  onPointerCancel={() => setTouchControl('left', false)}
                  className={`w-16 h-16 rounded-2xl border flex items-center justify-center touch-none select-none transition-colors ${
                    activeTouch.left ? 'bg-orange-500 border-orange-300 text-[#0A0D13]' : 'bg-[#121620]/88 border-white/20 text-slate-100'
                  }`}
                >
                  <ChevronLeft className="w-8 h-8" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Steer Right"
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    setTouchControl('right', true);
                  }}
                  onPointerUp={() => setTouchControl('right', false)}
                  onPointerCancel={() => setTouchControl('right', false)}
                  className={`w-16 h-16 rounded-2xl border flex items-center justify-center touch-none select-none transition-colors ${
                    activeTouch.right ? 'bg-orange-500 border-orange-300 text-[#0A0D13]' : 'bg-[#121620]/88 border-white/20 text-slate-100'
                  }`}
                >
                  <ChevronRight className="w-8 h-8" aria-hidden="true" />
                </button>
              </div>

              <div className="flex flex-col items-end gap-2.5 pointer-events-auto">
                <button
                  type="button"
                  aria-label="Nitro Boost"
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    setTouchControl('boost', true);
                  }}
                  onPointerUp={() => setTouchControl('boost', false)}
                  onPointerCancel={() => setTouchControl('boost', false)}
                  className={`h-11 px-4 rounded-xl border font-mono text-xs font-bold inline-flex items-center gap-1.5 touch-none select-none transition-colors ${
                    activeTouch.boost ? 'bg-sky-400 border-sky-200 text-[#0A0D13]' : 'bg-[#121620]/88 border-sky-400/40 text-sky-300'
                  }`}
                >
                  <Zap className="w-4 h-4" aria-hidden="true" />
                  <span>BOOST</span>
                </button>

                <div className="flex items-end gap-2.5">
                  <button
                    type="button"
                    aria-label="Brake"
                    onPointerDown={(e) => {
                      e.currentTarget.setPointerCapture(e.pointerId);
                      setTouchControl('brake', true);
                    }}
                    onPointerUp={() => setTouchControl('brake', false)}
                    onPointerCancel={() => setTouchControl('brake', false)}
                    className={`w-16 h-14 rounded-2xl border font-mono text-xs font-bold touch-none select-none transition-colors ${
                      activeTouch.brake ? 'bg-rose-500 border-rose-300 text-white' : 'bg-[#121620]/88 border-white/20 text-slate-300'
                    }`}
                  >
                    BRAKE
                  </button>
                  <button
                    type="button"
                    aria-label="Accelerate"
                    onPointerDown={(e) => {
                      e.currentTarget.setPointerCapture(e.pointerId);
                      setTouchControl('gas', true);
                    }}
                    onPointerUp={() => setTouchControl('gas', false)}
                    onPointerCancel={() => setTouchControl('gas', false)}
                    className={`w-20 h-16 rounded-2xl border font-mono text-sm font-bold touch-none select-none transition-colors ${
                      activeTouch.gas ? 'bg-orange-400 border-orange-200 text-[#0A0D13]' : 'bg-orange-500/92 border-orange-300/60 text-[#0A0D13]'
                    }`}
                  >
                    GAS
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function drawMinimapCanvas(canvas: HTMLCanvasElement | null, s: ApexCircuitState) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const pad = 22;
  const scale = Math.min((w - pad * 2) / WORLD_WIDTH, (h - pad * 2) / WORLD_HEIGHT);
  const ox = (w - WORLD_WIDTH * scale) * 0.5;
  const oy = (h - WORLD_HEIGHT * scale) * 0.5;

  const toX = (x: number) => ox + x * scale;
  const toY = (y: number) => oy + y * scale;

  // Curved Pit Lane bypass loop on minimap
  ctx.beginPath();
  ctx.moveTo(toX(480), toY(1082));
  ctx.quadraticCurveTo(toX(535), toY(945), toX(600), toY(945));
  ctx.lineTo(toX(1110), toY(945));
  ctx.quadraticCurveTo(toX(1175), toY(945), toX(1225), toY(1082));
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.55)';
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // Outer crisp white circuit edge outline + dark tarmac casing
  ctx.beginPath();
  for (let i = 0; i < TRACK_POINTS.length; i++) {
    const pt = TRACK_POINTS[i];
    if (i === 0) ctx.moveTo(toX(pt.x), toY(pt.y));
    else ctx.lineTo(toX(pt.x), toY(pt.y));
  }
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
  ctx.lineWidth = 11.5;
  ctx.stroke();

  ctx.strokeStyle = '#0B0F17';
  ctx.lineWidth = 8.5;
  ctx.stroke();

  // Sector-colored circuit spline (S1 Sky, S2 Orange, S3 Emerald)
  const n = TRACK_POINTS.length;
  const sectorSlices: [number, number, string][] = [
    [0, CHECKPOINT_SEGMENTS[0], '#38BDF8'],
    [CHECKPOINT_SEGMENTS[0], CHECKPOINT_SEGMENTS[2], '#F97316'],
    [CHECKPOINT_SEGMENTS[2], n, '#10B981'],
  ];
  for (const [start, end, col] of sectorSlices) {
    ctx.beginPath();
    for (let i = start; i <= end; i++) {
      const pt = TRACK_POINTS[i % n];
      if (i === start) ctx.moveTo(toX(pt.x), toY(pt.y));
      else ctx.lineTo(toX(pt.x), toY(pt.y));
    }
    ctx.strokeStyle = col;
    ctx.lineWidth = 4.5;
    ctx.stroke();
  }

  // Sector transition split ticks
  for (const cpIdx of [CHECKPOINT_SEGMENTS[0], CHECKPOINT_SEGMENTS[2]]) {
    const pt = TRACK_POINTS[cpIdx];
    const ang = getTrackTangent(cpIdx);
    const nx = -Math.sin(ang);
    const ny = Math.cos(ang);
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.75)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(toX(pt.x) - nx * 5.5, toY(pt.y) - ny * 5.5);
    ctx.lineTo(toX(pt.x) + nx * 5.5, toY(pt.y) + ny * 5.5);
    ctx.stroke();
  }

  // Key Turn Callout Numbers cleanly outside outer corners
  const turnLabels: [string, number, number, number][] = [
    ['T1', 1690, 1105, 0],
    ['T5', 1735, 315, 0],
    ['T8', 980, 62, 0],
    ['T11', 110, 260, 0],
    ['T14', 165, 1110, 0],
  ];
  ctx.font = '700 8px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(203, 213, 225, 0.88)';
  for (const [label, tx, ty, dy] of turnLabels) {
    ctx.fillText(label, toX(tx), toY(ty) + dy);
  }

  // Boost pad dots
  ctx.fillStyle = '#E0F2FE';
  for (const padPt of s.boostPads) {
    ctx.beginPath();
    ctx.arc(toX(padPt.x), toY(padPt.y), 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Checkered Start/Finish tick perpendicular to track
  const sf = TRACK_POINTS[0];
  const sfAng = getTrackTangent(0);
  const nx = -Math.sin(sfAng);
  const ny = Math.cos(sfAng);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(toX(sf.x) - nx * 7.5, toY(sf.y) - ny * 7.5);
  ctx.lineTo(toX(sf.x) + nx * 7.5, toY(sf.y) + ny * 7.5);
  ctx.stroke();

  // Ghost dot
  const ghost = getPointAtDistance(s.ghostDist);
  ctx.fillStyle = '#38BDF8';
  ctx.beginPath();
  ctx.arc(toX(ghost.x), toY(ghost.y), 3.2, 0, Math.PI * 2);
  ctx.fill();

  // Directional arrow for player car
  const px = toX(s.car.x);
  const py = toY(s.car.y);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(s.car.angle);
  ctx.fillStyle = '#F97316';
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(7, 0);
  ctx.lineTo(-4.8, -4.8);
  ctx.lineTo(-2.5, 0);
  ctx.lineTo(-4.8, 4.8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
