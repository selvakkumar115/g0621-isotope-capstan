
// ==========================================
// ISOTOPE CAPSTAN - PHASE 19
// Audio, Animation and Visual Polish
// ==========================================

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const centerX = canvas.width / 2;
const centerY = canvas.height / 2;
const keys = {};

const levels = [
  { name: "Training Ring", speed: 0.045, hazards: 0, startTemp: 25 },
  { name: "Dual Current", speed: 0.040, hazards: 2, startTemp: 35 },
  { name: "Thermal Instability", speed: 0.035, hazards: 4, startTemp: 45 },
  { name: "Decay Corridor", speed: 0.030, hazards: 6, startTemp: 55 },
  { name: "Cyclotron Mastery", speed: 0.025, hazards: 8, startTemp: 65 }
];

let currentLevel = 1;
let unlockedLevel = Math.max(
  1,
  Math.min(5, Number(localStorage.getItem("isotopeUnlockedLevel")) || 1)
);

let rotation = 0;
let score = 0;
let totalScore = Number(localStorage.getItem("isotopeTotalScore")) || 0;
let ratchetCount = 0;

let gameStarted = false;
let levelComplete = false;
let gameOver = false;
let paused = false;

let activeLane = 1;
let temperature = 25;
let temperatureDirection = 1;
let instability = 0;
let disruptionTimer = 0;
let frame = 0;
let collisionWarning = "";
let clearedObstacles = 0;

let barges = [];
let obstacles = [];
let particles = [];
let floatingTexts = [];

// ==========================================
// AUDIO SYSTEM
// ==========================================

let audioContext = null;

function playSound(frequency = 440, duration = 0.1, type = "sine") {
  try {
    if (!audioContext) {
      audioContext = new (
        window.AudioContext || window.webkitAudioContext
      )();
    }

    if (audioContext.state === "suspended") {
      audioContext.resume();
    }

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(
      frequency,
      audioContext.currentTime
    );

    gain.gain.setValueAtTime(0.07, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      audioContext.currentTime + duration
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
  } catch (error) {
    console.warn("Audio unavailable:", error);
  }
}

function playCompletionSound() {
  playSound(520, 0.2);
  setTimeout(() => playSound(660, 0.2), 180);
  setTimeout(() => playSound(880, 0.4), 360);
}

// ==========================================
// LEVEL CREATION
// ==========================================

function createLevel() {
  const config = levels[currentLevel - 1];

  rotation = 0;
  score = 0;
  ratchetCount = 0;
  temperature = config.startTemp;
  temperatureDirection = 1;
  instability = 0;
  disruptionTimer = 0;
  frame = 0;
  activeLane = 1;
  collisionWarning = "";
  clearedObstacles = 0;

  levelComplete = false;
  gameOver = false;
  paused = false;

  barges = [
    { lane: 0, y: centerY - 130, progress: 0 },
    { lane: 1, y: centerY, progress: 0 },
    { lane: 2, y: centerY + 130, progress: 0 }
  ];

  obstacles = [];

  for (let lane = 0; lane < 3; lane++) {
    const count = Math.ceil(config.hazards / 3);

    for (let i = 0; i < count; i++) {
      obstacles.push({
        lane,
        x: centerX + 100 - i * 65,
        y: centerY + (lane - 1) * 130,
        active: true,
        health: 40
      });
    }
  }

  particles = Array.from(
    { length: 10 + currentLevel * 2 },
    (_, i) => ({
      angle: Math.PI * 2 * i / (10 + currentLevel * 2),
      radius: 115 + Math.random() * 65,
      speed: 0.008 + Math.random() * 0.012,
      size: 3 + Math.random() * 3
    })
  );

  floatingTexts = [];
}

function bargeX(barge) {
  return centerX + 180 - barge.progress * 1.2;
}

// ==========================================
// BACKGROUND
// ==========================================

function drawBackground() {
  ctx.fillStyle = "#07131d";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "rgba(50,190,220,0.12)";
  ctx.lineWidth = 1;

  for (let x = 0; x < canvas.width; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }

  for (let y = 0; y < canvas.height; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }
}

// ==========================================
// CYCLOTRON RINGS
// ==========================================

function drawRings() {
  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(rotation);

  for (let radius = 90; radius <= 210; radius += 30) {
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);

    ctx.strokeStyle =
      radius === 150 ? "#16c9d8" : "#24536a";

    ctx.lineWidth = radius === 150 ? 3 : 1.5;
    ctx.stroke();
  }

  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    ctx.fillStyle = "#16c9d8";
    ctx.fillRect(145, -5, 25, 10);
  }

  ctx.restore();
}

// ==========================================
// PARTICLE TRAILS
// ==========================================

function drawParticleTrails() {
  particles.forEach(p => {
    const x = centerX + Math.cos(p.angle) * p.radius;
    const y = centerY + Math.sin(p.angle) * p.radius;

    const previousX =
      centerX + Math.cos(p.angle - 0.18) * p.radius;

    const previousY =
      centerY + Math.sin(p.angle - 0.18) * p.radius;

    ctx.beginPath();
    ctx.moveTo(previousX, previousY);
    ctx.lineTo(x, y);
    ctx.strokeStyle = "rgba(255,150,55,0.35)";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x, y, p.size + 5, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,150,55,0.12)";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(x, y, p.size, 0, Math.PI * 2);
    ctx.fillStyle = "#ffb347";
    ctx.shadowBlur = 12;
    ctx.shadowColor = "#ff8c00";
    ctx.fill();
    ctx.shadowBlur = 0;
  });
}

// ==========================================
// CAPSTAN
// ==========================================

function drawCapstan() {
  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(rotation);

  ctx.beginPath();
  ctx.arc(0, 0, 48, 0, Math.PI * 2);
  ctx.fillStyle = "#123b4c";
  ctx.fill();

  ctx.strokeStyle = "#37e5ef";
  ctx.lineWidth = 4;
  ctx.shadowBlur = 15;
  ctx.shadowColor = "#37e5ef";
  ctx.stroke();
  ctx.shadowBlur = 0;

  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = "#7df9ff";
    ctx.fillRect(38, -5, 22, 10);
  }

  ctx.restore();

  ctx.beginPath();
  ctx.arc(centerX, centerY, 12, 0, Math.PI * 2);
  ctx.fillStyle = "#e6ffff";
  ctx.fill();
}

// ==========================================
// OBSTACLES
// ==========================================

function drawObstacles() {
  obstacles.forEach(o => {
    if (!o.active) return;

    ctx.fillStyle = "#b74444";
    ctx.fillRect(o.x - 10, o.y - 15, 20, 30);

    ctx.strokeStyle = "#ff8a8a";
    ctx.lineWidth = 2;
    ctx.strokeRect(o.x - 10, o.y - 15, 20, 30);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 12px Arial";
    ctx.fillText("!", o.x - 3, o.y + 4);
  });
}

// ==========================================
// BARGES
// ==========================================

function drawBarge(barge) {
  const x = bargeX(barge);

  ctx.strokeStyle =
    barge.lane === activeLane ? "#65f5ff" : "#35677b";

  ctx.lineWidth = barge.lane === activeLane ? 3 : 1.5;

  ctx.beginPath();
  ctx.moveTo(centerX + 40, barge.y);
  ctx.lineTo(x, barge.y);
  ctx.stroke();

  ctx.fillStyle =
    barge.lane === activeLane ? "#36c9dc" : "#36758a";

  ctx.fillRect(x - 32, barge.y - 15, 65, 30);

  ctx.fillStyle = "#ffffff";
  ctx.font = "11px Arial";
  ctx.fillText(`LANE ${barge.lane + 1}`, 35, barge.y - 16);

  ctx.fillStyle = "#263d4b";
  ctx.fillRect(30, barge.y + 20, 120, 9);

  ctx.fillStyle = "#40e6a0";
  ctx.fillRect(
    30,
    barge.y + 20,
    120 * barge.progress / 100,
    9
  );
}

// ==========================================
// FLOATING SCORE ANIMATION
// ==========================================

function addFloatingText(x, y, message) {
  floatingTexts.push({
    x,
    y,
    message,
    life: 45
  });
}

function drawFloatingTexts() {
  floatingTexts.forEach(item => {
    ctx.globalAlpha = Math.max(0, item.life / 45);
    ctx.fillStyle = "#58ff9a";
    ctx.font = "bold 15px Arial";
    ctx.fillText(item.message, item.x, item.y);
    ctx.globalAlpha = 1;
  });
}

function updateFloatingTexts() {
  floatingTexts.forEach(item => {
    item.y -= 0.5;
    item.life--;
  });

  floatingTexts = floatingTexts.filter(item => item.life > 0);
}

// ==========================================
// HUD
// ==========================================

function drawHUD() {
  ctx.fillStyle = "#e7faff";
  ctx.font = "bold 15px Arial";

  ctx.fillText(
    `LEVEL ${currentLevel}: ${levels[currentLevel - 1].name}`,
    20,
    25
  );

  ctx.fillText(`SCORE: ${score}`, 20, 48);
  ctx.fillText(`TOTAL SCORE: ${totalScore}`, 20, 71);
  ctx.fillText(`TEMPERATURE: ${Math.round(temperature)}°C`, 20, 94);
  ctx.fillText(`INSTABILITY: ${Math.round(instability)}%`, 20, 117);

  ctx.fillStyle = "#58ff9a";
  ctx.fillText(`UNLOCKED: ${unlockedLevel}/5`, 730, 25);

  ctx.fillStyle = "#ffffff";
  ctx.font = "12px Arial";
  ctx.fillText(`ACTIVE LANE: ${activeLane + 1}`, 730, 48);
  ctx.fillText(`OBSTACLES CLEARED: ${clearedObstacles}`, 700, 68);

  ctx.fillStyle = "#263d4b";
  ctx.fillRect(700, 85, 150, 10);

  ctx.fillStyle = temperature > 65 ? "#ff5555" : "#36d7e5";
  ctx.fillRect(
    700,
    85,
    150 * temperature / 100,
    10
  );

  if (collisionWarning) {
    ctx.fillStyle = "#ff7777";
    ctx.font = "bold 15px Arial";
    ctx.fillText(collisionWarning, 330, 470);
  }

  ctx.fillStyle = "#8ed9e8";
  ctx.font = "12px Arial";
  ctx.fillText(
    "A/D: ROTATE | SPACE: HAUL | 1/2/3: LANE | P: PAUSE | R: RESTART",
    180,
    495
  );
}

// ==========================================
// OVERLAY
// ==========================================

function drawOverlay(title, subtitle, extra = "") {
  ctx.fillStyle = "rgba(0,0,0,0.82)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.textAlign = "center";

  ctx.fillStyle = "#72f5ff";
  ctx.font = "bold 36px Arial";
  ctx.fillText(title, centerX, centerY - 35);

  ctx.fillStyle = "#ffffff";
  ctx.font = "17px Arial";
  ctx.fillText(subtitle, centerX, centerY + 5);

  if (extra) {
    ctx.fillStyle = "#58ff9a";
    ctx.font = "15px Arial";
    ctx.fillText(extra, centerX, centerY + 38);
  }

  ctx.textAlign = "left";
}

// ==========================================
// DRAW GAME
// ==========================================

function drawGame() {
  drawBackground();
  drawRings();
  drawParticleTrails();
  drawObstacles();

  barges.forEach(drawBarge);

  drawCapstan();
  drawFloatingTexts();
  drawHUD();

  if (!gameStarted) {
    drawOverlay("ISOTOPE CAPSTAN", "Press START to begin");
  } else if (paused) {
    drawOverlay(
      "GAME PAUSED",
      "Press P to resume",
      "Press R to restart this level"
    );
  } else if (levelComplete) {
    drawOverlay(
      currentLevel === 5 ? "GAME COMPLETED!" : "LEVEL COMPLETED!",
      `Level ${currentLevel} finished successfully`,
      currentLevel === 5
        ? "You mastered the Cyclotron!"
        : "Press N for the next level"
    );
  } else if (gameOver) {
    drawOverlay(
      "SYSTEM FAILURE",
      "Your containment system became unstable",
      "Press R to retry this level"
    );
  }
}

// ==========================================
// GAME UPDATE
// ==========================================

function updateGame() {
  if (!gameStarted || paused || levelComplete || gameOver) {
    return;
  }

  frame++;

  const config = levels[currentLevel - 1];

  temperature += 0.08 * temperatureDirection;

  if (temperature >= 80) temperatureDirection = -1;
  if (temperature <= 5) temperatureDirection = 1;

  if (temperature > 65 || temperature < 12) {
    instability += 0.025 * currentLevel;
  } else {
    instability = Math.max(0, instability - 0.02);
  }

  if (instability >= 100) {
    gameOver = true;
    playSound(100, 0.5, "sawtooth");
    return;
  }

  if (keys["a"] || keys["arrowleft"]) {
    rotation -= config.speed;
  }

  if (keys["d"] || keys["arrowright"]) {
    rotation += config.speed;
  }

  particles.forEach(p => {
    p.angle += p.speed;
  });

  if (disruptionTimer > 0) {
    disruptionTimer--;
  }

  const selected = barges[activeLane];
  const x = bargeX(selected);

  particles.forEach(p => {
    const px = centerX + Math.cos(p.angle) * p.radius;
    const py = centerY + Math.sin(p.angle) * p.radius;

    if (
      Math.hypot(px - x, py - selected.y) < 20 &&
      disruptionTimer <= 0
    ) {
      disruptionTimer = 50;
      instability = Math.min(100, instability + 3);
      collisionWarning = "PARTICLE DISRUPTION!";
      playSound(150, 0.12, "sawtooth");
    }
  });

  if (disruptionTimer === 0 && frame % 70 === 0) {
    collisionWarning = "";
  }

  const aligned = Math.abs(Math.sin(rotation * 4)) < 0.2;

  if (keys[" "] && disruptionTimer <= 0) {
    const obstacle = obstacles.find(o =>
      o.active &&
      o.lane === activeLane &&
      Math.abs(o.x - x) < 42
    );

    if (obstacle) {
      obstacle.health--;

      collisionWarning = "CLEARING OBSTACLE!";

      if (obstacle.health <= 0) {
        obstacle.active = false;
        clearedObstacles++;
        score += 50;

        addFloatingText(obstacle.x, obstacle.y, "+50");
        playSound(650, 0.12, "triangle");
      }
    } else if (aligned) {
      if (selected.progress < 100) {
        selected.progress = Math.min(
          100,
          selected.progress + 0.045
        );

        score++;
        ratchetCount++;

        if (ratchetCount % 8 === 0) {
          playSound(420 + currentLevel * 60, 0.08, "triangle");
          addFloatingText(x, selected.y - 25, "+8");
        }
      }
    } else {
      collisionWarning = "ALIGN THE CAPSTAN!";
    }
  }

  updateFloatingTexts();

  if (barges.every(b => b.progress >= 100)) {
    levelComplete = true;

    score += 500;
    totalScore += score;

    localStorage.setItem("isotopeTotalScore", totalScore);

    if (currentLevel < 5) {
      unlockedLevel = Math.max(unlockedLevel, currentLevel + 1);

      localStorage.setItem(
        "isotopeUnlockedLevel",
        unlockedLevel
      );
    }

    playCompletionSound();
  }
}

// ==========================================
// GAME CONTROLS
// ==========================================

function startGame() {
  gameStarted = true;
  paused = false;

  const overlay = document.getElementById("startOverlay");

  if (overlay) {
    overlay.style.display = "none";
  }

  playSound(520, 0.15);
}

function nextLevel() {
  if (!levelComplete || currentLevel >= 5) return;

  currentLevel++;
  createLevel();
  gameStarted = true;

  playSound(660, 0.2);
}

function restartLevel() {
  createLevel();
  gameStarted = true;

  playSound(350, 0.15);
}

// ==========================================
// KEYBOARD EVENTS
// ==========================================

document.addEventListener("keydown", event => {
  const key = event.key.toLowerCase();

  if (
    [" ", "arrowleft", "arrowright", "arrowup", "arrowdown"].includes(key)
  ) {
    event.preventDefault();
  }

  if (key === "p" && gameStarted && !levelComplete && !gameOver) {
    paused = !paused;
    playSound(paused ? 300 : 500, 0.1);
    return;
  }

  if (key === "r" && gameStarted) {
    restartLevel();
    return;
  }

  if (key === "n" && levelComplete && currentLevel < 5) {
    nextLevel();
    return;
  }

  keys[key] = true;

  if (key === "1") activeLane = 0;
  if (key === "2") activeLane = 1;
  if (key === "3") activeLane = 2;
});

document.addEventListener("keyup", event => {
  keys[event.key.toLowerCase()] = false;
});

// ==========================================
// START BUTTON
// ==========================================

const startButton = document.getElementById("startButton");

if (startButton) {
  startButton.addEventListener("click", startGame);
}

// ==========================================
// INITIALIZE GAME
// ==========================================

createLevel();

function gameLoop() {
  updateGame();
  drawGame();

  requestAnimationFrame(gameLoop);
}

gameLoop();
