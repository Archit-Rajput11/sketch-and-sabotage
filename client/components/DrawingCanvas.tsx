'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BRUSH_SIZE_MAP,
  BrushSizeKey,
  BrushStyle,
  CANVAS_PAPER_COLOR,
  CanvasAction,
  FillAction,
  NormalizedPoint,
  STROKE_BATCH_INTERVAL_MS,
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

export interface ReplayConfig {
  actions: CanvasAction[];
  roundDurationMs: number;
  startedAt: number;
}

interface DrawingCanvasProps {
  actions: CanvasAction[];
  remoteActiveStrokes?: StrokeAction[];
  activeTool: ToolType;
  activeColor: string;
  brushSize: BrushSizeKey;
  brushStyle?: BrushStyle;
  readOnly?: boolean;
  roomCode?: string;
  replayConfig?: ReplayConfig | null;
  onCommitAction: (action: CanvasAction) => void;
  onStrokeBatch?: (batch: StrokeBatchPayload) => void;
}

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export default function DrawingCanvas({
  actions,
  remoteActiveStrokes = [],
  activeTool,
  activeColor,
  brushSize,
  brushStyle = 'solid',
  readOnly = false,
  roomCode = '',
  replayConfig = null,
  onCommitAction,
  onStrokeBatch,
}: DrawingCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const baseCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const activeStrokeRef = useRef<StrokeAction | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const pendingPointsRef = useRef<NormalizedPoint[]>([]);
  const batchStartedRef = useRef<boolean>(false);
  const batchTimerRef = useRef<number | null>(null);

  const replayBaseCountRef = useRef<number>(-1);
  const [logicalSize, setLogicalSize] = useState<number>(0);
  const dprRef = useRef<number>(1);

  const canPointerDraw = !readOnly && !replayConfig;

  // Measure 1:1 canvas & keep HiDPI display and base canvases synchronized
  useEffect(() => {
    const canvasEl = canvasRef.current;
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

  // Replay committed actions onto baseCanvas
  useEffect(() => {
    if (replayConfig) return;
    const baseCanvas = baseCanvasRef.current;
    if (!baseCanvas || logicalSize <= 0) return;

    const baseCtx = baseCanvas.getContext('2d', { willReadFrequently: true });
    if (!baseCtx) return;

    replayCanvasActions(baseCtx, actions, logicalSize, dprRef.current);
  }, [actions, logicalSize, replayConfig]);

  // Composite display canvas (baseCanvas + remote live strokes + active stroke)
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

    ctx.restore();
  }, [logicalSize, remoteActiveStrokes, replayConfig]);

  useEffect(() => {
    if (!replayConfig) {
      renderComposite();
    }
  }, [renderComposite, replayConfig]);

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

  // Clear batch timer on unmount
  useEffect(() => {
    return () => {
      if (batchTimerRef.current !== null) {
        window.clearTimeout(batchTimerRef.current);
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
          createdAt: stroke.createdAt,
          points: pointsToSend,
          isStart,
          isEnd,
        });
      }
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

  const appendPointToActiveStroke = useCallback((pt: NormalizedPoint) => {
    const active = activeStrokeRef.current;
    if (!active) return false;
    const lastPt = active.points[active.points.length - 1];
    if (lastPt && distanceBetweenPoints(lastPt, pt) < 0.001) {
      return false;
    }
    active.points.push(pt);
    pendingPointsRef.current.push(pt);
    return true;
  }, []);

  const toNormalizedPoint = useCallback(
    (clientX: number, clientY: number): NormalizedPoint => {
      const canvas = canvasRef.current;
      if (!canvas) return { x: 0.5, y: 0.5 };

      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return { x: 0.5, y: 0.5 };

      const nx = (clientX - rect.left) / rect.width;
      const ny = (clientY - rect.top) / rect.height;

      return {
        x: clamp01(nx),
        y: clamp01(ny),
      };
    },
    []
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canPointerDraw) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    e.preventDefault();
    const point = toNormalizedPoint(e.clientX, e.clientY);

    if (activeTool === 'fill') {
      const fillAction: FillAction = {
        id: createId(),
        type: 'fill',
        point,
        color: activeColor,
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
      tool: activeTool === 'eraser' ? 'eraser' : 'brush',
      color: activeColor,
      sizeKey: brushSize,
      normalizedSize: BRUSH_SIZE_MAP[brushSize],
      brushStyle: activeTool === 'eraser' ? 'solid' : brushStyle,
      points: [point],
      createdAt,
    };

    activeStrokeRef.current = newStroke;
    pendingPointsRef.current = [point];
    batchStartedRef.current = false;
    scheduleStrokeBatch();
    renderComposite();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canPointerDraw) return;
    if (
      activePointerIdRef.current !== e.pointerId ||
      !activeStrokeRef.current
    ) {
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

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore if pointer capture already released
    }

    flushStrokeBatch(true);

    const completed = activeStrokeRef.current;
    activeStrokeRef.current = null;
    activePointerIdRef.current = null;

    if (completed.points.length > 0) {
      onCommitAction(completed);
    }
  };

  return (
    <div className="relative flex h-full w-full items-center justify-center [container-type:size]">
      <div className="relative h-[min(100cqw,100cqh)] w-[min(100cqw,100cqh)] rounded-2xl border-[3px] border-[#18181B] bg-[#F4EFE6] p-1.5 shadow-[6px_6px_0px_#18181B]">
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

        {/* Replay comic-ink badge */}
        {replayConfig && (
          <div className="pointer-events-none absolute top-3 right-3 left-3 z-40 flex flex-wrap gap-1.5">
            <span className="rounded-lg border-2 border-[#18181B] bg-[#FACC15] px-2.5 py-0.5 font-display text-[11px] font-bold tracking-wide text-[#18181B] uppercase shadow-[2px_2px_0px_#18181B]">
              5× Speed Replay
            </span>
          </div>
        )}

        <div className="relative h-full w-full overflow-hidden rounded-xl border-2 border-[#18181B] bg-white">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishStroke}
            onPointerCancel={finishStroke}
            className={`block h-full w-full touch-none select-none ${
              !canPointerDraw
                ? 'cursor-default'
                : activeTool === 'fill'
                  ? 'cursor-cell'
                  : 'cursor-crosshair'
            }`}
          />
        </div>
      </div>
    </div>
  );
}
