"""Compile the offline base map and suburb centroids, no individual addresses.
Requires Python, pyproj and shapely. See README for source data and attribution.
"""
import json
import re
from collections import defaultdict
from pathlib import Path
from pyproj import Transformer
from shapely import LineString, Polygon, Point, box, transform, union_all, make_valid
from shapely.geometry import shape
from shapely.ops import linemerge

ROOT = Path(__file__).resolve().parents[1]
IN = ROOT / '.work/geo'
OUT = ROOT / 'docs/assets'
project = Transformer.from_crs('EPSG:4326', 'EPSG:32756', always_xy=True)
invert = Transformer.from_crs('EPSG:32756', 'EPSG:4326', always_xy=True)
town, campus = [Point(project.transform(lon, lat)) for lon, lat in
                [(151.20630, -33.87324), (151.23120, -33.91735)]]
cx, cy = project.transform(151.2183, -33.89385)
side = 17600
xmin, ymin = cx - side / 2, cy - side / 2
frame = box(xmin, ymin, xmin + side, ymin + side)
def xy(p):
    x, y = p if isinstance(p, tuple) else (p.x, p.y)
    return [round(x - xmin), round(y - ymin)]

def parts(g):
    if g.is_empty:
        return
    if g.geom_type in ['LineString', 'Polygon', 'LinearRing']:
        yield g
    elif hasattr(g, 'geoms'):
        for part in g.geoms:
            yield from parts(part)

def outline(ls, close=False):
    coords = [xy(p) for p in ls.coords]
    x,y = coords[0]
    d = f'M{x} {side-y}l'
    chunks = []
    for u,v in (coords[1:-1] if close else coords[1:]):
        dx, dy = u-x, y-v
        if dx or dy:
            chunks.append(f'{dx} {dy}')
        x,y = u,v
    return d+' '.join(chunks).replace(' -','-')+('z' if close else '') if chunks else ''

def path(g):
    d = []
    for a in parts(g):
        if a.geom_type == 'Polygon':
            if a.area > 600:
                d.append(outline(a.exterior, True))
                d.extend(outline(h,True) for h in a.interiors if Polygon(h).area > 800)
        else:
            d.append(outline(a))
    return ''.join(d)

geo = json.loads((IN / 'syd.geojson').read_text())
meta = {'anchors': [xy(town), xy(campus)],'width':side,'areas':{},'context':{}}
land = []
for f in geo['features']:
    g = shape(f['geometry'])
    if not g.intersects(box(151.10,-34.00,151.34,-33.79)): continue
    g = transform(g, project.transform, interleaved=False)
    if not frame.intersects(g): continue
    land.append(g.intersection(frame))
    name = re.sub(r' *\(.*','',f['properties']['suburb'])
    centre = g.centroid
    d = [p.distance(centre) for p in [town, campus]]
    nearest = [p.distance(g) for p in [town, campus]]
    regions = [i for i in range(2) if d[i]<=4000 or nearest[i]<=3000]
    if not regions:
        if frame.covers(centre): meta['context'][name] = xy(centre)
        continue
    display = centre if g.covers(centre) else g.representative_point()
    outline_coords = [[xy(p) for p in a.exterior.coords] for a in parts(g.simplify(20)) if a.geom_type=='Polygon' and a.area>3000]
    meta['areas'][name] = {
       'pc': f['properties']['postcode'], 'xy':xy(display), 'km':[round(a/1000,2) for a in d],
       'regions':regions, 'boundary':outline_coords
    }
assert len(meta['areas']) == 63
meta['areas'] = dict(sorted(meta['areas'].items()))
land = union_all(land, grid_size=1).buffer(1.7).buffer(-1.7).simplify(10)
layers = defaultdict(list)
for file in ['streets','locals']:
    rows = json.loads((IN / (file+'.json')).read_text())['elements']
    for e in rows:
        tag=e['tags']
        if 'geometry' not in e: continue
        pts = [project.transform(c['lon'],c['lat']) for c in e['geometry']]
        if len(pts)<2: continue
        road = tag.get('highway','')
        if road in ['motorway','primary','trunk','secondary','tertiary','residential','unclassified','living_street']:
            layer='main' if road in ['motorway','primary','trunk'] else 'roads' if road in ['secondary','tertiary'] else 'streets'
        elif tag.get('railway') in ['rail','light_rail']:
            layer='rails'
        elif pts[0]==pts[-1] and len(pts)>3:
            layer={'water':'water','beach':'beach'}.get(tag.get('natural'),'campus' if tag.get('amenity')=='university' else 'green')
            g=Polygon(pts)
            if g.area<4500 or not frame.intersects(g): continue
            if not g.is_valid:g=make_valid(g)
            layers[layer].append(g.intersection(frame).simplify(7))
            continue
        else:
            continue
        g=LineString(pts).intersection(frame)
        if not g.is_empty and g.length>3:
            layers[layer].extend(list(parts(g)))
paths = {'land':path(land)}
for name,geoms in layers.items():
    if name in ['main','roads','streets','rails']:
        paths[name]=path(linemerge(geoms).simplify(6))
    else:
        paths[name]=''.join(path(p) for p in geoms)
svg = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {side} {side}" width="{side}" height="{side}">',
       '<title>Sydney · map of suburbs around Town Hall and UNSW Kensington</title>',
       '<desc>© OpenStreetMap contributors, ODbL 1.0. Land derived from ABS ASGS 2021 via AusGeo, CC BY 4.0.</desc>',
       '<rect width="100%" height="100%" fill="#aed8e6"/>']
def paint(layer, color, width=0):
    if not paths.get(layer):return
    attrs = f'fill="{color}" fill-rule="evenodd"' if width==0 else f'fill="none" stroke="{color}" stroke-width="{width}" stroke-linecap="round" stroke-linejoin="round"'
    svg.append(f'<path d="{paths[layer]}" {attrs}/>')
paint('land','#f0eee8')
paint('green','#c4dfc0')
paint('campus','#e5dbc8')
paint('beach','#f6e3aa')
paint('water','#aed8e6')
paint('streets','#fffefa',10)
paint('rails','#d3d1c9',13)
paint('roads','#fffefa',22)
paint('main','#e6d7be',39)
paint('main','#fff5d7',27)
svg.append('</svg>')
(OUT/'sydney.svg').write_text('\n'.join(svg))
(OUT/'districts.json').write_text(json.dumps(meta,ensure_ascii=False,separators=(',',':'))+'\n')
print(len(meta['areas']), 'suburbs.', len(''.join(svg)), 'bytes.', meta['anchors'])
