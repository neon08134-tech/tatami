export type Rank = '畳職人' | '師範' | '有段者' | '素人' | '畳の目も読めぬ';

export interface ScoreResult {
  errorAbs: number;
  errorRate: number;
  rank: Rank;
}

export function scoreAnswer(answer: number, correct: number): ScoreResult {
  const errorAbs = Math.abs(answer - correct);
  const errorRate = correct === 0 ? 0 : errorAbs / correct;

  let rank: Rank;
  if (errorAbs === 0) rank = '畳職人';
  else if (errorRate <= 0.005) rank = '師範';
  else if (errorRate <= 0.02) rank = '有段者';
  else if (errorRate <= 0.05) rank = '素人';
  else rank = '畳の目も読めぬ';

  return { errorAbs, errorRate, rank };
}
