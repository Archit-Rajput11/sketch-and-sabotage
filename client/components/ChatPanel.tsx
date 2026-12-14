'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Bug,
  Flame,
  Gift,
  Grid2x2,
  PenTool,
  RotateCcw,
  Send,
  Snowflake,
  Sparkles,
  Timer,
  Zap,
} from 'lucide-react';
import { REWARD_BY_ID } from '@/lib/progression';
import { ChatMessage, SabotageId } from '@/types/drawing';

interface ChatPanelProps {
  messages: ChatMessage[];
  isDrawer: boolean;
  hasGuessed: boolean;
  isDrawingPhase: boolean;
  onSendGuess: (text: string) => void;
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

export default function ChatPanel({
  messages,
  isDrawer,
  hasGuessed,
  isDrawingPhase,
  onSendGuess,
}: ChatPanelProps) {
  const [input, setInput] = useState('');
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages]);

  const inputDisabled = isDrawingPhase && (isDrawer || hasGuessed);
  const placeholder = !isDrawingPhase
    ? 'Chat...'
    : isDrawer
      ? 'Drawing...'
      : hasGuessed
        ? 'Guessed!'
        : 'Type guess...';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || inputDisabled) return;
    onSendGuess(trimmed);
    setInput('');
  };

  return (
    <aside
      aria-label="Guess Feed"
      className="flex h-[144px] min-h-0 flex-col rounded-2xl border-[2.5px] border-[#18181B] bg-[#FFFDF7] p-2 text-[#18181B] shadow-[4px_4px_0px_#18181B] lg:h-full lg:w-[272px] lg:p-2.5"
    >
      {/* Feed starts cleanly at top with zero header clutter */}
      <div
        ref={listRef}
        className="flex-1 space-y-1 overflow-y-auto pr-1 text-xs"
      >
        {messages.map((msg) => {
          if (msg.type === 'sabotage') {
            const Icon = msg.sabotageId
              ? SABOTAGE_ICONS[msg.sabotageId]
              : Flame;
            const isChaosBanner =
              msg.senderEquipped?.sabotageEffect === 'sabotage-chaos';
            return (
              <div
                key={msg.id}
                className={`inline-flex max-w-full items-center gap-1.5 rounded-lg border-2 px-2 py-0.5 font-display text-[11px] font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B] ${
                  isChaosBanner
                    ? 'animate-shake-alert border-[#991B1B] bg-gradient-to-r from-[#FCA5A5] via-[#FDBA74] to-[#FDE047]'
                    : 'border-[#18181B] bg-[#F9A8D4]'
                }`}
              >
                {isChaosBanner && (
                  <Flame className="h-3.5 w-3.5 shrink-0 fill-[#DC2626] text-[#991B1B]" />
                )}
                <Icon className="h-3.5 w-3.5 shrink-0 stroke-[2.5]" />
                <span className="truncate">{msg.text}</span>
              </div>
            );
          }

          if (msg.type === 'correct') {
            const isGoldenFlash =
              msg.senderEquipped?.guessEffect === 'guess-golden-flash';
            return (
              <div
                key={msg.id}
                className={`inline-flex max-w-full items-center gap-1 rounded-lg border-2 px-2 py-0.5 font-display text-[11px] font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B] ${
                  isGoldenFlash
                    ? 'border-[#A16207] bg-gradient-to-r from-[#FEF08A] via-[#FACC15] to-[#FEF08A]'
                    : 'border-[#18181B] bg-[#86EFAC]'
                }`}
              >
                {isGoldenFlash && (
                  <Sparkles className="h-3.5 w-3.5 shrink-0 fill-[#FFFDF7] text-[#A16207]" />
                )}
                <span className="truncate">{msg.text}</span>
              </div>
            );
          }

          if (msg.type === 'close') {
            return (
              <div
                key={msg.id}
                className="inline-flex max-w-full items-center rounded-lg border-2 border-[#18181B] bg-[#FEF08A] px-2 py-0.5 font-display text-[11px] font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B]"
              >
                {msg.text}
              </div>
            );
          }

          if (msg.type === 'system') {
            return (
              <div
                key={msg.id}
                className="inline-flex max-w-full items-center rounded-md bg-[#F4EFE6] px-2 py-0.5 font-sans text-[11px] font-bold text-zinc-700"
              >
                <span className="truncate">{msg.text}</span>
              </div>
            );
          }

          const chatColorHex = msg.senderEquipped?.chatColor
            ? REWARD_BY_ID.get(msg.senderEquipped.chatColor)?.previewValue
            : undefined;
          const nameEffect = msg.senderEquipped?.nameEffect;
          const senderNameClass =
            nameEffect === 'name-prismatic'
              ? 'animate-prismatic font-extrabold'
              : nameEffect === 'name-neon'
                ? 'name-neon-plate font-extrabold'
                : 'font-bold text-[#3B4CCA]';
          const isMythicSender = msg.senderEquipped?.aura === 'aura-mythic';

          return (
            <div
              key={msg.id}
              className="px-1 py-0.5 font-sans text-xs leading-snug text-[#18181B]"
            >
              {isMythicSender && (
                <span
                  title="Level 50 Mythic"
                  className="mr-1 inline-block rounded border border-[#18181B] bg-[#FACC15] px-1 py-px font-display text-[9px] font-bold leading-none text-[#18181B]"
                >
                  ★50
                </span>
              )}
              <span className={`mr-1.5 ${senderNameClass}`}>
                {msg.senderName}:
              </span>
              <span
                style={chatColorHex ? { color: chatColorHex } : undefined}
                className={`break-words ${chatColorHex ? 'font-bold' : 'font-medium'}`}
              >
                {msg.text}
              </span>
            </div>
          );
        })}
      </div>

      {/* Guess Input */}
      <form onSubmit={handleSubmit} className="mt-1.5 flex shrink-0 gap-1.5">
        <input
          type="text"
          maxLength={80}
          disabled={inputDisabled}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={placeholder}
          aria-label="Guess chat input"
          className="min-w-0 flex-1 rounded-xl border-2 border-[#18181B] bg-[#F4EFE6] px-2.5 py-1.5 font-sans text-xs font-semibold text-[#18181B] placeholder-zinc-500 outline-none focus:bg-white disabled:cursor-not-allowed disabled:opacity-55"
        />
        <button
          type="submit"
          disabled={inputDisabled || !input.trim()}
          aria-label="Send guess"
          className="flex items-center justify-center rounded-xl border-2 border-[#18181B] bg-[#FACC15] px-3 text-[#18181B] shadow-[2px_2px_0px_#18181B] transition-all hover:bg-[#FDE047] active:translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Send className="h-3.5 w-3.5 stroke-[2.5]" />
        </button>
      </form>
    </aside>
  );
}
