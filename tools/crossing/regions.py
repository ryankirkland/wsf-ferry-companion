"""Run uv run tools/crossing/regions.py from the repository root."""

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
from shapely import LineString, Polygon, box, polygonize, union_all

# Route linework by OSM way ID. A shared chart uses east and south metres.
areas = {
    "ana-sj": (
        -122.846,
        48.548,
        [
            1415600327,
            4780914,
            1415608234,
            482056544,
            507423344,
            507850512,
            1415609501,
            1293746293,
            1332127864,
            1332129002,
        ],
    ),
    "pt-cou": (-122.72, 48.14, [232488600]),
    "ed-king": (-122.44, 47.80, [198986193]),
    "muk-cl": (-122.32, 47.96, [5901929]),
    "f-v-s": (-122.45, 47.52, [5916039, 6420617, 188542733]),
    "pd-tal": (-122.51, 47.32, [12189777]),
}
out = Path("web/public/crossing")
ports = json.loads(Path("web/public/dev-fixtures/terminals.json").read_text())["terminals"]
roads = {
    "primary": 12,
    "secondary": 10,
    "tertiary": 9,
    "residential": 7,
    "unclassified": 7,
    "service": 5,
    "trunk": 13,
    "living_street": 6,
}
ways = []
for way in (
    osmium.FileProcessor("tools/pmtiles/data/sources/washington.osm.pbf")
    .with_locations()
    .with_filter(osmium.filter.EntityFilter(osmium.osm.WAY))
):
    if not len(way.nodes):
        continue
    tags = way.tags
    if (
        tags.get("natural") != "coastline"
        and tags.get("route") != "ferry"
        and tags.get("man_made") != "pier"
        and "building" not in tags
        and tags.get("highway") not in roads
    ):
        continue
    n = way.nodes[0]
    if not (47.14 < n.lat < 48.78 and -123.33 < n.lon < -122.1):
        continue
    if ("building" in tags or "highway" in tags) and not any(
        abs(n.lat - v["lat"]) < 0.011 and abs(n.lon - v["lon"]) < 0.016 for v in ports
    ):
        continue
    ways.append([way.id, dict(tags), [(n.lon, n.lat) for n in way.nodes]])


def field(sea):
    mask = Image.new("L", (6400, 4800), 1)
    draw = ImageDraw.Draw(mask)
    for i, r in enumerate([sea.exterior, *sea.interiors]):
        draw.polygon([((x + 4000) / 5, (z + 14000) / 5) for x, z in r.coords], fill=int(i > 0))
    land = np.asarray(mask)
    result = np.empty_like(land)
    # Cap the working set on laptops by processing overlapping strips.
    for row in range(0, 4800, 600):
        start = max(0, row - 192)
        strip = land[start : row + 792]
        d = distance_transform_edt(strip) - distance_transform_edt(1 - strip)
        result[row : row + 600] = np.clip(d[row - start : row - start + 600] + 64, 0, 255)
    return result


def generate(code, lon, lat, ids):
    mx = round(111320 * math.cos(math.radians(lat)))

    def local(p):
        return round(12000 + (p[0] - lon) * mx, 2), round(-2000 + (lat - p[1]) * 111180, 2)

    def terminal(p):
        d, k = min((math.dist(local((t["lon"], t["lat"])), p), t["id"]) for t in ports)
        assert d < 300
        return k

    bounds = box(-4000, -14000, 28000, 10000)
    streets = []
    paths, coast, buildings, piers = {}, [], [], []
    for key, t, pts in ways:
        if abs(pts[0][1] - lat) > 0.2 or abs(pts[0][0] - lon) > 0.37:
            continue
        if key in ids or key == 290241342:
            paths[key] = list(map(local, pts))
        elif t.get("natural") == "coastline":
            coast.append(LineString(list(map(local, pts))))
        elif t.get("highway") in roads and len(pts) > 1:
            streets.append((roads[t["highway"]], list(map(local, pts))))
        elif t.get("man_made") == "pier" and len(pts) > 1:
            piers.append(pts)
        elif "building" in t and len(pts) >= 4:
            buildings.append((t, pts))
    routes = []
    for key in ids:
        p = paths[key]
        if key == 1293746293:
            assert paths[290241342][-1] == p[0]
            p = paths[290241342][:-1] + p
        routes.append(dict(start=terminal(p[0]), end=terminal(p[-1]), points=p))
    polys = polygonize([union_all([bounds.boundary, *coast]).intersection(bounds)]).geoms
    track = LineString(routes[0]["points"])
    sea = max(polys, key=lambda shape: shape.intersection(track).length)
    terrain = field(sea)

    def depth(x, z):
        return int(terrain[int((z + 14000) // 5), int((x + 4000) // 5)]) - 64

    stops = []
    for route in routes:
        p = route["points"]
        line = LineString(p)
        assert sea.contains(line)
        for reverse in [False, True]:
            if reverse:
                p.reverse()
            x, z = p[0]
            stops.append((x, z))
            # Straighten the final ship length so the vehicle deck and fenders line up.
            leg = LineString(p)
            a, b = leg.interpolate(165).coords[0]
            angle = math.atan2(b - z, a - x)
            c, s = math.cos(angle), math.sin(angle)
            while len(p) > 2 and math.dist(p[0], p[1]) < 165:
                p.pop(1)
            if math.dist(p[0], p[1]) > 166:
                p.insert(1, (round(x + 165 * c, 2), round(z + 165 * s, 2)))
            reach = next((k for k in range(15, 560, 5) if depth(x - k * c, z - k * s) > 1), None)
            assert reach, (code, x, z)
            route["to" if reverse else "from"] = reach
            if reverse:
                p.reverse()
        assert sea.contains(LineString(p).buffer(16))

    def near(x, z):
        return min(math.hypot(x - a, z - b) for a, b in stops)

    # Road masks are centered on each lip, including alternate Anacortes slips.
    for x, z in set(stops):
        mask = Image.new("L", (1024, 1024))
        draw = ImageDraw.Draw(mask)
        for width, pts in streets:
            if math.dist(pts[0], (x, z)) > 2200:
                continue
            road = [(512 + (a - x) / 2, 512 + (b - z) / 2) for a, b in pts]
            draw.line(road, fill=116, width=round(width / 2) + 2)
            draw.line(road, fill=245, width=round(width / 2))
        (out / f"roads-{round(x)}-{round(z)}.gz").write_bytes(
            gzip.compress(mask.tobytes(), mtime=0)
        )
    blocks = []
    for t, pts in buildings:
        if near(*local(pts[0])) > 1020:
            continue
        poly = Polygon(list(map(local, pts)))
        if poly.area < 48:
            continue
        rect = poly.minimum_rotated_rectangle
        x, z = rect.centroid.coords[0]
        if depth(x, z) < 0 or depth(x, z) > (78 if poly.area > 400 else 43):
            continue
        a, b, c = list(rect.exterior.coords)[:3]
        w, d = math.dist(a, b), math.dist(b, c)
        if min(w, d) < 4 or max(w, d) > 150:
            continue
        levels = t.get("building:levels", "")
        h = min(23, 3.3 * int(levels)) if levels.isdigit() else 0
        blocks.append(
            [
                round(x),
                round(z),
                round(w),
                round(d),
                h,
                0,
                round(math.atan2(b[1] - a[1], b[0] - a[0]), 3),
            ]
        )
    floats = []
    for pts in piers:
        if near(*local(pts[0])) > 1150:
            continue
        line = LineString(list(map(local, pts))).simplify(1.5)
        if line.is_ring:
            continue
        for a, b in zip(line.coords, list(line.coords)[1:], strict=False):
            x, z = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
            if 10 < math.dist(a, b) < 300 and near(x, z) > 130 and depth(x, z) < 0:
                floats.append([*a, *b])
    print(
        code,
        len(blocks),
        len(floats),
        [(r["start"], r["from"], r["end"], r["to"]) for r in routes],
        flush=True,
    )
    (out / (code + ".gz")).write_bytes(gzip.compress(terrain.tobytes(), compresslevel=5, mtime=0))
    (out / (code + ".json")).write_text(
        json.dumps(dict(blocks=blocks, floats=floats), separators=(",", ":")) + "\n"
    )
    return dict(lon=lon, lat=lat, mx=mx, routes=routes)


charts = {code: generate(code, *values) for code, values in areas.items()}
Path("web/src/app/crossing/charts.json").write_text(
    json.dumps(charts, separators=(",", ":")) + "\n"
)
