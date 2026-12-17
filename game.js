const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const centerX = canvas.width / 2;
const centerY = canvas.height / 2;

let animationId;
let rotation = 0;
let rotationSpeed = 0;
let ratchetCount = 0;
let chainAligned = false;
let bargeProgress = 0;
let score = 0;
let gameStarted = false;
let levelComplete = false;

const keys = {};

const barge = {
    x: centerX + 180,
    y: centerY,
    width: 75,
    height: 40
};

const target = {
    x: centerX - 110,
    y: centerY,
    radius: 30
};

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

function drawTarget() {
    ctx.beginPath();
    ctx.arc(target.x, target.y, target.radius, 0, Math.PI * 2);
    ctx.fillStyle = "#173c46";
    ctx.fill();
    ctx.strokeStyle = "#58ff9a";
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = "#b4ffcf";
    ctx.font = "12px Arial";
    ctx.fillText("DOCK", target.x - 15, target.y + 4);
}

function drawChain() {
    ctx.beginPath();
    ctx.moveTo(centerX + 55, centerY);
    ctx.lineTo(barge.x, barge.y);
    ctx.strokeStyle = chainAligned ? "#58ff9a" : "#d69a42";
    ctx.lineWidth = 5;
    ctx.setLineDash([9, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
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

function drawBarge() {
    ctx.fillStyle = "#d48a35";
    ctx.fillRect(barge.x, barge.y - 20, barge.width, barge.height);

    ctx.strokeStyle = "#ffe0a0";
    ctx.lineWidth = 3;
    ctx.strokeRect(barge.x, barge.y - 20, barge.width, barge.height);

    ctx.fillStyle = "#fff0cf";
    ctx.font = "12px Arial";
    ctx.fillText("BARGE", barge.x + 12, barge.y + 5);
}

function drawHUD() {
    ctx.font = "14px Arial";
    ctx.fillStyle = "#a3eaff";
    ctx.fillText("LEVEL 1 - BASIC CALIBRATION", 20, 30);
    ctx.fillText("A / D OR ARROWS: ROTATE", 20, 55);
    ctx.fillText("SPACE: HAUL BARGE", 20, 80);

    ctx.fillStyle = "#ffcf54";
    ctx.fillText("RATCHETS: " + ratchetCount, 20, 110);

    ctx.fillStyle = chainAligned ? "#58ff9a" : "#ffbd59";
    ctx.fillText(chainAligned ? "CHAIN ALIGNED" : "ALIGN THE CAPSTAN", 20, 140);

    ctx.fillStyle = "#ffffff";
    ctx.fillText("PROGRESS: " + Math.floor(bargeProgress) + "%", 20, 170);

    ctx.fillStyle = "#164b61";
    ctx.fillRect(20, 180, 200, 12);

    ctx.fillStyle = "#58ff9a";
    ctx.fillRect(20, 180, 200 * bargeProgress / 100, 12);

    ctx.fillStyle = "#ffffff";
    ctx.fillText("SCORE: " + score, 20, 220);
}

function updateGame() {
    if (levelComplete) return;

    if (keys["a"] || keys["arrowleft"]) {
        rotationSpeed = -0.045;
    } else if (keys["d"] || keys["arrowright"]) {
        rotationSpeed = 0.045;
    } else {
        rotationSpeed *= 0.85;
    }

    rotation += rotationSpeed;

    const difference = Math.atan2(Math.sin(rotation), Math.cos(rotation));
    chainAligned = Math.abs(difference) < 0.25;

    if (chainAligned && keys[" "]) {
        const previousProgress = bargeProgress;
        bargeProgress = Math.min(100, bargeProgress + 0.08);

        if (bargeProgress > previousProgress) {
            score++;
        }

        barge.x = centerX + 180 - bargeProgress * 1.2;
    }

    if (bargeProgress >= 100) {
        levelComplete = true;
    }

    document.getElementById("score").textContent = score;
    document.getElementById("progress").textContent = Math.floor(bargeProgress) + "%";
}

function drawCompletion() {
    ctx.fillStyle = "rgba(0, 10, 20, 0.85)";
    ctx.fillRect(250, 170, 400, 150);

    ctx.textAlign = "center";
    ctx.fillStyle = "#58ff9a";
    ctx.font = "bold 25px Arial";
    ctx.fillText("LEVEL 1 COMPLETE!", centerX, 225);

    ctx.fillStyle = "#ffffff";
    ctx.font = "16px Arial";
    ctx.fillText("BARGE SUCCESSFULLY HAULED", centerX, 260);
    ctx.textAlign = "left";
}

function drawEnvironment() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawBackground();
    drawTarget();
    drawChain();
    drawCapstan();
    drawBarge();
    drawHUD();

    if (levelComplete) {
        drawCompletion();
    }
}

function gameLoop() {
    updateGame();
    drawEnvironment();
    animationId = requestAnimationFrame(gameLoop);
}

document.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();

    if (["arrowleft", "arrowright", " "].includes(key)) {
        event.preventDefault();
    }

    keys[key] = true;

    if (["a", "d", "arrowleft", "arrowright"].includes(key) && !keys[key + "_pressed"]) {
        ratchetCount++;
        keys[key + "_pressed"] = true;
    }
});

document.addEventListener("keyup", (event) => {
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