const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// 固定 Canvas 像素解析度
canvas.width = 800;
canvas.height = 500;

class Target {
  constructor(x, y, radius, color) {
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.color = color;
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

// 隨機生成新目標
function spawnTarget() {
  const radius = 25;
  const x = Math.random() * (canvas.width - radius * 4) + radius * 2;
  const y = Math.random() * (canvas.height - radius * 4) + radius * 2;
  targets.push(new Target(x, y, radius, '#FF4655'));
}

// 繪製高辨識度自訂準星（取代鎖定後的系統游標）
function drawCrosshair() {
  ctx.save();
  ctx.strokeStyle = '#00F0FF';
  ctx.lineWidth = 2.5;
  ctx.shadowColor = '#00F0FF';
  ctx.shadowBlur = 6;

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
  ctx.restore();
}

// 畫面渲染迴圈
function render() {
  if (!isPlaying) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // 1. 畫出所有目標
  targets.forEach(target => target.draw());

  // 2. 畫出準星（疊在最上層）
  drawCrosshair();

  requestAnimationFrame(render);
}

// 監聽滑鼠移動，依靈敏度更新準星座標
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

  // 若中途按過 ESC 解除鎖定，點擊畫布時自動重新鎖定以恢復靈敏度
  if (document.pointerLockElement !== canvas && canvas.requestPointerLock) {
    canvas.requestPointerLock();
  }

  totalShots++;
  let hit = false;

  for (let i = targets.length - 1; i >= 0; i--) {
    const t = targets[i];
    const distance = Math.hypot(crosshairX - t.x, crosshairY - t.y);

    if (distance <= t.radius) {
      hit = true;
      hits++;
      score += 100;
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

document.getElementById('startBtn').addEventListener('click', startGame);
document.getElementById('restartBtn').addEventListener('click', startGame);

function startGame() {
  score = 0;
  totalShots = 0;
  hits = 0;
  timeLeft = 30;
  targets = [];
  isPlaying = true;

  // 準星回到正中央並隱藏系統游標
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

  // 解除游標鎖定並恢復顯示系統游標
  canvas.classList.remove('locked');
  if (document.pointerLockElement && document.exitPointerLock) {
    document.exitPointerLock();
  }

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