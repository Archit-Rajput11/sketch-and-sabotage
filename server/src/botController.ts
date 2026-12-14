import crypto from 'node:crypto';
import {
  BrushSizeKey,
  NormalizedPoint,
  Player,
  STARTING_INK_COINS,
  VoteCategoryChoice,
  WordCategory,
} from './types';
import { DEFAULT_EQUIPPED_LOADOUT } from './progression';
import {
  VOTE_CATEGORY_CHOICES,
  getAllWordsFlat,
  getAllWordsInCategory,
} from './words';

export interface BotStrokeTemplate {
  color: string;
  sizeKey: BrushSizeKey;
  points: NormalizedPoint[];
}

export const BOT_PROFILES: Array<{ name: string; avatar: string }> = [
  { name: 'Maya_Sketch', avatar: '🦊' },
  { name: 'PixelKai', avatar: '👾' },
  { name: 'NoodleDraws', avatar: '🐙' },
  { name: 'SammyVibes', avatar: '🐸' },
  { name: 'LeoDoodles', avatar: '🦁' },
  { name: 'ChloeInk', avatar: '🦋' },
  { name: 'MiloCraft', avatar: '🐼' },
  { name: 'ZoeNeon', avatar: '⚡' },
];

export const HUMAN_AVATARS = ['🎨', '🚀', '🦄', '🔥', '🎯', '🌟', '🐉', '🕹️'];

export function pickRandomHumanAvatar(): string {
  return HUMAN_AVATARS[Math.floor(Math.random() * HUMAN_AVATARS.length)];
}

export function createBotPlayer(existingNames: Set<string>): Player {
  const available = BOT_PROFILES.filter((b) => !existingNames.has(b.name));
  const profile =
    available.length > 0
      ? available[Math.floor(Math.random() * available.length)]
      : {
          name: `Bot_${Math.floor(100 + Math.random() * 900)}`,
          avatar: '🤖',
        };

  return {
    id: `bot-${crypto.randomUUID()}`,
    socketId: '',
    name: profile.name,
    avatar: profile.avatar,
    isBot: true,
    score: 0,
    roundPoints: 0,
    inkCoins: STARTING_INK_COINS,
    hasGuessed: false,
    isHost: false,
    connected: true,
    disconnectedAt: null,
    xp: 0,
    level: 1,
    equipped: { ...DEFAULT_EQUIPPED_LOADOUT },
    wordsGuessedCount: 0,
    drawingsGuessedCount: 0,
    sabotagesUsedCount: 0,
    wordsGuessedTotal: 0,
    drawingsGuessedTotal: 0,
    sabotagesUsedTotal: 0,
    matchesPlayedTotal: 0,
    hand: [],
  };
}

// Geometry helpers producing normalized 0.0 - 1.0 coordinates
function circlePts(
  cx: number,
  cy: number,
  rx: number,
  ry = rx,
  steps = 20,
  startAngle = 0,
  endAngle = Math.PI * 2
): NormalizedPoint[] {
  const pts: NormalizedPoint[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = startAngle + ((endAngle - startAngle) * i) / steps;
    pts.push({
      x: Math.min(0.96, Math.max(0.04, cx + Math.cos(t) * rx)),
      y: Math.min(0.96, Math.max(0.04, cy + Math.sin(t) * ry)),
    });
  }
  return pts;
}

function linePts(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  steps = 6
): NormalizedPoint[] {
  const pts: NormalizedPoint[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    pts.push({
      x: x1 + (x2 - x1) * t,
      y: y1 + (y2 - y1) * t,
    });
  }
  return pts;
}

function polyPts(vertices: Array<[number, number]>): NormalizedPoint[] {
  const pts: NormalizedPoint[] = [];
  for (let i = 0; i < vertices.length - 1; i++) {
    const [x1, y1] = vertices[i];
    const [x2, y2] = vertices[i + 1];
    const seg = linePts(x1, y1, x2, y2, 4);
    if (i > 0) seg.shift();
    pts.push(...seg);
  }
  return pts;
}

function stroke(
  color: string,
  sizeKey: BrushSizeKey,
  points: NormalizedPoint[]
): BotStrokeTemplate {
  return { color, sizeKey, points };
}

// 30 pre-defined normalized stroke drawings for basic words
export const BOT_DRAWINGS: Record<string, BotStrokeTemplate[]> = {
  apple: [
    stroke('#ff2a54', 'L', [
      ...circlePts(0.43, 0.54, 0.16, 0.2, 16, Math.PI * 0.4, Math.PI * 1.85),
      ...circlePts(0.57, 0.54, 0.16, 0.2, 16, Math.PI * 1.15, Math.PI * 2.6),
    ]),
    stroke('#8338ec', 'M', polyPts([[0.5, 0.35], [0.51, 0.22], [0.55, 0.18]])),
    stroke('#70e000', 'M', circlePts(0.6, 0.24, 0.08, 0.04, 12)),
  ],
  house: [
    stroke('#2962ff', 'M', polyPts([[0.25, 0.48], [0.25, 0.82], [0.75, 0.82], [0.75, 0.48], [0.25, 0.48]])),
    stroke('#ff2a54', 'M', polyPts([[0.2, 0.49], [0.5, 0.22], [0.8, 0.49]])),
    stroke('#ff6b00', 'M', polyPts([[0.43, 0.82], [0.43, 0.61], [0.57, 0.61], [0.57, 0.82]])),
    stroke('#00bbf9', 'S', polyPts([[0.31, 0.56], [0.39, 0.56], [0.39, 0.66], [0.31, 0.66], [0.31, 0.56]])),
  ],
  smile: [
    stroke('#ffd60a', 'L', circlePts(0.5, 0.5, 0.28, 0.28, 28)),
    stroke('#0f172a', 'M', circlePts(0.4, 0.42, 0.03, 0.04, 10)),
    stroke('#0f172a', 'M', circlePts(0.6, 0.42, 0.03, 0.04, 10)),
    stroke('#0f172a', 'M', circlePts(0.5, 0.52, 0.15, 0.12, 16, 0.25, Math.PI - 0.25)),
  ],
  pizza: [
    stroke('#ffd60a', 'M', polyPts([[0.5, 0.82], [0.24, 0.28], [0.76, 0.28], [0.5, 0.82]])),
    stroke('#ff6b00', 'L', circlePts(0.5, 0.55, 0.31, 0.31, 14, -Math.PI * 0.72, -Math.PI * 0.28)),
    stroke('#ff2a54', 'M', circlePts(0.44, 0.42, 0.035, 0.035, 10)),
    stroke('#ff2a54', 'M', circlePts(0.56, 0.46, 0.035, 0.035, 10)),
    stroke('#ff2a54', 'M', circlePts(0.5, 0.6, 0.03, 0.03, 10)),
  ],
  robot: [
    stroke('#64748b', 'M', polyPts([[0.32, 0.26], [0.68, 0.26], [0.68, 0.54], [0.32, 0.54], [0.32, 0.26]])),
    stroke('#00f5d4', 'M', polyPts([[0.5, 0.26], [0.5, 0.14]])),
    stroke('#ff2a54', 'M', circlePts(0.5, 0.12, 0.03, 0.03, 10)),
    stroke('#00bbf9', 'M', circlePts(0.42, 0.38, 0.035, 0.035, 10)),
    stroke('#00bbf9', 'M', circlePts(0.58, 0.38, 0.035, 0.035, 10)),
    stroke('#0f172a', 'S', polyPts([[0.4, 0.47], [0.6, 0.47]])),
    stroke('#64748b', 'M', polyPts([[0.28, 0.58], [0.72, 0.58], [0.72, 0.86], [0.28, 0.86], [0.28, 0.58]])),
  ],
  cat: [
    stroke('#ff6b00', 'M', circlePts(0.5, 0.56, 0.22, 0.2, 24)),
    stroke('#ff6b00', 'M', polyPts([[0.33, 0.42], [0.28, 0.2], [0.44, 0.36]])),
    stroke('#ff6b00', 'M', polyPts([[0.67, 0.42], [0.72, 0.2], [0.56, 0.36]])),
    stroke('#0f172a', 'S', circlePts(0.42, 0.52, 0.025, 0.03, 8)),
    stroke('#0f172a', 'S', circlePts(0.58, 0.52, 0.025, 0.03, 8)),
    stroke('#ff2a85', 'S', polyPts([[0.48, 0.58], [0.52, 0.58], [0.5, 0.61], [0.48, 0.58]])),
    stroke('#0f172a', 'S', linePts(0.24, 0.57, 0.38, 0.58, 4)),
    stroke('#0f172a', 'S', linePts(0.62, 0.58, 0.76, 0.57, 4)),
  ],
  sun: [
    stroke('#ffd60a', 'L', circlePts(0.5, 0.5, 0.18, 0.18, 24)),
    ...[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
      const rad = (deg * Math.PI) / 180;
      return stroke(
        '#ff6b00',
        'M',
        linePts(
          0.5 + Math.cos(rad) * 0.24,
          0.5 + Math.sin(rad) * 0.24,
          0.5 + Math.cos(rad) * 0.37,
          0.5 + Math.sin(rad) * 0.37,
          4
        )
      );
    }),
  ],
  tree: [
    stroke('#ff6b00', 'XL', linePts(0.5, 0.56, 0.5, 0.86, 6)),
    stroke('#70e000', 'L', circlePts(0.5, 0.36, 0.18, 0.15, 20)),
    stroke('#70e000', 'L', circlePts(0.36, 0.46, 0.13, 0.12, 16)),
    stroke('#70e000', 'L', circlePts(0.64, 0.46, 0.13, 0.12, 16)),
  ],
  boat: [
    stroke('#ff6b00', 'M', polyPts([[0.2, 0.62], [0.8, 0.62], [0.68, 0.78], [0.32, 0.78], [0.2, 0.62]])),
    stroke('#0f172a', 'M', linePts(0.5, 0.62, 0.5, 0.22, 6)),
    stroke('#ff2a54', 'M', polyPts([[0.5, 0.23], [0.74, 0.55], [0.5, 0.55]])),
    stroke('#00bbf9', 'M', polyPts([[0.12, 0.82], [0.26, 0.79], [0.42, 0.83], [0.58, 0.79], [0.74, 0.83], [0.88, 0.8]])),
  ],
  star: [
    stroke(
      '#ffd60a',
      'M',
      polyPts([
        [0.5, 0.15],
        [0.6, 0.4],
        [0.86, 0.42],
        [0.66, 0.58],
        [0.73, 0.84],
        [0.5, 0.69],
        [0.27, 0.84],
        [0.34, 0.58],
        [0.14, 0.42],
        [0.4, 0.4],
        [0.5, 0.15],
      ])
    ),
  ],
  cake: [
    stroke('#ff2a85', 'M', polyPts([[0.24, 0.56], [0.76, 0.56], [0.76, 0.82], [0.24, 0.82], [0.24, 0.56]])),
    stroke('#ffd60a', 'M', polyPts([[0.32, 0.4], [0.68, 0.4], [0.68, 0.56], [0.32, 0.56], [0.32, 0.4]])),
    stroke('#00bbf9', 'M', linePts(0.5, 0.4, 0.5, 0.26, 4)),
    stroke('#ff6b00', 'M', circlePts(0.5, 0.21, 0.03, 0.045, 10)),
  ],
  fish: [
    stroke('#00bbf9', 'M', circlePts(0.46, 0.5, 0.22, 0.14, 22)),
    stroke('#00bbf9', 'M', polyPts([[0.67, 0.5], [0.84, 0.36], [0.84, 0.64], [0.67, 0.5]])),
    stroke('#0f172a', 'S', circlePts(0.34, 0.47, 0.025, 0.025, 8)),
    stroke('#00f5d4', 'S', circlePts(0.18, 0.38, 0.025, 0.025, 8)),
    stroke('#00f5d4', 'S', circlePts(0.14, 0.28, 0.03, 0.03, 8)),
  ],
  ghost: [
    stroke(
      '#8338ec',
      'M',
      [
        ...circlePts(0.5, 0.44, 0.22, 0.24, 18, Math.PI, Math.PI * 2),
        ...polyPts([
          [0.72, 0.44],
          [0.72, 0.78],
          [0.61, 0.7],
          [0.5, 0.8],
          [0.39, 0.7],
          [0.28, 0.78],
          [0.28, 0.44],
        ]),
      ]
    ),
    stroke('#0f172a', 'M', circlePts(0.42, 0.44, 0.035, 0.045, 10)),
    stroke('#0f172a', 'M', circlePts(0.58, 0.44, 0.035, 0.045, 10)),
    stroke('#0f172a', 'M', circlePts(0.5, 0.57, 0.045, 0.055, 10)),
  ],
  crown: [
    stroke('#ffd60a', 'L', polyPts([[0.2, 0.7], [0.22, 0.34], [0.38, 0.52], [0.5, 0.26], [0.62, 0.52], [0.78, 0.34], [0.8, 0.7], [0.2, 0.7]])),
    stroke('#ff2a54', 'M', circlePts(0.5, 0.58, 0.03, 0.03, 8)),
    stroke('#00bbf9', 'M', circlePts(0.32, 0.58, 0.025, 0.025, 8)),
    stroke('#70e000', 'M', circlePts(0.68, 0.58, 0.025, 0.025, 8)),
  ],
  rocket: [
    stroke('#ff2a54', 'M', polyPts([[0.5, 0.14], [0.62, 0.36], [0.62, 0.7], [0.38, 0.7], [0.38, 0.36], [0.5, 0.14]])),
    stroke('#2962ff', 'M', polyPts([[0.38, 0.58], [0.25, 0.74], [0.38, 0.7]])),
    stroke('#2962ff', 'M', polyPts([[0.62, 0.58], [0.75, 0.74], [0.62, 0.7]])),
    stroke('#00f5d4', 'M', circlePts(0.5, 0.45, 0.06, 0.06, 12)),
    stroke('#ff6b00', 'M', polyPts([[0.42, 0.72], [0.5, 0.88], [0.58, 0.72]])),
  ],
  frog: [
    stroke('#70e000', 'L', circlePts(0.5, 0.58, 0.25, 0.18, 22)),
    stroke('#70e000', 'M', circlePts(0.36, 0.38, 0.08, 0.08, 12)),
    stroke('#70e000', 'M', circlePts(0.64, 0.38, 0.08, 0.08, 12)),
    stroke('#0f172a', 'S', circlePts(0.36, 0.38, 0.03, 0.03, 8)),
    stroke('#0f172a', 'S', circlePts(0.64, 0.38, 0.03, 0.03, 8)),
    stroke('#0f172a', 'M', circlePts(0.5, 0.56, 0.16, 0.09, 14, 0.2, Math.PI - 0.2)),
  ],
  heart: [
    stroke('#ff2a54', 'L', [
      ...circlePts(0.37, 0.38, 0.15, 0.14, 14, Math.PI * 0.9, Math.PI * 2),
      ...circlePts(0.63, 0.38, 0.15, 0.14, 14, Math.PI, Math.PI * 2.1),
      ...polyPts([[0.77, 0.42], [0.5, 0.78], [0.23, 0.42]]),
    ]),
  ],
  banana: [
    stroke('#ffd60a', 'XL', circlePts(0.54, 0.45, 0.26, 0.3, 18, Math.PI * 0.25, Math.PI * 0.95)),
    stroke('#0f172a', 'S', linePts(0.72, 0.65, 0.76, 0.69, 3)),
    stroke('#0f172a', 'S', linePts(0.28, 0.48, 0.26, 0.43, 3)),
  ],
  glasses: [
    stroke('#0f172a', 'M', circlePts(0.34, 0.52, 0.13, 0.13, 18)),
    stroke('#0f172a', 'M', circlePts(0.66, 0.52, 0.13, 0.13, 18)),
    stroke('#0f172a', 'M', linePts(0.47, 0.5, 0.53, 0.5, 3)),
    stroke('#0f172a', 'S', linePts(0.21, 0.5, 0.12, 0.36, 4)),
    stroke('#0f172a', 'S', linePts(0.79, 0.5, 0.88, 0.36, 4)),
  ],
  cloud: [
    stroke('#00bbf9', 'L', [
      ...circlePts(0.34, 0.52, 0.13, 0.12, 12, Math.PI * 0.5, Math.PI * 1.7),
      ...circlePts(0.5, 0.42, 0.16, 0.14, 14, Math.PI, Math.PI * 2),
      ...circlePts(0.66, 0.52, 0.13, 0.12, 12, -Math.PI * 0.5, Math.PI * 0.5),
      ...linePts(0.66, 0.64, 0.34, 0.64, 6),
    ]),
    stroke('#2962ff', 'S', linePts(0.38, 0.72, 0.35, 0.8, 3)),
    stroke('#2962ff', 'S', linePts(0.5, 0.72, 0.47, 0.8, 3)),
    stroke('#2962ff', 'S', linePts(0.62, 0.72, 0.59, 0.8, 3)),
  ],
  guitar: [
    stroke('#ff6b00', 'M', circlePts(0.42, 0.64, 0.16, 0.16, 18)),
    stroke('#ff6b00', 'M', circlePts(0.54, 0.48, 0.11, 0.11, 16)),
    stroke('#0f172a', 'M', circlePts(0.43, 0.62, 0.05, 0.05, 10)),
    stroke('#8338ec', 'L', linePts(0.61, 0.4, 0.8, 0.2, 6)),
    stroke('#0f172a', 'M', polyPts([[0.78, 0.18], [0.85, 0.15], [0.83, 0.23]])),
  ],
  sword: [
    stroke('#64748b', 'M', polyPts([[0.76, 0.2], [0.7, 0.3], [0.38, 0.62], [0.34, 0.58], [0.66, 0.26], [0.76, 0.2]])),
    stroke('#ffd60a', 'L', linePts(0.28, 0.52, 0.44, 0.68, 5)),
    stroke('#ff6b00', 'L', linePts(0.34, 0.62, 0.22, 0.74, 4)),
    stroke('#ffd60a', 'M', circlePts(0.2, 0.76, 0.035, 0.035, 8)),
  ],
  burger: [
    stroke('#ff6b00', 'L', circlePts(0.5, 0.42, 0.24, 0.14, 16, Math.PI, Math.PI * 2)),
    stroke('#70e000', 'M', polyPts([[0.24, 0.48], [0.34, 0.45], [0.45, 0.5], [0.56, 0.45], [0.66, 0.5], [0.76, 0.47]])),
    stroke('#0f172a', 'XL', linePts(0.26, 0.57, 0.74, 0.57, 6)),
    stroke('#ffd60a', 'M', linePts(0.27, 0.53, 0.73, 0.53, 6)),
    stroke('#ff6b00', 'L', polyPts([[0.26, 0.65], [0.74, 0.65], [0.7, 0.74], [0.3, 0.74], [0.26, 0.65]])),
  ],
  balloon: [
    stroke('#ff2a85', 'L', circlePts(0.5, 0.38, 0.18, 0.22, 22)),
    stroke('#ff2a85', 'M', polyPts([[0.48, 0.6], [0.52, 0.6], [0.5, 0.64], [0.48, 0.6]])),
    stroke('#0f172a', 'S', polyPts([[0.5, 0.64], [0.46, 0.74], [0.54, 0.82], [0.49, 0.9]])),
  ],
  umbrella: [
    stroke('#8338ec', 'L', [
      ...circlePts(0.5, 0.46, 0.28, 0.22, 18, Math.PI, Math.PI * 2),
      ...linePts(0.78, 0.46, 0.22, 0.46, 8),
    ]),
    stroke('#0f172a', 'M', [
      ...linePts(0.5, 0.46, 0.5, 0.78, 6),
      ...circlePts(0.56, 0.78, 0.06, 0.06, 10, 0, Math.PI),
    ]),
  ],
  snowman: [
    stroke('#00bbf9', 'M', circlePts(0.5, 0.72, 0.17, 0.15, 20)),
    stroke('#00bbf9', 'M', circlePts(0.5, 0.49, 0.13, 0.12, 18)),
    stroke('#00bbf9', 'M', circlePts(0.5, 0.3, 0.09, 0.09, 16)),
    stroke('#0f172a', 'M', linePts(0.38, 0.22, 0.62, 0.22, 4)),
    stroke('#0f172a', 'L', polyPts([[0.43, 0.22], [0.43, 0.11], [0.57, 0.11], [0.57, 0.22]])),
    stroke('#ff6b00', 'S', linePts(0.5, 0.31, 0.59, 0.32, 3)),
  ],
  flower: [
    stroke('#70e000', 'M', linePts(0.5, 0.48, 0.5, 0.86, 6)),
    stroke('#70e000', 'M', circlePts(0.4, 0.68, 0.08, 0.04, 10)),
    ...[0, 60, 120, 180, 240, 300].map((deg) => {
      const rad = (deg * Math.PI) / 180;
      return stroke(
        '#ff2a85',
        'M',
        circlePts(0.5 + Math.cos(rad) * 0.14, 0.36 + Math.sin(rad) * 0.14, 0.07, 0.07, 12)
      );
    }),
    stroke('#ffd60a', 'L', circlePts(0.5, 0.36, 0.08, 0.08, 14)),
  ],
  car: [
    stroke('#ff2a54', 'M', polyPts([[0.18, 0.64], [0.18, 0.5], [0.3, 0.5], [0.38, 0.34], [0.64, 0.34], [0.74, 0.5], [0.84, 0.52], [0.84, 0.64], [0.18, 0.64]])),
    stroke('#0f172a', 'L', circlePts(0.32, 0.67, 0.07, 0.07, 14)),
    stroke('#0f172a', 'L', circlePts(0.68, 0.67, 0.07, 0.07, 14)),
    stroke('#00bbf9', 'S', polyPts([[0.4, 0.38], [0.6, 0.38], [0.68, 0.48], [0.34, 0.48], [0.4, 0.38]])),
  ],
  butterfly: [
    stroke('#0f172a', 'M', linePts(0.5, 0.34, 0.5, 0.72, 6)),
    stroke('#0f172a', 'S', linePts(0.5, 0.34, 0.44, 0.24, 3)),
    stroke('#0f172a', 'S', linePts(0.5, 0.34, 0.56, 0.24, 3)),
    stroke('#ff2a85', 'M', circlePts(0.35, 0.42, 0.13, 0.11, 16)),
    stroke('#ff2a85', 'M', circlePts(0.65, 0.42, 0.13, 0.11, 16)),
    stroke('#00f5d4', 'M', circlePts(0.37, 0.6, 0.1, 0.09, 14)),
    stroke('#00f5d4', 'M', circlePts(0.63, 0.6, 0.1, 0.09, 14)),
  ],
  moon: [
    stroke('#ffd60a', 'L', [
      ...circlePts(0.52, 0.5, 0.26, 0.26, 20, -Math.PI * 0.35, Math.PI * 1.15),
      ...circlePts(0.62, 0.44, 0.2, 0.22, 16, Math.PI * 1.05, -Math.PI * 0.25),
    ]),
    stroke('#ffd60a', 'S', linePts(0.76, 0.24, 0.76, 0.32, 3)),
    stroke('#ffd60a', 'S', linePts(0.72, 0.28, 0.8, 0.28, 3)),
  ],
  trophy: [
    stroke('#ffd60a', 'L', polyPts([[0.32, 0.24], [0.68, 0.24], [0.62, 0.52], [0.38, 0.52], [0.32, 0.24]])),
    stroke('#ffd60a', 'M', circlePts(0.28, 0.36, 0.08, 0.09, 12, Math.PI * 0.5, Math.PI * 1.5)),
    stroke('#ffd60a', 'M', circlePts(0.72, 0.36, 0.08, 0.09, 12, -Math.PI * 0.5, Math.PI * 0.5)),
    stroke('#ff6b00', 'L', linePts(0.5, 0.52, 0.5, 0.72, 4)),
    stroke('#0f172a', 'L', polyPts([[0.34, 0.72], [0.66, 0.72], [0.7, 0.82], [0.3, 0.82], [0.34, 0.72]])),
  ],
  basketball: [
    stroke('#ff6b00', 'L', circlePts(0.5, 0.5, 0.28, 0.28, 28)),
    stroke('#0f172a', 'S', linePts(0.22, 0.5, 0.78, 0.5, 6)),
    stroke('#0f172a', 'S', linePts(0.5, 0.22, 0.5, 0.78, 6)),
    stroke('#0f172a', 'S', circlePts(0.32, 0.5, 0.14, 0.22, 12, -Math.PI * 0.4, Math.PI * 0.4)),
    stroke('#0f172a', 'S', circlePts(0.68, 0.5, 0.14, 0.22, 12, Math.PI * 0.6, Math.PI * 1.4)),
  ],
  dice: [
    stroke('#0f172a', 'M', polyPts([[0.24, 0.24], [0.76, 0.24], [0.76, 0.76], [0.24, 0.76], [0.24, 0.24]])),
    stroke('#ff2a54', 'L', circlePts(0.36, 0.36, 0.03, 0.03, 8)),
    stroke('#ff2a54', 'L', circlePts(0.64, 0.36, 0.03, 0.03, 8)),
    stroke('#ff2a54', 'L', circlePts(0.5, 0.5, 0.03, 0.03, 8)),
    stroke('#ff2a54', 'L', circlePts(0.36, 0.64, 0.03, 0.03, 8)),
    stroke('#ff2a54', 'L', circlePts(0.64, 0.64, 0.03, 0.03, 8)),
  ],
  tent: [
    stroke('#70e000', 'L', polyPts([[0.18, 0.76], [0.5, 0.24], [0.82, 0.76], [0.18, 0.76]])),
    stroke('#0f172a', 'M', polyPts([[0.42, 0.76], [0.5, 0.52], [0.58, 0.76]])),
    stroke('#ff6b00', 'S', linePts(0.5, 0.24, 0.5, 0.14, 3)),
  ],
  mountain: [
    stroke('#64748b', 'L', polyPts([[0.14, 0.78], [0.44, 0.26], [0.72, 0.78]])),
    stroke('#64748b', 'L', polyPts([[0.48, 0.78], [0.68, 0.38], [0.88, 0.78]])),
    stroke('#00bbf9', 'M', polyPts([[0.36, 0.4], [0.44, 0.26], [0.52, 0.4], [0.47, 0.37], [0.44, 0.41], [0.4, 0.37], [0.36, 0.4]])),
  ],
  sleep: [
    stroke('#2962ff', 'M', circlePts(0.4, 0.58, 0.18, 0.18, 22)),
    stroke('#0f172a', 'S', circlePts(0.34, 0.56, 0.04, 0.02, 8, 0, Math.PI)),
    stroke('#0f172a', 'S', circlePts(0.46, 0.56, 0.04, 0.02, 8, 0, Math.PI)),
    stroke('#8338ec', 'M', polyPts([[0.58, 0.38], [0.68, 0.38], [0.58, 0.48], [0.68, 0.48]])),
    stroke('#8338ec', 'M', polyPts([[0.7, 0.22], [0.84, 0.22], [0.7, 0.35], [0.84, 0.35]])),
  ],
  cry: [
    stroke('#ffd60a', 'L', circlePts(0.5, 0.5, 0.24, 0.24, 24)),
    stroke('#0f172a', 'M', linePts(0.36, 0.42, 0.44, 0.44, 3)),
    stroke('#0f172a', 'M', linePts(0.64, 0.42, 0.56, 0.44, 3)),
    stroke('#00bbf9', 'M', linePts(0.4, 0.48, 0.38, 0.64, 4)),
    stroke('#00bbf9', 'M', linePts(0.6, 0.48, 0.62, 0.64, 4)),
    stroke('#0f172a', 'M', circlePts(0.5, 0.66, 0.1, 0.06, 12, Math.PI, Math.PI * 2)),
  ],
  bulb: [
    stroke('#ffd60a', 'L', circlePts(0.5, 0.4, 0.2, 0.21, 22)),
    stroke('#64748b', 'L', polyPts([[0.42, 0.61], [0.58, 0.61], [0.56, 0.76], [0.44, 0.76], [0.42, 0.61]])),
    stroke('#ff6b00', 'S', polyPts([[0.45, 0.45], [0.48, 0.36], [0.52, 0.44], [0.55, 0.36]])),
  ],
  wizard: [
    stroke('#8338ec', 'L', polyPts([[0.24, 0.5], [0.5, 0.14], [0.76, 0.5], [0.24, 0.5]])),
    stroke('#ffd60a', 'S', polyPts([[0.5, 0.26], [0.53, 0.34], [0.45, 0.3], [0.55, 0.3], [0.47, 0.34], [0.5, 0.26]])),
    stroke('#ff6b00', 'M', circlePts(0.5, 0.62, 0.14, 0.14, 18)),
    stroke('#64748b', 'L', polyPts([[0.38, 0.66], [0.5, 0.86], [0.62, 0.66]])),
  ],
  controller: [
    stroke('#0f172a', 'L', polyPts([[0.22, 0.38], [0.78, 0.38], [0.84, 0.68], [0.68, 0.7], [0.6, 0.56], [0.4, 0.56], [0.32, 0.7], [0.16, 0.68], [0.22, 0.38]])),
    stroke('#2962ff', 'M', linePts(0.32, 0.44, 0.32, 0.54, 4)),
    stroke('#2962ff', 'M', linePts(0.27, 0.49, 0.37, 0.49, 4)),
    stroke('#ff2a54', 'M', circlePts(0.68, 0.45, 0.03, 0.03, 8)),
    stroke('#70e000', 'M', circlePts(0.73, 0.5, 0.03, 0.03, 8)),
  ],
  phone: [
    stroke('#0f172a', 'L', polyPts([[0.34, 0.18], [0.66, 0.18], [0.66, 0.82], [0.34, 0.82], [0.34, 0.18]])),
    stroke('#00bbf9', 'M', polyPts([[0.38, 0.26], [0.62, 0.26], [0.62, 0.72], [0.38, 0.72], [0.38, 0.26]])),
    stroke('#64748b', 'M', circlePts(0.5, 0.77, 0.025, 0.025, 8)),
  ],
  chai: [
    stroke('#ff6b00', 'L', polyPts([[0.3, 0.44], [0.7, 0.44], [0.64, 0.78], [0.36, 0.78], [0.3, 0.44]])),
    stroke('#ff6b00', 'M', circlePts(0.7, 0.58, 0.09, 0.1, 12, -Math.PI * 0.5, Math.PI * 0.5)),
    stroke('#64748b', 'S', polyPts([[0.42, 0.36], [0.46, 0.28], [0.42, 0.2]])),
    stroke('#64748b', 'S', polyPts([[0.56, 0.36], [0.6, 0.28], [0.56, 0.2]])),
  ],
  book: [
    stroke('#2962ff', 'L', polyPts([[0.26, 0.22], [0.74, 0.22], [0.74, 0.78], [0.26, 0.78], [0.26, 0.22]])),
    stroke('#0f172a', 'M', linePts(0.34, 0.22, 0.34, 0.78, 6)),
    stroke('#ffd60a', 'M', polyPts([[0.42, 0.36], [0.64, 0.36], [0.64, 0.48], [0.42, 0.48], [0.42, 0.36]])),
  ],
  sneakers: [
    stroke('#ff2a54', 'L', polyPts([[0.2, 0.66], [0.8, 0.66], [0.76, 0.54], [0.58, 0.48], [0.46, 0.36], [0.24, 0.42], [0.2, 0.66]])),
    stroke('#0f172a', 'M', linePts(0.2, 0.68, 0.8, 0.68, 6)),
    stroke('#00bbf9', 'S', linePts(0.46, 0.46, 0.54, 0.44, 3)),
    stroke('#00bbf9', 'S', linePts(0.5, 0.52, 0.58, 0.5, 3)),
  ],
  'red flag': [
    stroke('#0f172a', 'L', linePts(0.3, 0.18, 0.3, 0.84, 6)),
    stroke('#ff2a54', 'L', polyPts([[0.3, 0.2], [0.76, 0.32], [0.3, 0.46], [0.3, 0.2]])),
  ],
  momos: [
    stroke('#ffd60a', 'L', circlePts(0.5, 0.56, 0.24, 0.18, 22)),
    stroke('#ff6b00', 'M', polyPts([[0.32, 0.46], [0.42, 0.38], [0.5, 0.36], [0.58, 0.38], [0.68, 0.46]])),
    stroke('#ff2a54', 'M', circlePts(0.74, 0.72, 0.1, 0.07, 14)),
  ],
  skull: [
    stroke('#0f172a', 'L', circlePts(0.5, 0.44, 0.22, 0.2, 22)),
    stroke('#0f172a', 'L', polyPts([[0.36, 0.58], [0.38, 0.76], [0.62, 0.76], [0.64, 0.58]])),
    stroke('#0f172a', 'M', circlePts(0.42, 0.44, 0.045, 0.05, 10)),
    stroke('#0f172a', 'M', circlePts(0.58, 0.44, 0.045, 0.05, 10)),
    stroke('#0f172a', 'S', linePts(0.44, 0.68, 0.44, 0.76, 3)),
    stroke('#0f172a', 'S', linePts(0.5, 0.68, 0.5, 0.76, 3)),
    stroke('#0f172a', 'S', linePts(0.56, 0.68, 0.56, 0.76, 3)),
  ],
  headset: [
    stroke('#0f172a', 'L', circlePts(0.5, 0.48, 0.26, 0.26, 20, Math.PI, Math.PI * 2)),
    stroke('#8338ec', 'XL', polyPts([[0.2, 0.48], [0.28, 0.48], [0.28, 0.7], [0.2, 0.7], [0.2, 0.48]])),
    stroke('#8338ec', 'XL', polyPts([[0.72, 0.48], [0.8, 0.48], [0.8, 0.7], [0.72, 0.7], [0.72, 0.48]])),
    stroke('#00bbf9', 'M', polyPts([[0.24, 0.68], [0.36, 0.78], [0.48, 0.78]])),
  ],
  'chai glass': [
    stroke('#ff6b00', 'L', polyPts([[0.32, 0.44], [0.68, 0.44], [0.62, 0.8], [0.38, 0.8], [0.32, 0.44]])),
    stroke('#0f172a', 'S', linePts(0.35, 0.54, 0.65, 0.54, 5)),
    stroke('#64748b', 'S', polyPts([[0.43, 0.36], [0.47, 0.26], [0.43, 0.18]])),
    stroke('#64748b', 'S', polyPts([[0.57, 0.36], [0.61, 0.26], [0.57, 0.18]])),
  ],
  smartphone: [
    stroke('#0f172a', 'L', polyPts([[0.34, 0.18], [0.66, 0.18], [0.66, 0.82], [0.34, 0.82], [0.34, 0.18]])),
    stroke('#00bbf9', 'M', polyPts([[0.38, 0.26], [0.62, 0.26], [0.62, 0.72], [0.38, 0.72], [0.38, 0.26]])),
    stroke('#64748b', 'M', circlePts(0.5, 0.77, 0.025, 0.025, 8)),
  ],
  camera: [
    stroke('#0f172a', 'L', polyPts([[0.2, 0.34], [0.8, 0.34], [0.8, 0.74], [0.2, 0.74], [0.2, 0.34]])),
    stroke('#0f172a', 'M', polyPts([[0.36, 0.34], [0.42, 0.24], [0.58, 0.24], [0.64, 0.34]])),
    stroke('#00bbf9', 'L', circlePts(0.5, 0.54, 0.13, 0.13, 20)),
    stroke('#ff2a54', 'S', circlePts(0.7, 0.42, 0.025, 0.025, 8)),
  ],
  'ring light': [
    stroke('#ffd60a', 'XL', circlePts(0.5, 0.36, 0.2, 0.2, 24)),
    stroke('#0f172a', 'M', linePts(0.5, 0.56, 0.5, 0.82, 5)),
    stroke('#0f172a', 'M', linePts(0.5, 0.74, 0.34, 0.88, 4)),
    stroke('#0f172a', 'M', linePts(0.5, 0.74, 0.66, 0.88, 4)),
  ],
  backpack: [
    stroke('#2962ff', 'L', polyPts([[0.28, 0.32], [0.72, 0.32], [0.74, 0.8], [0.26, 0.8], [0.28, 0.32]])),
    stroke('#0f172a', 'M', circlePts(0.5, 0.32, 0.1, 0.08, 12, Math.PI, Math.PI * 2)),
    stroke('#ffd60a', 'M', polyPts([[0.34, 0.54], [0.66, 0.54], [0.66, 0.74], [0.34, 0.74], [0.34, 0.54]])),
  ],
  laptop: [
    stroke('#0f172a', 'L', polyPts([[0.24, 0.26], [0.76, 0.26], [0.76, 0.62], [0.24, 0.62], [0.24, 0.26]])),
    stroke('#00bbf9', 'M', polyPts([[0.28, 0.31], [0.72, 0.31], [0.72, 0.57], [0.28, 0.57], [0.28, 0.31]])),
    stroke('#64748b', 'L', polyPts([[0.24, 0.62], [0.14, 0.78], [0.86, 0.78], [0.76, 0.62]])),
  ],
  'coffee mug': [
    stroke('#ff6b00', 'L', polyPts([[0.3, 0.42], [0.66, 0.42], [0.64, 0.78], [0.32, 0.78], [0.3, 0.42]])),
    stroke('#ff6b00', 'M', circlePts(0.66, 0.58, 0.1, 0.11, 14, -Math.PI * 0.5, Math.PI * 0.5)),
    stroke('#64748b', 'S', polyPts([[0.42, 0.34], [0.46, 0.24], [0.42, 0.16]])),
    stroke('#64748b', 'S', polyPts([[0.54, 0.34], [0.58, 0.24], [0.54, 0.16]])),
  ],
  katana: [
    stroke('#64748b', 'M', polyPts([[0.82, 0.18], [0.76, 0.28], [0.4, 0.62], [0.36, 0.58], [0.72, 0.24], [0.82, 0.18]])),
    stroke('#ffd60a', 'L', linePts(0.3, 0.52, 0.44, 0.66, 4)),
    stroke('#ff2a54', 'L', linePts(0.36, 0.6, 0.2, 0.76, 4)),
  ],
  sunglasses: [
    stroke('#0f172a', 'L', polyPts([[0.18, 0.44], [0.44, 0.44], [0.42, 0.62], [0.2, 0.62], [0.18, 0.44]])),
    stroke('#0f172a', 'L', polyPts([[0.56, 0.44], [0.82, 0.44], [0.8, 0.62], [0.58, 0.62], [0.56, 0.44]])),
    stroke('#0f172a', 'M', linePts(0.44, 0.48, 0.56, 0.48, 3)),
  ],
  'banana peel': [
    stroke('#ffd60a', 'L', polyPts([[0.5, 0.26], [0.44, 0.54], [0.22, 0.74]])),
    stroke('#ffd60a', 'L', polyPts([[0.5, 0.26], [0.52, 0.58], [0.5, 0.78]])),
    stroke('#ffd60a', 'L', polyPts([[0.5, 0.26], [0.6, 0.54], [0.78, 0.72]])),
  ],
  kite: [
    stroke('#ff2a54', 'L', polyPts([[0.5, 0.16], [0.74, 0.42], [0.5, 0.68], [0.26, 0.42], [0.5, 0.16]])),
    stroke('#0f172a', 'S', linePts(0.5, 0.16, 0.5, 0.68, 5)),
    stroke('#0f172a', 'S', linePts(0.26, 0.42, 0.74, 0.42, 5)),
    stroke('#ffd60a', 'M', polyPts([[0.5, 0.68], [0.44, 0.78], [0.56, 0.84], [0.48, 0.92]])),
  ],
};

export const BOT_DRAWABLE_WORDS = Object.keys(BOT_DRAWINGS);

export interface BotRoomHooks {
  getRoomSnapshot: (roomCode: string) => {
    isPrivate: boolean;
    phase: string;
    drawerId: string | null;
    currentCategory: WordCategory | null;
    secretWord: string;
    players: Player[];
  } | null;
  onBotBackfillTrigger: (roomCode: string) => void;
  onBotSelectWord: (roomCode: string, botId: string) => void;
  onBotVoteCategory: (
    roomCode: string,
    botId: string,
    category: VoteCategoryChoice
  ) => void;
  onBotStrokeBatch: (
    roomCode: string,
    botId: string,
    strokeId: string,
    template: BotStrokeTemplate,
    points: NormalizedPoint[],
    isStart: boolean,
    isEnd: boolean
  ) => void;
  onBotGuess: (roomCode: string, botId: string, guessText: string) => void;
}

export class BotController {
  private hooks: BotRoomHooks;
  private backfillTimers = new Map<string, NodeJS.Timeout>();
  private roundTimers = new Map<string, NodeJS.Timeout[]>();

  constructor(hooks: BotRoomHooks) {
    this.hooks = hooks;
  }

  public scheduleBackfill(roomCode: string, delayMs = 4000): void {
    this.clearBackfill(roomCode);
    const timer = setTimeout(() => {
      this.backfillTimers.delete(roomCode);
      this.hooks.onBotBackfillTrigger(roomCode);
    }, delayMs);
    this.backfillTimers.set(roomCode, timer);
  }

  public clearBackfill(roomCode: string): void {
    const t = this.backfillTimers.get(roomCode);
    if (t) {
      clearTimeout(t);
      this.backfillTimers.delete(roomCode);
    }
  }

  public stopRoundActions(roomCode: string): void {
    const timers = this.roundTimers.get(roomCode);
    if (timers) {
      for (const t of timers) clearTimeout(t);
      this.roundTimers.delete(roomCode);
    }
  }

  public cleanupRoom(roomCode: string): void {
    this.clearBackfill(roomCode);
    this.stopRoundActions(roomCode);
  }

  private addRoundTimer(roomCode: string, timer: NodeJS.Timeout): void {
    const list = this.roundTimers.get(roomCode) ?? [];
    list.push(timer);
    this.roundTimers.set(roomCode, list);
  }

  public startBotCategoryVote(roomCode: string, botIds: string[]): void {
    this.stopRoundActions(roomCode);
    botIds.forEach((botId, idx) => {
      const delay = 1400 + idx * 700 + Math.floor(Math.random() * 1200);
      const choice =
        VOTE_CATEGORY_CHOICES[
          Math.floor(Math.random() * VOTE_CATEGORY_CHOICES.length)
        ];
      const t = setTimeout(() => {
        this.hooks.onBotVoteCategory(roomCode, botId, choice);
      }, delay);
      this.addRoundTimer(roomCode, t);
    });
  }

  public startBotWordSelect(roomCode: string, botId: string): void {
    this.stopRoundActions(roomCode);
    const delay = 1400 + Math.floor(Math.random() * 1000);
    const t = setTimeout(() => {
      this.hooks.onBotSelectWord(roomCode, botId);
    }, delay);
    this.addRoundTimer(roomCode, t);
  }

  public startBotRound(roomCode: string): void {
    this.stopRoundActions(roomCode);
    const snap = this.hooks.getRoomSnapshot(roomCode);
    if (!snap || snap.phase !== 'DRAWING') return;

    const drawer = snap.players.find((p) => p.id === snap.drawerId);

    // If a bot is drawing, pace its strokes smoothly across 18-25 seconds
    if (drawer?.isBot) {
      const key = snap.secretWord.trim().toLowerCase();
      const templates =
        BOT_DRAWINGS[key] ??
        BOT_DRAWINGS[
          BOT_DRAWABLE_WORDS[
            Math.floor(Math.random() * BOT_DRAWABLE_WORDS.length)
          ]
        ];

      const chunkSize = 2;
      const chunksPerTemplate = templates.map((tpl) =>
        Math.max(1, Math.ceil(tpl.points.length / chunkSize))
      );
      const totalChunks = chunksPerTemplate.reduce((acc, c) => acc + c, 0);
      const strokeGaps = Math.max(0, templates.length - 1);

      const targetDurationMs = 18000 + Math.floor(Math.random() * 7000);
      const initialDelay = 600;
      const availableMs = Math.max(16000, targetDurationMs - initialDelay);

      const pauseBudget = strokeGaps > 0 ? Math.round(availableMs * 0.22) : 0;
      const strokePauseMs =
        strokeGaps > 0 ? Math.round(pauseBudget / strokeGaps) : 0;
      const chunkIntervals = Math.max(1, totalChunks - 1);
      const chunkStepMs = Math.max(
        180,
        Math.round((availableMs - pauseBudget) / chunkIntervals)
      );

      let delayAcc = initialDelay;
      templates.forEach((tpl, tplIdx) => {
        const strokeId = `bot-stroke-${crypto.randomUUID()}`;
        const pts = tpl.points;
        for (let i = 0; i < pts.length; i += chunkSize) {
          const chunk = pts.slice(i, i + chunkSize);
          const isStart = i === 0;
          const isEnd = i + chunkSize >= pts.length;
          const t = setTimeout(() => {
            this.hooks.onBotStrokeBatch(
              roomCode,
              drawer.id,
              strokeId,
              tpl,
              chunk,
              isStart,
              isEnd
            );
          }, delayAcc);
          this.addRoundTimer(roomCode, t);
          delayAcc += chunkStepMs;
        }
        if (tplIdx < templates.length - 1) {
          delayAcc += strokePauseMs;
        }
      });
    }

    // Schedule plausible bot guesses for non-drawing bots from the active category
    const guesserBots = snap.players.filter(
      (p) => p.isBot && p.id !== snap.drawerId
    );
    const decoyPool = snap.currentCategory
      ? getAllWordsInCategory(snap.currentCategory)
      : getAllWordsFlat();

    guesserBots.forEach((bot, idx) => {
      const humanCount = snap.players.filter((p) => !p.isBot && p.connected).length;
      const firstGuessMs =
        (drawer?.isBot ? 13000 : 8000) +
        idx * 3500 +
        Math.floor(Math.random() * 6000);
      const secondGuessMs =
        firstGuessMs + 9000 + Math.floor(Math.random() * 8000);
      const solveMs =
        (humanCount > 0 && drawer?.isBot ? 28000 : 22000) +
        idx * 7000 +
        Math.floor(Math.random() * 10000);

      const pickDecoy = () => {
        for (let attempt = 0; attempt < 10; attempt++) {
          const w = decoyPool[Math.floor(Math.random() * decoyPool.length)];
          if (w.toLowerCase() !== snap.secretWord.toLowerCase()) return w;
        }
        return 'banana';
      };

      const t1 = setTimeout(() => {
        this.hooks.onBotGuess(roomCode, bot.id, pickDecoy());
      }, firstGuessMs);
      this.addRoundTimer(roomCode, t1);

      const t2 = setTimeout(() => {
        this.hooks.onBotGuess(roomCode, bot.id, pickDecoy());
      }, secondGuessMs);
      this.addRoundTimer(roomCode, t2);

      // ~70% chance a bot solves it late in the round so games stay lively
      if (Math.random() < 0.7 && solveMs < 55000) {
        const t3 = setTimeout(() => {
          this.hooks.onBotGuess(roomCode, bot.id, snap.secretWord);
        }, solveMs);
        this.addRoundTimer(roomCode, t3);
      }
    });
  }
}
