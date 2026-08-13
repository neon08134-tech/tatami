import type { Room } from '../core/room';
import type { Mat } from '../core/tatami';
import type { Camera } from './camera';
import { drawIgusaMat } from './igusa';
import { drawMat } from './mat';

export function drawScene(ctx: CanvasRenderingContext2D, camera: Camera, room: Room, debug: boolean): void {
  let visibleCount = 0;
  for (const mat of room.mats) {
    if (!isMatVisible(camera, mat)) continue;
    visibleCount++;
    if (mat.kind === 'igusa') {
      drawIgusaMat(ctx, camera, mat, debug);
    } else {
      drawMat(ctx, camera, mat, debug);
    }
  }
  if (debug) drawRoomDebugSummary(ctx, room, visibleCount);
}

function isMatVisible(camera: Camera, mat: Mat): boolean {
  const footW = mat.rotated ? mat.short : mat.long;
  const footH = mat.rotated ? mat.long : mat.short;
  const [sx0, sy0] = camera.worldToScreen(mat.x, mat.y);
  const [sx1, sy1] = camera.worldToScreen(mat.x + footW, mat.y + footH);
  return sx1 >= 0 && sy1 >= 0 && sx0 <= camera.viewW && sy0 <= camera.viewH;
}

/** 部屋の外接矩形（ワールド座標, mm）を返す。カメラをフィットさせる際に使う。 */
export function roomBounds(room: Room): { x0: number; y0: number; x1: number; y1: number } {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const mat of room.mats) {
    const footW = mat.rotated ? mat.short : mat.long;
    const footH = mat.rotated ? mat.long : mat.short;
    x0 = Math.min(x0, mat.x);
    y0 = Math.min(y0, mat.y);
    x1 = Math.max(x1, mat.x + footW);
    y1 = Math.max(y1, mat.y + footH);
  }
  return { x0, y0, x1, y1 };
}

function drawRoomDebugSummary(ctx: CanvasRenderingContext2D, room: Room, visibleCount: number): void {
  const lines = [
    `layout=${room.layout}`,
    `mats=${room.mats.length} (visible=${visibleCount})`,
    `totalMe(正解)=${room.totalMe}`,
  ];
  ctx.font = '13px monospace';
  ctx.textBaseline = 'top';
  const padding = 8;
  const lineH = 16;
  const boxW = 260;
  const boxH = lines.length * lineH + padding * 2;
  ctx.fillStyle = 'rgba(0,0,0,0.7)';
  ctx.fillRect(8, 8, boxW, boxH);
  ctx.fillStyle = '#0f0';
  lines.forEach((line, i) => {
    ctx.fillText(line, 8 + padding, 8 + padding + i * lineH);
  });
}
