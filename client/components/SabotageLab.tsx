'use client';

import React from 'react';
import {
  Bug,
  Flame,
  Gift,
  Grid2x2,
  PenTool,
  RotateCcw,
  ShieldOff,
  Snowflake,
  Star,
  Timer,
  Zap,
} from 'lucide-react';
import {
  SABOTAGE_LIST,
  SabotageId,
  SabotageTimers,
} from '@/types/drawing';

interface SabotageLabProps {
  sabotageTimers: SabotageTimers;
  now: number;
  onTriggerSabotage: (id: SabotageId) => void;
  onClearSabotages: () => void;
}

const SABOTAGE_ICONS: Record<
  SabotageId,
  React.ComponentType<{ className?: string }>
> = {
  hijackPen: PenTool,
  inkRoomba: Bug,
  slipperyIce: Snowflake,
  kaleidoscope: Grid2x2,
  flipWorld: RotateCcw,
  double_trouble: Zap,
  freebie: Gift,
  rush_hour: Timer,
};

export default function SabotageLab({
  sabotageTimers,
  now,
  onTriggerSabotage,
  onClearSabotages,
}: SabotageLabProps) {
  const anyActive = SABOTAGE_LIST.some((s) => sabotageTimers[s.id] > now);

  return (
    <aside
      aria-label="Sabotage Lab"
      className="flex flex-col gap-2 rounded-2xl border-[2.5px] border-[#18181B] bg-[#FFFDF7] p-2.5 text-[#18181B] shadow-[4px_4px_0px_#18181B] lg:w-[296px] lg:gap-2.5 lg:p-3"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b-2 border-[#18181B]/15 pb-1.5">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg border-2 border-[#18181B] bg-[#F472B6] text-[#18181B]">
            <Flame className="h-3.5 w-3.5 stroke-[2.5]" />
          </span>
          <h2 className="font-display text-sm font-bold tracking-wide text-[#18181B] uppercase">
            8-Power Lab
          </h2>
        </div>

        <div className="flex items-center gap-1.5">
          {anyActive ? (
            <button
              type="button"
              onClick={onClearSabotages}
              className="inline-flex items-center gap-1 rounded-lg border-2 border-[#18181B] bg-[#FECACA] px-2 py-0.5 font-display text-[11px] font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B] active:translate-y-0.5"
            >
              <ShieldOff className="h-3 w-3" />
              Stop
            </button>
          ) : (
            <span className="rounded-lg border-2 border-[#18181B] bg-[#FDE68A] px-2 py-0.5 font-display text-[11px] font-bold text-[#18181B]">
              All 8 Powers
            </span>
          )}
        </div>
      </div>

      {/* 8 Sabotage cards: 4-col compact grid on mobile, 2-col grid on desktop */}
      <div className="grid grid-cols-4 gap-1.5 lg:grid-cols-2 lg:gap-2">
        {SABOTAGE_LIST.map((sabotage) => {
          const Icon = SABOTAGE_ICONS[sabotage.id];
          const remainingMs = Math.max(0, sabotageTimers[sabotage.id] - now);
          const isActive = remainingMs > 0;
          const progressPct = isActive
            ? Math.min(100, (remainingMs / sabotage.durationMs) * 100)
            : 0;

          return (
            <button
              key={sabotage.id}
              type="button"
              title={sabotage.shortDesc}
              onClick={() => onTriggerSabotage(sabotage.id)}
              className={`group relative flex flex-col justify-between overflow-hidden rounded-xl border-2 text-left transition-all active:translate-y-1 active:shadow-[1px_1px_0px_#18181B] ${
                sabotage.isRare
                  ? 'border-[#B45309] bg-gradient-to-br from-[#FEF9C3] to-[#FDE68A] shadow-[3px_3px_0px_#18181B]'
                  : isActive
                    ? 'border-[#18181B] bg-[#FEF9C3] shadow-[3px_3px_0px_#18181B]'
                    : 'border-[#18181B] bg-[#F4EFE6] shadow-[3px_3px_0px_#18181B] hover:bg-[#FFFDF7]'
              }`}
            >
              <div
                style={{
                  backgroundColor: sabotage.isRare
                    ? '#F59E0B'
                    : sabotage.accentColor,
                }}
                className="flex w-full items-center justify-between border-b-2 border-[#18181B] px-1.5 py-0.5 text-white"
              >
                <div className="flex items-center gap-1 truncate">
                  <Icon className="h-3 w-3 shrink-0 stroke-[2.5]" />
                  <span className="truncate font-display text-[10px] font-bold">
                    {sabotage.shortLabel}
                  </span>
                </div>
                {sabotage.isRare && (
                  <Star className="h-2.5 w-2.5 shrink-0 fill-[#18181B] text-[#18181B]" />
                )}
              </div>

              <div className="p-1.5">
                <p className="hidden line-clamp-2 font-sans text-[10px] leading-tight font-semibold text-zinc-700 lg:block">
                  {sabotage.shortDesc}
                </p>

                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full border border-[#18181B] bg-white">
                  <div
                    style={{
                      width: `${progressPct}%`,
                      backgroundColor: sabotage.accentColor,
                    }}
                    className="h-full transition-[width] duration-75 ease-linear"
                  />
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
