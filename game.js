
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const centerX = canvas.width / 2;
const centerY = canvas.height / 2;
const keys = {};

let rotation = 0;
let rotationSpeed = 0;
let score = 0;
let ratchetCount = 0;
let gameStarted = false;
let levelComplete = false;
let activeLane = 1;
let temperature = 25;
let temperatureDirection = 1;
let instability = 0;
let disruptionTimer = 0;
let frame = 0;
let collisionWarning = "";

const barges = [
    { x: centerX + 180, y: centerY - 100, progress: 0, width: 65, blocked: false },
    { x: centerX + 180, y: centerY + 100, progress: 0, width: 65, blocked: false }
];

const obstacles = [
    { x: centerX + 65, y: centerY - 100, radius: 19 },
    { x: centerX - 5, y: centerY - 100, radius: 16 },
    { x: centerX + 65, y: centerY + 100, radius: 19 },
    { x: centerX - 5, y: centerY + 100, radius: 16 }
];

const particles = [];

for (let i = 0; i < 9; i++) {
    particles.push({
        angle: Math.random() * Math.PI * 2,
        radius: 115 + Math.random() * 65,
        speed: 0.008 + Math.random() * 0.008,
        size: 4 + Math.random() * 3
    });
}

function drawBackground() {
    ctx.fillStyle = "#07131d";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.beginPath();
    ctx.arc(centerX, centerY, 210, 0, Math.PI * 2);
    ctx.strokeStyle = "#8a493d";
    ctx.lineWidth = 18;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(centerX, centerY, 175, 0, Math.PI * 2);
    ctx.strokeStyle = "#e17b55";
    ctx.lineWidth = 4;
    ctx.stroke();

    for (let i = 0; i < 24; i++) {
        const angle = Math.PI * 2 / 24 * i;
        ctx.beginPath();
        ctx.moveTo(centerX + Math.cos(angle) * 190, centerY + Math.sin(angle) * 190);
        ctx.lineTo(centerX + Math.cos(angle) * 205, centerY + Math.sin(angle) * 205);
        ctx.strokeStyle = "#ff9a72";
        ctx.lineWidth = 3;
        ctx.stroke();
    }
}

function drawParticles() {
    particles.forEach(particle => {
        const x = centerX + Math.cos(particle.angle) * particle.radius;
        const y = centerY + Math.sin(particle.angle) * particle.radius;

        ctx.beginPath();
        ctx.arc(x, y, particle.size + 5, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255, 90, 60, 0.12)";
        ctx.fill();

        ctx.beginPath();
        ctx.arc(x, y, particle.size, 0, Math.PI * 2);
        ctx.fillStyle = "#ff765c";
        ctx.fill();
    });
}

function drawObstacles() {
    obstacles.forEach(obstacle => {
        ctx.beginPath();
        ctx.arc(obstacle.x, obstacle.y, obstacle.radius, 0, Math.PI * 2);
        ctx.fillStyle = "#e84f43";
        ctx.fill();
        ctx.strokeStyle = "#ffc0a5";
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(obstacle.x - 8, obstacle.y);
        ctx.lineTo(obstacle.x + 8, obstacle.y);
        ctx.moveTo(obstacle.x, obstacle.y - 8);
        ctx.lineTo(obstacle.x, obstacle.y + 8);
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.stroke();
    });
}

function drawCapstan() {
    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate(rotation);

    ctx.beginPath();
    ctx.arc(0, 0, 65, 0, Math.PI * 2);
    ctx.fillStyle = "#3d3030";
    ctx.fill();
    ctx.strokeStyle = "#ff9b72";
    ctx.lineWidth = 5;
    ctx.stroke();

    for (let i = 0; i < 8; i++) {
        const angle = Math.PI * 2 / 8 * i;
        ctx.beginPath();
        ctx.moveTo(Math.cos(angle) * 15, Math.sin(angle) * 15);
        ctx.lineTo(Math.cos(angle) * 55, Math.sin(angle) * 55);
        ctx.strokeStyle = "#ffd0ad";
        ctx.lineWidth = 7;
        ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fillStyle = "#f5b942";
    ctx.fill();
    ctx.restore();
}

function drawBarge(barge, index) {
    ctx.fillStyle = barge.blocked ? "#ff4c42" : index === 0 ? "#d48a35" : "#9d6bd6";
    ctx.fillRect(barge.x, barge.y - 18, barge.width, 36);

    ctx.strokeStyle = "#ffe0a0";
    ctx.lineWidth = 2;
    ctx.strokeRect(barge.x, barge.y - 18, barge.width, 36);

    ctx.fillStyle = "#ffffff";
    ctx.font = "11px Arial";
    ctx.fillText("BARGE " + (index + 1), barge.x + 4, barge.y + 4);

    ctx.beginPath();
    ctx.moveTo(centerX + 55, centerY);
    ctx.lineTo(barge.x, barge.y);
    ctx.strokeStyle = "#ffad7c";
    ctx.lineWidth = 4;
    ctx.setLineDash([8, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
}

function drawTargets() {
    barges.forEach((barge, index) => {
        ctx.beginPath();
        ctx.arc(centerX - 110, barge.y, 25, 0, Math.PI * 2);
        ctx.strokeStyle = "#58ff9a";
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.fillStyle = "#b4ffcf";
        ctx.font = "11px Arial";
        ctx.fillText("DOCK " + (index + 1), centerX - 130, barge.y + 4);
    });
}

function drawHUD() {
    ctx.fillStyle = "#ffffff";
    ctx.font = "14px Arial";

    ctx.fillText("LEVEL 4 - DECAY CORRIDOR", 20, 30);
    ctx.fillText("A/D: ROTATE | SPACE: HAUL", 20, 55);
    ctx.fillText("1 / 2: SELECT LANE", 20, 80);

    ctx.fillStyle = "#ffcf54";
    ctx.fillText("ACTIVE LANE: " + activeLane, 20, 110);
    ctx.fillText("RATCHETS: " + ratchetCount, 20, 135);

    barges.forEach((barge, index) => {
        ctx.fillStyle = "#ffffff";
        ctx.fillText("BARGE " + (index + 1) + ": " + Math.floor(barge.progress) + "%", 20, 180 + index * 35);

        ctx.fillStyle = "#164b61";
        ctx.fillRect(20, 190 + index * 35, 180, 10);

        ctx.fillStyle = index === 0 ? "#58ff9a" : "#c58bff";
        ctx.fillRect(20, 190 + index * 35, 180 * barge.progress / 100, 10);
    });

    ctx.fillStyle = "#ffffff";
    ctx.fillText("SCORE: " + score, 20, 275);
    ctx.fillText("PARTICLE TRAILS: " + particles.length, 20, 300);

    const barX = canvas.width - 220;
    ctx.fillText("TEMPERATURE: " + Math.round(temperature) + "°C", barX, 30);

    ctx.fillStyle = "#173849";
    ctx.fillRect(barX, 42, 180, 12);
    ctx.fillStyle = temperature > 55 ? "#ff553f" : temperature < 15 ? "#54cfff" : "#58ff9a";
    ctx.fillRect(barX, 42, 180 * (temperature - 5) / 70, 12);

    ctx.fillStyle = "#ff9677";
    ctx.fillText("INSTABILITY: " + Math.floor(instability) + "%", barX, 85);
    ctx.fillStyle = "#4b2222";
    ctx.fillRect(barX, 97, 180, 10);
    ctx.fillStyle = "#ff654f";
    ctx.fillRect(barX, 97, 180 * instability / 100, 10);

    if (disruptionTimer > 0 || collisionWarning) {
        ctx.fillStyle = "#ff654f";
        ctx.font = "bold 17px Arial";
        ctx.fillText(collisionWarning || "PARTICLE DISRUPTION!", centerX - 120, 465);
    }
}

function checkObstacleCollision(barge) {
    return obstacles.some(obstacle => {
        const nearestX = Math.max(barge.x, Math.min(obstacle.x, barge.x + barge.width));
        const nearestY = Math.max(barge.y - 18, Math.min(obstacle.y, barge.y + 18));
        return Math.hypot(obstacle.x - nearestX, obstacle.y - nearestY) < obstacle.radius;
    });
}

function updateGame() {
    if (levelComplete) return;

    frame++;
    collisionWarning = "";

    temperature += temperatureDirection * 0.09;

    if (temperature >= 75) {
        temperature = 75;
        temperatureDirection = -1;
    }

    if (temperature <= 5) {
        temperature = 5;
        temperatureDirection = 1;
    }

    const extreme = temperature > 55 || temperature < 15;

    if (extreme) {
        instability = Math.min(100, instability + 0.035);
    } else {
        instability = Math.max(0, instability - 0.025);
    }

    particles.forEach(particle => {
        particle.angle += particle.speed;

        const px = centerX + Math.cos(particle.angle) * particle.radius;
        const py = centerY + Math.sin(particle.angle) * particle.radius;

        const barge = barges[activeLane - 1];

        if (Math.hypot(px - barge.x, py - barge.y) < 24 && frame % 30 === 0) {
            disruptionTimer = 90;
        }
    });

    if (disruptionTimer > 0) disruptionTimer--;

    const thermalFactor = extreme ? 0.35 : 1;
    const alignmentTolerance = instability > 70 ? 0.12 : 0.25;

    if (keys["a"] || keys["arrowleft"]) {
        rotationSpeed = -0.045 * thermalFactor;
    } else if (keys["d"] || keys["arrowright"]) {
        rotationSpeed = 0.045 * thermalFactor;
    } else {
        rotationSpeed *= 0.85;
    }

    rotation += rotationSpeed;

    const difference = Math.atan2(Math.sin(rotation), Math.cos(rotation));
    const aligned = Math.abs(difference) < alignmentTolerance;

    const barge = barges[activeLane - 1];
    barge.blocked = checkObstacleCollision(barge);

    if (barge.blocked) {
        collisionWarning = "CORRIDOR BLOCKED - CHANGE HAUL TIMING";
    }

    if (aligned && keys[" "] && disruptionTimer === 0 && !barge.blocked) {
        if (barge.progress < 100) {
            const haulRate = extreme ? 0.025 : 0.07;
            const nextProgress = Math.min(100, barge.progress + haulRate);
            const nextX = centerX + 180 - nextProgress * 1.2;

            const oldX = barge.x;
            barge.x = nextX;

            if (checkObstacleCollision(barge)) {
                barge.x = oldX;
                barge.blocked = true;
                collisionWarning = "OBSTACLE AHEAD!";
            } else {
                barge.progress = nextProgress;
                score++;
            }
        }
    }

    if (barges.every(item => item.progress >= 100)) {
        levelComplete = true;
    }

    document.getElementById("score").textContent = score;
    document.getElementById("progress").textContent =
        Math.floor(barges.reduce((sum, item) => sum + item.progress, 0) / 2) + "%";
    document.getElementById("temperature").textContent =
        Math.round(temperature) + "°C";
}

function drawCompletion() {
    ctx.fillStyle = "rgba(0, 10, 20, 0.9)";
    ctx.fillRect(230, 170, 440, 150);

    ctx.textAlign = "center";
    ctx.fillStyle = "#58ff9a";
    ctx.font = "bold 25px Arial";
    ctx.fillText("LEVEL 4 COMPLETE!", centerX, 225);

    ctx.fillStyle = "#ffffff";
    ctx.font = "15px Arial";
    ctx.fillText("DECAY CORRIDOR CLEARED", centerX, 260);
    ctx.textAlign = "left";
}

function drawEnvironment() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawBackground();
    drawParticles();
    drawObstacles();
    drawTargets();
    drawCapstan();
    barges.forEach(drawBarge);
    drawHUD();

    if (levelComplete) drawCompletion();
}

function gameLoop() {
    updateGame();
    drawEnvironment();
    requestAnimationFrame(gameLoop);
}

document.addEventListener("keydown", event => {
    const key = event.key.toLowerCase();

    if (["arrowleft", "arrowright", " "].includes(key)) {
        event.preventDefault();
    }

    keys[key] = true;

    if (key === "1" || key === "2") {
        activeLane = Number(key);
    }

    if (["a", "d", "arrowleft", "arrowright"].includes(key) && !keys[key + "_pressed"]) {
        ratchetCount++;
        keys[key + "_pressed"] = true;
    }
});

document.addEventListener("keyup", event => {
    const key = event.key.toLowerCase();
    keys[key] = false;
    keys[key + "_pressed"] = false;
});

drawEnvironment();

document.getElementById("startButton").addEventListener("click", () => {
    if (!gameStarted) {
        gameStarted = true;
        document.getElementById("startOverlay").style.display = "none";
        gameLoop();
    }
});
