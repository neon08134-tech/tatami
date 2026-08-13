import { hash01, mulberry32 } from './rng';
import { IGUSA_MM, ME_MM, SPECS, type SpecName, type Weave } from './spec';

export type HeriStyle = '無地' | '高麗中紋' | '七宝' | '桐紋';

export interface Blemish {
  /** ローカル座標(mm)。畳の左上原点、x=長辺方向、y=短辺方向。 */
  x: number;
  y: number;
  radius: number;
  kind: 'シミ' | '焦げ';
}

/**
 * 畳1枚のデータ。
 * ローカル座標系は左上原点(0,0)、x=長辺方向(mm)、y=短辺方向(mm)。
 * 目の溝は長辺と平行（＝水平線）、短辺方向に meCount 本並ぶ。
 *
 * x/y/rotated は部屋（複数畳）に配置する際のワールド座標・向き。
 * 単体で使う場合（稽古・初級）は x=y=0, rotated=false のまま。
 */
export interface Mat {
  id: number;
  spec: SpecName;
  weave: Weave;
  long: number;
  short: number;
  /**
   * 正解の数。kind='me' なら丸目の数、kind='igusa' なら い草の本数。
   * どちらも「この畳で数えるべきものの総数」という同じ役割なので、
   * 部屋・採点・結果画面などの周辺ロジックは kind を意識せずに扱える。
   */
  meCount: number;
  aging: number;
  seed: number;
  x: number;
  y: number;
  /** true なら畳の長辺（＝目の向き）を部屋のY方向に向けて配置する。 */
  rotated: boolean;
  /** [short=0側, short=short側] の端が縁の下に隠れた「半目」を持つか。半目は meCount に含まない。 */
  halfMeAtEdge: [boolean, boolean];
  blemishes: Blemish[];
  heriStyle: HeriStyle;
  /** 'me'=目の溝を数える通常モード, 'igusa'=い草の本数を数える発狂モード。 */
  kind: 'me' | 'igusa';
}

export function createMat(
  seed: number,
  spec: SpecName = '京間',
  weave: Weave = '引目',
  aging = 0,
): Mat {
  const s = SPECS[spec];
  const meWidth = weave === '目積' ? ME_MM / 2 : ME_MM;
  const meCount = Math.round(s.short / meWidth);
  return {
    id: seed,
    spec,
    weave,
    long: s.long,
    short: s.short,
    meCount,
    aging,
    seed,
    x: 0,
    y: 0,
    rotated: false,
    halfMeAtEdge: [false, false],
    blemishes: [],
    heriStyle: '無地',
    kind: 'me',
  };
}

export interface RoomMatOptions {
  seed: number;
  spec: SpecName;
  weave: Weave;
  x: number;
  y: number;
  rotated: boolean;
  aging: number;
  /** true の場合、部屋内配置用の半畳（長辺を半分に切った正方形の畳）として生成する。 */
  isHalfMat: boolean;
  /** 半目を作るか（丸目のみを数えるルールの練習台）。 */
  allowHalfMe: boolean;
  blemishCount: number;
  heriStyle: HeriStyle;
}

/**
 * 部屋モード用の畳を生成する。createMat と異なり、
 * - 個体差（±個体差ジッター）で meCount がスペック通りの値から僅かにずれる
 * - 半目（丸目のみを数える対象）を持てる
 * - 傷・縁の柄を持てる
 * - 部屋内の座標・向きを持てる
 */
export function createRoomMat(opts: RoomMatOptions): Mat {
  const s = SPECS[opts.spec];
  const nominalWidth = opts.weave === '目積' ? ME_MM / 2 : ME_MM;
  const baseShort = s.short;
  const baseLong = opts.isHalfMat ? s.short : s.long;

  // 個体差: 実測のばらつきを模した ±25mm 程度のゆらぎ（同じ規格でも1枚ごとに目数が変わる）
  const jitter = (hash01(opts.seed, 501, 0) - 0.5) * 50;
  const effectiveShort = Math.max(nominalWidth * 4, baseShort + jitter);

  const fullBands = Math.max(1, Math.floor(effectiveShort / nominalWidth));
  const remainder = effectiveShort - fullBands * nominalWidth;
  const hasVisibleHalf = opts.allowHalfMe && remainder > nominalWidth * 0.25;
  const halfAtBottom = hash01(opts.seed, 501, 1) < 0.5;
  const halfMeAtEdge: [boolean, boolean] = hasVisibleHalf
    ? halfAtBottom
      ? [false, true]
      : [true, false]
    : [false, false];

  const renderedShort = fullBands * nominalWidth + (hasVisibleHalf ? remainder : 0);

  const blemishes: Blemish[] = [];
  for (let i = 0; i < opts.blemishCount; i++) {
    blemishes.push({
      x: 40 + hash01(opts.seed, 700 + i, 0) * (baseLong - 80),
      y: 40 + hash01(opts.seed, 700 + i, 1) * Math.max(1, renderedShort - 80),
      radius: 25 + hash01(opts.seed, 700 + i, 2) * 55,
      kind: hash01(opts.seed, 700 + i, 3) < 0.5 ? 'シミ' : '焦げ',
    });
  }

  return {
    id: opts.seed,
    spec: opts.spec,
    weave: opts.weave,
    long: baseLong,
    short: renderedShort,
    meCount: fullBands,
    aging: opts.aging,
    seed: opts.seed,
    x: opts.x,
    y: opts.y,
    rotated: opts.rotated,
    halfMeAtEdge,
    blemishes,
    heriStyle: opts.heriStyle,
    kind: 'me',
  };
}

/**
 * い草モード（Phase 5「発狂」）用の畳を生成する。
 * 目の溝ではなく、い草の本数（1畳あたり数千本）を数えさせる。
 */
export function createIgusaMat(seed: number, spec: SpecName = '京間'): Mat {
  const s = SPECS[spec];
  const rng = mulberry32(seed);
  // 間隔をわずかにゆらす（ラウンドごとに本数が変わるように）
  const spacing = IGUSA_MM + (rng() - 0.5) * 0.06;
  const igusaCount = Math.max(1, Math.round(s.long / spacing));

  return {
    id: seed,
    spec,
    weave: '引目',
    long: s.long,
    short: s.short,
    meCount: igusaCount,
    aging: 0.25 + rng() * 0.35,
    seed,
    x: 0,
    y: 0,
    rotated: false,
    halfMeAtEdge: [false, false],
    blemishes: [],
    heriStyle: '無地',
    kind: 'igusa',
  };
}
