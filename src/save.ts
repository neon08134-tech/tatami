const KEY_ACHIEVEMENTS = 'tatami-no-me:achievements';
const KEY_STATS = 'tatami-no-me:stats';

export interface Stats {
  /** 累計で数えた「目」の総数（い草モードは含まない）。 */
  cumulativeMe: number;
  roundsCompleted: number;
}

const DEFAULT_STATS: Stats = { cumulativeMe: 0, roundsCompleted: 0 };

export function loadAchievements(): Set<string> {
  try {
    const raw = localStorage.getItem(KEY_ACHIEVEMENTS);
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
}

export function saveAchievements(ids: Set<string>): void {
  try {
    localStorage.setItem(KEY_ACHIEVEMENTS, JSON.stringify([...ids]));
  } catch {
    // localStorage が使えない環境（プライベートモード等）では静かに諦める
  }
}

export function loadStats(): Stats {
  try {
    const raw = localStorage.getItem(KEY_STATS);
    return raw ? { ...DEFAULT_STATS, ...(JSON.parse(raw) as Partial<Stats>) } : { ...DEFAULT_STATS };
  } catch {
    return { ...DEFAULT_STATS };
  }
}

export function saveStats(stats: Stats): void {
  try {
    localStorage.setItem(KEY_STATS, JSON.stringify(stats));
  } catch {
    // 同上
  }
}
