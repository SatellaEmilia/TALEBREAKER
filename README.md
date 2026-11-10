# WANAKHADI · Legends Reawakened

A browser roguelike deck-building game inspired by วรรณคดีไทย. Play as Hanuman in an original fantasy adventure through the Himmapan forest, with English and Thai interfaces and painterly fantasy illustrations.

The complete first act has **seven floors and fifteen card techniques**. Branching paths lead to battles, elite enemies, story events, merchants, and camps before a final boss. Combat includes three energy per turn, five-card draws, visible enemy intentions, Block, Strength, Weak, Vulnerable, and Burn. Win cards, spend gold, rest, and permanently upgrade techniques during a run. The starting Immortal Spirit relic grants three Block at the beginning of every battle.

## Play

- Click or tap a card. Cards that target an enemy—including the Enchanted Melody skill—then require you to select an enemy. Self-targeted cards resolve immediately; all-enemy attacks affect every living opponent.
- Read enemy intentions before spending energy. Block absorbs damage and expires at the beginning of your next turn.
- Use **1–9** to select a card, **Enter** to use a selected targeted card on the first living enemy, **Escape** to cancel targeting or close a dialog, and **E** or **Space** to end your turn.
- Open **The Journey**, **Your Deck**, **The Codex**, or the battle log to inspect your route, techniques, setting, and recent actions.
- Switch **EN / ไทย** in the header. Toggle sound with the speaker control or in Settings. Sound begins after a user interaction.

Progress, language, and mute preferences save automatically in this browser's local storage. Reloading resumes the run. Settings → **Start a new journey** replaces the current run. Saves remain on the current browser and device.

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

The first command creates the production build. The remaining commands verify the game rules and TypeScript configuration. To preview the built Cloudflare Worker locally, run `npm start` after building; this does not publish the website.

## Project layout

Built with React, Vinext/Vite, CSS, Lucide icons, and Web Audio, with a Cloudflare Worker production target.

| File | Purpose |
| --- | --- |
| `app/page.tsx` | Main route |
| `app/game.jsx` | Game interface, dialogs, controls, and browser save handling |
| `app/globals.css` | Layout, typography, illustration layers, and visual effects |
| `src/game/engine.js` | Immutable, seeded, JSON-serializable game rules and card definitions |
| `src/game/engine.test.js` | Combat, status, progression, reward, shop, camp, and terminal-state tests |
| `src/game/audio.js` | Synthesized sound effects and mute control |
| `public/art/` | Game illustrations and generation prompts |

## Adaptation and artwork

Hanuman and the wider visual setting draw inspiration from Thai literature and art. This game's storyline, card names, powers, encounters, and combat rules are original fantasy adaptations. The Codex distinguishes that invented material from the literary inspiration.

The illustrations are **AI-generated in a painterly Thai fantasy style**. Generation prompts and asset notes are recorded in [`public/art/prompts.md`](public/art/prompts.md).
