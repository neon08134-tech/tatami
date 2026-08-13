import { hash01 } from '../core/rng';
import { ME_MM } from '../core/spec';
import type { Mat } from '../core/tatami';
import type { Camera } from './camera';

/** 縁の見た目の太さ（CSS px、ズームに関わらず一定）。 */
const HERI_PX = 8;

/**
 * 目の溝を描き始めるズーム下限（px/mm）。これ未満では畳表を一望できるだけで、
 * 個々の目は見えない＝俯瞰で数えることを原理的に不可能にするための閾値。
 */
const LOD_GROOVE_MIN_ZOOM = 0.6;

type Point = [number, number];
type Orientation = 'h' | 'v';

/** ローカル座標(mm, lx=長辺方向 ly=短辺方向)をスクリーン座標へ変換する。rotated なら長辺を部屋のY方向に向ける。 */
function toScreen(mat: Mat, camera: Camera, lx: number, ly: number): Point {
  const wx = mat.rotated ? mat.x + ly : mat.x + lx;
  const wy = mat.rotated ? mat.y + lx : mat.y + ly;
  return camera.worldToScreen(wx, wy);
}

function orientationOf(mat: Mat): Orientation {
  return mat.rotated ? 'v' : 'h';
}

function rectFromCorners(p0: Point, p1: Point): { x: number; y: number; w: number; h: number } {
  const x = Math.min(p0[0], p1[0]);
  const y = Math.min(p0[1], p1[1]);
  return { x, y, w: Math.abs(p1[0] - p0[0]), h: Math.abs(p1[1] - p0[1]) };
}

const HERI_COLORS: Record<Mat['heriStyle'], string> = {
  無地: '#4a3524',
  高麗中紋: '#2c2a28',
  七宝: '#2e3f52',
  桐紋: '#3f2f47',
};

export function drawMat(
  ctx: CanvasRenderingContext2D,
  camera: Camera,
  mat: Mat,
  debug: boolean,
): void {
  const { long: L, short: S, meCount } = mat;
  const orient = orientationOf(mat);

  const outer = rectFromCorners(toScreen(mat, camera, 0, 0), toScreen(mat, camera, L, S));
  const { x: sx0, y: sy0, w, h } = outer;

  const nominalWidth = mat.weave === '目積' ? ME_MM / 2 : ME_MM;
  const hasHalf = mat.halfMeAtEdge[0] || mat.halfMeAtEdge[1];
  const meWidthActual = hasHalf ? nominalWidth : S / meCount;
  const halfWidth = hasHalf ? S - meCount * nominalWidth : 0;
  const bandsStartY = mat.halfMeAtEdge[0] ? halfWidth : 0;
  const grooveScreenSpacing = meWidthActual * camera.zoom;

  ctx.save();
  ctx.beginPath();
  ctx.rect(sx0, sy0, w, h);
  ctx.clip();

  if (camera.zoom >= LOD_GROOVE_MIN_ZOOM) {
    // 半目スリバー（丸目に数えない、縁の下に隠れる想定の帯）
    if (mat.halfMeAtEdge[0]) {
      drawHalfBand(ctx, mat, camera, 0, halfWidth, L);
      if (debug) drawHalfLabel(ctx, mat, camera, halfWidth / 2);
    }
    if (mat.halfMeAtEdge[1]) {
      const startY = bandsStartY + meCount * meWidthActual;
      drawHalfBand(ctx, mat, camera, startY, S, L);
      if (debug) drawHalfLabel(ctx, mat, camera, (startY + S) / 2);
    }

    // 1. 帯ごとに丸みを帯びたい草の畝を陰影で表現する
    //    （溝＝畝の中心が最も暗く、隣の帯との境界＝畝の頂点が最も明るい。
    //     境界の明るさを両隣で揃えることで帯同士がバーコード状に途切れず連続して見える）
    for (let i = 0; i < meCount; i++) {
      const y0 = bandsStartY + i * meWidthActual;
      const y1 = bandsStartY + (i + 1) * meWidthActual;
      const p0 = toScreen(mat, camera, 0, y0);
      const p1 = toScreen(mat, camera, L, y1);
      const jitter = (hash01(mat.seed, i, 0) - 0.5) * 3;
      fillBand(ctx, p0, p1, orient, [
        [0, agingColor(mat.aging, jitter + 5)],
        [0.5, agingColor(mat.aging, jitter - 6)],
        [1, agingColor(mat.aging, jitter + 5)],
      ]);
    }

    // 2. 目の溝（長辺と平行。短辺方向に meCount 本並ぶ）
    for (let i = 0; i < meCount; i++) {
      const yMm = bandsStartY + (i + 0.5) * meWidthActual;
      const p0 = toScreen(mat, camera, 0, yMm);
      const p1 = toScreen(mat, camera, L, yMm);
      drawGrooveLine(ctx, p0, p1, orient);
      if (debug) drawGrooveIndex(ctx, p0, orient, i + 1);
    }

    // 3. 傷・シミ
    for (const b of mat.blemishes) {
      drawBlemish(ctx, mat, camera, b);
    }
  } else {
    // ズームアウト時: 個別の溝は潰れて見えるのでベース色のみ
    ctx.fillStyle = agingColor(mat.aging, 0);
    ctx.fillRect(sx0, sy0, w, h);
  }

  // 4. 畳表の粒状グレイン（イ草の繊維感）
  drawGrain(ctx, sx0, sy0, w, h);

  // 5. うっすらとしたヴィネット（奥行き）
  drawVignette(ctx, sx0, sy0, w, h);

  ctx.restore();

  // 6. 縁（布地の織りを意識した二重線＋点線）
  drawHeri(ctx, sx0, sy0, w, h, mat.heriStyle);

  if (debug) drawMatLabel(ctx, mat, camera, grooveScreenSpacing);
}

function fillBand(
  ctx: CanvasRenderingContext2D,
  p0: Point,
  p1: Point,
  orient: Orientation,
  stops: [number, string][],
): void {
  const { x, y, w, h } = rectFromCorners(p0, p1);
  const grad =
    orient === 'h' ? ctx.createLinearGradient(0, y, 0, y + h) : ctx.createLinearGradient(x, 0, x + w, 0);
  for (const [offset, color] of stops) grad.addColorStop(offset, color);
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w + 0.5, h + 0.5);
}

function drawHalfBand(
  ctx: CanvasRenderingContext2D,
  mat: Mat,
  camera: Camera,
  y0: number,
  y1: number,
  L: number,
): void {
  const p0 = toScreen(mat, camera, 0, y0);
  const p1 = toScreen(mat, camera, L, y1);
  const { x, y, w, h } = rectFromCorners(p0, p1);
  ctx.fillStyle = agingColor(mat.aging, -18);
  ctx.fillRect(x, y, w + 0.5, h + 0.5);
  ctx.strokeStyle = 'rgba(0,0,0,0.3)';
  ctx.setLineDash([2, 2]);
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
  ctx.setLineDash([]);
}

function drawHalfLabel(ctx: CanvasRenderingContext2D, mat: Mat, camera: Camera, yMid: number): void {
  const p = toScreen(mat, camera, mat.long * 0.02, yMid);
  ctx.fillStyle = 'rgba(120,200,255,0.95)';
  ctx.font = 'bold 11px sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('半', p[0], p[1]);
}

function drawGrooveLine(ctx: CanvasRenderingContext2D, p0: Point, p1: Point, orient: Orientation): void {
  if (orient === 'h') {
    const y = p0[1];
    const x0 = Math.min(p0[0], p1[0]);
    const x1 = Math.max(p0[0], p1[0]);
    const grad = ctx.createLinearGradient(0, y - 3, 0, y + 3);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.5, 'rgba(20,15,5,0.22)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x0, y - 3, x1 - x0, 6);

    ctx.strokeStyle = 'rgba(255,250,230,0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x0, y + 1.5);
    ctx.lineTo(x1, y + 1.5);
    ctx.stroke();
  } else {
    const x = p0[0];
    const y0 = Math.min(p0[1], p1[1]);
    const y1 = Math.max(p0[1], p1[1]);
    const grad = ctx.createLinearGradient(x - 3, 0, x + 3, 0);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.5, 'rgba(20,15,5,0.22)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x - 3, y0, 6, y1 - y0);

    ctx.strokeStyle = 'rgba(255,250,230,0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 1.5, y0);
    ctx.lineTo(x + 1.5, y1);
    ctx.stroke();
  }
}

function drawGrooveIndex(ctx: CanvasRenderingContext2D, p: Point, orient: Orientation, n: number): void {
  ctx.fillStyle = 'rgba(255,0,0,0.9)';
  ctx.font = '10px monospace';
  ctx.textBaseline = orient === 'h' ? 'middle' : 'top';
  ctx.textAlign = orient === 'h' ? 'left' : 'center';
  const offset = orient === 'h' ? ([p[0] + 4, p[1]] as Point) : ([p[0], p[1] + 4] as Point);
  ctx.fillText(String(n), offset[0], offset[1]);
  ctx.textAlign = 'left';
}

function drawBlemish(
  ctx: CanvasRenderingContext2D,
  mat: Mat,
  camera: Camera,
  b: Mat['blemishes'][number],
): void {
  const [sx, sy] = toScreen(mat, camera, b.x, b.y);
  const r = Math.max(1, b.radius * camera.zoom);
  const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
  const color = b.kind === '焦げ' ? '20,14,8' : '40,50,55';
  grad.addColorStop(0, `rgba(${color},0.55)`);
  grad.addColorStop(0.7, `rgba(${color},0.3)`);
  grad.addColorStop(1, `rgba(${color},0)`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawMatLabel(
  ctx: CanvasRenderingContext2D,
  mat: Mat,
  camera: Camera,
  grooveScreenSpacing: number,
): void {
  const [sx, sy] = toScreen(mat, camera, 0, 0);
  const lines = [
    `#${mat.id} ${mat.spec}/${mat.weave}${mat.rotated ? '(回転)' : ''}`,
    `meCount=${mat.meCount}${mat.halfMeAtEdge.some(Boolean) ? ' +半目' : ''}`,
    `groove=${grooveScreenSpacing.toFixed(1)}px`,
  ];
  ctx.font = '11px monospace';
  ctx.textBaseline = 'top';
  const padding = 4;
  const lineH = 13;
  const boxW = 150;
  const boxH = lines.length * lineH + padding * 2;
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fillRect(sx + 2, sy + 2, boxW, boxH);
  ctx.fillStyle = '#8f8';
  lines.forEach((line, i) => {
    ctx.fillText(line, sx + 2 + padding, sy + 2 + padding + i * lineH);
  });
}

export function drawHeri(
  ctx: CanvasRenderingContext2D,
  sx0: number,
  sy0: number,
  w: number,
  h: number,
  style: Mat['heriStyle'],
): void {
  ctx.strokeStyle = HERI_COLORS[style];
  ctx.lineWidth = HERI_PX;
  ctx.setLineDash([3, 2]);
  ctx.strokeRect(sx0, sy0, w, h);
  ctx.setLineDash([]);

  ctx.strokeStyle = 'rgba(235,215,180,0.3)';
  ctx.lineWidth = 1;
  ctx.strokeRect(sx0 + HERI_PX / 2 + 1, sy0 + HERI_PX / 2 + 1, w - HERI_PX - 2, h - HERI_PX - 2);

  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.lineWidth = 1;
  ctx.strokeRect(sx0 - HERI_PX / 2, sy0 - HERI_PX / 2, w + HERI_PX, h + HERI_PX);
}

export function drawVignette(ctx: CanvasRenderingContext2D, sx0: number, sy0: number, w: number, h: number): void {
  const cx = sx0 + w / 2;
  const cy = sy0 + h / 2;
  const rOuter = Math.max(w, h) * 0.75;
  const grad = ctx.createRadialGradient(cx, cy, rOuter * 0.35, cx, cy, rOuter);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.2)');
  ctx.fillStyle = grad;
  ctx.fillRect(sx0, sy0, w, h);
}

let grainPatternCache: CanvasPattern | null = null;

export function drawGrain(ctx: CanvasRenderingContext2D, sx0: number, sy0: number, w: number, h: number): void {
  const pattern = getGrainPattern(ctx);
  ctx.globalCompositeOperation = 'overlay';
  ctx.globalAlpha = 0.32;
  ctx.fillStyle = pattern;
  ctx.fillRect(sx0, sy0, w, h);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}

function getGrainPattern(ctx: CanvasRenderingContext2D): CanvasPattern {
  if (!grainPatternCache) {
    const size = 96;
    const tile = document.createElement('canvas');
    tile.width = size;
    tile.height = size;
    const tctx = tile.getContext('2d')!;
    const img = tctx.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const idx = (y * size + x) * 4;
        const v = hash01(1337, x, y);
        const gray = 110 + Math.floor(v * 145);
        img.data[idx] = gray;
        img.data[idx + 1] = gray;
        img.data[idx + 2] = gray;
        img.data[idx + 3] = 30 + Math.floor(v * 60);
      }
    }
    tctx.putImageData(img, 0, 0);
    grainPatternCache = ctx.createPattern(tile, 'repeat')!;
  }
  return grainPatternCache;
}

export function agingColor(aging: number, lightnessJitter: number): string {
  const stops: [number, number, number, number][] = [
    [0, 84, 26, 54],
    [0.5, 48, 42, 61],
    [1, 27, 30, 40],
  ];
  const a = Math.max(0, Math.min(1, aging));
  let lo = stops[0];
  let hi = stops[stops.length - 1];
  for (let i = 0; i < stops.length - 1; i++) {
    if (a >= stops[i][0] && a <= stops[i + 1][0]) {
      lo = stops[i];
      hi = stops[i + 1];
      break;
    }
  }
  const span = hi[0] - lo[0] || 1;
  const t = (a - lo[0]) / span;
  const h = lo[1] + (hi[1] - lo[1]) * t;
  const s = lo[2] + (hi[2] - lo[2]) * t;
  const l = clamp(lo[3] + (hi[3] - lo[3]) * t + lightnessJitter, 8, 92);
  return `hsl(${h}, ${s}%, ${l}%)`;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}
