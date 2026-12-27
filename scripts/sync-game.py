#!/usr/bin/env python3
"""Refresh the browser version (play/) from the game repo's www/ folder.

    python3 scripts/sync-game.py ../sling-and-slide/www

Copies the game's files into play/ (keeping the website-only files web.js,
fullscreen.js and manifest.webmanifest), then adds the website's page header and
those two scripts to play/index.html, the content policy (POLICY below), and a short code of each script's contents to its address
(look.js?v=1a2b3c4d), so a browser never mixes an old file with a new page. Stops
without changing anything if the game's index.html doesn't look as expected.
"""
import hashlib, re, shutil, sys
from pathlib import Path

WEB_ONLY = {'web.js', 'fullscreen.js', 'manifest.webmanifest'}
HEAD_OLD = '<title>Sling &amp; Slide</title>'
HEAD_NEW = ('<title>Play Sling &amp; Slide Free Online: Slingshot Launch Game</title><meta name="description" content="Play Sling &amp; Slide free in your browser, no download: '
            'launch your chick from a giant slingshot, slide downhill, fly through the clouds and into space."><link rel="canonical" href="https://slingandslide.com/play/"><link rel="icon" href="../assets/favicon.png">'
            '<link rel="apple-touch-icon" href="../assets/apple-touch-icon.png"><link rel="manifest" href="manifest.webmanifest">'
            '<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes">'
            '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" '
            'content="Sling &amp; Slide"><meta name="theme-color" content="#8fc6f2">')
LAST_SCRIPT = '<script src="rankings.js"></script>'
# What the page may load and talk to: its own files, Google's sign-in and our server. Everything else is refused. Scripts written
# inside the page still run ('unsafe-inline'), because the game's click handlers are. Website only; the apps don't get this.
GSI, API = 'https://accounts.google.com/gsi/', 'https://sling-shop.slingandslide.workers.dev'
POLICY = '; '.join((
    "default-src 'none'", f"script-src 'self' 'unsafe-inline' {GSI}client", f"style-src 'self' 'unsafe-inline' {GSI}style",
    "img-src 'self' data: blob:", "media-src 'self' data: blob:", "font-src 'self' data:", f"connect-src 'self' {API} {GSI}",
    f'frame-src {GSI}', 'worker-src blob:', "manifest-src 'self'", f'form-action {API}', "base-uri 'none'", "object-src 'none'"))
TOP = '<head><meta charset="utf-8">'

src = Path(sys.argv[1] if len(sys.argv) > 1 else '../sling-and-slide/www').resolve()
dst = Path(__file__).resolve().parent.parent / 'play'
html = (src / 'index.html').read_text(encoding='utf-8')
for need in (TOP, HEAD_OLD, LAST_SCRIPT):
    if html.count(need) != 1:
        sys.exit(f'stopped: expected exactly one {need!r} in {src / "index.html"}')
html = html.replace(TOP, f'{TOP}<meta http-equiv="Content-Security-Policy" content="{POLICY}">').replace(HEAD_OLD, HEAD_NEW).replace(LAST_SCRIPT, LAST_SCRIPT + '<script src="web.js"></script><script src="fullscreen.js"></script>')

for p in dst.iterdir():
    if p.name in WEB_ONLY:
        continue
    shutil.rmtree(p) if p.is_dir() else p.unlink()
for p in src.iterdir():
    (shutil.copytree if p.is_dir() else shutil.copy2)(p, dst / p.name)

code = lambda name: hashlib.sha256((dst / name).read_bytes()).hexdigest()[:8]
html, n = re.subn(r'(<script src="|<link rel=stylesheet href=")([\w./-]+\.(?:js|css))(")', lambda m: f'{m[1]}{m[2]}?v={code(m[2])}{m[3]}', html)
(dst / 'index.html').write_text(html, encoding='utf-8')
print(f'play/ refreshed from {src} ({n} files with a version code)')
