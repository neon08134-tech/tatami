/**
 * ワールド座標(mm)とスクリーン座標(px、CSSピクセル基準)の変換を担う。
 * zoom は px/mm。(worldX, worldY) がスクリーン中心に来るように offset を管理する。
 */
export class Camera {
  zoom: number;
  worldX: number;
  worldY: number;
  viewW: number;
  viewH: number;

  constructor(viewW: number, viewH: number, zoom = 1) {
    this.viewW = viewW;
    this.viewH = viewH;
    this.zoom = zoom;
    this.worldX = 0;
    this.worldY = 0;
  }

  resize(viewW: number, viewH: number): void {
    this.viewW = viewW;
    this.viewH = viewH;
  }

  worldToScreen(wx: number, wy: number): [number, number] {
    return [
      this.viewW / 2 + (wx - this.worldX) * this.zoom,
      this.viewH / 2 + (wy - this.worldY) * this.zoom,
    ];
  }

  screenToWorld(sx: number, sy: number): [number, number] {
    return [
      this.worldX + (sx - this.viewW / 2) / this.zoom,
      this.worldY + (sy - this.viewH / 2) / this.zoom,
    ];
  }

  /** スクリーン上の (sx, sy) を中心に factor 倍ズームする（カーソル位置固定）。 */
  zoomAt(sx: number, sy: number, factor: number, minZoom: number, maxZoom: number): void {
    const [wx, wy] = this.screenToWorld(sx, sy);
    this.zoom = clamp(this.zoom * factor, minZoom, maxZoom);
    const [nsx, nsy] = this.worldToScreen(wx, wy);
    this.worldX += (nsx - sx) / this.zoom;
    this.worldY += (nsy - sy) / this.zoom;
  }

  /** スクリーン px 単位のドラッグ量でパンする。 */
  panByScreenDelta(dxPx: number, dyPx: number): void {
    this.worldX -= dxPx / this.zoom;
    this.worldY -= dyPx / this.zoom;
  }

  fit(worldW: number, worldH: number, marginPx: number): void {
    this.fitBounds(0, 0, worldW, worldH, marginPx);
  }

  /** ワールド座標の任意の矩形 [x0,y0]-[x1,y1] が収まるようにズーム・位置を合わせる（部屋モード用）。 */
  fitBounds(x0: number, y0: number, x1: number, y1: number, marginPx: number): void {
    const worldW = x1 - x0;
    const worldH = y1 - y0;
    const zx = (this.viewW - marginPx * 2) / worldW;
    const zy = (this.viewH - marginPx * 2) / worldH;
    this.zoom = Math.max(0.01, Math.min(zx, zy));
    this.worldX = (x0 + x1) / 2;
    this.worldY = (y0 + y1) / 2;
  }
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}
