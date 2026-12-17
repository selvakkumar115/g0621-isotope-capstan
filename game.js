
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
    { x: centerX + 180, y: centerY - 130, progress: 0, width: 65, blocked: false },
    { x: centerX + 180, y: centerY, progress: 0, width: 65, blocked: false },
    { x: centerX + 180, y: centerY + 130, progress: 0, width: 65, blocked: false }
];

const obstacles = [
    { x: centerX + 80, y: centerY - 130, radius: 18 },
    { x: centerX - 10, y: centerY - 130, radius: 15 },
    { x: centerX + 80, y: centerY, radius: 18 },
    { x: centerX - 10, y: centerY, radius: 15 },
    { x: centerX + 80, y: centerY + 130, radius: 18 },
    { x: centerX - 10, y: centerY + 130, radius: 15 }
];

const particles = [];

for (let i = 0; i < 12; i++) {
    particles.push({
        angle: Math.random() * Math.PI * 2,
        radius: 115 + Math.random() * 65,
        speed: 0.009 + Math.random() * 0.012,
        size: 4 + Math.random() * 3
    });
}

function drawBackground() {
    ctx.fillStyle = "#07131d";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.beginPath();
    ctx.arc(centerX, centerY, 210, 0, Math.PI * 2);
    ctx.strokeStyle = "#9b493d";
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
        ctx.arc(x, y, particle.size + 6, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255, 90, 60, 0.15)";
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
    const colors = ["#d48a35", "#9d6bd6", "#35a9c9"];

    ctx.fillStyle = barge.blocked ? "#ff4c42" : colors[index];
    ctx.fillRect(barge.x, barge.y - 16, barge.width, 32);

    ctx.strokeStyle = "#ffe0a0";
    ctx.lineWidth = 2;
    ctx.strokeRect(barge.x, barge.y - 16, barge.width, 32);

    ctx.fillStyle = "#ffffff";
    ctx.font = "10px Arial";
    ctx.fillText("BARGE " + (index + 1), barge.x + 3, barge.y + 4);

    ctx.beginPath();
    ctx.moveTo(centerX + 55, centerY);
    ctx.lineTo(barge.x, barge.y);
    ctx.strokeStyle = index + 1 === activeLane ? "#58ff9a" : "#ffad7c";
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
}

function drawTargets() {
    barges.forEach((barge, index) => {
        ctx.beginPath();
        ctx.arc(centerX - 110, barge.y, 23, 0, Math.PI * 2);
        ctx.strokeStyle = "#58ff9a";
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.fillStyle = "#b4ffcf";
        ctx.font = "10px Arial";
        ctx.fillText("DOCK " + (index + 1), centerX - 135, barge.y + 4);
    });
}

function drawHUD() {
    ctx.fillStyle = "#ffffff";
    ctx.font = "14px Arial";

    ctx.fillText("LEVEL 5 - CYCLotron MASTERY", 20, 30);
    ctx.fillText("A/D: ROTATE | SPACE: HAUL", 20, 55);
    ctx.fillText("1 / 2 / 3: SELECT LANE", 20, 80);

    ctx.fillStyle = "#ffcf54";
    ctx.fillText("ACTIVE LANE: " + activeLane, 20, 110);
    ctx.fillText("RATCHETS: " + ratchetCount, 20, 135);

    barges.forEach((barge, index) => {
        const y = 175 + index * 42;

        ctx.fillStyle = "#ffffff";
        ctx.fillText("BARGE " + (index + 1) + ": " + Math.floor(barge.progress) + "%", 20, y);

        ctx.fillStyle = "#164b61";
        ctx.fillRect(20, y + 8, 180, 9);

        ctx.fillStyle = ["#58ff9a", "#c58bff", "#45c8e8"][index];
        ctx.fillRect(20, y + 8, 180 * barge.progress / 100, 9);
    });

    ctx.fillStyle = "#ffffff";
    ctx.fillText("SCORE: " + score, 20, 320);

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
        ctx.font = "bold 16px Arial";
        ctx.fillText(collisionWarning || "PARTICLE DISRUPTION!", centerX - 120, 465);
    }
}

function checkObstacleCollision(barge) {
    return obstacles.some(obstacle => {
        const nearestX = Math.max(barge.x, Math.min(obstacle.x, barge.x + barge.width));
        const nearestY = Math.max(barge.y - 16, Math.min(obstacle.y, barge.y + 16));
        return Math.hypot(obstacle.x - nearestX, obstacle.y - nearestY) < obstacle.radius;
    });
}

function updateGame() {
    if (levelComplete) return;

    frame++;

    temperature += temperatureDirection * 0.12;

    if (temperature >= 80) {
        temperature = 80;
        temperatureDirection = -1;
    }

    if (temperature <= 5) {
        temperature = 5;
        temperatureDirection = 1;
    }

    const extreme = temperature > 55 || temperature < 15;

    if (extreme) {
        instability = Math.min(100, instability + 0.05);
    } else {
        instability = Math.max(0, instability - 0.025);
    }

    particles.forEach(particle => {
        particle.angle += particle.speed;

        const px = centerX + Math.cos(particle.angle) * particle.radius;
        const py = centerY + Math.sin(particle.angle) * particle.radius;
        const barge = barges[activeLane - 1];

        if (Math.hypot(px - barge.x, py - barge.y) < 25 && frame % 25 === 0) {
            disruptionTimer = 100;
        }
    });

    if (disruptionTimer > 0) disruptionTimer--;

    const thermalFactor = extreme ? 0.3 : 1;
    const alignmentTolerance = instability > 70 ? 0.1 : 0.23;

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
    collisionWarning = barge.blocked ? "OBSTACLE AHEAD!" : "";

    if (aligned && keys[" "] && disruptionTimer === 0 && !barge.blocked) {
        if (barge.progress < 100) {
            const haulRate = extreme ? 0.02 : 0.06;
            const nextProgress = Math.min(100, barge.progress + haulRate);
            const nextX = centerX + 180 - nextProgress * 1.2;
            const previousX = barge.x;

            barge.x = nextX;

            if (checkObstacleCollision(barge)) {
                barge.x = previousX;
                barge.blocked = true;
                collisionWarning = "OBSTACLE AHEAD - WAIT!";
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
        Math.floor(barges.reduce((sum, item) => sum + item.progress, 0) / barges.length) + "%";
    document.getElementById("temperature").textContent =
        Math.round(temperature) + "°C";
}

function drawCompletion() {
    ctx.fillStyle = "rgba(0, 10, 20, 0.9)";
    ctx.fillRect(210, 165, 480, 170);

    ctx.textAlign = "center";
    ctx.fillStyle = "#58ff9a";
    ctx.font = "bold 27px Arial";
    ctx.fillText("CYCLotron MASTER!", centerX, 220);

    ctx.fillStyle = "#ffffff";
    ctx.font = "16px Arial";
    ctx.fillText("ALL THREE BARGES SUCCESSFULLY HAULED", centerX, 260);
    ctx.fillText("FINAL ARENA CLEARED!", centerX, 290);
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

    if (["1", "2", "3"].includes(key)) {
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
