"""Příprava dat pro mapu: spojí výsledky (CSV) s hranicemi obcí (GeoJSON) a vytvoří data.js.

Použití:
  python3 prepare_data.py hranice_obci.geojson volby-ps-2025-obce.csv
Potřebuje: Python 3 a numpy (pip install numpy).
"""
import sys, json, csv, math
import numpy as np

GEOJSON, CSV_FILE = sys.argv[1], sys.argv[2]
TOL = 140.0                 # tolerance zjednodušení hranic v metrech
OX, OY = -880000, 930000    # posun, aby byly souřadnice malá kladná čísla
STRANY = ['ano_pct','spolu_pct','stan_pct','pirati_pct','spd_pct','motoriste_pct','stacilo_pct']

def douglas_peucker(p, tol):
    """Zjednoduší lomenou čáru (iterativní Douglas–Peucker)."""
    n = len(p)
    if n <= 3:
        return p
    keep = np.zeros(n, bool); keep[0] = keep[-1] = True
    stack = [(0, n - 1)]
    while stack:
        i, j = stack.pop()
        if j <= i + 1:
            continue
        a, b = p[i], p[j]; d = b - a; L = math.hypot(*d)
        seg = p[i+1:j]
        if L == 0:
            dist = np.hypot(*(seg - a).T)
        else:
            dist = np.abs(d[0]*(seg[:,1]-a[1]) - d[1]*(seg[:,0]-a[0])) / L
        k = int(dist.argmax())
        if dist[k] > tol:
            m = i + 1 + k
            keep[m] = True
            stack += [(i, m), (m, j)]
    return p[keep]

def num(s):
    return None if s == '' else float(s)

geo = json.load(open(GEOJSON, encoding='utf-8'))
rows = {r['obec_kod']: r for r in csv.DictReader(open(CSV_FILE, encoding='utf-8'))}

out = []
for f in geo['features']:
    kod, nazev = f['properties']['kod'], f['properties']['nazev']
    geom = f['geometry']
    polys = [geom['coordinates']] if geom['type'] == 'Polygon' else geom['coordinates']
    rings = []
    for poly in polys:
        for ring in poly:
            q = douglas_peucker(np.array(ring, float), TOL)
            if len(q) < 4:
                continue
            flat = []
            for x, y in q:              # x = východ, y = sever -> na obrazovce y dolů
                flat += [int(round((x - OX) / 10)), int(round((-y - OY) / 10))]
            rings.append(flat)
    if not rings:
        continue
    d = {'k': kod, 'n': nazev, 'g': rings}
    r = rows.get(kod)
    if r:
        d['o'], d['r'] = r['okres'], r['kraj']
        d['v'] = [int(r['volici_v_seznamu']), num(r['ucast_pct']), int(r['platne_hlasy'])] + [num(r[c]) for c in STRANY]
    out.append(d)

with open('data.js', 'w', encoding='utf-8') as fh:
    fh.write('const DATA=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';')
print('Hotovo:', len(out), 'obcí -> data.js')
