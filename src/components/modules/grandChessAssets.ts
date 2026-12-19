import * as THREE from 'three';
import { PieceColor, PieceType } from '../../engines/grand-chess/engine';
import { createNormalMapFromHeight, PBRTextureSet } from '../../utils/threeMaterials';

export function createWoodTilePBR(isLight: boolean, maxAniso: number): PBRTextureSet {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const baseR = isLight ? 228 : 88;
  const baseG = isLight ? 204 : 56;
  const baseB = isLight ? 166 : 36;

  const img = ctx.createImageData(256, 256);
  const d = img.data;
  const heights = new Float32Array(256 * 256);
  const phase = isLight ? 1.3 : 4.7;
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const i = y * 256 + x;
      const idx = i * 4;
      const grain =
        Math.sin(y * 0.14 + Math.sin(x * 0.03 + phase) * 2.4) * 0.65 +
        Math.sin(y * 0.42 + x * 0.02) * 0.35;
      const micro = (((x * 37 + y * 91) % 19) - 9) * 0.65;
      const delta = grain * (isLight ? 11 : 9) + micro;
      d[idx] = Math.max(0, Math.min(255, Math.round(baseR + delta)));
      d[idx + 1] = Math.max(0, Math.min(255, Math.round(baseG + delta * 0.85)));
      d[idx + 2] = Math.max(0, Math.min(255, Math.round(baseB + delta * 0.7)));
      d[idx + 3] = 255;
      heights[i] = 0.5 + grain * 0.25;
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  const normalMap = createNormalMapFromHeight(heights, 256, 1.4, maxAniso, 1, 1);
  return { map: tex, normalMap, roughnessMap: normalMap };
}

export function createWoodTileTexture(isLight: boolean, maxAniso: number): THREE.CanvasTexture {
  return createWoodTilePBR(isLight, maxAniso).map as THREE.CanvasTexture;
}

export function createCoordinateStripTexture(
  labels: string[],
  maxAniso: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 1024, 128);
  ctx.fillStyle = '#d4af37';
  ctx.font = '600 54px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < labels.length; i++) {
    ctx.fillText(labels[i], (i + 0.5) * (1024 / labels.length), 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export interface ChessMaterialPack {
  ivory: THREE.MeshPhysicalMaterial;
  ebony: THREE.MeshPhysicalMaterial;
  felt: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
}

export function createChessMaterialPack(): ChessMaterialPack {
  return {
    ivory: new THREE.MeshPhysicalMaterial({
      color: 0xdccdb4,
      roughness: 0.36,
      metalness: 0.03,
      clearcoat: 0.32,
      clearcoatRoughness: 0.28,
      envMapIntensity: 0.42,
    }),
    ebony: new THREE.MeshPhysicalMaterial({
      color: 0x1b2029,
      roughness: 0.28,
      metalness: 0.08,
      clearcoat: 0.58,
      clearcoatRoughness: 0.2,
      envMapIntensity: 0.78,
    }),
    felt: new THREE.MeshStandardMaterial({
      color: 0x0f5132,
      roughness: 0.95,
      metalness: 0.0,
    }),
    brass: new THREE.MeshStandardMaterial({
      color: 0xd4a438,
      roughness: 0.28,
      metalness: 0.82,
    }),
  };
}

function latheFromPoints(pts: [number, number][], segments = 22): THREE.LatheGeometry {
  const vecs = pts.map(([r, y]) => new THREE.Vector2(r, y));
  return new THREE.LatheGeometry(vecs, segments);
}

export interface SharedPieceGeometries {
  feltBase: THREE.CylinderGeometry;
  pawnBody: THREE.LatheGeometry;
  pawnHead: THREE.SphereGeometry;
  rookBody: THREE.LatheGeometry;
  rookMerlon: THREE.BoxGeometry;
  knightBase: THREE.LatheGeometry;
  knightHead: THREE.ExtrudeGeometry;
  bishopBody: THREE.LatheGeometry;
  bishopBall: THREE.SphereGeometry;
  queenBody: THREE.LatheGeometry;
  queenPearl: THREE.SphereGeometry;
  kingBody: THREE.LatheGeometry;
  kingCrossV: THREE.BoxGeometry;
  kingCrossH: THREE.BoxGeometry;
}

export function createSharedPieceGeometries(): SharedPieceGeometries {
  const feltBase = new THREE.CylinderGeometry(0.35, 0.36, 0.04, 22);

  const pawnBody = latheFromPoints([
    [0.34, 0.04], [0.34, 0.1], [0.27, 0.14], [0.25, 0.2],
    [0.17, 0.25], [0.12, 0.45], [0.1, 0.62], [0.18, 0.66],
    [0.18, 0.71], [0.11, 0.74], [0.02, 0.75],
  ]);
  const pawnHead = new THREE.SphereGeometry(0.185, 18, 14);

  const rookBody = latheFromPoints([
    [0.36, 0.04], [0.36, 0.12], [0.29, 0.17], [0.25, 0.24],
    [0.21, 0.56], [0.23, 0.76], [0.29, 0.83], [0.29, 0.94],
    [0.21, 0.94], [0.21, 0.86], [0.01, 0.86],
  ]);
  const rookMerlon = new THREE.BoxGeometry(0.11, 0.14, 0.11);

  const knightBase = latheFromPoints([
    [0.35, 0.04], [0.35, 0.12], [0.28, 0.17], [0.24, 0.26], [0.01, 0.26],
  ]);
  const horseShape = new THREE.Shape();
  horseShape.moveTo(-0.18, 0.24);
  horseShape.lineTo(0.2, 0.24);
  horseShape.quadraticCurveTo(0.24, 0.52, 0.16, 0.78);
  horseShape.quadraticCurveTo(0.12, 0.98, 0.02, 1.12);
  horseShape.lineTo(-0.04, 1.24); // ear tip
  horseShape.lineTo(-0.12, 1.12);
  horseShape.lineTo(-0.28, 0.94); // muzzle top
  horseShape.quadraticCurveTo(-0.34, 0.86, -0.26, 0.78); // nostril
  horseShape.lineTo(-0.08, 0.76); // jaw
  horseShape.quadraticCurveTo(-0.12, 0.52, -0.18, 0.24);
  const knightHead = new THREE.ExtrudeGeometry(horseShape, {
    depth: 0.2,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  knightHead.translate(0, 0, -0.1);
  // Orient face toward -Z (forward for White)
  knightHead.rotateY(Math.PI * 0.5);

  const bishopBody = latheFromPoints([
    [0.35, 0.04], [0.35, 0.12], [0.28, 0.17], [0.23, 0.24],
    [0.14, 0.48], [0.12, 0.68], [0.2, 0.73], [0.2, 0.78],
    [0.14, 0.82], [0.21, 0.96], [0.16, 1.12], [0.06, 1.21], [0.01, 1.22],
  ]);
  const bishopBall = new THREE.SphereGeometry(0.065, 12, 10);

  const queenBody = latheFromPoints([
    [0.37, 0.04], [0.37, 0.13], [0.3, 0.19], [0.24, 0.28],
    [0.15, 0.62], [0.13, 0.92], [0.23, 0.98], [0.23, 1.04],
    [0.17, 1.08], [0.25, 1.28], [0.18, 1.3], [0.12, 1.38], [0.01, 1.4],
  ]);
  const queenPearl = new THREE.SphereGeometry(0.048, 10, 8);

  const kingBody = latheFromPoints([
    [0.38, 0.04], [0.38, 0.14], [0.31, 0.2], [0.25, 0.3],
    [0.16, 0.7], [0.14, 1.02], [0.25, 1.09], [0.25, 1.15],
    [0.18, 1.19], [0.26, 1.42], [0.15, 1.47], [0.01, 1.48],
  ]);
  const kingCrossV = new THREE.BoxGeometry(0.065, 0.24, 0.065);
  const kingCrossH = new THREE.BoxGeometry(0.18, 0.065, 0.065);

  return {
    feltBase,
    pawnBody,
    pawnHead,
    rookBody,
    rookMerlon,
    knightBase,
    knightHead,
    bishopBody,
    bishopBall,
    queenBody,
    queenPearl,
    kingBody,
    kingCrossV,
    kingCrossH,
  };
}

export function buildStauntonPieceMesh(
  type: PieceType,
  color: PieceColor,
  geos: SharedPieceGeometries,
  mats: ChessMaterialPack,
  castShadow: boolean
): THREE.Group {
  const group = new THREE.Group();
  const mat = color === 'w' ? mats.ivory : mats.ebony;

  const felt = new THREE.Mesh(geos.feltBase, mats.felt);
  felt.position.y = 0.02;
  group.add(felt);

  const addPart = (mesh: THREE.Mesh) => {
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    group.add(mesh);
  };

  if (type === 'p') {
    addPart(new THREE.Mesh(geos.pawnBody, mat));
    const head = new THREE.Mesh(geos.pawnHead, mat);
    head.position.y = 0.89;
    addPart(head);
  } else if (type === 'r') {
    addPart(new THREE.Mesh(geos.rookBody, mat));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const m = new THREE.Mesh(geos.rookMerlon, mat);
      m.position.set(Math.cos(a) * 0.22, 0.99, Math.sin(a) * 0.22);
      m.rotation.y = -a;
      addPart(m);
    }
  } else if (type === 'n') {
    addPart(new THREE.Mesh(geos.knightBase, mat));
    const head = new THREE.Mesh(geos.knightHead, mat);
    if (color === 'b') head.rotation.y = Math.PI;
    addPart(head);
  } else if (type === 'b') {
    addPart(new THREE.Mesh(geos.bishopBody, mat));
    const ball = new THREE.Mesh(geos.bishopBall, mat);
    ball.position.y = 1.26;
    addPart(ball);
  } else if (type === 'q') {
    addPart(new THREE.Mesh(geos.queenBody, mat));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const pearl = new THREE.Mesh(geos.queenPearl, mat);
      pearl.position.set(Math.cos(a) * 0.21, 1.32, Math.sin(a) * 0.21);
      addPart(pearl);
    }
    const top = new THREE.Mesh(geos.bishopBall, mat);
    top.position.y = 1.43;
    addPart(top);
  } else {
    addPart(new THREE.Mesh(geos.kingBody, mat));
    const crossV = new THREE.Mesh(geos.kingCrossV, mat);
    crossV.position.y = 1.59;
    const crossH = new THREE.Mesh(geos.kingCrossH, mat);
    crossH.position.y = 1.62;
    addPart(crossV);
    addPart(crossH);
  }

  return group;
}
