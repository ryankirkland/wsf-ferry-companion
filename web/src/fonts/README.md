# Self-hosted fonts

`roboto-latin-wght-normal.woff2` - Roboto (variable weight 100-900, latin
subset), from Google Fonts (fonts.gstatic.com, Roboto v51), SIL Open Font
License 1.1. Loaded once in `src/app/layout.tsx` as `--font-sans`; the only
UI and map-label family per ADR-0008. Basemap labels drawn by MapLibre use
the glyph PBFs under `/assets/fonts`, not this file.

Roboto ships no Arrows block (U+2190-21FF), so a text "→" falls back to a
system font. Draw arrows as SVG icons rather than adding a fallback face.

`fraunces-brand.ttf` is the Google Fonts Fraunces 600 subset for
`SoundFerries` (v40, SIL Open Font License 1.1, see Fraunces-OFL.txt).
Only the stacked logo in Brand.module.css uses it. The subset keeps
the lettering local without adding another general UI font.
