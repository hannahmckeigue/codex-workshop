# Home Before Snowfall

A single-player winter pixel adventure. Pick a traveler and a companion, then solve the puzzles on six trails back to your lodge.

## Play locally

From this directory, run:

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

Open [Home Before Snowfall](http://127.0.0.1:8765/) in a desktop browser. The game uses native browser modules and needs only a static file server. Keep the same URL to access your saved journey.

| Key | Action |
| --- | --- |
| WASD or arrow keys | Move |
| E | Interact with the nearby object shown on screen (hold it to dig). In a snowball fight: your companion’s special move |
| Space | Ask your companion for help. In a snowball fight: throw a snowball |
| F | Toss a treat to distract the snow imp |
| I | Open your satchel to see what you’re carrying |
| N | Open your notebook to jot down clues |
| Esc | Pause, resume, or close a puzzle |

### The trail

Each area hides a puzzle, and the clues are spread around the map, so explore and read everything:

1. **Snowbelt Woods:** gather six bundles of wood (one is buried in a snowbank) and the bridge crew’s rope, then lay the planks across the river: drop each one when it swings over the glowing gap.
2. **Lantern Grove:** three carved signs explain the order to light the six lanterns along the road. Light them all, then answer the trailkeeper’s riddle.
3. **Frostfair Square:** the gate key is in a strongbox with a three-digit lock. Talk to the stallholders and count their goods.
4. **Frozen Mill:** find the three torn scraps of the miller’s legend before you set the four dials (or use every hint). Your notebook is handy for the sums.
5. **Moonstone Pass:** read the carved markers to wake the slab, redraw the Sled constellation on the starry slab, then turn the moonstones to guide the moonlight.
6. **Lodge Approach:** follow your own boot prints, not the hare’s or the fox’s, to the right gate.

Use **Hint** if you get stuck. Each press of **More help** gives a bigger clue, and the last one gives the answer. Progress saves automatically as you solve puzzles and cross into new areas.

### Your companion

The owl, dog and black cat each help differently in every area. Press **Space** to see what they find: a sparkle over a clue, a dug-up bundle, a dial set for you, or a moonstone turned into place.

### The snow imp

A mischievous snow imp roams the trail. It never visits the first area, but it may turn up in any other, and at least twice on every journey. It might be waiting when you arrive, wander in after a while, or turn up just after you solve a puzzle. Watch the `?` over its head: when it fills up, the imp has spotted you.

- **Avoid it.** Find the treat hidden in each area and toss it with **F**, or press **Space** to have your companion lead the imp away. Companions don’t always manage it: the owl works best from far off, the dog up close, and the cat is the most reliable.
- **Snowball fight.** If the imp spots you, dodge its ice shards, belly slides and flurries (watch for the glow before each one) and throw snowballs with **Space**. **E** calls your companion’s special move: the owl dazzles the imp, the dog blocks one blast, and the cat’s hiss makes your next snowball count double. Win, and the imp sulks off and leaves you a treat.
- **If you lose,** the imp snatches something (your key, your matches, a treat or your scarf) and runs. It slows down as it tires, so chase it, catch it, and win the rematch to get your things back.

In Settings, **Relaxed encounters** gives you more warmth and a slower imp, **Reduce motion** stops the snowfall and screen shake, and **Sound effects** turns the sounds on or off.

## Source

- `trail.mjs` defines the areas, interactable objects, puzzles, hints, companion help and imp tuning.
- `art.mjs` draws the original tiles, backgrounds, trees, townsfolk and sprites on Canvas. Upright things are sprites sorted by their feet, so you walk behind trees and roofs.
- `puzzles.mjs` builds the plank-laying minigame and the Moonstone Pass constellation and moonstone puzzles.
- `fonts/` holds Pixelify Sans (SIL Open Font License, see `fonts/OFL.txt`).
- `imp.mjs` runs the snow imp: when it visits, distractions, and the snowball fight.
- `sound.mjs` makes the sound effects with Web Audio.
- `game.mjs` handles movement, interactions, and browser storage.

Add `?debug` to the URL to get `window.lh` in the console, with `forceImp()`, `goto(area)`, `heal()`, `treats()`, `blocked(x, y)` and the current `player`, `follower` and `scene` for testing.
