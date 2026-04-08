# Requirements Document

## Introduction

Flappy Kiro is a retro-styled, endless side-scrolling browser game inspired by Flappy Bird. The player controls a ghost character ("Ghosty") navigating through pairs of pipes by tapping or clicking to flap. The game runs entirely in the browser using the HTML5 Canvas API with vanilla JavaScript — no frameworks. The aesthetic is hand-drawn and retro, with existing sprite and sound assets.

## Glossary

- **Game_Canvas**: The HTML5 Canvas element where all game rendering occurs
- **Ghosty**: The player-controlled ghost character sprite (loaded from `assets/ghosty.png`)
- **Pipe_Pair**: A pair of vertically aligned pipes (top and bottom) with a gap between them that Ghosty must fly through
- **Pipe_Cap**: The darker-colored end piece on each pipe facing the gap
- **Collectible**: A white rounded-rectangle item floating in the gap between pipe pairs that awards bonus points
- **Score_Bar**: The dark bar at the bottom of the screen displaying the current score and high score
- **Game_Loop**: The main requestAnimationFrame loop that updates and renders the game each frame
- **Gravity**: The constant downward acceleration applied to Ghosty each frame
- **Flap**: The upward velocity impulse applied to Ghosty when the player provides input
- **High_Score**: The highest score achieved, persisted in the browser's localStorage

## Requirements

### Requirement 1: Game Initialization

**User Story:** As a player, I want the game to load in my browser and display a start screen, so that I can begin playing when ready.

#### Acceptance Criteria

1. THE Game_Canvas SHALL render at a fixed logical resolution and scale to fit the browser window while maintaining aspect ratio
2. WHEN the page loads, THE Game_Canvas SHALL display Ghosty centered vertically, a title "Flappy Kiro", and a prompt to start (e.g., "Click or press Space to start")
3. WHEN the player clicks the Game_Canvas or presses the Space key on the start screen, THE Game_Loop SHALL begin and transition to active gameplay
4. WHEN the page loads, THE Game_Canvas SHALL render a light blue retro-styled background

### Requirement 2: Player Character Control

**User Story:** As a player, I want to control Ghosty by tapping or pressing a key, so that I can navigate through the pipes.

#### Acceptance Criteria

1. WHILE the Game_Loop is running, THE Gravity SHALL apply a constant downward acceleration to Ghosty each frame
2. WHEN the player clicks the Game_Canvas or presses the Space key during gameplay, THE Ghosty SHALL receive an upward velocity impulse (Flap)
3. WHEN a Flap occurs, THE Game_Canvas SHALL play the jump sound effect (`assets/jump.wav`)
4. THE Ghosty SHALL be rendered using the sprite loaded from `assets/ghosty.png`
5. WHILE the Game_Loop is running, THE Ghosty SHALL remain at a fixed horizontal position while the world scrolls to the left

### Requirement 3: Pipe Generation and Scrolling

**User Story:** As a player, I want pipes to scroll toward me with gaps to fly through, so that the game presents a continuous challenge.

#### Acceptance Criteria

1. WHILE the Game_Loop is running, THE Game_Canvas SHALL generate Pipe_Pairs at regular horizontal intervals off the right edge of the screen
2. WHILE the Game_Loop is running, THE Pipe_Pairs SHALL scroll from right to left at a constant speed
3. THE Pipe_Pairs SHALL each consist of a top pipe extending down from the top of the screen and a bottom pipe extending up from above the Score_Bar, with a vertical gap between them
4. THE Pipe_Pairs SHALL be rendered as green rectangles with darker green Pipe_Caps facing the gap
5. WHEN a Pipe_Pair scrolls entirely off the left edge of the screen, THE Game_Loop SHALL remove the Pipe_Pair from memory

### Requirement 4: Collectibles

**User Story:** As a player, I want to collect bonus items between pipes, so that I can earn extra points.

#### Acceptance Criteria

1. WHEN a Pipe_Pair is generated, THE Game_Loop SHALL optionally spawn a Collectible within the gap of the Pipe_Pair
2. THE Collectible SHALL be rendered as a white rounded rectangle
3. WHEN Ghosty overlaps a Collectible, THE Game_Loop SHALL remove the Collectible and add bonus points to the current score
4. WHEN a Collectible scrolls off the left edge of the screen without being collected, THE Game_Loop SHALL remove the Collectible from memory

### Requirement 5: Collision Detection

**User Story:** As a player, I want the game to detect when Ghosty hits a pipe or boundary, so that the game ends fairly.

#### Acceptance Criteria

1. WHILE the Game_Loop is running, THE Game_Loop SHALL check for overlap between Ghosty's bounding box and each Pipe_Pair's bounding boxes every frame
2. WHEN Ghosty collides with a Pipe_Pair, THE Game_Loop SHALL end the game
3. WHEN Ghosty moves above the top edge of the Game_Canvas, THE Game_Loop SHALL end the game
4. WHEN Ghosty moves below the bottom boundary (top of the Score_Bar), THE Game_Loop SHALL end the game

### Requirement 6: Scoring

**User Story:** As a player, I want to see my score increase as I pass pipes, so that I can track my progress.

#### Acceptance Criteria

1. WHEN Ghosty passes the right edge of a Pipe_Pair (the Pipe_Pair's x-position crosses behind Ghosty's x-position), THE Game_Loop SHALL increment the current score by one point
2. THE Score_Bar SHALL display the current score and the High_Score in the format "Score: X | High: Y"
3. THE Score_Bar SHALL be rendered as a dark horizontal bar at the bottom of the Game_Canvas
4. WHEN the current score exceeds the stored High_Score, THE Game_Loop SHALL update the High_Score to match the current score

### Requirement 7: High Score Persistence

**User Story:** As a player, I want my high score saved between sessions, so that I can try to beat my record.

#### Acceptance Criteria

1. WHEN the game ends, THE Game_Loop SHALL save the High_Score to the browser's localStorage
2. WHEN the page loads, THE Game_Canvas SHALL load the High_Score from localStorage and display it in the Score_Bar
3. IF localStorage is unavailable or contains no High_Score, THEN THE Game_Loop SHALL default the High_Score to zero

### Requirement 8: Game Over and Restart

**User Story:** As a player, I want to see a game over screen and restart easily, so that I can keep playing.

#### Acceptance Criteria

1. WHEN the game ends, THE Game_Canvas SHALL play the game over sound effect (`assets/game_over.wav`)
2. WHEN the game ends, THE Game_Canvas SHALL display a "Game Over" message and the final score overlaid on the Game_Canvas
3. WHEN the game ends, THE Game_Canvas SHALL display a prompt to restart (e.g., "Click or press Space to restart")
4. WHEN the player clicks the Game_Canvas or presses the Space key on the game over screen, THE Game_Loop SHALL reset all game state and transition to active gameplay

### Requirement 9: Retro Visual Aesthetic

**User Story:** As a player, I want the game to have a retro, hand-drawn look, so that it feels charming and nostalgic.

#### Acceptance Criteria

1. THE Game_Canvas SHALL render the background with a light blue color and a sketchy, hand-drawn visual style
2. THE Pipe_Pairs SHALL be rendered with a green fill and darker green Pipe_Caps with slightly rough or stylized edges
3. THE Score_Bar text SHALL use a monospaced or pixel-style font
4. THE Game_Canvas SHALL maintain a consistent retro color palette across all rendered elements

### Requirement 10: Sound Effects

**User Story:** As a player, I want sound feedback for key actions, so that the game feels responsive and engaging.

#### Acceptance Criteria

1. WHEN a Flap occurs, THE Game_Canvas SHALL play `assets/jump.wav`
2. WHEN the game ends due to a collision, THE Game_Canvas SHALL play `assets/game_over.wav`
3. THE Game_Canvas SHALL preload all sound assets on page load to avoid playback delays
