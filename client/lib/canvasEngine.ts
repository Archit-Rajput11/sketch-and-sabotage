import {
  CANVAS_PAPER_COLOR,
  CanvasAction,
  FillAction,
  NormalizedPoint,
  StrokeAction,
} from '@/types/drawing';

export function clamp01(value: number): number {
  if (value < 0) return 0;
  if (value > 1) return 1;
  return value;
}

function hashStrokeSeed(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  return hash;
}

const GALAXY_PALETTE = [
  '#4C1D95',
  '#7C3AED',
  '#C026D3',
  '#EC4899',
  '#6366F1',
  '#9333EA',
];

function traceSmoothStrokePath(
  ctx: CanvasRenderingContext2D,
  pts: NormalizedPoint[],
  logicalSize: number
): void {
  ctx.beginPath();
  const p0x = pts[0].x * logicalSize;
  const p0y = pts[0].y * logicalSize;
  const p1x = pts[1].x * logicalSize;
  const p1y = pts[1].y * logicalSize;

  ctx.moveTo(p0x, p0y);
  ctx.lineTo((p0x + p1x) / 2, (p0y + p1y) / 2);

  for (let i = 1; i < pts.length - 1; i++) {
    const cx = pts[i].x * logicalSize;
    const cy = pts[i].y * logicalSize;
    const nx = pts[i + 1].x * logicalSize;
    const ny = pts[i + 1].y * logicalSize;
    const midX = (cx + nx) / 2;
    const midY = (cy + ny) / 2;
    ctx.quadraticCurveTo(cx, cy, midX, midY);
  }

  const last = pts[pts.length - 1];
  ctx.lineTo(last.x * logicalSize, last.y * logicalSize);
}

/**
 * Draw a single stroke onto a 2D context using quadratic midpoint smoothing.
 * Supports solid, rainbow, neon glow, and galaxy cosmic brush styles.
 * Expects ctx transform to be scaled such that drawing space is [0..logicalSize].
 */
export function drawSmoothStroke(
  ctx: CanvasRenderingContext2D,
  stroke: StrokeAction,
  logicalSize: number,
  alpha = 1
): void {
  if (stroke.points.length === 0 || logicalSize <= 0 || alpha <= 0) return;

  const lineWidth = Math.max(1.5, stroke.normalizedSize * logicalSize);
  const isEraser = stroke.tool === 'eraser';
  const style = isEraser ? 'solid' : stroke.brushStyle ?? 'solid';
  const drawColor = isEraser ? CANVAS_PAPER_COLOR : stroke.color;
  const pts = stroke.points;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (style === 'rainbow') {
    const seed = hashStrokeSeed(stroke.id) % 360;
    ctx.lineWidth = lineWidth;
    if (pts.length === 1) {
      ctx.fillStyle = `hsl(${seed}, 92%, 52%)`;
      ctx.beginPath();
      ctx.arc(
        pts[0].x * logicalSize,
        pts[0].y * logicalSize,
        lineWidth / 2,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.restore();
      return;
    }

    if (pts.length === 2) {
      ctx.strokeStyle = `hsl(${seed}, 92%, 52%)`;
      ctx.beginPath();
      ctx.moveTo(pts[0].x * logicalSize, pts[0].y * logicalSize);
      ctx.lineTo(pts[1].x * logicalSize, pts[1].y * logicalSize);
      ctx.stroke();
      ctx.restore();
      return;
    }

    let prevX = pts[0].x * logicalSize;
    let prevY = pts[0].y * logicalSize;
    for (let i = 1; i < pts.length - 1; i++) {
      const cx = pts[i].x * logicalSize;
      const cy = pts[i].y * logicalSize;
      const nx = pts[i + 1].x * logicalSize;
      const ny = pts[i + 1].y * logicalSize;
      const midX = (cx + nx) / 2;
      const midY = (cy + ny) / 2;
      ctx.strokeStyle = `hsl(${(seed + i * 16) % 360}, 92%, 52%)`;
      ctx.beginPath();
      ctx.moveTo(prevX, prevY);
      ctx.quadraticCurveTo(cx, cy, midX, midY);
      ctx.stroke();
      prevX = midX;
      prevY = midY;
    }
    const last = pts[pts.length - 1];
    ctx.strokeStyle = `hsl(${(seed + pts.length * 16) % 360}, 92%, 52%)`;
    ctx.beginPath();
    ctx.moveTo(prevX, prevY);
    ctx.lineTo(last.x * logicalSize, last.y * logicalSize);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (style === 'neon') {
    const glowColor = drawColor === '#0f172a' ? '#00f5d4' : drawColor;
    if (pts.length === 1) {
      const px = pts[0].x * logicalSize;
      const py = pts[0].y * logicalSize;
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = Math.max(12, lineWidth * 1.4);
      ctx.fillStyle = glowColor;
      ctx.beginPath();
      ctx.arc(px, py, (lineWidth * 1.15) / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 4;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(px, py, Math.max(1.5, (lineWidth * 0.44) / 2), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    const strokeGlowPath = () => {
      if (pts.length === 2) {
        ctx.beginPath();
        ctx.moveTo(pts[0].x * logicalSize, pts[0].y * logicalSize);
        ctx.lineTo(pts[1].x * logicalSize, pts[1].y * logicalSize);
      } else {
        traceSmoothStrokePath(ctx, pts, logicalSize);
      }
    };

    ctx.shadowColor = glowColor;
    ctx.shadowBlur = Math.max(12, lineWidth * 1.4);
    ctx.strokeStyle = glowColor;
    ctx.lineWidth = lineWidth * 1.18;
    strokeGlowPath();
    ctx.stroke();

    ctx.shadowBlur = 4;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(1.5, lineWidth * 0.42);
    strokeGlowPath();
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (style === 'galaxy') {
    const seed = hashStrokeSeed(stroke.id);
    if (pts.length === 1) {
      const px = pts[0].x * logicalSize;
      const py = pts[0].y * logicalSize;
      ctx.shadowColor = '#EC4899';
      ctx.shadowBlur = Math.max(8, lineWidth * 0.9);
      ctx.fillStyle = GALAXY_PALETTE[seed % GALAXY_PALETTE.length];
      ctx.beginPath();
      ctx.arc(px, py, lineWidth / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(px, py, Math.max(1.2, lineWidth * 0.14), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    // Cosmic aura underglow
    ctx.shadowColor = '#D946EF';
    ctx.shadowBlur = Math.max(8, lineWidth * 0.85);
    ctx.strokeStyle = '#4C1D95';
    ctx.lineWidth = lineWidth * 1.18;
    if (pts.length === 2) {
      ctx.beginPath();
      ctx.moveTo(pts[0].x * logicalSize, pts[0].y * logicalSize);
      ctx.lineTo(pts[1].x * logicalSize, pts[1].y * logicalSize);
    } else {
      traceSmoothStrokePath(ctx, pts, logicalSize);
    }
    ctx.stroke();

    // Shifting cosmic foreground
    ctx.shadowBlur = 0;
    ctx.lineWidth = lineWidth * 0.88;
    if (pts.length === 2) {
      ctx.strokeStyle = GALAXY_PALETTE[seed % GALAXY_PALETTE.length];
      ctx.beginPath();
      ctx.moveTo(pts[0].x * logicalSize, pts[0].y * logicalSize);
      ctx.lineTo(pts[1].x * logicalSize, pts[1].y * logicalSize);
      ctx.stroke();
    } else {
      let prevX = pts[0].x * logicalSize;
      let prevY = pts[0].y * logicalSize;
      for (let i = 1; i < pts.length - 1; i++) {
        const cx = pts[i].x * logicalSize;
        const cy = pts[i].y * logicalSize;
        const nx = pts[i + 1].x * logicalSize;
        const ny = pts[i + 1].y * logicalSize;
        const midX = (cx + nx) / 2;
        const midY = (cy + ny) / 2;
        ctx.strokeStyle =
          GALAXY_PALETTE[(seed + Math.floor(i / 2)) % GALAXY_PALETTE.length];
        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.quadraticCurveTo(cx, cy, midX, midY);
        ctx.stroke();
        prevX = midX;
        prevY = midY;
      }
      const last = pts[pts.length - 1];
      ctx.strokeStyle =
        GALAXY_PALETTE[(seed + Math.floor(pts.length / 2)) % GALAXY_PALETTE.length];
      ctx.beginPath();
      ctx.moveTo(prevX, prevY);
      ctx.lineTo(last.x * logicalSize, last.y * logicalSize);
      ctx.stroke();
    }

    // Subtle deterministic starlight speckles
    ctx.fillStyle = '#FEF9C3';
    for (let i = 0; i < pts.length; i += 4) {
      const h = (seed + i * 73) % 100;
      const offsetX = (((h % 11) - 5) / 10) * lineWidth * 0.55;
      const offsetY = ((((h * 7) % 11) - 5) / 10) * lineWidth * 0.55;
      ctx.beginPath();
      ctx.arc(
        pts[i].x * logicalSize + offsetX,
        pts[i].y * logicalSize + offsetY,
        Math.max(1, lineWidth * 0.11),
        0,
        Math.PI * 2
      );
      ctx.fill();
    }

    ctx.restore();
    return;
  }

  // Standard solid brush / eraser
  ctx.strokeStyle = drawColor;
  ctx.fillStyle = drawColor;
  ctx.lineWidth = lineWidth;

  if (pts.length === 1) {
    const px = pts[0].x * logicalSize;
    const py = pts[0].y * logicalSize;
    ctx.beginPath();
    ctx.arc(px, py, lineWidth / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (pts.length === 2) {
    ctx.beginPath();
    ctx.moveTo(pts[0].x * logicalSize, pts[0].y * logicalSize);
    ctx.lineTo(pts[1].x * logicalSize, pts[1].y * logicalSize);
    ctx.stroke();
    ctx.restore();
    return;
  }

  traceSmoothStrokePath(ctx, pts, logicalSize);
  ctx.stroke();
  ctx.restore();
}

function hexToRgba(hex: string): [number, number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return [r, g, b, 255];
  }
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return [r, g, b, 255];
}

/**
 * Scanline flood fill operating directly on backing pixel ImageData.
 * Respects normalized coordinates so fills replay accurately at any DPI/size.
 */
export function applyFloodFill(
  ctx: CanvasRenderingContext2D,
  fill: FillAction
): void {
  const width = ctx.canvas.width;
  const height = ctx.canvas.height;
  if (width <= 0 || height <= 0) return;

  const startX = Math.min(width - 1, Math.max(0, Math.floor(fill.point.x * width)));
  const startY = Math.min(height - 1, Math.max(0, Math.floor(fill.point.y * height)));

  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  const startIdx = (startY * width + startX) * 4;
  const targetR = data[startIdx];
  const targetG = data[startIdx + 1];
  const targetB = data[startIdx + 2];
  const targetA = data[startIdx + 3];

  const [fillR, fillG, fillB, fillA] = hexToRgba(fill.color);

  // Skip if target pixel is already effectively the fill color
  if (
    Math.abs(targetR - fillR) <= 4 &&
    Math.abs(targetG - fillG) <= 4 &&
    Math.abs(targetB - fillB) <= 4 &&
    Math.abs(targetA - fillA) <= 4
  ) {
    return;
  }

  const tolerance = 34;
  const visited = new Uint8Array(width * height);

  const matchesTarget = (pixelPos: number): boolean => {
    const idx = pixelPos * 4;
    return (
      Math.abs(data[idx] - targetR) <= tolerance &&
      Math.abs(data[idx + 1] - targetG) <= tolerance &&
      Math.abs(data[idx + 2] - targetB) <= tolerance &&
      Math.abs(data[idx + 3] - targetA) <= tolerance
    );
  };

  const colorPixel = (pixelPos: number): void => {
    const idx = pixelPos * 4;
    data[idx] = fillR;
    data[idx + 1] = fillG;
    data[idx + 2] = fillB;
    data[idx + 3] = fillA;
  };

  const stack: number[] = [startX, startY];

  while (stack.length > 0) {
    const y = stack.pop()!;
    const x = stack.pop()!;

    let currX = x;
    let pos = y * width + currX;
    if (visited[pos] || !matchesTarget(pos)) continue;

    while (currX > 0 && !visited[pos - 1] && matchesTarget(pos - 1)) {
      currX--;
      pos--;
    }

    let spanAbove = false;
    let spanBelow = false;

    while (currX < width && !visited[pos] && matchesTarget(pos)) {
      visited[pos] = 1;
      colorPixel(pos);

      if (y > 0) {
        const abovePos = pos - width;
        const aboveMatches = !visited[abovePos] && matchesTarget(abovePos);
        if (!spanAbove && aboveMatches) {
          stack.push(currX, y - 1);
          spanAbove = true;
        } else if (spanAbove && !aboveMatches) {
          spanAbove = false;
        }
      }

      if (y < height - 1) {
        const belowPos = pos + width;
        const belowMatches = !visited[belowPos] && matchesTarget(belowPos);
        if (!spanBelow && belowMatches) {
          stack.push(currX, y + 1);
          spanBelow = true;
        } else if (spanBelow && !belowMatches) {
          spanBelow = false;
        }
      }

      currX++;
      pos++;
    }
  }

  ctx.putImageData(imageData, 0, 0);
}

/**
 * Clears the canvas to crisp paper white and replays an ordered list of normalized actions.
 */
export function replayCanvasActions(
  ctx: CanvasRenderingContext2D,
  actions: CanvasAction[],
  logicalSize: number,
  dpr: number
): void {
  const backingSize = ctx.canvas.width;
  if (backingSize <= 0 || logicalSize <= 0) return;

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = CANVAS_PAPER_COLOR;
  ctx.fillRect(0, 0, backingSize, backingSize);
  ctx.restore();

  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  for (const action of actions) {
    if (action.type === 'stroke') {
      drawSmoothStroke(ctx, action, logicalSize, 1);
    } else if (action.type === 'fill') {
      applyFloodFill(ctx, action);
    }
  }

  ctx.restore();
}

export function distanceBetweenPoints(
  a: NormalizedPoint,
  b: NormalizedPoint
): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}
