# Mahjong

Ad-free American Mahjong for iPhone: you against three computer players. Plain HTML, CSS and JavaScript with no build step.

- `card.js` is the card. The hands are original, not the National Mah Jongg League's. Edit it to change the hands.
- `engine.js` holds the rules, the computer players and the coach. `faces.js` draws the tiles.
- `app.js` runs the table. `sw.js` makes it work offline.
- `test.js` plays full games and checks the rules; how to run it is at the top of the file.

To update the live site, run `./stamp.sh`, commit, and push to `main`.
