"""Run after extract.py to keep the mapped volumes within Seattle building shells."""

# /// script
# dependencies = ["osmium", "shapely>=2.1", "numpy", "scipy", "pillow"]
# ///
import json
from pathlib import Path

import osmium
from shapely import Polygon, constrained_delaunay_triangles, orient_polygons

course = Path("web/public/crossing/course.json")
data = json.loads(course.read_text())
parents = {
    (x, z): i for i, (x, z, w, d, h, p, a) in enumerate(data["blocks"]) if x > 20500 and not p
}
buildings = {}
parts = []
source = "tools/pmtiles/data/sources/washington.osm.pbf"
for way in (
    osmium.FileProcessor(source)
    .with_locations()
    .with_filter(osmium.filter.EntityFilter(osmium.osm.WAY))
    .with_filter(osmium.filter.KeyFilter("building:part", "building"))
):
    p = way.nodes[0]
    if not (-122.353 < p.lon < -122.319 and 47.592 < p.lat < 47.624 and way.is_closed()):
        continue
    poly = Polygon(
        [
            (round((n.lon + 122.625) * 75250, 2), round((47.562 - n.lat) * 111180, 2))
            for n in way.nodes
        ]
    )
    if not poly.is_valid or poly.area < 10:
        continue
    tags = way.tags
    if "building:part" not in tags:
        c = poly.minimum_rotated_rectangle.centroid
        k = (round(c.x), round(c.y))
        if k in parents:
            buildings[k] = poly
        continue
    try:
        h = float(tags.get("height", "0").split(" ")[0]) or 3.3 * float(
            tags.get("building:levels", "0")
        )
        bottom = float(tags.get("min_height", "0").split(" ")[0]) or 3.3 * float(
            tags.get("building:min_level", "0")
        )
    except ValueError:
        continue
    if not 0 <= bottom < h <= 345:
        continue
    material = tags.get("building:material", "")
    color = tags.get("building:colour", "")
    try:
        tint = int(color[1:], 16) if len(color) == 7 and color.startswith("#") else 0
    except ValueError:
        tint = 0
    parts.append((poly, round(bottom, 1), round(h, 1), tint, material))

groups = {}
for poly, lo, h, tint, material in parts:
    pt = poly.representative_point()
    nearby = [
        key
        for key in buildings
        if abs(key[0] - pt.x) < 150 and abs(key[1] - pt.y) < 150 and buildings[key].covers(pt)
    ]
    if not nearby:
        continue
    k = max(nearby, key=lambda key: poly.intersection(buildings[key]).area)
    if poly.intersection(buildings[k]).area < poly.area * 0.85:
        continue
    shape = orient_polygons(poly.simplify(0.45))
    vertices = [
        (round((x - k[0]) * 10), round((z - k[1]) * 10))
        for x, z in list(shape.exterior.coords)[:-1]
    ]
    if len(set(vertices)) != len(vertices) or len(vertices) > 180:
        continue
    ring = Polygon(vertices)
    if not ring.is_valid:
        continue
    indices = []
    for tri in constrained_delaunay_triangles(ring).geoms:
        indices.extend(vertices.index(p) for p in list(tri.exterior.coords)[:3])
    if len(indices) != 3 * (len(vertices) - 2):
        continue
    groups.setdefault(k, []).append([lo, h, tint, material, vertices, indices])

sections = {}
for k, volumes in groups.items():
    tallest = max(part[1] for part in volumes)
    if tallest < 22 or tallest < 0.82 * data["blocks"][parents[k]][4]:
        continue
    base = max((part[1] for part in volumes if part[0] == 0), default=0)
    if not base:
        continue
    # Some mechanical penthouses omit their supporting story. Carry the
    # footprint down to the highest overlapping floor or the foundation.
    supports = []
    for part in sorted(volumes, key=lambda v: v[0]):
        outline = Polygon(part[4])
        if part[0]:
            floor = max((h for shape, h in supports if shape.intersects(outline)), default=0)
            part[0] = min(part[0], floor)
        supports.append((outline, part[1]))
    sections[str(parents[k])] = volumes
data["sections"] = sections
course.write_text(json.dumps(data, separators=(",", ":")))
print(len(sections), sum(map(len, sections.values())), course.stat().st_size)
