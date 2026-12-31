# Design Direction: Paper Sound

Established in ADR-0002, updated by [ADR-0009](../adr/0009-sound-light.md). Source of truth for tokens, map visual language,
and voice. Judged against live prototypes: `moodboards/paper-sound.html`
(identity) and `moodboards/paper-sound-map.html` (real-geography proof).
Parked polish lives in [delights.md](delights.md) - never block a milestone on it.

## The idea

Cut-paper warmth on real geography. Flat layered color, soft paper shadows,
an accent that changes with the light, grain instead of gloss. Whimsy comes from the cut
edges, the boats, and the words; cleanliness from flatness and restraint.
The map is the product's soul and must stand alone as ambient wall art,
adapting to Puget Sound's actual day, dusk, and night.

## Color tokens

CSS custom properties; the map applies the same values to basemap layers at
runtime. Day is the reference; dusk and night are full palettes, not filters.

| Token | Day | Dusk | Night | Use |
|---|---|---|---|---|
| `--land` | `#efe9db` | `#e8d7bd` | `#131f26` | basemap land |
| `--green` | `#c9d5b5` | `#bcc4a0` | `#17281f` | parks, woods |
| `--water` | `#74a8b0` | `#587b92` | `#1f3a46` | the Sound |
| `--waterway` | `#8db8be` | `#6f8ea2` | `#27444f` | rivers, minor water |
| `--road` | `#ddd5c2` | `#d4c3a5` | `#20303a` | minor roads (texture, not information) |
| `--road-major` | `#d3c9b2` | `#c8b696` | `#273a45` | highways |
| `--ink` | `#18354a` | `#402e28` | `#e4efff` | text, labels |
| `--ink-soft` | `#506779` | `#705c52` | `#b2c7df` | secondary text |
| `--halo` | `#f2efe9` | `#eee0c6` | `#131f26` | label halos |
| `--water-text` | `#33606a` | `#3e5a6e` | `#6f98a2` | water-body labels |
| `--paper` | `#eff7fc` | `#fff3e9` | `#0f2035` | app page background |
| `--card` | `#ffffff` | `#fffcf8` | `#192f49` | cards |
| `--card-line` | `#cddfe9` | `#ecd6c4` | `#344e69` | card borders/dividers |
| `--accent` | `#09649e` | `#a54308` | `#8bc9ff` | actions, emphasis, charts |
| `--hill-shadow` | `#a3947a` | `#87735c` | `#070e13` | hillshade shadows (exaggeration .28/.30/.35) |
| `--hill-light` | `#fdf9ee` | `#f8e8ca` | `#1e3944` | hillshade highlights |

Vessel sprite: hull `#fffdf6` / `#f6ecd9` / `#d9d3c2` · cabin `#007b5f` /
`#0a6b55` / `#0e5544` · windows `#eaf3ef` / `#ffcf7a` / `#ffcf7a` (windows go
amber the moment dusk begins - the lantern moment is the brand) · stack
`#e5674b` / `#d05a40` / `#8f4433` · wake `#26737b` / `#4c6f84` / `#7fd8b8`.

Status colors (reserved, never decorative): ontime `#dff0e6`/`#106648` ·
delay `#fce8cf`/`#8a5310` · boarding `#e3eaf9`/`#33508f` · alert edge `#e8a13c`.
The pill-less warning pair rides the modes, because it is small text painted
straight onto `--card` with no tinted background to lean on: warn `#855c13` /
`#7c570c` / `#ffcc70` · alarm `#ae403d` / `#a52535` / `#ff9e9e`, each tuned to
at least 4.6:1 on that mode's card (added 2026-08-30 for the drive-up counts;
the fixed status pair above is measured against its own `-bg`, which is why it
can be mode-independent).
Grain: canvas-baked speckle, dark `rgba(38,51,58,.06)` on day/dusk, light
`rgba(255,255,255,.05)` at night, ~55% coverage, tiled 96px.

## Type

Superseded 2026-10-25 by [ADR-0008](../adr/0008-roboto-and-fog-layout.md):

- **Roboto** (variable 100-900) for everything: display, headings, numbers,
  body, UI, captions. One self-hosted file, `--font-sans`.
- Labels on the map: Roboto 700, uppercase, tracked `.10-.16em`, always haloed.
- Scale: display `clamp(2.2rem,5vw,3.4rem)/800` · h2 `2rem/700` · card title
  `1.25rem/700` · body `1rem/1.55` · caption `.85rem` · micro `.72rem/700 upper`.
- Map-rendered basemap labels keep engine fonts (glyph PBFs under
  `/assets/fonts`).

## Map visual language

- **Stack:** MapLibre GL + vector tiles (OpenFreeMap in prototypes), basemap
  recolored to tokens at runtime; hillshade from open terrain data under the
  water layer; grain sheet over paint, under labels; buildings/POI/transit
  hidden; basemap town names suppressed for our five terminal towns.
- **Vessel states (honesty is a feature):**
  - *Underway* - sprite + wake, name beneath. Wake only while moving.
  - *At dock / dwelling* - no wake, "at dock", holds just offshore of the label.
  - *Out of service / yard* - 62% opacity, plain-language note ("resting ·
    back 2:05 pm"), parked at Eagle Harbor. Never hidden, never "sailing".
  - *Stale data* (source older than 5 min) - desaturated + "as of h:mm".
    Stale is a state, not an error.
- **Terminals:** rounded-square dot + tracked-caps label; west-shore labels
  extend left, east-shore right; Eagle Harbor styled soft.
- **Routes:** dotted ink lines at ~45% opacity, terminal to terminal.
- **Declutter:** below zoom ~10.2 vessel names/states and soft labels hide;
  sprites and terminal names carry the scene.
- **Motion:** rAF glide with dock dwells; `prefers-reduced-motion` renders a
  static scene; ambient mode re-measures and re-frames on resize/visibility.
- **Modes:** day / dusk / night switched on real Puget Sound time (auto), with
  manual override. Everything re-tints: basemap, hillshade, grain, sprites, UI.

## Voice

Warm, brief, concrete, never cutesy about people's time.
- Delay: "Wenatchee is running 12 minutes behind. The 6:20 just became the smart choice."
- Empty: "That was the last boat tonight. First one out tomorrow is 4:45 AM."
- Loading: the map's own vessel sprite sketched on stroke by stroke - hull,
  cabin, windows, stack, wake - then filled in the mode tokens until it is the
  map's boat exactly, looping until the map is up (`LoadingFerry`,
  2026-09-01). "Talking to the Sound..." stays as its accessible name (it is
  an image, not a live region); reduced-motion users get the finished boat.
- Numbers are honest: percentiles over means, denominators stated, cancellations never hidden.
