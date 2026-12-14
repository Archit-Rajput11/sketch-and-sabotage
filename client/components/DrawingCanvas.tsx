'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bug,
  Grid2x2,
  PenTool,
  RotateCcw,
  Snowflake,
  Timer,
} from 'lucide-react';
import {
  BRUSH_SIZE_MAP,
  BrushSizeKey,
  BrushStyle,
  CANVAS_PAPER_COLOR,
  CanvasAction,
  FillAction,
  HIJACK_PEN_COLOR,
  NormalizedPoint,
  RoombaState,
  STROKE_BATCH_INTERVAL_MS,
  SabotageTimers,
  StrokeAction,
  StrokeBatchPayload,
  ToolType,
} from '@/types/drawing';
import {
  clamp01,
  distanceBetweenPoints,
  drawSmoothStroke,
  replayCanvasActions,
} from '@/lib/canvasEngine';
import {
  ROOMBA_INITIAL_VX,
  ROOMBA_INITIAL_VY,
  ROOMBA_RADIUS,
  stepRoombaSimulation,
} from '@/lib/roombaMath';

export interface ReplayConfig {
  actions: CanvasAction[];
  roundDurationMs: number;
  startedAt: number;
}

interface DrawingCanvasProps {
  actions: CanvasAction[];
  ghostActions: CanvasAction[];
  remoteActiveStrokes?: StrokeAction[];
  activeTool: ToolType;
  activeColor: string;
  brushSize: BrushSizeKey;
  brushStyle?: BrushStyle;
  sabotageTimers: SabotageTimers;
  now: number;
  readOnly?: boolean;
  isDrawer?: boolean;
  isBotDrawer?: boolean;
  currentPlayerId?: string;
  hijackedById?: string | null;
  hijackedByName?: string | null;
  roombaState?: RoombaState | null;
  roomCode?: string;
  replayConfig?: ReplayConfig | null;
  onCommitAction: (action: CanvasAction) => void;
  onStrokeBatch?: (batch: StrokeBatchPayload) => void;
  onPruneExpiredGhosts: (cutoffMs: number) => void;
  onSquashRoomba?: () => void;
}

interface LocalRoombaRuntime {
  id: string;
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  radius: number;
  squashFlashUntil: number;
}

const FRAME_STEP_MS = 1000 / 60;

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function mirrorPointVariants(
  pt: NormalizedPoint
): [NormalizedPoint, NormalizedPoint, NormalizedPoint] {
  return [
    { x: clamp01(1 - pt.x), y: pt.y },
    { x: pt.x, y: clamp01(1 - pt.y) },
    { x: clamp01(1 - pt.x), y: clamp01(1 - pt.y) },
  ];
}

function drawRoombaSprite(
  ctx: CanvasRenderingContext2D,
  r: LocalRoombaRuntime,
  logicalSize: number
): void {
  const cx = r.x * logicalSize;
  const cy = r.y * logicalSize;
  const pxRadius = Math.max(16, r.radius * logicalSize);
  const angle = Math.atan2(r.vy, r.vx);

  ctx.save();

  // Impact flash ring right after being clicked
  if (performance.now() < r.squashFlashUntil) {
    ctx.beginPath();
    ctx.arc(cx, cy, pxRadius * 1.45, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(250, 204, 21, 0.45)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#EF4444';
    ctx.stroke();
  }

  // Roomba rotated chassis
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);

  // Hard offset comic shadow
  ctx.beginPath();
  ctx.arc(2, 3, pxRadius, 0, Math.PI * 2);
  ctx.fillStyle = '#18181B';
  ctx.fill();

  // Main cyan Roomba shell
  ctx.beginPath();
  ctx.arc(0, 0, pxRadius, 0, Math.PI * 2);
  ctx.fillStyle = '#06B6D4';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#18181B';
  ctx.stroke();

  // Inner yellow bug carapace
  ctx.beginPath();
  ctx.arc(-pxRadius * 0.08, 0, pxRadius * 0.62, 0, Math.PI * 2);
  ctx.fillStyle = '#FEF08A';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#18181B';
  ctx.stroke();

  // Wing split line & cute angry eyes pointing forward
  ctx.beginPath();
  ctx.moveTo(-pxRadius * 0.7, 0);
  ctx.lineTo(pxRadius * 0.35, 0);
  ctx.stroke();

  ctx.fillStyle = '#18181B';
  ctx.beginPath();
  ctx.arc(pxRadius * 0.45, -pxRadius * 0.28, Math.max(2, pxRadius * 0.14), 0, Math.PI * 2);
  ctx.arc(pxRadius * 0.45, pxRadius * 0.28, Math.max(2, pxRadius * 0.14), 0, Math.PI * 2);
  ctx.fill();

  // Antennae
  ctx.beginPath();
  ctx.moveTo(pxRadius * 0.75, -pxRadius * 0.25);
  ctx.lineTo(pxRadius * 1.15, -pxRadius * 0.48);
  ctx.moveTo(pxRadius * 0.75, pxRadius * 0.25);
  ctx.lineTo(pxRadius * 1.15, pxRadius * 0.48);
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.restore();

  // Unrotated crisp HP badge
  const badgeY = cy - pxRadius - 10;
  const badgeW = 40;
  const badgeH = 18;
  ctx.fillStyle = r.hp === 1 ? '#EF4444' : '#FACC15';
  ctx.strokeStyle = '#18181B';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(cx - badgeW / 2, badgeY - badgeH / 2, badgeW, badgeH, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = r.hp === 1 ? '#FFFFFF' : '#18181B';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${r.hp} HP`, cx, badgeY + 0.5);

  ctx.restore();
}

export default function DrawingCanvas({
  actions,
  remoteActiveStrokes = [],
  activeTool,
  activeColor,
  brushSize,
  brushStyle = 'solid',
  sabotageTimers,
  now,
  readOnly = false,
  isDrawer = true,
  isBotDrawer = false,
  currentPlayerId = '',
  hijackedById = null,
  hijackedByName = null,
  roombaState = null,
  roomCode = '',
  replayConfig = null,
  onCommitAction,
  onStrokeBatch,
  onSquashRoomba,
}: DrawingCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const baseCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const activeStrokeRef = useRef<StrokeAction | null>(null);
  const mirrorStrokesRef = useRef<StrokeAction[]>([]);
  const activePointerIdRef = useRef<number | null>(null);
  const pendingPointsRef = useRef<NormalizedPoint[]>([]);
  const pendingMirrorPointsRef = useRef<NormalizedPoint[][]>([[], [], []]);
  const batchStartedRef = useRef<boolean>(false);
  const batchTimerRef = useRef<number | null>(null);

  // Persistent Slippery Ice physics state
  const icePhysicsRef = useRef<{
    posX: number;
    posY: number;
    velX: number;
    velY: number;
    targetX: number;
    targetY: number;
  }>({
    posX: 0.5,
    posY: 0.5,
    velX: 0,
    velY: 0,
    targetX: 0.5,
    targetY: 0.5,
  });
  const iceRafRef = useRef<number>(0);

  // Persistent Roomba runtime state + recorded erase path
  const roombaRef = useRef<LocalRoombaRuntime>({
    id: '',
    active: false,
    x: 0.5,
    y: 0.5,
    vx: ROOMBA_INITIAL_VX,
    vy: ROOMBA_INITIAL_VY,
    hp: 3,
    radius: ROOMBA_RADIUS,
    squashFlashUntil: 0,
  });
  const roombaErasePointsRef = useRef<NormalizedPoint[]>([]);
  const serverDeltaRef = useRef<number>(0);

  const replayBaseCountRef = useRef<number>(-1);
  const [logicalSize, setLogicalSize] = useState<number>(0);
  const dprRef = useRef<number>(1);
  const [roombaHpUi, setRoombaHpUi] = useState<number>(3);

  const isHijackActive = sabotageTimers.hijackPen > now && Boolean(hijackedById);
  const isHijacker =
    isHijackActive && Boolean(currentPlayerId && hijackedById === currentPlayerId);
  const isHijackedLockedOut = isHijackActive && isDrawer && !isHijacker;
  const canPointerDraw = (!readOnly && !isHijackedLockedOut) || isHijacker;

  const isRoombaActive = Boolean(
    roombaState?.active && sabotageTimers.inkRoomba > now
  );
  const isSlipperyIce = sabotageTimers.slipperyIce > now;
  const isKaleidoscope = sabotageTimers.kaleidoscope > now;
  const isFlipWorld = sabotageTimers.flipWorld > now;
  const isRushHour = sabotageTimers.rush_hour > now;

  // Fresh refs for RAF loops & pointer handlers
  const isSlipperyIceActiveRef = useRef(false);
  const isDrawerRef = useRef(isDrawer);
  const logicalSizeRef = useRef(0);

  useEffect(() => {
    isSlipperyIceActiveRef.current = isSlipperyIce && isDrawer && !isHijacker;
  }, [isDrawer, isHijacker, isSlipperyIce]);

  useEffect(() => {
    isDrawerRef.current = isDrawer;
  }, [isDrawer]);

  useEffect(() => {
    logicalSizeRef.current = logicalSize;
  }, [logicalSize]);

  // Flip World rotates Drawer's canvas, AND rotates for all Guessers when a Bot is drawing
  const shouldFlipView = isFlipWorld && (isDrawer || isBotDrawer);

  const effectiveTool: ToolType = isHijacker ? 'brush' : activeTool;
  const effectiveColor = isHijacker ? HIJACK_PEN_COLOR : activeColor;
  const effectiveSizeKey: BrushSizeKey = isHijacker ? 'M' : brushSize;
  const effectiveBrushStyle: BrushStyle = isHijacker ? 'solid' : brushStyle;

  useEffect(() => {
    if (now > 0) {
      serverDeltaRef.current = now - Date.now();
    }
  }, [now]);

  // Measure 1:1 canvas & keep HiDPI main, base, and top overlay canvases synchronized
  useEffect(() => {
    const canvasEl = canvasRef.current;
    const overlayEl = overlayCanvasRef.current;
    if (!canvasEl) return;

    const updateSize = () => {
      const rect = canvasEl.getBoundingClientRect();
      const size = Math.max(0, Math.floor(Math.min(rect.width, rect.height)));
      if (size <= 0) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      dprRef.current = dpr;

      const backingSize = Math.round(size * dpr);
      if (canvasEl.width !== backingSize || canvasEl.height !== backingSize) {
        canvasEl.width = backingSize;
        canvasEl.height = backingSize;
      }

      if (
        overlayEl &&
        (overlayEl.width !== backingSize || overlayEl.height !== backingSize)
      ) {
        overlayEl.width = backingSize;
        overlayEl.height = backingSize;
      }

      if (!baseCanvasRef.current) {
        baseCanvasRef.current = document.createElement('canvas');
      }
      if (
        baseCanvasRef.current.width !== backingSize ||
        baseCanvasRef.current.height !== backingSize
      ) {
        baseCanvasRef.current.width = backingSize;
        baseCanvasRef.current.height = backingSize;
      }

      replayBaseCountRef.current = -1;
      setLogicalSize(size);
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(canvasEl);
    window.addEventListener('resize', updateSize);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, []);

  // Draw top overlay canvas (Roomba sprite + Ice cursor puck)
  const renderOverlay = useCallback(() => {
    const overlay = overlayCanvasRef.current;
    const size = logicalSizeRef.current;
    if (!overlay || size <= 0) return;
    const oCtx = overlay.getContext('2d');
    if (!oCtx) return;

    const dpr = dprRef.current;
    oCtx.save();
    oCtx.setTransform(1, 0, 0, 1, 0, 0);
    oCtx.clearRect(0, 0, overlay.width, overlay.height);
    oCtx.restore();

    if (replayConfig) return;

    oCtx.save();
    oCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Slippery Ice cursor indicator while sliding
    if (isSlipperyIceActiveRef.current && activeStrokeRef.current) {
      const p = icePhysicsRef.current;
      const sx = p.posX * size;
      const sy = p.posY * size;
      const tx = p.targetX * size;
      const ty = p.targetY * size;

      oCtx.save();
      oCtx.setLineDash([4, 4]);
      oCtx.strokeStyle = 'rgba(14, 165, 233, 0.7)';
      oCtx.lineWidth = 2;
      oCtx.beginPath();
      oCtx.moveTo(tx, ty);
      oCtx.lineTo(sx, sy);
      oCtx.stroke();

      oCtx.setLineDash([]);
      oCtx.beginPath();
      oCtx.arc(sx, sy, 8, 0, Math.PI * 2);
      oCtx.fillStyle = 'rgba(56, 189, 248, 0.35)';
      oCtx.fill();
      oCtx.strokeStyle = '#0284C7';
      oCtx.lineWidth = 2;
      ctxRing: {
        oCtx.stroke();
        break ctxRing;
      }
      oCtx.restore();
    }

    if (roombaRef.current.active) {
      drawRoombaSprite(oCtx, roombaRef.current, size);
    }

    oCtx.restore();
  }, [replayConfig]);

  // Replay committed permanent actions onto baseCanvas (and re-apply active Roomba erase trail so erased ink never flickers back)
  useEffect(() => {
    if (replayConfig) return;
    const baseCanvas = baseCanvasRef.current;
    if (!baseCanvas || logicalSize <= 0) return;

    const baseCtx = baseCanvas.getContext('2d', { willReadFrequently: true });
    if (!baseCtx) return;

    replayCanvasActions(baseCtx, actions, logicalSize, dprRef.current);

    if (roombaRef.current.active && roombaErasePointsRef.current.length > 0) {
      baseCtx.save();
      baseCtx.setTransform(dprRef.current, 0, 0, dprRef.current, 0, 0);
      baseCtx.globalCompositeOperation = 'source-over';
      baseCtx.fillStyle = '#FFFFFF';
      const rPx = roombaRef.current.radius * logicalSize;
      for (const pt of roombaErasePointsRef.current) {
        baseCtx.beginPath();
        baseCtx.arc(pt.x * logicalSize, pt.y * logicalSize, rPx, 0, Math.PI * 2);
        baseCtx.fill();
      }
      baseCtx.restore();
    }
  }, [actions, logicalSize, replayConfig]);

  // Composite display canvas (baseCanvas + remote live strokes + active stroke + mirror clones)
  const renderComposite = useCallback(() => {
    if (replayConfig) return;
    const displayCanvas = canvasRef.current;
    const baseCanvas = baseCanvasRef.current;
    if (!displayCanvas || !baseCanvas || logicalSize <= 0) return;

    const ctx = displayCanvas.getContext('2d');
    if (!ctx) return;

    const dpr = dprRef.current;
    const backingSize = displayCanvas.width;

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = CANVAS_PAPER_COLOR;
    ctx.fillRect(0, 0, backingSize, backingSize);
    ctx.drawImage(baseCanvas, 0, 0);
    ctx.restore();

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    for (const remoteStroke of remoteActiveStrokes) {
      drawSmoothStroke(ctx, remoteStroke, logicalSize, 1);
    }

    if (activeStrokeRef.current) {
      drawSmoothStroke(ctx, activeStrokeRef.current, logicalSize, 1);
    }
    for (const mirrorStroke of mirrorStrokesRef.current) {
      drawSmoothStroke(ctx, mirrorStroke, logicalSize, 1);
    }

    ctx.restore();
  }, [logicalSize, remoteActiveStrokes, replayConfig]);

  useEffect(() => {
    if (!replayConfig) {
      renderComposite();
    }
  }, [renderComposite, replayConfig]);

  // Sync Roomba HP changes in place without restarting RAF position
  const roombaSquashes = roombaState?.squashes ?? 0;
  const roombaMaxSquashes = roombaState?.maxSquashes ?? 3;
  useEffect(() => {
    if (roombaState?.active && roombaRef.current.id === roombaState.id) {
      const nextHp = Math.max(0, roombaMaxSquashes - roombaSquashes);
      roombaRef.current.hp = nextHp;
      setRoombaHpUi(nextHp);
    }
  }, [roombaMaxSquashes, roombaSquashes, roombaState?.active, roombaState?.id]);

  // Dedicated Ink Roomba RAF loop: moves, bounces, physically erases main & base canvases, renders overlay sprite
  const roombaId = roombaState?.id ?? '';
  const roombaStartedAt = roombaState?.startedAt ?? 0;
  const roombaVx = roombaState?.vx ?? ROOMBA_INITIAL_VX;
  const roombaVy = roombaState?.vy ?? ROOMBA_INITIAL_VY;
  const roombaRadius = roombaState?.radius ?? ROOMBA_RADIUS;

  useEffect(() => {
    if (!isRoombaActive || !roombaId || replayConfig) {
      roombaRef.current.active = false;
      roombaErasePointsRef.current = [];
      renderOverlay();
      return;
    }

    const estServerNow = Date.now() + serverDeltaRef.current;
    const elapsedMs = Math.max(0, estServerNow - roombaStartedAt);
    const initialSim =
      elapsedMs > 80
        ? stepRoombaSimulation(elapsedMs, roombaVx, roombaVy, roombaRadius)
        : {
            x: 0.5,
            y: 0.5,
            vx: roombaVx,
            vy: roombaVy,
            points: [{ x: 0.5, y: 0.5 }],
          };

    roombaRef.current = {
      id: roombaId,
      active: true,
      x: initialSim.x,
      y: initialSim.y,
      vx: initialSim.vx,
      vy: initialSim.vy,
      hp: Math.max(1, roombaMaxSquashes - roombaSquashes),
      radius: roombaRadius,
      squashFlashUntil: 0,
    };
    roombaErasePointsRef.current = [...initialSim.points];
    setRoombaHpUi(roombaRef.current.hp);

    // Apply any initial elapsed erase path onto baseCanvas (important for reconnectors)
    const sizeInit = logicalSizeRef.current;
    const baseInit = baseCanvasRef.current;
    if (sizeInit > 0 && baseInit && initialSim.points.length > 0) {
      const bCtx = baseInit.getContext('2d', { willReadFrequently: true });
      if (bCtx) {
        bCtx.save();
        bCtx.setTransform(dprRef.current, 0, 0, dprRef.current, 0, 0);
        bCtx.globalCompositeOperation = 'source-over';
        bCtx.fillStyle = '#FFFFFF';
        const rPx = roombaRadius * sizeInit;
        for (const pt of initialSim.points) {
          bCtx.beginPath();
          bCtx.arc(pt.x * sizeInit, pt.y * sizeInit, rPx, 0, Math.PI * 2);
          bCtx.fill();
        }
        bCtx.restore();
      }
    }

    let rafId = 0;
    let lastTime = performance.now();
    let accMs = 0;
    let frameParity = 0;

    const eraseAtPoint = (normX: number, normY: number, radius: number) => {
      const size = logicalSizeRef.current;
      const baseCanvas = baseCanvasRef.current;
      const displayCanvas = canvasRef.current;
      if (size <= 0) return;

      const rPx = radius * size;
      const cx = normX * size;
      const cy = normY * size;
      const dpr = dprRef.current;

      if (baseCanvas) {
        const bCtx = baseCanvas.getContext('2d', { willReadFrequently: true });
        if (bCtx) {
          bCtx.save();
          bCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
          bCtx.globalCompositeOperation = 'source-over';
          bCtx.fillStyle = '#FFFFFF';
          bCtx.beginPath();
          bCtx.arc(cx, cy, rPx, 0, Math.PI * 2);
          bCtx.fill();
          bCtx.restore();
        }
      }

      if (displayCanvas) {
        const dCtx = displayCanvas.getContext('2d');
        if (dCtx) {
          dCtx.save();
          dCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
          dCtx.globalCompositeOperation = 'source-over';
          dCtx.fillStyle = '#FFFFFF';
          dCtx.beginPath();
          dCtx.arc(cx, cy, rPx, 0, Math.PI * 2);
          dCtx.fill();
          dCtx.restore();
        }
      }
    };

    const tickRoomba = (frameTime: number) => {
      const r = roombaRef.current;
      if (!r.active) {
        renderOverlay();
        return;
      }

      const dt = Math.min(60, Math.max(0, frameTime - lastTime));
      lastTime = frameTime;
      accMs += dt;

      let stepped = false;
      while (accMs >= FRAME_STEP_MS) {
        accMs -= FRAME_STEP_MS;
        r.x += r.vx;
        r.y += r.vy;

        if (r.x <= r.radius) {
          r.x = r.radius;
          r.vx = Math.abs(r.vx);
        } else if (r.x >= 1 - r.radius) {
          r.x = 1 - r.radius;
          r.vx = -Math.abs(r.vx);
        }

        if (r.y <= r.radius) {
          r.y = r.radius;
          r.vy = Math.abs(r.vy);
        } else if (r.y >= 1 - r.radius) {
          r.y = 1 - r.radius;
          r.vy = -Math.abs(r.vy);
        }

        eraseAtPoint(r.x, r.y, r.radius);
        frameParity++;
        if (frameParity % 2 === 0) {
          roombaErasePointsRef.current.push({ x: r.x, y: r.y });
        }
        stepped = true;
      }

      if (stepped) {
        renderOverlay();
      }

      rafId = window.requestAnimationFrame(tickRoomba);
    };

    eraseAtPoint(roombaRef.current.x, roombaRef.current.y, roombaRadius);
    renderOverlay();
    rafId = window.requestAnimationFrame(tickRoomba);

    return () => {
      window.cancelAnimationFrame(rafId);
      roombaRef.current.active = false;
      roombaErasePointsRef.current = [];
      renderOverlay();
    };
    // Intentionally exclude squashes from deps so clicking Roomba 1/2 does NOT reset trajectory!
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRoombaActive, roombaId, roombaRadius, roombaStartedAt, roombaVx, roombaVy, replayConfig, renderOverlay]);

  // 5x-speed stroke replay loop during ROUND_END
  useEffect(() => {
    if (!replayConfig || logicalSize <= 0) return;
    const displayCanvas = canvasRef.current;
    const baseCanvas = baseCanvasRef.current;
    if (!displayCanvas || !baseCanvas) return;

    const replayActions = replayConfig.actions;
    const displayCtx = displayCanvas.getContext('2d');
    const baseCtx = baseCanvas.getContext('2d', { willReadFrequently: true });
    if (!displayCtx || !baseCtx) return;

    const dpr = dprRef.current;

    if (replayActions.length === 0) {
      replayCanvasActions(displayCtx, [], logicalSize, dpr);
      return;
    }

    const times = replayActions.map((a, i) => a.relativeTimeMs ?? i * 400);
    const minTime = times[0];
    const maxTime = times[times.length - 1];
    const rawSpan = Math.max(500, maxTime - minTime);
    const totalReplayMs = Math.min(6200, Math.max(1200, rawSpan / 5));
    const speedScale = rawSpan / totalReplayMs;

    const schedule = replayActions.map((action, idx) => {
      const startMs = (times[idx] - minTime) / speedScale;
      const durationMs =
        action.type === 'stroke'
          ? Math.min(420, Math.max(70, action.points.length * 5))
          : 40;
      return { action, startMs, durationMs };
    });

    replayBaseCountRef.current = -1;
    let rafId = 0;

    const drawReplayFrame = () => {
      const elapsed = Date.now() - replayConfig.startedAt;

      let completedCount = 0;
      for (let i = 0; i < schedule.length; i++) {
        if (elapsed >= schedule[i].startMs + schedule[i].durationMs) {
          completedCount = i + 1;
        } else {
          break;
        }
      }

      if (completedCount !== replayBaseCountRef.current) {
        replayBaseCountRef.current = completedCount;
        replayCanvasActions(
          baseCtx,
          replayActions.slice(0, completedCount),
          logicalSize,
          dpr
        );
      }

      displayCtx.save();
      displayCtx.setTransform(1, 0, 0, 1, 0, 0);
      displayCtx.fillStyle = CANVAS_PAPER_COLOR;
      displayCtx.fillRect(0, 0, displayCanvas.width, displayCanvas.height);
      displayCtx.drawImage(baseCanvas, 0, 0);
      displayCtx.restore();

      displayCtx.save();
      displayCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      for (let i = completedCount; i < schedule.length; i++) {
        const item = schedule[i];
        if (elapsed < item.startMs) break;

        const progress = Math.min(
          1,
          Math.max(0, (elapsed - item.startMs) / item.durationMs)
        );
        if (item.action.type === 'stroke') {
          const count = Math.max(
            1,
            Math.ceil(item.action.points.length * progress)
          );
          drawSmoothStroke(
            displayCtx,
            {
              ...item.action,
              points: item.action.points.slice(0, count),
            },
            logicalSize,
            1
          );
        }
      }

      displayCtx.restore();

      if (completedCount < schedule.length) {
        rafId = window.requestAnimationFrame(drawReplayFrame);
      }
    };

    rafId = window.requestAnimationFrame(drawReplayFrame);
    return () => window.cancelAnimationFrame(rafId);
  }, [logicalSize, replayConfig]);

  // Clear timers & loops on unmount
  useEffect(() => {
    return () => {
      if (batchTimerRef.current !== null) {
        window.clearTimeout(batchTimerRef.current);
      }
      if (iceRafRef.current) {
        window.cancelAnimationFrame(iceRafRef.current);
      }
    };
  }, []);

  const flushStrokeBatch = useCallback(
    (isEnd: boolean) => {
      if (batchTimerRef.current !== null) {
        window.clearTimeout(batchTimerRef.current);
        batchTimerRef.current = null;
      }

      const stroke = activeStrokeRef.current;
      if (!stroke || !onStrokeBatch) return;

      const pointsToSend = pendingPointsRef.current;
      if (pointsToSend.length === 0 && !isEnd) return;

      pendingPointsRef.current = [];
      const isStart = !batchStartedRef.current;
      batchStartedRef.current = true;

      if (pointsToSend.length > 0 || isEnd) {
        onStrokeBatch({
          roomCode,
          strokeId: stroke.id,
          tool: stroke.tool,
          color: stroke.color,
          sizeKey: stroke.sizeKey,
          normalizedSize: stroke.normalizedSize,
          brushStyle: stroke.brushStyle,
          isGhost: false,
          createdAt: stroke.createdAt,
          points: pointsToSend,
          isStart,
          isEnd,
        });
      }

      mirrorStrokesRef.current.forEach((mStroke, idx) => {
        const mPts = pendingMirrorPointsRef.current[idx] ?? [];
        pendingMirrorPointsRef.current[idx] = [];
        if (mPts.length > 0 || isEnd) {
          onStrokeBatch({
            roomCode,
            strokeId: mStroke.id,
            tool: mStroke.tool,
            color: mStroke.color,
            sizeKey: mStroke.sizeKey,
            normalizedSize: mStroke.normalizedSize,
            brushStyle: mStroke.brushStyle,
            isGhost: false,
            createdAt: mStroke.createdAt,
            points: mPts,
            isStart,
            isEnd,
          });
        }
      });
    },
    [onStrokeBatch, roomCode]
  );

  const scheduleStrokeBatch = useCallback(() => {
    if (!onStrokeBatch || batchTimerRef.current !== null) return;
    batchTimerRef.current = window.setTimeout(() => {
      batchTimerRef.current = null;
      flushStrokeBatch(false);
    }, STROKE_BATCH_INTERVAL_MS);
  }, [flushStrokeBatch, onStrokeBatch]);

  const stopIcePhysicsLoop = useCallback(() => {
    if (iceRafRef.current) {
      window.cancelAnimationFrame(iceRafRef.current);
      iceRafRef.current = 0;
    }
    renderOverlay();
  }, [renderOverlay]);

  const appendPointToActiveStroke = useCallback((pt: NormalizedPoint) => {
    const active = activeStrokeRef.current;
    if (!active) return false;
    const lastPt = active.points[active.points.length - 1];
    if (lastPt && distanceBetweenPoints(lastPt, pt) < 0.001) {
      return false;
    }

    active.points.push(pt);
    pendingPointsRef.current.push(pt);

    if (mirrorStrokesRef.current.length === 3) {
      const variants = mirrorPointVariants(pt);
      variants.forEach((vPt, idx) => {
        mirrorStrokesRef.current[idx].points.push(vPt);
        pendingMirrorPointsRef.current[idx].push(vPt);
      });
    }

    return true;
  }, []);

  const startIcePhysicsLoop = useCallback(() => {
    if (iceRafRef.current) return;
    let lastIceTime = performance.now();
    let accIceMs = 0;

    const stepIce = (frameTime: number) => {
      if (!activeStrokeRef.current || !isSlipperyIceActiveRef.current) {
        iceRafRef.current = 0;
        renderOverlay();
        return;
      }

      const dt = Math.min(60, Math.max(0, frameTime - lastIceTime));
      lastIceTime = frameTime;
      accIceMs += dt;

      let moved = false;
      const p = icePhysicsRef.current;
      while (accIceMs >= FRAME_STEP_MS) {
        accIceMs -= FRAME_STEP_MS;
        p.velX = p.velX * 0.88 + (p.targetX - p.posX) * 0.045;
        p.velY = p.velY * 0.88 + (p.targetY - p.posY) * 0.045;
        p.posX = clamp01(p.posX + p.velX);
        p.posY = clamp01(p.posY + p.velY);

        if (appendPointToActiveStroke({ x: p.posX, y: p.posY })) {
          moved = true;
        }
      }

      if (moved) {
        scheduleStrokeBatch();
        renderComposite();
      }
      renderOverlay();

      iceRafRef.current = window.requestAnimationFrame(stepIce);
    };

    iceRafRef.current = window.requestAnimationFrame(stepIce);
  }, [appendPointToActiveStroke, renderComposite, renderOverlay, scheduleStrokeBatch]);

  // Cancel active stroke cleanly if Drawer gets Hijacked mid-stroke
  useEffect(() => {
    if (!isHijackedLockedOut || !activeStrokeRef.current) return;
    stopIcePhysicsLoop();
    flushStrokeBatch(true);
    const completed = activeStrokeRef.current;
    const mirrors = mirrorStrokesRef.current;
    activeStrokeRef.current = null;
    mirrorStrokesRef.current = [];
    activePointerIdRef.current = null;
    if (completed.points.length > 0) {
      onCommitAction(completed);
      for (const m of mirrors) {
        if (m.points.length > 0) onCommitAction(m);
      }
    }
  }, [flushStrokeBatch, isHijackedLockedOut, onCommitAction, stopIcePhysicsLoop]);

  const toNormalizedPoint = useCallback(
    (clientX: number, clientY: number): NormalizedPoint => {
      const canvas = canvasRef.current;
      if (!canvas) return { x: 0.5, y: 0.5 };

      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return { x: 0.5, y: 0.5 };

      let nx = (clientX - rect.left) / rect.width;
      let ny = (clientY - rect.top) / rect.height;

      if (shouldFlipView) {
        nx = 1 - nx;
        ny = 1 - ny;
      }

      return {
        x: clamp01(nx),
        y: clamp01(ny),
      };
    },
    [shouldFlipView]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (replayConfig) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    const point = toNormalizedPoint(e.clientX, e.clientY);

    // Priority 1: Check Ink Roomba click-to-squash hitbox (radius * 1.4) before drawing!
    if (roombaRef.current.active && isDrawerRef.current) {
      const r = roombaRef.current;
      const dist = Math.hypot(point.x - r.x, point.y - r.y);
      if (dist <= r.radius * 1.4) {
        e.preventDefault();
        r.hp = Math.max(0, r.hp - 1);
        r.squashFlashUntil = performance.now() + 180;
        setRoombaHpUi(r.hp);
        if (r.hp <= 0) {
          r.active = false;
        }
        renderOverlay();
        onSquashRoomba?.();
        return;
      }
    }

    if (!canPointerDraw) return;
    e.preventDefault();

    if (effectiveTool === 'fill') {
      const fillAction: FillAction = {
        id: createId(),
        type: 'fill',
        point,
        color: effectiveColor,
        isGhost: false,
        createdAt: Date.now(),
      };
      onCommitAction(fillAction);
      return;
    }

    activePointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);

    const strokeId = createId();
    const createdAt = Date.now();
    const newStroke: StrokeAction = {
      id: strokeId,
      type: 'stroke',
      tool: effectiveTool === 'eraser' ? 'eraser' : 'brush',
      color: effectiveColor,
      sizeKey: effectiveSizeKey,
      normalizedSize: BRUSH_SIZE_MAP[effectiveSizeKey],
      brushStyle: effectiveTool === 'eraser' ? 'solid' : effectiveBrushStyle,
      points: [point],
      isGhost: false,
      createdAt,
    };

    activeStrokeRef.current = newStroke;
    pendingPointsRef.current = [point];

    // Snap Slippery Ice physics state on pointer down
    icePhysicsRef.current = {
      posX: point.x,
      posY: point.y,
      targetX: point.x,
      targetY: point.y,
      velX: 0,
      velY: 0,
    };

    if (isKaleidoscope && !isHijacker) {
      const variants = mirrorPointVariants(point);
      const suffixes = ['mx', 'my', 'mxy'];
      mirrorStrokesRef.current = variants.map((vPt, idx) => ({
        ...newStroke,
        id: `${strokeId}-${suffixes[idx]}`,
        points: [vPt],
      }));
      pendingMirrorPointsRef.current = variants.map((vPt) => [vPt]);
    } else {
      mirrorStrokesRef.current = [];
      pendingMirrorPointsRef.current = [[], [], []];
    }

    batchStartedRef.current = false;
    scheduleStrokeBatch();
    renderComposite();

    stopIcePhysicsLoop();
    if (isSlipperyIceActiveRef.current) {
      startIcePhysicsLoop();
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canPointerDraw || replayConfig) return;
    if (
      activePointerIdRef.current !== e.pointerId ||
      !activeStrokeRef.current
    ) {
      return;
    }

    if (isSlipperyIceActiveRef.current) {
      const targetPt = toNormalizedPoint(e.clientX, e.clientY);
      icePhysicsRef.current.targetX = targetPt.x;
      icePhysicsRef.current.targetY = targetPt.y;
      if (!iceRafRef.current) {
        icePhysicsRef.current.posX = targetPt.x;
        icePhysicsRef.current.posY = targetPt.y;
        icePhysicsRef.current.velX = 0;
        icePhysicsRef.current.velY = 0;
        startIcePhysicsLoop();
      }
      return;
    }

    const nativeEvt = e.nativeEvent as PointerEvent;
    const coalesced =
      typeof nativeEvt.getCoalescedEvents === 'function'
        ? nativeEvt.getCoalescedEvents()
        : [nativeEvt];
    const eventsToProcess = coalesced.length > 0 ? coalesced : [nativeEvt];

    let added = false;
    for (const evt of eventsToProcess) {
      const nextPt = toNormalizedPoint(evt.clientX, evt.clientY);
      if (appendPointToActiveStroke(nextPt)) {
        added = true;
      }
    }

    if (added) {
      scheduleStrokeBatch();
      renderComposite();
    }
  };

  const finishStroke = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (
      activePointerIdRef.current !== e.pointerId ||
      !activeStrokeRef.current
    ) {
      return;
    }

    stopIcePhysicsLoop();

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore if pointer capture already released
    }

    flushStrokeBatch(true);

    const completed = activeStrokeRef.current;
    const mirrors = mirrorStrokesRef.current;
    activeStrokeRef.current = null;
    mirrorStrokesRef.current = [];
    activePointerIdRef.current = null;

    if (completed.points.length > 0) {
      onCommitAction(completed);
      for (const m of mirrors) {
        if (m.points.length > 0) {
          onCommitAction(m);
        }
      }
    }
  };

  return (
    <div className="relative flex h-full w-full items-center justify-center [container-type:size]">
      <div
        className={`relative h-[min(100cqw,100cqh)] w-[min(100cqw,100cqh)] rounded-2xl border-[3px] p-1.5 shadow-[6px_6px_0px_#18181B] transition-all ${
          !replayConfig && isFlipWorld
            ? 'border-[#8B5CF6] bg-[#EDE9FE] ring-4 ring-[#8B5CF6]/55'
            : !replayConfig && isHijackActive
              ? 'border-[#FF1E8A] bg-[#FCE7F3]'
              : !replayConfig && isSlipperyIce
                ? 'border-[#0EA5E9] bg-[#E0F2FE]'
                : 'border-[#18181B] bg-[#F4EFE6]'
        }`}
      >
        {/* Sketchbook binder clip & corner tape accents */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-2.5 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 rounded-md border-2 border-[#18181B] bg-zinc-300 px-3 py-0.5 shadow-[2px_2px_0px_#18181B]"
        >
          <span className="h-1.5 w-8 rounded-full border border-[#18181B] bg-zinc-100" />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-1.5 -left-1.5 z-40 h-4 w-8 -rotate-35 rounded-[2px] border-[1.5px] border-[#18181B] bg-[#FDE68A]/90"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-1.5 -right-1.5 z-40 h-4 w-8 rotate-35 rounded-[2px] border-[1.5px] border-[#18181B] bg-[#FDE68A]/90"
        />

        {/* Active sabotage / replay comic-ink sticker badges */}
        {(replayConfig ||
          isHijackActive ||
          isRoombaActive ||
          isSlipperyIce ||
          isKaleidoscope ||
          isFlipWorld ||
          isRushHour) && (
          <div className="pointer-events-none absolute top-3 right-3 left-3 z-40 flex flex-wrap gap-1.5">
            {replayConfig && (
              <span className="rounded-lg border-2 border-[#18181B] bg-[#FACC15] px-2.5 py-0.5 font-display text-[11px] font-bold tracking-wide text-[#18181B] uppercase shadow-[2px_2px_0px_#18181B]">
                5× Speed Replay
              </span>
            )}
            {!replayConfig && isHijackActive && (
              <span className="inline-flex items-center gap-1 rounded-lg border-2 border-[#18181B] bg-[#FF1E8A] px-2.5 py-0.5 font-display text-[11px] font-bold tracking-wide text-white uppercase shadow-[2px_2px_0px_#18181B]">
                <PenTool className="h-3.5 w-3.5" />
                {isHijacker
                  ? 'YOU HIJACKED! DRAW IN PINK!'
                  : `HIJACKED BY ${hijackedByName || 'GUESSER'}!`}
              </span>
            )}
            {!replayConfig && isRoombaActive && (
              <span className="inline-flex items-center gap-1 rounded-lg border-2 border-[#18181B] bg-[#06B6D4] px-2.5 py-0.5 font-display text-[11px] font-bold tracking-wide text-[#18181B] uppercase shadow-[2px_2px_0px_#18181B]">
                <Bug className="h-3.5 w-3.5" />
                {isDrawer
                  ? `Tap Roomba (${roombaHpUi} HP)`
                  : 'Ink Roomba'}
              </span>
            )}
            {!replayConfig && isSlipperyIce && (
              <span className="inline-flex items-center gap-1 rounded-lg border-2 border-[#18181B] bg-[#0EA5E9] px-2.5 py-0.5 font-display text-[11px] font-bold tracking-wide text-white uppercase shadow-[2px_2px_0px_#18181B]">
                <Snowflake className="h-3.5 w-3.5" />
                Slippery Ice
              </span>
            )}
            {!replayConfig && isKaleidoscope && (
              <span className="inline-flex items-center gap-1 rounded-lg border-2 border-[#18181B] bg-[#F97316] px-2.5 py-0.5 font-display text-[11px] font-bold tracking-wide text-white uppercase shadow-[2px_2px_0px_#18181B]">
                <Grid2x2 className="h-3.5 w-3.5" />
                4-Way Mirror
              </span>
            )}
            {!replayConfig && isFlipWorld && (
              <span className="inline-flex items-center gap-1 rounded-lg border-2 border-[#18181B] bg-[#8B5CF6] px-2.5 py-0.5 font-display text-[11px] font-bold tracking-wide text-white uppercase shadow-[2px_2px_0px_#18181B]">
                <RotateCcw className="h-3.5 w-3.5" />
                FLIPPED 180°
              </span>
            )}
            {!replayConfig && isRushHour && (
              <span className="inline-flex items-center gap-1 rounded-lg border-2 border-[#18181B] bg-[#DC2626] px-2.5 py-0.5 font-display text-[11px] font-bold tracking-wide text-white uppercase shadow-[2px_2px_0px_#18181B]">
                <Timer className="h-3.5 w-3.5" />
                Rush Hour (-10s)
              </span>
            )}
          </div>
        )}

        {/* Rotatable inner surface */}
        <div
          style={{
            transform:
              shouldFlipView && !replayConfig ? 'rotate(180deg)' : 'rotate(0deg)',
            transition: 'transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1)',
          }}
          className="relative h-full w-full overflow-hidden rounded-xl border-2 border-[#18181B] bg-white"
        >
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishStroke}
            onPointerCancel={finishStroke}
            className={`block h-full w-full touch-none select-none ${
              !canPointerDraw || replayConfig
                ? 'cursor-default'
                : effectiveTool === 'fill'
                  ? 'cursor-cell'
                  : 'cursor-crosshair'
            }`}
          />

          {/* Subtle Kaleidoscope 4-way mirror guide axes */}
          {!replayConfig && isKaleidoscope && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20"
            >
              <div className="absolute top-0 bottom-0 left-1/2 w-0 border-l-2 border-dashed border-[#F97316]/35" />
              <div className="absolute right-0 left-0 top-1/2 h-0 border-t-2 border-dashed border-[#F97316]/35" />
            </div>
          )}

          {/* Top overlay canvas layer for Ink Roomba sprite (with HP badge) & Slippery Ice indicator */}
          <canvas
            ref={overlayCanvasRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-30 block h-full w-full"
          />
        </div>
      </div>
    </div>
  );
}
