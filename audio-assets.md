# Audio Assets Specifications

## General

- Format: WAV (PCM 16-bit)
- Sample rate: 44100 Hz
- Channels: Mono
- Preload: All sounds preloaded on page load to avoid playback delays

## Sound Effects

### Flap Sound

- File: `assets/jump.wav`
- Type: Short whoosh
- Duration: 0.1s
- Trigger: Player clicks or presses Space during gameplay
- Volume: 0.6
- Notes: Quick upward-pitched burst, retro feel

### Score Sound

- File: `assets/score.wav` (to be created)
- Type: Pleasant chime
- Duration: 0.2s
- Trigger: Ghosty passes a pipe pair or collects a collectible
- Volume: 0.5
- Notes: Bright, short melodic tone

### Collision Sound

- File: `assets/game_over.wav`
- Type: Soft thud
- Duration: 0.3s
- Trigger: Ghosty collides with a pipe or boundary
- Volume: 0.7
- Notes: Low-frequency impact, not jarring

## Playback Rules

- Sounds may overlap (e.g., flap + score in quick succession)
- If browser blocks autoplay, sounds activate on first user interaction
- Audio failures are non-critical — game continues silently if playback fails
