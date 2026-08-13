import { mulberry32 } from './rng';
import { buildGridRoom, buildPinwheelRoom, type Room } from './room';
import type { SpecName } from './spec';
import { createIgusaMat, createMat } from './tatami';

export type ModeId = 'keiko' | 'shokyu' | 'chukyu' | 'jokyu' | 'oohiroma' | 'igusa';

export interface ModeDef {
  id: ModeId;
  label: string;
  timeHint: string;
  markerLimit: number;
  /** ラウンドごとの乱数種から部屋（単体畳の場合も畳1枚だけの部屋として）を生成する。 */
  build: (roundSeed: number) => Room;
  /** ズーム範囲を通常と変えたいモード用（い草モードは肉眼で数えられる密度まで強制的に寄らせる）。 */
  minZoom?: number;
  maxZoom?: number;
}

const SHOKYU_SPECS: SpecName[] = ['京間', '中京間', '江戸間', '団地間'];

export const MODES: Record<ModeId, ModeDef> = {
  keiko: {
    id: 'keiko',
    label: '稽古',
    timeHint: '1〜2分',
    markerLimit: 10,
    build: () => {
      const mat = createMat(1, '半畳', '引目', 0);
      return { mats: [mat], layout: '単体', totalMe: mat.meCount };
    },
  },
  shokyu: {
    id: 'shokyu',
    label: '初級',
    timeHint: '3分',
    markerLimit: 20,
    build: (roundSeed) => {
      const rng = mulberry32(roundSeed);
      const spec = SHOKYU_SPECS[Math.floor(rng() * SHOKYU_SPECS.length)];
      const mat = createMat(roundSeed, spec, '引目', 0);
      return { mats: [mat], layout: '単体', totalMe: mat.meCount };
    },
  },
  chukyu: {
    id: 'chukyu',
    label: '中級',
    timeHint: '10分',
    markerLimit: 40,
    build: (roundSeed) => {
      const rng = mulberry32(roundSeed);
      const spec = SHOKYU_SPECS[Math.floor(rng() * SHOKYU_SPECS.length)];
      return buildPinwheelRoom(roundSeed, spec);
    },
  },
  jokyu: {
    id: 'jokyu',
    label: '上級',
    timeHint: '25分',
    markerLimit: 60,
    build: (roundSeed) => {
      const rng = mulberry32(roundSeed);
      const eightJo = rng() < 0.5;
      return buildGridRoom({
        seed: roundSeed,
        cols: eightJo ? 4 : 3,
        rows: 2,
        layoutLabel: eightJo ? '祝儀敷き（8畳）' : '祝儀敷き（6畳）',
        mixSpecs: true,
        mixWeave: true,
        allowHalfMe: true,
        blemishChance: 0.35,
        agingSpread: true,
      });
    },
  },
  oohiroma: {
    id: 'oohiroma',
    label: '大広間',
    timeHint: '60分〜',
    markerLimit: 120,
    build: (roundSeed) =>
      buildGridRoom({
        seed: roundSeed,
        cols: 4,
        rows: 4,
        layoutLabel: '不祝儀敷き（16畳）',
        mixSpecs: true,
        mixWeave: true,
        allowHalfMe: true,
        blemishChance: 0.3,
        agingSpread: true,
      }),
  },
  igusa: {
    id: 'igusa',
    label: 'い草（発狂）',
    timeHint: '∞',
    markerLimit: 300,
    minZoom: 10,
    maxZoom: 150,
    build: (roundSeed) => {
      const rng = mulberry32(roundSeed);
      const spec = SHOKYU_SPECS[Math.floor(rng() * SHOKYU_SPECS.length)];
      const mat = createIgusaMat(roundSeed, spec);
      return { mats: [mat], layout: '単体（い草）', totalMe: mat.meCount };
    },
  },
};

export const MODE_ORDER: ModeId[] = ['keiko', 'shokyu', 'chukyu', 'jokyu', 'oohiroma', 'igusa'];
