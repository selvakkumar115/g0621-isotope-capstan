const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const centerX = canvas.width / 2;
const centerY = canvas.height / 2;

let animationId;
let rotation = 0;
let rotationSpeed = 0;
let ratchetCount = 0;
let chainAligned = false;

const keys = {};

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
        const angle = (Math.PI * 2 / 24) * i;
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

    const angleDifference = Math.atan2(Math.sin(rotation), Math.cos(rotation));
    chainAligned = Math.abs(angleDifference) < 0.25;

    ctx.beginPath();
    ctx.moveTo(centerX + 55, centerY);
    ctx.lineTo(anchorX, anchorY);

    ctx.strokeStyle = chainAligned ? "#58ff9a" : "#d69a42";
    ctx.lineWidth = 5;
    ctx.setLineDash([9, 5]);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = chainAligned ? "#58ff9a" : "#d69a42";
    ctx.beginPath();
    ctx.arc(anchorX, anchorY, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = "13px Arial";
    ctx.fillText("ANCHOR", anchorX - 27, anchorY - 18);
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
    ctx.fillRect(centerX + 125, centerY - 20, 75, 40);

    ctx.strokeStyle = "#ffe0a0";
    ctx.lineWidth = 3;
    ctx.strokeRect(centerX + 125, centerY - 20, 75, 40);

    ctx.fillStyle = "#fff0cf";
    ctx.font = "12px Arial";
    ctx.fillText("BARGE", centerX + 137, centerY + 5);
}

function drawInstructions() {
    ctx.fillStyle = "#a3eaff";
    ctx.font = "14px Arial";
    ctx.fillText("A / LEFT ARROW : ROTATE LEFT", 20, 30);
    ctx.fillText("D / RIGHT ARROW : ROTATE RIGHT", 20, 52);
    ctx.fillStyle = "#ffcf54";
    ctx.fillText("RATCHETS: " + ratchetCount, 20, 80);

    ctx.fillStyle = chainAligned ? "#58ff9a" : "#ffbd59";
    ctx.fillText(
        chainAligned ? "CHAIN ALIGNED - READY TO HAUL" : "ALIGN THE CHAIN WITH THE ANCHOR",
        20, 110
    );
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