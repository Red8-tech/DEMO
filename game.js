const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 30;
const DROP_INTERVAL = 800;

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const gameOverEl = document.getElementById("game-over");
const pausedEl = document.getElementById("paused");
const pauseBtn = document.getElementById("pause");
const resumeBtn = document.getElementById("resume");
const restartBtn = document.getElementById("restart");

const SHAPES = {
  I: {
    color: "#00f0f0",
    matrix: [
      [0, 0, 0, 0],
      [1, 1, 1, 1],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
  },
  O: {
    color: "#f0f000",
    matrix: [
      [1, 1],
      [1, 1],
    ],
  },
  T: {
    color: "#a000f0",
    matrix: [
      [0, 1, 0],
      [1, 1, 1],
      [0, 0, 0],
    ],
  },
  S: {
    color: "#00f000",
    matrix: [
      [0, 1, 1],
      [1, 1, 0],
      [0, 0, 0],
    ],
  },
  Z: {
    color: "#f00000",
    matrix: [
      [1, 1, 0],
      [0, 1, 1],
      [0, 0, 0],
    ],
  },
  J: {
    color: "#0000f0",
    matrix: [
      [1, 0, 0],
      [1, 1, 1],
      [0, 0, 0],
    ],
  },
  L: {
    color: "#f0a000",
    matrix: [
      [0, 0, 1],
      [1, 1, 1],
      [0, 0, 0],
    ],
  },
};

const PIECE_TYPES = Object.keys(SHAPES);

let board;
let activePiece;
let score;
let isGameOver;
let isPaused;
let lastDropTime;
let pauseStartTime;

function createBoard() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
}

function rotateMatrix(matrix) {
  const rows = matrix.length;
  const cols = matrix[0].length;
  const rotated = Array.from({ length: cols }, () => Array(rows).fill(0));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      rotated[c][rows - 1 - r] = matrix[r][c];
    }
  }
  return rotated;
}

function getMatrix(piece) {
  let matrix = SHAPES[piece.type].matrix.map((row) => [...row]);
  for (let i = 0; i < piece.rotation; i++) {
    matrix = rotateMatrix(matrix);
  }
  return matrix;
}

function collides(piece, offsetX = 0, offsetY = 0, rotation = piece.rotation) {
  const matrix = getMatrix({ ...piece, rotation });
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (!matrix[r][c]) continue;
      const x = piece.x + c + offsetX;
      const y = piece.y + r + offsetY;
      if (x < 0 || x >= COLS || y >= ROWS) return true;
      if (y >= 0 && board[y][x]) return true;
    }
  }
  return false;
}

function randomPieceType() {
  return PIECE_TYPES[Math.floor(Math.random() * PIECE_TYPES.length)];
}

function spawnPiece() {
  const type = randomPieceType();
  activePiece = {
    type,
    rotation: 0,
    x: Math.floor(COLS / 2) - 2,
    y: 0,
  };

  if (collides(activePiece)) {
    isGameOver = true;
    gameOverEl.classList.remove("hidden");
    pauseBtn.classList.add("hidden");
    resumeBtn.classList.add("hidden");
    pausedEl.classList.add("hidden");
  }
}

function lockPiece() {
  const matrix = getMatrix(activePiece);
  const color = SHAPES[activePiece.type].color;
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (!matrix[r][c]) continue;
      const x = activePiece.x + c;
      const y = activePiece.y + r;
      if (y >= 0) board[y][x] = color;
    }
  }
  clearLines();
  spawnPiece();
}

function clearLines() {
  let linesCleared = 0;
  for (let r = ROWS - 1; r >= 0; r--) {
    if (board[r].every((cell) => cell !== 0)) {
      board.splice(r, 1);
      board.unshift(Array(COLS).fill(0));
      linesCleared++;
      r++;
    }
  }
  if (linesCleared > 0) {
    score += 100 * linesCleared;
    scoreEl.textContent = score;
  }
}

function move(dx, dy, softDrop = false) {
  if (isGameOver || isPaused) return;
  if (!collides(activePiece, dx, dy)) {
    activePiece.x += dx;
    activePiece.y += dy;
    if (softDrop) {
      score += 1;
      scoreEl.textContent = score;
    }
    return true;
  }
  if (dy > 0) lockPiece();
  return false;
}

function rotate() {
  if (isGameOver || isPaused) return;
  const nextRotation = (activePiece.rotation + 1) % 4;
  const kicks = [0, -1, 1, -2, 2];
  for (const kick of kicks) {
    if (!collides(activePiece, kick, 0, nextRotation)) {
      activePiece.rotation = nextRotation;
      activePiece.x += kick;
      return;
    }
  }
}

function drawBlock(x, y, color) {
  const px = x * BLOCK_SIZE;
  const py = y * BLOCK_SIZE;
  ctx.fillStyle = color;
  ctx.fillRect(px + 1, py + 1, BLOCK_SIZE - 2, BLOCK_SIZE - 2);
  ctx.fillStyle = "rgba(255,255,255,0.15)";
  ctx.fillRect(px + 1, py + 1, BLOCK_SIZE - 2, 3);
}

function drawBoard() {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (board[r][c]) drawBlock(c, r, board[r][c]);
    }
  }
}

function drawActivePiece() {
  if (!activePiece || isGameOver) return;
  const matrix = getMatrix(activePiece);
  const color = SHAPES[activePiece.type].color;
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (!matrix[r][c]) continue;
      const x = activePiece.x + c;
      const y = activePiece.y + r;
      if (y >= 0) drawBlock(x, y, color);
    }
  }
}

function drawGrid() {
  ctx.strokeStyle = "rgba(255,255,255,0.05)";
  ctx.lineWidth = 1;
  for (let c = 0; c <= COLS; c++) {
    ctx.beginPath();
    ctx.moveTo(c * BLOCK_SIZE, 0);
    ctx.lineTo(c * BLOCK_SIZE, ROWS * BLOCK_SIZE);
    ctx.stroke();
  }
  for (let r = 0; r <= ROWS; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * BLOCK_SIZE);
    ctx.lineTo(COLS * BLOCK_SIZE, r * BLOCK_SIZE);
    ctx.stroke();
  }
}

function drawPauseOverlay() {
  if (!isPaused) return;
  ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#fff";
  ctx.font = "bold 24px Segoe UI, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Paused", canvas.width / 2, canvas.height / 2);
  ctx.textAlign = "start";
}

function draw() {
  ctx.fillStyle = "#0f0f1a";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  drawGrid();
  drawBoard();
  drawActivePiece();
  drawPauseOverlay();
}

function loop(timestamp) {
  if (!isGameOver && !isPaused && timestamp - lastDropTime >= DROP_INTERVAL) {
    move(0, 1);
    lastDropTime = timestamp;
  }
  draw();
  requestAnimationFrame(loop);
}

function updatePauseUI() {
  if (isPaused) {
    pauseBtn.classList.add("hidden");
    resumeBtn.classList.remove("hidden");
    pausedEl.classList.remove("hidden");
  } else {
    pauseBtn.classList.remove("hidden");
    resumeBtn.classList.add("hidden");
    pausedEl.classList.add("hidden");
  }
}

function pauseGame() {
  if (isGameOver || isPaused) return;
  isPaused = true;
  pauseStartTime = performance.now();
  updatePauseUI();
}

function resumeGame() {
  if (!isPaused) return;
  lastDropTime += performance.now() - pauseStartTime;
  isPaused = false;
  updatePauseUI();
}

function init() {
  board = createBoard();
  score = 0;
  isGameOver = false;
  isPaused = false;
  lastDropTime = 0;
  scoreEl.textContent = "0";
  gameOverEl.classList.add("hidden");
  pauseBtn.classList.remove("hidden");
  updatePauseUI();
  spawnPiece();
}

document.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft") {
    e.preventDefault();
    move(-1, 0);
  } else if (e.key === "ArrowRight") {
    e.preventDefault();
    move(1, 0);
  } else if (e.key === "ArrowDown") {
    e.preventDefault();
    move(0, 1, true);
  } else if (e.key === "ArrowUp" || e.key === "x" || e.key === "X") {
    e.preventDefault();
    rotate();
  } else if (e.key === "r" || e.key === "R") {
    init();
  } else if (e.key === "p" || e.key === "P") {
    if (isPaused) resumeGame();
    else pauseGame();
  }
});

pauseBtn.addEventListener("click", pauseGame);
resumeBtn.addEventListener("click", resumeGame);
restartBtn.addEventListener("click", init);

init();
requestAnimationFrame(loop);
