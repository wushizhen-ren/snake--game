// ===== 贪吃蛇 Snake Game =====

// ---------- 基础配置 ----------
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const gameOverEl = document.getElementById('game-over');   // 游戏结束叠加层
const finalScoreEl = document.getElementById('final-score'); // 最终分数显示
const restartBtn = document.getElementById('restart-btn');   // 重新开始按钮（常驻）
const startBtn = document.getElementById('start-btn');       // 开始按钮（仅开局显示）
const pausedEl = document.getElementById('paused');          // 暂停叠加层

const GRID_SIZE = 20;                       // 网格数量（20 x 20）
const CELL_SIZE = canvas.width / GRID_SIZE; // 每格像素 = 20
const STEP_INTERVAL = 120;                  // 移动间隔（毫秒），越小越快

// ---------- 游戏状态 ----------
let snake = [];        // 蛇身坐标数组，元素形如 {x, y}
let direction = 'right';
let nextDirection = 'right'; // 输入缓冲：按键设置的待生效方向
let timerId = null;
let running = false;
let food = null;      // 食物坐标 {x, y}
let score = 0;        // 当前分数
let paused = false;   // 是否暂停

// ---------- 初始化：生成一条由 3 个方块组成的蛇 ----------
function init() {
  const mid = Math.floor(GRID_SIZE / 2); // 中间位置（第 10 行）
  // 蛇头在右，三节水平排列；默认向右移动
  snake = [
    { x: mid,     y: mid },
    { x: mid - 1, y: mid },
    { x: mid - 2, y: mid },
  ];
  direction = 'right';
  nextDirection = 'right'; // 同时重置输入缓冲，保证开局一定向右
  score = 0;
  updateScore();
  spawnFood(); // 生成第一颗食物
  draw();
}

// ---------- 在网格内随机生成食物（不会落在蛇身上）----------
function spawnFood() {
  let pos;
  do {
    pos = {
      x: Math.floor(Math.random() * GRID_SIZE),
      y: Math.floor(Math.random() * GRID_SIZE),
    };
  } while (snake.some(seg => seg.x === pos.x && seg.y === pos.y));
  food = pos;
}

// ---------- 更新分数显示 ----------
function updateScore() {
  document.getElementById('score').textContent = score;
}

// ---------- 游戏主循环（每次前进一步）----------
function tick() {
  if (paused) return; // 暂停时跳过重绘与移动
  direction = nextDirection; // 应用本拍待生效的方向
  const head = snake[0];
  let nx = head.x;
  let ny = head.y;

  if (direction === 'right')      nx += 1;
  else if (direction === 'left')  nx -= 1;
  else if (direction === 'up')    ny -= 1;
  else if (direction === 'down')  ny += 1;

  // ----- 结束判定：撞墙 或 撞到自己 -----
  const hitWall = nx < 0 || nx >= GRID_SIZE || ny < 0 || ny >= GRID_SIZE;
  const willEat = food && nx === food.x && ny === food.y;
  // 没吃到时尾巴会让位，自撞检测排除尾节；吃到时尾巴不动，需检测整条蛇
  const bodyToCheck = willEat ? snake : snake.slice(0, -1);
  const hitSelf = bodyToCheck.some(seg => seg.x === nx && seg.y === ny);
  if (hitWall || hitSelf) {
    gameOver();
    return;
  }

  const newHead = { x: nx, y: ny };

  // 是否吃到食物：头部新位置与食物重合
  const ate = willEat;

  snake.unshift(newHead); // 头部新增一节
  if (ate) {
    score += 10;          // 吃到食物：分数 +10
    updateScore();
    spawnFood();           // 生成新的食物
    // 注意：吃到食物时不去掉尾部 → 蛇身增长一格
  } else {
    snake.pop();           // 没吃到：尾部去掉一节 → 整体向前移动
  }
  draw();
}

// ---------- 绘制画面 ----------
function draw() {
  // 清空画布（CSS 背景色会透出来）
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // 画食物（红色方块）
  if (food) {
    ctx.fillStyle = '#ff5252'; // 食物颜色
    ctx.fillRect(food.x * CELL_SIZE, food.y * CELL_SIZE, CELL_SIZE, CELL_SIZE);
  }

  // 画蛇：每一节画成一个方块
  ctx.fillStyle = '#4caf50'; // 蛇的颜色（--snake）
  for (const seg of snake) {
    ctx.fillRect(seg.x * CELL_SIZE, seg.y * CELL_SIZE, CELL_SIZE, CELL_SIZE);
  }
}

// ---------- 游戏结束 ----------
function gameOver() {
  running = false;
  paused = false;
  pausedEl.classList.add('hidden');  // 确保"已暂停"不残留
  clearInterval(timerId);          // 停止移动
  finalScoreEl.textContent = score; // 显示最终分数
  gameOverEl.classList.remove('hidden'); // 弹出"游戏结束"叠加层
  // 重新开始按钮本就常驻，无需处理
}

// ---------- 开始游戏 ----------
function startGame() {
  if (running) return;   // 已在运行则忽略重复点击
  gameOverEl.classList.add('hidden'); // 隐藏上一次的"游戏结束"
  paused = false;
  pausedEl.classList.add('hidden');    // 确保"已暂停"不显示
  startBtn.classList.add('hidden');    // 开局后隐藏"开始"按钮
  restartBtn.classList.remove('hidden'); // 开局后显示"重新开始"
  init();                // 重置为 3 节蛇
  running = true;
  timerId = setInterval(tick, STEP_INTERVAL); // 固定速度向右移动
}

// ---------- 重新开始（常驻按钮，随时可点，不刷新网页）----------
function restart() {
  clearInterval(timerId);          // 先停掉旧的主循环
  gameOverEl.classList.add('hidden'); // 隐藏"游戏结束"叠加层
  paused = false;
  pausedEl.classList.add('hidden');    // 确保"已暂停"不显示
  // 开始按钮保持隐藏，重新开始按钮保持常驻
  init();                          // 重置：分数归零、蛇恢复 3 节、方向向右、重新生成食物
  running = true;
  timerId = setInterval(tick, STEP_INTERVAL); // 立即重新开始
}

// ---------- 转向（键盘与手机按钮共用）：禁止 180° 掉头 ----------
function setDirection(want) {
  if (!running) return; // 游戏未开始不响应转向

  // 禁止直接反向：以「当前实际方向 direction」为基准判断，
  // 这样即使一拍内连按/连点多个方向，也不会出现掉头撞自己的情况
  if (
    (want === 'up'    && direction === 'down')  ||
    (want === 'down'  && direction === 'up')    ||
    (want === 'left'  && direction === 'right') ||
    (want === 'right' && direction === 'left')
  ) return;

  nextDirection = want;
}

// ---------- 键盘输入：方向键 / WASD 转向 ----------
function handleKey(e) {
  // 空格：暂停 / 继续（仅游戏进行中有效）
  if (e.code === 'Space') {
    if (!running) return; // 未开始或已结束时忽略
    paused = !paused;
    pausedEl.classList.toggle('hidden', !paused);
    e.preventDefault();
    return;
  }

  const map = {
    ArrowUp:    'up',    KeyW: 'up',
    ArrowDown:  'down',  KeyS: 'down',
    ArrowLeft:  'left',  KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
  };
  const want = map[e.code];
  if (!want) return;

  setDirection(want);
  e.preventDefault(); // 阻止方向键滚动页面
}

// ---------- 手机 / 触屏方向键 ----------
function bindDir(btnId, dir) {
  const btn = document.getElementById(btnId);
  // pointerdown 同时覆盖鼠标与触摸，配合 preventDefault 避免 300ms 延迟与双击
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    setDirection(dir);
  });
}
bindDir('dir-up', 'up');
bindDir('dir-left', 'left');
bindDir('dir-right', 'right');
bindDir('dir-down', 'down');

// ---------- 启动 ----------
// 页面加载时先画出静止的蛇
init();

// 点击「开始」按钮后蛇开始移动
document.getElementById('start-btn').addEventListener('click', startGame);

// 点击「重新开始」按钮：随时重置并重新开始（不刷新网页）
document.getElementById('restart-btn').addEventListener('click', restart);

// 键盘控制：方向键 / WASD 转向
document.addEventListener('keydown', handleKey);
