# Mahjong

An ad-free mahjong tile-matching game for iPhone. Plain HTML, CSS and JavaScript with no build step.

- `engine.js` generates the boards and holds the rules. Every board can be won.
- `coach.js` spots weak moves, and `tips.js` words the advice in English and Polish.
- `faces.js` draws the tiles. `app.js` runs the game. `sw.js` makes it work offline.
- `test.js` checks the boards and `test-coach.js` checks the tips. How to run each is at the top of the file.

Pushing to `main` updates the live site.
