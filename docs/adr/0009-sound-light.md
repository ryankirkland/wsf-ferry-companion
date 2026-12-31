# ADR-0009 - Match interface colors to Puget Sound light

Accepted. Updates the application colors in ADR-0002.

## Decision

Use the existing Pacific clock to select the page, card, text and action
colors defined in [the design direction](../design/direction.md). Day uses
blue, dusk uses orange and night uses a pale blue accent on navy. The shared
shoreline fades into the active page background. Keep vessel paint, parkland,
service status and air quality colors meaningful.

One provider owns the clock and visibility listener across client navigation.
The existing pre-hydration stamp covers the first paint. A manual map choice
lasts through navigation in this page session. Reloading returns to Auto.
Ambient and simulated crossings inherit the map choice. Live tracking defaults to Pacific time. The 3D lighting control stays local to crossings.

## Alternatives and consequences

Page-local timers avoid shared state but leave static pages stuck on the
arrival palette and lose manual selections during navigation. One clock
keeps the surfaces aligned without persistent storage or a new service.
A token change can affect every screen. Check normal text contrast on both
surfaces, map label parity and all three illustrations before releasing.
