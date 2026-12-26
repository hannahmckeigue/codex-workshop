# Lanterns Home

A single-player winter pixel adventure. Pick a traveler and a companion, then solve the puzzles on six trails back to your chalet.

## Play locally

From this directory, run:

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

Open [Lanterns Home](http://127.0.0.1:8765/) in a desktop browser. The game uses native browser modules and needs only a static file server. Keep the same URL to access your saved journey.

| Key | Action |
| --- | --- |
| WASD or arrow keys | Move |
| E | Interact with the nearby object shown on screen |
| Space | Use your companion’s ability |
| Esc | Pause, resume, or close a puzzle |

Use **Hint** if you get stuck. During an ambush, wait for the on-screen opening before pressing **Space**. You can enable **Relaxed encounters** in Settings to remove the countdown and keep the opening available. Progress saves automatically as you solve puzzles and cross into new areas.

## Source

- `trail.mjs` defines the areas, interactable objects, and puzzles.
- `art.mjs` draws the original tiles, backgrounds, and sprites on Canvas.
- `game.mjs` handles movement, interactions, and browser storage.
