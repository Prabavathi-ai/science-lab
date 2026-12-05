const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const TOTAL_LEVELS = 5;
let currentLevel = 1;
let elapsed = 0;
let lastTime = null;

function drawBackground() {
  // wall
  ctx.fillStyle = "#e8f4f8";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // wall tiles
  ctx.strokeStyle = "#cfe3ea";
  ctx.lineWidth = 1;
  for (let x = 0; x <= canvas.width; x += 50) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 380);
    ctx.stroke();
  }
  for (let y = 0; y <= 380; y += 50) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  // shelf
  ctx.fillStyle = "#a1887f";
  ctx.fillRect(40, 110, 220, 12);
  ctx.fillRect(540, 110, 220, 12);

  // table top
  ctx.fillStyle = "#8d6e63";
  ctx.fillRect(0, 380, canvas.width, 25);

  // table body
  ctx.fillStyle = "#6d4c41";
  ctx.fillRect(0, 405, canvas.width, 95);
}

function update(dt) {
  elapsed += dt;
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawBackground();

  ctx.fillStyle = "#333";
  ctx.textAlign = "center";

  ctx.font = "28px Arial";
  ctx.fillText("Science Lab", canvas.width / 2, 40);

  ctx.font = "18px Arial";
  ctx.fillText("Level " + currentLevel + " / " + TOTAL_LEVELS, canvas.width / 2, 70);
}

function gameLoop(timestamp) {
  if (lastTime === null) lastTime = timestamp;
  const dt = Math.min((timestamp - lastTime) / 1000, 0.1);
  lastTime = timestamp;

  update(dt);
  draw();

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);