const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const TOTAL_LEVELS = 5;
let currentLevel = 1;
let elapsed = 0;
let lastTime = null;

function update(dt) {
  elapsed += dt;
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#333";
  ctx.textAlign = "center";

  ctx.font = "28px Arial";
  ctx.fillText("Science Lab", canvas.width / 2, 220);

  ctx.font = "18px Arial";
  ctx.fillText("Level " + currentLevel + " / " + TOTAL_LEVELS, canvas.width / 2, 260);
  ctx.fillText("Running: " + elapsed.toFixed(1) + "s", canvas.width / 2, 290);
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