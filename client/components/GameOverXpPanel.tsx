'use client';

import React, { useEffect, useState } from 'react';
import { Award, Sparkles, Star } from 'lucide-react';
import {
  MAX_LEVEL,
  PlayerMatchProgression,
  getLevelFromXp,
  xpRequiredForLevel,
} from '@/lib/progression';

interface GameOverXpPanelProps {
  progression: PlayerMatchProgression;
  onOpenLocker: () => void;
}

export default function GameOverXpPanel({
  progression,
  onOpenLocker,
}: GameOverXpPanelProps) {
  const [displayXp, setDisplayXp] = useState<number>(progression.previousXp);

  useEffect(() => {
    const startXp = progression.previousXp;
    const endXp = progression.newXp;
    const durationMs = 1500;
    const startTime = performance.now();
    let rafId = 0;

    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - startTime) / durationMs));
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayXp(Math.round(startXp + (endXp - startXp) * eased));
      if (t < 1) {
        rafId = window.requestAnimationFrame(step);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [progression.newXp, progression.previousXp]);

  const activeLevel = getLevelFromXp(displayXp);
  const floorXp = xpRequiredForLevel(activeLevel);
  const nextXp =
    activeLevel >= MAX_LEVEL
      ? floorXp
      : xpRequiredForLevel(activeLevel + 1);
  const span = Math.max(1, nextXp - floorXp);
  const pct =
    activeLevel >= MAX_LEVEL
      ? 100
      : Math.min(100, Math.max(0, ((displayXp - floorXp) / span) * 100));

  const leveledUp = progression.newLevel > progression.previousLevel;
  const reachedMilestone = progression.unlockedRewards.some(
    (r) => r.isMilestone
  );

  return (
    <div className="my-3 rounded-2xl border-2 border-[#18181B] bg-[#F4EFE6] p-3 text-left shadow-[3px_3px_0px_#18181B]">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span className="rounded-lg border-2 border-[#18181B] bg-[#FACC15] px-2 py-0.5 font-display text-xs font-bold text-[#18181B]">
            LVL {activeLevel}
          </span>
          {leveledUp && (
            <span
              className={`inline-flex items-center gap-1 rounded-lg border-2 border-[#18181B] px-2 py-0.5 font-display text-[11px] font-bold uppercase ${
                reachedMilestone
                  ? 'bg-gradient-to-r from-[#FACC15] via-[#F472B6] to-[#38BDF8] text-[#18181B]'
                  : 'bg-[#86EFAC] text-[#18181B]'
              }`}
            >
              {reachedMilestone ? (
                <>
                  <Star className="h-3 w-3 fill-[#18181B]" />
                  Milestone +{progression.newLevel - progression.previousLevel}
                </>
              ) : (
                <>
                  <Sparkles className="h-3 w-3" />
                  Level Up!
                </>
              )}
            </span>
          )}
        </div>

        <span className="font-display text-xs font-bold text-[#3B4CCA] tabular-nums">
          +{progression.xpEarned} XP
        </span>
      </div>

      {/* Multi-level animated XP bar */}
      <div className="h-3.5 w-full overflow-hidden rounded-full border-2 border-[#18181B] bg-[#FFFDF7] p-0.5">
        <div
          style={{ width: `${pct}%` }}
          className="h-full rounded-full bg-gradient-to-r from-[#22C55E] via-[#FACC15] to-[#EC4899]"
        />
      </div>

      <div className="mt-1 flex items-center justify-between font-sans text-[10px] font-bold text-zinc-600 tabular-nums">
        <span>
          Guess +{progression.guessXp} • Draw/Sab +{progression.drawAndSabotageXp}{' '}
          • Match +{progression.completionXp}
        </span>
        <span>
          {activeLevel >= MAX_LEVEL
            ? 'MAX'
            : `${displayXp - floorXp}/${span}`}
        </span>
      </div>

      {/* Newly Unlocked Rewards */}
      {progression.unlockedRewards.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 border-t border-[#18181B]/15 pt-2">
          <div className="flex flex-wrap gap-1">
            {progression.unlockedRewards.map((reward) => (
              <span
                key={reward.id}
                className={`inline-flex items-center gap-1 rounded-lg border-[1.5px] border-[#18181B] px-2 py-0.5 font-display text-[10px] font-bold ${
                  reward.isMilestone
                    ? 'bg-gradient-to-r from-[#FEF08A] to-[#FACC15] text-[#18181B]'
                    : 'bg-[#FFFDF7] text-[#18181B]'
                }`}
              >
                {reward.isMilestone ? (
                  <Star className="h-2.5 w-2.5 fill-[#18181B]" />
                ) : (
                  <Award className="h-2.5 w-2.5 text-[#3B4CCA]" />
                )}
                L{reward.level}: {reward.name}
              </span>
            ))}
          </div>

          <button
            type="button"
            onClick={onOpenLocker}
            className="rounded-lg border-2 border-[#18181B] bg-[#5EEAD4] px-2.5 py-0.5 font-display text-[11px] font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B] transition-all hover:bg-[#99F6E4] active:translate-y-0.5"
          >
            Equip
          </button>
        </div>
      )}
    </div>
  );
}
