'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Coins,
  Copy,
  Crown,
  Flame,
  KeyRound,
  Lock,
  Navigation,
  Paintbrush,
  Sparkles,
  Star,
  Trophy,
  Upload,
  X,
} from 'lucide-react';
import {
  EquippedLoadout,
  MAX_LEVEL,
  REWARD_CATALOG,
  RewardCategory,
  RewardItem,
  getLevelFromXp,
  getStartingInkCoinBonus,
  xpRequiredForLevel,
} from '@/lib/progression';

type LockerFilterTab =
  | 'all'
  | 'milestones'
  | 'brushes'
  | 'framesNames'
  | 'avatarsTitles';

interface ProfileLockerModalProps {
  isOpen: boolean;
  xp: number;
  equipped: EquippedLoadout;
  saveKey?: string | null;
  onUpdateEquipped: (next: EquippedLoadout) => void;
  onExportSaveKey?: () => Promise<string | null>;
  onImportSaveKey?: (
    key: string
  ) => Promise<{ ok: boolean; level?: number; error?: string }>;
  onClose: () => void;
}

const FILTER_TABS: Array<{ id: LockerFilterTab; label: string }> = [
  { id: 'all', label: 'All 50' },
  { id: 'milestones', label: 'Milestones ★' },
  { id: 'brushes', label: 'Brushes' },
  { id: 'framesNames', label: 'Frames & Names' },
  { id: 'avatarsTitles', label: 'Avatars & Titles' },
];

const CATEGORY_TO_SLOT: Partial<
  Record<RewardCategory, keyof EquippedLoadout>
> = {
  avatar: 'avatar',
  title: 'title',
  chatColor: 'chatColor',
  frame: 'frame',
  nameEffect: 'nameEffect',
  guessEffect: 'guessEffect',
  sabotageEffect: 'sabotageEffect',
  aura: 'aura',
};

const CATEGORY_LABEL: Record<RewardCategory, string> = {
  avatar: 'Avatar',
  title: 'Title',
  chatColor: 'Chat Ink',
  coinPerk: 'Coin Perk',
  brush: 'Brush',
  frame: 'Frame',
  nameEffect: 'Nameplate',
  guessEffect: 'Guess FX',
  sabotageEffect: 'Sabotage FX',
  aura: 'Mythic Aura',
};

function matchesTab(item: RewardItem, tab: LockerFilterTab): boolean {
  switch (tab) {
    case 'all':
      return true;
    case 'milestones':
      return item.isMilestone;
    case 'brushes':
      return item.category === 'brush';
    case 'framesNames':
      return (
        item.category === 'frame' ||
        item.category === 'nameEffect' ||
        item.category === 'chatColor' ||
        item.category === 'guessEffect' ||
        item.category === 'sabotageEffect' ||
        item.category === 'aura' ||
        item.category === 'coinPerk'
      );
    case 'avatarsTitles':
      return item.category === 'avatar' || item.category === 'title';
  }
}

function RewardPreviewBadge({ item }: { item: RewardItem }) {
  if (item.category === 'avatar') {
    return (
      <div className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#18181B] bg-[#FEF08A] text-xl shadow-[2px_2px_0px_#18181B]">
        {item.previewValue}
      </div>
    );
  }
  if (item.category === 'brush') {
    const brushClass =
      item.previewValue === 'rainbow'
        ? 'bg-gradient-to-r from-rose-500 via-amber-400 to-cyan-400'
        : item.previewValue === 'neon'
          ? 'bg-gradient-to-r from-cyan-400 via-emerald-300 to-cyan-400'
          : 'bg-gradient-to-r from-indigo-900 via-fuchsia-500 to-purple-600';
    return (
      <div
        className={`flex h-11 w-11 items-center justify-center rounded-xl border-2 border-[#18181B] text-white shadow-[2px_2px_0px_#18181B] ${brushClass}`}
      >
        <Paintbrush className="h-5 w-5 drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]" />
      </div>
    );
  }
  if (item.category === 'chatColor' || item.category === 'frame') {
    return (
      <div
        style={{ backgroundColor: item.previewValue }}
        className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-[#18181B] text-white shadow-[2px_2px_0px_#18181B]"
      >
        {item.id === 'frame-royal-gold' ? (
          <Crown className="h-5 w-5 text-[#18181B]" />
        ) : (
          <Sparkles className="h-4 w-4 drop-shadow" />
        )}
      </div>
    );
  }
  if (item.category === 'coinPerk') {
    return (
      <div className="flex h-11 w-11 flex-col items-center justify-center rounded-xl border-2 border-[#18181B] bg-[#FDE047] font-display text-xs font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B]">
        <Coins className="h-3.5 w-3.5" />
        <span className="leading-none">{item.previewValue}</span>
      </div>
    );
  }
  if (item.category === 'aura') {
    return (
      <div className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#18181B] bg-gradient-to-r from-[#FACC15] via-[#F472B6] to-[#38BDF8] font-display text-[10px] font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B]">
        <Trophy className="h-5 w-5" />
      </div>
    );
  }
  if (item.category === 'sabotageEffect') {
    return (
      <div className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-[#18181B] bg-gradient-to-r from-[#FCA5A5] to-[#FDBA74] shadow-[2px_2px_0px_#18181B]">
        <Flame className="h-5 w-5 fill-[#DC2626] text-[#991B1B]" />
      </div>
    );
  }
  if (item.category === 'guessEffect') {
    return (
      <div className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-[#18181B] bg-gradient-to-r from-[#FEF08A] to-[#FACC15] shadow-[2px_2px_0px_#18181B]">
        <Sparkles className="h-5 w-5 text-[#A16207]" />
      </div>
    );
  }
  if (item.category === 'nameEffect') {
    return (
      <div className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-[#18181B] bg-[#FFFDF7] px-1 font-display text-[10px] font-bold shadow-[2px_2px_0px_#18181B]">
        <span
          className={
            item.id === 'name-prismatic'
              ? 'animate-prismatic'
              : 'name-neon-plate'
          }
        >
          Aa
        </span>
      </div>
    );
  }
  return (
    <div className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-[#18181B] bg-[#E0E7FF] font-display text-[10px] font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B]">
      Tag
    </div>
  );
}

export default function ProfileLockerModal({
  isOpen,
  xp,
  equipped,
  saveKey = null,
  onUpdateEquipped,
  onExportSaveKey,
  onImportSaveKey,
  onClose,
}: ProfileLockerModalProps) {
  const [activeTab, setActiveTab] = useState<LockerFilterTab>('all');
  const [copiedKey, setCopiedKey] = useState(false);
  const [exportBusy, setExportBusy] = useState(false);
  const [importInput, setImportInput] = useState('');
  const [importBusy, setImportBusy] = useState(false);
  const [importFeedback, setImportFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const currentLevel = getLevelFromXp(xp);
  const currentFloorXp = xpRequiredForLevel(currentLevel);
  const nextLevelXp =
    currentLevel >= MAX_LEVEL
      ? currentFloorXp
      : xpRequiredForLevel(currentLevel + 1);
  const spanXp = Math.max(1, nextLevelXp - currentFloorXp);
  const progressPct =
    currentLevel >= MAX_LEVEL
      ? 100
      : Math.min(100, Math.max(0, ((xp - currentFloorXp) / spanXp) * 100));

  const coinBonus = getStartingInkCoinBonus(currentLevel);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const currentLevelCardRef = useRef<HTMLDivElement | null>(null);

  const filteredItems = useMemo(
    () => REWARD_CATALOG.filter((item) => matchesTab(item, activeTab)),
    [activeTab]
  );

  const jumpToCurrentLevel = () => {
    if (activeTab !== 'all') {
      setActiveTab('all');
      window.setTimeout(() => {
        currentLevelCardRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
      }, 60);
      return;
    }
    currentLevelCardRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    });
  };

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => {
      currentLevelCardRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  if (!isOpen) return null;

  const handleToggleEquip = (item: RewardItem) => {
    if (currentLevel < item.level) return;
    const slot = CATEGORY_TO_SLOT[item.category];
    if (!slot) return;

    const next: EquippedLoadout = { ...equipped };
    if (slot === 'avatar') {
      next.avatar = item.id;
    } else {
      next[slot] = equipped[slot] === item.id ? null : item.id;
    }
    onUpdateEquipped(next);
  };

  const handleCopyKeyClick = async () => {
    setImportFeedback(null);
    setExportBusy(true);
    try {
      let keyToCopy = saveKey ?? null;
      if (onExportSaveKey) {
        const exported = await onExportSaveKey();
        if (exported) keyToCopy = exported;
      }
      if (keyToCopy) {
        await navigator.clipboard?.writeText(keyToCopy).catch(() => {});
        setCopiedKey(true);
        window.setTimeout(() => setCopiedKey(false), 2000);
      } else {
        setImportFeedback({
          ok: false,
          message: 'Server offline — reconnect to sign Save Key.',
        });
      }
    } finally {
      setExportBusy(false);
    }
  };

  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = importInput.trim();
    if (!cleaned || !onImportSaveKey) return;
    setImportBusy(true);
    setImportFeedback(null);
    try {
      const res = await onImportSaveKey(cleaned);
      if (res.ok) {
        setImportInput('');
        setImportFeedback({
          ok: true,
          message: `Restored Level ${res.level ?? 1} progress!`,
        });
      } else {
        setImportFeedback({
          ok: false,
          message: res.error || 'Invalid or tampered Save Key.',
        });
      }
    } finally {
      setImportBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="50-Level Profile and Rewards Locker"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#18181B]/60 p-2 sm:p-4"
    >
      <div className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border-[2.5px] border-[#18181B] bg-[#FFFDF7] text-[#18181B] shadow-[6px_6px_0px_#18181B]">
        {/* Header */}
        <div className="flex flex-col gap-3 border-b-[2.5px] border-[#18181B] bg-[#F4EFE6] p-3.5 sm:p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl border-[2.5px] border-[#18181B] bg-[#FACC15] shadow-[3px_3px_0px_#18181B]">
                <span className="font-display text-[10px] font-bold leading-none uppercase">
                  LVL
                </span>
                <span className="font-display text-xl font-bold leading-none">
                  {currentLevel}
                </span>
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-lg font-bold tracking-wide uppercase sm:text-xl">
                    Artist Locker • 50 Levels
                  </h2>
                  {coinBonus > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full border-2 border-[#18181B] bg-[#FEF08A] px-2 py-0.5 font-display text-[11px] font-bold">
                      <Coins className="h-3 w-3" />+{coinBonus} Start Coins
                    </span>
                  )}
                </div>
                <p className="font-sans text-xs font-semibold text-zinc-700">
                  {currentLevel >= MAX_LEVEL
                    ? `Max Level Reached! (${xp.toLocaleString()} XP)`
                    : `${xp.toLocaleString()} XP • ${(
                        nextLevelXp - xp
                      ).toLocaleString()} XP to Level ${currentLevel + 1}`}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close locker"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#18181B] bg-[#FFFDF7] shadow-[2px_2px_0px_#18181B] transition-all hover:bg-[#FCA5A5] active:translate-y-0.5"
            >
              <X className="h-4 w-4 stroke-[2.5]" />
            </button>
          </div>

          {/* XP Progress Bar */}
          <div className="flex items-center gap-2">
            <div className="h-4 flex-1 overflow-hidden rounded-full border-2 border-[#18181B] bg-[#FFFDF7] p-0.5 shadow-[inset_0_1px_0_rgba(0,0,0,0.1)]">
              <div
                style={{ width: `${progressPct}%` }}
                className="h-full rounded-full bg-gradient-to-r from-[#22C55E] via-[#FACC15] to-[#EC4899] transition-all duration-500"
              />
            </div>
            <span className="font-display text-xs font-bold tabular-nums">
              {Math.round(progressPct)}%
            </span>
          </div>

          {/* Filter Tabs + Jump Button */}
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex flex-wrap gap-1.5">
              {FILTER_TABS.map((tab) => {
                const selected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`rounded-xl border-2 border-[#18181B] px-2.5 py-1 font-display text-xs font-bold transition-all active:translate-y-0.5 ${
                      selected
                        ? 'bg-[#3B4CCA] text-white shadow-[2px_2px_0px_#18181B]'
                        : 'bg-[#FFFDF7] text-[#18181B] hover:bg-[#FEF08A]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={jumpToCurrentLevel}
              className="inline-flex items-center gap-1 rounded-xl border-2 border-[#18181B] bg-[#5EEAD4] px-2.5 py-1 font-display text-xs font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B] transition-all hover:bg-[#99F6E4] active:translate-y-0.5"
            >
              <Navigation className="h-3 w-3" />
              My Level ({currentLevel})
            </button>
          </div>

          {/* Tamper-Proof Save Key Backup & Cross-Device Restore */}
          <div className="flex flex-col gap-1.5 rounded-xl border-2 border-[#18181B] bg-[#FFFDF7] p-2 shadow-[2px_2px_0px_#18181B] sm:flex-row sm:items-center">
            <button
              type="button"
              disabled={exportBusy}
              onClick={handleCopyKeyClick}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border-2 border-[#18181B] bg-[#FACC15] px-3 py-1.5 font-display text-xs font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B] transition-all hover:bg-[#FEF08A] active:translate-y-0.5 disabled:opacity-50"
            >
              {copiedKey ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#16A34A] stroke-[2.75]" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy Save Key
                </>
              )}
            </button>

            <form
              onSubmit={handleImportSubmit}
              className="flex min-w-0 flex-1 items-center gap-1.5"
            >
              <div className="relative min-w-0 flex-1">
                <KeyRound className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
                <input
                  type="text"
                  value={importInput}
                  onChange={(e) => setImportInput(e.target.value)}
                  placeholder="Load Save Key (SS-...)"
                  aria-label="Load Save Key"
                  className="w-full rounded-lg border-2 border-[#18181B] bg-[#F4EFE6] py-1 pr-2.5 pl-8 font-sans text-xs font-semibold text-[#18181B] placeholder-zinc-500 outline-none focus:bg-white"
                />
              </div>
              <button
                type="submit"
                disabled={importBusy || !importInput.trim()}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border-2 border-[#18181B] bg-[#BFDBFE] px-2.5 py-1 font-display text-xs font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B] transition-all hover:bg-[#93C5FD] active:translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Upload className="h-3.5 w-3.5" />
                Load
              </button>
            </form>
          </div>

          {importFeedback && (
            <div
              role="status"
              className={`rounded-lg border-2 border-[#18181B] px-2.5 py-1 font-sans text-xs font-bold ${
                importFeedback.ok
                  ? 'bg-[#DCFCE7] text-[#14532D]'
                  : 'bg-[#FECACA] text-[#7F1D1D]'
              }`}
            >
              {importFeedback.message}
            </div>
          )}
        </div>

        {/* 50-Level Reward Grid */}
        <div
          ref={scrollContainerRef}
          className="flex-1 overflow-y-auto bg-[#FFFDF7] p-3.5 sm:p-4"
        >
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {filteredItems.map((item) => {
              const unlocked = currentLevel >= item.level;
              const slot = CATEGORY_TO_SLOT[item.category];
              const isEquipped = Boolean(slot && equipped[slot] === item.id);
              const isCurrentLevel = item.level === currentLevel;
              const reqXp = xpRequiredForLevel(item.level);

              return (
                <div
                  key={item.id}
                  ref={isCurrentLevel ? currentLevelCardRef : undefined}
                  className={`flex flex-col justify-between gap-2.5 rounded-2xl border-[2.5px] border-[#18181B] p-3 transition-all ${
                    item.isMilestone
                      ? 'bg-[#FFFBEB] shadow-[4px_4px_0px_#18181B]'
                      : unlocked
                        ? 'bg-[#F4EFE6] shadow-[3px_3px_0px_#18181B]'
                        : 'bg-zinc-100 opacity-80 shadow-[2px_2px_0px_#18181B]'
                  } ${
                    isCurrentLevel
                      ? 'ring-2 ring-[#3B4CCA] ring-offset-2 ring-offset-[#FFFDF7]'
                      : ''
                  }`}
                >
                  {/* Card Top Ribbon */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-lg border-2 border-[#18181B] px-2 py-0.5 font-display text-xs font-bold ${
                          item.isMilestone
                            ? 'bg-gradient-to-r from-[#FACC15] to-[#FDE047] text-[#18181B]'
                            : unlocked
                              ? 'bg-[#86EFAC] text-[#18181B]'
                              : 'bg-zinc-200 text-zinc-600'
                        }`}
                      >
                        {item.isMilestone && (
                          <Star className="h-3 w-3 fill-[#18181B]" />
                        )}
                        LVL {item.level}
                      </span>

                      <span className="rounded-md border border-[#18181B]/30 bg-white px-1.5 py-0.5 font-display text-[10px] font-bold text-zinc-700 uppercase">
                        {item.isMilestone
                          ? 'Milestone'
                          : CATEGORY_LABEL[item.category]}
                      </span>
                    </div>

                    <span className="font-sans text-[11px] font-bold text-zinc-500 tabular-nums">
                      {reqXp.toLocaleString()} XP
                    </span>
                  </div>

                  {/* Body */}
                  <div className="flex items-center gap-3">
                    <RewardPreviewBadge item={item} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-display text-sm font-bold text-[#18181B]">
                        {item.name}
                      </div>
                      <p className="line-clamp-2 font-sans text-xs font-medium text-zinc-600">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  {/* Action / Status Footer */}
                  <div className="flex items-center justify-end border-t border-[#18181B]/10 pt-2">
                    {!unlocked ? (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-zinc-400 bg-zinc-200 px-2.5 py-1 font-display text-[11px] font-bold text-zinc-600">
                        <Lock className="h-3 w-3" />
                        Locked
                      </span>
                    ) : slot ? (
                      <button
                        type="button"
                        onClick={() => handleToggleEquip(item)}
                        className={`inline-flex items-center gap-1 rounded-xl border-2 border-[#18181B] px-3 py-1 font-display text-xs font-bold shadow-[2px_2px_0px_#18181B] transition-all active:translate-y-0.5 ${
                          isEquipped
                            ? 'bg-[#22C55E] text-white'
                            : 'bg-[#FFFDF7] text-[#18181B] hover:bg-[#FEF08A]'
                        }`}
                      >
                        {isEquipped ? (
                          <>
                            <Check className="h-3.5 w-3.5 stroke-[2.75]" />
                            Equipped
                          </>
                        ) : (
                          'Equip'
                        )}
                      </button>
                    ) : item.category === 'brush' ? (
                      <span className="inline-flex items-center gap-1 rounded-lg border-2 border-[#18181B] bg-[#DDD6FE] px-2.5 py-1 font-display text-[11px] font-bold text-[#18181B]">
                        <Paintbrush className="h-3 w-3" />
                        Ready in Toolbar
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-lg border-2 border-[#18181B] bg-[#FEF08A] px-2.5 py-1 font-display text-[11px] font-bold text-[#18181B]">
                        <Check className="h-3 w-3 stroke-[2.75]" />
                        Passive Active
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
