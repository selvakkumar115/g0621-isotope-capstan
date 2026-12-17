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

const keys = {};

const barge = {
    x: centerX + 180,
    y: centerY,
    width: 75,
    height: 40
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

function drawChain() {
    const anchorX = centerX + 160;
    const anchorY = centerY;

    const difference = Math.atan2(Math.sin(rotation), Math.cos(rotation));
    chainAligned = Math.abs(difference) < 0.25;

    ctx.beginPath();
    ctx.moveTo(centerX + 55, centerY);
    ctx.lineTo(barge.x, barge.y);

    ctx.strokeStyle = chainAligned ? "#58ff9a" : "#d69a42";
    ctx.lineWidth = 5;
    ctx.setLineDash([9, 5]);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = "#58ff9a";
    ctx.beginPath();
    ctx.arc(anchorX, anchorY, 8, 0, Math.PI * 2);
    ctx.fill();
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

function drawInstructions() {
    ctx.font = "14px Arial";
    ctx.fillStyle = "#a3eaff";
    ctx.fillText("A / LEFT ARROW : ROTATE LEFT", 20, 30);
    ctx.fillText("D / RIGHT ARROW : ROTATE RIGHT", 20, 52);

    ctx.fillStyle = "#ffcf54";
    ctx.fillText("RATCHETS: " + ratchetCount, 20, 80);

    ctx.fillStyle = chainAligned ? "#58ff9a" : "#ffbd59";
    ctx.fillText(
        chainAligned ? "CHAIN ALIGNED - HOLD SPACE TO HAUL" : "ALIGN THE CAPSTAN FIRST",
        20, 110
    );

    ctx.fillStyle = "#ffffff";
    ctx.fillText("HAULING: " + Math.floor(bargeProgress) + "%", 20, 140);

    ctx.fillStyle = "#164b61";
    ctx.fillRect(20, 150, 200, 12);

    ctx.fillStyle = "#58ff9a";
    ctx.fillRect(20, 150, 200 * bargeProgress / 100, 12);
}

function updateGame() {
    if (keys["a"] || keys["arrowleft"]) {
        rotationSpeed = -0.045;
    } else if (keys["d"] || keys["arrowright"]) {
        rotationSpeed = 0.045;
    } else {
        rotationSpeed *= 0.85;
    }

    rotation += rotationSpeed;

    if (chainAligned && keys[" "]) {
        bargeProgress = Math.min(100, bargeProgress + 0.08);
        barge.x = centerX + 180 - bargeProgress * 1.2;
    }

    const progressElement = document.getElementById("progress");
    if (progressElement) {
        progressElement.textContent = Math.floor(bargeProgress) + "%";
    }
}

function drawEnvironment() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawBackground();
    drawChain();
    drawCapstan();
    drawBarge();
    drawInstructions();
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
    document.getElementById("startOverlay").style.display = "none";

    if (!animationId) {
        gameLoop();
    }
});