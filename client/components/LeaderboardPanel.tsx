'use client';

import React from 'react';
import { Check, Crown, Paintbrush, WifiOff } from 'lucide-react';
import { REWARD_BY_ID } from '@/lib/progression';
import { PublicPlayer } from '@/types/drawing';

interface LeaderboardPanelProps {
  players: PublicPlayer[];
  currentPlayerId: string;
  drawerId: string | null;
}

const AVATAR_BG_COLORS = [
  '#FDE047',
  '#F9A8D4',
  '#93C5FD',
  '#86EFAC',
  '#FDBA74',
  '#C4B5FD',
];

function getAvatarBg(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_BG_COLORS[hash % AVATAR_BG_COLORS.length];
}

export default function LeaderboardPanel({
  players,
  currentPlayerId,
  drawerId,
}: LeaderboardPanelProps) {
  return (
    <aside
      aria-label="Player Leaderboard"
      className="flex flex-col rounded-2xl border-[2.5px] border-[#18181B] bg-[#FFFDF7] p-2 text-[#18181B] shadow-[4px_4px_0px_#18181B] lg:h-full lg:w-[236px] lg:p-2.5"
    >
      {/* Horizontal sticker strip on mobile, clean vertical stack on desktop (fixed join order) */}
      <div className="flex gap-2 overflow-x-auto pb-0.5 lg:flex-1 lg:flex-col lg:overflow-y-auto lg:overflow-x-hidden lg:pr-0.5">
        {players.map((p) => {
          const isMe = p.id === currentPlayerId;
          const isDrawer = p.id === drawerId;
          const rank =
            1 + players.filter((other) => other.score > p.score).length;
          const eq = p.equipped;
          const hasMythic = eq?.aura === 'aura-mythic';
          const isEmeraldFrame = eq?.frame === 'frame-emerald';
          const isNeonPinkFrame = eq?.frame === 'frame-neon-pink';
          const isGoldCrownFrame = eq?.frame === 'frame-royal-gold';
          const nameEffect = eq?.nameEffect;
          const equippedTitle = eq?.title
            ? REWARD_BY_ID.get(eq.title)?.previewValue ?? null
            : null;

          const avatarFrameClass = hasMythic
            ? 'border-[2.5px] border-[#FACC15] animate-mythic-aura'
            : isGoldCrownFrame
              ? 'border-[3px] border-[#CA8A04] ring-2 ring-[#FACC15]'
              : isNeonPinkFrame
                ? 'border-[3px] border-[#DB2777] ring-2 ring-[#F472B6]'
                : isEmeraldFrame
                  ? 'border-[3px] border-[#059669] ring-2 ring-[#34D399]'
                  : 'border-2 border-[#18181B]';

          const nameClass =
            nameEffect === 'name-prismatic'
              ? 'animate-prismatic font-extrabold'
              : nameEffect === 'name-neon'
                ? 'name-neon-plate font-extrabold'
                : 'text-[#18181B] font-bold';

          return (
            <div
              key={p.id}
              className={`flex shrink-0 items-center justify-between gap-2 rounded-xl border-2 border-[#18181B] px-2 py-1.5 shadow-[2px_2px_0px_#18181B] transition-colors lg:shrink lg:px-2.5 lg:py-2 ${
                isDrawer
                  ? 'bg-[#FEF08A]'
                  : p.hasGuessed
                    ? 'bg-[#DCFCE7]'
                    : isMe
                      ? 'bg-[#FFFDF7]'
                      : 'bg-[#F4EFE6]'
              } ${!p.connected ? 'opacity-60' : ''}`}
            >
              <div className="flex min-w-0 items-center gap-1.5 lg:gap-2">
                <span
                  className={`flex h-6 min-w-[24px] items-center justify-center rounded-md border-[1.5px] border-[#18181B] px-1 font-display text-[11px] font-bold ${
                    rank === 1
                      ? 'bg-[#FACC15] text-[#18181B]'
                      : 'bg-[#FFFDF7] text-[#18181B]'
                  }`}
                >
                  #{rank}
                </span>

                <div className="relative shrink-0">
                  <span
                    aria-hidden="true"
                    style={{ backgroundColor: getAvatarBg(p.id || p.name) }}
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-sm shadow-[1px_1px_0px_#18181B] ${avatarFrameClass}`}
                  >
                    {p.avatar || '🎨'}
                  </span>
                  {isGoldCrownFrame && (
                    <span
                      aria-hidden="true"
                      className="absolute -top-1.5 -right-1 flex h-4 w-4 items-center justify-center rounded-full border border-[#18181B] bg-[#FACC15]"
                    >
                      <Crown className="h-2.5 w-2.5 fill-[#18181B] text-[#18181B]" />
                    </span>
                  )}
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    {p.isHost && (
                      <Crown className="h-3 w-3 shrink-0 fill-[#FACC15] text-[#18181B]" />
                    )}
                    <span
                      className={`max-w-[78px] truncate font-sans text-xs lg:max-w-[96px] ${nameClass}`}
                    >
                      {p.name}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1">
                    <span className="font-display text-xs font-bold text-[#3B4CCA] tabular-nums">
                      {p.score}
                    </span>
                    {hasMythic ? (
                      <span className="rounded border border-[#18181B] bg-gradient-to-r from-[#FACC15] via-[#F472B6] to-[#38BDF8] px-1 py-px font-display text-[8px] font-bold leading-none text-[#18181B]">
                        LVL 50 MYTHIC
                      </span>
                    ) : (
                      equippedTitle && (
                        <span className="max-w-[78px] truncate rounded border border-[#18181B]/40 bg-[#FFFDF7] px-1 py-px font-display text-[9px] font-bold leading-none text-zinc-700">
                          {equippedTitle}
                        </span>
                      )
                    )}
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                {!p.connected && (
                  <span
                    title="Reconnecting"
                    className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#18181B] bg-[#FDE68A]"
                  >
                    <WifiOff className="h-3 w-3 text-[#18181B]" />
                  </span>
                )}
                {isDrawer && (
                  <span
                    title="Drawing"
                    className="flex h-7 w-7 items-center justify-center rounded-lg border-2 border-[#18181B] bg-[#5EEAD4] text-[#18181B] shadow-[1px_1px_0px_#18181B]"
                  >
                    <Paintbrush className="h-3.5 w-3.5 stroke-[2.5]" />
                  </span>
                )}
                {p.hasGuessed && !isDrawer && (
                  <span
                    title="Guessed"
                    className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#18181B] bg-[#22C55E] text-white shadow-[1px_1px_0px_#18181B]"
                  >
                    <Check className="h-4 w-4 stroke-[3]" />
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
