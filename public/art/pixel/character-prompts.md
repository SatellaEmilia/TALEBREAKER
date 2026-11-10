# TALEBREAKERS pixel character assets

Created on 2026-11-10 with the built-in `image_gen` tool. These are AI-generated native pixel-art assets inspired by Thai fantasy imagery. No API fallback was used.

The original generated files and alpha-cleanup variants are retained in `source/`. Final game assets use nearest-neighbor resizing and exact atlas extraction through Sharp; no smoothing, palette filter, procedural redraw, or background replacement was applied by the extraction code. Generated alpha channels were preserved.

## Final files

| File | Dimensions | Contents |
| --- | --- | --- |
| `hanuman-action.png` | 256 × 256 | Four 128 × 128 poses in a 2 × 2 atlas |
| `hanuman.png` | 128 × 128 | Top-left ready pose, extracted without trimming |
| `enemy-atlas.png` | 384 × 256 | Six 128 × 128 sprites in a 3 × 2 atlas |
| `yaksha.png`, `naga.png`, `wraith.png` | 128 × 128 each | Top row, left to right |
| `boss.png`, `tidequeen.png`, `rootwarden.png` | 128 × 128 each | Bottom row, left to right |

Keep `image-rendering: pixelated` when displaying these assets. Idle and action sprites share the same untrimmed square cell, so their CSS width, height, left, and bottom offsets should match.

## Sprite bounds

Coordinates below include alpha ≥ 128 pixels in the final 128 × 128 native cells. Transparent padding is intentionally preserved.

| Sprite / pose | Bounds (left, top, right, bottom) | Bottom padding |
| --- | --- | --- |
| Hanuman ready (top left) | 9, 3, 116, 114 | 13 px |
| Hanuman lunge (top right) | 1, 14, 126, 114 | 13 px |
| Hanuman spin (bottom left) | 3, 8, 124, 117 | 10 px |
| Hanuman guard (bottom right) | 10, 8, 115, 117 | 10 px |
| Yaksha | 20, 10, 105, 106 | 21 px |
| Naga | 22, 11, 102, 106 | 21 px |
| Wraith | 16, 11, 105, 107 | 20 px |
| Tenfold King | 18, 9, 107, 103 | 24 px |
| Tide Queen | 21, 9, 107, 103 | 24 px |
| Rootwarden | 10, 10, 109, 103 | 24 px |

The bottom-row Hanuman poses place the feet three native pixels lower than the ready/lunge poses. A 2.34375% vertical position correction can align their foot baseline when switching rows. Enemy sprites have generous cell margins and no cross-cell overlap.

## Source files and selection

- `source/hanuman-generated.png`: initial generated 1254 × 1254 atlas.
- `source/hanuman-clean.png`: selected 1254 × 1254 alpha-cleanup edit; nearest-neighbor resized to 256 × 256.
- `source/enemies-generated.png`: initial generated 1536 × 1024 atlas.
- `source/enemies-clean.png`: intermediate alpha-cleanup edit.
- `source/enemies-final.png`: selected 1536 × 1024 margin-corrected atlas; nearest-neighbor resized to 384 × 256.

The enemy correction shrinks and centers the characters within their exact cells to preserve full crowns, weapons, and Rootwarden branches. Every extracted PNG retains an alpha channel and thousands of fully transparent background pixels.

## Hanuman generation prompt

Use case: stylized-concept.
Asset type: production game sprite animation atlas, native 16-bit pixel art on a genuinely transparent background.
Create ONE exact square 2 columns by 2 rows sprite sheet of the SAME Hanuman white monkey hero. Canvas concept: 1024 x 1024, four equally sized square 512 x 512 cells, boundaries exactly at the middle horizontal and vertical. Each cell is a complete independent sprite, no overlap, no frame borders, no labels, no text.
Style: authentic meticulously pixel-placed 16-bit action RPG sprite art, as if each cell were drawn at 128 x 128 source pixels and enlarged 4 times by nearest neighbor. Sharp square pixel clusters, hard stepped silhouette edges, flat discrete color ramps, limited cohesive palette of ivory white, midnight outline, antique gold, teal shadows, crimson red. Clearly visible square pixels. NO smooth painted shading, NO gradients, NO blurred glows, NO antialiasing, NO photorealism, NO 3D rendering.
Character: heroic Thai Ramakien-inspired Hanuman, white monkey face and white fur, readable curved monkey tail, elegant tiered traditional Thai gold crown and ornate Thai gold armor, red waist sash and cloth, white limbs, gold bracers and shin armor, carrying an ornate gold trident/blade staff. Three-quarter side-facing RIGHT. Consistent identity, armor, palette and body proportions in every cell. The hero is the same size in all four cells and stands on the same baseline at 88 percent of each cell's height. Full head crown, tail, weapon, feet fully contained with generous transparent margins.
TOP LEFT: ready/anticipation pose facing right, knees bent, weapon held diagonally, poised for battle.
TOP RIGHT: forceful forward lunge and horizontal staff strike facing right, one leg extended, staff entirely within this cell.
BOTTOM LEFT: dynamic spinning wind strike facing right, tail and red sash sweeping, a few hard-edged pale teal pixel wind arcs around the staff, completely contained.
BOTTOM RIGHT: compact guarded pose facing right, staff held defensively across body, a small angular cyan pixel ward near the forearms.
Transparency: every background pixel outside the sprites is true transparent alpha. No opaque background, no checkerboard drawn in image, no scenery, no floor, no ground platform, no cast shadow, no soft shadow. Keep each cell isolated and slice-ready.

## Enemy generation prompt

Use case: stylized-concept.
Asset type: cohesive production enemy sprite atlas for a Thai fantasy 16-bit game, native pixel art with genuinely transparent background.
Create ONE landscape atlas in an EXACT 3 columns x 2 rows grid, total aspect ratio 3:2, conceptually 1536 x 1024 with six equal square 512 x 512 cells. Column boundaries exactly at 1/3 and 2/3, row boundary exactly at 1/2. Each cell contains ONE separate full-body enemy sprite, centered, fully contained inside its own square with generous transparent margins. No sprite overlaps another cell.
Style: authentic meticulously pixel-placed 16-bit action RPG sprite art, as if each sprite were drawn at 128 x 128 source pixels then enlarged 4 times with nearest neighbor. Sharp square pixel clusters, stepped dark outlines, clearly visible pixels, flat discrete color ramps and a restrained jewel-tone palette with consistent gold and midnight shadows. No painterly textures, no smooth shading, no gradients, no glow blur, no antialiasing, no photorealism, no 3D. Rich readable Thai ornament expressed in chunky pixel clusters.
All enemies face LEFT toward the player, same side-view battle perspective, feet or coil base at 87 percent of each cell's height, full crowns, tails, fins and weapons contained. Broad distinctive silhouettes; no text or labels.
TOP LEFT: powerful green Thai Yaksha temple guardian, emerald skin, tusked khon-inspired face, tall tiered gold crown, ornate Thai gold armor and crimson waistcloth, carrying a chunky golden club, ready stance facing left.
TOP MIDDLE: turquoise coiled Naga serpent, elegant Thai gold crest and gold neck ornaments, sapphire belly, sinuous tail coiled beneath upright head, threatening face turned left. Readable serpent shape.
TOP RIGHT: spectral forest Wraith, floating skeletal-mask spirit under ragged dark teal hood, cyan pixel eyes, purple-black drapery and angular teal ghost tendrils, no soft glows, wispy silhouette constructed from solid pixel clusters.
BOTTOM LEFT: imposing crimson Tenfold King, a single demon ruler with a broad multi-crowned silhouette suggesting ten faces through small stacked ornate masks, red skin, heavy antique gold royal Thai armor, violet waistcloth, huge dark gold sword or club, faces left. All crowns inside cell.
BOTTOM MIDDLE: Sea Tide Queen, regal aquatic queen with turquoise skin, elegant Thai-style gold crown, teal and gold regalia, flowing turquoise fin-shaped cape and a sapphire trident, poised and powerful, faces left. Distinct from serpent.
BOTTOM RIGHT: ancient forest Rootwarden tree guardian, huge dark bark body, knotted roots as legs, moss-green branch shoulders, small Thai gold shrine-crown, bright amber pixel eyes, broad branch club, faces left. Strong treelike silhouette.
Transparency: outside each sprite every background pixel is true transparent alpha. No opaque backgrounds or drawn checkerboards, no scenery, no ground planes, no platforms, no cast shadows, no soft effects, no borders, no grid lines, no text. Slice-ready sprite atlas.

## Hanuman alpha-cleanup edit

Use case: background-extraction. Edit the supplied 2x2 Hanuman sprite atlas. Preserve the exact four pixel-art poses, character design, colors, details, cell boundaries, pixel clusters, and square atlas layout. Fix ONLY the background and alpha edges: remove ALL gray haze, fuzzy semitransparent halos, dirty pixels, colored spill, glow clouds, and soft shadows outside the sharply outlined sprites. Every pixel outside each sprite silhouette and the intentional HARD pixel wind/ward arcs must have alpha exactly 0. Every solid sprite pixel must have alpha fully opaque. Keep the hard stair-step pixel edges without blur or antialiasing. Do not add checkerboard, backdrop, lighting, texture, floor, frame, labels, or text. The result must be a clean, truly transparent slice-ready 2x2 native 16-bit pixel sprite sheet. Keep full staff weapons and tails contained in their original individual cells.

## Enemy alpha-cleanup edit

Use case: background-extraction. Edit the supplied 3x2 enemy sprite atlas. Preserve the exact six enemy sprites, their crisp pixel art, silhouettes, colors, poses, details, and exact equal 3-column by 2-row atlas arrangement. Fix ONLY the background and alpha edges. COMPLETELY REMOVE the entire brown-gray-teal background, all hazy colored pools, glows, shadows and speckles between and around the six sprites. Outside each sprite's hard dark stepped pixel-art outline, set alpha to exactly 0, with fully transparent empty cell margins. Inside each sprite retain solid opaque pixels. No soft alpha, no antialiasing, no gradients or halos. Do not redraw characters or add anything. No checkerboard painted into image, no ground, no background, no text, no labels, no frames. Deliver a genuinely transparent clean sprite atlas retaining the 3:2 overall aspect ratio and six equally sized square cells.

## Final enemy margin correction

Use case: precise-object-edit.
Edit this exact native pixel-art 3-column by 2-row enemy atlas. Keep all six character identities, artwork, poses, colors, transparent background, pixel clusters, and 3:2 canvas aspect ratio. Important final production correction: EVERY character must be completely contained inside its own exact square cell with at least a 6% fully transparent margin on ALL FOUR sides. The equal cell boundaries are at x=1/3, x=2/3 and y=1/2. Currently the bottom-right Rootwarden branch crosses slightly into the Tide Queen cell, and some crowns nearly touch the top. Shrink each complete character sprite uniformly by about 12%, then center it horizontally within its ORIGINAL cell and align its feet/coil base to 88% down its cell, leaving 12% empty below. Rootwarden must have its full left branch entirely inside the bottom-right cell; no stray root pixels may appear in the bottom-middle Tide Queen cell. Do not add any background, halo, shadow, blur, glow, text, gridlines, labels, or new details. True alpha0 everywhere outside character silhouettes; keep solid opaque hard stepped pixel edges. Output one exact six-cell slice-ready 3:2 sprite atlas.

