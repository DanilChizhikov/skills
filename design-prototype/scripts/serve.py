import argparse, hashlib, json, os, tempfile, threading, webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


lock = threading.Lock()

class Handler(BaseHTTPRequestHandler):
    def reply(self, data, mime='application/json'):
        self.send_response(200)
        self.send_header('Content-Type', mime+'; charset=utf-8')
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Frame-Options','DENY')
        self.end_headers()
        self.wfile.write(data)

    def request_data(self, write):
        host = '127.0.0.1:'+str(self.server.server_port)
        if self.headers.get('Host') != host or self.headers.get('Origin','http://'+host) != 'http://'+host:
            return self.send_error(403)
        root = self.server.directory
        if not write and self.path in ('/', '/prototype.html'):
            page = root / 'prototype.html'
            if page.is_symlink() or not page.is_file():
                return self.send_error(404)
            return self.reply(page.read_bytes(), 'text/html')
        if self.path != '/feedback.json':
            return self.send_error(404)
        path = root / 'feedback.json'
        if path.is_symlink():
            return self.send_error(403)
        try:
            if write:
                size = int(self.headers.get('Content-Length',0))
                if not 0 < size <= 2000000 or self.headers.get('Content-Type') != 'application/json':
                    return self.send_error(400)
                self.connection.settimeout(5)
                incoming = json.loads(self.rfile.read(size))
            with lock:
                raw = path.read_bytes() if path.exists() else b'[]'
                if write:
                    if incoming['revision'] != hashlib.sha256(raw).hexdigest():
                        return self.send_error(409)
                    comments = incoming['comments']
                    if not isinstance(comments,list) or not all(isinstance(c,dict) and c.get('designId') == self.server.design_id for c in comments):
                        return self.send_error(400)
                    raw = json.dumps(comments,ensure_ascii=False,indent=2,allow_nan=False).encode()
                    with tempfile.NamedTemporaryFile(dir=root,delete=False) as temp:
                        temp.write(raw)
                    try:
                        os.replace(temp.name,path)
                    finally:
                        Path(temp.name).unlink(missing_ok=True)
            self.reply(json.dumps(dict(revision=hashlib.sha256(raw).hexdigest(),comments=json.loads(raw))).encode())
        except (KeyError,ValueError,TypeError):
            self.send_error(400)
        except OSError:
            self.send_error(500)

    def do_GET(self):
        self.request_data(False)

    def do_POST(self):
        self.request_data(True)

if __name__ == '__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--out',type=Path,default=Path('.agents/design'))
    parser.add_argument('--no-browser',action='store_true')
    parser.add_argument('--port',type=int,default=0)
    parser.add_argument('--preferred-port',type=int)
    args=parser.parse_args()
    root=args.out.resolve()
    if not (root/'prototype.html').is_file():
        parser.error('Build prototype.html first')
    design_id=json.loads((root/'src/profile.json').read_text(encoding='utf-8'))['designId']
    try:
        server=ThreadingHTTPServer(('127.0.0.1',args.preferred_port or args.port),Handler)
    except OSError:
        if not args.preferred_port:
            raise
        server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
    with server:
        server.directory=root
        server.design_id=design_id
        url=f'http://127.0.0.1:{server.server_port}/prototype.html'
        print(url, 'Keep this window open. Ctrl+C to stop.',flush=True)
        if not args.no_browser:
            webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
