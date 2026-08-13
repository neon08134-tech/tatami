import type { Camera } from '../render/camera';

export interface MarkerPoint {
  x: number;
  y: number;
}

/** クリック位置がこの画面px以内にある既存の目印を「同じ目印」とみなす。 */
const HIT_RADIUS_PX = 12;

export class MarkerTool {
  points: MarkerPoint[] = [];
  limit: number;

  constructor(limit: number) {
    this.limit = limit;
  }

  get remaining(): number {
    return this.limit - this.points.length;
  }

  /**
   * クリックされたワールド座標に既存の目印があれば撤去し、
   * なければ（残数がある限り）新しく設置する。
   */
  toggleAt(worldX: number, worldY: number, clickScreenX: number, clickScreenY: number, camera: Camera): void {
    for (let i = 0; i < this.points.length; i++) {
      const [sx, sy] = camera.worldToScreen(this.points[i].x, this.points[i].y);
      const dx = sx - clickScreenX;
      const dy = sy - clickScreenY;
      if (dx * dx + dy * dy <= HIT_RADIUS_PX * HIT_RADIUS_PX) {
        this.points.splice(i, 1);
        return;
      }
    }
    if (this.remaining > 0) {
      this.points.push({ x: worldX, y: worldY });
    }
  }
}

export function drawMarkers(ctx: CanvasRenderingContext2D, camera: Camera, markers: MarkerTool): void {
  for (const p of markers.points) {
    const [sx, sy] = camera.worldToScreen(p.x, p.y);

    ctx.beginPath();
    ctx.ellipse(sx, sy + 3, 5, 2.2, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(sx, sy, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#d93b3b';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(sx - 1.6, sy - 1.6, 1.8, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fill();
  }
}
