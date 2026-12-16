# Patch Garden

[Play Patch Garden in your browser](https://mavropoulouu-bit.github.io/patch-garden/)

<img width="1280" height="720" alt="Patch Garden start screen on a pink Pocket Bloom handheld" src="https://github.com/user-attachments/assets/3e02f282-0879-4679-81fa-f46ea6bb25ca" />

A small retro-inspired, turn-based browser game. A glitch has corrupted the terminals in a digital garden. Explore the grid, collect patches, match them to the terminals and avoid the moving bugs. Each repaired terminal grows back into a pixel flower.

## Play

Press A or click Press Start to play. During a game, A pauses or resumes and B returns the patch.

Open `index.html` in a browser. No installation or external dependencies are required.

## Controls

| Key | Action |
| --- | --- |
| Arrow keys or W/A/S/D | Move one tile |
| Space or Return patch button | Return the carried patch to its original tile |
| Escape or Pause button | Pause / resume |

Use the directional pad on any screen.

## Game rules

- Collect one patch at a time and take it to the terminal with the matching color and letter.
- Glitches move along their patrol paths after every two valid moves. Contact costs one energy, returns any carried patch and sends you back to the starting tile.
- Repair all three terminals in each of the three stages to win. Completing a stage restores one energy, up to three.
- Score is based on repaired terminals, moves and collisions. The highest completed-game score is stored locally in the browser.

## Structure

| File | Purpose |
| --- | --- |
| `index.html` | Game layout, HUD, instructions and controls |
| `style.css` | Responsive arcade-style interface |
| `engine.js` | Level layouts, movement, collision detection, patch collection and scoring |
| `game.js` | Canvas rendering, keyboard/touch controls, sound and score storage |
