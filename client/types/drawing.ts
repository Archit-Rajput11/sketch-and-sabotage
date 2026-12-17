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
  createdAt: number;
  relativeTimeMs?: number;
}

export interface FillAction {
  id: string;
  type: 'fill';
  point: NormalizedPoint;
  color: string;
  createdAt: number;
  relativeTimeMs?: number;
}

export type CanvasAction = StrokeAction | FillAction;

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
  hasGuessed: boolean;
  isHost: boolean;
  connected: boolean;
  xp: number;
  level: number;
  equipped: EquippedLoadout;
}

export interface ChatMessage {
  id: string;
  type: 'guess' | 'system' | 'close' | 'correct';
  senderId?: string;
  senderName?: string;
  senderLevel?: number;
  senderEquipped?: EquippedLoadout;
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
  createdAt: number;
}

export const CANVAS_PAPER_COLOR = '#ffffff';
export const CATEGORY_VOTE_DURATION_MS = 10000;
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
