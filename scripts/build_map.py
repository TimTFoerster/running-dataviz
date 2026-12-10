"""
Builds the Olympiapark map layer drawn behind the stacked run tracks on the index page.

The map is written straight into the coordinate system of the track SVGs
(src/lib/assets/runs/olypark/*.svg, made by fit_to_svg.py with
--shared-viewport --center 48.175 11.546598 --radius-km 1.2, 1000x1000, padding 40),
so a point on the map and the same point on a track have identical x/y. Cropping and
resizing then only ever change one shared viewBox (see src/lib/runTracks.ts).

Styling follows docs/map.py (theme "custom_silkscreen_cyan"), without labels.

Usage (needs geopandas and shapely, e.g. the info-project venv):
    python scripts/build_map.py path/to/cache.gpkg

cache.gpkg is the OSM cache docs/map.py writes (layers edges, parks, water, buildings).
"""

import json
import math
import sys
from pathlib import Path

import geopandas as gpd
import shapely
from shapely.geometry import LineString, MultiLineString, MultiPolygon, Polygon, box

OUT_DIR = Path(__file__).resolve().parent.parent / "src/lib/assets/maps"
SVG_OUT = OUT_DIR / "olympiapark.svg"
JSON_OUT = OUT_DIR / "olympiapark.json"

# Must match the track export (src/lib/assets/runs/recreate_command.txt).
CENTER_LAT, CENTER_LON = 48.175, 11.546598
RADIUS_KM = 1.2
SIZE = 1000.0
PADDING = 40.0
EARTH_RADIUS_M = 6_371_000.0

# Area of the map in track units. Larger than the tracks, so there is room to crop wider.
MAP_EXTENT = (-200.0, -200.0, 1200.0, 1200.0)
# Geometry simplification in track units (1 unit is about 2.6 m).
SIMPLIFY = 0.4

BLUE = "#00BEE1"
GREEN = "#8CC53E"
SILVER = "#B1B2B4"
VIOLET = "#5581C3"
DARK = "#000000"
LIGHT = "#F7F7F7"

ACTIVE = {
    "bg": GREEN, "parks": GREEN, "water": BLUE, "buildings": VIOLET,
    "buildings_edge": DARK, "roads_minor": LIGHT, "roads_major": SILVER, "zone_border": LIGHT,
}
INACTIVE = {
    "bg": "#EAF4F7", "parks": "#DFECEF", "water": "#D4E4EC", "buildings": "#E2ECEF",
    "buildings_edge": None, "roads_minor": "#CFE0E6", "roads_major": SILVER,
}

# fmt: off
OLYMPIA_ZONE_COORDS = [
    [11.5474379, 48.159599], [11.5394708, 48.1646672], [11.5381521, 48.1658665],
    [11.5383842, 48.1696918], [11.5388549, 48.1723651], [11.5393904, 48.1767914],
    [11.5397474, 48.1786203], [11.5399422, 48.1806222], [11.5403317, 48.1822021],
    [11.5414206, 48.1862471], [11.5517381, 48.1859699], [11.5581128, 48.1759833],
    [11.5602012, 48.1740839], [11.5613188, 48.1685896], [11.5570826, 48.1687456],
    [11.5556532, 48.1684856], [11.5543798, 48.1678443], [11.5531902, 48.1665755],
    [11.5528777, 48.1651694], [11.5528122, 48.1615524], [11.5516056, 48.1615427],
    [11.5508132, 48.1614021], [11.5499918, 48.1609754], [11.5474379, 48.159599],
]
# fmt: on


def make_projection():
    """lon/lat -> track x/y, exactly as fit_to_svg.py's project_point with shared bounds."""
    d_lat = math.degrees(RADIUS_KM * 1000.0 / EARTH_RADIUS_M)
    d_lon = math.degrees(RADIUS_KM * 1000.0 / (EARTH_RADIUS_M * math.cos(math.radians(CENTER_LAT))))
    min_lat, max_lat = CENTER_LAT - d_lat, CENTER_LAT + d_lat
    min_lon, max_lon = CENTER_LON - d_lon, CENTER_LON + d_lon

    cos_ref = math.cos(math.radians((min_lat + max_lat) / 2.0))
    min_x, max_x = min_lon * cos_ref, max_lon * cos_ref
    min_y, max_y = min_lat, max_lat
    avail = SIZE - 2.0 * PADDING
    scale = min(avail / (max_x - min_x), avail / (max_y - min_y))
    offset_x = PADDING + (avail - (max_x - min_x) * scale) / 2.0
    offset_y = PADDING + (avail - (max_y - min_y) * scale) / 2.0

    def project(geom):
        return shapely.transform(
            geom,
            lambda lonlat: (lonlat * [cos_ref, -1.0] + [-min_x, max_y]) * scale + [offset_x, offset_y],
        )

    return project


def to_track_units(gdf, project, clip):
    """Reproject a layer to WGS84, then into track units, clipped to the map extent."""
    if gdf is None or gdf.empty:
        return []
    shapes = []
    for geom in gdf.to_crs("EPSG:4326").geometry:
        if geom is None or geom.is_empty:
            continue
        shape = project(geom).intersection(clip)
        if not shape.is_empty:
            shapes.append(shape.simplify(SIMPLIFY, preserve_topology=True))
    return shapes


def fmt(value):
    return f"{value:.1f}".rstrip("0").rstrip(".")


def ring_path(coords):
    points = list(coords)
    return "M" + "L".join(f"{fmt(x)},{fmt(y)}" for x, y in points[:-1]) + "Z"


def polygon_path(shape):
    polygons = shape.geoms if isinstance(shape, MultiPolygon) else [shape] if isinstance(shape, Polygon) else []
    if not isinstance(shape, (Polygon, MultiPolygon)) and hasattr(shape, "geoms"):
        polygons = [g for g in shape.geoms if isinstance(g, Polygon)]
    return "".join(
        ring_path(poly.exterior.coords) + "".join(ring_path(ring.coords) for ring in poly.interiors)
        for poly in polygons
    )


def line_path(shape):
    if isinstance(shape, LineString):
        lines = [shape]
    elif isinstance(shape, MultiLineString):
        lines = list(shape.geoms)
    elif hasattr(shape, "geoms"):
        lines = [g for g in shape.geoms if isinstance(g, LineString)]
    else:
        lines = []
    return "".join(
        "M" + "L".join(f"{fmt(x)},{fmt(y)}" for x, y in line.coords) for line in lines if len(line.coords) > 1
    )


def split(shapes, zone):
    inside = [s.intersection(zone) for s in shapes]
    outside = [s.difference(zone) for s in shapes]
    return [s for s in inside if not s.is_empty], [s for s in outside if not s.is_empty]


def layer(layer_id, d, **attributes):
    if not d:
        return ""
    attrs = " ".join(f'{key.replace("_", "-")}="{value}"' for key, value in attributes.items() if value is not None)
    return f'<path id="{layer_id}" d="{d}" {attrs}/>\n'


def draw(prefix, theme, parks, water, buildings, minor, major):
    union = lambda shapes, to_path: "".join(to_path(s) for s in shapes)
    return "".join([
        layer(f"{prefix}-parks", union(parks, polygon_path), fill=theme["parks"], fill_rule="evenodd"),
        layer(f"{prefix}-water", union(water, polygon_path), fill=theme["water"], fill_rule="evenodd"),
        layer(
            f"{prefix}-buildings", union(buildings, polygon_path), fill=theme["buildings"], fill_rule="evenodd",
            stroke=theme["buildings_edge"], stroke_width="0.4" if theme["buildings_edge"] else None,
        ),
        layer(f"{prefix}-roads-minor", union(minor, line_path), fill="none", stroke=theme["roads_minor"],
              stroke_width="1", stroke_linecap="round", stroke_linejoin="round"),
        layer(f"{prefix}-roads-major", union(major, line_path), fill="none", stroke=theme["roads_major"],
              stroke_width="2.4", stroke_linecap="round", stroke_linejoin="round"),
    ])


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    cache = Path(sys.argv[1])
    available = set(gpd.list_layers(cache)["name"])
    read = lambda name: gpd.read_file(cache, layer=name) if name in available else None

    project = make_projection()
    clip = box(*MAP_EXTENT)
    zone = project(Polygon(OLYMPIA_ZONE_COORDS))

    edges = read("edges")
    is_major = edges["highway"].astype(str).str.contains("primary|secondary|tertiary")
    parks = to_track_units(read("parks"), project, clip)
    water = to_track_units(read("water"), project, clip)
    buildings = to_track_units(read("buildings"), project, clip)
    minor = to_track_units(edges[~is_major], project, clip)
    major = to_track_units(edges[is_major], project, clip)

    layers = {name: split(shapes, zone) for name, shapes in
              dict(parks=parks, water=water, buildings=buildings, minor=minor, major=major).items()}
    inside = {name: value[0] for name, value in layers.items()}
    outside = {name: value[1] for name, value in layers.items()}

    x0, y0, x1, y1 = MAP_EXTENT
    view_box = [x0, y0, x1 - x0, y1 - y0]
    svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{" ".join(fmt(v) for v in view_box)}" '
        f'width="{fmt(view_box[2])}" height="{fmt(view_box[3])}">\n'
        f'<rect x="{fmt(x0)}" y="{fmt(y0)}" width="{fmt(view_box[2])}" height="{fmt(view_box[3])}" fill="{INACTIVE["bg"]}"/>\n'
        + draw("inactive", INACTIVE, **outside)
        + layer("zone", polygon_path(zone), fill=ACTIVE["bg"], stroke=ACTIVE["zone_border"], stroke_width="1.2")
        + draw("active", ACTIVE, **inside)
        + "</svg>\n"
    )

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    SVG_OUT.write_text(svg, encoding="utf-8")
    JSON_OUT.write_text(json.dumps({"viewBox": view_box}, indent="\t") + "\n", encoding="utf-8")
    print(f"Wrote {SVG_OUT} ({SVG_OUT.stat().st_size / 1e6:.1f} MB) and {JSON_OUT}")


if __name__ == "__main__":
    main()
