"""Run with uv run tools/crossing/streets.py using the same OSM extract as extract.py."""

# /// script
# dependencies = ["osmium", "shapely", "numpy", "scipy", "pillow"]
# ///
import gzip
from pathlib import Path

import osmium
from PIL import Image, ImageDraw

# Two local 2048 m by 4096 m districts at 1 m per texel. Keep the
# procedural shader independent of the number of OSM ways in view.
widths = dict(
    primary=16,
    secondary=13,
    tertiary=10,
    residential=7,
    service=5,
    unclassified=7,
    pedestrian=6,
    living_street=6,
    trunk=16,
)
roads = []
source = "tools/pmtiles/data/sources/washington.osm.pbf"
for way in (
    osmium.FileProcessor(source)
    .with_locations()
    .with_filter(osmium.filter.EntityFilter(osmium.osm.WAY))
    .with_filter(osmium.filter.TagFilter(*[("highway", k) for k in widths]))
):
    if way.tags.get("tunnel") == "yes" or len(way.nodes) < 2:
        continue
    p = way.nodes[0]
    if not (-122.65 < p.lon < -122.30 and 47.535 < p.lat < 47.635):
        continue
    east = p.lon > -122.4
    origin = (20480, -6800) if east else (-1380, -2048)
    path = [
        (round((n.lon + 122.625) * 75250) - origin[0], round((47.562 - n.lat) * 111180) - origin[1])
        for n in way.nodes
    ]
    if any(-20 < x < 2068 and -20 < y < 4116 for x, y in path):
        roads.append((east, path, widths[way.tags["highway"]]))

result = Image.new("L", (4096, 4096))
for east in [False, True]:
    district = Image.new("L", (2048, 4096))
    draw = ImageDraw.Draw(district)
    for border, value in [(5, 92), (0, 212), (-2, 255)]:
        for side, path, width in roads:
            if side == east:
                draw.line(path, value, width + border, joint="curve")
    result.paste(district, (2048 if east else 0, 0))
Path("web/public/crossing/streets.gz").write_bytes(gzip.compress(result.tobytes(), mtime=0))
print(len(roads), "street segments")
