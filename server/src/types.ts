import type { EquippedLoadout, PlayerMatchProgression } from './progression';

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
  points: number;
  category: WordCategory;
}

export interface NormalizedPoint {
  x: number;
  y: number;
}

export type BrushSizeKey = 'S' | 'M' | 'L' | 'XL';
export type BrushStyle = 'solid' | 'rainbow' | 'neon' | 'galaxy';

export interface StrokeAction {
  id: string;
  type: 'stroke';
  tool: 'brush' | 'eraser';
  color: string;
  sizeKey: BrushSizeKey;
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
  hijackPen: number;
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

export const STANDARD_SABOTAGE_IDS: StandardSabotageId[] = [
  'flipWorld',
  'slipperyIce',
  'kaleidoscope',
  'inkRoomba',
  'hijackPen',
];

export const RARE_SABOTAGE_IDS: RareSabotageId[] = [
  'double_trouble',
  'freebie',
  'rush_hour',
];

export const SABOTAGE_COSTS: Record<SabotageId, number> = {
  flipWorld: 35,
  slipperyIce: 40,
  kaleidoscope: 45,
  inkRoomba: 50,
  hijackPen: 60,
  double_trouble: 65,
  freebie: 0,
  rush_hour: 55,
};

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

export const SABOTAGE_LABELS: Record<SabotageId, string> = {
  hijackPen: 'Hijack Pen',
  inkRoomba: 'Ink Roomba',
  slipperyIce: 'Slippery Ice',
  kaleidoscope: 'Kaleidoscope',
  flipWorld: 'Flip World',
  double_trouble: 'Double Trouble',
  freebie: 'Free Chaos',
  rush_hour: 'Rush Hour',
};

export const HIJACK_PEN_COLOR = '#FF1E8A';
export const SABOTAGE_DURATION_MS = 5000;
export const SABOTAGE_COOLDOWN_MS = 10000;
export const GHOST_INK_FADE_MS = 1500;
export const STARTING_INK_COINS = 100;
export const MAX_PLAYERS_PER_ROOM = 8;
export const MIN_PLAYERS_TO_START = 2;

export const CATEGORY_VOTE_DURATION_MS = 10000;
export const WORD_SELECT_DURATION_MS = 7000;
export const DRAWING_DURATION_MS = 60000;
export const ROUND_END_DURATION_MS = 8000;

export const DEFAULT_ROOM_SETTINGS: RoomSettings = {
  maxPlayers: 8,
  totalRounds: 3,
  allowedDifficulties: ['easy', 'medium', 'hard'],
};

export interface Player {
  id: string;
  socketId: string;
  name: string;
  avatar: string;
  isBot: boolean;
  score: number;
  roundPoints: number;
  inkCoins: number;
  hasGuessed: boolean;
  isHost: boolean;
  connected: boolean;
  disconnectedAt: number | null;
  xp: number;
  level: number;
  equipped: EquippedLoadout;
  wordsGuessedCount: number;
  drawingsGuessedCount: number;
  sabotagesUsedCount: number;
  wordsGuessedTotal: number;
  drawingsGuessedTotal: number;
  sabotagesUsedTotal: number;
  matchesPlayedTotal: number;
  hand: SabotageHandCard[];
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
