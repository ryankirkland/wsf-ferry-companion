"""Run from repo root with uv run tools/crossing/extract.py."""

# /// script
# dependencies = ["osmium", "shapely", "numpy", "scipy", "pillow"]
# ///
import gzip
import json
import math
from pathlib import Path

import numpy as np
import osmium
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt
from shapely import LineString, Point, box, line_merge, polygonize, union_all
from shapely.affinity import rotate

# East and south in local metres around 47.56 N. WSF relation 5516442.
bounds = box(-4000, -14000, 28000, 10000)
route, shore, blocks = [], [], []
filters = [("natural", "coastline"), ("route", "ferry"), ("man_made", "pier")]
source = "tools/pmtiles/data/sources/washington.osm.pbf"
for w in (
    osmium.FileProcessor(source)
    .with_locations()
    .with_filter(osmium.filter.EntityFilter(osmium.osm.WAY))
):
    tags = w.tags
    if not (any(tags.get(k) == v for k, v in filters) or "building" in tags):
        continue
    p = w.nodes[0]
    if "building" in tags and not (-122.65 < p.lon < -122.30 and 47.53 < p.lat < 47.63):
        continue
    line = LineString(
        [
            (round((n.lon + 122.625) * 75250, 2), round((47.562 - n.lat) * 111180, 2))
            for n in w.nodes
        ]
    )
    if w.id in (5919117, 1174688761, 1174688760):
        route.append(line)
    elif tags.get("natural") == "coastline" and line.intersects(bounds):
        shore.append(line)
    elif "building" in tags or tags.get("man_made") == "pier":
        x, z = line.centroid.coords[0]
        pier = tags.get("man_made") == "pier"
        try:
            h = (
                float(tags.get("height", "0").split(" ")[0])
                or float(tags.get("building:levels", "0")) * 3.3
            )
        except ValueError:
            h = 0
        if pier or h > 24 or x > 20600 or x < 500 or (x < 12500 and line.distance(Point(x, z)) > 4):
            rect = line.minimum_rotated_rectangle
            if rect.geom_type != "Polygon":
                continue
            a, b, c = list(rect.exterior.coords)[:3]
            mid = rect.centroid
            blocks.append(
                [
                    round(mid.x),
                    round(mid.y),
                    round(math.dist(a, b)),
                    round(math.dist(b, c)),
                    round(h),
                    int(pier),
                    round(math.atan2(b[1] - a[1], b[0] - a[0]), 3),
                ]
            )
track = line_merge(union_all(sorted(route, key=lambda r: r.length)[1:]))
if track.coords[0][0] > 1000:
    track = track.reverse()
print(track.length, track.simplify(100))
polys = polygonize([union_all([bounds.boundary, *shore]).intersection(bounds)]).geoms
sea = max(polys, key=lambda p: p.intersection(track).length)
print(len(polys), sea.area, track.difference(sea).length, len(blocks))

out = Path("web/public/crossing")
mask = Image.new("L", (6400, 4800), 1)
draw = ImageDraw.Draw(mask)
for i, r in enumerate([sea.exterior, *sea.interiors]):
    draw.polygon([((x + 4000) / 5, (z + 14000) / 5) for x, z in r.coords], fill=int(i > 0))
land = np.asarray(mask)
distance = distance_transform_edt(land) - distance_transform_edt(1 - land)
(out / "sound.gz").write_bytes(
    gzip.compress(np.clip(distance + 64, 0, 255).astype("uint8").tobytes(), mtime=0)
)
# Oriented envelopes can extend past real pier edges. Preserve 5 m
# clearance beyond the 12 m half-beam through bends and both berths.
lane = track.buffer(17)
filtered = []
for x, z, w, d, h, pier, angle in blocks:
    dist = track.distance(Point(x, z))
    house = (
        800 < x < 12500
        and dist < 1100
        and abs(sea.boundary.distance(Point(x, z))) < 85
        and w * d > 90
    )
    if dist > 2600 or not (pier or h > 24 or w * d > 650 or house):
        continue
    if pier:
        envelope = box(x - w / 2, z - d / 2, x + w / 2, z + d / 2)
        if lane.intersects(rotate(envelope, angle, use_radians=True)):
            continue
    filtered.append([x, z, w, d, h, pier, angle])
(out / "course.json").write_text(
    json.dumps(dict(points=list(track.coords), blocks=filtered), separators=(",", ":"))
)
print(len(filtered))
