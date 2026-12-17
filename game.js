
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const centerX = canvas.width / 2;
const centerY = canvas.height / 2;
const keys = {};

const levels = [
  { name: "Training Ring", speed: 0.045, hazards: 0, startTemp: 25 },
  { name: "Dual Current", speed: 0.040, hazards: 2, startTemp: 35 },
  { name: "Thermal Instability", speed: 0.035, hazards: 4, startTemp: 55 },
  { name: "Decay Corridor", speed: 0.030, hazards: 6, startTemp: 65 },
  { name: "Cyclotron Mastery", speed: 0.025, hazards: 8, startTemp: 75 }
];

let currentLevel = 1;
let unlockedLevel = Math.max(1, Math.min(5,
  Number(localStorage.getItem("isotopeUnlockedLevel")) || 1
));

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
let instability = 0;
let disruptionTimer = 0;
let frame = 0;
let collisionWarning = "";
let clearedObstacles = 0;
let barges = [];
let obstacles = [];
let particles = [];

function createLevel() {
  const config = levels[currentLevel - 1];

  rotation = 0;
  score = 0;
  ratchetCount = 0;
  temperature = config.startTemp;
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

  particles = Array.from({ length: 10 + currentLevel * 2 }, (_, i) => ({
    angle: Math.PI * 2 * i / (10 + currentLevel * 2),
    radius: 115 + Math.random() * 65,
    speed: 0.008 + Math.random() * 0.012,
    size: 3 + Math.random() * 3
  }));
}

function bargeX(barge) {
  return centerX + 180 - barge.progress * 1.2;
}

function drawBackground() {
  ctx.fillStyle = "#07131d";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "rgba(50,190,220,0.12)";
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

function drawRings() {
  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(rotation);

  for (let radius = 90; radius <= 210; radius += 30) {
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.strokeStyle = radius === 150 ? "#16c9d8" : "#24536a";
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

function drawParticles() {
  particles.forEach(p => {
    const x = centerX + Math.cos(p.angle) * p.radius;
    const y = centerY + Math.sin(p.angle) * p.radius;

    ctx.beginPath();
    ctx.arc(x, y, p.size, 0, Math.PI * 2);
    ctx.fillStyle = "#ffb347";
    ctx.shadowBlur = 12;
    ctx.shadowColor = "#ff8c00";
    ctx.fill();
    ctx.shadowBlur = 0;
  });
}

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
  ctx.stroke();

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

function drawObstacles() {
  obstacles.forEach(o => {
    if (!o.active) return;
    ctx.fillStyle = "#b74444";
    ctx.fillRect(o.x - 10, o.y - 15, 20, 30);
    ctx.strokeStyle = "#ff8a8a";
    ctx.strokeRect(o.x - 10, o.y - 15, 20, 30);
  });
}

function drawBarge(barge) {
  const x = bargeX(barge);

  ctx.strokeStyle = barge.lane === activeLane ? "#65f5ff" : "#35677b";
  ctx.lineWidth = barge.lane === activeLane ? 3 : 1.5;
  ctx.beginPath();
  ctx.moveTo(centerX + 40, barge.y);
  ctx.lineTo(x, barge.y);
  ctx.stroke();

  ctx.fillStyle = barge.lane === activeLane ? "#36c9dc" : "#36758a";
  ctx.fillRect(x - 32, barge.y - 15, 65, 30);

  ctx.fillStyle = "#ffffff";
  ctx.font = "11px Arial";
  ctx.fillText(`LANE ${barge.lane + 1}`, 35, barge.y - 16);

  ctx.fillStyle = "#263d4b";
  ctx.fillRect(30, barge.y + 20, 120, 9);
  ctx.fillStyle = "#40e6a0";
  ctx.fillRect(30, barge.y + 20, 120 * barge.progress / 100, 9);
}

function drawHUD() {
  ctx.fillStyle = "#e7faff";
  ctx.font = "bold 15px Arial";
  ctx.fillText(`LEVEL ${currentLevel}: ${levels[currentLevel - 1].name}`, 20, 25);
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

  if (collisionWarning) {
    ctx.fillStyle = "#ff7777";
    ctx.font = "bold 15px Arial";
    ctx.fillText(collisionWarning, 330, 470);
  }

  ctx.fillStyle = "#8ed9e8";
  ctx.font = "12px Arial";
  ctx.fillText("A/D: ROTATE | SPACE: HAUL | 1/2/3: LANE | P: PAUSE | R: RESTART", 180, 495);
}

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

function drawGame() {
  drawBackground();
  drawRings();
  drawParticles();
  drawObstacles();
  barges.forEach(drawBarge);
  drawCapstan();
  drawHUD();

  if (!gameStarted) {
    drawOverlay("ISOTOPE CAPSTAN", "Press START to begin");
  } else if (paused) {
    drawOverlay("GAME PAUSED", "Press P to resume", "Press R to restart this level");
  } else if (levelComplete) {
    drawOverlay(
      currentLevel === 5 ? "GAME COMPLETED!" : "LEVEL COMPLETED!",
      `Level ${currentLevel} finished successfully`,
      currentLevel === 5 ? "You mastered the Cyclotron!" : "Press N for the next level"
    );
  } else if (gameOver) {
    drawOverlay("SYSTEM FAILURE", "Your containment system became unstable", "Press R to retry this level");
  }
}

function updateGame() {
  if (!gameStarted || paused || levelComplete || gameOver) return;

  frame++;
  const config = levels[currentLevel - 1];

  temperature += temperature > 80 ? -0.08 : 0.08;
  temperature = Math.max(5, Math.min(80, temperature));

  if (temperature > 65 || temperature < 12) {
    instability += 0.025 * currentLevel;
  } else {
    instability = Math.max(0, instability - 0.02);
  }

  if (instability >= 100) {
    gameOver = true;
    return;
  }

  if (keys["a"] || keys["arrowleft"]) rotation -= config.speed;
  if (keys["d"] || keys["arrowright"]) rotation += config.speed;

  particles.forEach(p => p.angle += p.speed);

  if (disruptionTimer > 0) disruptionTimer--;

  const selected = barges[activeLane];
  const x = bargeX(selected);

  particles.forEach(p => {
    const px = centerX + Math.cos(p.angle) * p.radius;
    const py = centerY + Math.sin(p.angle) * p.radius;

    if (Math.hypot(px - x, py - selected.y) < 20 && disruptionTimer <= 0) {
      disruptionTimer = 50;
      instability = Math.min(100, instability + 3);
      collisionWarning = "PARTICLE DISRUPTION!";
    }
  });

  if (disruptionTimer === 0 && frame % 70 === 0) collisionWarning = "";

  const aligned = Math.abs(Math.sin(rotation * 4)) < 0.2;

  if (keys[" "] && disruptionTimer <= 0) {
    const obstacle = obstacles.find(o =>
      o.active && o.lane === activeLane && Math.abs(o.x - x) < 42
    );

    if (obstacle) {
      obstacle.health--;
      collisionWarning = "CLEARING OBSTACLE!";

      if (obstacle.health <= 0) {
        obstacle.active = false;
        clearedObstacles++;
        score += 50;
      }
    } else if (aligned) {
      if (selected.progress < 100) {
        selected.progress = Math.min(100, selected.progress + 0.045);
        score++;
        ratchetCount++;
      }
    } else {
      collisionWarning = "ALIGN THE CAPSTAN!";
    }
  }

  if (barges.every(b => b.progress >= 100)) {
    levelComplete = true;
    score += 500;
    totalScore += score;
    localStorage.setItem("isotopeTotalScore", totalScore);

    if (currentLevel < 5) {
      unlockedLevel = Math.max(unlockedLevel, currentLevel + 1);
      localStorage.setItem("isotopeUnlockedLevel", unlockedLevel);
    }
  }
}

function startGame() {
  gameStarted = true;
  paused = false;
  const overlay = document.getElementById("startOverlay");
  if (overlay) overlay.style.display = "none";
}

function nextLevel() {
  if (!levelComplete || currentLevel >= 5) return;
  currentLevel++;
  createLevel();
  gameStarted = true;
}

function restartLevel() {
  createLevel();
  gameStarted = true;
}

document.addEventListener("keydown", event => {
  const key = event.key.toLowerCase();

  if ([" ", "arrowleft", "arrowright", "arrowup", "arrowdown"].includes(key)) {
    event.preventDefault();
  }

  if (key === "p" && gameStarted && !levelComplete && !gameOver) {
    paused = !paused;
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

const startButton = document.getElementById("startButton");
if (startButton) startButton.addEventListener("click", startGame);

createLevel();

function gameLoop() {
  updateGame();
  drawGame();
  requestAnimationFrame(gameLoop);
}

gameLoop();
