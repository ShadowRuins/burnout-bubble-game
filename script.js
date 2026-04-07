const gameArea = document.getElementById("gameArea");
const warningLayer = document.getElementById("warningLayer");
const scoreEl = document.getElementById("score");
const timeEl = document.getElementById("time");
const energyFill = document.getElementById("energyFill");
const energyText = document.getElementById("energyText");
const warningEl = document.getElementById("warning");
const endMessage = document.getElementById("endMessage");

const startBtn = document.getElementById("startBtn");
const restartBtn = document.getElementById("restartBtn");
const skipBtn = document.getElementById("skipBtn");
const startOverlay = document.getElementById("startOverlay");

const tasks = [
  "Reply Email",
  "Finish Report",
  "Study Chapter",
  "Join Meeting",
  "Edit Slides",
  "Team Task",
  "Fix Problem",
  "Review Work",
  "Deadline",
  "Urgent Call",
];

const breaks = [
  "Take a Break",
  "Drink Water",
  "Stretch",
  "Breathe",
  "Short Rest",
];

const warningTexts = [
  "WARNING",
  "STRESS",
  "OVERLOAD",
  "TOO MUCH",
  "!",
  "LOW FOCUS",
  "TIRED",
  "RUSH",
];

let score = 0;
let energy = 100;
let timeLeft = 60;
let gameRunning = false;
let timerInterval = null;
let spawnInterval = null;
let activeBubbles = [];
let streak = 0;
let bubbleId = 0;

function randomBetween(min, max) {
  return Math.random() * (max - min) + min;
}

function clampEnergy() {
  if (energy > 100) energy = 100;
  if (energy < 0) energy = 0;
}

function clearBackgroundWarnings() {
  warningLayer.innerHTML = "";
}

function spawnBackgroundWarnings(level) {
  clearBackgroundWarnings();

  let count = 0;

  if (level === "mild") count = 5;
  if (level === "critical") count = 10;

  for (let i = 0; i < count; i++) {
    const el = document.createElement("div");
    el.classList.add("bg-warning", level);

    el.textContent =
      warningTexts[Math.floor(Math.random() * warningTexts.length)];

    const size =
      level === "critical" ? randomBetween(24, 52) : randomBetween(20, 36);

    el.style.fontSize = `${size}px`;
    el.style.left = `${randomBetween(0, 85)}%`;
    el.style.top = `${randomBetween(0, 85)}%`;
    el.style.opacity =
      level === "critical"
        ? randomBetween(0.12, 0.28)
        : randomBetween(0.08, 0.18);

    el.style.animationDuration = `${randomBetween(1.2, 2.6)}s`;
    el.style.animationDelay = `${randomBetween(0, 1.5)}s`;

    warningLayer.appendChild(el);
  }
}

function getDifficultySettings() {
  if (energy > 60) {
    return {
      speed: 1.2,
      blurClass: "",
      shaky: false,
      maxBubbles: 5,
      spawnRate: 1300,
      taskSize: 112,
      breakSize: 112,
    };
  } else if (energy > 30) {
    return {
      speed: 2.1,
      blurClass: "blur-text",
      shaky: false,
      maxBubbles: 6,
      spawnRate: 1000,
      taskSize: 96,
      breakSize: 125,
    };
  } else {
    return {
      speed: 3.4,
      blurClass: "strong-blur-text",
      shaky: true,
      maxBubbles: 7,
      spawnRate: 750,
      taskSize: 82,
      breakSize: 142,
    };
  }
}

function updateUI() {
  scoreEl.textContent = score;
  timeEl.textContent = timeLeft;
  energyText.textContent = `${Math.max(0, Math.round(energy))}%`;
  energyFill.style.width = `${Math.max(0, Math.min(100, energy))}%`;

  if (energy > 60) {
    warningEl.textContent = "You feel focused.";
    gameArea.classList.remove("low-energy", "critical-energy");
    clearBackgroundWarnings();
  } else if (energy > 30) {
    warningEl.textContent = "You are getting tired...";
    gameArea.classList.add("low-energy");
    gameArea.classList.remove("critical-energy");
    spawnBackgroundWarnings("mild");
  } else if (energy > 0) {
    warningEl.textContent = "Your focus is fading. Burnout is near.";
    gameArea.classList.add("critical-energy");
    gameArea.classList.remove("low-energy");
    spawnBackgroundWarnings("critical");
  } else {
    warningEl.textContent = "Burnout!";
    gameArea.classList.add("critical-energy");
    gameArea.classList.remove("low-energy");
    spawnBackgroundWarnings("critical");
  }
}

function removeBubble(id) {
  const index = activeBubbles.findIndex((b) => b.id === id);
  if (index !== -1) {
    activeBubbles[index].el.remove();
    activeBubbles.splice(index, 1);
  }
}

function createBubble(type = "task") {
  if (!gameRunning) return;

  const settings = getDifficultySettings();
  if (activeBubbles.length >= settings.maxBubbles) return;

  const bubble = document.createElement("div");
  bubble.classList.add("bubble");
  bubble.dataset.id = bubbleId++;

  if (type === "break") {
    bubble.classList.add("break-bubble");
    bubble.textContent = breaks[Math.floor(Math.random() * breaks.length)];
  } else {
    bubble.classList.add("task-bubble");
    bubble.textContent = tasks[Math.floor(Math.random() * tasks.length)];
  }

  if (type === "task" && settings.blurClass) {
    bubble.classList.add(settings.blurClass);
  }

  if (settings.shaky && type === "task") {
    bubble.classList.add("shaky");
  }

  const bubbleSize = type === "break" ? settings.breakSize : settings.taskSize;
  bubble.style.width = `${bubbleSize}px`;
  bubble.style.height = `${bubbleSize}px`;

  const areaRect = gameArea.getBoundingClientRect();
  const maxX = areaRect.width - bubbleSize;
  const maxY = areaRect.height - bubbleSize;

  let x = randomBetween(0, maxX);
  let y = randomBetween(0, maxY);

  const speedMultiplier = type === "break" ? 0.8 : 1;
  let dx = (Math.random() < 0.5 ? -1 : 1) * settings.speed * speedMultiplier;
  let dy = (Math.random() < 0.5 ? -1 : 1) * settings.speed * speedMultiplier;

  bubble.style.left = `${x}px`;
  bubble.style.top = `${y}px`;

  bubble.addEventListener("click", () => {
    if (!gameRunning) return;

    if (type === "break") {
      energy += 18;
      streak = 0;
    } else {
      score += 1;
      const energyLoss = 8 + streak * 2;
      energy -= energyLoss;
      streak++;
    }

    clampEnergy();
    removeBubble(bubble.dataset.id);
    updateUI();

    if (energy <= 0) {
      endGame(false);
    }
  });

  gameArea.appendChild(bubble);

  activeBubbles.push({
    id: bubble.dataset.id,
    el: bubble,
    x,
    y,
    dx,
    dy,
    size: bubbleSize,
    type,
  });
}

function moveBubbles() {
  if (!gameRunning) return;

  const areaRect = gameArea.getBoundingClientRect();

  activeBubbles.forEach((bubble) => {
    bubble.x += bubble.dx;
    bubble.y += bubble.dy;

    if (bubble.x <= 0 || bubble.x >= areaRect.width - bubble.size) {
      bubble.dx *= -1;
    }

    if (bubble.y <= 0 || bubble.y >= areaRect.height - bubble.size) {
      bubble.dy *= -1;
    }

    bubble.el.style.left = `${bubble.x}px`;
    bubble.el.style.top = `${bubble.y}px`;
  });

  requestAnimationFrame(moveBubbles);
}

function spawnBubbleLoop() {
  if (!gameRunning) return;

  const chanceForBreak = Math.random();
  if (chanceForBreak < 0.22) {
    createBubble("break");
  } else {
    createBubble("task");
  }

  const settings = getDifficultySettings();
  spawnInterval = setTimeout(spawnBubbleLoop, settings.spawnRate);
}

function startTimer() {
  timerInterval = setInterval(() => {
    if (!gameRunning) return;

    timeLeft--;
    energy -= 1.2;

    clampEnergy();
    updateUI();

    if (energy <= 0) {
      endGame(false);
      return;
    }

    if (timeLeft <= 0) {
      endGame(true);
    }
  }, 1000);
}

function clearAllBubbles() {
  activeBubbles.forEach((bubble) => bubble.el.remove());
  activeBubbles = [];
}

function startGame() {
  score = 0;
  energy = 100;
  timeLeft = 60;
  streak = 0;
  gameRunning = true;
  endMessage.textContent = "";

  clearInterval(timerInterval);
  clearTimeout(spawnInterval);
  clearAllBubbles();
  clearBackgroundWarnings();

  startOverlay.style.display = "none";
  skipBtn.disabled = false;
  restartBtn.disabled = false;

  updateUI();
  startTimer();
  spawnBubbleLoop();
  moveBubbles();
}

function endGame(success) {
  gameRunning = false;
  clearInterval(timerInterval);
  clearTimeout(spawnInterval);
  skipBtn.disabled = true;

  if (success) {
    if (score >= 12) {
      endMessage.textContent =
        "You stayed productive and managed your energy well.";
    } else {
      endMessage.textContent =
        "You survived, but better balance could improve your results.";
    }
  } else {
    endMessage.textContent =
      "Burnout made everything harder. Rest is part of productivity.";
  }

  startOverlay.style.display = "flex";
  startOverlay.innerHTML = `
    <h2>${success ? "Game Over" : "Burnout Reached"}</h2>
    <p>Your final task progress: <strong>${score}</strong></p>
    <button id="playAgainBtn">Play Again</button>
  `;

  document.getElementById("playAgainBtn").addEventListener("click", startGame);
}

skipBtn.addEventListener("click", () => {
  if (!gameRunning) return;

  const taskBubble = activeBubbles.find((b) => b.type === "task");
  if (taskBubble) {
    score = Math.max(0, score - 1);
    energy += 8;
    streak = 0;
    clampEnergy();
    removeBubble(taskBubble.id);
    updateUI();
  }
});

restartBtn.addEventListener("click", () => {
  startGame();
});

startBtn.addEventListener("click", startGame);

updateUI();
