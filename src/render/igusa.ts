import { hash01 } from '../core/rng';
import { IGUSA_MM } from '../core/spec';
import type { Mat } from '../core/tatami';
import { agingColor, drawGrain, drawHeri, drawVignette } from './mat';
import type { Camera } from './camera';

/**
 * い草の間隔がこの px 未満になったら個別描画をやめる
 * （かなり寄らないと1本ずつは判別できない、という発狂モードの前提）。
 */
const MIN_STRAND_PX = 2;

/** この px 以上あれば1本ごとに番号を振れる（デバッグ検証用）。 */
const LABEL_EVERY_PX = 14;

export function drawIgusaMat(
  ctx: CanvasRenderingContext2D,
  camera: Camera,
  mat: Mat,
  debug: boolean,
): void {
  const { long: L, short: S, meCount: igusaCount } = mat;

  const [sx0, sy0] = camera.worldToScreen(0, 0);
  const [sx1, sy1] = camera.worldToScreen(L, S);
  const w = sx1 - sx0;
  const h = sy1 - sy0;

  const spacing = L / igusaCount;
  const screenSpacing = spacing * camera.zoom;

  ctx.save();
  ctx.beginPath();
  ctx.rect(sx0, sy0, w, h);
  ctx.clip();

  if (screenSpacing >= MIN_STRAND_PX) {
    // 画面に映っている範囲だけを計算してループする（本数が数千本あっても毎フレーム全部は処理しない）
    const [wx0] = camera.screenToWorld(0, 0);
    const [wx1] = camera.screenToWorld(camera.viewW, 0);
    const iStart = Math.max(0, Math.floor(wx0 / spacing) - 1);
    const iEnd = Math.min(igusaCount - 1, Math.ceil(wx1 / spacing) + 1);

    const labelInterval = screenSpacing >= LABEL_EVERY_PX ? 1 : screenSpacing >= 6 ? 10 : 50;

    for (let i = iStart; i <= iEnd; i++) {
      const lx = (i + 0.5) * spacing;
      const [sx] = camera.worldToScreen(lx, 0);
      const jitter = (hash01(mat.seed, i, 0) - 0.5) * 14;
      const stripeW = Math.max(1, spacing * camera.zoom * 0.82);

      ctx.fillStyle = agingColor(mat.aging, jitter);
      ctx.fillRect(sx - stripeW / 2, sy0, stripeW, h);

      if (debug && i % labelInterval === 0) {
        drawStrandIndex(ctx, sx, sy0, i + 1);
      }
    }
  } else {
    ctx.fillStyle = agingColor(mat.aging, 0);
    ctx.fillRect(sx0, sy0, w, h);
  }

  drawGrain(ctx, sx0, sy0, w, h);
  drawVignette(ctx, sx0, sy0, w, h);

  ctx.restore();

  drawHeri(ctx, sx0, sy0, w, h, mat.heriStyle);

  // 部屋レベルの集計パネル（画面固定, scene.ts側）と重ならないよう、畳自身の原点位置に追随させる
  if (debug) drawIgusaLabel(ctx, sx0, sy0, mat, screenSpacing);
}

function drawStrandIndex(ctx: CanvasRenderingContext2D, sx: number, sy0: number, n: number): void {
  ctx.fillStyle = 'rgba(255,0,0,0.9)';
  ctx.font = '9px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(String(n), sx, sy0 + 4);
  ctx.textAlign = 'left';
}

function drawIgusaLabel(
  ctx: CanvasRenderingContext2D,
  sx0: number,
  sy0: number,
  mat: Mat,
  screenSpacing: number,
): void {
  const lines = [
    `#${mat.id} ${mat.spec} (い草)`,
    `間隔=${IGUSA_MM.toFixed(2)}mm前後`,
    `igusaCount=${mat.meCount}`,
    `spacing=${screenSpacing.toFixed(2)}px`,
  ];
  ctx.font = '11px monospace';
  ctx.textBaseline = 'top';
  const padding = 4;
  const lineH = 13;
  const boxW = 150;
  const boxH = lines.length * lineH + padding * 2;
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fillRect(sx0 + 2, sy0 + 2, boxW, boxH);
  ctx.fillStyle = '#8f8';
  lines.forEach((line, i) => {
    ctx.fillText(line, sx0 + 2 + padding, sy0 + 2 + padding + i * lineH);
  });
}
