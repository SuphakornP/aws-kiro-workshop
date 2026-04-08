// === Game State Enum ===
export const GameState = {
  START: 'START',
  PLAYING: 'PLAYING',
  GAME_OVER: 'GAME_OVER'
};

// === Config Constants ===
export const CANVAS_WIDTH = 400;
export const CANVAS_HEIGHT = 600;
export const GRAVITY = 0.5;
export const FLAP_STRENGTH = -7;
export const PIPE_SPEED = 2.5;
export const PIPE_SPAWN_INTERVAL = 180;
export const PIPE_WIDTH = 52;
export const PIPE_GAP = 140;
export const PIPE_CAP_HEIGHT = 20;
export const GHOSTY_X = 80;
export const COLLECTIBLE_CHANCE = 0.4;
export const COLLECTIBLE_BONUS = 3;
export const SCORE_BAR_HEIGHT = 40;
export const HIGH_SCORE_KEY = 'flappyKiroHighScore';

// === Factory Functions ===

/**
 * Creates the initial Ghosty (player) object.
 * @returns {{ x: number, y: number, width: number, height: number, velocity: number }}
 */
export function createGhosty() {
  return {
    x: GHOSTY_X,
    y: CANVAS_HEIGHT / 2,
    width: 34,
    height: 34,
    velocity: 0
  };
}

/**
 * Creates a pipe pair at the given x position with a random gap placement.
 * The gap is constrained so both pipes are visible and the gap doesn't
 * overlap the score bar.
 * @param {number} x - Horizontal position of the pipe
 * @returns {{ x: number, width: number, topHeight: number, bottomY: number, gapSize: number, passed: boolean, capHeight: number }}
 */
export function createPipe(x) {
  const minTopHeight = PIPE_CAP_HEIGHT + 20;
  const maxTopHeight = CANVAS_HEIGHT - SCORE_BAR_HEIGHT - PIPE_GAP - PIPE_CAP_HEIGHT - 20;
  const topHeight = minTopHeight + Math.random() * (maxTopHeight - minTopHeight);
  const bottomY = topHeight + PIPE_GAP;

  return {
    x,
    width: PIPE_WIDTH,
    topHeight,
    bottomY,
    gapSize: PIPE_GAP,
    passed: false,
    capHeight: PIPE_CAP_HEIGHT
  };
}

/**
 * Creates a collectible positioned within a pipe's gap.
 * @param {{ x: number, width: number, topHeight: number, bottomY: number }} pipe
 * @returns {{ x: number, y: number, width: number, height: number, collected: boolean }}
 */
export function createCollectible(pipe) {
  const collectibleWidth = 20;
  const collectibleHeight = 20;
  const minY = pipe.topHeight + 10;
  const maxY = pipe.bottomY - collectibleHeight - 10;
  const y = minY + Math.random() * (maxY - minY);

  return {
    x: pipe.x + pipe.width / 2 - collectibleWidth / 2,
    y,
    width: collectibleWidth,
    height: collectibleHeight,
    collected: false
  };
}

/**
 * Creates the initial score state.
 * @param {number} [high=0] - The persisted high score
 * @returns {{ current: number, high: number }}
 */
export function createScoreState(high = 0) {
  return {
    current: 0,
    high
  };
}

// === Pure Update Functions ===

/**
 * Applies gravity to Ghosty, returning a new Ghosty with updated velocity and y-position.
 * velocity += GRAVITY, y += newVelocity
 * @param {{ x: number, y: number, width: number, height: number, velocity: number }} ghosty
 * @returns {{ x: number, y: number, width: number, height: number, velocity: number }}
 */
export function applyGravity(ghosty) {
  const newVelocity = ghosty.velocity + GRAVITY;
  return {
    ...ghosty,
    velocity: newVelocity,
    y: ghosty.y + newVelocity
  };
}

/**
 * Applies a flap to Ghosty, returning a new Ghosty with velocity set to FLAP_STRENGTH.
 * All other properties remain unchanged.
 * @param {{ x: number, y: number, width: number, height: number, velocity: number }} ghosty
 * @returns {{ x: number, y: number, width: number, height: number, velocity: number }}
 */
export function applyFlap(ghosty) {
  return {
    ...ghosty,
    velocity: FLAP_STRENGTH
  };
}

/**
 * Scrolls all pipes left by PIPE_SPEED and removes pipes that have scrolled off-screen.
 * Pure function — does not mutate the input array or pipe objects.
 * @param {Array<{ x: number, width: number, topHeight: number, bottomY: number, gapSize: number, passed: boolean, capHeight: number }>} pipes
 * @returns {Array<{ x: number, width: number, topHeight: number, bottomY: number, gapSize: number, passed: boolean, capHeight: number }>}
 */
export function updatePipes(pipes) {
  return pipes
    .map(pipe => ({ ...pipe, x: pipe.x - PIPE_SPEED }))
    .filter(pipe => pipe.x + pipe.width >= 0);
}

/**
 * Generates a pipe pair at the given x position, optionally spawning a collectible in the gap.
 * @param {number} x - Horizontal position of the pipe
 * @returns {{ pipe: object, collectible: object|null }}
 */
export function generatePipePair(x) {
  const pipe = createPipe(x);
  const collectible = Math.random() < COLLECTIBLE_CHANCE ? createCollectible(pipe) : null;
  return { pipe, collectible };
}

/**
 * Checks if two axis-aligned bounding boxes overlap.
 * @param {{ x: number, y: number, width: number, height: number }} rectA
 * @param {{ x: number, y: number, width: number, height: number }} rectB
 * @returns {boolean} true if the rectangles overlap
 */
export function checkAABBCollision(rectA, rectB) {
  return (
    rectA.x < rectB.x + rectB.width &&
    rectA.x + rectA.width > rectB.x &&
    rectA.y < rectB.y + rectB.height &&
    rectA.y + rectA.height > rectB.y
  );
}

/**
 * Checks if Ghosty collides with any pipe or goes out of bounds.
 * @param {{ x: number, y: number, width: number, height: number }} ghosty
 * @param {Array<{ x: number, width: number, topHeight: number, bottomY: number }>} pipes
 * @param {number} canvasHeight
 * @param {number} scoreBarHeight
 * @returns {boolean} true if a collision or boundary violation is detected
 */
export function checkCollisions(ghosty, pipes, canvasHeight, scoreBarHeight) {
  if (ghosty.y < 0) return true;
  if (ghosty.y + ghosty.height > canvasHeight - scoreBarHeight) return true;

  for (const pipe of pipes) {
    const topRect = { x: pipe.x, y: 0, width: pipe.width, height: pipe.topHeight };
    const bottomRect = { x: pipe.x, y: pipe.bottomY, width: pipe.width, height: canvasHeight - pipe.bottomY };

    if (checkAABBCollision(ghosty, topRect) || checkAABBCollision(ghosty, bottomRect)) {
      return true;
    }
  }

  return false;
}

/**
 * Increments score for each pipe that Ghosty has passed, marking those pipes as passed.
 * Pure function — returns new objects without mutating inputs.
 * @param {number} score - Current score
 * @param {Array<{ x: number, width: number, passed: boolean }>} pipes
 * @param {{ x: number }} ghosty
 * @returns {{ score: number, pipes: Array }} Updated score and pipes
 */
export function updateScore(score, pipes, ghosty) {
  let newScore = score;
  const updatedPipes = pipes.map(pipe => {
    if (!pipe.passed && ghosty.x > pipe.x + pipe.width) {
      newScore += 1;
      return { ...pipe, passed: true };
    }
    return { ...pipe };
  });
  return { score: newScore, pipes: updatedPipes };
}

/**
 * Processes collectibles: checks overlap with Ghosty, awards bonus, marks collected, removes off-screen.
 * Pure function — does not mutate input objects.
 * @param {Array<{ x: number, y: number, width: number, height: number, collected: boolean }>} collectibles
 * @param {{ x: number, y: number, width: number, height: number }} ghosty
 * @param {number} score - Current score
 * @returns {{ collectibles: Array, score: number }} Updated collectibles and score
 */
export function processCollectibles(collectibles, ghosty, score) {
  let newScore = score;

  const processed = collectibles.map(c => {
    if (!c.collected && checkAABBCollision(ghosty, c)) {
      newScore += COLLECTIBLE_BONUS;
      return { ...c, collected: true };
    }
    return { ...c };
  });

  const remaining = processed.filter(c => c.x + c.width >= 0);

  return { collectibles: remaining, score: newScore };
}

/**
 * Returns a formatted score display string.
 * @param {number} current - Current score
 * @param {number} high - High score
 * @returns {string} Formatted string: "Score: {current} | High: {high}"
 */
export function formatScore(current, high) {
  return `Score: ${current} | High: ${high}`;
}

/**
 * Returns the new high score (the maximum of current score and existing high score).
 * @param {number} current - Current score
 * @param {number} high - Existing high score
 * @returns {number} The new high score
 */
export function updateHighScore(current, high) {
  return Math.max(current, high);
}

// === Renderer ===

/**
 * Handles all canvas drawing for the game.
 * Draws background, pipes with caps, collectibles, Ghosty sprite, score bar, and overlay text.
 */
export class Renderer {
  /**
   * @param {CanvasRenderingContext2D} ctx - The canvas 2D rendering context
   * @param {HTMLImageElement} ghostyImage - The preloaded Ghosty sprite image
   */
  constructor(ctx, ghostyImage) {
    this.ctx = ctx;
    this.ghostyImage = ghostyImage;
  }

  /** Clear the entire canvas. */
  clear() {
    this.ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }

  /** Draw the light blue retro background with a subtle hand-drawn grid texture. */
  drawBackground() {
    const ctx = this.ctx;
    // Solid sky fill
    ctx.fillStyle = '#87CEEB';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Subtle retro grid lines for a hand-drawn feel
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1;
    const gridSize = 32;
    for (let x = 0; x < CANVAS_WIDTH; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, CANVAS_HEIGHT);
      ctx.stroke();
    }
    for (let y = 0; y < CANVAS_HEIGHT; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(CANVAS_WIDTH, y + 0.5);
      ctx.stroke();
    }
  }

  /**
   * Draw a pipe pair (top and bottom) with darker green caps and slightly rough edges.
   * @param {{ x: number, width: number, topHeight: number, bottomY: number, capHeight: number }} pipe
   */
  drawPipe(pipe) {
    const ctx = this.ctx;
    const { x, width, topHeight, bottomY, capHeight } = pipe;
    const bottomHeight = CANVAS_HEIGHT - bottomY;

    // Small random offsets for a rough, hand-drawn edge feel (seeded per-pipe via x)
    const roughness = 2;
    const r = () => (Math.random() - 0.5) * roughness;

    // --- Top pipe body ---
    ctx.fillStyle = '#4CAF50';
    ctx.fillRect(x + r(), 0, width + r(), topHeight - capHeight);

    // Top pipe cap (darker green, wider)
    ctx.fillStyle = '#388E3C';
    const capOverhang = 4;
    ctx.fillRect(
      x - capOverhang + r(),
      topHeight - capHeight + r(),
      width + capOverhang * 2 + r(),
      capHeight + r()
    );

    // Rough edge shadow on top pipe cap
    ctx.fillStyle = 'rgba(0,0,0,0.10)';
    ctx.fillRect(x - capOverhang, topHeight - capHeight, width + capOverhang * 2, 2);

    // --- Bottom pipe body ---
    ctx.fillStyle = '#4CAF50';
    ctx.fillRect(x + r(), bottomY + capHeight, width + r(), bottomHeight - capHeight);

    // Bottom pipe cap (darker green, wider)
    ctx.fillStyle = '#388E3C';
    ctx.fillRect(
      x - capOverhang + r(),
      bottomY + r(),
      width + capOverhang * 2 + r(),
      capHeight + r()
    );

    // Rough edge shadow on bottom pipe cap
    ctx.fillStyle = 'rgba(0,0,0,0.10)';
    ctx.fillRect(x - capOverhang, bottomY + capHeight - 2, width + capOverhang * 2, 2);
  }

  /**
   * Draw a collectible as a white rounded rectangle (if not collected).
   * @param {{ x: number, y: number, width: number, height: number, collected: boolean }} collectible
   */
  drawCollectible(collectible) {
    if (collectible.collected) return;
    const ctx = this.ctx;
    const { x, y, width, height } = collectible;
    const radius = 5;

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
    ctx.fill();

    // Subtle glow
    ctx.shadowColor = 'rgba(255,255,255,0.5)';
    ctx.shadowBlur = 6;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
  }

  /**
   * Draw Ghosty using the sprite image, or a fallback colored rectangle if the image isn't loaded.
   * @param {{ x: number, y: number, width: number, height: number }} ghosty
   */
  drawGhosty(ghosty) {
    const ctx = this.ctx;
    if (this.ghostyImage && this.ghostyImage.complete && this.ghostyImage.naturalWidth > 0) {
      ctx.drawImage(this.ghostyImage, ghosty.x, ghosty.y, ghosty.width, ghosty.height);
    } else {
      // Fallback: colored rectangle
      ctx.fillStyle = '#E0E0E0';
      ctx.fillRect(ghosty.x, ghosty.y, ghosty.width, ghosty.height);
      ctx.strokeStyle = '#9E9E9E';
      ctx.lineWidth = 2;
      ctx.strokeRect(ghosty.x, ghosty.y, ghosty.width, ghosty.height);
    }
  }

  /**
   * Draw the score bar at the bottom of the canvas.
   * @param {string} scoreText - The formatted score string to display
   */
  drawScoreBar(scoreText) {
    const ctx = this.ctx;
    const barY = CANVAS_HEIGHT - SCORE_BAR_HEIGHT;

    // Dark bar background
    ctx.fillStyle = '#333333';
    ctx.fillRect(0, barY, CANVAS_WIDTH, SCORE_BAR_HEIGHT);

    // Score text in monospaced/pixel font
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '16px "Courier New", Courier, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(scoreText, CANVAS_WIDTH / 2, barY + SCORE_BAR_HEIGHT / 2);
  }

  /**
   * Draw a semi-transparent overlay with centered text lines (for start/game over screens).
   * @param {string[]} lines - Array of text lines to display centered on screen
   */
  drawOverlay(lines) {
    const ctx = this.ctx;

    // Semi-transparent backdrop
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Centered text
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const lineHeight = 40;
    const totalHeight = lines.length * lineHeight;
    const startY = (CANVAS_HEIGHT - SCORE_BAR_HEIGHT) / 2 - totalHeight / 2 + lineHeight / 2;

    for (let i = 0; i < lines.length; i++) {
      // First line is the title — bigger font
      if (i === 0) {
        ctx.font = 'bold 28px "Courier New", Courier, monospace';
      } else {
        ctx.font = '18px "Courier New", Courier, monospace';
      }
      ctx.fillText(lines[i], CANVAS_WIDTH / 2, startY + i * lineHeight);
    }
  }
}

// === Audio Manager ===

/**
 * Manages game audio: preloads sound assets and exposes play methods.
 * Handles browser autoplay restrictions gracefully by catching play() promise rejections.
 */
export class AudioManager {
  constructor() {
    this.jumpSound = new Audio('assets/jump.wav');
    this.gameOverSound = new Audio('assets/game_over.wav');
    this.jumpSound.preload = 'auto';
    this.gameOverSound.preload = 'auto';
  }

  /** Play the jump/flap sound effect. Resets to start for rapid replays. */
  playJump() {
    this.jumpSound.currentTime = 0;
    this.jumpSound.play().catch(() => {});
  }

  /** Play the game over sound effect. Resets to start for rapid replays. */
  playGameOver() {
    this.gameOverSound.currentTime = 0;
    this.gameOverSound.play().catch(() => {});
  }
}

// === High Score Manager ===

/**
 * Manages high score persistence via localStorage.
 * All localStorage access is wrapped in try/catch to handle private browsing,
 * storage-full, or other browser restrictions gracefully.
 */
export class HighScoreManager {
  /**
   * Loads the high score from localStorage.
   * @returns {number} The stored high score, or 0 if unavailable/missing/invalid
   */
  load() {
    try {
      const value = localStorage.getItem(HIGH_SCORE_KEY);
      if (value === null) return 0;
      const parsed = parseInt(value, 10);
      return Number.isNaN(parsed) ? 0 : parsed;
    } catch {
      return 0;
    }
  }

  /**
   * Saves the high score to localStorage.
   * Silently catches any errors (e.g., storage full, private browsing).
   * @param {number} score - The high score to persist
   */
  save(score) {
    try {
      localStorage.setItem(HIGH_SCORE_KEY, String(score));
    } catch {
      // Silently ignore — localStorage may be unavailable
    }
  }
}

// === Input Handler ===

/**
 * Listens for click on canvas and Space keydown on document,
 * dispatching to callbacks based on the current game state.
 */
export class InputHandler {
  /**
   * @param {HTMLCanvasElement} canvas - The game canvas element
   * @param {{ onStart: Function, onFlap: Function, onRestart: Function }} callbacks
   */
  constructor(canvas, callbacks) {
    this.callbacks = callbacks;
    this.gameState = GameState.START;

    this._handleInput = () => {
      switch (this.gameState) {
        case GameState.START:
          this.callbacks.onStart();
          break;
        case GameState.PLAYING:
          this.callbacks.onFlap();
          break;
        case GameState.GAME_OVER:
          this.callbacks.onRestart();
          break;
      }
    };

    this._handleKeydown = (e) => {
      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        this._handleInput();
      }
    };

    canvas.addEventListener('click', this._handleInput);
    document.addEventListener('keydown', this._handleKeydown);
  }

  /**
   * Updates the current game state so input dispatches to the correct callback.
   * @param {string} state - One of GameState.START, GameState.PLAYING, GameState.GAME_OVER
   */
  setGameState(state) {
    this.gameState = state;
  }
}

// === Canvas Scaling ===

/**
 * Scales the canvas to fit the browser window while maintaining aspect ratio.
 * Uses CSS transform: scale() so the logical resolution stays at CANVAS_WIDTH x CANVAS_HEIGHT
 * but the canvas is visually scaled and centered in the viewport.
 * Listens for window resize events to re-scale automatically.
 * @param {HTMLCanvasElement} canvas
 */
export function scaleCanvas(canvas) {
  function applyScale() {
    const scaleX = window.innerWidth / CANVAS_WIDTH;
    const scaleY = window.innerHeight / CANVAS_HEIGHT;
    const scale = Math.min(scaleX, scaleY);

    canvas.style.transformOrigin = 'top left';
    canvas.style.transform = `scale(${scale})`;

    // Center the canvas in the viewport
    const scaledWidth = CANVAS_WIDTH * scale;
    const scaledHeight = CANVAS_HEIGHT * scale;
    const offsetX = (window.innerWidth - scaledWidth) / 2;
    const offsetY = (window.innerHeight - scaledHeight) / 2;
    canvas.style.position = 'absolute';
    canvas.style.left = `${offsetX}px`;
    canvas.style.top = `${offsetY}px`;
  }

  applyScale();
  window.addEventListener('resize', applyScale);
}

// === Game Reset ===

/**
 * Returns a fresh game state object for starting or restarting the game.
 * Pure function — takes the current high score and returns a complete initial state.
 * @param {number} [highScore=0] - The current high score to preserve
 * @returns {{ state: string, ghosty: object, pipes: Array, collectibles: Array, score: { current: number, high: number }, framesSinceLastPipe: number }}
 */
export function resetGame(highScore = 0) {
  return {
    state: GameState.PLAYING,
    ghosty: createGhosty(),
    pipes: [],
    collectibles: [],
    score: createScoreState(highScore),
    framesSinceLastPipe: 0
  };
}

// === Main Game Initialization and Loop ===

if (typeof document !== 'undefined') {
  const canvas = document.getElementById('gameCanvas');
  if (canvas) {
    const ctx = canvas.getContext('2d');

    // Load ghosty sprite
    const ghostyImage = new Image();
    ghostyImage.src = 'assets/ghosty.png';

    // Create managers
    const renderer = new Renderer(ctx, ghostyImage);
    const audioManager = new AudioManager();
    const highScoreManager = new HighScoreManager();

    // Initialize game state — start in START state
    let game = resetGame(highScoreManager.load());
    game.state = GameState.START;

    // Input handler with callbacks
    const inputHandler = new InputHandler(canvas, {
      onStart: () => {
        game = resetGame(game.score.high);
        game.state = GameState.PLAYING;
        inputHandler.setGameState(GameState.PLAYING);
      },
      onFlap: () => {
        game.ghosty = applyFlap(game.ghosty);
        audioManager.playJump();
      },
      onRestart: () => {
        game = resetGame(game.score.high);
        game.state = GameState.PLAYING;
        inputHandler.setGameState(GameState.PLAYING);
      },
    });

    // Fixed timestep: target 60 logical updates per second
    const FIXED_DT = 1000 / 60; // ~16.67ms per tick
    let lastTime = 0;
    let accumulator = 0;

    function gameLoop(timestamp) {
      if (lastTime === 0) { lastTime = timestamp; }
      const rawDelta = timestamp - lastTime;
      lastTime = timestamp;
      // Cap accumulated time to prevent spiral of death after tab-switch
      accumulator += Math.min(rawDelta, 200);

      // === Update Phase (fixed timestep) ===
      while (accumulator >= FIXED_DT) {
        accumulator -= FIXED_DT;

        if (game.state === GameState.PLAYING) {
          // Apply gravity
          game.ghosty = applyGravity(game.ghosty);

          // Pipe spawning (frame-based counter at fixed rate)
          game.framesSinceLastPipe += 1;
          if (game.framesSinceLastPipe >= PIPE_SPAWN_INTERVAL) {
            const { pipe, collectible } = generatePipePair(CANVAS_WIDTH);
            game.pipes = [...game.pipes, pipe];
            if (collectible) {
              game.collectibles = [...game.collectibles, collectible];
            }
            game.framesSinceLastPipe = 0;
          }

          // Update pipes (scroll left, remove off-screen)
          game.pipes = updatePipes(game.pipes);

          // Process collectibles
          const collectibleResult = processCollectibles(game.collectibles, game.ghosty, game.score.current);
          game.collectibles = collectibleResult.collectibles;
          game.score.current = collectibleResult.score;

          // Check collisions
          if (checkCollisions(game.ghosty, game.pipes, CANVAS_HEIGHT, SCORE_BAR_HEIGHT)) {
            game.state = GameState.GAME_OVER;
            inputHandler.setGameState(GameState.GAME_OVER);
            audioManager.playGameOver();
            game.score.high = updateHighScore(game.score.current, game.score.high);
            highScoreManager.save(game.score.high);
            accumulator = 0; // stop processing ticks after game over
            break;
          } else {
            // Update score for passed pipes
            const scoreResult = updateScore(game.score.current, game.pipes, game.ghosty);
            game.score.current = scoreResult.score;
            game.pipes = scoreResult.pipes;

            // Update high score
            game.score.high = updateHighScore(game.score.current, game.score.high);
          }
        }
      }

      // === Render Phase (always, regardless of state) ===
      renderer.clear();
      renderer.drawBackground();

      // Draw all pipes
      for (const pipe of game.pipes) {
        renderer.drawPipe(pipe);
      }

      // Draw all collectibles
      for (const collectible of game.collectibles) {
        renderer.drawCollectible(collectible);
      }

      // Draw ghosty
      renderer.drawGhosty(game.ghosty);

      // Draw score bar
      renderer.drawScoreBar(formatScore(game.score.current, game.score.high));

      // Draw overlays based on state
      if (game.state === GameState.START) {
        renderer.drawOverlay([
          'Flappy Kiro',
          'Click or press Space to start',
        ]);
      } else if (game.state === GameState.GAME_OVER) {
        renderer.drawOverlay([
          'Game Over',
          `Score: ${game.score.current}`,
          'Click or press Space to restart',
        ]);
      }

      // Request next frame
      requestAnimationFrame(gameLoop);
    }

    // Scale canvas to fit window
    scaleCanvas(canvas);

    // Start the loop
    requestAnimationFrame(gameLoop);
  }
}
