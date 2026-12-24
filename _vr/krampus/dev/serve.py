"""Serves my overlay folder first, then the repo. port 8432"""
import http.server, os, sys, urllib.parse
A='/home/claude/work-kn/site'; B='/home/claude/nomadjackalope.io'
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, p):
        p=urllib.parse.unquote(p.split('?',1)[0].split('#',1)[0]).lstrip('/')
        for r in (A,B):
            q=os.path.normpath(os.path.join(r,p))
            if os.path.isfile(q): return q
            if os.path.isdir(q) and os.path.isfile(os.path.join(q,'index.html')): return q
        return os.path.join(B,p)
    def end_headers(self): self.send_header('Cache-Control','no-store'); super().end_headers()
    def log_message(self,*a): pass
http.server.ThreadingHTTPServer(('127.0.0.1',int(sys.argv[1]) if len(sys.argv)>1 else 8432),H).serve_forever()
