
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const centerX = canvas.width / 2;
const centerY = canvas.height / 2;

const keys = {};

let rotation = 0;
let rotationSpeed = 0.025;
let score = 0;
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

const barges = [
  { lane: 0, x: 0, y: centerY - 130, progress: 0, width: 65, height: 30 },
  { lane: 1, x: 0, y: centerY, progress: 0, width: 65, height: 30 },
  { lane: 2, x: 0, y: centerY + 130, progress: 0, width: 65, height: 30 }
];

const obstacles = [];

for (let lane = 0; lane < 3; lane++) {
  obstacles.push({
    lane,
    x: centerX + 80,
    y: centerY + (lane - 1) * 130,
    active: true,
    health: 100
  });

  obstacles.push({
    lane,
    x: centerX - 10,
    y: centerY + (lane - 1) * 130,
    active: true,
    health: 100
  });
}

const particles = Array.from({ length: 16 }, (_, i) => ({
  angle: (Math.PI * 2 * i) / 16,
  radius: 115 + Math.random() * 65,
  speed: 0.008 + Math.random() * 0.012,
  size: 3 + Math.random() * 3
}));

function getBargeX(barge) {
  return centerX + 180 - barge.progress * 1.2;
}

function drawBackground() {
  ctx.fillStyle = "#07131d";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "rgba(50, 190, 220, 0.12)";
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
  particles.forEach(particle => {
    const x = centerX + Math.cos(particle.angle) * particle.radius;
    const y = centerY + Math.sin(particle.angle) * particle.radius;

    ctx.beginPath();
    ctx.arc(x, y, particle.size, 0, Math.PI * 2);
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
  obstacles.forEach(obstacle => {
    if (!obstacle.active) return;

    ctx.fillStyle = "#b74444";
    ctx.fillRect(obstacle.x - 10, obstacle.y - 15, 20, 30);

    ctx.strokeStyle = "#ff8a8a";
    ctx.lineWidth = 2;
    ctx.strokeRect(obstacle.x - 10, obstacle.y - 15, 20, 30);

    ctx.fillStyle = "#f5d6d6";
    ctx.font = "10px Arial";
    ctx.fillText("!", obstacle.x - 3, obstacle.y + 4);
  });
}

function drawBarge(barge) {
  const x = getBargeX(barge);

  ctx.strokeStyle = barge.lane === activeLane ? "#65f5ff" : "#35677b";
  ctx.lineWidth = barge.lane === activeLane ? 3 : 1.5;

  ctx.beginPath();
  ctx.moveTo(centerX + 40, barge.y);
  ctx.lineTo(x, barge.y);
  ctx.stroke();

  ctx.fillStyle = barge.lane === activeLane ? "#36c9dc" : "#36758a";
  ctx.fillRect(x - barge.width / 2, barge.y - barge.height / 2,
    barge.width, barge.height);

  ctx.fillStyle = "#eaffff";
  ctx.fillRect(x - 18, barge.y - 5, 36, 10);

  ctx.fillStyle = "#17313d";
  ctx.fillRect(30, barge.y - 7, 120, 14);

  ctx.fillStyle = "#40e6a0";
  ctx.fillRect(30, barge.y - 7, 120 * barge.progress / 100, 14);

  ctx.fillStyle = "#ffffff";
  ctx.font = "11px Arial";
  ctx.fillText(`LANE ${barge.lane + 1}`, 35, barge.y - 16);
}

function drawDocks() {
  barges.forEach(barge => {
    ctx.fillStyle = "#164b39";
    ctx.fillRect(25, barge.y - 22, 10, 44);
    ctx.fillStyle = "#55e6a2";
    ctx.fillRect(20, barge.y - 22, 5, 44);
  });
}

function drawHUD() {
  ctx.fillStyle = "#e7faff";
  ctx.font = "bold 16px Arial";
  ctx.fillText(`SCORE: ${score}`, 20, 25);
  ctx.fillText(`RATCHETS: ${ratchetCount}`, 20, 48);
  ctx.fillText(`TEMPERATURE: ${Math.round(temperature)}°C`, 20, 71);
  ctx.fillText(`INSTABILITY: ${Math.round(instability)}%`, 20, 94);

  ctx.fillStyle = "#58ff9a";
  ctx.font = "bold 15px Arial";
  ctx.fillText("FINAL CHALLENGE: ALL SYSTEMS ACTIVE", 250, 30);

  ctx.fillStyle = "#ffffff";
  ctx.font = "13px Arial";
  ctx.fillText(`ACTIVE LANE: ${activeLane + 1}`, 740, 25);
  ctx.fillText(`OBSTACLES CLEARED: ${clearedObstacles}`, 700, 48);

  if (collisionWarning) {
    ctx.fillStyle = "#ff7777";
    ctx.font = "bold 16px Arial";
    ctx.fillText(collisionWarning, 330, 470);
  }

  ctx.fillStyle = "#8ed9e8";
  ctx.font = "12px Arial";
  ctx.fillText("A/D: ROTATE | SPACE: HAUL | 1/2/3: SELECT LANE | P: PAUSE", 230, 495);
}

function drawTemperatureBar() {
  ctx.fillStyle = "#263d4b";
  ctx.fillRect(700, 65, 150, 12);

  const width = Math.max(0, Math.min(150, temperature / 100 * 150));

  ctx.fillStyle = temperature > 70 ? "#ff5b5b" : "#36d7e5";
  ctx.fillRect(700, 65, width, 12);
}

function drawOverlay(title, subtitle) {
  ctx.fillStyle = "rgba(0, 0, 0, 0.75)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.textAlign = "center";
  ctx.fillStyle = "#72f5ff";
  ctx.font = "bold 38px Arial";
  ctx.fillText(title, centerX, centerY - 15);

  ctx.fillStyle = "#ffffff";
  ctx.font = "18px Arial";
  ctx.fillText(subtitle, centerX, centerY + 25);

  ctx.textAlign = "left";
}

function drawGame() {
  drawBackground();
  drawRings();
  drawParticles();
  drawObstacles();
  drawDocks();
  barges.forEach(drawBarge);
  drawCapstan();
  drawHUD();
  drawTemperatureBar();

  if (!gameStarted) {
    drawOverlay("ISOTOPE CAPSTAN", "Press START to begin the final challenge");
  } else if (paused) {
    drawOverlay("PAUSED", "Press P to continue");
  } else if (levelComplete) {
    drawOverlay("CYCLOTRON MASTERED!", "All barges successfully hauled!");
  } else if (gameOver) {
    drawOverlay("SYSTEM FAILURE", "Press R to restart this challenge");
  }
}

function clearObstacle(obstacle) {
  if (!obstacle.active) return;

  obstacle.active = false;
  score += 50;
  clearedObstacles++;
}

function updateGame() {
  if (!gameStarted || paused || levelComplete || gameOver) return;

  frame++;

  const extreme = temperature > 70 || temperature < 10;
  const thermalFactor = extreme ? 0.25 : 0.8;

  temperature += 0.08 * temperatureDirection;

  if (temperature >= 80) temperatureDirection = -1;
  if (temperature <= 5) temperatureDirection = 1;

  if (extreme) {
    instability += 0.035;
  } else {
    instability = Math.max(0, instability - 0.015);
  }

  instability = Math.min(100, instability);

  particles.forEach(particle => {
    particle.angle += particle.speed;
  });

  if (instability >= 100) {
    gameOver = true;
    return;
  }

  if (keys["a"] || keys["arrowleft"]) {
    rotation -= rotationSpeed * thermalFactor;
  }

  if (keys["d"] || keys["arrowright"]) {
    rotation += rotationSpeed * thermalFactor;
  }

  if (disruptionTimer > 0) {
    disruptionTimer--;
  }

  const barge = barges[activeLane];
  const bargeX = getBargeX(barge);

  particles.forEach(particle => {
    const px = centerX + Math.cos(particle.angle) * particle.radius;
    const py = centerY + Math.sin(particle.angle) * particle.radius;

    const distance = Math.hypot(px - bargeX, py - barge.y);

    if (distance < 22 && disruptionTimer <= 0) {
      disruptionTimer = 50;
      instability = Math.min(100, instability + 5);
      collisionWarning = "PARTICLE DISRUPTION!";
    }
  });

  if (disruptionTimer === 0 && frame % 70 === 0) {
    collisionWarning = "";
  }

  const alignmentTolerance = instability > 70 ? 0.08 : 0.18;
  const aligned = Math.abs(Math.sin(rotation * 4)) < alignmentTolerance;

  if (keys[" "] && disruptionTimer <= 0) {
    const obstacle = obstacles.find(item =>
      item.active &&
      item.lane === activeLane &&
      Math.abs(item.x - bargeX) < 42
    );

    if (obstacle) {
      obstacle.health -= 1;

      if (obstacle.health <= 0) {
        clearObstacle(obstacle);
      } else {
        collisionWarning = "OBSTACLE BLOCKING - KEEP HAULING!";
      }
    } else if (aligned) {
      const haulRate = extreme ? 0.015 : 0.045;

      if (barge.progress < 100) {
        barge.progress = Math.min(100, barge.progress + haulRate);
        score += 1;
        ratchetCount++;
      }
    } else {
      collisionWarning = "ALIGN THE CAPSTAN BEFORE HAULING!";
    }
  }

  const allComplete = barges.every(item => item.progress >= 100);

  if (allComplete) {
    levelComplete = true;
    score += 500;
  }
}

function gameLoop() {
  updateGame();
  drawGame();
  requestAnimationFrame(gameLoop);
}

function startGame() {
  gameStarted = true;
  paused = false;

  const overlay = document.getElementById("startOverlay");
  if (overlay) overlay.style.display = "none";
}

document.addEventListener("keydown", event => {
  const key = event.key.toLowerCase();

  if ([" ", "arrowleft", "arrowright", "arrowup", "arrowdown"].includes(key)) {
    event.preventDefault();
  }

  keys[key] = true;

  if (key === "1") activeLane = 0;
  if (key === "2") activeLane = 1;
  if (key === "3") activeLane = 2;

  if (key === "p" && gameStarted && !levelComplete && !gameOver) {
    paused = !paused;
  }

  if (key === "r" && gameStarted && (gameOver || levelComplete)) {
    location.reload();
  }
});

document.addEventListener("keyup", event => {
  keys[event.key.toLowerCase()] = false;
});

const startButton = document.getElementById("startButton");

if (startButton) {
  startButton.addEventListener("click", startGame);
}

gameLoop();
