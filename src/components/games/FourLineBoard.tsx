import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  BotDifficulty,
  calculateFourLineScore,
  chooseBotColumn,
  COLS,
  createFourLineState,
  dropDisc,
  FourLineState,
  getAvailableRow,
  ROWS,
} from '../../games/four-line/engine';
import { soundEngine } from '../../utils/audio';
import { createWoodPBRTextures } from '../../utils/threeMaterials';
import { createBeveledBox } from '../../utils/threePrimitives';
import { createStudioScene } from '../../utils/threeSetup';
import { RunOutcome, ShellPhase } from '../GameShell';

interface FourLineBoardProps {
  phase: ShellPhase;
  runId: number;
  onGameOver: (outcome: RunOutcome) => void;
}

const DIFFICULTIES: { id: BotDifficulty; label: string }[] = [
  { id: 'casual', label: 'Casual' },
  { id: 'tactician', label: 'Tactician' },
  { id: 'master', label: 'Master' },
];

const COL_STEP = 1.08;
const ROW_STEP = 1.04;

function colToX(c: number): number {
  return (c - 3) * COL_STEP;
}

function rowToY(r: number): number {
  return (2.5 - r) * ROW_STEP;
}

interface DiscVisual {
  group: THREE.Group;
  ring: THREE.Mesh;
  y: number;
  targetY: number;
  vy: number;
  owner: 1 | 2;
}

export function FourLineBoard({ phase, runId, onGameOver }: FourLineBoardProps) {
  const [difficulty, setDifficulty] = useState<BotDifficulty>('tactician');
  const [boardState, setBoardState] = useState<FourLineState>(() => createFourLineState('tactician'));
  const [hoverCol, setHoverCol] = useState<number | null>(null);
  const [botThinking, setBotThinking] = useState(false);

  const mountRef = useRef<HTMLDivElement>(null);
  const boardStateRef = useRef(boardState);
  boardStateRef.current = boardState;
  const hoverColRef = useRef<number | null>(hoverCol);
  hoverColRef.current = hoverCol;
  const botThinkingRef = useRef(botThinking);
  botThinkingRef.current = botThinking;

  const requestRenderRef = useRef<() => void>(() => {});

  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  const onGameOverRef = useRef(onGameOver);
  onGameOverRef.current = onGameOver;

  const botTimerRef = useRef<number | null>(null);
  const reportedRef = useRef(false);

  useEffect(() => {
    if (botTimerRef.current !== null) {
      window.clearTimeout(botTimerRef.current);
      botTimerRef.current = null;
    }
    setBoardState(createFourLineState(difficulty));
    setBotThinking(false);
    reportedRef.current = false;
  }, [runId, difficulty]);

  useEffect(() => {
    requestRenderRef.current();
  }, [boardState, hoverCol, botThinking]);

  useEffect(() => {
    return () => {
      if (botTimerRef.current !== null) window.clearTimeout(botTimerRef.current);
    };
  }, []);

  const reportMatchEnd = useCallback((finalState: FourLineState) => {
    if (reportedRef.current) return;
    reportedRef.current = true;
    const won = finalState.winner === 1;
    const score = calculateFourLineScore(won, finalState.moves, finalState.difficulty);
    const label =
      finalState.winner === 1
        ? `Four Connected in ${finalState.moves} Total Moves`
        : finalState.winner === 2
        ? `Bot Connected Four in ${finalState.moves} Moves`
        : 'Board Full · Stalemate Draw';

    setTimeout(() => {
      onGameOverRef.current({
        score,
        won,
        summaryLabel: label,
        metrics: [
          { label: 'Score', value: score.toLocaleString() },
          { label: 'Result', value: won ? 'Win' : finalState.isDraw ? 'Draw' : 'Defeat' },
          { label: 'Moves', value: String(finalState.moves) },
        ],
      });
    }, 650);
  }, []);

  const handlePlayerDrop = useCallback(
    (col: number) => {
      if (phaseRef.current !== 'playing') return;
      if (botThinkingRef.current) return;

      setBoardState((prev) => {
        if (prev.currentTurn !== 1 || prev.winner !== 0 || prev.isDraw) return prev;
        const afterPlayer = dropDisc(prev, col);
        if (!afterPlayer) return prev;

        soundEngine.play('drop');

        if (afterPlayer.winner !== 0 || afterPlayer.isDraw) {
          reportMatchEnd(afterPlayer);
          return afterPlayer;
        }

        setBotThinking(true);
        botTimerRef.current = window.setTimeout(() => {
          setBoardState((cur) => {
            if (cur.winner !== 0 || cur.isDraw || cur.currentTurn !== 2) {
              setBotThinking(false);
              return cur;
            }
            const botCol = chooseBotColumn(cur);
            const afterBot = botCol >= 0 ? dropDisc(cur, botCol) : null;
            setBotThinking(false);
            if (!afterBot) return cur;

            soundEngine.play('drop');
            if (afterBot.winner !== 0 || afterBot.isDraw) {
              reportMatchEnd(afterBot);
            }
            return afterBot;
          });
        }, 460);

        return afterPlayer;
      });
    },
    [reportMatchEnd]
  );

  const handleDropRef = useRef(handlePlayerDrop);
  handleDropRef.current = handlePlayerDrop;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phaseRef.current !== 'playing') return;
      const num = Number(e.key);
      if (num >= 1 && num <= 7) {
        e.preventDefault();
        handlePlayerDrop(num - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handlePlayerDrop]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const studio = createStudioScene(mount, {
      backgroundColor: 0x0d1016,
      fogColor: 0x141720,
      fogExp2: 0.015,
      exposure: 1.16,
      envTheme: 'warm-parlor',
      bloom: { strength: 0.24, radius: 0.36, threshold: 0.9 },
    });
    const { scene, renderer, maxAnisotropy } = studio;
    renderer.domElement.setAttribute('data-testid', 'fourline-canvas');

    const camera = new THREE.PerspectiveCamera(34, 560 / 480, 0.5, 80);
    camera.position.set(0, 1.4, 15.6);
    camera.lookAt(0, -0.05, 0);

    const hemi = new THREE.HemisphereLight(0xffedd5, 0x291c12, 0.95);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.2);
    keyLight.position.set(8, 12, 14);
    if (!studio.isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -7;
      keyLight.shadow.camera.right = 7;
      keyLight.shadow.camera.top = 7;
      keyLight.shadow.camera.bottom = -7;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xf59e0b, 0.78);
    rimLight.position.set(-10, 4, -8);
    scene.add(rimLight);

    const deskPbr = createWoodPBRTextures('#3a2518', '#22140c', maxAnisotropy, 5, 3);
    const desk = new THREE.Mesh(
      new THREE.PlaneGeometry(38, 26),
      new THREE.MeshStandardMaterial({
        map: deskPbr.map,
        normalMap: deskPbr.normalMap,
        roughnessMap: deskPbr.roughnessMap,
        roughness: 0.65,
        metalness: 0.08,
      })
    );
    desk.rotation.x = -Math.PI * 0.5;
    desk.position.y = -3.72;
    desk.receiveShadow = true;
    scene.add(desk);

    // Warm study wainscot paneling behind the board so backdrop has depth
    const backWall = new THREE.Mesh(
      createBeveledBox(38, 14, 0.4, 0.04, 1),
      new THREE.MeshStandardMaterial({ color: 0x161d28, roughness: 0.85 })
    );
    backWall.position.set(0, 3.2, -6.5);
    const backWainscot = new THREE.Mesh(
      createBeveledBox(38, 4.4, 0.48, 0.04, 1),
      new THREE.MeshStandardMaterial({
        map: deskPbr.map,
        normalMap: deskPbr.normalMap,
        roughness: 0.58,
      })
    );
    backWainscot.position.set(0, -1.6, -6.3);
    scene.add(backWall, backWainscot);

    // Sculpted Walnut Cabinet Frame, Chamfered Plinth & Turned Brass Corner Finials
    const walnutPbr = createWoodPBRTextures('#684127', '#3f2311', maxAnisotropy, 2, 2);
    const walnutMat = new THREE.MeshPhysicalMaterial({
      map: walnutPbr.map,
      normalMap: walnutPbr.normalMap,
      roughnessMap: walnutPbr.roughnessMap,
      roughness: 0.36,
      metalness: 0.08,
      clearcoat: 0.55,
      clearcoatRoughness: 0.22,
    });
    const slateMat = new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.42, metalness: 0.32 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.22, metalness: 0.88 });

    const boardPanel = new THREE.Mesh(createBeveledBox(7.92, 6.62, 0.44, 0.14, 2), slateMat);
    boardPanel.castShadow = true;
    boardPanel.receiveShadow = true;
    scene.add(boardPanel);

    const postGeo = createBeveledBox(0.46, 7.1, 0.72, 0.09, 2);
    const leftPost = new THREE.Mesh(postGeo, walnutMat);
    leftPost.position.set(-4.16, -0.1, 0);
    leftPost.castShadow = true;
    const rightPost = new THREE.Mesh(postGeo, walnutMat);
    rightPost.position.set(4.16, -0.1, 0);
    rightPost.castShadow = true;

    const basePlinth = new THREE.Mesh(createBeveledBox(9.3, 0.54, 1.68, 0.12, 2), walnutMat);
    basePlinth.position.set(0, -3.45, 0);
    basePlinth.receiveShadow = true;
    const baseSubPlinth = new THREE.Mesh(createBeveledBox(9.7, 0.2, 2.0, 0.06, 2), walnutMat);
    baseSubPlinth.position.set(0, -3.65, 0);

    const topBar = new THREE.Mesh(createBeveledBox(8.75, 0.24, 0.56, 0.08, 2), brassMat);
    topBar.position.set(0, 3.38, 0);

    const finialPts = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.24, 0),
      new THREE.Vector2(0.18, 0.14),
      new THREE.Vector2(0.24, 0.28),
      new THREE.Vector2(0.08, 0.42),
      new THREE.Vector2(0.01, 0.48),
    ];
    const finialGeo = new THREE.LatheGeometry(finialPts, 14);
    for (const fx of [-4.16, 4.16]) {
      const f = new THREE.Mesh(finialGeo, brassMat);
      f.position.set(fx, 3.45, 0);
      scene.add(f);
    }

    scene.add(leftPost, rightPost, basePlinth, baseSubPlinth, topBar);

    // Desk parlor props: coaster trays with spare stacked discs left & right
    const coasterGeo = new THREE.CylinderGeometry(0.62, 0.68, 0.08, 20);
    for (const side of [-1, 1]) {
      const coaster = new THREE.Mesh(coasterGeo, brassMat);
      coaster.position.set(side * 5.65, -3.68, 0.65);
      scene.add(coaster);
    }

    const wellGeo = new THREE.CylinderGeometry(0.43, 0.43, 0.06, 24);
    wellGeo.rotateX(Math.PI * 0.5);
    const wellMat = new THREE.MeshStandardMaterial({ color: 0x0b0e15, roughness: 0.9 });
    const collarGeo = new THREE.TorusGeometry(0.44, 0.048, 10, 26);
    const collarMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.36, metalness: 0.52 });

    const wellsMesh = new THREE.InstancedMesh(wellGeo, wellMat, ROWS * COLS);
    const collarsMesh = new THREE.InstancedMesh(collarGeo, collarMat, ROWS * COLS);
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        dummy.position.set(colToX(c), rowToY(r), 0.22);
        dummy.updateMatrix();
        wellsMesh.setMatrixAt(idx, dummy.matrix);
        dummy.position.set(colToX(c), rowToY(r), 0.24);
        dummy.updateMatrix();
        collarsMesh.setMatrixAt(idx, dummy.matrix);
        idx++;
      }
    }
    wellsMesh.instanceMatrix.needsUpdate = true;
    collarsMesh.instanceMatrix.needsUpdate = true;
    scene.add(wellsMesh, collarsMesh);

    // Lathe-turned Concave Dished Checker Discs
    const discPts = [
      new THREE.Vector2(0.01, -0.1),
      new THREE.Vector2(0.28, -0.1),
      new THREE.Vector2(0.32, -0.14),
      new THREE.Vector2(0.39, -0.13),
      new THREE.Vector2(0.4, 0),
      new THREE.Vector2(0.39, 0.13),
      new THREE.Vector2(0.32, 0.14),
      new THREE.Vector2(0.28, 0.1),
      new THREE.Vector2(0.01, 0.1),
    ];
    const discGeo = new THREE.LatheGeometry(discPts, 28);
    discGeo.rotateX(Math.PI * 0.5);
    const discRimGeo = new THREE.TorusGeometry(0.29, 0.042, 8, 24);
    const winHaloGeo = new THREE.TorusGeometry(0.46, 0.055, 8, 24);

    const ivoryMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.2, clearcoat: 0.8, envMapIntensity: 0.5 });
    const ivoryRimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.32, metalness: 0.24, envMapIntensity: 0.45 });
    const amberMat = new THREE.MeshPhysicalMaterial({ color: 0xea580c, roughness: 0.2, clearcoat: 0.85, envMapIntensity: 0.4, emissive: 0x7c2d12, emissiveIntensity: 0.16 });
    const amberRimMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.26, metalness: 0.45, envMapIntensity: 0.45 });
    const winHaloMat = new THREE.MeshBasicMaterial({ color: 0x34d399 });

    const previewDisc = new THREE.Mesh(discGeo, ivoryMat);
    previewDisc.position.set(0, 3.85, 0.28);
    previewDisc.visible = false;
    const previewGhost = new THREE.Mesh(
      new THREE.TorusGeometry(0.38, 0.05, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.45 })
    );
    previewGhost.visible = false;
    scene.add(previewDisc, previewGhost);

    const discMap = new Map<string, DiscVisual>();

    const syncDiscs = () => {
      const s = boardStateRef.current;
      const aliveKeys = new Set<string>();
      const winSet = new Set(s.winningCells.map((wc) => `${wc.r},${wc.c}`));

      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const val = s.board[r][c];
          if (val !== 1 && val !== 2) continue;
          const key = `${r},${c}`;
          aliveKeys.add(key);

          let dv = discMap.get(key);
          if (!dv) {
            const group = new THREE.Group();
            const body = new THREE.Mesh(discGeo, val === 1 ? ivoryMat : amberMat);
            body.castShadow = true;
            const innerRim = new THREE.Mesh(discRimGeo, val === 1 ? ivoryRimMat : amberRimMat);
            innerRim.position.z = 0.14;
            const ring = new THREE.Mesh(winHaloGeo, winHaloMat);
            ring.position.z = 0.17;
            ring.visible = false;
            group.add(body, innerRim, ring);

            const targetY = rowToY(r);
            const startY = s.moves <= 1 && r === ROWS - 1 ? 4.0 : 4.2;
            group.position.set(colToX(c), startY, 0.28);
            scene.add(group);
            dv = { group, ring, y: startY, targetY, vy: 0, owner: val };
            discMap.set(key, dv);
          }

          dv.ring.visible = winSet.has(key);
        }
      }

      for (const [key, dv] of discMap.entries()) {
        if (!aliveKeys.has(key)) {
          scene.remove(dv.group);
          discMap.delete(key);
        }
      }

      const hc = hoverColRef.current;
      if (hc !== null && !botThinkingRef.current && s.winner === 0 && !s.isDraw) {
        const avRow = getAvailableRow(s.board, hc);
        if (avRow !== -1) {
          previewDisc.visible = true;
          previewDisc.position.set(colToX(hc), 3.92, 0.28);
          previewGhost.visible = true;
          previewGhost.position.set(colToX(hc), rowToY(avRow), 0.29);
        } else {
          previewDisc.visible = false;
          previewGhost.visible = false;
        }
      } else {
        previewDisc.visible = false;
        previewGhost.visible = false;
      }
    };

    const controller = studio.createOnDemandController((dt, elapsed) => {
      syncDiscs();
      let active = false;

      for (const dv of discMap.values()) {
        if (dv.y > dv.targetY || Math.abs(dv.vy) > 0.05) {
          dv.vy -= 72 * dt;
          dv.y += dv.vy * dt;
          if (dv.y <= dv.targetY) {
            dv.y = dv.targetY;
            if (Math.abs(dv.vy) > 3.6) {
              dv.vy = -dv.vy * 0.22;
            } else {
              dv.vy = 0;
            }
          }
          dv.group.position.y = dv.y;
          active = true;
        }
        if (dv.ring.visible) {
          dv.ring.scale.setScalar(1 + Math.sin(elapsed * 6) * 0.07);
          active = true;
        }
      }

      if (previewDisc.visible) {
        previewDisc.position.y = 3.92 + Math.sin(elapsed * 5) * 0.07;
        active = true;
      }

      studio.render(camera);
      return active;
    });

    requestRenderRef.current = controller.requestRender;

    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const boardPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.28);
    const hitPt = new THREE.Vector3();

    const colFromPointer = (clientX: number, clientY: number): number | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
      if (!raycaster.ray.intersectPlane(boardPlane, hitPt)) return null;
      const col = Math.round(hitPt.x / COL_STEP + 3);
      if (col < 0 || col >= COLS) return null;
      if (Math.abs(hitPt.x - colToX(col)) > COL_STEP * 0.55) return null;
      return col;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const col = colFromPointer(e.clientX, e.clientY);
      setHoverCol(col);
    };
    const onPointerLeave = () => setHoverCol(null);
    const onPointerClick = (e: MouseEvent) => {
      const col = colFromPointer(e.clientX, e.clientY);
      if (col !== null) {
        setHoverCol(null);
        handleDropRef.current(col);
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);
    renderer.domElement.addEventListener('click', onPointerClick);

    const updateSize = () => {
      studio.resize(mount.clientWidth, mount.clientHeight, camera);
      controller.requestRender();
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(mount);

    controller.requestRender();

    return () => {
      requestRenderRef.current = () => {};
      controller.dispose();
      ro.disconnect();
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('click', onPointerClick);
      studio.dispose();
    };
  }, []);

  const turnLabel =
    boardState.winner === 1
      ? 'You Connected Four'
      : boardState.winner === 2
      ? 'Bot Connected Four'
      : boardState.isDraw
      ? 'Draw Match'
      : botThinking
      ? 'Bot Thinking...'
      : 'Your Turn (Ivory)';

  return (
    <div className="w-full h-full bg-[#0D1016] flex flex-col items-center justify-center pt-16 pb-4 px-3 sm:p-6 overflow-y-auto touch-manipulation">
      <div className="w-full max-w-[560px] mb-3 sm:mb-4 bg-[#151A23] border border-white/15 rounded-xl px-3.5 py-2.5 sm:px-4 sm:py-3 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
        <div className="flex items-center gap-3">
          <span
            className={`w-3.5 h-3.5 rounded-full border ${
              boardState.currentTurn === 1 ? 'bg-[#F8FAFC] border-white' : 'bg-amber-500 border-amber-300'
            }`}
            aria-hidden="true"
          />
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Match State</div>
            <div data-testid="fourline-turn" className="text-sm font-semibold text-white">
              {turnLabel}
            </div>
          </div>
        </div>

        <div role="tablist" aria-label="Bot difficulty" className="flex items-center gap-1 p-1 bg-[#0E1219] border border-white/10 rounded-lg">
          {DIFFICULTIES.map((d) => {
            const active = difficulty === d.id;
            return (
              <button
                key={d.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setDifficulty(d.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer touch-manipulation ${
                  active ? 'bg-amber-500 text-[#0E1117] font-semibold' : 'text-slate-300 hover:text-white'
                }`}
              >
                {d.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="w-full max-w-[560px] grid grid-cols-7 gap-1.5 sm:gap-2 px-2 sm:px-3 mb-2">
        {Array.from({ length: COLS }, (_, c) => {
          const valid = getAvailableRow(boardState.board, c) !== -1 && boardState.winner === 0 && !botThinking;
          return (
            <button
              key={c}
              type="button"
              disabled={!valid}
              aria-label={`Drop disc in column ${c + 1}`}
              onPointerEnter={(e) => {
                if (e.pointerType === 'mouse') setHoverCol(c);
              }}
              onPointerLeave={() => setHoverCol(null)}
              onClick={() => {
                setHoverCol(null);
                handlePlayerDrop(c);
              }}
              className={`h-10 sm:h-9 rounded-lg font-mono text-xs font-semibold transition-colors cursor-pointer touch-manipulation border ${
                valid
                  ? hoverCol === c
                    ? 'bg-amber-500 text-[#0A0D13] border-amber-300'
                    : 'bg-[#171D28] text-slate-300 hover:text-white border-white/10'
                  : 'bg-[#11141C] text-slate-600 border-white/5 cursor-not-allowed'
              }`}
            >
              {c + 1}
            </button>
          );
        })}
      </div>

      <div
        data-testid="fourline-board"
        className="w-full max-w-[560px] aspect-[560/455] rounded-2xl overflow-hidden border border-white/10 bg-[#0D1016] shadow-2xl cursor-pointer"
      >
        <div ref={mountRef} className="w-full h-full" />
      </div>

      <div className="mt-3.5 flex items-center gap-6 text-xs text-slate-400">
        <span className="inline-flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-[#F8FAFC] inline-block" aria-hidden="true" />
          You (Ivory)
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-amber-500 inline-block" aria-hidden="true" />
          Bot (Amber)
        </span>
        <span className="font-mono tabular-nums">Moves: {boardState.moves}</span>
      </div>
    </div>
  );
}
