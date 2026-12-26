"""WORKERD=/path/to/workerd python3 _cryptids/test/library.py: the server's counter for the photo library, against a made-up library on this machine.
What matters most: the key goes out to the library and to nobody else, whatever the library answers."""
import os, pathlib, subprocess, tempfile, shutil, time, http.client, json, signal, socket
ROOT = pathlib.Path(__file__).resolve().parents[2]; KEY = 'MLY|123|made-up-key'; D = pathlib.Path(tempfile.mkdtemp()); shutil.copy(ROOT / '_cryptids/server/worker.js', D / 'worker.js')
def port():
    k = socket.socket(); k.bind(('127.0.0.1', 0)); p = k.getsockname()[1]; k.close(); return p
A, B = port(), port()
(D / 'lib.js').write_text("""export default { async fetch(q) { const u = new URL(q.url), k = u.searchParams.get('access_token'), id = u.pathname.split('/').pop();
  if (k !== '""" + KEY + """') return new Response('bad key ' + k, { status: 401 });
  if (u.hostname === 'graph.mapillary.com') { if (id === '40400000') return new Response('no such photo, key ' + k, { status: 404 }); return Response.json({ id, asked: u.searchParams.get('fields').split(',').length }, { headers: { 'x-key': k } }); }
  if (u.hostname !== 'tiles.mapillary.com') return new Response('who?', { status: 500 });
  if (id === '500') return new Response('broken, key ' + k, { status: 500 }); if (id === '403') return new Response('refused, key ' + k, { status: 403 }); if (id === '504') throw new Error('gone');
  return new Response(new Uint8Array([26, 3, 1, 2, 3]), { headers: { 'x-key': k, 'set-cookie': 'a=' + k } }); } };""")
W = lambda name, extra: """const %s :Workerd.Worker = (modules = [(name = "worker.js", esModule = embed "worker.js")], compatibilityDate = "2026-08-01", compatibilityFlags = ["no_web_socket_compression"], durableObjectNamespaces = [(className = "Room", uniqueKey = "rooms%s", enableSql = true)], durableObjectStorage = (inMemory = void), globalOutbound = "lib", bindings = [(name = "ROOMS", durableObjectNamespace = "Room")%s]);
""" % (name, name, extra)
(D / 'c.capnp').write_text("""using Workerd = import "/workerd/workerd.capnp";
const config :Workerd.Config = (services = [(name = "main", worker = .wk), (name = "bare", worker = .wn), (name = "lib", worker = .lib)], sockets = [(name = "a", address = "127.0.0.1:%d", http = (), service = "main"), (name = "b", address = "127.0.0.1:%d", http = (), service = "bare")]);
const lib :Workerd.Worker = (modules = [(name = "lib.js", esModule = embed "lib.js")], compatibilityDate = "2026-08-01");
""" % (A, B) + W('wk', ', (name = "MAPILLARY_TOKEN", text = "%s\\n")' % KEY) + W('wn', ''))
P = subprocess.Popen([os.environ.get('WORKERD', 'workerd'), 'serve', 'c.capnp'], cwd=D, stdout=open(D / 'log', 'w'), stderr=subprocess.STDOUT, start_new_session=True); bad = 0
def ask(p, path, origin='https://nomadjackalope.io', method='GET'):
    c = http.client.HTTPConnection('127.0.0.1', p, timeout=20); c.request(method, path, headers={'Origin': origin} if origin else {}); r = c.getresponse(); b = r.read(); return r.status, dict((k.lower(), v) for k, v in r.getheaders()), b
def want(name, got, status, test=lambda h, b: True):
    global bad; s, h, b = got; ok = s == status and test(h, b) and KEY.encode() not in b and not any(KEY in v or 'made-up' in v for v in h.values()); bad += not ok; print('ok  ' if ok else 'BAD ', name, s, b[:60], '' if ok else h)
try:
    for _ in range(40):
        try: ask(A, '/'); break
        except OSError: time.sleep(.25)
    want('a tile', ask(A, '/mly/14/4179/6056'), 200, lambda h, b: b == bytes([26, 3, 1, 2, 3]) and h['access-control-allow-origin'] == 'https://nomadjackalope.io' and 'max-age=604800' in h['cache-control'] and 'x-key' not in h and 'set-cookie' not in h)
    want('a tile for the test page', ask(A, '/mly/12/1044/1514', 'https://cryptids-nj-site.ddewaide.workers.dev'), 200, lambda h, b: h['access-control-allow-origin'] == 'https://cryptids-nj-site.ddewaide.workers.dev')
    want('a photo', ask(A, '/mly/photo/2959626013336'), 200, lambda h, b: json.loads(b)['asked'] == 17)
    want('a photo that is not there', ask(A, '/mly/photo/40400000'), 404)
    want('somebody else\'s page', ask(A, '/mly/14/1/1', 'https://example.com'), 403, lambda h, b: h['access-control-allow-origin'] == 'https://nomadjackalope.io')
    want('a look-alike', ask(A, '/mly/14/1/1', 'https://nomadjackalope.io.example.com'), 403); want('nobody\'s page', ask(A, '/mly/14/1/1', None), 403)
    want('outside the map', ask(A, '/mly/14/16384/1'), 404); want('too coarse', ask(A, '/mly/6/1/1'), 404); want('another shelf', ask(A, '/mly/photo/../14/1/1x'), 404); want('writing', ask(A, '/mly/14/1/1', method='POST'), 405)
    want('the library breaks', ask(A, '/mly/14/1/500'), 502); want('the library refuses', ask(A, '/mly/14/1/403'), 502); want('the library is gone', ask(A, '/mly/14/1/504'), 504)
    want('no key yet', ask(B, '/mly/14/4179/6056'), 503); want('the rooms', ask(A, '/'), 200); want('a room without a socket', ask(A, '/room/BCDF'), 426)
finally: os.killpg(P.pid, signal.SIGTERM)
print('all good' if not bad else '%d BAD' % bad); raise SystemExit(bad)
