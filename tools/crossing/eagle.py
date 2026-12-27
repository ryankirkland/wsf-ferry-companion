"""Rebuild Eagle Harbor from the same Washington extract as extract.py."""

# /// script
# dependencies = ["osmium", "shapely"]
# ///
import gzip
import json
import math
from pathlib import Path

import osmium
from shapely import Polygon

out = Path("web/src/app/crossing/bainbridge")
land = gzip.decompress(Path("web/public/crossing/sound.gz").read_bytes())
source = "tools/pmtiles/data/sources/washington.osm.pbf"
blocks, legs = [], {}


def collect(key, tags, points):
    if key in (188300879, 371521188):
        legs[key] = points
        return
    x, z = points[0]
    if not (7100 < x < 11200 and -7560 < z < -4560 and len(points) >= 4):
        return
    footprint = Polygon(points)
    if footprint.area < 62:
        return
    rect = footprint.minimum_rotated_rectangle
    x, z = rect.centroid.coords[0]
    if 8450 < x < 8700 and -6860 < z < -6600:
        return  # assembled as part of the terminal
    distance = land[int((z + 14000) // 5) * 6400 + int((x + 4000) // 5)] - 64
    if distance < 0 or distance > (94 if footprint.area > 380 else 37):
        return
    a, b, c = list(rect.exterior.coords)[:3]
    width, depth = math.dist(a, b), math.dist(b, c)
    if min(width, depth) < 4:
        return
    levels = tags.get("building:levels", "")
    height = min(18, 3.25 * int(levels)) if levels.isdigit() else 0
    angle = math.atan2(b[1] - a[1], b[0] - a[0])
    blocks.append([round(x), round(z), round(width), round(depth), height, 0, round(angle, 3)])


for way in (
    osmium.FileProcessor(source)
    .with_locations()
    .with_filter(osmium.filter.EntityFilter(osmium.osm.WAY))
):
    if not len(way.nodes) or ("building" not in way.tags and way.tags.get("route") != "ferry"):
        continue
    n = way.nodes[0]
    if 47.59 < n.lat < 47.66 and -122.57 < n.lon < -122.32:
        collect(
            way.id,
            way.tags,
            [
                (round((n.lon + 122.625) * 75250, 2), round((47.562 - n.lat) * 111180, 2))
                for n in way.nodes
            ],
        )

# Store west to east for projection. Straighten the last two ship lengths
# to clear the central dolphin at Colman Dock with a Jumbo Mark II.
assert legs[188300879][-1] == legs[371521188][0]
track = (legs[188300879][1:] + legs[371521188][1:])[::-1]
# Align the north slip with its fender line through the final turn.
track[1:3] = [[8784, -6709.94], [8876, -6691.67]]
track.extend([[21315, -4547], [21456.48, -4547]])
for name, data in (("course", track), ("blocks", blocks)):
    (out / (name + ".json")).write_text(json.dumps(data, separators=(",", ":")) + "\n")
