'use client';

import React from 'react';
import {
  Bug,
  Clock,
  Coins,
  Gift,
  Grid2x2,
  PenTool,
  RotateCcw,
  Snowflake,
  Star,
  Timer,
  Zap,
} from 'lucide-react';
import {
  SABOTAGE_BY_ID,
  SABOTAGE_COOLDOWN_MS,
  SabotageHandCard,
  SabotageId,
  SabotageTimers,
} from '@/types/drawing';

interface SabotageBarProps {
  hand: SabotageHandCard[];
  dealNonce: number;
  inkCoins: number;
  sabotageTimers: SabotageTimers;
  cooldownEndsAt: number;
  now: number;
  disabled?: boolean;
  onTriggerCard: (slotIndex: number, powerId: SabotageId) => void;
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

export default function SabotageBar({
  hand,
  dealNonce,
  inkCoins,
  sabotageTimers,
  cooldownEndsAt,
  now,
  disabled = false,
  onTriggerCard,
}: SabotageBarProps) {
  const cooldownRemainingMs = Math.max(0, cooldownEndsAt - now);
  const onCooldown = cooldownRemainingMs > 0;
  const cooldownPct = onCooldown
    ? Math.min(100, (cooldownRemainingMs / SABOTAGE_COOLDOWN_MS) * 100)
    : 0;

  return (
    <section
      aria-label="Sabotage Hand"
      className="flex w-full items-stretch gap-2 rounded-2xl border-[2.5px] border-[#18181B] bg-[#FFFDF7] p-2 text-[#18181B] shadow-[4px_4px_0px_#18181B]"
    >
      {/* Left-edge player coin balance + cooldown indicator */}
      <div className="flex shrink-0 flex-col items-center justify-center gap-1 rounded-xl border-2 border-[#18181B] bg-[#F4EFE6] px-2.5 py-1.5">
        <div
          title="Your Ink Coins"
          className="inline-flex items-center gap-1 rounded-full border-2 border-[#18181B] bg-[#FACC15] px-2.5 py-0.5 font-display text-xs font-bold text-[#18181B] tabular-nums shadow-[1px_1px_0px_#18181B]"
        >
          <Coins className="h-3.5 w-3.5 stroke-[2.5]" />
          <span>{inkCoins}</span>
        </div>

        {onCooldown && (
          <div className="flex w-full flex-col items-center gap-0.5">
            <span className="inline-flex items-center gap-0.5 font-display text-[10px] font-bold text-[#B45309] tabular-nums">
              <Clock className="h-2.5 w-2.5 stroke-[2.5]" />
              {(cooldownRemainingMs / 1000).toFixed(1)}s
            </span>
            <div className="h-1.5 w-full overflow-hidden rounded-full border border-[#18181B] bg-white">
              <div
                style={{ width: `${cooldownPct}%` }}
                className="h-full bg-[#F59E0B] transition-[width] duration-75 linear"
              />
            </div>
          </div>
        )}
      </div>

      {/* Dynamic 3-Card Random Hand */}
      {hand.length === 0 ? (
        <div className="flex flex-1 items-center justify-center rounded-xl border-2 border-dashed border-[#18181B]/25 bg-[#F4EFE6] px-3 py-2 font-display text-xs font-bold text-zinc-600 uppercase">
          Dealing 3-card hand...
        </div>
      ) : (
        <div className="grid min-w-0 flex-1 grid-cols-3 gap-2">
          {hand.map((card) => {
            const visualPowerId =
              card.powerId === 'freebie' && card.targetPowerId
                ? card.targetPowerId
                : card.powerId;
            const meta = SABOTAGE_BY_ID[card.powerId];
            const visualMeta = SABOTAGE_BY_ID[visualPowerId];
            const Icon = SABOTAGE_ICONS[card.powerId];

            const timerKey =
              card.powerId === 'freebie' && card.targetPowerId
                ? card.targetPowerId
                : card.powerId;
            const remainingMs = Math.max(0, sabotageTimers[timerKey] - now);
            const isActive = remainingMs > 0;
            const canAfford = inkCoins >= card.cost;
            const isBlocked = disabled || card.used || onCooldown || !canAfford;

            const accentColor = card.isRare
              ? meta.accentColor
              : visualMeta.accentColor;

            return (
              <button
                key={`${dealNonce}-${card.slotIndex}-${card.powerId}`}
                type="button"
                disabled={isBlocked}
                title={`${card.label} (${card.cost} coins) — ${card.shortDesc}`}
                style={{ animationDelay: `${card.slotIndex * 70}ms` }}
                onClick={() => onTriggerCard(card.slotIndex, card.powerId)}
                className={`animate-card-deal relative flex min-h-[72px] flex-col items-center justify-between overflow-hidden rounded-xl border-[2.5px] px-2 pt-2.5 pb-1.5 transition-all ${
                  card.used
                    ? 'cursor-not-allowed border-[#18181B]/60 bg-zinc-200/80 opacity-65 shadow-[1px_1px_0px_#18181B]'
                    : card.isRare
                      ? isBlocked
                        ? 'cursor-not-allowed border-[#B45309] bg-gradient-to-br from-[#FEF9C3]/75 via-[#FFFDF7] to-[#FDE68A]/75 opacity-60 shadow-[2px_2px_0px_#18181B]'
                        : 'border-[#B45309] bg-gradient-to-br from-[#FEF9C3] via-[#FFFBEB] to-[#FDE68A] ring-2 ring-[#FACC15]/70 shadow-[3px_3px_0px_#18181B] hover:-translate-y-0.5 active:translate-y-1 active:shadow-[1px_1px_0px_#18181B]'
                      : isActive
                        ? 'border-[#18181B] bg-[#FEF9C3] shadow-[3px_3px_0px_#18181B]'
                        : isBlocked
                          ? 'cursor-not-allowed border-[#18181B] bg-[#F4EFE6] opacity-55 shadow-[1px_1px_0px_#18181B]'
                          : 'border-[#18181B] bg-[#FFFDF7] shadow-[3px_3px_0px_#18181B] hover:-translate-y-0.5 hover:bg-[#FEFCE8] active:translate-y-1 active:shadow-[1px_1px_0px_#18181B]'
                }`}
              >
                {/* Top accent bar */}
                <span
                  aria-hidden="true"
                  style={{
                    backgroundColor: card.isRare ? '#F59E0B' : accentColor,
                  }}
                  className="absolute inset-x-0 top-0 h-1.5 border-b border-[#18181B]"
                />

                {/* Top-left RARE badge for Rare Buff Wildcard cards */}
                {card.isRare && (
                  <span className="absolute top-2 left-1 inline-flex items-center gap-0.5 rounded-full border border-[#18181B] bg-gradient-to-r from-[#FACC15] to-[#F59E0B] px-1.5 py-0 font-display text-[8px] leading-tight font-bold text-[#18181B] uppercase">
                    <Star className="h-2 w-2 fill-[#18181B]" />
                    RARE
                  </span>
                )}

                {/* Top-right coin price pill */}
                <span
                  className={`absolute top-2 right-1 rounded-full border border-[#18181B] px-1.5 py-0 font-display text-[9px] leading-tight font-bold tabular-nums ${
                    card.cost === 0
                      ? 'bg-[#22C55E] text-white'
                      : 'bg-[#FACC15] text-[#18181B]'
                  }`}
                >
                  {card.cost === 0 ? 'FREE' : card.cost}
                </span>

                {/* Large expressive icon */}
                <span
                  style={{ color: accentColor }}
                  className="mt-2 flex h-7 w-7 items-center justify-center sm:h-8 sm:w-8"
                >
                  <Icon className="h-5 w-5 stroke-[2.5] sm:h-6 sm:w-6" />
                </span>

                {/* Card title */}
                <span className="mt-0.5 w-full truncate text-center font-display text-[11px] leading-tight font-bold text-[#18181B] sm:text-xs">
                  {card.shortLabel}
                </span>

                {/* Active timer bar */}
                <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-[#18181B]/15">
                  <div
                    style={{
                      width: isActive
                        ? `${Math.min(100, (remainingMs / meta.durationMs) * 100)}%`
                        : '0%',
                      backgroundColor: accentColor,
                    }}
                    className="h-full transition-[width] duration-75 linear"
                  />
                </div>

                {/* Bold comic-ink USED stamp */}
                {card.used && (
                  <div
                    aria-label="Used"
                    className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#18181B]/15"
                  >
                    <span className="-rotate-12 rounded-md border-2 border-[#18181B] bg-[#FCA5A5] px-2 py-0.5 font-display text-xs font-bold tracking-wider text-[#18181B] uppercase shadow-[2px_2px_0px_#18181B]">
                      USED
                    </span>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
