"""Extract hillside rooftops omitted by the main route's distance/area filter."""

# /// script
# dependencies = ["osmium", "shapely"]
# ///
import gzip
import json
import math
from pathlib import Path

import osmium
from shapely import LineString

root = Path(__file__).resolve().parents[2] / "web"
coast = gzip.decompress((root / "public/crossing/sound.gz").read_bytes())
source = "tools/pmtiles/data/sources/washington.osm.pbf"
homes = []
for way in (
    osmium.FileProcessor(source)
    .with_locations()
    .with_filter(osmium.filter.EntityFilter(osmium.osm.WAY))
):
    if "building" not in way.tags or len(way.nodes) < 4:
        continue
    p = way.nodes[0]
    if not (-122.648 < p.lon < -122.61 and 47.535 < p.lat < 47.549):
        continue
    rect = LineString(
        [
            (round((n.lon + 122.625) * 75250, 2), round((47.562 - n.lat) * 111180, 2))
            for n in way.nodes
        ]
    ).minimum_rotated_rectangle
    if rect.geom_type != "Polygon":
        continue
    x, z = round(rect.centroid.x), round(rect.centroid.y)
    if not (-1650 < x < 980 and 1490 < z < 2900):
        continue
    distance = (coast[(z + 14000) // 5 * 6400 + (x + 4000) // 5] - 64) * 5
    a, b, c = list(rect.exterior.coords)[:3]
    w, d = round(math.dist(a, b)), round(math.dist(b, c))
    if not (10 <= distance < 420 and 110 <= w * d <= 650):
        continue
    if distance > 145 and w * d < 215:
        continue
    angle = round(math.atan2(b[1] - a[1], b[0] - a[0]), 3)
    homes.append([x, z, w, d, 0, 0, angle])

out = root / "src/app/crossing/portOrchardHomes.json"
out.write_text(json.dumps(sorted(homes), separators=(",", ":")) + "\n")
print(len(homes), "rooftops")
