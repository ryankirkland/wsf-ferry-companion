# Scenic crossing

People who want to leave the Sound on a television can follow a simulated MV Kitsap from Bremerton to Colman Dock at `/crossing/`. This is a looping hour-long sailing. Cinematic playback takes ten minutes. It follows a fixed course independent of the live fleet, weather, and service disruptions.

Move the pointer, touch the screen or press a key to reveal controls. Select a camera or leave Director on for a sequence of two-minute shots in simulated time. Seek anywhere with the slider. The controls stay visible while paused. Playback requests a screen wake lock when the browser permits it. For a repeatable Rich Passage check, load `/crossing/?t=830&v=0&pause=1`. Views 0 through 4 are trailing, deck, waterline, aerial and shore. A shore camera holds its position for a shot and pans to follow the ferry.

## Geography and reuse

Run `uv run tools/crossing/extract.py` at the project root with the local Washington extract from the PMTiles build in place. No runtime tile server or external assets are used. The derived database in `web/public/crossing/` is © OpenStreetMap contributors, available under the [Open Database License](https://www.openstreetmap.org/copyright). The two files are distributed directly with the export.

- `course.json` stores the eastbound points from relation 5516442, using the Bremerton slip closest to the site's anchor. The center of the 100 m vessel stops half a length short of each ramp. Building records contain east, south, width, depth, height (zero when unknown), pier flag and rotation in radians. Generic pier envelopes within 17 m of the course are excluded to keep the hull clear. Positions are local metres from longitude -122.625 and latitude 47.562.
- `sound.gz` is a gzip-compressed 6400 by 4800 unsigned byte signed-distance field. Its northwest corner is (-4000, -14000) and cells measure 5 m. Subtract 64 and multiply by 5 to recover approximate metres inland, saturated far from shore. The distance field supports continuous beach shading and avoids triangulating a large coastal polygon in the browser.

The coastline and building locations are mapped. Relief, distant mountains, vegetation, missing heights, dock detail, sky and lighting are artistic approximations. Kitsap uses the local WSDOT vessel statistics sample for its 328 ft 2 in length, 78 ft 8 in beam and 16 knot service speed reference. Deck geometry is an interpretation. This is unsuitable for navigation.

## Rendering and checks

The isolated WebGL 2 renderer uses instanced procedural meshes and a mirrored render pass for reflections. Water shades camera rays using depth, wind-driven normal bands, Fresnel reflectance, sunlight, shoaling and swell. A ribbon sampled from previous poses follows the turns and tapers with speed and age. Reconstructing the recent path after a seek keeps wake history bounded. The engine trades resolution and mesh density for frame time and can pace rendering near 30 Hz under load. A browser needs WebGL 2, a texture limit of at least 6400 and gzip DecompressionStream support.

Run the crossing unit test to check coast clearance and camera transforms. The Playwright regression exercises the static export, including the loop boundary. For visual review, compare all five cameras at 830 seconds, departure, the open Sound, the skyline at 3100 and the dock at 3500. Check in hardware Chromium at 1920 by 1080 with the renderer identified. Record frame intervals and backing buffer dimensions together since adaptive scaling can mask a slow GPU.
