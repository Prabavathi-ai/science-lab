const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// ella materials oda color
const MATERIALS = {
  "Water": "#4fc3f7",
  "Salt": "#eeeeee",
  "Soap": "#f8bbd0",
  "Glitter": "#ffd700",
  "Blue Dye": "#1e40af",
  "Red Dye": "#e53935",
  "Yellow Dye": "#fdd835"
};

// 5 levels
const LEVELS = [
  { materials: ["Water", "Salt", "Blue Dye"] },
  { materials: ["Water", "Salt", "Blue Dye", "Water", "Soap"] },
  { materials: ["Red Dye", "Yellow Dye", "Water"] },
  { materials: ["Blue Dye", "Yellow Dye", "Blue Dye", "Red Dye"] },
  { materials: ["Water", "Soap", "Red Dye", "Glitter"] }
];

const TOTAL_LEVELS = LEVELS.length;
let currentLevel = 1;
let flasks = [];
let elapsed = 0;
let lastTime = null;

const mouse = { x: 0, y: 0 };
let selectedFlask = null;

function loadLevel(level) {
  const names = LEVELS[level - 1].materials;
  const gap = canvas.width / (names.length + 1);

  flasks = names.map((name, i) => ({
    name: name,
    color: MATERIALS[name],
    x: gap * (i + 1),
    y: 380
  }));
  selectedFlask = null;
}

// canvas-kulla mouse position
function updateMouse(event) {
  const rect = canvas.getBoundingClientRect();
  mouse.x = (event.clientX - rect.left - canvas.clientLeft);
  mouse.y = (event.clientY - rect.top - canvas.clientTop);
}

// mouse keezha endha flask iruku
function getFlaskAt(x, y) {
  return flasks.find(f =>
    x >= f.x - 38 && x <= f.x + 38 &&
    y >= f.y - 90 && y <= f.y
  ) || null;
}

canvas.addEventListener("mousemove", (event) => {
  updateMouse(event);
  canvas.style.cursor = getFlaskAt(mouse.x, mouse.y) ? "pointer" : "default";
});

canvas.addEventListener("mousedown", (event) => {
  updateMouse(event);
  selectedFlask = getFlaskAt(mouse.x, mouse.y);
});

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

  // table
  ctx.fillStyle = "#8d6e63";
  ctx.fillRect(0, 380, canvas.width, 25);
  ctx.fillStyle = "#6d4c41";
  ctx.fillRect(0, 405, canvas.width, 95);
}

function flaskPath(x, y) {
  ctx.beginPath();
  ctx.moveTo(x - 12, y - 90);
  ctx.lineTo(x - 12, y - 60);
  ctx.lineTo(x - 38, y);
  ctx.lineTo(x + 38, y);
  ctx.lineTo(x + 12, y - 60);
  ctx.lineTo(x + 12, y - 90);
  ctx.closePath();
}

function drawFlask(flask) {
  const { name, color, x, y } = flask;

  ctx.save();
  flaskPath(x, y);
  ctx.clip();
  ctx.fillStyle = color;
  ctx.fillRect(x - 40, y - 45, 80, 45);
  ctx.restore();

  // outline color: selected / hover / normal
  let outline = "#455a64";
  if (flask === getFlaskAt(mouse.x, mouse.y)) outline = "#ff9800";
  if (flask === selectedFlask) outline = "#00c853";

  flaskPath(x, y);
  ctx.strokeStyle = outline;
  ctx.lineWidth = outline === "#455a64" ? 3 : 5;
  ctx.stroke();

  ctx.fillStyle = "white";
  ctx.font = "16px Arial";
  ctx.textAlign = "center";
  ctx.fillText(name, x, y + 50);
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

  flasks.forEach(drawFlask);
}

function gameLoop(timestamp) {
  if (lastTime === null) lastTime = timestamp;
  const dt = Math.min((timestamp - lastTime) / 1000, 0.1);
  lastTime = timestamp;

  update(dt);
  draw();

  requestAnimationFrame(gameLoop);
}

loadLevel(currentLevel);
requestAnimationFrame(gameLoop);