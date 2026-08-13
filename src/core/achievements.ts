import type { ModeId } from './modes';
import type { Room } from './room';
import type { ScoreResult } from './scoring';

export interface Achievement {
  id: string;
  name: string;
  description: string;
}

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first-clear', name: '畳の目を数える', description: '初めてラウンドをクリアする' },
  { id: 'zero-error', name: '二目一寸', description: '誤差0でクリアする' },
  {
    id: 'wrong-thing',
    name: '数えるものが違う',
    description: '目モードで、い草の本数に近い数（2,000以上）を回答する',
  },
  { id: 'igusa-cleared', name: 'い草を数えた男', description: 'い草（発狂）モードを完走する' },
  { id: 'idle-10000', name: '暇人', description: '累計10,000目を数える' },
  { id: 'mui-30min', name: '無為', description: '1面に30分以上費やす' },
  { id: 'sixteen-markers', name: '十六目', description: '目印をちょうど16個使ってクリアする' },
  { id: 'half-me-zero', name: '丸目・半目', description: '半目のある畳を誤差0でクリアする' },
  { id: 'no-markers-jokyu', name: '手ぶら', description: '目印を1つも使わずに上級をクリアする' },
  { id: 'mesuseki-seen', name: '目積', description: '目積織の畳を見抜いてクリアする' },
  { id: 'oohiroma-cleared', name: '大広間', description: '大広間モードをクリアする' },
  { id: 'ao-datami', name: '青畳', description: '日焼けしていない青々とした畳に出会う' },
];

export interface RoundContext {
  modeId: ModeId;
  room: Room;
  answer: number;
  score: ScoreResult;
  elapsedSec: number;
  markersUsed: number;
  isFirstEverRound: boolean;
  cumulativeMeAfter: number;
}

/** このラウンドの結果から、新たに満たした実績のIDリストを返す（既に解除済みかどうかは呼び出し側で見る）。 */
export function checkAchievements(ctx: RoundContext): string[] {
  const unlocked: string[] = [];

  if (ctx.isFirstEverRound) unlocked.push('first-clear');
  if (ctx.score.errorAbs === 0) unlocked.push('zero-error');
  if (ctx.modeId !== 'igusa' && ctx.answer >= 2000) unlocked.push('wrong-thing');
  if (ctx.modeId === 'igusa') unlocked.push('igusa-cleared');
  if (ctx.cumulativeMeAfter >= 10000) unlocked.push('idle-10000');
  if (ctx.elapsedSec >= 1800) unlocked.push('mui-30min');
  if (ctx.markersUsed === 16) unlocked.push('sixteen-markers');
  if (ctx.score.errorAbs === 0 && ctx.room.mats.some((m) => m.halfMeAtEdge[0] || m.halfMeAtEdge[1])) {
    unlocked.push('half-me-zero');
  }
  if (ctx.modeId === 'jokyu' && ctx.markersUsed === 0) unlocked.push('no-markers-jokyu');
  if (ctx.room.mats.some((m) => m.weave === '目積')) unlocked.push('mesuseki-seen');
  if (ctx.modeId === 'oohiroma') unlocked.push('oohiroma-cleared');
  if (
    (ctx.modeId === 'jokyu' || ctx.modeId === 'oohiroma') &&
    ctx.room.mats.some((m) => m.aging < 0.05)
  ) {
    unlocked.push('ao-datami');
  }

  return unlocked;
}
