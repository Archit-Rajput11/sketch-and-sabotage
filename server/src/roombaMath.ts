import type { NormalizedPoint, StrokeAction } from './types';

export const ROOMBA_RADIUS = 0.06;
export const ROOMBA_INITIAL_VX = 0.008;
export const ROOMBA_INITIAL_VY = 0.006;
export const ROOMBA_ERASER_SIZE = ROOMBA_RADIUS * 2;
const FRAME_MS = 1000 / 60;

export function stepRoombaSimulation(
  durationMs: number,
  vx0 = ROOMBA_INITIAL_VX,
  vy0 = ROOMBA_INITIAL_VY,
  radius = ROOMBA_RADIUS
): { x: number; y: number; vx: number; vy: number; points: NormalizedPoint[] } {
  const frames = Math.max(1, Math.min(450, Math.round(durationMs / FRAME_MS)));
  let x = 0.5;
  let y = 0.5;
  let vx = vx0;
  let vy = vy0;
  const points: NormalizedPoint[] = [{ x, y }];

  for (let i = 0; i < frames; i++) {
    x += vx;
    y += vy;

    if (x <= radius) {
      x = radius;
      vx = Math.abs(vx);
    } else if (x >= 1 - radius) {
      x = 1 - radius;
      vx = -Math.abs(vx);
    }

    if (y <= radius) {
      y = radius;
      vy = Math.abs(vy);
    } else if (y >= 1 - radius) {
      y = 1 - radius;
      vy = -Math.abs(vy);
    }

    if (i % 2 === 0 || i === frames - 1) {
      points.push({ x, y });
    }
  }

  return { x, y, vx, vy, points };
}

/**
 * Generates an eraser StrokeAction matching the exact bouncing path the Roomba traveled.
 */
export function buildRoombaEraserStroke(
  id: string,
  startedAt: number,
  endedAt: number,
  vx0 = ROOMBA_INITIAL_VX,
  vy0 = ROOMBA_INITIAL_VY,
  radius = ROOMBA_RADIUS,
  relativeTimeMs = 0
): StrokeAction {
  const durationMs = Math.max(80, Math.min(6500, endedAt - startedAt));
  const sim = stepRoombaSimulation(durationMs, vx0, vy0, radius);

  return {
    id,
    type: 'stroke',
    tool: 'eraser',
    color: '#ffffff',
    sizeKey: 'XL',
    normalizedSize: radius * 2,
    brushStyle: 'solid',
    points: sim.points,
    isGhost: false,
    createdAt: endedAt,
    relativeTimeMs,
  };
}
