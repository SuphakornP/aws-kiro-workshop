# Design Document: Flappy Kiro

## Overview

Flappy Kiro is a single-page browser game built with HTML5 Canvas and vanilla JavaScript. The player controls a ghost character (Ghosty) that must navigate through scrolling pipe obstacles by tapping/clicking to flap upward against gravity. The game features collectible bonus items, persistent high scores via localStorage, retro hand-drawn visuals, and sound effects.

The entire game runs client-side with no server dependencies. A single `index.html` file loads a JavaScript module that manages the game loop, rendering, physics, and state transitions.

## Architecture

The game follows a straightforward game-loop architecture with three distinct game states managed by a finite state machine.

```mermaid
stateDiagram-v2
    [*] --> Start
    Start --> Playing : Click / Space
    Playing --> GameOver : Collision or Out of Bounds
    GameOver --> Playing : Click / Space
```

### High-Level Architecture

```mermaid
flowchart TD
    HTML[index.html] --> Canvas[HTML5 Canvas]
    HTML --> JS[game.js]
    JS --> GameLoop[Game Loop - requestAnimationFrame]
    GameLoop --> Update[Update Phase]
    GameLoop --> Render[Render Phase]
    Update --> Physics[Physics: Gravity + Flap]
    Update --> Pipes[Pipe Spawning + Scrolling]
    Update --> Collision[Collision Detection]
    Update --> Scoring[Score Tracking]
    Render --> BG[Background Layer]
    Render --> PipeR[Pipe Rendering]
    Render --> GhostyR[Ghosty Rendering]
    Render --> CollR[Collectible Rendering]
    Render --> UI[Score Bar + Overlays]
```

Each frame of the game loop executes two phases:
1. **Update** — advance physics, move pipes, check collisions, update score
2. **Render** — draw background, pipes, collectibles, Ghosty, score bar, and any overlay text

### File Structure

```
index.html          — Entry point, canvas element, loads game.js
game.js             — All game logic (state machine, loop, entities, rendering)
assets/ghosty.png   — Ghost character sprite
assets/jump.wav     — Jump/flap sound effect
assets/game_over.wav — Game over sound effect
```

The game is intentionally kept in a single JS file to match the simplicity of the project. No build tools or bundlers are needed.

## Components and Interfaces

### Game State Machine

The game has three states:

| State      | Description                                      | Transitions To |
|------------|--------------------------------------------------|----------------|
| `START`    | Title screen with Ghosty centered, waiting input | `PLAYING`      |
| `PLAYING`  | Active gameplay, loop running                    | `GAME_OVER`    |
| `GAME_OVER`| Overlay with final score, waiting input          | `PLAYING`      |

### Core Components

#### 1. Canvas Manager
- Initializes the canvas at a fixed logical resolution (e.g., 400×600)
- Scales the canvas to fit the browser window while preserving aspect ratio
- Handles window resize events

#### 2. Input Handler
- Listens for `click` on the canvas and `keydown` for Space
- Dispatches actions based on current game state:
  - `START` → begin game
  - `PLAYING` → flap
  - `GAME_OVER` → restart

#### 3. Physics Engine
- Applies gravity (constant downward acceleration) to Ghosty each frame
- Applies flap impulse (negative velocity) on input
- Updates Ghosty's vertical position based on velocity

#### 4. Pipe Manager
- Spawns pipe pairs at regular intervals off the right edge
- Scrolls all pipes leftward at constant speed each frame
- Removes pipes that scroll off the left edge
- Tracks whether each pipe has been "passed" for scoring

#### 5. Collectible Manager
- Optionally spawns a collectible in the gap when a pipe pair is created
- Moves collectibles with the same scroll speed as pipes
- Detects overlap with Ghosty and awards bonus points
- Removes collected or off-screen collectibles

#### 6. Collision Detector
- Checks Ghosty's bounding box against each pipe's bounding box (AABB)
- Checks Ghosty against top boundary and bottom boundary (score bar top)
- Returns collision result each frame

#### 7. Score Manager
- Increments score when Ghosty passes a pipe pair
- Tracks and updates high score
- Persists high score to localStorage
- Loads high score from localStorage on init

#### 8. Renderer
- Draws each layer in order: background → pipes → collectibles → Ghosty → score bar → overlays
- Renders retro-styled elements (hand-drawn pipe edges, pixel font, light blue background)
- Renders start screen and game over overlays

#### 9. Audio Manager
- Preloads `jump.wav` and `game_over.wav` on page load
- Plays jump sound on flap
- Plays game over sound on collision

### Component Interaction Flow (per frame)

```mermaid
sequenceDiagram
    participant Loop as Game Loop
    participant Input as Input Handler
    participant Physics as Physics
    participant Pipes as Pipe Manager
    participant Coll as Collectibles
    participant CD as Collision Detector
    participant Score as Score Manager
    participant Render as Renderer
    participant Audio as Audio Manager

    Loop->>Input: Poll input state
    Input-->>Physics: Flap impulse (if input)
    Input-->>Audio: Play jump sound (if flap)
    Loop->>Physics: Apply gravity, update Ghosty position
    Loop->>Pipes: Scroll pipes, spawn new if needed
    Loop->>Coll: Move collectibles, check Ghosty overlap
    Coll-->>Score: Add bonus points (if collected)
    Loop->>CD: Check Ghosty vs pipes and boundaries
    CD-->>Loop: Collision result
    alt Collision detected
        Loop->>Score: Save high score
        Loop->>Audio: Play game over sound
        Loop->>Loop: Transition to GAME_OVER
    else No collision
        Loop->>Score: Check if pipe passed, increment
    end
    Loop->>Render: Draw all layers
```

## Data Models

### GameState

```javascript
const GameState = {
  START: 'START',
  PLAYING: 'PLAYING',
  GAME_OVER: 'GAME_OVER'
};
```

### Ghosty (Player)

```javascript
{
  x: number,          // Fixed horizontal position (pixels)
  y: number,          // Current vertical position (pixels)
  width: number,      // Sprite width
  height: number,     // Sprite height
  velocity: number,   // Current vertical velocity (positive = down)
  gravity: number,    // Downward acceleration per frame
  flapStrength: number // Upward impulse on flap (negative value)
}
```

### Pipe Pair

```javascript
{
  x: number,          // Horizontal position of the pipe pair
  width: number,      // Pipe width
  topHeight: number,  // Height of the top pipe (from top of canvas)
  bottomY: number,    // Y position where the bottom pipe starts
  gapSize: number,    // Vertical gap between top and bottom pipes
  passed: boolean,    // Whether Ghosty has passed this pipe (for scoring)
  capHeight: number   // Height of the darker pipe cap
}
```

### Collectible

```javascript
{
  x: number,          // Horizontal position
  y: number,          // Vertical position (within the pipe gap)
  width: number,      // Collectible width
  height: number,     // Collectible height
  collected: boolean  // Whether it has been collected
}
```

### Score State

```javascript
{
  current: number,    // Current score this run
  high: number        // All-time high score (from localStorage)
}
```

### Game Config (Constants)

```javascript
{
  CANVAS_WIDTH: 400,
  CANVAS_HEIGHT: 600,
  GRAVITY: 0.5,
  FLAP_STRENGTH: -7,
  PIPE_SPEED: 2.5,
  PIPE_SPAWN_INTERVAL: 180,  // frames between pipe spawns
  PIPE_WIDTH: 52,
  PIPE_GAP: 140,
  PIPE_CAP_HEIGHT: 20,
  GHOSTY_X: 80,              // fixed horizontal position
  COLLECTIBLE_CHANCE: 0.4,   // 40% chance to spawn per pipe pair
  COLLECTIBLE_BONUS: 3,
  SCORE_BAR_HEIGHT: 40,
  HIGH_SCORE_KEY: 'flappyKiroHighScore'
}
```


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Gravity increases velocity and updates position

*For any* Ghosty state with arbitrary y-position and velocity, applying one gravity tick SHALL increase velocity by the gravity constant and update y-position by the new velocity.

**Validates: Requirements 2.1**

### Property 2: Flap sets velocity to flap strength

*For any* Ghosty state with arbitrary current velocity, applying a flap SHALL set velocity to the configured flapStrength value.

**Validates: Requirements 2.2**

### Property 3: Ghosty horizontal position is invariant

*For any* sequence of game update ticks (with or without flaps), Ghosty's x-position SHALL remain equal to the configured GHOSTY_X constant.

**Validates: Requirements 2.5**

### Property 4: Pipes scroll left by constant speed

*For any* pipe at an arbitrary x-position, after one update tick the pipe's x-position SHALL decrease by exactly PIPE_SPEED.

**Validates: Requirements 3.2**

### Property 5: Pipe pair gap structural invariant

*For any* generated pipe pair, the vertical distance between the top pipe's bottom edge (topHeight) and the bottom pipe's top edge (bottomY) SHALL equal the configured PIPE_GAP constant.

**Validates: Requirements 3.3**

### Property 6: Off-screen entity cleanup

*For any* set of pipes and collectibles at arbitrary x-positions, after cleanup, all entities whose right edge (x + width) is less than 0 SHALL be removed, and all entities still on-screen SHALL be retained.

**Validates: Requirements 3.5, 4.4**

### Property 7: Collectible spawns within pipe gap

*For any* generated pipe pair that spawns a collectible, the collectible's vertical position SHALL be within the gap bounds (between topHeight and bottomY), accounting for the collectible's own height.

**Validates: Requirements 4.1**

### Property 8: Collectible collection awards bonus and removes item

*For any* Ghosty position overlapping a collectible, processing the overlap SHALL mark the collectible as collected and increase the score by exactly COLLECTIBLE_BONUS points.

**Validates: Requirements 4.3**

### Property 9: AABB collision detection correctness

*For any* two axis-aligned bounding boxes, the collision detection function SHALL return true if and only if the boxes overlap (i.e., no separating axis exists on either the x or y axis).

**Validates: Requirements 5.1**

### Property 10: Score increments exactly once per pipe passed

*For any* pipe pair that transitions from not-passed to passed (pipe.x + pipe.width crosses behind Ghosty.x), the score SHALL increment by exactly 1, and subsequent frames SHALL not re-increment for the same pipe.

**Validates: Requirements 6.1**

### Property 11: Score format string

*For any* non-negative integer score and high score values, the score display string SHALL match the format `Score: {current} | High: {high}`.

**Validates: Requirements 6.2**

### Property 12: High score monotonically increases

*For any* current score and existing high score, the high score SHALL be updated to the current score if and only if the current score is strictly greater than the existing high score. The high score SHALL never decrease.

**Validates: Requirements 6.4**

### Property 13: Game reset clears all state

*For any* game-over state with arbitrary score, pipes, and collectibles, triggering a restart SHALL reset the score to 0, clear all pipes and collectibles, reset Ghosty to the initial position and zero velocity, and transition the state to PLAYING.

**Validates: Requirements 8.4**

## Error Handling

### Asset Loading Failures
- If `ghosty.png` fails to load, render a fallback colored rectangle in place of the sprite
- If audio files fail to load, continue gameplay silently — audio is non-critical
- Log asset loading errors to the console for debugging

### localStorage Errors
- Wrap all localStorage access in try/catch blocks
- If localStorage is unavailable (private browsing, storage full), default high score to 0 and skip persistence
- Never let a storage error crash the game loop

### Browser Compatibility
- Use `requestAnimationFrame` with no polyfill — target modern browsers
- Use the Web Audio API (`Audio` constructor) for sound playback
- Gracefully handle cases where audio autoplay is blocked by the browser (common on mobile)

### Frame Rate Independence
- Use delta-time or fixed timestep to keep physics consistent across different refresh rates
- Cap delta-time to prevent physics explosions after tab-switch or long pauses

## Testing Strategy

### Unit Tests (Example-Based)

Unit tests cover specific scenarios, edge cases, and integration points:

- **Start screen rendering**: Verify initial state shows title and prompt
- **State transitions**: START → PLAYING on input, PLAYING → GAME_OVER on collision, GAME_OVER → PLAYING on input
- **Boundary collisions**: Ghosty above canvas top triggers game over, Ghosty below score bar triggers game over
- **Sound triggers**: Flap triggers jump sound, collision triggers game over sound
- **localStorage integration**: High score saves on game end, loads on init, defaults to 0 when missing
- **Asset preloading**: Audio elements created with correct sources on load
- **Visual rendering**: Correct colors, fonts, and element positions (spot checks)

### Property-Based Tests

Property-based tests verify universal correctness properties using a library like [fast-check](https://github.com/dubzzz/fast-check). Each property test runs a minimum of 100 iterations with randomly generated inputs.

| Property | Test Description | Tag |
|----------|-----------------|-----|
| 1 | Gravity tick updates velocity and position correctly | Feature: flappy-kiro, Property 1: Gravity increases velocity and updates position |
| 2 | Flap sets velocity to flapStrength | Feature: flappy-kiro, Property 2: Flap sets velocity to flap strength |
| 3 | Ghosty x never changes during updates | Feature: flappy-kiro, Property 3: Ghosty horizontal position is invariant |
| 4 | Pipe x decreases by PIPE_SPEED per tick | Feature: flappy-kiro, Property 4: Pipes scroll left by constant speed |
| 5 | Generated pipe gap equals PIPE_GAP | Feature: flappy-kiro, Property 5: Pipe pair gap structural invariant |
| 6 | Off-screen entities removed, on-screen retained | Feature: flappy-kiro, Property 6: Off-screen entity cleanup |
| 7 | Collectible y within pipe gap bounds | Feature: flappy-kiro, Property 7: Collectible spawns within pipe gap |
| 8 | Collection awards exact bonus and marks collected | Feature: flappy-kiro, Property 8: Collectible collection awards bonus and removes item |
| 9 | AABB overlap matches geometric truth | Feature: flappy-kiro, Property 9: AABB collision detection correctness |
| 10 | Score increments once per pipe pass | Feature: flappy-kiro, Property 10: Score increments exactly once per pipe passed |
| 11 | Score format matches pattern | Feature: flappy-kiro, Property 11: Score format string |
| 12 | High score never decreases | Feature: flappy-kiro, Property 12: High score monotonically increases |
| 13 | Restart resets all state cleanly | Feature: flappy-kiro, Property 13: Game reset clears all state |

### Test Configuration

- **Library**: fast-check (JavaScript property-based testing)
- **Iterations**: Minimum 100 per property
- **Test runner**: Any standard runner (e.g., Vitest, Jest)
- **Generators**: Custom generators for Ghosty state, pipe pairs, collectibles, bounding boxes, and score pairs
