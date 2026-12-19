"""Baja, para cada petición sin datos, lo dibujado en OpenStreetMap (golf, agua, límite del campo) y la foto aérea.
Petición: {"bbox":[sur,oeste,norte,este], "foto":"usgs"|"esri"|"pnoa"} (esri = la misma foto que el mapa de la app). Salida: datos/<campo>/osm.json, foto_*.png y meta.json."""
import json, os, time, urllib.request, urllib.parse, glob
R = os.path.dirname(os.path.abspath(__file__))
UA = {'User-Agent': 'mi-golf-fabrica/1.0 (github.com/norenalueje-dotcom/mi-golf)'}
def get(url, data=None, tries=3):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, data=data, headers=UA)
            with urllib.request.urlopen(req, timeout=90) as r: return r.read()
        except Exception as e:
            err = e; time.sleep(5 * (i + 1))
    raise err
OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']
def osm(bb):
    s, w, n, e = bb; b = f'{s},{w},{n},{e}'
    q = f'[out:json][timeout:60];(way["golf"]({b});relation["golf"]({b});way["natural"="water"]({b});relation["natural"="water"]({b});way["leisure"="golf_course"]({b});relation["leisure"="golf_course"]({b});way["waterway"]({b}););out body;>;out skel qt;'
    for u in OVERPASS:
        try: return json.loads(get(u, ('data=' + urllib.parse.quote(q)).encode()))
        except Exception as ex: print('overpass', u, ex)
    return json.loads(get(f'https://api.openstreetmap.org/api/0.6/map.json?bbox={w},{s},{e},{n}'))
def foto(bb, src, d):
    s, w, n, e = bb; tiles = []
    # trozos de ~0,005° para que cada imagen salga con detalle (unos 0,3-0,5 m por píxel)
    ny = max(1, round((n - s) / 0.005)); nx = max(1, round((e - w) / 0.006))
    for j in range(ny):
        for i in range(nx):
            ts, tn = n - (j + 1) * (n - s) / ny, n - j * (n - s) / ny
            tw, te = w + i * (e - w) / nx, w + (i + 1) * (e - w) / nx
            # ArcGIS (esri/usgs) da píxeles cuadrados en grados: el alto se ajusta al rectángulo para que la foto no quede desplazada
            W = 1400; H = 1400 if src == 'pnoa' else max(1, round(W * (tn - ts) / (te - tw)))
            if src == 'esri':
                u = ('https://server.arcgisonline.com/arcgis/rest/services/World_Imagery/MapServer/export?' +
                     urllib.parse.urlencode({'bbox': f'{tw},{ts},{te},{tn}', 'bboxSR': 4326, 'imageSR': 4326, 'size': f'{W},{H}', 'format': 'png', 'f': 'image'}))
            elif src == 'usgs':
                u = ('https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/export?' +
                     urllib.parse.urlencode({'bbox': f'{tw},{ts},{te},{tn}', 'bboxSR': 4326, 'imageSR': 4326, 'size': f'{W},{H}', 'format': 'png', 'f': 'image'}))
            else:
                u = ('https://www.ign.es/wms-inspire/pnoa-ma?' + urllib.parse.urlencode({'SERVICE': 'WMS', 'VERSION': '1.3.0', 'REQUEST': 'GetMap', 'LAYERS': 'OI.OrthoimageCoverage',
                     'STYLES': '', 'CRS': 'EPSG:4326', 'BBOX': f'{ts},{tw},{tn},{te}', 'WIDTH': W, 'HEIGHT': H, 'FORMAT': 'image/png'}))
            f = f'foto_{j}_{i}.png'
            try:
                open(os.path.join(d, f), 'wb').write(get(u)); tiles.append({'f': f, 'bbox': [ts, tw, tn, te], 'w': W, 'h': H})
            except Exception as ex: print('foto', f, ex)
            time.sleep(1)
    return tiles
for p in sorted(glob.glob(os.path.join(R, 'peticiones', '*.json'))):
    name = os.path.splitext(os.path.basename(p))[0]; d = os.path.join(R, 'datos', name)
    req = json.load(open(p))
    if os.path.exists(os.path.join(d, 'meta.json')) and json.load(open(os.path.join(d, 'meta.json'))).get('req') == req: continue
    os.makedirs(d, exist_ok=True); print('campo', name)
    o = osm(req['bbox']); json.dump(o, open(os.path.join(d, 'osm.json'), 'w'), separators=(',', ':'))
    for f in glob.glob(os.path.join(d, 'foto_*.png')): os.remove(f)
    t = foto(req['bbox'], req.get('foto', 'usgs'), d)
    json.dump({'req': req, 'fotos': t, 'osm_elements': len(o.get('elements', [])), 'at': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())}, open(os.path.join(d, 'meta.json'), 'w'), indent=1)
