import type { Counter } from '../tools/counter';
import type { MarkerTool } from '../tools/marker';

function panel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.fillStyle = 'rgba(15,12,9,0.72)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.15)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

export function drawHud(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  counter: Counter,
  markers: MarkerTool,
): void {
  drawCounterPanel(ctx, viewW, counter, markers);
  drawControlsHint(ctx, viewH);
}

function drawCounterPanel(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  counter: Counter,
  markers: MarkerTool,
): void {
  const w = 220;
  const h = 78;
  const x = viewW - w - 12;
  const y = 12;
  panel(ctx, x, y, w, h);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';

  ctx.fillStyle = '#cfc7b3';
  ctx.font = '12px sans-serif';
  ctx.fillText('数取器', x + 14, y + 8);

  ctx.fillStyle = '#ffd54a';
  ctx.font = 'bold 30px monospace';
  ctx.fillText(String(counter.value), x + 14, y + 24);

  ctx.fillStyle = '#cfead0';
  ctx.font = '13px sans-serif';
  ctx.fillText(`目印 ${markers.points.length} / ${markers.limit}`, x + 14, y + 58);
}

function drawControlsHint(ctx: CanvasRenderingContext2D, viewH: number): void {
  const lines = [
    'ホイール: ズーム　ドラッグ: パン',
    '左クリック: 目印 設置/撤去',
    'Space または 右クリック: 数取器 +1　　Z: -1　　R: リセット',
    'Enter: 回答する',
  ];
  ctx.font = '12px sans-serif';
  const lineH = 16;
  const padding = 10;
  const w = 420;
  const h = lines.length * lineH + padding * 2;
  const x = 12;
  const y = viewH - h - 12;
  panel(ctx, x, y, w, h);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = 'rgba(230,225,210,0.85)';
  lines.forEach((line, i) => {
    ctx.fillText(line, x + padding, y + padding + i * lineH);
  });
}
