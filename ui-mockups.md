# UI Mockups

## Main Menu Screen

```
┌──────────────────────────────────┐
│                                  │
│                                  │
│         🎮 FLAPPY KIRO          │
│                                  │
│            👻                    │
│         (ghosty idle)            │
│                                  │
│                                  │
│      [ ▶ PLAY ]                 │
│      [ 🏆 HIGH SCORES ]         │
│                                  │
│                                  │
│   Click or press Space to start  │
│                                  │
├──────────────────────────────────┤
│  Score: 0  |  High: 0           │
└──────────────────────────────────┘
```

- Background: Light blue, retro hand-drawn style
- Title: "FLAPPY KIRO" centered, pixel/monospaced font, white with dark outline
- Ghosty: Centered, idle animation (gentle bob)
- Buttons: Rounded rectangles, white fill, dark border
- Prompt: Smaller text below buttons
- Score bar: Dark bar pinned to bottom, monospaced font

## In-Game HUD

```
┌──────────────────────────────────┐
│  ║║    ║║                   ║║   │
│  ║║    ║║     ┌────┐        ║║   │
│  ╠╣    ╠╣     └────┘        ╠╣   │
│              👻                   │
│         ┌────┐                   │
│  ╠╣     └────┘             ╠╣   │
│  ║║                        ║║   │
│  ║║    ╠╣          ╠╣      ║║   │
│        ║║          ║║            │
│        ║║          ║║            │
├──────────────────────────────────┤
│  Score: 5  |  High: 12          │
└──────────────────────────────────┘
```

- Pipes: Green with darker green caps (╠╣), scrolling right to left
- Collectibles: White rounded rectangles (┌────┐) floating in pipe gaps
- Ghosty: Fixed horizontal position, moves vertically
- Score bar: Always visible at bottom, updates in real time
- No pause button — minimal HUD to keep retro feel

## Game Over Screen

```
┌──────────────────────────────────┐
│                                  │
│  ░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │
│  ░                            ░  │
│  ░        GAME OVER           ░  │
│  ░                            ░  │
│  ░        Score: 5            ░  │
│  ░        Best:  12           ░  │
│  ░                            ░  │
│  ░  Click or Space to restart ░  │
│  ░                            ░  │
│  ░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │
│                                  │
├──────────────────────────────────┤
│  Score: 5  |  High: 12          │
└──────────────────────────────────┘
```

- Overlay: Semi-transparent dark panel centered on canvas
- "GAME OVER": Large pixel/monospaced font, white text
- Score: Final score for this run
- Best: All-time high score (updated if beaten)
- Restart prompt: Smaller text below scores
- Background: Frozen game state visible behind overlay
- Score bar: Remains visible at bottom

## Color Palette

| Element        | Color              | Hex       |
|----------------|--------------------|-----------|
| Background     | Light blue         | #87CEEB   |
| Pipes          | Green              | #2E8B57   |
| Pipe caps      | Dark green         | #1B5E20   |
| Collectibles   | White              | #FFFFFF   |
| Score bar      | Dark charcoal      | #2C2C2C   |
| Score text     | White              | #FFFFFF   |
| Title text     | White with outline | #FFFFFF   |
| Overlay        | Black 70% opacity  | #000000B3 |

## Typography

- Primary font: `"Press Start 2P"` (Google Fonts) or fallback `monospace`
- Title size: 24px
- Score bar size: 14px
- Overlay text size: 20px (title), 14px (scores), 12px (prompt)
