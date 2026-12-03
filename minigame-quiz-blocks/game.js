/**
 * 《脑力碰碰撞》—— 原创休闲消除小游戏
 * 玩法：点击相邻同色方块组进行消除，方块自动下落补位，消得越多得分越高。
 * 纯本地运行，无任何网络请求。
 */
const canvas = wx.createCanvas();
const ctx = canvas.getContext('2d');
const sysInfo = wx.getSystemInfoSync();
const W = sysInfo.windowWidth;
const H = sysInfo.windowHeight;

const COLS = 8;
const ROWS = 10;
const COLORS = ['#e74c3c', '#f1c40f', '#2ecc71', '#3498db', '#9b59b6'];
const CELL = Math.min(W / COLS, (H - 160) / ROWS);
const OFFSET_X = (W - CELL * COLS) / 2;
const OFFSET_Y = 120;

let grid = [];
let score = 0;
let best = 0;
let selected = null;
let moves = 0;
let floatTexts = [];
let state = 'loading'; // loading | playing
let loadStart = 0;

function randColor() {
  return Math.floor(Math.random() * COLORS.length);
}

function initGrid() {
  grid = [];
  for (let r = 0; r < ROWS; r++) {
    const row = [];
    for (let c = 0; c < COLS; c++) row.push(randColor());
    grid.push(row);
  }
}

function newGame() {
  score = 0;
  moves = 0;
  selected = null;
  floatTexts = [];
  initGrid();
}

function renderLoading() {
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#1b2735');
  bg.addColorStop(1, '#2c3e50');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = 'bold ' + Math.round(W * 0.09) + 'px sans-serif';
  ctx.fillText('脑力碰碰撞', W / 2, H * 0.35);
  ctx.font = Math.round(W * 0.04) + 'px sans-serif';
  ctx.fillStyle = '#bdc3c7';
  ctx.fillText('动脑消除 · 单机小游戏', W / 2, H * 0.35 + 46);

  // 进度条
  const pw = W * 0.6;
  const px = W * 0.2;
  const py = H * 0.55;
  const elapsed = Date.now() - loadStart;
  const pct = Math.min(1, elapsed / 2000);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.fillRect(px, py, pw, 10);
  ctx.fillStyle = '#3498db';
  ctx.fillRect(px, py, pw * pct, 10);
  ctx.fillStyle = '#bdc3c7';
  ctx.fillText('加载中 ' + Math.floor(pct * 100) + '%', W / 2, py + 40);

  if (pct >= 1) state = 'playing';
}

function hasMoves() {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const v = grid[r][c];
      if (c + 1 < COLS && grid[r][c + 1] === v) return true;
      if (r + 1 < ROWS && grid[r + 1][c] === v) return true;
    }
  }
  return false;
}

// 深度优先找相邻同色组
function findGroup(r, c) {
  const v = grid[r][c];
  const visited = {};
  const stack = [[r, c]];
  const group = [];
  while (stack.length) {
    const [cr, cc] = stack.pop();
    const key = cr + '_' + cc;
    if (visited[key]) continue;
    if (cr < 0 || cr >= ROWS || cc < 0 || cc >= COLS) continue;
    if (grid[cr][cc] !== v) continue;
    visited[key] = true;
    group.push([cr, cc]);
    stack.push([cr + 1, cc], [cr - 1, cc], [cr, cc + 1], [cr, cc - 1]);
  }
  return group;
}

function removeGroup(group) {
  const n = group.length;
  const gain = n * n * 5;
  score += gain;
  moves++;
  floatTexts.push({ text: '+' + gain, x: W / 2, y: OFFSET_Y + CELL * 3, life: 40 });

  // 每列自下而上重建
  const colsMap = {};
  group.forEach(([r, c]) => { (colsMap[c] = colsMap[c] || []).push(r); });
  Object.keys(colsMap).forEach((c) => {
    c = +c;
    const remain = [];
    for (let r = ROWS - 1; r >= 0; r--) {
      if (colsMap[c].indexOf(r) === -1 && grid[r][c] !== null) remain.push(grid[r][c]);
    }
    while (remain.length < ROWS) remain.push(randColor());
    remain.reverse();
    for (let r = 0; r < ROWS; r++) grid[r][c] = remain[r];
  });

  if (score > best) best = score;
  if (!hasMoves()) {
    floatTexts.push({ text: '没有可消的方块啦！', x: W / 2, y: H / 2, life: 90, big: true });
  }
}

function drawCell(r, c) {
  const v = grid[r][c];
  if (v === null) return;
  const x = OFFSET_X + c * CELL;
  const y = OFFSET_Y + r * CELL;
  const pad = 2;
  ctx.fillStyle = COLORS[v];
  if (selected && selected.r === r && selected.c === c) {
    ctx.fillStyle = '#ffffff';
  }
  ctx.fillRect(x + pad, y + pad, CELL - pad * 2, CELL - pad * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ctx.fillRect(x + pad, y + CELL - 8, CELL - pad * 2, 6);
}

function render() {
  // 背景
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#1b2735');
  bg.addColorStop(1, '#2c3e50');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // 标题
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold ' + Math.round(W * 0.08) + 'px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('脑力碰碰撞', W / 2, 60);

  // 分数栏
  ctx.font = Math.round(W * 0.045) + 'px sans-serif';
  ctx.fillStyle = '#f1c40f';
  ctx.fillText('得分 ' + score + '   最高 ' + best + '   步数 ' + moves, W / 2, 100);

  // 方块
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) drawCell(r, c);
  }

  // 重开按钮
  const bw = 160;
  const by = OFFSET_Y + ROWS * CELL + 20;
  ctx.fillStyle = '#3498db';
  ctx.fillRect(W / 2 - bw / 2, by, bw, 52);
  ctx.fillStyle = '#ffffff';
  ctx.font = Math.round(W * 0.045) + 'px sans-serif';
  ctx.fillText('重新开始', W / 2, by + 34);

  // 浮动加分文字
  floatTexts.forEach((t) => {
    ctx.fillStyle = t.big ? '#e74c3c' : '#ffffff';
    ctx.font = (t.big ? 'bold ' : '') + Math.round(W * (t.big ? 0.06 : 0.05)) + 'px sans-serif';
    ctx.fillText(t.text, t.x, t.y);
    t.y -= 1.2;
    t.life--;
  });
  floatTexts = floatTexts.filter((t) => t.life > 0);
}

function onTap(x, y) {
  if (state !== 'playing') return;
  // 重开按钮判定
  const bw = 160;
  const by = OFFSET_Y + ROWS * CELL + 20;
  if (x > W / 2 - bw / 2 && x < W / 2 + bw / 2 && y > by && y < by + 52) {
    newGame();
    return;
  }
  const c = Math.floor((x - OFFSET_X) / CELL);
  const r = Math.floor((y - OFFSET_Y) / CELL);
  if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return;
  const group = findGroup(r, c);
  if (group.length < 2) {
    selected = { r, c };
    return;
  }
  selected = null;
  removeGroup(group);
}

wx.onTouchStart(function (e) {
  const t = e.touches[0];
  onTap(t.clientX, t.clientY);
});

newGame();
loadStart = Date.now();
setInterval(function () {
  if (state === 'loading') renderLoading();
  else render();
}, 1000 / 30);
