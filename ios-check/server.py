"""Serves the website's files on the test machine, adds a small measuring script to every page, and keeps the game away from the
real servers (no scores, no sign-ins). Everything the page reports is printed with the time."""
import http.server, os, sys, time, threading
ROOT = os.getcwd(); PORT = int(sys.argv[1]); LOCK = threading.Lock()
CSP = "default-src 'self' 'unsafe-inline' 'unsafe-eval' data: blob:"
def say(s):
    with LOCK: print(f'{time.time():.3f} {s}', flush=True)
class H(http.server.SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    def log_message(self, *a): pass
    def do_POST(self):
        b = self.rfile.read(int(self.headers.get('content-length') or 0)).decode('utf-8', 'replace'); say(b)
        self.send_response(204); self.send_header('content-length', '0'); self.end_headers()
    def do_GET(self):
        p = self.path.split('?')[0].split('#')[0]
        if p == '/__cmd':  # a line of script left by the test for the page to run
            c = 'out/cmd.txt'; b = b''
            if os.path.isfile(c): b = open(c, 'rb').read(); os.remove(c)
            self.send_response(200); self.send_header('content-type', 'text/plain'); self.send_header('content-length', str(len(b))); self.send_header('cache-control', 'no-store'); self.end_headers(); self.wfile.write(b); return
        if p.endswith('/'): p += 'index.html'
        f = os.path.normpath(os.path.join(ROOT, p.lstrip('/')))
        if not f.startswith(ROOT) or not os.path.isfile(f):
            self.send_response(404); self.send_header('content-length', '0'); self.end_headers(); return
        b = open(f, 'rb').read(); t = self.guess_type(f)
        if f.endswith('.html'):
            i = b.find(b'<head>') + 6; b = b[:i] + b'<script src="/ios-check/probe.js"></script>' + b[i:]; say('PAGE ' + self.path)
        self.send_response(200); self.send_header('content-type', t); self.send_header('content-length', str(len(b)))
        self.send_header('cache-control', 'no-store'); self.send_header('content-security-policy', CSP); self.end_headers(); self.wfile.write(b)
class S(http.server.ThreadingHTTPServer):
    def handle_error(self, *a): pass
S(('0.0.0.0', PORT), H).serve_forever()
