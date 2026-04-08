# Implementation Plan: Flappy Kiro

## Overview

Build a Flappy Bird-style browser game using HTML5 Canvas and vanilla JavaScript. The implementation follows an incremental approach: set up the project skeleton, implement core physics and game entities as testable pure functions, wire up rendering and input, then integrate everything into the game loop. Property-based tests use fast-check via Vitest.

## Tasks

- [ ] 1. Set up project structure and game config
  - [ ] 1.1 Create `index.html` with canvas element, basic styling, and script tag loading `game.js`
    - Fixed logical canvas size (400×600), centered on page
    - Light blue background color on the page/canvas
    - Load `game.js` as a module
    - _Requirements: 1.1, 1.4, 9.1_

  - [ ] 1.2 Create `game.js` with game constants, state enum, and data model factory functions
    - Define `GameState` enum (START, PLAYING, GAME_OVER)
    - Define config constants (CANVAS_WIDTH, CANVAS_HEIGHT, GRAVITY, FLAP_STRENGTH, PIPE_SPEED, PIPE_SPAWN_INTERVAL, PIPE_WIDTH, PIPE_GAP, PIPE_CAP_HEIGHT, GHOSTY_X, COLLECTIBLE_CHANCE, COLLECTIBLE_BONUS, SCORE_BAR_HEIGHT, HIGH_SCORE_KEY)
    - Create factory functions: `createGhosty()`, `createPipe(x)`, `createCollectible(pipe)`, `createScoreState(high)`
    - _Requirements: 1.1, 2.4, 3.3, 4.1, 6.2_

  - [ ] 1.3 Set up test infrastructure with Vitest and fast-check
    - Initialize `package.json` with vitest and fast-check as dev dependencies
    - Create `vitest.config.js`
    - Create `game.test.js` test file skeleton
    - _Requirements: (testing infrastructure)_

- [ ] 2. Implement core physics and entity logic as pure functions
  - [ ] 2.1 Implement `applyGravity(ghosty)` — returns new ghosty with updated velocity and y-position
    - velocity += gravity, y += new velocity
    - _Requirements: 2.1_

  - [ ]* 2.2 Write property test for gravity
    - **Property 1: Gravity increases velocity and updates position**
    - **Validates: Requirements 2.1**

  - [ ] 2.3 Implement `applyFlap(ghosty)` — returns new ghosty with velocity set to flapStrength
    - _Requirements: 2.2_

  - [ ]* 2.4 Write property test for flap
    - **Property 2: Flap sets velocity to flap strength**
    - **Validates: Requirements 2.2**

  - [ ]* 2.5 Write property test for Ghosty horizontal invariant
    - **Property 3: Ghosty horizontal position is invariant**
    - **Validates: Requirements 2.5**

  - [ ] 2.6 Implement `updatePipes(pipes)` — scrolls all pipes left by PIPE_SPEED, removes off-screen pipes
    - _Requirements: 3.2, 3.5_

  - [ ]* 2.7 Write property test for pipe scrolling
    - **Property 4: Pipes scroll left by constant speed**
    - **Validates: Requirements 3.2**

  - [ ] 2.8 Implement `generatePipePair(x)` — creates a pipe pair with random gap position, ensuring gap equals PIPE_GAP
    - Top pipe height randomized within valid range
    - bottomY = topHeight + PIPE_GAP
    - Optionally spawn a collectible within the gap based on COLLECTIBLE_CHANCE
    - _Requirements: 3.1, 3.3, 4.1_

  - [ ]* 2.9 Write property test for pipe gap invariant
    - **Property 5: Pipe pair gap structural invariant**
    - **Validates: Requirements 3.3**

  - [ ]* 2.10 Write property test for collectible spawn position
    - **Property 7: Collectible spawns within pipe gap**
    - **Validates: Requirements 4.1**

- [ ] 3. Checkpoint
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 4. Implement collision detection and scoring logic
  - [ ] 4.1 Implement `checkAABBCollision(rectA, rectB)` — returns true if two axis-aligned bounding boxes overlap
    - _Requirements: 5.1_

  - [ ]* 4.2 Write property test for AABB collision
    - **Property 9: AABB collision detection correctness**
    - **Validates: Requirements 5.1**

  - [ ] 4.3 Implement `checkCollisions(ghosty, pipes, canvasHeight, scoreBarHeight)` — checks Ghosty against all pipes and boundaries
    - Returns true if Ghosty collides with any pipe, goes above canvas top, or below score bar
    - _Requirements: 5.1, 5.2, 5.3, 5.4_

  - [ ] 4.4 Implement `updateScore(score, pipes, ghosty)` — increments score for each pipe that Ghosty passes, marks pipe as passed
    - _Requirements: 6.1_

  - [ ]* 4.5 Write property test for score increment
    - **Property 10: Score increments exactly once per pipe passed**
    - **Validates: Requirements 6.1**

  - [ ] 4.6 Implement `processCollectibles(collectibles, ghosty, score)` — checks overlap, awards bonus, marks collected, removes off-screen
    - _Requirements: 4.3, 4.4_

  - [ ]* 4.7 Write property test for collectible collection
    - **Property 8: Collectible collection awards bonus and removes item**
    - **Validates: Requirements 4.3**

  - [ ]* 4.8 Write property test for off-screen entity cleanup
    - **Property 6: Off-screen entity cleanup**
    - **Validates: Requirements 3.5, 4.4**

  - [ ] 4.9 Implement `formatScore(current, high)` — returns formatted score string
    - _Requirements: 6.2_

  - [ ]* 4.10 Write property test for score format
    - **Property 11: Score format string**
    - **Validates: Requirements 6.2**

  - [ ] 4.11 Implement `updateHighScore(current, high)` — returns new high score (max of current and high)
    - _Requirements: 6.4_

  - [ ]* 4.12 Write property test for high score monotonicity
    - **Property 12: High score monotonically increases**
    - **Validates: Requirements 6.4**

- [ ] 5. Checkpoint
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 6. Implement rendering, audio, and high score persistence
  - [ ] 6.1 Implement `Renderer` — draws background, pipes with caps, collectibles, Ghosty sprite, score bar, and overlay text
    - Light blue background with retro hand-drawn style
    - Green pipes with darker green caps and slightly rough edges
    - White rounded-rectangle collectibles
    - Monospaced/pixel font for score bar text
    - _Requirements: 1.4, 3.4, 4.2, 6.3, 9.1, 9.2, 9.3, 9.4_

  - [ ] 6.2 Implement `AudioManager` — preloads jump.wav and game_over.wav, exposes play methods
    - Preload on page load
    - Handle autoplay restrictions gracefully
    - _Requirements: 2.3, 10.1, 10.2, 10.3_

  - [ ] 6.3 Implement `HighScoreManager` — load/save high score from/to localStorage with error handling
    - try/catch around all localStorage access
    - Default to 0 if unavailable or missing
    - _Requirements: 7.1, 7.2, 7.3_

- [ ] 7. Implement game loop, input handling, and state machine
  - [ ] 7.1 Implement `InputHandler` — listens for click and Space key, dispatches based on game state
    - START → begin game
    - PLAYING → flap (+ play jump sound)
    - GAME_OVER → restart
    - _Requirements: 1.3, 2.2, 8.4_

  - [ ] 7.2 Implement canvas scaling — scale canvas to fit browser window while maintaining aspect ratio, handle resize
    - _Requirements: 1.1_

  - [ ] 7.3 Implement `resetGame()` — resets all game state for restart
    - Clear pipes, collectibles, reset Ghosty position/velocity, reset score, set state to PLAYING
    - _Requirements: 8.4_

  - [ ]* 7.4 Write property test for game reset
    - **Property 13: Game reset clears all state**
    - **Validates: Requirements 8.4**

  - [ ] 7.5 Implement the main game loop using requestAnimationFrame with delta-time
    - Update phase: physics, pipe spawning/scrolling, collectible processing, collision detection, scoring
    - Render phase: draw all layers
    - State transitions: START → PLAYING → GAME_OVER → PLAYING
    - Cap delta-time to prevent physics explosions
    - _Requirements: 1.3, 2.1, 2.5, 3.1, 5.2, 5.3, 5.4, 8.1, 8.2, 8.3_

  - [ ] 7.6 Implement start screen and game over screen overlays
    - Start screen: Ghosty centered, "Flappy Kiro" title, "Click or press Space to start"
    - Game over screen: "Game Over", final score, "Click or press Space to restart"
    - _Requirements: 1.2, 8.2, 8.3_

- [ ] 8. Final checkpoint
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Property-based tests use fast-check with a minimum of 100 iterations per property
- All game logic functions are implemented as pure functions to enable easy testing
- The game uses a single `game.js` file — no build tools needed
