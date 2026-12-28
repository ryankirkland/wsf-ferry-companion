"""Generate Kitsap tracks and a northern Sound field from Washington OSM."""

# /// script
# dependencies = ["osmium", "shapely", "numpy", "scipy", "pillow"]
# ///
import gzip
import json
from pathlib import Path

import numpy as np
import osmium
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt
from shapely import LineString, box, polygonize, union_all

source = "tools/pmtiles/data/sources/washington.osm.pbf"
water = []
courses = {}
for way in (
    osmium.FileProcessor(source)
    .with_locations()
    .with_filter(osmium.filter.EntityFilter(osmium.osm.WAY))
    .with_filter(osmium.filter.TagFilter(("route", "ferry"), ("natural", "coastline")))
):
    if not len(way.nodes) or not (
        47.15 < way.nodes[0].lat < 48.25 and -123.1 < way.nodes[0].lon < -122.1
    ):
        continue
    pts = [
        (round((n.lon + 122.625) * 75250, 2), round((47.562 - n.lat) * 111180, 2))
        for n in way.nodes
    ]
    if way.id in (1193449026, 1193449027, 1193449028):
        if pts[0][0] > 21000:
            pts.reverse()
        courses[
            {1193449026: "kingston", 1193449027: "southworth", 1193449028: "bremerton"}[way.id]
        ] = pts
    elif way.tags.get("natural") == "coastline":
        water.append(LineString(pts))

# Keep the Pier 50 approach south of the car slips, alongside the float.
for pts in courses.values():
    pts[-2:] = [(21310, -4330), (21514, -4330)]
# Align the departure with the outer side of the passenger pontoon.
courses["bremerton"][:1] = [(129.291, 63.044), (191.435, 156.220), (227, 168)]
courses["southworth"][1] = (9821, 5324)
assert len(courses) == 3
Path("web/src/app/crossing/fastTracks.json").write_text(
    json.dumps(courses, separators=(",", ":")) + "\n"
)
# Preserve the Seattle grid and texture budget. Sample 6.25 m north-south.
bounds = box(-4000, -29000, 28000, 1000)
polys = polygonize([union_all([bounds.boundary, *water]).intersection(bounds)]).geoms
track = LineString(courses["kingston"])
sea = max(polys, key=lambda s: s.intersection(track).length)
assert sea.contains(track)
mask = Image.new("L", (6400, 4800), 1)
draw = ImageDraw.Draw(mask)
for i, r in enumerate([sea.exterior, *sea.interiors]):
    draw.polygon([((x + 4000) / 5, (z + 29000) / 6.25) for x, z in r.coords], fill=int(i > 0))
land = np.asarray(mask)
result = np.empty_like(land)
for row in range(0, 4800, 600):
    start = max(0, row - 192)
    strip = land[start : row + 792]
    d = distance_transform_edt(strip, (1.25, 1)) - distance_transform_edt(1 - strip, (1.25, 1))
    result[row : row + 600] = np.clip(d[row - start : row - start + 600] + 64, 0, 255)
Path("web/public/crossing/north-sound.gz").write_bytes(gzip.compress(result.tobytes(), mtime=0))
