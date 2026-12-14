import type { EquippedLoadout, PlayerMatchProgression } from '@/lib/progression';

export interface NormalizedPoint {
  x: number; // 0.0 to 1.0 relative to canvas width
  y: number; // 0.0 to 1.0 relative to canvas height
}

export type ToolType = 'brush' | 'eraser' | 'fill';

export type BrushSizeKey = 'S' | 'M' | 'L' | 'XL';
export type BrushStyle = 'solid' | 'rainbow' | 'neon' | 'galaxy';

export interface ColorSwatch {
  name: string;
  hex: string;
}

export interface StrokeAction {
  id: string;
  type: 'stroke';
  tool: 'brush' | 'eraser';
  color: string;
  sizeKey: BrushSizeKey;
  /** Normalized diameter relative to canvas width (0.0 to 1.0) */
  normalizedSize: number;
  brushStyle?: BrushStyle;
  points: NormalizedPoint[];
  isGhost: boolean;
  createdAt: number;
  relativeTimeMs?: number;
}

export interface FillAction {
  id: string;
  type: 'fill';
  point: NormalizedPoint;
  color: string;
  isGhost: boolean;
  createdAt: number;
  relativeTimeMs?: number;
}

export type CanvasAction = StrokeAction | FillAction;

export type StandardSabotageId =
  | 'hijackPen'
  | 'inkRoomba'
  | 'slipperyIce'
  | 'kaleidoscope'
  | 'flipWorld';

export type RareSabotageId = 'double_trouble' | 'freebie' | 'rush_hour';

export type SabotageId = StandardSabotageId | RareSabotageId;

export interface SabotageTimers {
  hijackPen: number; // timestamp (ms) when effect expires, or 0 if inactive
  inkRoomba: number;
  slipperyIce: number;
  kaleidoscope: number;
  flipWorld: number;
  double_trouble: number;
  freebie: number;
  rush_hour: number;
}

export interface SabotageHandCard {
  slotIndex: number;
  powerId: SabotageId;
  label: string;
  shortLabel: string;
  shortDesc: string;
  cost: number;
  isRare: boolean;
  targetPowerId?: StandardSabotageId;
  used: boolean;
}

export interface RoombaState {
  id: string;
  active: boolean;
  startedAt: number;
  vx: number;
  vy: number;
  radius: number;
  squashes: number;
  maxSquashes: number;
}

export interface SabotageMeta {
  id: SabotageId;
  label: string;
  shortLabel: string;
  shortDesc: string;
  accentColor: string;
  cost: number;
  durationMs: number;
  isRare?: boolean;
}

export type GamePhase =
  | 'LOBBY'
  | 'CATEGORY_VOTE'
  | 'WORD_SELECT'
  | 'DRAWING'
  | 'ROUND_END'
  | 'GAME_OVER';

export type WordDifficulty = 'Easy' | 'Medium' | 'Hard';
export type DifficultyKey = 'easy' | 'medium' | 'hard';

export type WordCategory =
  | 'Gaming & Esports'
  | 'Memes & Brainrot'
  | 'Social Media'
  | 'Desi Gen Z'
  | 'College & Hostel'
  | 'Anime & OTT'
  | 'Dating & Red Flags'
  | 'Tech & AI'
  | 'Cravings & Street Food'
  | 'Drip & Vibes';

export type VoteCategoryChoice = WordCategory | 'Random Mix';

export type MaxPlayersOption = 4 | 6 | 8 | 10 | 12;
export type TotalRoundsOption = 2 | 3 | 5 | 7;

export interface RoomSettings {
  maxPlayers: MaxPlayersOption;
  totalRounds: TotalRoundsOption;
  allowedDifficulties: DifficultyKey[];
}

export interface WordOption {
  word: string;
  difficulty: WordDifficulty;
  points?: number;
  category?: WordCategory;
}

export interface PublicPlayer {
  id: string;
  name: string;
  avatar: string;
  isBot: boolean;
  score: number;
  roundPoints: number;
  inkCoins: number;
  hasGuessed: boolean;
  isHost: boolean;
  connected: boolean;
  xp: number;
  level: number;
  equipped: EquippedLoadout;
}

export interface ChatMessage {
  id: string;
  type: 'guess' | 'system' | 'close' | 'correct' | 'sabotage';
  senderId?: string;
  senderName?: string;
  senderLevel?: number;
  senderEquipped?: EquippedLoadout;
  sabotageId?: SabotageId;
  text: string;
  timestamp: number;
}

export interface RoundEndSummary {
  secretWord: string;
  drawerName: string;
  roundScores: Array<{
    playerId: string;
    name: string;
    roundPoints: number;
    totalScore: number;
    hasGuessed: boolean;
  }>;
  replayActions: CanvasAction[];
  roundDurationMs: number;
  underFireBonus?: boolean;
  rushHourBonus?: boolean;
}

export interface PublicRoomState {
  roomCode: string;
  isPrivate: boolean;
  roomSettings: RoomSettings;
  phase: GamePhase;
  phaseEndsAt: number | null;
  serverNow: number;
  players: PublicPlayer[];
  drawerId: string | null;
  matchCategory: VoteCategoryChoice | null;
  currentCategory: WordCategory | null;
  categoryVotes: Record<string, VoteCategoryChoice>;
  turnNumber: number;
  totalTurns: number;
  maskedWord: string;
  wordLength: number;
  sabotageTimers: SabotageTimers;
  sabotageCooldownEndsAt: number;
  hijackedById: string | null;
  hijackedByName: string | null;
  roombaState: RoombaState | null;
  roundEndSummary: RoundEndSummary | null;
  gameOverProgression: Record<string, PlayerMatchProgression> | null;
}

export interface StrokeBatchPayload {
  roomCode: string;
  strokeId: string;
  tool: 'brush' | 'eraser';
  color: string;
  sizeKey: BrushSizeKey;
  normalizedSize: number;
  brushStyle?: BrushStyle;
  isGhost: boolean;
  createdAt: number;
  points: NormalizedPoint[];
  isStart: boolean;
  isEnd: boolean;
}

export interface FillPayload {
  roomCode: string;
  actionId: string;
  point: NormalizedPoint;
  color: string;
  isGhost: boolean;
  createdAt: number;
}

export const HIJACK_PEN_COLOR = '#FF1E8A';
export const CANVAS_PAPER_COLOR = '#ffffff';
export const CATEGORY_VOTE_DURATION_MS = 10000;
export const SABOTAGE_DURATION_MS = 5000;
export const SABOTAGE_DURATIONS_MS: Record<SabotageId, number> = {
  hijackPen: 3500,
  inkRoomba: 6000,
  slipperyIce: 5000,
  kaleidoscope: 5000,
  flipWorld: 5000,
  double_trouble: 5000,
  freebie: 5000,
  rush_hour: 5000,
};
export const SABOTAGE_COOLDOWN_MS = 10000;
export const GHOST_INK_FADE_MS = 1500;
export const STROKE_BATCH_INTERVAL_MS = 25;

export const WORD_CATEGORIES: WordCategory[] = [
  'Gaming & Esports',
  'Memes & Brainrot',
  'Social Media',
  'Desi Gen Z',
  'College & Hostel',
  'Anime & OTT',
  'Dating & Red Flags',
  'Tech & AI',
  'Cravings & Street Food',
  'Drip & Vibes',
];

export const VOTE_CATEGORY_CHOICES: VoteCategoryChoice[] = [
  ...WORD_CATEGORIES,
  'Random Mix',
];

export const MAX_PLAYERS_OPTIONS: MaxPlayersOption[] = [4, 6, 8, 10, 12];
export const TOTAL_ROUNDS_OPTIONS: TotalRoundsOption[] = [2, 3, 5, 7];
export const DIFFICULTY_OPTIONS: Array<{
  key: DifficultyKey;
  label: string;
  pts: number;
  bgClass: string;
}> = [
  { key: 'easy', label: 'Easy', pts: 100, bgClass: 'bg-[#86EFAC]' },
  { key: 'medium', label: 'Medium', pts: 200, bgClass: 'bg-[#FDE047]' },
  { key: 'hard', label: 'Hard', pts: 350, bgClass: 'bg-[#FDA4AF]' },
];

export const BRUSH_SIZE_MAP: Record<BrushSizeKey, number> = {
  S: 0.009,
  M: 0.02,
  L: 0.04,
  XL: 0.078,
};

export const BRUSH_SIZE_KEYS: BrushSizeKey[] = ['S', 'M', 'L', 'XL'];

export const COLOR_PALETTE: ColorSwatch[] = [
  { name: 'Void Black', hex: '#0f172a' },
  { name: 'Slate Gray', hex: '#64748b' },
  { name: 'Pure White', hex: '#ffffff' },
  { name: 'Crimson Pop', hex: '#ff2a54' },
  { name: 'Arcade Orange', hex: '#ff6b00' },
  { name: 'Solar Yellow', hex: '#ffd60a' },
  { name: 'Acid Lime', hex: '#70e000' },
  { name: 'Mint Pulse', hex: '#00f5d4' },
  { name: 'Cyber Cyan', hex: '#00bbf9' },
  { name: 'Cobalt Blue', hex: '#2962ff' },
  { name: 'Hyper Violet', hex: '#8338ec' },
  { name: 'Neon Magenta', hex: '#ff2a85' },
];

export const SABOTAGE_LIST: SabotageMeta[] = [
  {
    id: 'flipWorld',
    label: 'Flip World',
    shortLabel: 'Flip',
    shortDesc: '180° flip for Drawer only (guessers clear)',
    accentColor: '#8B5CF6',
    cost: 35,
    durationMs: 5000,
  },
  {
    id: 'slipperyIce',
    label: 'Slippery Ice Pen',
    shortLabel: 'Ice Pen',
    shortDesc: 'Adds slippery momentum lag to drawer brush',
    accentColor: '#0EA5E9',
    cost: 40,
    durationMs: 5000,
  },
  {
    id: 'kaleidoscope',
    label: 'Kaleidoscope',
    shortLabel: '4-Mirror',
    shortDesc: 'Mirrors every stroke into 4-way symmetry',
    accentColor: '#F97316',
    cost: 45,
    durationMs: 5000,
  },
  {
    id: 'inkRoomba',
    label: 'Ink Roomba',
    shortLabel: 'Roomba',
    shortDesc: 'Bouncing bot erases ink for 6s (3 clicks to squash)',
    accentColor: '#06B6D4',
    cost: 50,
    durationMs: 6000,
  },
  {
    id: 'hijackPen',
    label: 'Hijack Pen',
    shortLabel: 'Hijack',
    shortDesc: 'Steal drawer pen for 3.5s in hot pink',
    accentColor: '#FF1E8A',
    cost: 60,
    durationMs: 3500,
  },
  {
    id: 'double_trouble',
    label: 'Double Trouble',
    shortLabel: 'Double!',
    shortDesc: 'Unleashes 2 random standard sabotages at once!',
    accentColor: '#D97706',
    cost: 65,
    durationMs: 5000,
    isRare: true,
  },
  {
    id: 'freebie',
    label: 'Free Chaos',
    shortLabel: 'Free Chaos',
    shortDesc: 'Triggers a random standard sabotage for 0 Ink Coins!',
    accentColor: '#16A34A',
    cost: 0,
    durationMs: 5000,
    isRare: true,
  },
  {
    id: 'rush_hour',
    label: 'Rush Hour',
    shortLabel: 'Rush -10s',
    shortDesc: 'Cuts 10s off round timer + urgent pulse!',
    accentColor: '#DC2626',
    cost: 55,
    durationMs: 5000,
    isRare: true,
  },
];

export const SABOTAGE_BY_ID: Record<SabotageId, SabotageMeta> =
  SABOTAGE_LIST.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<SabotageId, SabotageMeta>
  );
