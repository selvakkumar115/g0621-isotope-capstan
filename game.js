const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const centerX = canvas.width / 2;
const centerY = canvas.height / 2;

let animationId;

function drawBackground() {
    ctx.fillStyle = "#07131d";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Outer containment ring
    ctx.beginPath();
    ctx.arc(centerX, centerY, 210, 0, Math.PI * 2);
    ctx.strokeStyle = "#164b61";
    ctx.lineWidth = 18;
    ctx.stroke();

    // Inner containment ring
    ctx.beginPath();
    ctx.arc(centerX, centerY, 175, 0, Math.PI * 2);
    ctx.strokeStyle = "#167c91";
    ctx.lineWidth = 4;
    ctx.stroke();

    // Ring markings
    for (let i = 0; i < 24; i++) {
        const angle = (Math.PI * 2 / 24) * i;
        const x1 = centerX + Math.cos(angle) * 190;
        const y1 = centerY + Math.sin(angle) * 190;
        const x2 = centerX + Math.cos(angle) * 205;
        const y2 = centerY + Math.sin(angle) * 205;

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.strokeStyle = "#48d9e8";
        ctx.lineWidth = 3;
        ctx.stroke();
    }
}

function drawCapstan() {
    ctx.save();
    ctx.translate(centerX, centerY);

    ctx.beginPath();
    ctx.arc(0, 0, 65, 0, Math.PI * 2);
    ctx.fillStyle = "#263e50";
    ctx.fill();
    ctx.strokeStyle = "#64eaff";
    ctx.lineWidth = 5;
    ctx.stroke();

    for (let i = 0; i < 8; i++) {
        const angle = (Math.PI * 2 / 8) * i;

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

function drawEnvironment() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawBackground();
    drawCapstan();
    drawBarge();
}

function gameLoop() {
    drawEnvironment();
    animationId = requestAnimationFrame(gameLoop);
}

drawEnvironment();

document.getElementById("startButton").addEventListener("click", () => {
    document.getElementById("startOverlay").style.display = "none";

    if (!animationId) {
        gameLoop();
    }
});