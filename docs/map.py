import json
import sys
from pathlib import Path
import geopandas as gpd
import matplotlib as mpl
import matplotlib.pyplot as plt
import osmnx as ox
import xml.etree.ElementTree as ET
from shapely.geometry import Polygon

# Keep SVG vectors and Helvetica <text> tags clean and editable
mpl.rcParams["svg.fonttype"] = "none"
mpl.rcParams["path.simplify"] = True
mpl.rcParams["path.simplify_threshold"] = 0.2
mpl.rcParams["font.family"] = "sans-serif"
mpl.rcParams["font.sans-serif"] = ["Helvetica", "Helvetica Neue", "Arial"]

# Collection 1 - Design Focus Olympia (Otl Aicher 1972)
BLUE = "#00BEE1"
GREEN = "#8CC53E"
SILVER = "#B1B2B4"
VIOLET = "#5581C3"
DARK_GREEN = "#00B16A"
ORANGE = "#F89E1D"
YELLOW = "#FFD300"
LIGHT = "#F7F7F7"
DARK = "#000000"

CACHE_FILE = Path("cache.gpkg")
PREVIEW_FILE = "preview.png"
SVG_OUT_FILE = "styled_map.svg"
BUILDINGS_JSON_FILE = "buildings.json"
BATCH_DIR = Path("theme_previews")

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

THEME_PAIRS = {
    "01_isar_daylight": {
        "active": {
            "bg": LIGHT, "parks": GREEN, "water": BLUE, "buildings": SILVER,
            "buildings_edge": "none", "roads_minor": SILVER, "roads_major": VIOLET,
            "zone_border": VIOLET,
        },
        "inactive": {
            "bg": LIGHT, "parks": "#ECEEED", "water": "#E4E9EC", "buildings": "#E6E7E8",
            "buildings_edge": "none", "roads_minor": "#DCDDDD", "roads_major": SILVER,
            "credit_color": DARK,
        },
    },
    "02_tent_roof_mono": {
        "active": {
            "bg": LIGHT, "parks": DARK_GREEN, "water": BLUE, "buildings": LIGHT,
            "buildings_edge": DARK, "roads_minor": SILVER, "roads_major": DARK,
            "zone_border": DARK,
        },
        "inactive": {
            "bg": "#EAEAEA", "parks": "#DFDFDF", "water": "#D6D8DA", "buildings": "#E2E2E2",
            "buildings_edge": "none", "roads_minor": "#CFCFCF", "roads_major": SILVER,
            "credit_color": DARK,
        },
    },
    "03_silkscreen_cyan": {
        "active": {
            "bg": BLUE, "parks": GREEN, "water": VIOLET, "buildings": LIGHT,
            "buildings_edge": "none", "roads_minor": LIGHT, "roads_major": DARK,
            "zone_border": DARK,
        },
        "inactive": {
            "bg": "#EAF4F7", "parks": "#DFECEF", "water": "#D4E4EC", "buildings": "#E2ECEF",
            "buildings_edge": "none", "roads_minor": "#CFE0E6", "roads_major": SILVER,
            "credit_color": DARK,
        },
    },
    "04_sunlit_velodrome": {
        "active": {
            "bg": YELLOW, "parks": DARK_GREEN, "water": BLUE, "buildings": LIGHT,
            "buildings_edge": "none", "roads_minor": ORANGE, "roads_major": DARK,
            "zone_border": DARK,
        },
        "inactive": {
            "bg": LIGHT, "parks": "#EFECE0", "water": "#E4E8EA", "buildings": "#EAE9E4",
            "buildings_edge": "none", "roads_minor": "#DCDAD2", "roads_major": SILVER,
            "credit_color": DARK,
        },
    },
    "05_night_floodlights": {
        "active": {
            "bg": DARK, "parks": DARK_GREEN, "water": VIOLET, "buildings": SILVER,
            "buildings_edge": "none", "roads_minor": SILVER, "roads_major": BLUE,
            "zone_border": BLUE,
        },
        "inactive": {
            "bg": "#1A1C1E", "parks": "#222624", "water": "#20252B", "buildings": "#25272A",
            "buildings_edge": "none", "roads_minor": "#2E3135", "roads_major": "#45494F",
            "credit_color": LIGHT,
        },
    },
    "custom_silkscreen_cyan": {
        "active": {
            "bg": GREEN, "parks": GREEN, "water": BLUE, "buildings": VIOLET,
            "buildings_edge": DARK, "roads_minor": LIGHT, "roads_major": SILVER,
            "zone_border": LIGHT, "route_glow": YELLOW, "route_core": ORANGE,
        },
        "inactive": {
            "bg": "#EAF4F7", "parks": "#DFECEF", "water": "#D4E4EC", "buildings": "#E2ECEF",
            "buildings_edge": "none", "roads_minor": "#CFE0E6", "roads_major": SILVER,
        },
    },
}

ACTIVE_PAIR = "custom_silkscreen_cyan"


def split_by_zone(gdf: gpd.GeoDataFrame, zone_gdf: gpd.GeoDataFrame):
    if gdf.empty:
        return gdf, gdf
    inside = gpd.clip(gdf, zone_gdf)
    inside = inside[~inside.is_empty]

    zone_geom = zone_gdf.geometry.union_all()
    outside = gdf.copy()
    outside["geometry"] = outside.geometry.difference(zone_geom)
    outside = outside[~outside.is_empty]
    return inside, outside


def load_or_fetch_layers(zone_gdf: gpd.GeoDataFrame, cache_path: Path):
    utm_crs = zone_gdf.estimate_utm_crs()
    zone_p = zone_gdf.to_crs(utm_crs)

    if cache_path.exists():
        layers = gpd.list_layers(cache_path)["name"].tolist()
        edges_p = gpd.read_file(cache_path, layer="edges").to_crs(utm_crs)
        parks_p = gpd.read_file(cache_path, layer="parks").to_crs(utm_crs) if "parks" in layers else gpd.GeoDataFrame()
        water_p = gpd.read_file(cache_path, layer="water").to_crs(utm_crs) if "water" in layers else gpd.GeoDataFrame()
        buildings_p = gpd.read_file(cache_path, layer="buildings").to_crs(utm_crs) if "buildings" in layers else gpd.GeoDataFrame()
        return edges_p, parks_p, water_p, buildings_p, zone_p

    print("Fetching OSM data (first run only)...")
    minx, miny, maxx, maxy = zone_gdf.total_bounds
    pad = 0.008
    bbox = (minx - pad, miny - pad, maxx + pad, maxy + pad)

    G = ox.graph_from_bbox(bbox, network_type="all", retain_all=True)
    edges = ox.graph_to_gdfs(G, nodes=False)[["highway", "geometry"]]
    parks = ox.features_from_bbox(bbox, tags={"leisure": "park", "landuse": ["forest", "grass", "meadow"]})
    water = ox.features_from_bbox(bbox, tags={"natural": "water", "waterway": "riverbank"})
    buildings = ox.features_from_bbox(bbox, tags={"building": True})

    edges_p = edges.to_crs(utm_crs)
    edges_p.to_file(cache_path, layer="edges", driver="GPKG")

    parks_p = parks[parks.geometry.type.isin(["Polygon", "MultiPolygon"])][["geometry"]].to_crs(utm_crs) if not parks.empty else gpd.GeoDataFrame()
    water_p = water[water.geometry.type.isin(["Polygon", "MultiPolygon"])][["geometry"]].to_crs(utm_crs) if not water.empty else gpd.GeoDataFrame()

    if not buildings.empty:
        bldgs_poly = buildings[buildings.geometry.type.isin(["Polygon", "MultiPolygon"])].copy()
        if "name" not in bldgs_poly.columns:
            bldgs_poly["name"] = None
        buildings_p = bldgs_poly[["name", "geometry"]].to_crs(utm_crs)
    else:
        buildings_p = gpd.GeoDataFrame(columns=["name", "geometry"], crs=utm_crs)

    if not parks_p.empty:
        parks_p.to_file(cache_path, layer="parks", driver="GPKG")
    if not water_p.empty:
        water_p.to_file(cache_path, layer="water", driver="GPKG")
    if not buildings_p.empty:
        buildings_p.to_file(cache_path, layer="buildings", driver="GPKG")

    return edges_p, parks_p, water_p, buildings_p, zone_p


def plot_buildings_layer(ax, buildings: gpd.GeoDataFrame, theme: dict, gid_prefix: str, zorder: int, track_named: bool = False) -> dict:
    """
    Plots buildings. When track_named=True (active zone), unnamed buildings are batch-plotted
    together for speed, while each named building gets its own <g id="bldg_N"> in the SVG DOM
    and is recorded in the returned {id: name} dictionary.
    """
    building_names = {}
    if buildings.empty:
        return building_names

    has_name_col = "name" in buildings.columns
    if not track_named or not has_name_col:
        buildings.plot(
            ax=ax,
            color=theme["buildings"],
            edgecolor=theme["buildings_edge"],
            linewidth=0.25,
            zorder=zorder,
            gid=f"{gid_prefix}_buildings",
        )
        return building_names

    is_named = buildings["name"].notna() & (buildings["name"].astype(str).str.strip() != "")
    unnamed = buildings[~is_named]
    named = buildings[is_named]

    if not unnamed.empty:
        unnamed.plot(
            ax=ax,
            color=theme["buildings"],
            edgecolor=theme["buildings_edge"],
            linewidth=0.25,
            zorder=zorder,
            gid=f"{gid_prefix}_buildings_unnamed",
        )

    for idx, (_, row) in enumerate(named.iterrows(), start=1):
        bldg_id = f"bldg_{idx}"
        building_names[bldg_id] = str(row["name"]).strip()
        single_gdf = gpd.GeoDataFrame([row], crs=buildings.crs)
        single_gdf.plot(
            ax=ax,
            color=theme["buildings"],
            edgecolor=theme["buildings_edge"],
            linewidth=0.25,
            zorder=zorder + 0.1,
            gid=bldg_id,
        )

    return building_names


def plot_map_layers(ax, edges, parks, water, buildings, theme: dict, gid_prefix: str, zorder_offset: int, track_named_buildings: bool = False) -> dict:
    if not parks.empty:
        parks.plot(ax=ax, color=theme["parks"], edgecolor="none", zorder=1 + zorder_offset, gid=f"{gid_prefix}_parks")
    if not water.empty:
        water.plot(ax=ax, color=theme["water"], edgecolor="none", zorder=2 + zorder_offset, gid=f"{gid_prefix}_water")

    building_names = plot_buildings_layer(
        ax,
        buildings,
        theme,
        gid_prefix=gid_prefix,
        zorder=3 + zorder_offset,
        track_named=track_named_buildings,
    )

    if not edges.empty:
        is_major = edges["highway"].astype(str).str.contains("primary|secondary|tertiary")
        if (~is_major).any():
            edges[~is_major].plot(
                ax=ax, color=theme["roads_minor"], linewidth=0.6, zorder=4 + zorder_offset, gid=f"{gid_prefix}_roads_minor"
            )
        if is_major.any():
            edges[is_major].plot(
                ax=ax, color=theme["roads_major"], linewidth=1.4, zorder=5 + zorder_offset, gid=f"{gid_prefix}_roads_major"
            )

    return building_names


def render_to_axis(
    ax,
    split_data,
    zone_p: gpd.GeoDataFrame,
    active_theme: dict,
    inactive_theme: dict,
    font_scale: float = 1.0,
    track_named_buildings: bool = False,
) -> dict:
    edges_in, edges_out, parks_in, parks_out, water_in, water_out, bldgs_in, bldgs_out = split_data

    ax.set_facecolor(inactive_theme["bg"])
    plot_map_layers(ax, edges_out, parks_out, water_out, bldgs_out, inactive_theme, gid_prefix="inactive", zorder_offset=0)

    zone_p.plot(ax=ax, color=active_theme["bg"], edgecolor=active_theme["zone_border"], linewidth=0.8, zorder=10, gid="active_zone_bg")
    building_names = plot_map_layers(
        ax,
        edges_in,
        parks_in,
        water_in,
        bldgs_in,
        active_theme,
        gid_prefix="active",
        zorder_offset=10,
        track_named_buildings=track_named_buildings,
    )

    zx0, zy0, zx1, zy1 = zone_p.total_bounds
    margin = max(zx1 - zx0, zy1 - zy0) * 0.12
    ax.set_xlim(zx0 - margin, zx1 + margin)
    ax.set_ylim(zy0 - margin, zy1 + margin)
    ax.set_axis_off()

    osm_credit = ax.text(
        0.99,
        0.01,
        "Map data from OpenStreetMap",
        transform=ax.transAxes,
        ha="right",
        va="bottom",
        fontsize=7 * font_scale,
        fontfamily="Helvetica",
        color=inactive_theme.get("credit_color", DARK),
        alpha=0.75,
        zorder=30,
        gid="osm_attribution",
        bbox=dict(boxstyle="round,pad=0.25", facecolor=inactive_theme["bg"], edgecolor="none", alpha=0.75),
    )
    osm_credit.set_url("https://www.openstreetmap.org/copyright")
    return building_names


def tag_building_paths(svg_path: str):
    """Adds class="building" to all named building <g> containers."""
    ET.register_namespace("", "http://www.w3.org/2000/svg")
    ET.register_namespace("xlink", "http://www.w3.org/1999/xlink")

    tree = ET.parse(svg_path)
    root = tree.getroot()
    ns = "{http://www.w3.org/2000/svg}"

    for group in root.iter(f"{ns}g"):
        gid = group.get("id", "")
        if gid.startswith("bldg_"):
            group.set("class", "building")

    tree.write(svg_path, encoding="utf-8", xml_declaration=True)


def main():
    zone_gdf = gpd.GeoDataFrame(geometry=[Polygon(OLYMPIA_ZONE_COORDS)], crs="EPSG:4326")
    edges_p, parks_p, water_p, buildings_p, zone_p = load_or_fetch_layers(zone_gdf, CACHE_FILE)

    edges_in, edges_out = split_by_zone(edges_p, zone_p)
    parks_in, parks_out = split_by_zone(parks_p, zone_p)
    water_in, water_out = split_by_zone(water_p, zone_p)
    bldgs_in, bldgs_out = split_by_zone(buildings_p, zone_p)
    split_data = (edges_in, edges_out, parks_in, parks_out, water_in, water_out, bldgs_in, bldgs_out)

    if "--all" in sys.argv:
        BATCH_DIR.mkdir(exist_ok=True)
        for name, pair in THEME_PAIRS.items():
            fig, ax = plt.subplots(figsize=(8, 8), facecolor=pair["inactive"]["bg"])
            render_to_axis(ax, split_data, zone_p, pair["active"], pair["inactive"])
            out_path = BATCH_DIR / f"preview_{name}.png"
            plt.savefig(out_path, format="png", bbox_inches="tight", pad_inches=0, dpi=200)
            plt.close(fig)
            print(f"Saved -> {out_path}")

        fig, axes = plt.subplots(1, len(THEME_PAIRS), figsize=(22, 5), facecolor="#FFFFFF")
        for ax, (name, pair) in zip(axes, THEME_PAIRS.items()):
            render_to_axis(ax, split_data, zone_p, pair["active"], pair["inactive"], font_scale=0.65)
            ax.set_title(name, fontsize=10, fontweight="bold", pad=8)

        sheet_path = BATCH_DIR / "preview_contact_sheet.png"
        plt.tight_layout()
        plt.savefig(sheet_path, format="png", dpi=200)
        plt.close(fig)
        print(f"Saved contact sheet -> {sheet_path}")
        return

    pair = THEME_PAIRS[ACTIVE_PAIR]
    export_svg = "--svg" in sys.argv
    fig, ax = plt.subplots(figsize=(8, 8), facecolor=pair["inactive"]["bg"])

    # Only assign individual building IDs on SVG export so PNG previews stay fast
    building_names = render_to_axis(
        ax,
        split_data,
        zone_p,
        pair["active"],
        pair["inactive"],
        track_named_buildings=export_svg,
    )

    if export_svg:
        plt.savefig(SVG_OUT_FILE, format="svg", bbox_inches="tight", pad_inches=0)
        tag_building_paths(SVG_OUT_FILE)
        with open(BUILDINGS_JSON_FILE, "w", encoding="utf-8") as f:
            json.dump(building_names, f, ensure_ascii=False, indent=2)
        print(f"Exported clean vector SVG -> {Path(SVG_OUT_FILE).resolve()}")
        print(f"Exported {len(building_names)} named buildings -> {Path(BUILDINGS_JSON_FILE).resolve()}")
    else:
        plt.savefig(PREVIEW_FILE, format="png", bbox_inches="tight", pad_inches=0, dpi=200)
        print(f"Updated preview ({ACTIVE_PAIR}) -> {Path(PREVIEW_FILE).resolve()}")

    plt.close(fig)


if __name__ == "__main__":
    main()