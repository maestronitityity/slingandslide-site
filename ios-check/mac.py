"""The browser version in real Safari on a Mac: first click, keys in full screen, Esc, Resume. python3 mac.py <pictures>"""
import json, subprocess, sys, time, urllib.request, urllib.error, base64, os
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True); n = 0; bad = 0
def call(m, path, body=None):
    r = urllib.request.Request('http://localhost:4444' + path, None if body is None else json.dumps(body).encode(), {'content-type': 'application/json'}, method=m)
    try:
        with urllib.request.urlopen(r, timeout=90) as a: return json.load(a)['value']
    except urllib.error.HTTPError as e: print('HTTP', e.code, e.read().decode()[:300], flush=True); return None
subprocess.run(['sudo', 'safaridriver', '--enable']); d = subprocess.Popen(['safaridriver', '-p', '4444']); time.sleep(4)
s = call('POST', '/session', {'capabilities': {'alwaysMatch': {'browserName': 'Safari'}}}); print({k: s['capabilities'].get(k) for k in ('browserVersion', 'platformName')}, flush=True); S = '/session/' + s['sessionId']
js = lambda c: call('POST', S + '/execute/sync', {'script': c, 'args': []})
READ = "return {st:st,full:!!(document.fullscreenElement||document.webkitFullscreenElement),win:innerWidth+'x'+innerHeight,screen:screen.width+'x'+screen.height,cover:(document.getElementById('fsc')||{innerText:''}).innerText.replace(/\\s+/g,' ').slice(0,40),pause:!!document.getElementById('pzm'),gp:gPause,steer:Math.round(steer*100)/100,pull:Math.round(pull*100)/100,canvas:(()=>{const b=document.querySelector('body>canvas').getBoundingClientRect();return Math.round(b.width)+'x'+Math.round(b.height)})()}"
read = lambda: js(READ)
def shot(name):
    global n; n += 1; subprocess.run(['screencapture', '-x', f'{OUT}/{n:02d}-{name}.png'], timeout=30)
    p = call('GET', S + '/screenshot')
    if p: open(f'{OUT}/{n:02d}-{name}-page.png', 'wb').write(base64.b64decode(p))
def act(*a): return call('POST', S + '/actions', {'actions': list(a)})
def click(x, y): act({'type': 'pointer', 'id': 'm', 'parameters': {'pointerType': 'mouse'}, 'actions': [{'type': 'pointerMove', 'duration': 50, 'x': x, 'y': y}, {'type': 'pointerDown', 'button': 0}, {'type': 'pause', 'duration': 90}, {'type': 'pointerUp', 'button': 0}]})
def key(k, down=True, up=True, hold=0): act({'type': 'key', 'id': 'k', 'actions': ([{'type': 'keyDown', 'value': k}] if down else []) + ([{'type': 'pause', 'duration': hold}] if hold else []) + ([{'type': 'keyUp', 'value': k}] if up else [])})
def until(f, secs=20):
    t = time.time(); o = read()
    while time.time() - t < secs and not (o and f(o)): time.sleep(.3); o = read()
    return o
def ok(c, what, o=''):
    global bad; bad += not c; print('ok  ' if c else 'BAD ', what, json.dumps(o) if o else '', flush=True)
FR = "const a=arguments;window.__f=0;(function g(){window.__f++;requestAnimationFrame(g)})();window.__k=[];for(const t of ['keydown','keyup'])addEventListener(t,e=>__k.push(t.slice(3)+' '+e.code+' '+e.key+(e.repeat?' again':'')),true)"
def frames(name):
    a = js('return window.__f'); time.sleep(3); b = js('return window.__f'); print(name, 'frames in 3 s:', (b or 0) - (a or 0), js("return {vis:document.visibilityState,focus:document.hasFocus(),act:document.activeElement&&(document.activeElement.id||document.activeElement.tagName),keys:(window.__k||[]).splice(0)}"), flush=True)
call('POST', S + '/url', {'url': 'http://localhost:8000/ios-check/proto.html'}); time.sleep(3); js(FR); frames('plain page'); shot('plain')
call('POST', S + '/url', {'url': 'http://localhost:8000/play/?fast'})
for _ in range(120):
    if js("return typeof st!=='undefined'&&st==='menu'&&!!window.LOOK"): break
    time.sleep(1)
js(FR); time.sleep(6); o = read(); print('open', o, flush=True); frames('menu')
print(js("const g=R.getContext(),x=g.getExtension('WEBGL_debug_renderer_info');return {gl:g.getParameter(g.VERSION),who:x&&g.getParameter(x.UNMASKED_RENDERER_WEBGL),lost:g.isContextLost(),err:window.LOOK&&LOOK.err,on:window.LOOK&&LOOK.on,frame:R.info.render.frame,gfx:SET.gfx,look:SET.look}"), flush=True); shot('menu')
w, h = [int(v) for v in o['win'].split('x')]
key('/'); frames('after a key in the window'); click(w // 2, int(h * .45)); time.sleep(3); o = until(lambda o: o['full'] and o['st'] == 'idle'); ok(o['full'] and o['st'] == 'idle' and not o['cover'], 'the first click: full screen, at the slingshot', o); time.sleep(2); frames('full screen'); shot('idle')
js("window.__s=[0,0];setInterval(()=>{__s[0]=Math.min(__s[0],steer);__s[1]=Math.max(__s[1],steer)},40)")
key('\ue00d', hold=1500); o = until(lambda o: o['st'] == 'run'); frames('launched'); ok(o['st'] == 'run', 'Space pulls and launches', o); time.sleep(1)
for k, i in (('d', 1), ('a', 0), ('\ue014', 1), ('\ue012', 0)):
    js('__s[0]=__s[1]=0'); key(k, hold=700); v = js('return __s'); o = read(); ok(o['full'] and abs(v[i]) > .1, 'steers with ' + repr(k), {'most left and right': v, 'full': o['full'], 'st': o['st'], 'after': o['steer']}); time.sleep(.4)
frames('steered'); shot('run'); key('p'); o = until(lambda o: o['pause'], 5); ok(o['pause'] and o['full'], 'P pauses', o); key('p'); o = until(lambda o: not o['pause'] and o['st'] == 'run', 15); ok(not o['pause'] and o['st'] == 'run', 'P goes on', o)
key('\ue00c'); time.sleep(2); o = until(lambda o: not o['full'] and o['pause'], 8); ok(not o['full'] and o['pause'], 'Esc leaves full screen and pauses', o); shot('left')
b = js("const e=[...document.querySelectorAll('#pzm button')].find(x=>/resume/i.test(x.innerText));if(!e)return null;const r=e.getBoundingClientRect();return [Math.round(r.left+r.width/2),Math.round(r.top+r.height/2)]"); print('Resume at', b, flush=True)
if b: click(*b); time.sleep(3); o = until(lambda o: o['full'] and o['st'] == 'run', 15); ok(o['full'] and o['st'] == 'run' and not o['pause'], 'Resume: full screen again, and on it goes', o); shot('resumed')
js("window.__instantEnd=1;gPause=0;end()"); time.sleep(4); o = read(); ok(o['full'], 'the run ends in full screen', o); shot('over')
print('ALL FINE' if not bad else f'{bad} BAD', flush=True); call('DELETE', S); d.kill()
