const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

canvas.width = 800;
canvas.height = 500;

// 難度設定檔
const DIFFICULTY_CONFIG = {
  easy: {
    label: '簡單 (0.8x)',
    radius: 34,
    minSpeed: 0,
    maxSpeed: 0,
    multiplier: 0.8
  },
  medium: {
    label: '中等 (1.0x)',
    radius: 25,
    minSpeed: 0,
    maxSpeed: 0,
    multiplier: 1.0
  },
  hard: {
    label: '困難 (1.5x)',
    radius: 18,
    minSpeed: 1.5, // 困難模式最低速度
    maxSpeed: 4.2, // 困難模式最高速度
    multiplier: 1.5
  }
};

let currentDifficulty = 'medium';
let currentCrosshair = 'cross'; // 'cross' | 'dot' | 'circle'

class Target {
  constructor(x, y, radius, color, vx = 0, vy = 0, isHard = false) {
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.color = color;
    this.vx = vx;
    this.vy = vy;
    this.isHard = isHard;
  }

  // 更新位置（困難模式隨機變速與碰壁反彈）
  update() {
    if (this.vx === 0 && this.vy === 0) return;

    if (this.isHard && Math.random() < 0.025) {
      const config = DIFFICULTY_CONFIG.hard;
      const newSpeed = config.minSpeed + Math.random() * (config.maxSpeed - config.minSpeed);
      const currentAngle = Math.atan2(this.vy, this.vx);
      const angleOffset = (Math.random() - 0.5) * 1.2;
      const newAngle = currentAngle + angleOffset;

      this.vx = Math.cos(newAngle) * newSpeed;
      this.vy = Math.sin(newAngle) * newSpeed;
    }

    this.x += this.vx;
    this.y += this.vy;

    if (this.x - this.radius <= 0) {
      this.x = this.radius;
      this.vx *= -1;
    } else if (this.x + this.radius >= canvas.width) {
      this.x = canvas.width - this.radius;
      this.vx *= -1;
    }

    if (this.y - this.radius <= 0) {
      this.y = this.radius;
      this.vy *= -1;
    } else if (this.y + this.radius >= canvas.height) {
      this.y = canvas.height - this.radius;
      this.vy *= -1;
    }
  }

  draw() {
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = this.color;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#C0C0C0';
    ctx.stroke();
    ctx.closePath();
  }
}

let targets = [];
let score = 0;
let totalShots = 0;
let hits = 0;
let isPlaying = false;

// 靈敏度與自訂準星座標
let sensitivity = 1.0;
let crosshairX = canvas.width / 2;
let crosshairY = canvas.height / 2;

const sensInput = document.getElementById('sensInput');
const sensValue = document.getElementById('sensValue');

if (sensInput) {
  sensInput.addEventListener('input', (e) => {
    sensitivity = parseFloat(e.target.value);
    if (sensValue) sensValue.textContent = sensitivity.toFixed(2);
  });
}

// 綁定所有準心圖片選項按鈕（開始與結算畫面同步更新）
const crosshairButtons = document.querySelectorAll('.crosshair-btn');
crosshairButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    const style = btn.dataset.crosshair;
    if (!style) return;
    currentCrosshair = style;
    crosshairButtons.forEach(b => {
      b.classList.toggle('active', b.dataset.crosshair === style);
    });
  });
});

// 依目前難度生成新目標
function spawnTarget() {
  const config = DIFFICULTY_CONFIG[currentDifficulty];
  const radius = config.radius;
  const margin = radius * 2 + 10;
  const x = Math.random() * (canvas.width - margin * 2) + margin;
  const y = Math.random() * (canvas.height - margin * 2) + margin;

  let vx = 0;
  let vy = 0;
  const isHard = currentDifficulty === 'hard';

  if (config.maxSpeed > 0) {
    const randomSpeed = config.minSpeed + Math.random() * (config.maxSpeed - config.minSpeed);
    const angle = Math.random() * Math.PI * 2;
    vx = Math.cos(angle) * randomSpeed;
    vy = Math.sin(angle) * randomSpeed;
  }

  targets.push(new Target(x, y, radius, '#FF4655', vx, vy, isHard));
}

// 依所選樣式繪製自訂準心
function drawCrosshair() {
  ctx.save();
  ctx.shadowColor = '#00F0FF';
  ctx.shadowBlur = 6;

  if (currentCrosshair === 'dot') {
    // 點準心
    ctx.beginPath();
    ctx.arc(crosshairX, crosshairY, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#00F0FF';
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(crosshairX, crosshairY, 1.8, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
  } else if (currentCrosshair === 'circle') {
    // 圓準心
    ctx.beginPath();
    ctx.arc(crosshairX, crosshairY, 10, 0, Math.PI * 2);
    ctx.strokeStyle = '#00F0FF';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(crosshairX, crosshairY, 1.8, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
  } else {
    // 十字準心（預設）
    ctx.strokeStyle = '#00F0FF';
    ctx.lineWidth = 2.5;

    const size = 12;
    const gap = 3;

    ctx.beginPath();
    ctx.moveTo(crosshairX - size, crosshairY);
    ctx.lineTo(crosshairX - gap, crosshairY);
    ctx.moveTo(crosshairX + gap, crosshairY);
    ctx.lineTo(crosshairX + size, crosshairY);
    ctx.moveTo(crosshairX, crosshairY - size);
    ctx.lineTo(crosshairX, crosshairY - gap);
    ctx.moveTo(crosshairX, crosshairY + gap);
    ctx.lineTo(crosshairX, crosshairY + size);
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(crosshairX, crosshairY, 2, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
  }

  ctx.restore();
}

// 畫面渲染迴圈
function render() {
  if (!isPlaying) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  targets.forEach(target => {
    target.update();
    target.draw();
  });

  drawCrosshair();

  requestAnimationFrame(render);
}

// 監聽滑鼠移動
document.addEventListener('mousemove', (e) => {
  if (!isPlaying) return;

  if (document.pointerLockElement === canvas) {
    crosshairX += e.movementX * sensitivity;
    crosshairY += e.movementY * sensitivity;
    crosshairX = Math.max(0, Math.min(canvas.width, crosshairX));
    crosshairY = Math.max(0, Math.min(canvas.height, crosshairY));
  } else {
    const rect = canvas.getBoundingClientRect();
    crosshairX = e.clientX - rect.left;
    crosshairY = e.clientY - rect.top;
  }
});

// 點擊射擊判定
canvas.addEventListener('mousedown', () => {
  if (!isPlaying) return;

  if (document.pointerLockElement !== canvas && canvas.requestPointerLock) {
    canvas.requestPointerLock();
  }

  totalShots++;
  let hit = false;
  const multiplier = DIFFICULTY_CONFIG[currentDifficulty].multiplier;

  for (let i = targets.length - 1; i >= 0; i--) {
    const t = targets[i];
    const distance = Math.hypot(crosshairX - t.x, crosshairY - t.y);

    if (distance <= t.radius) {
      hit = true;
      hits++;
      score += Math.round(100 * multiplier);
      targets.splice(i, 1);
      spawnTarget();
      playHitAudio();
      break;
    }
  }

  if (!hit) {
    playMissAudio();
  }

  updateHUD();
});

function updateHUD() {
  document.getElementById('score').textContent = score;
  const accuracy = totalShots === 0 ? 100 : Math.round((hits / totalShots) * 100);
  document.getElementById('accuracy').textContent = accuracy;
}

let timeLeft = 30;
let timerInterval = null;

const startOverlay = document.getElementById('startOverlay');
const endOverlay = document.getElementById('endOverlay');

// 綁定所有難度開始按鈕（開始畫面與結算畫面共用）
document.querySelectorAll('.diff-start-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const selectedDiff = btn.dataset.diff;
    if (selectedDiff && DIFFICULTY_CONFIG[selectedDiff]) {
      currentDifficulty = selectedDiff;
    }
    startGame();
  });
});

function startGame() {
  score = 0;
  totalShots = 0;
  hits = 0;
  timeLeft = 30;
  targets = [];
  isPlaying = true;

  crosshairX = canvas.width / 2;
  crosshairY = canvas.height / 2;
  canvas.classList.add('locked');

  if (canvas.requestPointerLock) {
    canvas.requestPointerLock();
  }

  updateHUD();
  document.getElementById('timer').textContent = timeLeft;

  startOverlay.classList.add('hidden');
  endOverlay.classList.add('hidden');

  for (let i = 0; i < 3; i++) {
    spawnTarget();
  }

  render();

  clearInterval(timerInterval);
  timerInterval = setInterval(() => {
    timeLeft--;
    document.getElementById('timer').textContent = timeLeft;

    if (timeLeft <= 0) {
      endGame();
    }
  }, 1000);
}

function endGame() {
  isPlaying = false;
  clearInterval(timerInterval);
  targets = [];
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  canvas.classList.remove('locked');
  if (document.pointerLockElement && document.exitPointerLock) {
    document.exitPointerLock();
  }

  document.getElementById('finalDifficulty').textContent = DIFFICULTY_CONFIG[currentDifficulty].label;
  document.getElementById('finalScore').textContent = score;
  const accuracy = totalShots === 0 ? 0 : Math.round((hits / totalShots) * 100);
  document.getElementById('finalAccuracy').textContent = accuracy + '%';

  const feedbackEl = document.getElementById('rankFeedback');
  if (feedbackEl) {
    if (score > 6000) {
      feedbackEl.innerHTML = `<span style="color:#00F0FF; font-weight:bold;">你是瞄準大王，不需要瞄準建議</span>`;
    } else if (score >= 5500) {
      feedbackEl.innerHTML = `<span style="color:#00F0FF; font-weight:bold;">很厲害了</span>`;
    } else if (score >= 4500) {
      feedbackEl.innerHTML = `
        <div>多加練習，可以試試這個</div>
        <a href="https://go.aimlab.gg/v1/redirects?link=aimlab%3A%2F%2Fworkshop%3Fid%3D3001826128%26source%3D54C85A93B7EFB360&link=steam%3A%2F%2Frungameid%2F714010" target="_blank" class="rank-link">開啟 Aim Lab 推薦訓練</a>
      `;
    } else if (score >= 4000) {
      feedbackEl.innerHTML = `
        <div>練習這個吧</div>
        <a href="https://go.aimlab.gg/v1/redirects?link=aimlab%3a%2f%2fworkshop%3fid%3d3277341588%26source%3d1DAD0A6C9DA83992&link=steam%3a%2f%2frungameid%2F714010" target="_blank" class="rank-link">開啟 Aim Lab 進階練習</a>
      `;
    } else {
      feedbackEl.innerHTML = `
        <div>建議你玩</div>
        <a href="https://metromaster.huangyouci.com/" target="_blank" class="rank-link">前往 MetroMaster</a>
      `;
    }
  }

  endOverlay.classList.remove('hidden');
}

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playHitAudio() {
  if (audioCtx.state === 'suspended') audioCtx.resume();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(800, audioCtx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(200, audioCtx.currentTime + 0.05);
  gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
  gain.gain.linearRampToValueAtTime(0.01, audioCtx.currentTime + 0.05);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + 0.05);
}

function playMissAudio() {
  if (audioCtx.state === 'suspended') audioCtx.resume();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(150, audioCtx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(50, audioCtx.currentTime + 0.08);
  gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
  gain.gain.linearRampToValueAtTime(0.01, audioCtx.currentTime + 0.08);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + 0.08);
}