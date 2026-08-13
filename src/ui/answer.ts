export function renderAnswer(root: HTMLElement, counterValue: number, onSubmit: (answer: number) => void): void {
  root.innerHTML = '';

  const overlay = document.createElement('div');
  overlay.className = 'overlay';

  const panel = document.createElement('div');
  panel.className = 'panel';
  panel.innerHTML = `
    <h2 class="title">いくつありましたか？</h2>
    <p class="sub">数取器の値: ${counterValue}（参考値です。回答は自由に修正できます）</p>
  `;

  const form = document.createElement('form');
  form.className = 'answer-form';

  const input = document.createElement('input');
  input.type = 'number';
  input.min = '0';
  input.step = '1';
  input.inputMode = 'numeric';
  input.value = String(counterValue);
  input.className = 'answer-input';
  form.appendChild(input);

  const submitBtn = document.createElement('button');
  submitBtn.type = 'submit';
  submitBtn.className = 'primary-btn';
  submitBtn.textContent = '回答する';
  form.appendChild(submitBtn);

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = Math.max(0, Math.round(Number(input.value) || 0));
    onSubmit(v);
  });

  panel.appendChild(form);
  overlay.appendChild(panel);
  root.appendChild(overlay);

  input.focus();
  input.select();
}
