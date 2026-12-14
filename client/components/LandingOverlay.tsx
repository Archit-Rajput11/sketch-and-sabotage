'use client';

import React, { useEffect, useState } from 'react';
import {
  Award,
  FlaskConical,
  KeyRound,
  Lock,
  Palette,
  Play,
  Sparkles,
  Users,
} from 'lucide-react';
import { getLevelFromXp, getRewardPreview, type EquippedLoadout } from '@/lib/progression';
import { SOCKET_URL } from '@/lib/socket';

const STORAGE_SAVED_NICKNAME = 'ss_saved_nickname_v1';

const NICK_ADJECTIVES = [
  'Neon',
  'Pixel',
  'Ink',
  'Turbo',
  'Hyper',
  'Cosmic',
  'Frost',
  'Spicy',
  'Mighty',
  'Sneaky',
  'Chaotic',
  'Retro',
];

const NICK_NOUNS = [
  'Fox',
  'Ninja',
  'Viper',
  'Brush',
  'Panda',
  'Spark',
  'Doodle',
  'Knight',
  'Comet',
  'Wizard',
  'Ghost',
  'Otter',
];

function generateRandomNickname(): string {
  const adj =
    NICK_ADJECTIVES[Math.floor(Math.random() * NICK_ADJECTIVES.length)];
  const noun = NICK_NOUNS[Math.floor(Math.random() * NICK_NOUNS.length)];
  const num = String(Math.floor(Math.random() * 100)).padStart(2, '0');
  return `${adj}${noun}${num}`.slice(0, 18);
}

interface LandingOverlayProps {
  initialName: string;
  initialRoomCode: string;
  isConnected: boolean;
  errorMessage: string | null;
  playerXp: number;
  equipped: EquippedLoadout;
  onQuickPlay: (name: string) => void;
  onCreatePrivate: (name: string) => void;
  onJoinCode: (name: string, code: string) => void;
  onOpenSandbox: () => void;
  onOpenLocker: () => void;
}

export default function LandingOverlay({
  initialName,
  initialRoomCode,
  isConnected,
  errorMessage,
  playerXp,
  equipped,
  onQuickPlay,
  onCreatePrivate,
  onJoinCode,
  onOpenSandbox,
  onOpenLocker,
}: LandingOverlayProps) {
  const [fallbackNick] = useState<string>(() => generateRandomNickname());
  const [playerName, setPlayerName] = useState<string>(() => {
    if (initialName.trim()) return initialName;
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem(STORAGE_SAVED_NICKNAME);
      if (saved && saved.trim()) return saved.trim().slice(0, 18);
    }
    return fallbackNick;
  });
  const [roomCode, setRoomCode] = useState(initialRoomCode);

  const safeName = playerName.trim() || fallbackNick;
  const cleanCode = roomCode.trim().toUpperCase();
  const playerLevel = getLevelFromXp(playerXp);
  const avatarEmoji = getRewardPreview(equipped.avatar) ?? '✏️';

  // Non-blocking Render cold-start wake-up ping as soon as landing mounts
  useEffect(() => {
    const controller = new AbortController();
    fetch(`${SOCKET_URL}/health`, {
      method: 'GET',
      mode: 'cors',
      cache: 'no-store',
      signal: controller.signal,
    }).catch(() => {
      // Non-blocking best-effort wake-up ping
    });
    return () => controller.abort();
  }, []);

  return (
    <div className="tabletop-bg relative flex h-dvh w-screen items-center justify-center overflow-hidden p-3 text-[#18181B]">
      {/* Top-corner cold-start / connection status pill */}
      <div className="absolute top-3 right-3 z-20">
        <span
          role="status"
          aria-live="polite"
          className={`inline-flex items-center gap-1.5 rounded-full border-[2.5px] border-[#18181B] px-3 py-1 font-display text-xs font-bold shadow-[3px_3px_0px_#18181B] transition-colors ${
            isConnected
              ? 'bg-[#86EFAC] text-[#18181B]'
              : 'animate-pulse bg-[#FDE047] text-[#18181B]'
          }`}
        >
          <span
            className={`h-2.5 w-2.5 rounded-full border border-[#18181B] ${
              isConnected ? 'bg-[#16A34A]' : 'bg-[#D97706]'
            }`}
          />
          {isConnected ? 'Arena Online' : 'Waking Arena...'}
        </span>
      </div>

      <div className="relative w-full max-w-md rounded-2xl border-[2.5px] border-[#18181B] bg-[#FFFDF7] p-5 shadow-[6px_6px_0px_#18181B] sm:p-6">
        {/* Decorative top masking tape */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-3 left-1/2 h-6 w-24 -translate-x-1/2 -rotate-2 rounded-sm border-2 border-[#18181B] bg-[#FDE68A] shadow-[2px_2px_0px_#18181B]"
        />

        {/* Title Lockup */}
        <div className="mt-1 mb-5 flex items-center justify-between border-b-[2.5px] border-[#18181B]/15 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border-[2.5px] border-[#18181B] bg-[#FACC15] text-[#18181B] shadow-[3px_3px_0px_#18181B]">
              <Palette className="h-6 w-6 stroke-[2.5]" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-[#18181B] sm:text-[26px]">
                Sketch <span className="text-[#EC4899]">&amp;</span> Sabotage
              </h1>
              <p className="font-sans text-xs font-semibold text-zinc-600">
                Draw fast • Guess faster • Sabotage friends
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenLocker}
            title="Open 50-Level Profile & Rewards Locker"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border-2 border-[#18181B] bg-[#FACC15] px-2.5 py-1 font-display text-xs font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B] transition-all hover:bg-[#FEF08A] active:translate-y-0.5"
          >
            <span>{avatarEmoji}</span>
            <span>Lvl {playerLevel}</span>
            <Award className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Error banner */}
        {errorMessage && (
          <div
            role="alert"
            className="mb-4 rounded-xl border-2 border-[#18181B] bg-[#FECACA] px-3 py-2 font-sans text-xs font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B]"
          >
            {errorMessage}
          </div>
        )}

        {/* Nickname Input */}
        <div className="mb-4">
          <label
            htmlFor="player-name"
            className="mb-1.5 block font-display text-xs font-bold tracking-wide text-[#18181B] uppercase"
          >
            Your Sketchbook Name
          </label>
          <input
            id="player-name"
            type="text"
            maxLength={18}
            value={playerName}
            onChange={(e) => {
              const val = e.target.value;
              setPlayerName(val);
              if (typeof window !== 'undefined') {
                const cleaned = val.trim();
                if (cleaned) {
                  window.localStorage.setItem(
                    STORAGE_SAVED_NICKNAME,
                    cleaned.slice(0, 18)
                  );
                } else {
                  window.localStorage.removeItem(STORAGE_SAVED_NICKNAME);
                }
              }
            }}
            placeholder="Enter your nickname..."
            className="w-full rounded-xl border-[2.5px] border-[#18181B] bg-[#F4EFE6] px-3.5 py-2.5 font-sans text-sm font-bold text-[#18181B] placeholder-zinc-500 shadow-[2px_2px_0px_#18181B] outline-none transition-colors focus:bg-white"
          />
        </div>

        {/* Quick Play & Private Room */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            disabled={!isConnected}
            onClick={() => onQuickPlay(safeName)}
            className="flex items-center justify-center gap-2 rounded-xl border-[2.5px] border-[#18181B] bg-[#FACC15] px-4 py-3 font-display text-sm font-bold tracking-wide text-[#18181B] uppercase shadow-[4px_4px_0px_#18181B] transition-all hover:bg-[#FDE047] active:translate-y-1 active:shadow-[1px_1px_0px_#18181B] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Play className="h-4 w-4 fill-current" />
            {isConnected ? 'Quick Play' : 'Connecting...'}
          </button>

          <button
            type="button"
            disabled={!isConnected}
            onClick={() => onCreatePrivate(safeName)}
            className="flex items-center justify-center gap-2 rounded-xl border-[2.5px] border-[#18181B] bg-[#F472B6] px-4 py-3 font-display text-sm font-bold tracking-wide text-[#18181B] uppercase shadow-[4px_4px_0px_#18181B] transition-all hover:bg-[#F9A8D4] active:translate-y-1 active:shadow-[1px_1px_0px_#18181B] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Lock className="h-4 w-4 stroke-[2.5]" />
            {isConnected ? 'Private Room' : 'Connecting...'}
          </button>
        </div>

        {/* Divider */}
        <div className="my-4 flex items-center gap-2.5">
          <div className="h-[2px] flex-1 bg-[#18181B]/15" />
          <span className="font-display text-[11px] font-bold tracking-wider text-zinc-600 uppercase">
            Or Join Invite Code
          </span>
          <div className="h-[2px] flex-1 bg-[#18181B]/15" />
        </div>

        {/* Join by 5-Char Code */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (cleanCode.length === 5 && isConnected) {
              onJoinCode(safeName, cleanCode);
            }
          }}
          className="flex gap-2"
        >
          <div className="relative flex-1">
            <KeyRound className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-600" />
            <input
              type="text"
              maxLength={5}
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              placeholder="XK92A"
              aria-label="5-character room code"
              className="w-full rounded-xl border-[2.5px] border-[#18181B] bg-[#F4EFE6] py-2.5 pr-3 pl-9 font-mono text-sm font-bold tracking-[0.22em] text-[#18181B] uppercase placeholder-zinc-400 shadow-[2px_2px_0px_#18181B] outline-none focus:bg-white"
            />
          </div>
          <button
            type="submit"
            disabled={!isConnected || cleanCode.length !== 5}
            className="flex items-center gap-1.5 rounded-xl border-[2.5px] border-[#18181B] bg-[#5EEAD4] px-4 py-2.5 font-display text-sm font-bold text-[#18181B] uppercase shadow-[3px_3px_0px_#18181B] transition-all hover:bg-[#99F6E4] active:translate-y-1 active:shadow-[1px_1px_0px_#18181B] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Users className="h-4 w-4 stroke-[2.5]" />
            Join
          </button>
        </form>

        {/* Footer info + Solo Lab link */}
        <div className="mt-5 flex items-center justify-between border-t-[2.5px] border-[#18181B]/15 pt-3">
          <div className="flex items-center gap-1.5 font-sans text-xs font-semibold text-zinc-700">
            <Sparkles className="h-4 w-4 text-[#F59E0B]" />
            <span>Up to 12 players • 100 Ink Coins</span>
          </div>

          <button
            type="button"
            onClick={onOpenSandbox}
            className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#18181B] bg-[#F4EFE6] px-2.5 py-1 font-display text-xs font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B] transition-all hover:bg-[#FEF08A] active:translate-y-0.5"
          >
            <FlaskConical className="h-3.5 w-3.5 text-[#8B5CF6]" />
            Solo Lab
          </button>
        </div>
      </div>
    </div>
  );
}
