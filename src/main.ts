import { ACHIEVEMENTS, checkAchievements, type Achievement } from './core/achievements';
import { MODES, type ModeId } from './core/modes';
import type { Room } from './core/room';
import { scoreAnswer } from './core/scoring';
import { playClick, playChime, playPop } from './audio';
import { Camera } from './render/camera';
import { drawScene, roomBounds } from './render/scene';
import { loadAchievements, loadStats, saveAchievements, saveStats } from './save';
import { Counter } from './tools/counter';
import { MarkerTool, drawMarkers } from './tools/marker';
import { renderAchievements } from './ui/achievements';
import { renderAnswer } from './ui/answer';
import { drawHud } from './ui/hud';
import { renderResult } from './ui/result';
import { renderRules } from './ui/rules';
import { renderTitle } from './ui/title';

const canvas = document.getElementById('app') as HTMLCanvasElement;
const ctx = canvas.getContext('2d');
if (!ctx) throw new Error('2D context を取得できませんでした');
const uiRoot = document.getElementById('ui-root') as HTMLElement;

const urlParams = new URLSearchParams(window.location.search);
const DEBUG = urlParams.get('debug') === '1';
const DEFAULT_MIN_ZOOM = 0.02;
const DEFAULT_MAX_ZOOM = 30;
/** クリックとみなす最大移動量（px）。これを超えたらドラッグ＝パン操作として扱う。 */
const CLICK_MOVE_THRESHOLD_PX = 5;

type Screen = 'title' | 'rules' | 'playing' | 'answer' | 'result' | 'achievements';

let screen: Screen = 'title';
let currentModeId: ModeId | null = null;
let room: Room | null = null;
let roundStartMs = 0;
let currentMinZoom = DEFAULT_MIN_ZOOM;
let currentMaxZoom = DEFAULT_MAX_ZOOM;
let dailyMode = false;

const achievementsUnlocked = loadAchievements();
const stats = loadStats();

const camera = new Camera(window.innerWidth, window.innerHeight);
const counter = new Counter();
const markers = new MarkerTool(0);

function getDailySeed(): number {
  const now = new Date();
  return (now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate()) >>> 0;
}

function getRoundSeed(): number {
  const s = urlParams.get('seed');
  if (s) return parseInt(s, 10) >>> 0;
  if (dailyMode) return getDailySeed();
  return Date.now() >>> 0;
}

function goTitle(): void {
  screen = 'title';
  room = null;
  renderTitle(
    uiRoot,
    { dailyMode, achievementCount: achievementsUnlocked.size, achievementTotal: ACHIEVEMENTS.length },
    {
      onSelect: (modeId) => goRules(modeId),
      onToggleDaily: () => {
        dailyMode = !dailyMode;
        goTitle();
      },
      onShowAchievements: () => goAchievements(),
    },
  );
}

function goAchievements(): void {
  screen = 'achievements';
  renderAchievements(uiRoot, achievementsUnlocked, () => goTitle());
}

function goRules(modeId: ModeId): void {
  currentModeId = modeId;
  screen = 'rules';
  renderRules(uiRoot, modeId, MODES[modeId].label, () => startRound(modeId));
}

function startRound(modeId: ModeId): void {
  const modeDef = MODES[modeId];
  room = modeDef.build(getRoundSeed());
  counter.reset();
  markers.limit = modeDef.markerLimit;
  markers.points = [];
  currentMinZoom = modeDef.minZoom ?? DEFAULT_MIN_ZOOM;
  currentMaxZoom = modeDef.maxZoom ?? DEFAULT_MAX_ZOOM;

  const b = roomBounds(room);
  camera.fitBounds(b.x0, b.y0, b.x1, b.y1, 60);
  // い草モードなど、俯瞰では何も数えられないモードは初期ズームを強制的に底上げする
  if (camera.zoom < currentMinZoom) camera.zoom = currentMinZoom;

  // デバッグ用: ?zoom=数値&cx=mm&cy=mm でラウンド開始時のカメラ位置を強制指定できる（自動検証向け）
  const zoomParam = urlParams.get('zoom');
  if (zoomParam) camera.zoom = parseFloat(zoomParam);
  const cxParam = urlParams.get('cx');
  const cyParam = urlParams.get('cy');
  if (cxParam) camera.worldX = parseFloat(cxParam);
  if (cyParam) camera.worldY = parseFloat(cyParam);

  roundStartMs = performance.now();
  screen = 'playing';
  uiRoot.innerHTML = '';
}

function goAnswer(): void {
  if (screen !== 'playing' || !room) return;
  screen = 'answer';
  // 同じ Enter キー入力が、これから作る回答フォームの「Enterで送信」にも
  // 化けてしまう競合を避けるため、フォーム生成を次のティックへ遅らせる。
  setTimeout(() => {
    renderAnswer(uiRoot, counter.value, (answer) => finishRound(answer));
  }, 0);
}

function finishRound(answer: number): void {
  if (!room || !currentModeId) return;
  const elapsedSec = (performance.now() - roundStartMs) / 1000;
  const score = scoreAnswer(answer, room.totalMe);
  const markersUsed = markers.points.length;
  const isFirstEverRound = stats.roundsCompleted === 0;

  if (currentModeId !== 'igusa') {
    stats.cumulativeMe += room.totalMe;
  }
  stats.roundsCompleted += 1;
  saveStats(stats);

  const newlyUnlockedIds = checkAchievements({
    modeId: currentModeId,
    room,
    answer,
    score,
    elapsedSec,
    markersUsed,
    isFirstEverRound,
    cumulativeMeAfter: stats.cumulativeMe,
  }).filter((id) => !achievementsUnlocked.has(id));

  for (const id of newlyUnlockedIds) achievementsUnlocked.add(id);
  if (newlyUnlockedIds.length > 0) {
    saveAchievements(achievementsUnlocked);
    playChime();
  }
  const newlyUnlocked: Achievement[] = newlyUnlockedIds
    .map((id) => ACHIEVEMENTS.find((a) => a.id === id))
    .filter((a): a is Achievement => a !== undefined);

  screen = 'result';
  renderResult(
    uiRoot,
    { counterValue: counter.value, answer, correct: room.totalMe, score, elapsedSec, newlyUnlocked },
    () => {
      if (currentModeId) startRound(currentModeId);
    },
    () => goTitle(),
  );
}

function resize(): void {
  const dpr = window.devicePixelRatio || 1;
  const viewW = window.innerWidth;
  const viewH = window.innerHeight;

  canvas.style.width = `${viewW}px`;
  canvas.style.height = `${viewH}px`;
  canvas.width = Math.round(viewW * dpr);
  canvas.height = Math.round(viewH * dpr);

  camera.resize(viewW, viewH);
}

let pointerDown = false;
let dragMoved = false;
let downX = 0;
let downY = 0;
let lastX = 0;
let lastY = 0;

canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || screen !== 'playing') return;
  pointerDown = true;
  dragMoved = false;
  downX = e.clientX;
  downY = e.clientY;
  lastX = e.clientX;
  lastY = e.clientY;
  canvas.setPointerCapture(e.pointerId);
});

canvas.addEventListener('pointermove', (e) => {
  if (!pointerDown) return;
  const dx = e.clientX - lastX;
  const dy = e.clientY - lastY;
  lastX = e.clientX;
  lastY = e.clientY;

  if (!dragMoved) {
    const totalDx = e.clientX - downX;
    const totalDy = e.clientY - downY;
    if (Math.hypot(totalDx, totalDy) > CLICK_MOVE_THRESHOLD_PX) {
      dragMoved = true;
    }
  }
  if (dragMoved) {
    camera.panByScreenDelta(dx, dy);
  }
});

canvas.addEventListener('pointerup', (e) => {
  if (e.button !== 0 || !pointerDown) return;
  pointerDown = false;
  if (canvas.hasPointerCapture(e.pointerId)) {
    canvas.releasePointerCapture(e.pointerId);
  }
  if (!dragMoved && screen === 'playing') {
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const [wx, wy] = camera.screenToWorld(sx, sy);
    markers.toggleAt(wx, wy, sx, sy, camera);
    playPop();
  }
});

canvas.addEventListener('pointercancel', (e) => {
  pointerDown = false;
  if (canvas.hasPointerCapture(e.pointerId)) {
    canvas.releasePointerCapture(e.pointerId);
  }
});

canvas.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  if (screen === 'playing') {
    counter.increment();
    playClick();
  }
});

canvas.addEventListener(
  'wheel',
  (e) => {
    if (screen !== 'playing') return;
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
    camera.zoomAt(sx, sy, factor, currentMinZoom, currentMaxZoom);
  },
  { passive: false },
);

window.addEventListener('keydown', (e) => {
  if (screen !== 'playing') return;
  if (e.code === 'Space') {
    e.preventDefault();
    counter.increment();
    playClick();
  } else if (e.key === 'z' || e.key === 'Z') {
    counter.decrement();
    playClick();
  } else if (e.key === 'r' || e.key === 'R') {
    if (counter.value === 0 || window.confirm('数取器を 0 にリセットしますか？')) {
      counter.reset();
    }
  } else if (e.key === 'Enter') {
    goAnswer();
  }
});

window.addEventListener('resize', resize);

function frame(): void {
  if (!ctx) return;
  const dpr = window.devicePixelRatio || 1;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, camera.viewW, camera.viewH);

  ctx.fillStyle = '#17130f';
  ctx.fillRect(0, 0, camera.viewW, camera.viewH);

  if (room && (screen === 'playing' || screen === 'answer' || screen === 'result')) {
    drawScene(ctx, camera, room, DEBUG);
    drawMarkers(ctx, camera, markers);
    if (screen === 'playing') {
      drawHud(ctx, camera.viewW, camera.viewH, counter, markers);
    }
  }

  requestAnimationFrame(frame);
}

resize();
goTitle();
requestAnimationFrame(frame);
