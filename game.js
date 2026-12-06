const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const MATERIALS = {
  "Water": "#4fc3f7",
  "Salt": "#eeeeee",
  "Soap": "#f8bbd0",
  "Glitter": "#ffd700",
  "Blue Dye": "#1e40af",
  "Red Dye": "#e53935",
  "Yellow Dye": "#fdd835",
  "Salt Water": "#b3e5fc",
  "Blue Solution": "#2979ff",
  "Foam": "#e1f5fe",
  "Orange": "#fb8c00",
  "Orange Juice Colour": "#ffb74d",
  "Green": "#43a047",
  "Purple": "#8e24aa",
  "Pink Foam": "#f48fb1",
  "Magic Foam": "#ce93d8"
};

// [material 1, material 2, result]
const RECIPES = [
  ["Water", "Salt", "Salt Water"],
  ["Salt Water", "Blue Dye", "Blue Solution"],
  ["Water", "Soap", "Foam"],
  ["Red Dye", "Yellow Dye", "Orange"],
  ["Orange", "Water", "Orange Juice Colour"],
  ["Blue Dye", "Yellow Dye", "Green"],
  ["Blue Dye", "Red Dye", "Purple"],
  ["Foam", "Red Dye", "Pink Foam"],
  ["Pink Foam", "Glitter", "Magic Foam"]
];

// 5 levels
const LEVELS = [
  {
    materials: ["Water", "Salt", "Blue Dye"],
    targets: ["Blue Solution"],
    timeLimit: 60,
    steps: [
      { text: "1. Water + Salt", makes: ["Salt Water", "Blue Solution"] },
      { text: "2. + Blue Dye", makes: ["Blue Solution"] }
    ],
    obstacles: [
      { x: 285, y: 260, w: 30, h: 85 },
      { x: 485, y: 260, w: 30, h: 85 }
    ]
  },
  {
    materials: ["Water", "Salt", "Blue Dye", "Water", "Soap"],
    targets: ["Blue Solution", "Foam"],
    timeLimit: 75,
    precision: 18, // max distance from the dashed flask
    hazards: [{ x: 100, y: 270, r: 16, speed: 170 }],
    hint: "Blue Solution: Water+Salt+Blue Dye  |  Foam: Water+Soap"
  },
  {
    materials: ["Red Dye", "Yellow Dye", "Water"],
    targets: ["Orange Juice Colour"],
    timeLimit: 60,
    steps: [
      { text: "1. Red + Yellow", makes: ["Orange", "Orange Juice Colour"] },
      { text: "2. + Water", makes: ["Orange Juice Colour"] }
    ],
    hazards: [
      { x: 100, y: 270, r: 15, speed: 190 },
      { x: 700, y: 195, r: 15, speed: -150 }
    ]
  },
  {
    materials: ["Blue Dye", "Yellow Dye", "Blue Dye", "Red Dye"],
    targets: ["Green", "Purple"],
    timeLimit: 45,
    hazards: [
      { x: 100, y: 270, r: 15, speed: 260 },
      { x: 700, y: 270, r: 15, speed: -230 }
    ],
    hint: "Green: Blue+Yellow  |  Purple: Blue+Red"
  },
  {
    materials: ["Water", "Soap", "Red Dye", "Glitter"],
    targets: ["Magic Foam"],
    timeLimit: 60,
    precision: 14,
    steps: [
      { text: "1. Water + Soap", makes: ["Foam", "Pink Foam", "Magic Foam"] },
      { text: "2. + Red Dye", makes: ["Pink Foam", "Magic Foam"] },
      { text: "3. + Glitter", makes: ["Magic Foam"] }
    ],
    obstacles: [
      { x: 250, y: 200, w: 30, h: 70 },
      { x: 520, y: 200, w: 30, h: 70 }
    ],
    hazards: [{ x: 700, y: 275, r: 14, speed: -210 }]
  }
];

const TOTAL_LEVELS = LEVELS.length;
const MAX_LIVES = 3;
let currentLevel = 1;
let flasks = [];
let zones = [];
let obstacles = [];
let hazards = [];
let bubbles = [];
let score = 0;
let levelStartScore = 0; // score when the level started
let lives = MAX_LIVES;
let timeLeft = 0;
let lastTime = null;
let gameState = "start"; // "start", "playing", "won", "lost"
let loseReason = "";

const mouse = { x: 0, y: 0 };
let selectedFlask = null;
let draggedFlask = null;
let touchingFlask = null;
const dragOffset = { x: 0, y: 0 };

const message = { text: "", color: "#333", time: 0 };

function showMessage(text, color) {
  message.text = text;
  message.color = color;
  message.time = 2;
}

function addScore(points) {
  score = Math.max(0, score + points);
}

function penalty(text) {
  showMessage(text, "#d50000");
  addScore(-20);
  lives = Math.max(0, lives - 1);
}

function loadLevel(level) {
  const data = LEVELS[level - 1];
  const gap = canvas.width / (data.materials.length + 1);

  flasks = data.materials.map((name, i) => ({
    name: name,
    color: MATERIALS[name],
    x: gap * (i + 1),
    y: 380,
    homeX: gap * (i + 1),
    homeY: 380,
    shake: 0
  }));

  const zoneGap = canvas.width / (data.targets.length + 1);
  zones = data.targets.map((target, i) => ({
    target: target,
    x: zoneGap * (i + 1),
    y: 250,
    filled: false
  }));

  obstacles = data.obstacles || [];
  hazards = (data.hazards || []).map(h => ({ ...h })); // copy, so restart resets them
  timeLeft = data.timeLimit;
  lives = MAX_LIVES;
  gameState = "playing";
  loseReason = "";

  releaseDrag();
  message.time = 0;
  bubbles = [];
}

function updateMouse(event) {
  const rect = canvas.getBoundingClientRect();
  mouse.x = event.clientX - rect.left - canvas.clientLeft;
  mouse.y = event.clientY - rect.top - canvas.clientTop;
}

function getFlaskAt(x, y) {
  return flasks.find(f =>
    x >= f.x - 38 && x <= f.x + 38 &&
    y >= f.y - 90 && y <= f.y
  ) || null;
}

function isColliding(a, b) {
  return Math.abs(a.x - b.x) < 60 && Math.abs(a.y - b.y) < 70;
}

function hitsObstacle(x, y) {
  return obstacles.some(o =>
    x + 30 > o.x && x - 30 < o.x + o.w &&
    y > o.y && y - 90 < o.y + o.h
  );
}

// does a hazard touch the flask
function hitsHazard(x, y) {
  return hazards.some(h => {
    const nearX = Math.max(x - 30, Math.min(h.x, x + 30));
    const nearY = Math.max(y - 90, Math.min(h.y, y));
    return Math.hypot(h.x - nearX, h.y - nearY) < h.r;
  });
}

function dragCrash(text) {
  penalty(text);
  draggedFlask.shake = 0.4;
  sendHome(draggedFlask);
  releaseDrag();
}

function moveHazards(dt) {
  hazards.forEach(h => {
    h.x += h.speed * dt;
    // bounce at the edges
    if (h.x > canvas.width - h.r || h.x < h.r) {
      h.speed *= -1;
      h.x = Math.max(h.r, Math.min(canvas.width - h.r, h.x));
    }
  });
}

function drawHazards() {
  hazards.forEach(h => {
    ctx.beginPath();
    ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2);
    ctx.fillStyle = "#ff1744";
    ctx.fill();
    ctx.strokeStyle = "#7f0000";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = "white";
    ctx.font = "bold 20px Arial";
    ctx.textAlign = "center";
    ctx.fillText("!", h.x, h.y + 7);
  });
}

function findTouching(flask) {
  return flasks.find(f => f !== flask && isColliding(flask, f)) || null;
}

function findZone(flask) {
  return zones.find(z =>
    !z.filled && Math.abs(flask.x - z.x) < 50 && Math.abs(flask.y - z.y) < 50
  ) || null;
}

function findRecipe(a, b) {
  const recipe = RECIPES.find(([first, second]) =>
    (first === a && second === b) || (first === b && second === a)
  );
  return recipe ? recipe[2] : null;
}

// bubble effect after a successful mix
function addBubbles(x, y, color) {
  for (let i = 0; i < 18; i++) {
    bubbles.push({
      x: x + (Math.random() - 0.5) * 50,
      y: y - 40 - Math.random() * 30,
      r: 3 + Math.random() * 5,
      speed: 40 + Math.random() * 60,
      life: 0.5 + Math.random() * 0.5,
      color: color
    });
  }
}

function updateBubbles(dt) {
  bubbles.forEach(b => {
    b.y -= b.speed * dt;
    b.life -= dt;
  });
  bubbles = bubbles.filter(b => b.life > 0);
}

function drawBubbles() {
  bubbles.forEach(b => {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fillStyle = b.color;
    ctx.fill();
    ctx.strokeStyle = "#455a64";
    ctx.lineWidth = 1;
    ctx.stroke();
  });
}

function mixFlasks(source, target) {
  const result = findRecipe(source.name, target.name);

  if (!result) {
    penalty(source.name + " + " + target.name + " cannot be mixed!");
    source.shake = 0.4;
    target.shake = 0.4;
    return false;
  }

  target.name = result;
  target.color = MATERIALS[result];
  addBubbles(target.x, target.y, target.color);
  flasks = flasks.filter(f => f !== source);
  showMessage("You made " + result + "!", "#007a33");
  addScore(100);
  return true;
}

function deliverFlask(flask, zone) {
  if (flask.name !== zone.target) {
    penalty("This box needs " + zone.target + "!");
    flask.shake = 0.4;
    return false;
  }

  zone.filled = true;
  flasks = flasks.filter(f => f !== flask);
  showMessage(zone.target + " delivered!", "#007a33");
  addScore(300);
  return true;
}

function sendHome(flask) {
  flask.x = flask.homeX;
  flask.y = flask.homeY;
}

function releaseDrag() {
  draggedFlask = null;
  selectedFlask = null;
  touchingFlask = null;
}

function moveDragged(targetX, targetY) {
  const startX = draggedFlask.x;
  const startY = draggedFlask.y;
  const steps = Math.max(1, Math.ceil(Math.hypot(targetX - startX, targetY - startY) / 5));

  for (let i = 1; i <= steps; i++) {
    draggedFlask.x = startX + (targetX - startX) * i / steps;
    draggedFlask.y = startY + (targetY - startY) * i / steps;

    if (hitsObstacle(draggedFlask.x, draggedFlask.y)) {
      dragCrash("You hit a block!");
      return;
    }
    if (hitsHazard(draggedFlask.x, draggedFlask.y)) {
      dragCrash("You touched a hazard!");
      return;
    }
  }
}

// win / lose check
function checkGameEnd() {
  if (zones.every(z => z.filled)) {
    gameState = "won";
    addScore(Math.ceil(timeLeft) * 5); // time bonus
  } else if (lives <= 0) {
    gameState = "lost";
    loseReason = "No lives left!";
  } else if (timeLeft <= 0) {
    gameState = "lost";
    loseReason = "Time is up!";
  }

  if (gameState !== "playing") {
    if (draggedFlask) sendHome(draggedFlask);
    releaseDrag();
    canvas.style.cursor = "default";
  }
}

canvas.addEventListener("mousedown", (event) => {
  if (gameState !== "playing") return;

  updateMouse(event);
  selectedFlask = getFlaskAt(mouse.x, mouse.y);
  draggedFlask = selectedFlask;

  if (draggedFlask) {
    dragOffset.x = mouse.x - draggedFlask.x;
    dragOffset.y = mouse.y - draggedFlask.y;
  }
});

window.addEventListener("mousemove", (event) => {
  updateMouse(event);
  if (gameState !== "playing") return;

  if (draggedFlask) {
    moveDragged(
      Math.max(38, Math.min(canvas.width - 38, mouse.x - dragOffset.x)),
      Math.max(90, Math.min(canvas.height, mouse.y - dragOffset.y))
    );
    canvas.style.cursor = "grabbing";
  } else {
    canvas.style.cursor = getFlaskAt(mouse.x, mouse.y) ? "grab" : "default";
  }
});

window.addEventListener("mouseup", () => {
  if (draggedFlask) {
    const zone = findZone(draggedFlask);
    const target = findTouching(draggedFlask);
    let done = false;

    const limit = LEVELS[currentLevel - 1].precision;
    const offTarget = zone && limit &&
      Math.hypot(draggedFlask.x - zone.x, draggedFlask.y - zone.y) > limit;

    if (offTarget) penalty("Place it exactly on the dashed flask!");
    else if (zone) done = deliverFlask(draggedFlask, zone);
    else if (target) done = mixFlasks(draggedFlask, target);

    if (!done) sendHome(draggedFlask);
  }
  releaseDrag();
});

// screen click
canvas.addEventListener("click", () => {
  if (gameState === "start") {
    gameState = "playing";
  } else if (gameState === "won") {
    if (currentLevel < TOTAL_LEVELS) {
      currentLevel++;
      levelStartScore = score; // keep the score
      loadLevel(currentLevel);
    } else {
      // all levels done, start over
      currentLevel = 1;
      score = 0;
      levelStartScore = 0;
      loadLevel(currentLevel);
      gameState = "start";
    }
  }
});

// restart button
document.getElementById("restartBtn").addEventListener("click", () => {
  score = levelStartScore;
  loadLevel(currentLevel);
});

function drawBackground() {
  ctx.fillStyle = "#e8f4f8";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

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

  ctx.fillStyle = "#a1887f";
  ctx.fillRect(40, 110, 220, 12);
  ctx.fillRect(540, 110, 220, 12);

  ctx.fillStyle = "#8d6e63";
  ctx.fillRect(0, 380, canvas.width, 25);
  ctx.fillStyle = "#6d4c41";
  ctx.fillRect(0, 405, canvas.width, 95);
}

function drawObstacles() {
  obstacles.forEach(o => {
    ctx.fillStyle = "#607d8b";
    ctx.fillRect(o.x, o.y, o.w, o.h);
    ctx.strokeStyle = "#263238";
    ctx.lineWidth = 3;
    ctx.strokeRect(o.x, o.y, o.w, o.h);
  });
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
  const { name, color, y } = flask;
  const x = flask.x + (flask.shake > 0 ? Math.sin(flask.shake * 60) * 6 : 0);

  ctx.save();
  flaskPath(x, y);
  ctx.clip();
  ctx.fillStyle = color;
  ctx.fillRect(x - 40, y - 45, 80, 45);
  ctx.restore();

  let outline = "#455a64";
  if (!draggedFlask && flask === getFlaskAt(mouse.x, mouse.y)) outline = "#ff9800";
  if (flask === selectedFlask) outline = "#00c853";
  if (flask === touchingFlask) outline = "#aa00ff";
  if (flask.shake > 0) outline = "#d50000";

  flaskPath(x, y);
  ctx.strokeStyle = outline;
  ctx.lineWidth = outline === "#455a64" ? 3 : 5;
  ctx.stroke();

  ctx.font = "15px Arial";
  ctx.textAlign = "center";
  const width = ctx.measureText(name).width + 14;
  ctx.fillStyle = "#333";
  ctx.fillRect(x - width / 2, y + 33, width, 24);
  ctx.fillStyle = "white";
  ctx.fillText(name, x, y + 50);
}

function drawZone(zone) {
  ctx.save();
  ctx.setLineDash(zone.filled ? [] : [8, 6]);
  ctx.strokeStyle = zone.filled ? "#00c853" : "#ff6f00";
  ctx.lineWidth = 3;
  ctx.strokeRect(zone.x - 55, zone.y - 105, 110, 115);
  ctx.restore();

  ctx.fillStyle = zone.filled ? "#007a33" : "#333";
  ctx.font = "bold 15px Arial";
  ctx.textAlign = "center";
  ctx.fillText((zone.filled ? "✔ " : "Target: ") + zone.target, zone.x, zone.y + 30);

  // show the exact spot on precision levels
  if (!zone.filled && LEVELS[currentLevel - 1].precision) {
    ctx.save();
    ctx.setLineDash([4, 4]);
    flaskPath(zone.x, zone.y);
    ctx.strokeStyle = "#ff6f00";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  if (zone.filled) {
    flaskPath(zone.x, zone.y);
    ctx.fillStyle = MATERIALS[zone.target];
    ctx.fill();
    ctx.strokeStyle = "#455a64";
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}

function drawGuide() {
  const steps = LEVELS[currentLevel - 1].steps;
  if (!steps) return;

  const delivered = zones.every(z => z.filled);
  const list = steps.map(step => ({
    text: step.text,
    done: delivered || flasks.some(f => step.makes.includes(f.name))
  }));
  list.push({ text: (steps.length + 1) + ". Drop in target box", done: delivered });

  ctx.fillStyle = "white";
  const boxHeight = 38 + list.length * 24;
  ctx.fillRect(30, 140, 210, boxHeight);
  ctx.strokeStyle = "#455a64";
  ctx.lineWidth = 2;
  ctx.strokeRect(30, 140, 210, boxHeight);

  ctx.textAlign = "left";
  ctx.font = "bold 16px Arial";
  ctx.fillStyle = "#333";
  ctx.fillText("Steps", 45, 163);

  ctx.font = "15px Arial";
  list.forEach((step, i) => {
    ctx.fillStyle = step.done ? "#007a33" : "#333";
    ctx.fillText((step.done ? "✔ " : "• ") + step.text, 45, 188 + i * 24);
  });
}

function drawHUD() {
  ctx.fillStyle = "#333";
  ctx.textAlign = "center";
  ctx.font = "28px Arial";
  ctx.fillText("Science Lab", canvas.width / 2, 40);
  ctx.font = "18px Arial";
  ctx.fillText("Level " + currentLevel + " / " + TOTAL_LEVELS, canvas.width / 2, 70);

  ctx.font = "bold 20px Arial";
  ctx.textAlign = "left";
  ctx.fillText("Score: " + score, 20, 40);

  ctx.textAlign = "right";
  ctx.fillStyle = timeLeft <= 10 ? "#d50000" : "#333";
  ctx.fillText("Time: " + Math.ceil(timeLeft) + "s", canvas.width - 20, 40);

  ctx.textAlign = "left";
  ctx.font = "26px Arial";
  for (let i = 0; i < MAX_LIVES; i++) {
    ctx.fillStyle = i < lives ? "#e53935" : "#b0bec5";
    ctx.fillText("♥", 20 + i * 28, 72);
  }
}

function drawStartScreen() {
  if (gameState !== "start") return;

  ctx.fillStyle = "rgba(0, 0, 0, 0.85)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.textAlign = "center";
  ctx.fillStyle = "#4fc3f7";
  ctx.font = "bold 44px Arial";
  ctx.fillText("Science Lab", canvas.width / 2, 120);

  ctx.fillStyle = "white";
  ctx.font = "20px Arial";
  const lines = [
    "Drag a flask onto another flask to mix",
    "Drop the target material in the dashed box",
    "Avoid blocks and moving hazards",
    "You have 3 lives. Finish before time runs out"
  ];
  lines.forEach((line, i) => {
    ctx.fillText(line, canvas.width / 2, 190 + i * 36);
  });

  ctx.fillStyle = "#69f0ae";
  ctx.font = "bold 24px Arial";
  ctx.fillText("Click to Start", canvas.width / 2, 390);
}

function drawEndScreen() {
  if (gameState !== "won" && gameState !== "lost") return;
  const won = gameState === "won";

  ctx.fillStyle = "rgba(0, 0, 0, 0.75)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.textAlign = "center";
  ctx.fillStyle = won ? "#69f0ae" : "#ff5252";
  ctx.font = "bold 48px Arial";
  ctx.fillText(won ? "You Win!" : "Game Over", canvas.width / 2, 210);

  ctx.fillStyle = "white";
  ctx.font = "22px Arial";
  ctx.fillText(won ? "Level " + currentLevel + " complete" : loseReason, canvas.width / 2, 260);
  ctx.fillText("Score: " + score, canvas.width / 2, 295);

  let hint = "Click the Restart button";
  if (won) {
    hint = currentLevel < TOTAL_LEVELS
      ? "Click for next level"
      : "All levels complete! Click to play again";
  }
  ctx.fillText(hint, canvas.width / 2, 350);
}

function update(dt) {
  if (gameState !== "playing") return;

  timeLeft = Math.max(0, timeLeft - dt);

  moveHazards(dt);
  updateBubbles(dt);
  if (draggedFlask && hitsHazard(draggedFlask.x, draggedFlask.y)) {
    dragCrash("You touched a hazard!");
  }

  touchingFlask = draggedFlask ? findTouching(draggedFlask) : null;

  message.time = Math.max(0, message.time - dt);
  flasks.forEach(f => {
    f.shake = Math.max(0, f.shake - dt);
  });

  checkGameEnd();
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawBackground();
  drawHUD();
  drawGuide();
  zones.forEach(drawZone);
  drawObstacles();

  const hintText = LEVELS[currentLevel - 1].hint;
  if (hintText) {
    ctx.fillStyle = "#333";
    ctx.font = "bold 15px Arial";
    ctx.textAlign = "center";
    ctx.fillText(hintText, canvas.width / 2, 137);
  }

  if (message.time > 0) {
    ctx.fillStyle = message.color;
    ctx.font = "bold 22px Arial";
    ctx.textAlign = "center";
    ctx.fillText(message.text, canvas.width / 2, 105);
  }

  flasks.filter(f => f !== draggedFlask).forEach(drawFlask);
  if (draggedFlask) drawFlask(draggedFlask);
  drawBubbles();
  drawHazards();

  drawStartScreen();
  drawEndScreen();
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
gameState = "start"; // show the start screen first
requestAnimationFrame(gameLoop);