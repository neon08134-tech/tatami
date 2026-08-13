import { ACHIEVEMENTS } from '../core/achievements';

export function renderAchievements(root: HTMLElement, unlocked: Set<string>, onBack: () => void): void {
  root.innerHTML = '';

  const overlay = document.createElement('div');
  overlay.className = 'overlay';

  const panel = document.createElement('div');
  panel.className = 'panel achievements-panel';

  const count = ACHIEVEMENTS.filter((a) => unlocked.has(a.id)).length;
  panel.innerHTML = `
    <h2 class="title">実績（${count} / ${ACHIEVEMENTS.length}）</h2>
    <ul class="achievement-list">
      ${ACHIEVEMENTS.map((a) => {
        const got = unlocked.has(a.id);
        return `
          <li class="achievement-item ${got ? 'unlocked' : 'locked'}">
            <span class="achievement-name">${got ? a.name : '？？？'}</span>
            <span class="achievement-desc">${got ? a.description : '未解除'}</span>
          </li>
        `;
      }).join('')}
    </ul>
  `;

  const backBtn = document.createElement('button');
  backBtn.className = 'secondary-btn';
  backBtn.textContent = 'タイトルへ戻る';
  backBtn.addEventListener('click', onBack);
  panel.appendChild(backBtn);

  overlay.appendChild(panel);
  root.appendChild(overlay);
}
