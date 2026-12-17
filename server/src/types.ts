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
  hasGuessed: boolean;
  isHost: boolean;
  connected: boolean;
  disconnectedAt: number | null;
  xp: number;
  level: number;
  equipped: EquippedLoadout;
  wordsGuessedCount: number;
  drawingsGuessedCount: number;
  wordsGuessedTotal: number;
  drawingsGuessedTotal: number;
  matchesPlayedTotal: number;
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
