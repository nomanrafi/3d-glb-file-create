"""Build the 2D outline of the bitcoin symbol (as seen in assets/Bitcoin.jpg).

Coordinates are traced in image pixels of assets/Bitcoin.jpg (2000x2000),
then converted to meters: X = (px - CX)/1000, Y = (BASE - py)/1000.
Output: assets/bitcoin_outline.json  -> {"polygons": [{"exterior": [...], "holes": [[...]]}]}
Run: python3 src/make_outline.py
"""
import json, os
from shapely.geometry import box, Point, Polygon, mapping
from shapely.ops import unary_union

def stadium_right(x0, y0, y1, xr):
    """Rectangle from x0 with a fully rounded right side ending at xr."""
    r = (y1 - y0) / 2
    cx = xr - r
    return unary_union([box(x0, y0, cx, y1), Point(cx, (y0 + y1) / 2).buffer(r, 128)])

def rounded(g, r):
    # soften convex and concave corners slightly (real metal letters are never razor sharp)
    return g.buffer(-r, 32).buffer(r, 32).buffer(r * 0.6, 32).buffer(-r * 0.6, 32)

body = unary_union([
    box(650, 350, 930, 465),            # top-left serif
    box(650, 875, 930, 990),            # bottom-left serif
    box(770, 350, 930, 990),            # stem
    stadium_right(900, 350, 650, 1272), # upper bowl
    stadium_right(900, 640, 990, 1305), # lower bowl
    box(805, 215, 915, 360),            # top bars
    box(960, 215, 1070, 360),
    box(805, 980, 915, 1125),           # bottom bars
    box(960, 980, 1070, 1125),
])
holes = unary_union([
    stadium_right(925, 462, 632, 1137),
    stadium_right(925, 727, 902, 1165),
])
holes = holes.buffer(-6, 32).buffer(6, 32)
shape = rounded(body, 10).difference(holes).simplify(0.35)

CX, BASE = 977.0, 1125.0   # center x of symbol, bottom of bars
def conv(coords):
    pts = [((x - CX) / 1000.0, (BASE - y) / 1000.0) for x, y in coords]
    if pts[0] == pts[-1]:
        pts = pts[:-1]
    return pts

polys = [shape] if shape.geom_type == "Polygon" else list(shape.geoms)
out = {"polygons": [{"exterior": conv(p.exterior.coords),
                     "holes": [conv(i.coords) for i in p.interiors]} for p in polys]}
path = os.path.join(os.path.dirname(__file__), "..", "assets", "bitcoin_outline.json")
json.dump(out, open(path, "w"))
print("polygons:", len(polys), "holes:", [len(p.interiors) for p in polys],
      "points:", sum(len(p.exterior.coords) for p in polys), "bounds(px):", shape.bounds)
