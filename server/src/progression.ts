import crypto from 'node:crypto';

export type RewardCategory =
  | 'avatar'
  | 'title'
  | 'chatColor'
  | 'brush'
  | 'frame'
  | 'nameEffect'
  | 'guessEffect'
  | 'aura';

export interface RewardItem {
  level: number;
  id: string;
  name: string;
  description: string;
  category: RewardCategory;
  isMilestone: boolean;
  previewValue: string;
}

export interface EquippedLoadout {
  avatar: string;
  title: string | null;
  chatColor: string | null;
  frame: string | null;
  nameEffect: string | null;
  guessEffect: string | null;
  aura: string | null;
}

export interface PlayerMatchProgression {
  playerId: string;
  previousXp: number;
  xpEarned: number;
  newXp: number;
  previousLevel: number;
  newLevel: number;
  wordsGuessedCount: number;
  drawingsGuessedCount: number;
  roundsPlayed: number;
  guessXp: number;
  drawXp: number;
  completionXp: number;
  unlockedRewards: RewardItem[];
  saveKey?: string;
}

export interface SaveKeyPayload {
  xp: number;
  level: number;
  wordsGuessed: number;
  drawingsGuessed: number;
  matchesPlayed: number;
  equipped: EquippedLoadout;
}

const SAVE_SECRET =
  process.env.SAVE_SECRET || 'sketch-sabotage-prod-secret-2026';

export const MAX_LEVEL = 50;

export const DEFAULT_EQUIPPED_LOADOUT: EquippedLoadout = {
  avatar: 'avatar-pencil',
  title: null,
  chatColor: null,
  frame: null,
  nameEffect: null,
  guessEffect: null,
  aura: null,
};

export function xpRequiredForLevel(level: number): number {
  if (level <= 1) return 0;
  const clamped = Math.min(MAX_LEVEL, Math.floor(level));
  return Math.floor(150 * Math.pow(clamped - 1, 1.35));
}

export function getLevelFromXp(xp: number): number {
  const safeXp = Math.max(0, Math.floor(xp));
  let lvl = 1;
  for (let i = 2; i <= MAX_LEVEL; i++) {
    if (safeXp >= xpRequiredForLevel(i)) {
      lvl = i;
    } else {
      break;
    }
  }
  return lvl;
}

export const REWARD_CATALOG: RewardItem[] = [
  { level: 1, id: 'avatar-pencil', name: 'Pencil', description: 'Starter artist avatar', category: 'avatar', isMilestone: false, previewValue: '✏️' },
  { level: 2, id: 'avatar-ghost', name: 'Ghost', description: 'Spooky sketcher avatar', category: 'avatar', isMilestone: false, previewValue: '👻' },
  { level: 3, id: 'title-sketcher', name: 'Sketcher', description: 'Equipped profile title', category: 'title', isMilestone: false, previewValue: 'Sketcher' },
  { level: 4, id: 'avatar-flame', name: 'Flame', description: 'Hot streak avatar', category: 'avatar', isMilestone: false, previewValue: '🔥' },
  { level: 5, id: 'guess-golden-flash', name: 'Golden Guess Flash', description: 'Gleaming gold border + sparkle burst on correct guesses', category: 'guessEffect', isMilestone: true, previewValue: '✨' },

  { level: 6, id: 'title-mind-reader', name: 'Mind Reader', description: 'Equipped profile title', category: 'title', isMilestone: false, previewValue: 'Mind Reader' },
  { level: 7, id: 'avatar-lightning', name: 'Lightning', description: 'High-voltage avatar', category: 'avatar', isMilestone: false, previewValue: '⚡' },
  { level: 8, id: 'title-fast-sketch', name: 'Fast Sketch', description: 'Equipped profile title', category: 'title', isMilestone: false, previewValue: 'Fast Sketch' },
  { level: 9, id: 'avatar-alien', name: 'Alien', description: 'Out-of-this-world avatar', category: 'avatar', isMilestone: false, previewValue: '👽' },
  { level: 10, id: 'name-neon', name: 'Neon Nameplate', description: 'Glowing electric-cyan & amber aura on your username', category: 'nameEffect', isMilestone: true, previewValue: 'Neon' },

  { level: 11, id: 'title-speedster', name: 'Speedster', description: 'Equipped profile title', category: 'title', isMilestone: false, previewValue: 'Speedster' },
  { level: 12, id: 'avatar-fox', name: 'Fox', description: 'Clever fox avatar', category: 'avatar', isMilestone: false, previewValue: '🦊' },
  { level: 13, id: 'title-speed-drawer', name: 'Speed Drawer', description: 'Equipped profile title', category: 'title', isMilestone: false, previewValue: 'Speed Drawer' },
  { level: 14, id: 'avatar-robot', name: 'Robot', description: 'Mecha artist avatar', category: 'avatar', isMilestone: false, previewValue: '🤖' },
  { level: 15, id: 'brush-rainbow', name: 'Rainbow Marker Brush', description: 'Animated multi-color cycling marker synced live to all players', category: 'brush', isMilestone: true, previewValue: 'rainbow' },

  { level: 16, id: 'title-artiste', name: 'Artiste', description: 'Equipped profile title', category: 'title', isMilestone: false, previewValue: 'Artiste' },
  { level: 17, id: 'avatar-skull', name: 'Skull', description: 'Edgy skull avatar', category: 'avatar', isMilestone: false, previewValue: '💀' },
  { level: 18, id: 'title-ink-master', name: 'Ink Master', description: 'Equipped profile title', category: 'title', isMilestone: false, previewValue: 'Ink Master' },
  { level: 19, id: 'avatar-dragon', name: 'Dragon', description: 'Fierce dragon avatar', category: 'avatar', isMilestone: false, previewValue: '🐉' },
  { level: 20, id: 'frame-emerald', name: 'Emerald Tactile Frame', description: 'Thick emerald & ink-bordered frame around your avatar', category: 'frame', isMilestone: true, previewValue: '#10B981' },

  { level: 21, id: 'color-cobalt', name: 'Cobalt Chat Ink', description: 'Bold cobalt blue text on your chat guesses', category: 'chatColor', isMilestone: false, previewValue: '#2563EB' },
  { level: 22, id: 'avatar-frog', name: 'Frog', description: 'Clever frog avatar', category: 'avatar', isMilestone: false, previewValue: '🐸' },
  { level: 23, id: 'avatar-ninja', name: 'Ninja', description: 'Stealth artist avatar', category: 'avatar', isMilestone: false, previewValue: '🥷' },
  { level: 24, id: 'color-emerald', name: 'Emerald Chat Ink', description: 'Crisp emerald green text on your chat guesses', category: 'chatColor', isMilestone: false, previewValue: '#059669' },
  { level: 25, id: 'frame-neon-pink', name: 'Neon Pink Frame', description: 'Vibrant hot-pink & ink frame around your avatar', category: 'frame', isMilestone: true, previewValue: '#EC4899' },

  { level: 26, id: 'title-doodle-wizard', name: 'Doodle Wizard', description: 'Equipped profile title', category: 'title', isMilestone: false, previewValue: 'Doodle Wizard' },
  { level: 27, id: 'color-tangerine', name: 'Tangerine Chat Ink', description: 'Vibrant tangerine text on your chat guesses', category: 'chatColor', isMilestone: false, previewValue: '#EA580C' },
  { level: 28, id: 'avatar-unicorn', name: 'Unicorn', description: 'Magical unicorn avatar', category: 'avatar', isMilestone: false, previewValue: '🦄' },
  { level: 29, id: 'title-mastermind', name: 'Mastermind', description: 'Equipped profile title', category: 'title', isMilestone: false, previewValue: 'Mastermind' },
  { level: 30, id: 'brush-neon-glow', name: 'Neon Glow Brush', description: 'Glowing neon highlighter brush synced live to all players', category: 'brush', isMilestone: true, previewValue: 'neon' },

  { level: 31, id: 'avatar-astronaut', name: 'Astronaut', description: 'Zero-G artist avatar', category: 'avatar', isMilestone: false, previewValue: '👨‍🚀' },
  { level: 32, id: 'color-violet', name: 'Violet Chat Ink', description: 'Electric violet text on your chat guesses', category: 'chatColor', isMilestone: false, previewValue: '#7C3AED' },
  { level: 33, id: 'avatar-tiger', name: 'Tiger', description: 'Fierce tiger avatar', category: 'avatar', isMilestone: false, previewValue: '🐯' },
  { level: 34, id: 'title-meme-lord', name: 'Meme Lord', description: 'Equipped profile title', category: 'title', isMilestone: false, previewValue: 'Meme Lord' },
  { level: 35, id: 'frame-royal-gold', name: 'Royal Gold Crown Frame', description: 'Gold crown emblem + thick gold frame around your avatar', category: 'frame', isMilestone: true, previewValue: '#FACC15' },

  { level: 36, id: 'avatar-cat', name: 'Cat', description: 'Cool cat avatar', category: 'avatar', isMilestone: false, previewValue: '🐱' },
  { level: 37, id: 'color-crimson', name: 'Crimson Chat Ink', description: 'Bold crimson text on your chat guesses', category: 'chatColor', isMilestone: false, previewValue: '#DC2626' },
  { level: 38, id: 'title-pixel-knight', name: 'Pixel Knight', description: 'Equipped profile title', category: 'title', isMilestone: false, previewValue: 'Pixel Knight' },
  { level: 39, id: 'avatar-octopus', name: 'Octopus', description: 'Multi-brush octopus avatar', category: 'avatar', isMilestone: false, previewValue: '🐙' },
  { level: 40, id: 'name-prismatic', name: 'Prismatic Gradient Name', description: 'Animated multi-color gradient text on your username', category: 'nameEffect', isMilestone: true, previewValue: 'Prismatic' },

  { level: 41, id: 'title-ink-baron', name: 'Ink Baron', description: 'Equipped profile title', category: 'title', isMilestone: false, previewValue: 'Ink Baron' },
  { level: 42, id: 'color-gold', name: 'Gold Chat Ink', description: 'Radiant gold text on your chat guesses', category: 'chatColor', isMilestone: false, previewValue: '#CA8A04' },
  { level: 43, id: 'avatar-phoenix', name: 'Phoenix', description: 'Mythic bird avatar', category: 'avatar', isMilestone: false, previewValue: '🦅' },
  { level: 44, id: 'color-cyan', name: 'Cyan Chat Ink', description: 'Crisp cyan text on your chat guesses', category: 'chatColor', isMilestone: false, previewValue: '#0891B2' },
  { level: 45, id: 'brush-galaxy', name: 'Galaxy Cosmic Brush', description: 'Animated cosmic purple & magenta shifting brush synced live', category: 'brush', isMilestone: true, previewValue: 'galaxy' },

  { level: 46, id: 'title-brush-legend', name: 'Brush Legend', description: 'Equipped profile title', category: 'title', isMilestone: false, previewValue: 'Brush Legend' },
  { level: 47, id: 'avatar-crown', name: 'Royal Crown', description: 'Golden crown avatar', category: 'avatar', isMilestone: false, previewValue: '👑' },
  { level: 48, id: 'avatar-wizard', name: 'Wizard', description: 'Mystic artist avatar', category: 'avatar', isMilestone: false, previewValue: '🧙' },
  { level: 49, id: 'title-mythic-contender', name: 'Mythic Contender', description: 'Equipped profile title', category: 'title', isMilestone: false, previewValue: 'Mythic Contender' },
  { level: 50, id: 'aura-mythic', name: 'Grandmaster Mythic Aura', description: 'Animated rainbow-gold aura + [LVL 50 MYTHIC] badge + podium confetti', category: 'aura', isMilestone: true, previewValue: 'MYTHIC' },
];

export const REWARD_BY_ID = new Map<string, RewardItem>(
  REWARD_CATALOG.map((item) => [item.id, item])
);

export function sanitizeEquippedLoadout(
  level: number,
  raw?: Partial<EquippedLoadout> | null
): EquippedLoadout {
  const isUnlocked = (
    id: string | null | undefined,
    expectedCategory: RewardCategory
  ): string | null => {
    if (!id) return null;
    const item = REWARD_BY_ID.get(id);
    if (!item || item.category !== expectedCategory) return null;
    if (level < item.level) return null;
    return item.id;
  };

  const avatar = isUnlocked(raw?.avatar, 'avatar') ?? 'avatar-pencil';
  return {
    avatar,
    title: isUnlocked(raw?.title, 'title'),
    chatColor: isUnlocked(raw?.chatColor, 'chatColor'),
    frame: isUnlocked(raw?.frame, 'frame'),
    nameEffect: isUnlocked(raw?.nameEffect, 'nameEffect'),
    guessEffect: isUnlocked(raw?.guessEffect, 'guessEffect'),
    aura: isUnlocked(raw?.aura, 'aura'),
  };
}

export function getAvatarEmojiFromEquipped(
  equipped?: EquippedLoadout | null,
  fallback = '✏️'
): string {
  if (!equipped?.avatar) return fallback;
  return REWARD_BY_ID.get(equipped.avatar)?.previewValue ?? fallback;
}

export function calculateMatchXp(stats: {
  wordsGuessedCount: number;
  drawingsGuessedCount: number;
  roundsPlayed: number;
}): {
  guessXp: number;
  drawXp: number;
  completionXp: number;
  totalXp: number;
} {
  const guessXp = stats.wordsGuessedCount * 40;
  const drawXp = stats.drawingsGuessedCount * 30;
  const completionXp = 75 + stats.roundsPlayed * 10;
  return {
    guessXp,
    drawXp,
    completionXp,
    totalXp: guessXp + drawXp + completionXp,
  };
}

function clampNonNegInt(val: unknown, max = 5_000_000): number {
  const num = Math.floor(Number(val) || 0);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.min(max, num);
}

export type SignableSaveInput = Omit<Partial<SaveKeyPayload>, 'equipped'> & {
  equipped?: Partial<EquippedLoadout> | null;
};

export function sanitizeSavePayload(
  raw?: SignableSaveInput | null
): SaveKeyPayload {
  const xp = clampNonNegInt(raw?.xp, 5_000_000);
  const level = getLevelFromXp(xp);
  return {
    xp,
    level,
    wordsGuessed: clampNonNegInt(raw?.wordsGuessed, 1_000_000),
    drawingsGuessed: clampNonNegInt(raw?.drawingsGuessed, 1_000_000),
    matchesPlayed: clampNonNegInt(raw?.matchesPlayed, 1_000_000),
    equipped: sanitizeEquippedLoadout(level, raw?.equipped),
  };
}

export function signSaveKey(raw?: SignableSaveInput | null): {
  saveKey: string;
  profile: SaveKeyPayload;
} {
  const profile = sanitizeSavePayload(raw);
  const payloadB64 = Buffer.from(JSON.stringify(profile), 'utf8').toString(
    'base64url'
  );
  const sig = crypto
    .createHmac('sha256', SAVE_SECRET)
    .update(payloadB64)
    .digest('base64url');
  return {
    saveKey: `SS-${payloadB64}.${sig}`,
    profile,
  };
}

export function verifySaveKey(
  rawKey: string
):
  | { valid: true; saveKey: string; profile: SaveKeyPayload }
  | { valid: false; error: string } {
  const trimmed = String(rawKey ?? '').trim();
  if (!trimmed.startsWith('SS-')) {
    return { valid: false, error: 'Save Key must start with "SS-".' };
  }

  const body = trimmed.slice(3);
  const dotIdx = body.indexOf('.');
  if (dotIdx <= 0 || dotIdx === body.length - 1) {
    return { valid: false, error: 'Malformed Save Key format.' };
  }

  const payloadB64 = body.slice(0, dotIdx);
  const providedSig = body.slice(dotIdx + 1);
  if (!payloadB64 || !providedSig || providedSig.includes('.')) {
    return { valid: false, error: 'Malformed Save Key signature.' };
  }

  const expectedSig = crypto
    .createHmac('sha256', SAVE_SECRET)
    .update(payloadB64)
    .digest('base64url');

  const providedBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return { valid: false, error: 'Invalid or tampered Save Key.' };
  }

  try {
    const decoded = Buffer.from(payloadB64, 'base64url').toString('utf8');
    const parsed = JSON.parse(decoded) as Partial<SaveKeyPayload>;
    const profile = sanitizeSavePayload(parsed);
    return {
      valid: true,
      saveKey: trimmed,
      profile,
    };
  } catch {
    return { valid: false, error: 'Corrupted Save Key payload.' };
  }
}
