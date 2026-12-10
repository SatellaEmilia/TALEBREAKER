# TALEBREAKERS · Legends Reawakened

A browser roguelike deck-building game inspired by วรรณคดีไทย. Choose from five playable legends in an original fantasy adventure across Himmapan, the Sea of Illusions, and the golden citadel of Lanka. Play solo or share a private online co-op room with one friend. Both modes support English and Thai.

The campaign has **30 stages across three acts, 150 original card techniques, 27 relics, 12 potions, and 75–84 connected map nodes per seed**. Branching paths lead to battles, elite enemies, local story events, treasure rooms, merchants, and camps. Glowing trails show the legal next rooms; choosing one commits the route. Each act includes a treasure room and a camp before its boss. The Ancient Rootwarden, Queen Beneath the Tide, and Tenfold King await on stages 10, 20, and 30.

Combat starts with three energy per turn, five-card draws, visible enemy intentions, Block, Strength, Weak, Vulnerable, and Burn. Win cards, spend gold, rest, and permanently upgrade techniques during a run. Elite victories offer upgraded cards and a guaranteed new relic. Battles can also drop a potion. Carry three potions and use them without spending Energy; healing potions can be used between fights. Merchants sell cards, relics and potions, and offer one paid card removal per visit with an increasing price across visits. Hanuman starts with the Immortal Spirit relic, granting three Block at the beginning of every battle; the other legends begin with their own signature relics. Completing each of the first two acts adds 12 maximum HP, restores health, increases energy per turn, and offers a choice of three relics with real passive effects.

## Combat clarity and bosses

Selecting a targeted card previews the actual HP damage and Block absorbed above every available enemy. Hovering or focusing cards also shows healing, Block, card draw, Energy, powers and class bonuses. Previews simulate the same immutable reducer as the committed action, including multi-hit attacks, Weak, Vulnerable, armor piercing, lifesteal, relics and boss transitions. The turn forecast resolves Burn before enemy actions and displays the HP loss if the player ends the turn now.

Tap status icons, Block badges or enemy intentions for bilingual explanations and duration rules. Hold a hand card, right-click it, focus it and press **I**, or use **Inspect** to open a large readable card. Inspection never plays the card or spends Energy. A dismissible first-battle guide is saved separately from the run; Settings can replay it during any battle.

All three bosses change phase once at 50% HP and announce their new pattern with a harmless preparation action:

- Rootwarden summons two targetable roots that power a charged slam. Destroying roots weakens the slam; destroying both cancels it. Phase two regrows them once, and roots wither when their guardian falls.
- Tide Queen alternates high and low tide. Direct card Block decreases at high tide and increases at low tide; potion and relic Block are unaffected. Her barrier and modifiers grow in phase two.
- Tenfold King rotates Wrath, Veil and Ember stances, with separate multi-hit attacks, defenses and debuffs. The second phase strengthens the same visible cycle.

Existing v4 saves preserve their progress and safely initialize boss mechanics on load.

## Play

Sign in, create a Talebreakers account, or enter a display name to play as a guest before opening the title menu. Returning players with an active session go straight to the menu. Your browser uses the same session for solo journeys and online co-op. Open **Player account** from the title menu to sign out or end a guest session and return to the player access screen.

- Click or tap a card. Cards that target an enemy—including the Enchanted Melody skill—then require you to select an enemy. Self-targeted cards resolve immediately; all-enemy attacks affect every living opponent.
- Read enemy intentions before spending energy. Block absorbs damage and expires at the beginning of your next turn.
- Use **1–9** to select a card, **Enter** to use a selected targeted card on the first living enemy, **Escape** to cancel targeting or close a dialog, and **E** or **Space** to end your turn.
- Open **The Journey**, **Your Deck**, **The Codex**, or the battle log to inspect your route, techniques, setting, and recent actions.
- Switch **EN / ไทย** in the header. Toggle sound with the speaker control or adjust **Music** and **Sound effects** independently in Settings. Sound begins after a user interaction and pauses while the game tab is hidden.

The original synthesized soundtrack uses wooden mallets, a breathy flute, plucked strings, warm chords, bass, hand drums, and soft metallic percussion, with a different theme for each region. These are original Thai-fantasy timbres synthesized locally, not recordings of traditional instruments. The forest has a 32-bar theme (about 69 seconds in battle) with an opening, a recurring melodic hook, a quieter middle, and a developed return. Forest exploration, regular battles, elites, and bosses share a musical clock and change arrangement on the next bar; returning from another screen resumes the forest phrase. Menu, camp, victory, defeat, and regional changes crossfade. Combat effects, card sounds, purchases, potions, treasure, upgrades, travel, and rewards have distinct cues. Ordinary attacks gently lower the music; dramatic entrances and fanfares get a deeper dip. Music and effects levels, including mute, save in this browser. All audio runs locally through Web Audio without external music downloads.

Render a stereo WAV reference mix with `npm run preview:music`. It writes `outputs/audio/forest-battle-preview.wav` using the same score, instrument buffers, tuning, and note envelopes as the game; its damped echo is approximate and it omits the browser's final compressor. Use `npm run preview:music -- --scene=rest --act=2 --out=outputs/audio/sea-camp.wav` for another scene, or `--loops=2` to inspect the loop handoff.

Choose **Music → Spotify** from the title menu, the musical-note control, or Settings to listen through Spotify's official embedded player on the game page. Paste a Spotify song, album, playlist link, embed link or URI and choose **Load player**, then press **Play** in the Spotify player. The floating player stays mounted across game dialogs and can be minimized while listening. **Stop and close** removes the player and stops its playback; loading the saved choice opens it again. Choosing **Original score** removes the Spotify player and resumes the adaptive soundtrack. Spotify listening fades out the original score while retaining game sound effects and the saved music volume. The game's mute control affects game audio; Spotify's own controls handle its playback. A song or artist name can open a separate Spotify search to find a link, while a playlist's songs can be selected directly in the embedded player. The selected link and music source save in this browser, but playback requires pressing Play again after a page reload. Spotify controls sign-in, availability and full-track versus preview access. No Spotify API key, client secret, custom audio streaming or downloading is used. See [Spotify's Embed documentation](https://developer.spotify.com/documentation/embeds) and [Widget Terms](https://developer.spotify.com/documentation/embeds/terms) for service limitations and conditions.

Progress, language, and mute preferences save automatically in this browser's local storage. Reloading opens the title menu with a preview of the saved run and a Continue action. New journeys offer three difficulty levels, an optional seed and one of three starting blessings. Settings → **Start a new journey** replaces the current run. Existing v1, v2 and v3 saves migrate to v4 while preserving their route layout, class, deck and progress. Completed seven-stage saves can continue beyond stage seven with their deck, health, gold, and history preserved.

Choose **Browse Compendium** on the entry screen or **Compendium** in the game menu to view every card, relic, potion, enemy, and chapter from the five bilingual **Timelines**. The full catalogue is available before signing in or starting a journey.

In a player session, the Compendium also shows your **Statistics** and **Run History**. Statistics track discoveries, timeline milestones, playtime, outcomes, streaks, and wins by difficulty. The Bestiary tracks solo encounters and defeats. Run History preserves finished and abandoned solo journeys with their route, inventory, deck, and seed for replay. The archive imports previous local history. Older records may lack playtime and final inventory details.

The verified Sites admin configured by `COOP_ADMIN_EMAIL` can sign in with ChatGPT from **Settings → Admin sign-in**. The admin sees **Solo stage testing** in the title menu and can choose any stage from 1 to 30, a legend, and a difficulty. During practice, select **Test stages** in the game header to restart at any stage. Practice runs are kept separate from saved journeys and run history.

## Online co-op

Choose **Play with a friend** from the title screen. The host creates a private room and shares its code or invitation link. After both players choose a legend, the host starts the expedition.

The co-op expedition runs for 30 rooms through Himmapan, the Sea of Illusions, and Lanka. The Ancient Rootwarden and the Queen Beneath the Tide wait at the end of the first two acts. Each player has their own deck, hand, health, Block, and Energy. Play cards against shared enemies, watch who they intend to attack, and lock in when ready. The enemy turn starts once every standing player locks in. Choose separate rewards between battles and a relic each after the first two bosses.

Room 30 is home to **สังข์ทอง**, a world boss with **1,000,000,000 HP** shared across all co-op expeditions. Both teammates have an opening round to deal damage before his lethal strike hits the entire party. Damage stays on the shared boss after a party falls. The live hit feed lists each player's display name and damage, and any signed-in co-op player can open it with **World boss**.

Rooms save their progress on the server. Guests can resume in the same browser while their guest session is active. Players with an account sign in with their email address and a password of at least four characters.

The configured Sites admin can use **Admin sign-in** on the co-op page, enter the game, and select **Test stages** to open a private practice expedition at any room from 1 to 30. Practice damage uses its own boss health and does not affect the live hit feed. The allowed verified account is configured through the hosted `COOP_ADMIN_EMAIL` runtime setting.

## Playable legends and cards

| Legend | Combat identity | Signature gift |
| --- | --- | --- |
| Hanuman | Swift attacks and momentum | Third attack card each turn grants one Energy |
| Phra Ram | Prepared arrows and exposed weaknesses | First attack card each turn gains three damage per hit |
| Phra Aphai Mani | Melody, Weak, and flowing card draw | First Skill each turn draws one additional card |
| Khun Phaen | Burning blades and talisman magic | First Burn card each turn applies two extra Burn |
| Nang Phisuea Samut | Tidal protection and Block-based attacks | Carries up to six remaining Block into the next turn |

Open **Legends** to inspect starting decks and choose a class. Open **Cards** for the searchable collection: filter by class, type, and rarity, inspect a card, and toggle its upgrade. Rewards, merchants, and event techniques match your class; Strike and Guard are shared. Each of the 150 card types has its own pixel illustration in `public/art/pixel/cards/`, including dedicated artwork for the shared cards. Upgrades and additional copies keep the same illustration so a technique remains recognizable. These lossless WebP files are extracted from the original class atlases with `node scripts/extract-card-art.mjs`.

The catalogue contains 150 original cards with bilingual names and rules, including multi-hit and all-enemy attacks, persistent combat powers, Retain, Innate, Ethereal, armor piercing, lifesteal, Dexterity, conditional damage, and attacks that scale with Block. It does not reproduce another game's card catalogue or artwork.

## Run locally

Requires Node.js **22.13.0 or later** and npm.

```sh
npm install
npm run dev
```

Open the local URL printed by the development server. The portable development profile starts on port 5173 by default. Player accounts and guest sessions require the local D1 migrations below.

```sh
npm run build
node --test src/game/*.test.js
npx tsc --noEmit
```

The first command creates the production build. The remaining commands verify the game rules and TypeScript configuration. Engine tests cover combat, all three bosses, relic passives, progression, save migration, malformed saves, and 220 seeded campaigns played through real actions with repeated save reloads. To preview the built Cloudflare Worker locally, run `npm start` after building; this does not publish the website.

Build the Worker and apply each pending D1 migration in order before running `npm start`:

```sh
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_coop_accounts_and_rooms.sql
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0001_coop_guest_identities.sql
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0002_coop_world_boss.sql
npm start
```

Use two separate browser profiles, or a regular window and a private window, to sign in as different players. Sites applies the migration to the hosted database during deployment.

## Project layout

Built with React, Vinext/Vite, CSS, Lucide icons, and Web Audio, with a Cloudflare Worker production target.

| File | Purpose |
| --- | --- |
| `app/page.tsx` | Main route |
| `app/game.jsx` | Game interface, dialogs, controls, and browser save handling |
| `app/globals.css` | Layout, typography, illustration layers, and visual effects |
| `app/pixel.css` | Active 16-bit theme, responsive square sprite alignment, and pixel typography |
| `app/combat-guide.jsx`, `app/reading.css` | Damage forecasts, status explanations, card inspection, tutorial and boss indicators |
| `src/game/preview.js` | Read-only outcome forecasts and bilingual status rules |
| `app/combat-fx.jsx` | Low-resolution canvas particles, stepped slashes, and combat feedback |
| `app/legend-ui.jsx` | Class selection and searchable card collection |
| `app/classes.css` | Responsive legend and library presentation |
| `app/journey-ui.jsx` | Connected route graph, potions, relic shelf, merchant and blessings |
| `app/run-meta.jsx` | Title/continue menu and run history |
| `app/roguelike.css`, `app/menu.css` | Responsive route, inventory, seed settings and title presentation |
| `src/game/journey.js` | Seeded connected route generation with guaranteed act structure |
| `src/game/class-cards.js` | 120 new original bilingual class techniques |
| `src/game/engine.js` | Immutable, seeded, JSON-serializable game rules and card definitions |
| `src/game/engine.test.js` | Combat, status, progression, reward, shop, camp, and terminal-state tests |
| `src/game/audio.js`, `src/game/score.js`, `src/game/music-instruments.js` | Original adaptive score, local instrument synthesis, effects, independent volumes, and audio lifecycle |
| `scripts/render-music-preview.mjs` | Offline WAV reference mix for auditioning the score and loop transitions |
| `src/game/audio.test.js` | Audio preferences, scheduling, scene transitions, mute, and browser lifecycle regressions |

## Adaptation and artwork

Hanuman and the wider visual setting draw inspiration from Thai literature and art. This game's storyline, card names, powers, encounters, and combat rules are original fantasy adaptations. The Codex distinguishes that invented material from the literary inspiration.

The active illustrations are **AI-generated in a detailed 16-bit Thai fantasy pixel art style**. Runtime backgrounds use a 384 × 216 grid, sprites use equal square atlas cells, and ability illustrations use four 96 × 96 cells. Nearest-neighbor rendering preserves the pixel grid; the UI uses square brass frames, hard shadows, and locally hosted Pixelify Sans. Thai text uses Noto Sans Thai for legibility. Combat effects render on a low-resolution canvas and movement uses discrete frames.

Generation prompts and asset notes are recorded in [`public/art/pixel/`](public/art/pixel/). New character pose sheets and 150 card illustrations are recorded in [`public/art/pixel/classes/prompts.md`](public/art/pixel/classes/prompts.md). Generated full-resolution source images remain in its `source/` folder. Previous painterly assets remain available for provenance. Pixelify Sans is distributed under the SIL Open Font License; the license is included in [`public/fonts/pixelify-OFL.txt`](public/fonts/pixelify-OFL.txt).

The [`artwork/`](artwork/) folder contains transparent character and item PNGs, outfit sprites and reference sheets, the editable Sang Thong Blender model with a GLB export, and rendered samples of the original soundtrack.

## License

The project’s original source code and documentation are available under the [MIT License](LICENSE).

The original artwork, including the illustrations in [`public/art/`](public/art/), exported assets in [`artwork/`](artwork/), and game icon, is available under [Creative Commons Attribution 4.0 International](LICENSE-ASSETS). That license also covers the original story, game writing, and music. Credit **TALEBREAKER contributors**, link to the project and license, and indicate any changes. [Project on GitHub](https://github.com/SatellaEmilia/TALEBREAKER) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

Bundled third-party material carries its own licenses. See the notices for [Pixelify Sans](public/fonts/pixelify-OFL.txt), [shadcn Tailwind CSS](vendor/shadcn-tailwind-4.13.0.LICENSE.md), and the [Sites Vite plugin](scripts/vite/sites-vite-plugin.LICENSE).
