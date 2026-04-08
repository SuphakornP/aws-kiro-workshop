# Ghosty Character Specifications

## Sprite Dimensions

- Size: 32x32 px
- Source: `assets/ghosty.png`

## Hitbox

- Shape: Circle
- Radius: 12 px
- Center: Offset (16, 16) from sprite top-left corner

## Animation States

### Idle (Start Screen)

- Frames: 2
- Frame order: 0, 1
- Frame duration: 400ms
- Loop: yes
- Description: Gentle floating bob, slight vertical oscillation

### Flap (Playing)

- Frames: 3
- Frame order: 0, 1, 2
- Frame duration: 100ms
- Loop: no (plays once per flap, returns to frame 0)
- Description: Wings/body stretch upward on flap impulse, then settle

### Death (Game Over)

- Frames: 2
- Frame order: 0, 1
- Frame duration: 200ms
- Loop: no (holds on last frame)
- Description: Ghosty spins or fades, slight downward tumble

## Sprite Sheet Layout

| Frame Index | X Offset | Y Offset | State |
|-------------|----------|----------|-------|
| 0           | 0        | 0        | Idle / Flap rest |
| 1           | 32       | 0        | Idle bob |
| 2           | 64       | 0        | Flap peak |
| 3           | 96       | 0        | Death start |
| 4           | 128      | 0        | Death end |
