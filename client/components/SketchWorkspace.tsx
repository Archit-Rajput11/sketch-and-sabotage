'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Palette, Pencil, Sparkles } from 'lucide-react';
import DrawingCanvas from '@/components/DrawingCanvas';
import DrawingToolbar from '@/components/DrawingToolbar';
import {
  BrushSizeKey,
  COLOR_PALETTE,
  CanvasAction,
  ToolType,
} from '@/types/drawing';

interface SketchWorkspaceProps {
  onBackToMultiplayer?: () => void;
}

export default function SketchWorkspace({
  onBackToMultiplayer,
}: SketchWorkspaceProps = {}) {
  const [actions, setActions] = useState<CanvasAction[]>([]);
  const [activeTool, setActiveTool] = useState<ToolType>('brush');
  const [activeColor, setActiveColor] = useState<string>(COLOR_PALETTE[0].hex);
  const [brushSize, setBrushSize] = useState<BrushSizeKey>('M');

  const canUndo = actions.length > 0;
  const canClear = actions.length > 0;

  const handleCommitAction = useCallback((action: CanvasAction) => {
    setActions((prev) => [...prev, action]);
  }, []);

  const handleUndo = useCallback(() => {
    setActions((prev) => prev.slice(0, -1));
  }, []);

  const handleClear = useCallback(() => {
    setActions([]);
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
              Free Draw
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
            <Pencil className="h-3.5 w-3.5 text-[#18181B]" />
            <span>{actions.length} strokes</span>
          </div>
        </div>
      </header>

      {/* Main 100dvh-locked free draw arena */}
      <main className="mt-2 flex min-h-0 flex-1 flex-col gap-2 lg:mt-3 lg:flex-row lg:items-stretch lg:gap-4">
        <div className="order-2 shrink-0 lg:order-1 lg:flex lg:items-center">
          <DrawingToolbar
            variant="sidebar"
            activeTool={activeTool}
            activeColor={activeColor}
            brushSize={brushSize}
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
            activeTool={activeTool}
            activeColor={activeColor}
            brushSize={brushSize}
            onCommitAction={handleCommitAction}
          />
        </section>
      </main>
    </div>
  );
}
