'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Palette, Sparkles, Zap } from 'lucide-react';
import DrawingCanvas from '@/components/DrawingCanvas';
import DrawingToolbar from '@/components/DrawingToolbar';
import SabotageLab from '@/components/SabotageLab';
import {
  BrushSizeKey,
  COLOR_PALETTE,
  CanvasAction,
  GHOST_INK_FADE_MS,
  RoombaState,
  SABOTAGE_LIST,
  SabotageId,
  SabotageTimers,
  StandardSabotageId,
  ToolType,
} from '@/types/drawing';
import {
  ROOMBA_INITIAL_VX,
  ROOMBA_INITIAL_VY,
  ROOMBA_RADIUS,
  buildRoombaEraserStroke,
} from '@/lib/roombaMath';

const INITIAL_TIMERS: SabotageTimers = {
  hijackPen: 0,
  inkRoomba: 0,
  slipperyIce: 0,
  kaleidoscope: 0,
  flipWorld: 0,
  double_trouble: 0,
  freebie: 0,
  rush_hour: 0,
};

const SOLO_STANDARD_POWERS: StandardSabotageId[] = [
  'flipWorld',
  'slipperyIce',
  'kaleidoscope',
  'inkRoomba',
  'hijackPen',
];

interface SketchWorkspaceProps {
  onBackToMultiplayer?: () => void;
}

export default function SketchWorkspace({
  onBackToMultiplayer,
}: SketchWorkspaceProps = {}) {
  const [actions, setActions] = useState<CanvasAction[]>([]);
  const [ghostActions, setGhostActions] = useState<CanvasAction[]>([]);
  const [activeTool, setActiveTool] = useState<ToolType>('brush');
  const [activeColor, setActiveColor] = useState<string>(COLOR_PALETTE[0].hex);
  const [brushSize, setBrushSize] = useState<BrushSizeKey>('M');
  const [sabotageTimers, setSabotageTimers] =
    useState<SabotageTimers>(INITIAL_TIMERS);
  const [roombaState, setRoombaState] = useState<RoombaState | null>(null);
  const roombaStateRef = useRef<RoombaState | null>(null);
  const inkRoombaExpiryRef = useRef<number>(0);
  const [now, setNow] = useState<number>(0);

  useEffect(() => {
    roombaStateRef.current = roombaState;
  }, [roombaState]);

  useEffect(() => {
    inkRoombaExpiryRef.current = sabotageTimers.inkRoomba;
  }, [sabotageTimers.inkRoomba]);

  const hasActiveSabotage = useMemo(
    () => Object.values(sabotageTimers).some((expiresAt) => expiresAt > now),
    [sabotageTimers, now]
  );

  useEffect(() => {
    if (!hasActiveSabotage) return;

    const intervalId = window.setInterval(() => {
      const current = Date.now();
      setNow(current);

      const rs = roombaStateRef.current;
      const expiry = inkRoombaExpiryRef.current;
      if (rs?.active && expiry > 0 && current >= expiry) {
        const eraser = buildRoombaEraserStroke(
          rs.id,
          rs.startedAt,
          expiry,
          rs.vx,
          rs.vy,
          rs.radius,
          0
        );
        setActions((prev) =>
          prev.some((a) => a.id === eraser.id) ? prev : [...prev, eraser]
        );
        setRoombaState(null);
      }

      setSabotageTimers((prev) => {
        const anyRemaining = Object.values(prev).some((t) => t > current);
        if (!anyRemaining) {
          return INITIAL_TIMERS;
        }
        return prev;
      });
    }, 50);

    return () => window.clearInterval(intervalId);
  }, [hasActiveSabotage]);

  const isChonkyBrush = false;

  const handleCommitAction = useCallback((action: CanvasAction) => {
    if (action.isGhost) {
      setGhostActions((prev) => [...prev, action]);
    } else {
      setActions((prev) => [...prev, action]);
    }
  }, []);

  const handlePruneExpiredGhosts = useCallback((cutoffMs: number) => {
    setGhostActions((prev) => {
      const filtered = prev.filter((item) => item.createdAt > cutoffMs);
      return filtered.length === prev.length ? prev : filtered;
    });
  }, []);

  const liveGhostCount = useMemo(
    () =>
      ghostActions.filter((g) => now - g.createdAt < GHOST_INK_FADE_MS).length,
    [ghostActions, now]
  );

  const canUndo = actions.length > 0 || liveGhostCount > 0;
  const canClear = actions.length > 0 || ghostActions.length > 0;

  const handleUndo = useCallback(() => {
    const current = Date.now();
    const visibleGhosts = ghostActions.filter(
      (g) => current - g.createdAt < GHOST_INK_FADE_MS
    );
    const lastGhost = visibleGhosts[visibleGhosts.length - 1];
    const lastPerm = actions[actions.length - 1];

    if (lastGhost && (!lastPerm || lastGhost.createdAt > lastPerm.createdAt)) {
      setGhostActions((prev) => prev.filter((g) => g.id !== lastGhost.id));
    } else if (lastPerm) {
      setActions((prev) => prev.slice(0, -1));
    }
  }, [actions, ghostActions]);

  const handleClear = useCallback(() => {
    setActions([]);
    setGhostActions([]);
  }, []);

  const handleTriggerSabotage = useCallback((id: SabotageId) => {
    const current = Date.now();
    setNow(current);

    const spawnSoloRoomba = () => {
      setRoombaState({
        id: `solo-roomba-${current}-${Math.random().toString(36).slice(2, 6)}`,
        active: true,
        startedAt: current,
        vx: ROOMBA_INITIAL_VX,
        vy: ROOMBA_INITIAL_VY,
        radius: ROOMBA_RADIUS,
        squashes: 0,
        maxSquashes: 3,
      });
    };

    const getDur = (powerId: SabotageId) =>
      SABOTAGE_LIST.find((s) => s.id === powerId)?.durationMs ?? 5000;

    if (id === 'double_trouble') {
      const shuffled = [...SOLO_STANDARD_POWERS].sort(
        () => Math.random() - 0.5
      );
      const p1 = shuffled[0];
      const p2 = shuffled[1];
      setSabotageTimers((prev) => ({
        ...prev,
        double_trouble: current + 5000,
        [p1]: current + getDur(p1),
        [p2]: current + getDur(p2),
      }));
      if (p1 === 'inkRoomba' || p2 === 'inkRoomba') {
        spawnSoloRoomba();
      }
      return;
    }

    if (id === 'freebie') {
      const picked =
        SOLO_STANDARD_POWERS[
          Math.floor(Math.random() * SOLO_STANDARD_POWERS.length)
        ];
      setSabotageTimers((prev) => ({
        ...prev,
        freebie: current + getDur(picked),
        [picked]: current + getDur(picked),
      }));
      if (picked === 'inkRoomba') {
        spawnSoloRoomba();
      }
      return;
    }

    const duration = getDur(id);
    setSabotageTimers((prev) => ({
      ...prev,
      [id]: current + duration,
    }));
    if (id === 'inkRoomba') {
      spawnSoloRoomba();
    }
  }, []);

  const handleSquashRoomba = useCallback(() => {
    const rs = roombaStateRef.current;
    if (!rs || !rs.active) return;
    const nextSquashes = rs.squashes + 1;
    if (nextSquashes >= rs.maxSquashes) {
      const current = Date.now();
      const eraser = buildRoombaEraserStroke(
        rs.id,
        rs.startedAt,
        current,
        rs.vx,
        rs.vy,
        rs.radius,
        0
      );
      roombaStateRef.current = null;
      setActions((prev) =>
        prev.some((a) => a.id === eraser.id) ? prev : [...prev, eraser]
      );
      setSabotageTimers((tPrev) => ({ ...tPrev, inkRoomba: 0 }));
      setRoombaState(null);
      return;
    }
    const updated = { ...rs, squashes: nextSquashes };
    roombaStateRef.current = updated;
    setRoombaState(updated);
  }, []);

  const handleClearSabotages = useCallback(() => {
    setSabotageTimers(INITIAL_TIMERS);
    setRoombaState(null);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo]);

  return (
    <div className="tabletop-bg flex h-dvh w-screen flex-col overflow-hidden p-2 text-[#18181B] select-none lg:p-3">
      {/* Floating Cardstock Header */}
      <header className="flex h-12 shrink-0 items-center justify-between rounded-2xl border-[2.5px] border-[#18181B] bg-[#FFFDF7] px-3 shadow-[4px_4px_0px_#18181B] lg:h-14 lg:px-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl border-2 border-[#18181B] bg-[#FACC15] text-[#18181B] shadow-[2px_2px_0px_#18181B]">
            <Palette className="h-4 w-4 stroke-[2.5]" />
          </div>
          <div className="flex items-baseline gap-2">
            <h1 className="font-display text-base font-bold tracking-tight text-[#18181B] sm:text-lg">
              Sketch <span className="text-[#EC4899]">&amp;</span> Sabotage
            </h1>
            <span className="hidden rounded-lg border-2 border-[#18181B] bg-[#5EEAD4] px-2 py-0.5 font-display text-[11px] font-bold text-[#18181B] uppercase sm:inline-block">
              Solo Lab
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {onBackToMultiplayer && (
            <button
              type="button"
              onClick={onBackToMultiplayer}
              className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#18181B] bg-[#F4EFE6] px-3 py-1 font-display text-xs font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B] transition-all hover:bg-[#FEF08A] active:translate-y-0.5"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Multiplayer
            </button>
          )}
          <div className="hidden items-center gap-1.5 rounded-xl border-2 border-[#18181B] bg-[#F4EFE6] px-2.5 py-1 font-sans text-xs font-bold text-[#18181B] sm:flex">
            <Sparkles className="h-3.5 w-3.5 text-[#F59E0B]" />
            <span>Normalized 0.0–1.0</span>
          </div>

          <div className="flex items-center gap-1.5 rounded-xl border-2 border-[#18181B] bg-[#FEF08A] px-2.5 py-1 font-display text-xs font-bold text-[#18181B]">
            <Zap
              className={`h-3.5 w-3.5 ${
                hasActiveSabotage ? 'text-[#EC4899]' : 'text-[#18181B]'
              }`}
            />
            <span>{actions.length} strokes</span>
          </div>
        </div>
      </header>

      {/* Main 100dvh-locked game arena */}
      <main className="mt-2 flex min-h-0 flex-1 flex-col gap-2 lg:mt-3 lg:flex-row lg:items-stretch lg:gap-4">
        <div className="order-2 shrink-0 lg:order-1 lg:flex lg:items-center">
          <DrawingToolbar
            variant="sidebar"
            activeTool={activeTool}
            activeColor={activeColor}
            brushSize={brushSize}
            isChonkyBrush={isChonkyBrush}
            canUndo={canUndo}
            canClear={canClear}
            onSelectTool={setActiveTool}
            onSelectColor={setActiveColor}
            onSelectSize={setBrushSize}
            onUndo={handleUndo}
            onClear={handleClear}
          />
        </div>

        <section
          aria-label="Drawing Canvas Arena"
          className="order-1 flex min-h-0 min-w-0 flex-1 items-center justify-center lg:order-2"
        >
          <DrawingCanvas
            actions={actions}
            ghostActions={ghostActions}
            activeTool={activeTool}
            activeColor={activeColor}
            brushSize={brushSize}
            sabotageTimers={sabotageTimers}
            now={now}
            currentPlayerId="solo-player"
            hijackedById="solo-player"
            hijackedByName="Pink Hacker"
            roombaState={roombaState}
            onCommitAction={handleCommitAction}
            onPruneExpiredGhosts={handlePruneExpiredGhosts}
            onSquashRoomba={handleSquashRoomba}
          />
        </section>

        <div className="order-3 shrink-0 lg:flex lg:items-center">
          <SabotageLab
            sabotageTimers={sabotageTimers}
            now={now}
            onTriggerSabotage={handleTriggerSabotage}
            onClearSabotages={handleClearSabotages}
          />
        </div>
      </main>
    </div>
  );
}
