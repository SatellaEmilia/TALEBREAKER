# WANAKHADI · Legends Reawakened

A browser roguelike deck-building game inspired by วรรณคดีไทย. Play as Hanuman in an original fantasy adventure across Himmapan, the Sea of Illusions, and the golden citadel of Lanka. Play directly without an account, with English and Thai interfaces and AI-generated 16-bit pixel art.

The campaign has **30 stages across three acts, 30 card techniques, 16 enemy types, and 72 map nodes**. Branching paths lead to battles, elite enemies, local story events, merchants, and camps. The Ancient Rootwarden, Queen Beneath the Tide, and Tenfold King await on stages 10, 20, and 30.

Combat starts with three energy per turn, five-card draws, visible enemy intentions, Block, Strength, Weak, Vulnerable, and Burn. Win cards, spend gold, rest, and permanently upgrade techniques during a run. Elite victories offer upgraded cards. The starting Immortal Spirit relic grants three Block at the beginning of every battle. Completing each of the first two acts adds 12 maximum HP, restores health, increases energy per turn, and offers a choice of three relics with real passive effects.

## Play

- Click or tap a card. Cards that target an enemy—including the Enchanted Melody skill—then require you to select an enemy. Self-targeted cards resolve immediately; all-enemy attacks affect every living opponent.
- Read enemy intentions before spending energy. Block absorbs damage and expires at the beginning of your next turn.
- Use **1–9** to select a card, **Enter** to use a selected targeted card on the first living enemy, **Escape** to cancel targeting or close a dialog, and **E** or **Space** to end your turn.
- Open **The Journey**, **Your Deck**, **The Codex**, or the battle log to inspect your route, techniques, setting, and recent actions.
- Switch **EN / ไทย** in the header. Toggle sound with the speaker control or in Settings. Sound begins after a user interaction.

Progress, language, and mute preferences save automatically in this browser's local storage. Reloading resumes the run. Settings → **Start a new journey** replaces the current run. Saves remain on the current browser and device. Existing saves from the original seven-stage release migrate to the expanded campaign; completed runs can continue beyond stage seven with their deck, health, gold, and history preserved.

## Run locally

Requires Node.js **22.13.0 or later** and npm.

```sh
npm install
npm run dev
```

Open the local URL printed by the development server. The portable development profile starts on port 5173 by default.

```sh
npm run build
node --test src/game/engine.test.js
npx tsc --noEmit
```

The first command creates the production build. The remaining commands verify the game rules and TypeScript configuration. Engine tests cover combat, all three bosses, relic passives, progression, save migration, malformed saves, and 120 seeded campaigns played through real actions with repeated save reloads. To preview the built Cloudflare Worker locally, run `npm start` after building; this does not publish the website.

## Project layout

Built with React, Vinext/Vite, CSS, Lucide icons, and Web Audio, with a Cloudflare Worker production target.

| File | Purpose |
| --- | --- |
| `app/page.tsx` | Main route |
| `app/game.jsx` | Game interface, dialogs, controls, and browser save handling |
| `app/globals.css` | Layout, typography, illustration layers, and visual effects |
| `app/pixel.css` | Active 16-bit theme, responsive square sprite alignment, and pixel typography |
| `app/combat-fx.jsx` | Low-resolution canvas particles, stepped slashes, and combat feedback |
| `src/game/engine.js` | Immutable, seeded, JSON-serializable game rules and card definitions |
| `src/game/engine.test.js` | Combat, status, progression, reward, shop, camp, and terminal-state tests |
| `src/game/audio.js` | Synthesized sound effects and mute control |
| `public/art/` | Game illustrations and generation prompts |

## Adaptation and artwork

Hanuman and the wider visual setting draw inspiration from Thai literature and art. This game's storyline, card names, powers, encounters, and combat rules are original fantasy adaptations. The Codex distinguishes that invented material from the literary inspiration.

The active illustrations are **AI-generated in a detailed 16-bit Thai fantasy pixel art style**. Runtime backgrounds use a 384 × 216 grid, sprites use equal square atlas cells, and ability illustrations use four 96 × 96 cells. Nearest-neighbor rendering preserves the pixel grid; the UI uses square brass frames, hard shadows, and locally hosted Pixelify Sans. Thai text uses Noto Sans Thai for legibility. Combat effects render on a low-resolution canvas and movement uses discrete frames.

Generation prompts and asset notes are recorded in [`public/art/pixel/`](public/art/pixel/). Generated full-resolution source images remain in its `source/` folder. Previous painterly assets remain available for provenance. Pixelify Sans is distributed under the SIL Open Font License; the license is included in [`public/fonts/pixelify-OFL.txt`](public/fonts/pixelify-OFL.txt).
