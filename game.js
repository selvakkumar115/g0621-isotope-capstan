
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const centerX = canvas.width / 2;
const centerY = canvas.height / 2;

let rotation = 0;
let rotationSpeed = 0;
let ratchetCount = 0;
let score = 0;
let gameStarted = false;
let levelComplete = false;
let activeLane = 1;
let temperature = 25;
let temperatureDirection = 1;
let thermalTimer = 0;

const keys = {};

const barges = [
    { x: centerX + 180, y: centerY - 100, progress: 0, width: 65 },
    { x: centerX + 180, y: centerY + 100, progress: 0, width: 65 }
];

function drawBackground() {
    ctx.fillStyle = "#07131d";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.beginPath();
    ctx.arc(centerX, centerY, 210, 0, Math.PI * 2);
    ctx.strokeStyle = "#164b61";
    ctx.lineWidth = 18;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(centerX, centerY, 175, 0, Math.PI * 2);
    ctx.strokeStyle = "#167c91";
    ctx.lineWidth = 4;
    ctx.stroke();

    for (let i = 0; i < 24; i++) {
        const angle = Math.PI * 2 / 24 * i;
        ctx.beginPath();
        ctx.moveTo(centerX + Math.cos(angle) * 190, centerY + Math.sin(angle) * 190);
        ctx.lineTo(centerX + Math.cos(angle) * 205, centerY + Math.sin(angle) * 205);
        ctx.strokeStyle = "#48d9e8";
        ctx.lineWidth = 3;
        ctx.stroke();
    }
}

function drawCapstan() {
    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate(rotation);

    ctx.beginPath();
    ctx.arc(0, 0, 65, 0, Math.PI * 2);
    ctx.fillStyle = "#263e50";
    ctx.fill();
    ctx.strokeStyle = "#64eaff";
    ctx.lineWidth = 5;
    ctx.stroke();

    for (let i = 0; i < 8; i++) {
        const angle = Math.PI * 2 / 8 * i;
        ctx.beginPath();
        ctx.moveTo(Math.cos(angle) * 15, Math.sin(angle) * 15);
        ctx.lineTo(Math.cos(angle) * 55, Math.sin(angle) * 55);
        ctx.strokeStyle = "#a3f3ff";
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
    ctx.fillStyle = index === 0 ? "#d48a35" : "#9d6bd6";
    ctx.fillRect(barge.x, barge.y - 18, barge.width, 36);

    ctx.strokeStyle = "#ffe0a0";
    ctx.lineWidth = 2;
    ctx.strokeRect(barge.x, barge.y - 18, barge.width, 36);

    ctx.fillStyle = "#fff";
    ctx.font = "11px Arial";
    ctx.fillText("BARGE " + (index + 1), barge.x + 4, barge.y + 4);

    ctx.beginPath();
    ctx.moveTo(centerX + 55, centerY);
    ctx.lineTo(barge.x, barge.y);
    ctx.strokeStyle = "#58ff9a";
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

function drawTemperature() {
    const barX = canvas.width - 220;
    const barY = 35;
    const barWidth = 180;

    ctx.fillStyle = "#ffffff";
    ctx.font = "14px Arial";
    ctx.fillText("THERMAL CONTROL", barX, barY - 10);

    ctx.fillStyle = "#163849";
    ctx.fillRect(barX, barY, barWidth, 12);

    const ratio = (temperature - 10) / 60;
    ctx.fillStyle = temperature > 50 ? "#ff654f" : temperature < 20 ? "#55cfff" : "#58ff9a";
    ctx.fillRect(barX, barY, barWidth * ratio, 12);

    ctx.fillStyle = "#ffffff";
    ctx.fillText("TEMPERATURE: " + Math.round(temperature) + "°C", barX, barY + 35);
}

function drawHUD() {
    ctx.font = "14px Arial";
    ctx.fillStyle = "#a3eaff";
    ctx.fillText("LEVEL 2 - THERMAL SYSTEM", 20, 30);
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
}

function updateGame() {
    if (levelComplete) return;

    // Cycle temperature between 10°C and 70°C.
    thermalTimer++;
    temperature += temperatureDirection * 0.035;

    if (temperature >= 70) {
        temperature = 70;
        temperatureDirection = -1;
    }

    if (temperature <= 10) {
        temperature = 10;
        temperatureDirection = 1;
    }

    // Extreme temperatures make capstan rotation slower.
    const thermalFactor = temperature > 50 || temperature < 20 ? 0.55 : 1;

    if (keys["a"] || keys["arrowleft"]) {
        rotationSpeed = -0.045 * thermalFactor;
    } else if (keys["d"] || keys["arrowright"]) {
        rotationSpeed = 0.045 * thermalFactor;
    } else {
        rotationSpeed *= 0.85;
    }

    rotation += rotationSpeed;

    const difference = Math.atan2(Math.sin(rotation), Math.cos(rotation));
    const aligned = Math.abs(difference) < 0.25;

    if (aligned && keys[" "] && activeLane >= 1) {
        const barge = barges[activeLane - 1];

        if (barge.progress < 100) {
            const haulRate = temperature > 50 || temperature < 20 ? 0.035 : 0.07;
            barge.progress = Math.min(100, barge.progress + haulRate);
            barge.x = centerX + 180 - barge.progress * 1.2;
            score++;
        }
    }

    if (barges.every(barge => barge.progress >= 100)) {
        levelComplete = true;
    }

    document.getElementById("score").textContent = score;
    document.getElementById("progress").textContent =
        Math.floor(barges.reduce((sum, barge) => sum + barge.progress, 0) / 2) + "%";

    document.getElementById("temperature").textContent =
        Math.round(temperature) + "°C";
}

function drawCompletion() {
    ctx.fillStyle = "rgba(0, 10, 20, 0.88)";
    ctx.fillRect(230, 170, 440, 150);

    ctx.textAlign = "center";
    ctx.fillStyle = "#58ff9a";
    ctx.font = "bold 25px Arial";
    ctx.fillText("LEVEL 2 COMPLETE!", centerX, 225);

    ctx.fillStyle = "#ffffff";
    ctx.font = "15px Arial";
    ctx.fillText("BOTH BARGES SUCCESSFULLY HAULED", centerX, 260);
    ctx.textAlign = "left";
}

function drawEnvironment() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawBackground();
    drawTargets();
    drawCapstan();

    barges.forEach(drawBarge);
    drawTemperature();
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
