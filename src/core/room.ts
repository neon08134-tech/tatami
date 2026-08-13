import { hash01, mulberry32 } from './rng';
import { SPECS, type SpecName, type Weave } from './spec';
import { createRoomMat, type HeriStyle, type Mat } from './tatami';

export interface Room {
  mats: Mat[];
  layout: string;
  totalMe: number;
}

const HERI_STYLES: HeriStyle[] = ['無地', '高麗中紋', '七宝', '桐紋'];
const ALL_SPECS: SpecName[] = ['京間', '中京間', '江戸間', '団地間'];

function sumMe(mats: Mat[]): number {
  return mats.reduce((sum, m) => sum + m.meCount, 0);
}

/**
 * 4畳半・風車敷き（中級）。
 * S = 規格の短辺、L = 規格の長辺（畳の規格は例外なく L = 2S）とすると、
 * 一辺 3S の正方形の部屋に、全4枚の畳（L×S、隣とは90度向きを変える）と
 * 中央の半畳（S×S）を隙間なく敷き詰められる（伝統的な「風車」配置と同じ構造）。
 */
export function buildPinwheelRoom(seed: number, spec: SpecName): Room {
  const s = SPECS[spec];
  const S = s.short;
  const rng = mulberry32(seed);
  const heri = () => HERI_STYLES[Math.floor(rng() * HERI_STYLES.length)];

  const mats: Mat[] = [
    // 奥（上辺、回転なし）
    createRoomMat({
      seed: seed * 10 + 1,
      spec,
      weave: '引目',
      x: 0,
      y: 0,
      rotated: false,
      aging: 0,
      isHalfMat: false,
      allowHalfMe: false,
      blemishCount: 0,
      heriStyle: heri(),
    }),
    // 右（回転あり）
    createRoomMat({
      seed: seed * 10 + 2,
      spec,
      weave: '引目',
      x: 2 * S,
      y: 0,
      rotated: true,
      aging: 0,
      isHalfMat: false,
      allowHalfMe: false,
      blemishCount: 0,
      heriStyle: heri(),
    }),
    // 手前（回転なし）
    createRoomMat({
      seed: seed * 10 + 3,
      spec,
      weave: '引目',
      x: S,
      y: 2 * S,
      rotated: false,
      aging: 0,
      isHalfMat: false,
      allowHalfMe: false,
      blemishCount: 0,
      heriStyle: heri(),
    }),
    // 左（回転あり）
    createRoomMat({
      seed: seed * 10 + 4,
      spec,
      weave: '引目',
      x: 0,
      y: S,
      rotated: true,
      aging: 0,
      isHalfMat: false,
      allowHalfMe: false,
      blemishCount: 0,
      heriStyle: heri(),
    }),
    // 中央の半畳
    createRoomMat({
      seed: seed * 10 + 5,
      spec,
      weave: '引目',
      x: S,
      y: S,
      rotated: false,
      aging: 0,
      isHalfMat: true,
      allowHalfMe: false,
      blemishCount: 0,
      heriStyle: heri(),
    }),
  ];

  return { mats, layout: '風車敷き（4畳半）', totalMe: sumMe(mats) };
}

export interface GridRoomOptions {
  seed: number;
  cols: number;
  rows: number;
  layoutLabel: string;
  mixSpecs: boolean;
  mixWeave: boolean;
  allowHalfMe: boolean;
  blemishChance: number;
  agingSpread: boolean;
}

/**
 * 縦横グリッドに畳を敷き詰める（上級・大広間向け）。
 * 畳ごとに規格・向き・織り・傷をランダムに変えつつ、セルを広めに取ることで
 * 規格違いの畳同士でも重なりなく配置できるようにしている
 * （実在の敷き方の忠実な再現ではなく、寄せ集めの中古畳の部屋、という設定）。
 */
export function buildGridRoom(opts: GridRoomOptions): Room {
  const rng = mulberry32(opts.seed);
  // どの規格を使っても収まる余裕を持たせたセルサイズ（最大の長辺 1910mm + 余白）
  const CELL = 2100;

  const mats: Mat[] = [];
  let index = 0;
  for (let row = 0; row < opts.rows; row++) {
    for (let col = 0; col < opts.cols; col++) {
      const matSeed = opts.seed * 1000 + index;
      const spec = opts.mixSpecs ? ALL_SPECS[Math.floor(rng() * ALL_SPECS.length)] : '京間';
      const weave: Weave = opts.mixWeave && rng() < 0.25 ? '目積' : '引目';
      const rotated = rng() < 0.5;
      const aging = opts.agingSpread ? hash01(matSeed, 1, 1) : 0;
      const blemishCount = rng() < opts.blemishChance ? 1 + Math.floor(rng() * 2) : 0;
      const heriStyle = HERI_STYLES[Math.floor(rng() * HERI_STYLES.length)];

      mats.push(
        createRoomMat({
          seed: matSeed,
          spec,
          weave,
          x: col * CELL,
          y: row * CELL,
          rotated,
          aging,
          isHalfMat: false,
          allowHalfMe: opts.allowHalfMe,
          blemishCount,
          heriStyle,
        }),
      );
      index++;
    }
  }

  return { mats, layout: opts.layoutLabel, totalMe: sumMe(mats) };
}
