import { MODES, MODE_ORDER, type ModeId } from '../core/modes';

export interface TitleParams {
  dailyMode: boolean;
  achievementCount: number;
  achievementTotal: number;
}

export interface TitleCallbacks {
  onSelect: (mode: ModeId) => void;
  onToggleDaily: () => void;
  onShowAchievements: () => void;
}

export function renderTitle(root: HTMLElement, params: TitleParams, callbacks: TitleCallbacks): void {
  root.innerHTML = '';

  const overlay = document.createElement('div');
  overlay.className = 'overlay';

  const panel = document.createElement('div');
  panel.className = 'panel';
  panel.innerHTML = `
    <h1 class="title">畳の目</h1>
    <p class="sub">畳の目をひたすら数えて、その数を当てるだけのゲーム。</p>
  `;

  const dailyRow = document.createElement('label');
  dailyRow.className = 'daily-toggle';
  dailyRow.innerHTML = `<input type="checkbox" ${params.dailyMode ? 'checked' : ''} /> 今日の畳（日替わり・全員同じ畳になります）`;
  const checkbox = dailyRow.querySelector('input') as HTMLInputElement;
  checkbox.addEventListener('change', () => callbacks.onToggleDaily());
  panel.appendChild(dailyRow);

  const modeList = document.createElement('div');
  modeList.className = 'mode-list';
  for (const id of MODE_ORDER) {
    const m = MODES[id];
    const btn = document.createElement('button');
    btn.className = 'mode-btn';
    btn.innerHTML = `<span class="mode-label">${m.label}</span><span class="mode-hint">目安 ${m.timeHint}</span>`;
    btn.addEventListener('click', () => callbacks.onSelect(id));
    modeList.appendChild(btn);
  }
  panel.appendChild(modeList);

  const achBtn = document.createElement('button');
  achBtn.className = 'secondary-btn achievements-link';
  achBtn.textContent = `実績（${params.achievementCount} / ${params.achievementTotal}）`;
  achBtn.addEventListener('click', callbacks.onShowAchievements);
  panel.appendChild(achBtn);

  overlay.appendChild(panel);
  root.appendChild(overlay);
}
