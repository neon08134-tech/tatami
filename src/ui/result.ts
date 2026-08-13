import type { Achievement } from '../core/achievements';
import type { ScoreResult } from '../core/scoring';

export interface ResultParams {
  counterValue: number;
  answer: number;
  correct: number;
  score: ScoreResult;
  elapsedSec: number;
  newlyUnlocked: Achievement[];
}

export function renderResult(
  root: HTMLElement,
  params: ResultParams,
  onRetry: () => void,
  onTitle: () => void,
): void {
  root.innerHTML = '';

  const { counterValue, answer, correct, score, elapsedSec, newlyUnlocked } = params;

  const overlay = document.createElement('div');
  overlay.className = 'overlay';

  const panel = document.createElement('div');
  panel.className = 'panel result-panel';
  panel.innerHTML = `
    <h2 class="rank">${score.rank}</h2>
    <table class="result-table">
      <tr><th>数取器の値</th><td>${counterValue}</td></tr>
      <tr><th>あなたの回答</th><td>${answer}</td></tr>
      <tr><th>正解</th><td>${correct}</td></tr>
      <tr><th>誤差</th><td>${score.errorAbs}（${(score.errorRate * 100).toFixed(2)}%）</td></tr>
      <tr><th>所要時間</th><td>${formatTime(elapsedSec)}</td></tr>
    </table>
    ${
      newlyUnlocked.length > 0
        ? `<div class="achievement-toast">
            <div class="achievement-toast-title">実績解除！</div>
            ${newlyUnlocked.map((a) => `<div class="achievement-toast-item">${a.name} — ${a.description}</div>`).join('')}
          </div>`
        : ''
    }
  `;

  const btnRow = document.createElement('div');
  btnRow.className = 'btn-row';

  const retryBtn = document.createElement('button');
  retryBtn.className = 'primary-btn';
  retryBtn.textContent = 'もう一度';
  retryBtn.addEventListener('click', onRetry);
  btnRow.appendChild(retryBtn);

  const titleBtn = document.createElement('button');
  titleBtn.className = 'secondary-btn';
  titleBtn.textContent = 'タイトルへ';
  titleBtn.addEventListener('click', onTitle);
  btnRow.appendChild(titleBtn);

  panel.appendChild(btnRow);
  overlay.appendChild(panel);
  root.appendChild(overlay);
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}分${s.toString().padStart(2, '0')}秒`;
}
