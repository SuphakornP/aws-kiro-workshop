import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import fc from 'fast-check';
import * as Game from './game.js';
import { applyGravity, GRAVITY, applyFlap, FLAP_STRENGTH, updatePipes, PIPE_SPEED, PIPE_WIDTH, generatePipePair, createPipe, createCollectible, PIPE_GAP, CANVAS_WIDTH, CANVAS_HEIGHT, SCORE_BAR_HEIGHT, PIPE_CAP_HEIGHT, checkAABBCollision, checkCollisions, updateScore, GHOSTY_X, processCollectibles, COLLECTIBLE_BONUS, formatScore, updateHighScore, AudioManager, HighScoreManager, HIGH_SCORE_KEY, InputHandler, GameState, resetGame } from './game.js';

describe('Flappy Kiro', () => {
  it('should have test infrastructure working', () => {
    expect(true).toBe(true);
  });

  it('should import game module exports', () => {
    expect(Game.GameState).toBeDefined();
    expect(Game.createGhosty).toBeTypeOf('function');
    expect(Game.createPipe).toBeTypeOf('function');
    expect(Game.createCollectible).toBeTypeOf('function');
    expect(Game.createScoreState).toBeTypeOf('function');
  });

  it('should have fast-check available', () => {
    fc.assert(
      fc.property(fc.integer(), (n) => {
        return typeof n === 'number';
      })
    );
  });
});

describe('Physics', () => {
  /**
   * Feature: flappy-kiro, Property 1: Gravity increases velocity and updates position
   * Validates: Requirements 2.1
   */
  it('Property 1: Gravity increases velocity and updates position', () => {
    fc.assert(
      fc.property(
        fc.record({
          x: fc.constant(Game.GHOSTY_X),
          y: fc.float({ min: -1000, max: 1000, noNaN: true }),
          width: fc.constant(34),
          height: fc.constant(34),
          velocity: fc.float({ min: -50, max: 50, noNaN: true }),
        }),
        (ghosty) => {
          const result = applyGravity(ghosty);

          expect(result.velocity).toBe(ghosty.velocity + GRAVITY);
          expect(result.y).toBe(ghosty.y + result.velocity);
          expect(result.x).toBe(ghosty.x);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Feature: flappy-kiro, Property 2: Flap sets velocity to flap strength
   * Validates: Requirements 2.2
   */
  it('Property 2: Flap sets velocity to flap strength', () => {
    fc.assert(
      fc.property(
        fc.record({
          x: fc.constant(Game.GHOSTY_X),
          y: fc.float({ min: -1000, max: 1000, noNaN: true }),
          width: fc.constant(34),
          height: fc.constant(34),
          velocity: fc.float({ min: -50, max: 50, noNaN: true }),
        }),
        (ghosty) => {
          const result = applyFlap(ghosty);

          expect(result.velocity).toBe(FLAP_STRENGTH);
          expect(result.y).toBe(ghosty.y);
          expect(result.x).toBe(ghosty.x);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Feature: flappy-kiro, Property 3: Ghosty horizontal position is invariant
   * Validates: Requirements 2.5
   */
  it('Property 3: Ghosty horizontal position is invariant', () => {
    fc.assert(
      fc.property(
        fc.array(fc.boolean(), { minLength: 1, maxLength: 50 }),
        (steps) => {
          let ghosty = {
            x: Game.GHOSTY_X,
            y: Game.CANVAS_HEIGHT / 2,
            width: 34,
            height: 34,
            velocity: 0,
          };

          for (const isFlap of steps) {
            ghosty = isFlap ? applyFlap(ghosty) : applyGravity(ghosty);
          }

          expect(ghosty.x).toBe(Game.GHOSTY_X);
        }
      ),
      { numRuns: 100 }
    );
  });
});

describe('Pipes', () => {
  /**
   * Feature: flappy-kiro, Property 4: Pipes scroll left by constant speed
   * Validates: Requirements 3.2
   */
  it('Property 4: Pipes scroll left by constant speed', () => {
    const pipeArb = fc.record({
      x: fc.float({ min: 100, max: 1000, noNaN: true }),
      width: fc.constant(PIPE_WIDTH),
      topHeight: fc.float({ min: 40, max: 400, noNaN: true }),
      bottomY: fc.float({ min: 200, max: 560, noNaN: true }),
      gapSize: fc.constant(140),
      passed: fc.boolean(),
      capHeight: fc.constant(20),
    });

    fc.assert(
      fc.property(
        fc.array(pipeArb, { minLength: 1, maxLength: 20 }),
        (pipes) => {
          const result = updatePipes(pipes);

          for (const updatedPipe of result) {
            const original = pipes.find(
              (p) => Math.abs(p.x - PIPE_SPEED - updatedPipe.x) < 1e-6
            );
            expect(original).toBeDefined();
            expect(updatedPipe.x).toBeCloseTo(original.x - PIPE_SPEED, 5);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Feature: flappy-kiro, Property 5: Pipe pair gap structural invariant
   * Validates: Requirements 3.3
   */
  it('Property 5: Pipe pair gap structural invariant', () => {
    fc.assert(
      fc.property(
        fc.float({ min: 0, max: CANVAS_WIDTH * 3, noNaN: true }),
        (x) => {
          const { pipe } = generatePipePair(x);
          const gap = pipe.bottomY - pipe.topHeight;

          expect(gap).toBeCloseTo(PIPE_GAP, 10);
        }
      ),
      { numRuns: 100 }
    );
  });
});

describe('Collectibles', () => {
  /**
   * Feature: flappy-kiro, Property 7: Collectible spawns within pipe gap
   * Validates: Requirements 4.1
   */
  it('Property 7: Collectible spawns within pipe gap', () => {
    const minTopHeight = PIPE_CAP_HEIGHT + 20;
    const maxTopHeight = CANVAS_HEIGHT - SCORE_BAR_HEIGHT - PIPE_GAP - PIPE_CAP_HEIGHT - 20;

    const pipeArb = fc.float({ min: minTopHeight, max: maxTopHeight, noNaN: true }).map(
      (topHeight) => ({
        x: 400,
        width: PIPE_WIDTH,
        topHeight,
        bottomY: topHeight + PIPE_GAP,
        gapSize: PIPE_GAP,
        passed: false,
        capHeight: PIPE_CAP_HEIGHT,
      })
    );

    fc.assert(
      fc.property(pipeArb, (pipe) => {
        const collectible = createCollectible(pipe);

        expect(collectible.y).toBeGreaterThanOrEqual(pipe.topHeight);
        expect(collectible.y + collectible.height).toBeLessThanOrEqual(pipe.bottomY);
      }),
      { numRuns: 100 }
    );
  });
});

describe('Collision Detection', () => {
  const rectArb = fc.record({
    x: fc.float({ min: -500, max: 500, noNaN: true }),
    y: fc.float({ min: -500, max: 500, noNaN: true }),
    width: fc.float({ min: 1, max: 200, noNaN: true }),
    height: fc.float({ min: 1, max: 200, noNaN: true }),
  });

  /**
   * Feature: flappy-kiro, Property 9: AABB collision detection correctness
   * Validates: Requirements 5.1
   */
  it('Property 9: AABB collision detection correctness', () => {
    fc.assert(
      fc.property(rectArb, rectArb, (rectA, rectB) => {
        const result = checkAABBCollision(rectA, rectB);

        // Independently compute expected overlap: no separating axis on x or y
        const overlapX = rectA.x < rectB.x + rectB.width && rectA.x + rectA.width > rectB.x;
        const overlapY = rectA.y < rectB.y + rectB.height && rectA.y + rectA.height > rectB.y;
        const expected = overlapX && overlapY;

        expect(result).toBe(expected);
      }),
      { numRuns: 100 }
    );
  });

  /**
   * Feature: flappy-kiro, Property 9: AABB collision detection correctness (reflexive)
   * Validates: Requirements 5.1
   */
  it('Property 9: A rectangle always collides with itself (reflexive)', () => {
    fc.assert(
      fc.property(rectArb, (rect) => {
        expect(checkAABBCollision(rect, rect)).toBe(true);
      }),
      { numRuns: 100 }
    );
  });
});

describe('checkCollisions', () => {
  const makeGhosty = (y) => ({ x: 80, y, width: 34, height: 34 });
  const makePipe = (x, topHeight, bottomY) => ({
    x,
    width: PIPE_WIDTH,
    topHeight,
    bottomY,
    gapSize: PIPE_GAP,
    passed: false,
    capHeight: PIPE_CAP_HEIGHT,
  });

  // Requirement 5.3: above canvas top
  it('returns true when Ghosty is above the canvas top', () => {
    const ghosty = makeGhosty(-1);
    expect(checkCollisions(ghosty, [], CANVAS_HEIGHT, SCORE_BAR_HEIGHT)).toBe(true);
  });

  // Requirement 5.4: below score bar
  it('returns true when Ghosty is below the score bar boundary', () => {
    // Just above boundary: y + height == canvasHeight - scoreBarHeight (not exceeding)
    const ghostySafe = makeGhosty(CANVAS_HEIGHT - SCORE_BAR_HEIGHT - 34);
    expect(checkCollisions(ghostySafe, [], CANVAS_HEIGHT, SCORE_BAR_HEIGHT)).toBe(false);

    // Exactly touching: y + height > canvasHeight - scoreBarHeight
    const ghostyBelow = makeGhosty(CANVAS_HEIGHT - SCORE_BAR_HEIGHT);
    expect(checkCollisions(ghostyBelow, [], CANVAS_HEIGHT, SCORE_BAR_HEIGHT)).toBe(true);
  });

  // Requirement 5.2: collision with top pipe
  it('returns true when Ghosty collides with a top pipe', () => {
    const pipe = makePipe(80, 200, 340);
    const ghosty = makeGhosty(180); // inside top pipe area
    expect(checkCollisions(ghosty, [pipe], CANVAS_HEIGHT, SCORE_BAR_HEIGHT)).toBe(true);
  });

  // Requirement 5.2: collision with bottom pipe
  it('returns true when Ghosty collides with a bottom pipe', () => {
    const pipe = makePipe(80, 200, 340);
    const ghosty = makeGhosty(350); // inside bottom pipe area
    expect(checkCollisions(ghosty, [pipe], CANVAS_HEIGHT, SCORE_BAR_HEIGHT)).toBe(true);
  });

  // No collision: Ghosty in the gap
  it('returns false when Ghosty is safely in the gap', () => {
    const pipe = makePipe(80, 200, 340);
    const ghosty = makeGhosty(250); // in the gap between 200 and 340
    expect(checkCollisions(ghosty, [pipe], CANVAS_HEIGHT, SCORE_BAR_HEIGHT)).toBe(false);
  });

  // No collision: no pipes, Ghosty in bounds
  it('returns false when there are no pipes and Ghosty is in bounds', () => {
    const ghosty = makeGhosty(300);
    expect(checkCollisions(ghosty, [], CANVAS_HEIGHT, SCORE_BAR_HEIGHT)).toBe(false);
  });

  // Pipe far away: no collision
  it('returns false when pipes are far from Ghosty horizontally', () => {
    const pipe = makePipe(300, 200, 340);
    const ghosty = makeGhosty(100); // would overlap top pipe vertically, but not horizontally
    expect(checkCollisions(ghosty, [pipe], CANVAS_HEIGHT, SCORE_BAR_HEIGHT)).toBe(false);
  });
});

describe('updateScore', () => {
  const ghosty = { x: GHOSTY_X, y: 300, width: 34, height: 34 };

  const makePipe = (x, passed = false) => ({
    x,
    width: PIPE_WIDTH,
    topHeight: 200,
    bottomY: 340,
    gapSize: PIPE_GAP,
    passed,
    capHeight: PIPE_CAP_HEIGHT,
  });

  it('increments score when Ghosty passes a pipe', () => {
    // Pipe is behind Ghosty (ghosty.x > pipe.x + pipe.width)
    const pipe = makePipe(0); // x=0, width=52 → right edge at 52, ghosty.x=80
    const result = updateScore(0, [pipe], ghosty);
    expect(result.score).toBe(1);
    expect(result.pipes[0].passed).toBe(true);
  });

  it('does not increment score for already-passed pipes', () => {
    const pipe = makePipe(0, true);
    const result = updateScore(5, [pipe], ghosty);
    expect(result.score).toBe(5);
    expect(result.pipes[0].passed).toBe(true);
  });

  it('does not increment score for pipes ahead of Ghosty', () => {
    const pipe = makePipe(200); // far ahead
    const result = updateScore(0, [pipe], ghosty);
    expect(result.score).toBe(0);
    expect(result.pipes[0].passed).toBe(false);
  });

  it('handles multiple pipes, only scoring unpassed ones behind Ghosty', () => {
    const pipes = [
      makePipe(0),        // behind, not passed → should score
      makePipe(0, true),  // behind, already passed → no score
      makePipe(200),      // ahead → no score
    ];
    const result = updateScore(2, pipes, ghosty);
    expect(result.score).toBe(3);
    expect(result.pipes[0].passed).toBe(true);
    expect(result.pipes[1].passed).toBe(true);
    expect(result.pipes[2].passed).toBe(false);
  });

  it('returns empty pipes array when given empty pipes', () => {
    const result = updateScore(0, [], ghosty);
    expect(result.score).toBe(0);
    expect(result.pipes).toEqual([]);
  });

  it('does not mutate the original pipes array or pipe objects', () => {
    const pipe = makePipe(0);
    const pipes = [pipe];
    const result = updateScore(0, pipes, ghosty);
    // Original should be unchanged
    expect(pipes[0].passed).toBe(false);
    expect(pipe.passed).toBe(false);
    // Result should be new objects
    expect(result.pipes[0]).not.toBe(pipe);
    expect(result.pipes).not.toBe(pipes);
  });

  /**
   * Feature: flappy-kiro, Property 10: Score increments exactly once per pipe passed
   * Validates: Requirements 6.1
   */
  it('Property 10: Score increments exactly once per pipe passed', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.float({ min: -100, max: 500, noNaN: true }),
          { minLength: 0, maxLength: 20 }
        ),
        (xPositions) => {
          const ghosty = { x: GHOSTY_X, y: 300, width: 34, height: 34 };
          const pipes = xPositions.map(x => ({
            x,
            width: PIPE_WIDTH,
            topHeight: 200,
            bottomY: 340,
            gapSize: PIPE_GAP,
            passed: false,
            capHeight: PIPE_CAP_HEIGHT,
          }));

          // Count how many pipes Ghosty has passed (pipe right edge behind Ghosty x)
          const expectedPassedCount = pipes.filter(p => ghosty.x > p.x + p.width).length;

          // First call: score should equal the count of passed pipes
          const result = updateScore(0, pipes, ghosty);
          expect(result.score).toBe(expectedPassedCount);

          // Second call on the result: score should NOT increase (pipes already marked passed)
          const result2 = updateScore(result.score, result.pipes, ghosty);
          expect(result2.score).toBe(expectedPassedCount);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Feature: flappy-kiro, Property 11: Score format string
   * Validates: Requirements 6.2
   */
  it('Property 11: Score format string', () => {
    fc.assert(
      fc.property(
        fc.nat(),
        fc.nat(),
        (current, high) => {
          const result = formatScore(current, high);
          expect(result).toBe(`Score: ${current} | High: ${high}`);
        }
      ),
      { numRuns: 100 }
    );
  });
});

describe('processCollectibles', () => {
  const makeGhosty = (x, y) => ({ x, y, width: 34, height: 34 });
  const makeCollectible = (x, y, collected = false) => ({
    x, y, width: 20, height: 20, collected
  });

  it('awards bonus and marks collected when ghosty overlaps a collectible', () => {
    const ghosty = makeGhosty(100, 200);
    const collectible = makeCollectible(105, 205); // overlapping
    const result = processCollectibles([collectible], ghosty, 0);
    expect(result.score).toBe(COLLECTIBLE_BONUS);
    expect(result.collectibles[0].collected).toBe(true);
  });

  it('does not award bonus for already-collected collectibles', () => {
    const ghosty = makeGhosty(100, 200);
    const collectible = makeCollectible(105, 205, true); // already collected
    const result = processCollectibles([collectible], ghosty, 5);
    expect(result.score).toBe(5);
  });

  it('does not award bonus when ghosty does not overlap', () => {
    const ghosty = makeGhosty(100, 200);
    const collectible = makeCollectible(300, 200); // far away
    const result = processCollectibles([collectible], ghosty, 0);
    expect(result.score).toBe(0);
    expect(result.collectibles[0].collected).toBe(false);
  });

  it('removes off-screen collectibles (right edge < 0)', () => {
    const ghosty = makeGhosty(100, 200);
    const offScreen = makeCollectible(-25, 200); // x + width = -5 < 0
    const onScreen = makeCollectible(50, 200);
    const result = processCollectibles([offScreen, onScreen], ghosty, 0);
    expect(result.collectibles).toHaveLength(1);
    expect(result.collectibles[0].x).toBe(50);
  });

  it('does not mutate input objects', () => {
    const ghosty = makeGhosty(100, 200);
    const collectible = makeCollectible(105, 205);
    const collectibles = [collectible];
    const result = processCollectibles(collectibles, ghosty, 0);
    // Original should be unchanged
    expect(collectible.collected).toBe(false);
    expect(collectibles).toHaveLength(1);
    // Result should be new objects
    expect(result.collectibles[0]).not.toBe(collectible);
  });

  it('handles empty collectibles array', () => {
    const ghosty = makeGhosty(100, 200);
    const result = processCollectibles([], ghosty, 10);
    expect(result.score).toBe(10);
    expect(result.collectibles).toEqual([]);
  });

  it('awards bonus for multiple overlapping collectibles', () => {
    const ghosty = makeGhosty(100, 200);
    const c1 = makeCollectible(105, 205);
    const c2 = makeCollectible(110, 210);
    const result = processCollectibles([c1, c2], ghosty, 0);
    expect(result.score).toBe(COLLECTIBLE_BONUS * 2);
    expect(result.collectibles[0].collected).toBe(true);
    expect(result.collectibles[1].collected).toBe(true);
  });

  /**
   * Feature: flappy-kiro, Property 8: Collectible collection awards bonus and removes item
   * Validates: Requirements 4.3
   */
  it('Property 8: Collectible collection awards bonus and removes item', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 500 }),
        fc.array(
          fc.record({
            dx: fc.integer({ min: 0, max: 20 }),
            dy: fc.integer({ min: 0, max: 20 }),
          }),
          { minLength: 1, maxLength: 10 }
        ),
        (initialScore, offsets) => {
          // Place ghosty at a fixed position
          const ghosty = { x: 100, y: 200, width: 34, height: 34 };

          // Generate collectibles that overlap with ghosty by placing them
          // at ghosty's position plus small offsets (guaranteed overlap)
          const collectibles = offsets.map(({ dx, dy }) => ({
            x: ghosty.x + dx,
            y: ghosty.y + dy,
            width: 20,
            height: 20,
            collected: false,
          }));

          const result = processCollectibles(collectibles, ghosty, initialScore);

          // Score should increase by exactly COLLECTIBLE_BONUS per overlapping collectible
          const expectedScore = initialScore + collectibles.length * COLLECTIBLE_BONUS;
          expect(result.score).toBe(expectedScore);

          // All overlapping collectibles should be marked as collected
          for (const c of result.collectibles) {
            expect(c.collected).toBe(true);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});

describe('Entity Cleanup', () => {
  /**
   * Feature: flappy-kiro, Property 6: Off-screen entity cleanup
   * Validates: Requirements 3.5, 4.4
   */

  const pipeArb = fc.record({
    x: fc.float({ min: -200, max: 600, noNaN: true }),
    width: fc.constant(PIPE_WIDTH),
    topHeight: fc.float({ min: 40, max: 400, noNaN: true }),
    bottomY: fc.float({ min: 200, max: 560, noNaN: true }),
    gapSize: fc.constant(140),
    passed: fc.boolean(),
    capHeight: fc.constant(20),
  });

  it('Property 6a: Off-screen pipes are removed and on-screen pipes are retained by updatePipes', () => {
    fc.assert(
      fc.property(
        fc.array(pipeArb, { minLength: 1, maxLength: 20 }),
        (pipes) => {
          const result = updatePipes(pipes);

          // After updatePipes, each pipe's x is shifted left by PIPE_SPEED.
          // Classify original pipes by whether they'd be off-screen after the shift.
          const shiftedOffScreen = pipes.filter(p => (p.x - PIPE_SPEED) + p.width < 0);
          const shiftedOnScreen = pipes.filter(p => (p.x - PIPE_SPEED) + p.width >= 0);

          // All off-screen pipes should be removed
          expect(result.length).toBe(shiftedOnScreen.length);

          // Every retained pipe should correspond to an on-screen original
          for (const updatedPipe of result) {
            expect(updatedPipe.x + updatedPipe.width).toBeGreaterThanOrEqual(0);
          }

          // No off-screen pipe should remain
          for (const updatedPipe of result) {
            // The pipe's right edge must be >= 0
            expect(updatedPipe.x + updatedPipe.width >= 0).toBe(true);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it('Property 6b: Off-screen collectibles are removed and on-screen collectibles are retained by processCollectibles', () => {
    const collectibleArb = fc.record({
      x: fc.float({ min: -200, max: 600, noNaN: true }),
      y: fc.float({ min: 50, max: 500, noNaN: true }),
      width: fc.constant(20),
      height: fc.constant(20),
      collected: fc.constant(false),
    });

    fc.assert(
      fc.property(
        fc.array(collectibleArb, { minLength: 1, maxLength: 20 }),
        (collectibles) => {
          // Place ghosty far away so it doesn't overlap any collectible
          const ghosty = { x: -9999, y: -9999, width: 34, height: 34 };

          const result = processCollectibles(collectibles, ghosty, 0);

          const expectedOnScreen = collectibles.filter(c => c.x + c.width >= 0);
          const expectedOffScreen = collectibles.filter(c => c.x + c.width < 0);

          // On-screen collectibles should all be retained
          expect(result.collectibles.length).toBe(expectedOnScreen.length);

          // Score should remain unchanged (no overlaps)
          expect(result.score).toBe(0);

          // Every retained collectible should be on-screen
          for (const c of result.collectibles) {
            expect(c.x + c.width >= 0).toBe(true);
          }

          // No off-screen collectible should remain
          for (const c of result.collectibles) {
            expect(c.x + c.width).toBeGreaterThanOrEqual(0);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});

describe('High Score', () => {
  /**
   * Feature: flappy-kiro, Property 12: High score monotonically increases
   * Validates: Requirements 6.4
   */
  it('Property 12: High score monotonically increases', () => {
    fc.assert(
      fc.property(
        fc.nat({ max: 10000 }),
        fc.array(fc.nat({ max: 10000 }), { minLength: 1, maxLength: 50 }),
        (initialHigh, scores) => {
          let high = initialHigh;

          for (const score of scores) {
            const newHigh = updateHighScore(score, high);

            // High score never decreases
            expect(newHigh).toBeGreaterThanOrEqual(high);

            // High score is always >= the initial high score
            expect(newHigh).toBeGreaterThanOrEqual(initialHigh);

            high = newHigh;
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  // === AudioManager Tests ===

  describe('AudioManager', () => {
    let originalAudio;

    beforeEach(() => {
      originalAudio = globalThis.Audio;
      globalThis.Audio = class MockAudio {
        constructor(src) {
          this.src = src;
          this.preload = '';
          this.currentTime = 0;
        }
        play() {
          return Promise.resolve();
        }
      };
    });

    afterEach(() => {
      globalThis.Audio = originalAudio;
    });

    it('should create Audio elements with correct sources', () => {
      const audio = new AudioManager();
      expect(audio.jumpSound.src).toBe('assets/jump.wav');
      expect(audio.gameOverSound.src).toBe('assets/game_over.wav');
    });

    it('should set preload to auto on both sounds', () => {
      const audio = new AudioManager();
      expect(audio.jumpSound.preload).toBe('auto');
      expect(audio.gameOverSound.preload).toBe('auto');
    });

    it('playJump should reset currentTime to 0 and call play', () => {
      const audio = new AudioManager();
      audio.jumpSound.currentTime = 5;
      const playSpy = vi.spyOn(audio.jumpSound, 'play').mockReturnValue(Promise.resolve());
      audio.playJump();
      expect(audio.jumpSound.currentTime).toBe(0);
      expect(playSpy).toHaveBeenCalled();
    });

    it('playGameOver should reset currentTime to 0 and call play', () => {
      const audio = new AudioManager();
      audio.gameOverSound.currentTime = 5;
      const playSpy = vi.spyOn(audio.gameOverSound, 'play').mockReturnValue(Promise.resolve());
      audio.playGameOver();
      expect(audio.gameOverSound.currentTime).toBe(0);
      expect(playSpy).toHaveBeenCalled();
    });

    it('playJump should handle autoplay restriction errors gracefully', () => {
      const audio = new AudioManager();
      vi.spyOn(audio.jumpSound, 'play').mockReturnValue(Promise.reject(new Error('Autoplay blocked')));
      // Should not throw
      expect(() => audio.playJump()).not.toThrow();
    });

    it('playGameOver should handle autoplay restriction errors gracefully', () => {
      const audio = new AudioManager();
      vi.spyOn(audio.gameOverSound, 'play').mockReturnValue(Promise.reject(new Error('Autoplay blocked')));
      // Should not throw
      expect(() => audio.playGameOver()).not.toThrow();
    });
  });

  // === HighScoreManager Tests ===

  describe('HighScoreManager', () => {
    let originalLocalStorage;

    beforeEach(() => {
      // Create a simple in-memory localStorage mock
      const store = {};
      originalLocalStorage = globalThis.localStorage;
      Object.defineProperty(globalThis, 'localStorage', {
        value: {
          getItem: vi.fn((key) => (key in store ? store[key] : null)),
          setItem: vi.fn((key, value) => { store[key] = value; }),
          removeItem: vi.fn((key) => { delete store[key]; }),
        },
        writable: true,
        configurable: true,
      });
    });

    afterEach(() => {
      Object.defineProperty(globalThis, 'localStorage', {
        value: originalLocalStorage,
        writable: true,
        configurable: true,
      });
    });

    it('load returns 0 when no high score is stored', () => {
      const mgr = new HighScoreManager();
      expect(mgr.load()).toBe(0);
    });

    it('load returns the stored high score as an integer', () => {
      localStorage.setItem(HIGH_SCORE_KEY, '42');
      const mgr = new HighScoreManager();
      expect(mgr.load()).toBe(42);
    });

    it('load returns 0 when stored value is not a valid number', () => {
      localStorage.setItem(HIGH_SCORE_KEY, 'notanumber');
      const mgr = new HighScoreManager();
      expect(mgr.load()).toBe(0);
    });

    it('save writes the score to localStorage', () => {
      const mgr = new HighScoreManager();
      mgr.save(99);
      expect(localStorage.setItem).toHaveBeenCalledWith(HIGH_SCORE_KEY, '99');
    });

    it('load returns 0 when localStorage.getItem throws', () => {
      localStorage.getItem = vi.fn(() => { throw new Error('blocked'); });
      const mgr = new HighScoreManager();
      expect(mgr.load()).toBe(0);
    });

    it('save silently catches errors when localStorage.setItem throws', () => {
      localStorage.setItem = vi.fn(() => { throw new Error('storage full'); });
      const mgr = new HighScoreManager();
      expect(() => mgr.save(10)).not.toThrow();
    });
  });
});


describe('InputHandler', () => {
  let canvas;
  let callbacks;
  let handler;
  let docListeners;
  let originalDocument;

  beforeEach(() => {
    // Mock document.addEventListener for keydown
    docListeners = {};
    originalDocument = globalThis.document;
    globalThis.document = {
      addEventListener: vi.fn((event, fn) => {
        docListeners[event] = fn;
      }),
    };

    // Minimal canvas mock with addEventListener
    canvas = {
      _listeners: {},
      addEventListener: vi.fn((event, fn) => {
        canvas._listeners[event] = fn;
      }),
    };
    callbacks = {
      onStart: vi.fn(),
      onFlap: vi.fn(),
      onRestart: vi.fn(),
    };
    handler = new InputHandler(canvas, callbacks);
  });

  afterEach(() => {
    globalThis.document = originalDocument;
  });

  it('registers click listener on canvas and keydown listener on document', () => {
    expect(canvas.addEventListener).toHaveBeenCalledWith('click', expect.any(Function));
    expect(document.addEventListener).toHaveBeenCalledWith('keydown', expect.any(Function));
  });

  it('calls onStart when state is START and canvas is clicked', () => {
    handler.setGameState(GameState.START);
    canvas._listeners['click']();
    expect(callbacks.onStart).toHaveBeenCalledTimes(1);
    expect(callbacks.onFlap).not.toHaveBeenCalled();
    expect(callbacks.onRestart).not.toHaveBeenCalled();
  });

  it('calls onFlap when state is PLAYING and canvas is clicked', () => {
    handler.setGameState(GameState.PLAYING);
    canvas._listeners['click']();
    expect(callbacks.onFlap).toHaveBeenCalledTimes(1);
    expect(callbacks.onStart).not.toHaveBeenCalled();
    expect(callbacks.onRestart).not.toHaveBeenCalled();
  });

  it('calls onRestart when state is GAME_OVER and canvas is clicked', () => {
    handler.setGameState(GameState.GAME_OVER);
    canvas._listeners['click']();
    expect(callbacks.onRestart).toHaveBeenCalledTimes(1);
    expect(callbacks.onStart).not.toHaveBeenCalled();
    expect(callbacks.onFlap).not.toHaveBeenCalled();
  });

  it('calls onStart when state is START and Space key is pressed', () => {
    handler.setGameState(GameState.START);
    docListeners['keydown']({ code: 'Space', key: ' ', preventDefault: vi.fn() });
    expect(callbacks.onStart).toHaveBeenCalledTimes(1);
  });

  it('calls onFlap when state is PLAYING and Space key is pressed', () => {
    handler.setGameState(GameState.PLAYING);
    docListeners['keydown']({ code: 'Space', key: ' ', preventDefault: vi.fn() });
    expect(callbacks.onFlap).toHaveBeenCalledTimes(1);
  });

  it('calls onRestart when state is GAME_OVER and Space key is pressed', () => {
    handler.setGameState(GameState.GAME_OVER);
    docListeners['keydown']({ code: 'Space', key: ' ', preventDefault: vi.fn() });
    expect(callbacks.onRestart).toHaveBeenCalledTimes(1);
  });

  it('does not dispatch on non-Space key presses', () => {
    handler.setGameState(GameState.PLAYING);
    docListeners['keydown']({ code: 'KeyA', key: 'a', preventDefault: vi.fn() });
    expect(callbacks.onFlap).not.toHaveBeenCalled();
    expect(callbacks.onStart).not.toHaveBeenCalled();
    expect(callbacks.onRestart).not.toHaveBeenCalled();
  });

  it('defaults to START state on construction', () => {
    canvas._listeners['click']();
    expect(callbacks.onStart).toHaveBeenCalledTimes(1);
  });

  it('setGameState updates the dispatched callback', () => {
    handler.setGameState(GameState.PLAYING);
    canvas._listeners['click']();
    expect(callbacks.onFlap).toHaveBeenCalledTimes(1);

    handler.setGameState(GameState.GAME_OVER);
    canvas._listeners['click']();
    expect(callbacks.onRestart).toHaveBeenCalledTimes(1);
  });
});

describe('scaleCanvas', () => {
  let canvas;
  let resizeHandler;
  let origWindow;

  beforeEach(() => {
    canvas = {
      style: {},
    };

    resizeHandler = null;

    // Create a window mock on globalThis
    origWindow = globalThis.window;
    globalThis.window = {
      innerWidth: 800,
      innerHeight: 600,
      addEventListener: vi.fn((event, fn) => {
        if (event === 'resize') resizeHandler = fn;
      }),
    };
  });

  afterEach(() => {
    globalThis.window = origWindow;
  });

  it('applies CSS transform scale and positions the canvas', () => {
    const { scaleCanvas } = require('./game.js');
    scaleCanvas(canvas);

    // 800/400 = 2, 600/600 = 1 → scale = 1
    expect(canvas.style.transform).toBe('scale(1)');
    expect(canvas.style.transformOrigin).toBe('top left');
    expect(canvas.style.position).toBe('absolute');
    // Centered: (800 - 400*1)/2 = 200, (600 - 600*1)/2 = 0
    expect(canvas.style.left).toBe('200px');
    expect(canvas.style.top).toBe('0px');
  });

  it('registers a resize event listener on window', () => {
    const { scaleCanvas } = require('./game.js');
    scaleCanvas(canvas);
    expect(window.addEventListener).toHaveBeenCalledWith('resize', expect.any(Function));
    expect(resizeHandler).toBeTypeOf('function');
  });

  it('re-scales on resize', () => {
    const { scaleCanvas } = require('./game.js');
    scaleCanvas(canvas);

    // Simulate resize to a wider window
    window.innerWidth = 1200;
    window.innerHeight = 900;
    resizeHandler();

    // 1200/400 = 3, 900/600 = 1.5 → scale = 1.5
    expect(canvas.style.transform).toBe('scale(1.5)');
    // Centered: (1200 - 400*1.5)/2 = 300, (900 - 600*1.5)/2 = 0
    expect(canvas.style.left).toBe('300px');
    expect(canvas.style.top).toBe('0px');
  });

  it('uses the smaller scale factor to maintain aspect ratio', () => {
    // Tall narrow window: width constrains
    window.innerWidth = 200;
    window.innerHeight = 1200;

    const { scaleCanvas } = require('./game.js');
    scaleCanvas(canvas);

    // 200/400 = 0.5, 1200/600 = 2 → scale = 0.5
    expect(canvas.style.transform).toBe('scale(0.5)');
  });
});

describe('Game Reset', () => {
  /**
   * Feature: flappy-kiro, Property 13: Game reset clears all state
   * Validates: Requirements 8.4
   */
  it('Property 13: Game reset clears all state', () => {
    fc.assert(
      fc.property(
        fc.nat({ max: 10000 }),
        (highScore) => {
          const result = resetGame(highScore);

          expect(result.state).toBe(GameState.PLAYING);
          expect(result.ghosty.x).toBe(GHOSTY_X);
          expect(result.ghosty.y).toBe(CANVAS_HEIGHT / 2);
          expect(result.ghosty.velocity).toBe(0);
          expect(result.pipes).toEqual([]);
          expect(result.collectibles).toEqual([]);
          expect(result.score.current).toBe(0);
          expect(result.score.high).toBe(highScore);
          expect(result.framesSinceLastPipe).toBe(0);
        }
      ),
      { numRuns: 100 }
    );
  });
});
