'use client';

import React from 'react';
import {
  Eraser,
  Lock,
  PaintBucket,
  Paintbrush,
  Sparkles,
  Trash2,
  Undo2,
} from 'lucide-react';
import {
  BRUSH_SIZE_KEYS,
  BrushSizeKey,
  BrushStyle,
  COLOR_PALETTE,
  ToolType,
} from '@/types/drawing';

interface DrawingToolbarProps {
  activeTool: ToolType;
  activeColor: string;
  brushSize: BrushSizeKey;
  brushStyle?: BrushStyle;
  playerLevel?: number;
  isChonkyBrush: boolean;
  canUndo: boolean;
  canClear: boolean;
  variant?: 'sidebar' | 'dock';
  onSelectTool: (tool: ToolType) => void;
  onSelectColor: (hex: string) => void;
  onSelectSize: (size: BrushSizeKey) => void;
  onSelectBrushStyle?: (style: BrushStyle) => void;
  onUndo: () => void;
  onClear: () => void;
}

const SPECIAL_BRUSHES: Array<{
  style: BrushStyle;
  label: string;
  unlockLevel: number;
  previewStyle: string;
}> = [
  {
    style: 'solid',
    label: 'Ink',
    unlockLevel: 1,
    previewStyle: 'bg-[#18181B]',
  },
  {
    style: 'rainbow',
    label: 'Rainbow',
    unlockLevel: 15,
    previewStyle:
      'bg-gradient-to-r from-rose-500 via-amber-400 to-cyan-400',
  },
  {
    style: 'neon',
    label: 'Neon',
    unlockLevel: 30,
    previewStyle:
      'bg-gradient-to-r from-cyan-400 via-emerald-300 to-cyan-400 ring-1 ring-cyan-300',
  },
  {
    style: 'galaxy',
    label: 'Galaxy',
    unlockLevel: 45,
    previewStyle:
      'bg-gradient-to-r from-indigo-900 via-fuchsia-500 to-purple-600',
  },
];

const SIZE_DOT_CLASS: Record<BrushSizeKey, string> = {
  S: 'h-1.5 w-1.5',
  M: 'h-2.5 w-2.5',
  L: 'h-3.5 w-3.5',
  XL: 'h-4.5 w-4.5',
};

export default function DrawingToolbar({
  activeTool,
  activeColor,
  brushSize,
  brushStyle = 'solid',
  playerLevel = 1,
  isChonkyBrush,
  canUndo,
  canClear,
  variant = 'dock',
  onSelectTool,
  onSelectColor,
  onSelectSize,
  onSelectBrushStyle,
  onUndo,
  onClear,
}: DrawingToolbarProps) {
  const effectiveTool: ToolType =
    isChonkyBrush && activeTool === 'eraser' ? 'brush' : activeTool;
  const effectiveSize: BrushSizeKey = isChonkyBrush ? 'XL' : brushSize;

  const isSidebar = variant === 'sidebar';

  return (
    <aside
      aria-label="Drawing Toolbar"
      className={`flex flex-col gap-1.5 rounded-2xl border-[2.5px] border-[#18181B] bg-[#FFFDF7] p-2 text-[#18181B] shadow-[4px_4px_0px_#18181B] ${
        isSidebar ? 'lg:w-[236px] lg:gap-3.5 lg:p-3.5' : 'w-full'
      }`}
    >
      {isSidebar && (
        <div className="hidden lg:flex items-center justify-between border-b-2 border-[#18181B]/15 pb-2">
          <span className="font-display text-sm font-bold tracking-wide text-[#18181B] uppercase">
            Art Supply Box
          </span>
          {isChonkyBrush && (
            <span className="inline-flex items-center gap-1 rounded-md border-2 border-[#18181B] bg-[#EC4899] px-1.5 py-0.5 font-display text-[10px] font-bold text-white">
              <Lock className="h-2.5 w-2.5" />
              XL
            </span>
          )}
        </div>
      )}

      {/* 12 Color Swatches */}
      <div className="flex flex-col gap-1">
        {isSidebar && (
          <span className="hidden lg:block font-display text-[11px] font-bold tracking-wide text-zinc-600 uppercase">
            Paint Swatches
          </span>
        )}
        <div
          className={`grid grid-cols-12 gap-1 ${
            isSidebar ? 'lg:grid-cols-4 lg:gap-2' : 'sm:gap-1.5'
          }`}
        >
          {COLOR_PALETTE.map((swatch) => {
            const selected =
              activeColor === swatch.hex && effectiveTool !== 'eraser';
            return (
              <button
                key={swatch.hex}
                type="button"
                title={swatch.name}
                aria-label={`Select color ${swatch.name}`}
                aria-pressed={selected}
                onClick={() => {
                  onSelectColor(swatch.hex);
                  if (effectiveTool === 'eraser') {
                    onSelectTool('brush');
                  }
                }}
                style={{ backgroundColor: swatch.hex }}
                className={`h-6 w-full rounded-lg border-2 border-[#18181B] transition-all active:translate-y-0.5 ${
                  isSidebar ? 'lg:h-8' : 'sm:h-7'
                } ${
                  selected
                    ? '-translate-y-0.5 ring-2 ring-[#18181B] ring-offset-2 ring-offset-[#FFFDF7] shadow-[2px_2px_0px_#18181B]'
                    : 'shadow-[1px_1px_0px_#18181B] hover:-translate-y-0.5'
                }`}
              />
            );
          })}
        </div>
      </div>

      {/* Sizes + Tools + Undo/Clear */}
      <div
        className={`flex items-center justify-between gap-1.5 ${
          isSidebar
            ? 'lg:flex-col lg:items-stretch lg:gap-3.5'
            : 'flex-wrap sm:flex-nowrap'
        }`}
      >
        {/* Brush Sizes */}
        <div className="flex flex-col gap-1">
          {isSidebar && (
            <span className="hidden lg:block font-display text-[11px] font-bold tracking-wide text-zinc-600 uppercase">
              Tip Size
            </span>
          )}
          <div className="grid grid-cols-4 gap-1">
            {BRUSH_SIZE_KEYS.map((size) => {
              const selected = effectiveSize === size;
              const lockedOut = isChonkyBrush && size !== 'XL';
              return (
                <button
                  key={size}
                  type="button"
                  disabled={lockedOut}
                  aria-label={`Brush size ${size}`}
                  aria-pressed={selected}
                  onClick={() => onSelectSize(size)}
                  className={`flex h-8 min-w-[28px] flex-col items-center justify-center gap-0.5 rounded-lg border-2 border-[#18181B] font-display text-[10px] font-bold transition-all ${
                    isSidebar ? 'lg:h-11' : 'sm:min-w-[34px]'
                  } ${
                    lockedOut
                      ? 'cursor-not-allowed bg-zinc-200 text-zinc-400 opacity-50'
                      : selected
                        ? isChonkyBrush
                          ? 'bg-[#EC4899] text-white shadow-[2px_2px_0px_#18181B]'
                          : 'bg-[#FACC15] text-[#18181B] shadow-[2px_2px_0px_#18181B]'
                        : 'bg-[#F4EFE6] text-[#18181B] shadow-[1px_1px_0px_#18181B] hover:bg-[#FEF08A] active:translate-y-0.5'
                  }`}
                >
                  <span
                    className={`rounded-full bg-current ${SIZE_DOT_CLASS[size]}`}
                  />
                  {isSidebar && (
                    <span className="hidden lg:inline leading-none">{size}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Drawing Tools */}
        <div className="flex flex-col gap-1">
          {isSidebar && (
            <span className="hidden lg:block font-display text-[11px] font-bold tracking-wide text-zinc-600 uppercase">
              Tools
            </span>
          )}
          <div className="grid grid-cols-3 gap-1">
            <button
              type="button"
              aria-label="Brush tool"
              aria-pressed={effectiveTool === 'brush'}
              onClick={() => onSelectTool('brush')}
              className={`flex h-8 items-center justify-center gap-1 rounded-lg border-2 border-[#18181B] px-2 font-display text-xs font-bold transition-all active:translate-y-0.5 ${
                isSidebar ? 'lg:h-10' : ''
              } ${
                effectiveTool === 'brush'
                  ? 'bg-[#5EEAD4] text-[#18181B] shadow-[2px_2px_0px_#18181B]'
                  : 'bg-[#F4EFE6] text-[#18181B] shadow-[1px_1px_0px_#18181B] hover:bg-white'
              }`}
            >
              <Paintbrush className="h-3.5 w-3.5 stroke-[2.25]" />
              <span className="hidden sm:inline">Draw</span>
            </button>

            <button
              type="button"
              disabled={isChonkyBrush}
              aria-label="Eraser tool"
              aria-pressed={effectiveTool === 'eraser'}
              title={
                isChonkyBrush
                  ? 'Locked by Chonky Brush sabotage!'
                  : 'Eraser'
              }
              onClick={() => onSelectTool('eraser')}
              className={`flex h-8 items-center justify-center gap-1 rounded-lg border-2 border-[#18181B] px-2 font-display text-xs font-bold transition-all active:translate-y-0.5 ${
                isSidebar ? 'lg:h-10' : ''
              } ${
                isChonkyBrush
                  ? 'cursor-not-allowed bg-[#FECACA] text-[#18181B]/50 opacity-60'
                  : effectiveTool === 'eraser'
                    ? 'bg-[#F472B6] text-[#18181B] shadow-[2px_2px_0px_#18181B]'
                    : 'bg-[#F4EFE6] text-[#18181B] shadow-[1px_1px_0px_#18181B] hover:bg-white'
              }`}
            >
              {isChonkyBrush ? (
                <Lock className="h-3.5 w-3.5" />
              ) : (
                <Eraser className="h-3.5 w-3.5 stroke-[2.25]" />
              )}
              <span className="hidden sm:inline">Erase</span>
            </button>

            <button
              type="button"
              aria-label="Flood fill bucket tool"
              aria-pressed={effectiveTool === 'fill'}
              onClick={() => onSelectTool('fill')}
              className={`flex h-8 items-center justify-center gap-1 rounded-lg border-2 border-[#18181B] px-2 font-display text-xs font-bold transition-all active:translate-y-0.5 ${
                isSidebar ? 'lg:h-10' : ''
              } ${
                effectiveTool === 'fill'
                  ? 'bg-[#FACC15] text-[#18181B] shadow-[2px_2px_0px_#18181B]'
                  : 'bg-[#F4EFE6] text-[#18181B] shadow-[1px_1px_0px_#18181B] hover:bg-white'
              }`}
            >
              <PaintBucket className="h-3.5 w-3.5 stroke-[2.25]" />
              <span className="hidden sm:inline">Fill</span>
            </button>
          </div>
        </div>

        {/* Undo & Clear */}
        <div className="flex flex-col gap-1">
          {isSidebar && (
            <span className="hidden lg:block font-display text-[11px] font-bold tracking-wide text-zinc-600 uppercase">
              Page Actions
            </span>
          )}
          <div className="grid grid-cols-2 gap-1">
            <button
              type="button"
              disabled={!canUndo}
              aria-label="Undo last stroke"
              onClick={onUndo}
              className={`flex h-8 items-center justify-center gap-1 rounded-lg border-2 border-[#18181B] bg-[#F4EFE6] px-2 font-display text-xs font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B] transition-all hover:bg-white active:translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40 ${
                isSidebar ? 'lg:h-10' : ''
              }`}
            >
              <Undo2 className="h-3.5 w-3.5 stroke-[2.25]" />
              <span className="hidden sm:inline">Undo</span>
            </button>

            <button
              type="button"
              disabled={!canClear}
              aria-label="Clear canvas"
              onClick={onClear}
              className={`flex h-8 items-center justify-center gap-1 rounded-lg border-2 border-[#18181B] bg-[#FCA5A5] px-2 font-display text-xs font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B] transition-all hover:bg-[#FECACA] active:translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40 ${
                isSidebar ? 'lg:h-10' : ''
              }`}
            >
              <Trash2 className="h-3.5 w-3.5 stroke-[2.25]" />
              <span className="hidden sm:inline">Clear</span>
            </button>
          </div>
        </div>
      </div>

      {/* Special Unlocked Brushes */}
      {onSelectBrushStyle && (
        <div className="flex flex-col gap-1 border-t-2 border-[#18181B]/10 pt-1.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 font-display text-[10px] font-bold tracking-wide text-zinc-600 uppercase">
              <Sparkles className="h-3 w-3 text-[#4338CA]" />
              Special Brushes
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1">
            {SPECIAL_BRUSHES.map((item) => {
              const unlocked = playerLevel >= item.unlockLevel;
              const selected =
                brushStyle === item.style && effectiveTool === 'brush';
              return (
                <button
                  key={item.style}
                  type="button"
                  disabled={!unlocked}
                  title={
                    unlocked
                      ? `${item.label} Brush`
                      : `Unlocks at Level ${item.unlockLevel}`
                  }
                  onClick={() => {
                    onSelectBrushStyle(item.style);
                    if (effectiveTool !== 'brush') {
                      onSelectTool('brush');
                    }
                  }}
                  className={`flex h-7 items-center justify-center gap-1 rounded-lg border-2 border-[#18181B] px-1.5 font-display text-[10px] font-bold transition-all ${
                    !unlocked
                      ? 'cursor-not-allowed bg-zinc-200/80 text-zinc-500 opacity-65'
                      : selected
                        ? 'bg-[#FACC15] text-[#18181B] shadow-[2px_2px_0px_#18181B] -translate-y-0.5'
                        : 'bg-[#F4EFE6] text-[#18181B] shadow-[1px_1px_0px_#18181B] hover:bg-white'
                  }`}
                >
                  {unlocked ? (
                    <>
                      <span
                        className={`h-2.5 w-2.5 shrink-0 rounded-full border border-[#18181B] ${item.previewStyle}`}
                      />
                      <span className="truncate">{item.label}</span>
                    </>
                  ) : (
                    <>
                      <Lock className="h-2.5 w-2.5 shrink-0" />
                      <span>L{item.unlockLevel}</span>
                    </>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </aside>
  );
}
