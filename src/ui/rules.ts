import type { ModeId } from '../core/modes';

const ROOM_MODES: ModeId[] = ['chukyu', 'jokyu', 'oohiroma'];

export function renderRules(root: HTMLElement, modeId: ModeId, modeLabel: string, onStart: () => void): void {
  root.innerHTML = '';

  const overlay = document.createElement('div');
  overlay.className = 'overlay';

  const baseRules = [
    '畳の「目」（織り目の溝）の数を数えて、合計を当ててください。',
    'ズームしないと目は見えません。ホイールで拡大、ドラッグで移動できます。',
    '左クリックで目印（画鋲）を置けます。数え終えた場所の目安に使ってください。',
    'Space または右クリックで数取器が +1、Z で -1、R でリセットできます。',
    '数え終わったら Enter キーで回答画面に進みます。',
  ];
  const roomRules = [
    '複数枚の畳が敷かれています。畳ごとに規格や向きが違うので、暗算で当てるのは困難です。',
    '縁の下に一部が隠れた「半目」（青い「半」の表示、デバッグ時のみ）は数えません。丸ごと見えている目だけを数えてください。',
    'シミや焦げで読めない目も、そこにあるはずの目として数えてください。',
  ];
  const igusaRules = [
    '今回数えるのは「目」ではなく、畳表を織る い草 そのものの本数です。1畳で数千本あります。',
    '目よりずっと細かいので、かなり深くズームしないと1本ずつは判別できません。',
    '心して数えてください。かぞえ終わる頃には、きっと畳の目を数えるのが恋しくなります。',
  ];

  let rules = baseRules;
  if (modeId === 'igusa') rules = [...baseRules, ...igusaRules];
  else if (ROOM_MODES.includes(modeId)) rules = [...baseRules, ...roomRules];

  const panel = document.createElement('div');
  panel.className = 'panel';
  panel.innerHTML = `
    <h2 class="title">ルール（${modeLabel}）</h2>
    <ul class="rules-list">
      ${rules.map((r) => `<li>${r}</li>`).join('')}
    </ul>
  `;

  const startBtn = document.createElement('button');
  startBtn.className = 'primary-btn';
  startBtn.textContent = 'はじめる';
  startBtn.addEventListener('click', onStart);
  panel.appendChild(startBtn);

  overlay.appendChild(panel);
  root.appendChild(overlay);
}
