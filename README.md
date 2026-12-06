# Science Lab

An educational 2D puzzle game built with HTML5 Canvas and JavaScript.
Combine safe virtual materials to solve laboratory puzzles.

## How to run
Open `index.html` in a browser (or use the Live Server extension in VS Code).

## How to play
- Drag a flask onto another flask to mix them.
- Drop the target material in the dashed box.
- Avoid blocks and moving hazards.
- You have 3 lives per level. Finish before the time runs out.
- Click **Restart** to retry the current level.

## Levels
| Level | Goal | Challenge |
|---|---|---|
| 1 | Blue Solution | Two steps, static blocks |
| 2 | Blue Solution and Foam | Two targets, moving hazard, precise drop |
| 3 | Orange Juice Colour | Two moving hazards |
| 4 | Green and Purple | Fast hazards, 45 seconds |
| 5 | Magic Foam | Three steps, blocks, hazard, precise drop |

## Scoring
- Correct mix: +100
- Delivery: +300
- Mistake: -20 and one life
- Level win: +5 for each second left

## Files
- `index.html` - page and canvas
- `style.css` - page styling
- `game.js` - game logic