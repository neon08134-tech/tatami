/** 一目の幅（mm）。「二目一寸」＝ 2目 = 1寸 = 30.3mm。 */
export const ME_MM = 15;

/**
 * い草の中心間隔（mm）。実物はもっと細かい間隔で織られているが、
 * 「1畳あたり4,000〜7,000本」という実測値のレンジに収まりつつ
 * 画面上でズームすれば1本ずつ数えられる密度になるよう調整した、ゲーム用の抽象値。
 */
export const IGUSA_MM = 0.38;

export const SPECS = {
  京間: { long: 1910, short: 955, baseMe: 64 },
  中京間: { long: 1820, short: 910, baseMe: 60 },
  江戸間: { long: 1760, short: 880, baseMe: 58 },
  団地間: { long: 1700, short: 850, baseMe: 56 },
  // 稽古モード専用の小さな畳。short=450mm は 15mm 間隔でちょうど30目になるよう選んだ値。
  半畳: { long: 900, short: 450, baseMe: 30 },
} as const;

export type SpecName = keyof typeof SPECS;

export type Weave = '引目' | '目積';
