"""python3 try_scout.py DIR: packs DIR/town.json (from try_scout.mjs make) into map tiles, with a packer that has nothing to do with our reader"""
import sys, json, mapbox_vector_tile as mvt
D = sys.argv[1]; n = 0
for k, L in json.load(open(D + '/town.json')).items():
    layers = [dict(name=name, features=[dict(geometry='LINESTRING(' + ', '.join(f'{x} {y}' for x, y in f['line']) + ')' if 'line' in f else 'POINT({} {})'.format(*f['point']), properties={k: int(v) if k == 'id' and v.isdigit() else v for k, v in f['p'].items()}) for f in F]) for name, F in L.items()]
    b = mvt.encode(layers, default_options=dict(extents=4096, y_coord_down=True)); open(f'{D}/{k}.mvt', 'wb').write(b); n += len(b)
print('packed', n // 1024, 'KB')
