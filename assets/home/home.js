/* The front page: the slingshot you can pull at the top, and the chick that slides down the hill as you scroll. */
(function () {
  'use strict';
  var G = {"tall":{"M":[4.06762,0,0,0,0,1.87572,-0.05139,-0.05136,0,-0.14573,-0.9993,-0.99868,0,-8.65279,23.11286,23.29835],"c":"tall","at":[0,0.48,1,0.52]},"mid":{"M":[2.68918,0,0,0,0,2.06464,-0.05139,-0.05136,0,-0.13021,-0.9993,-0.99868,0,-10.21877,23.11286,23.29835],"c":"tall","at":[0.12,0.5,0.76,0.5]},"wide":{"M":[0.96108,0,0,0,0,2.02739,-0.11187,-0.1118,0,-0.31865,-0.99435,-0.99373,0,-11.06257,20.64903,20.83606],"c":"wide","at":[0.27,0.5,0.46,0.5]},"path":[[-10,0,0,8,0],[-9,0,0,7,0],[-8,0,0,6,0],[-7,0,0,5,0],[-6,0,0,4,0],[-5,0,0,3,0],[-4,0,0,2,0],[-3,0,0,1,0],[-2,0,0,0,0],[-1,0,0,-1,0],[0,0,0,-2,0],[1,0,0,-3,0],[2,0,0,-4,0],[3,0,0,-5,0],[4,0,0,-6,0],[5,0,-0.096,-7,0],[6,0,-0.259,-8,0],[7,0,-0.412,-9,0],[8,0,-0.605,-10,0],[9,0,-0.811,-11,0],[10,0,-1.007,-12,0],[11,0,-1.178,-13,0],[12,0,-1.315,-14,0],[13,0,-1.418,-15,0],[14,0,-1.498,-16,0],[15,0,-1.569,-17,0],[16,0,-1.65,-18,0],[17,0,-1.757,-19,0],[18,0,-1.904,-20,0],[19,0,-2.096,-21,0.003],[20,0.003,-2.332,-22,0.006],[21,0.008,-2.602,-23,0.009],[22,0.017,-2.89,-24,0.012],[23,0.029,-3.178,-25,0.015],[24,0.044,-3.45,-26,0.019],[25,0.063,-3.692,-27,0.022],[26,0.085,-3.898,-27.999,0.026],[27,0.112,-4.07,-28.999,0.03],[28,0.142,-4.218,-29.999,0.035],[29,0.177,-4.357,-30.998,0.039],[30,0.216,-4.502,-31.997,0.044],[33,0.361,-5.119,-34.994,0.058],[36,0.551,-6.014,-37.988,0.074],[39,0.79,-6.821,-40.978,0.091],[42,1.082,-7.254,-43.964,0.11],[45,1.429,-7.529,-46.944,0.129],[48,1.835,-8.017,-49.916,0.149],[51,2.302,-8.639,-52.879,0.171],[54,2.834,-9.002,-55.832,0.193],[57,3.431,-9.065,-58.772,0.216],[60,4.097,-9.221,-61.697,0.239],[63,4.831,-9.768,-64.605,0.263],[66,5.635,-10.499,-67.495,0.288],[69,6.511,-11.062,-70.365,0.312],[72,7.457,-11.535,-73.212,0.338],[75,8.473,-12.301,-76.034,0.362],[78,9.561,-13.438,-78.83,0.388],[81,10.717,-14.57,-81.598,0.412],[84,11.942,-15.439,-84.336,0.437],[87,13.235,-16.228,-87.044,0.462],[90,14.592,-17.258,-89.719,0.485],[93,16.012,-18.422,-92.362,0.509],[96,17.494,-19.314,-94.97,0.532],[99,19.034,-19.796,-97.544,0.547]],"ctall":{"ax":214.0,"ay":223.9,"u":155.531},"cwide":{"ax":252.0,"ay":244.9,"u":184.304},"slideD":{"w":1440,"len":36,"p":[[4,720,430],[8,717,486],[12,700,548],[16,664,606],[20,622,662],[24,591,728],[28,579,794],[32,578,855],[36,610,920],[40,692,988],[44,760,1048],[48,790,1102],[52,813,1160],[56,777,1212],[60,773,1256],[64,811,1306],[68,848,1357],[72,881,1402],[76,910,1457],[80,934,1526],[84,950,1592],[88,960,1648],[92,1011,1712],[96,1083,1780],[100,1074,1835],[104,1048,1887],[108,1017,1949],[112,982,2005],[116,944,2051],[120,906,2108],[124,847,2174],[128,732,2231],[132,670,2284],[136,637,2349],[140,610,2412],[144,590,2464],[148,579,2512],[152,578,2566],[156,587,2614],[160,606,2661],[164,697,2708],[168,789,2749],[172,822,2792],[176,858,2843],[180,896,2900],[184,935,2945],[188,973,2986],[192,1009,3035],[196,1032,3082],[200,980,3119],[204,950,3159],[208,960,3209],[212,961,3255],[216,954,3300],[220,939,3357],[224,917,3419],[228,889,3477],[232,863,3536],[236,892,3597],[240,905,3649],[244,867,3697],[248,831,3752],[252,798,3811],[256,769,3868],[260,745,3932],[264,728,3995],[268,719,4052],[272,694,4117],[276,604,4189],[280,605,4255],[284,630,4317],[288,662,4379],[292,697,4434],[296,735,4484],[300,773,4528],[304,820,4576],[308,930,4622],[312,1009,4664],[316,1041,4712],[320,1069,4764],[324,1089,4813],[328,1099,4863],[332,1101,4918],[336,1092,4964],[340,1074,5006],[344,1015,5049],[348,901,5087],[352,857,5121],[356,821,5160],[360,783,5210],[364,744,5256],[368,706,5299],[372,670,5352],[376,644,5409],[380,688,5460],[384,728,5517],[388,719,5582],[392,718,5642],[396,725,5689],[400,740,5743],[404,762,5804],[408,790,5857],[412,821,5909],[416,795,5975],[420,774,6040],[424,811,6097],[428,848,6158],[432,881,6226],[436,910,6286],[440,934,6343],[444,950,6398],[448,967,6448],[452,1042,6495],[456,1091,6549],[460,1074,6602],[464,1048,6647],[468,1017,6699],[472,982,6758],[476,944,6803],[480,906,6842],[484,867,6890],[488,758,6937],[492,670,6974],[496,640,7009]]},"slideP":{"w":390,"len":40,"p":[[4,195,127],[8,194,161],[12,189,201],[16,175,237],[20,157,273],[24,141,315],[28,133,356],[32,134,394],[36,138,435],[40,150,478],[44,189,516],[48,235,552],[52,261,590],[56,273,625],[60,286,656],[64,298,690],[68,301,725],[72,296,756],[76,285,792],[80,270,837],[84,256,879],[88,245,915],[92,240,959],[96,234,1005],[100,226,1043],[104,248,1077],[108,284,1117],[112,276,1157],[116,264,1189],[120,252,1226],[124,242,1269],[128,233,1308],[132,226,1344],[136,222,1387],[140,220,1430],[144,220,1466],[148,214,1497],[152,204,1529],[156,194,1555],[160,186,1580],[164,184,1610],[168,189,1643],[172,201,1673],[176,213,1706],[180,225,1737],[184,279,1766],[188,325,1796],[192,331,1829],[196,333,1859],[200,331,1888],[204,327,1918],[208,320,1948],[212,311,1976],[216,301,2006],[220,289,2041],[224,276,2075],[228,255,2110],[232,227,2150],[236,196,2192],[240,168,2227],[244,146,2262],[248,134,2302],[252,133,2339],[256,134,2370],[260,145,2409],[264,197,2452],[268,239,2491],[272,250,2531],[276,261,2578],[280,273,2624],[284,286,2658],[288,298,2693],[292,309,2733],[296,318,2767],[300,326,2800],[304,331,2833],[308,330,2865],[312,316,2896],[316,292,2932],[320,263,2966],[324,236,2994],[328,216,3024],[332,204,3059],[336,192,3086],[340,188,3110],[344,227,3139],[348,242,3169],[352,233,3193],[356,226,3218],[360,222,3254],[364,220,3290],[368,221,3323],[372,225,3358],[376,231,3397],[380,239,3432],[384,250,3467],[388,257,3502],[392,256,3536],[396,248,3567],[400,239,3599],[404,232,3637],[408,232,3672],[412,239,3707],[416,243,3750],[420,252,3794],[424,298,3834],[428,327,3874],[432,320,3918],[436,311,3956],[440,301,3992],[444,289,4027],[448,276,4060],[452,264,4089],[456,252,4120],[460,242,4153],[464,233,4184],[468,219,4214],[472,198,4247],[476,176,4279],[480,157,4307],[484,145,4334],[488,145,4367],[492,154,4396],[496,164,4422],[500,183,4449],[504,241,4474],[508,286,4499],[512,298,4530],[516,309,4563],[520,318,4592],[524,326,4626],[528,331,4664],[532,333,4696],[536,331,4725],[540,326,4759],[544,263,4794],[548,226,4822],[552,218,4854]]},"names":["Meadow","Autumn Hills","Red Canyon","Frostline","Cherry Grove","Desert Dunes","Mushroom Marsh","Volcano","Twilight Crystals","Jade Peaks","Aurora Tundra","Sunset Mesa","Obsidian Wastes","Starfall Summit"]};
  var $ = function (i) { return document.getElementById(i); }, still = matchMedia('(prefers-reduced-motion:reduce)'), WIN = /Windows/.test(navigator.userAgent), A = '/assets/home/';
  /* Visitors who ask for less movement: no ride down the hill and no bouncing, the page fades over instead. Not on Windows. There the setting is called "Animation effects", and plenty of
     people who play games switch it off to make the PC feel faster; for them the page used to jump. As everywhere, any touch, wheel or key stops the ride */
  function calm() { return still.matches && !WIN; } if (WIN) document.documentElement.classList.add('win');
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; }, mix = function (a, b, t) { return a + (b - a) * t; };

  /* ---------- the slingshot ---------- */
  var front = $('front'), cv = $('sling'), g = cv.getContext('2d'), grab = $('grab'), hint = $('hint'), qT = matchMedia(SCENE.tall), qM = matchMedia(SCENE.mid);
  // colours of the strap (bright side, middle, patch) and where shadows fall for each time of day
  var LIGHT = { day: { c: ['#fc6c62', '#f8524a', '#8f4a2c'], sun: [1.21, -.30], sh: 'rgba(4,40,14,.42)', dust: '255,252,236', bar: '#7db4ec' }, evening: { c: ['#fa6058', '#ea3e36', '#7c3a28'], sun: [2.1, .215], sh: 'rgba(16,26,18,.42)', dust: '255,226,196', bar: '#a88296' }, night: { c: ['#f96a78', '#ee474f', '#76403a'], sun: [1.2, -.37], sh: 'rgba(4,22,40,.42)', dust: '214,226,255', bar: '#343f78' } };
  var BODY = [[1.02, .30]]; for (var i = 0; i < 17; i++) BODY.push([.47 - .0004 * i * i, .5 + i * .064]); // what throws the shadow: the lid, then the chick slice by slice (size, height)
  var REST = -2.8, UP = .1503, barY = 0, time = SCENE.time, f, F, K, W = 0, H = 0, ox = 0, oy = 0, cw = 0, ch = 0, dpr = 1, pics = {};
  // the chick: metres along the road (below 0: pulled back), to the side, above the ground, squash
  var c = { s: REST, x: 0, h: 0, q: 1, a: 1, r: 0 }, mode = 'load', free = null, puffs = [], crest = 9e9, raf = 0, last = 0, busy = 0;

  function P(x, y, z) { var M = F.M, w = M[3] * x + M[7] * y + M[11] * z + M[15]; return [((M[0] * x + M[4] * y + M[8] * z + M[12]) / w * .5 + .5) * W, (.5 - (M[1] * x + M[5] * y + M[9] * z + M[13]) / w * .5) * H, w]; }
  function road(s, x) { // a place on the road -> the world
    var R = G.path; if (s <= R[0][0]) return [x, 0, -2 - s]; var i = 0; while (i < R.length - 2 && R[i + 1][0] < s) i++; var a = R[i], b = R[i + 1], u = clamp((s - a[0]) / (b[0] - a[0]), 0, 1), t = mix(a[4], b[4], u); return [mix(a[1], b[1], u) + Math.cos(t) * x, mix(a[2], b[2], u), mix(a[3], b[3], u) + Math.sin(t) * x];
  }
  var maxPull = function () { return F.c === 'tall' ? -8.6 : -7; };

  function fit() {
    f = qT.matches ? 'tall' : qM.matches ? 'mid' : 'wide'; F = G[f]; K = G['c' + F.c]; W = front.offsetWidth; H = front.offsetHeight; dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    ox = F.at[0] * W; oy = F.at[1] * H; cw = F.at[2] * W; ch = F.at[3] * H; cv.style.cssText = 'display:block;left:' + ox + 'px;top:' + oy + 'px;width:' + cw + 'px;height:' + ch + 'px'; cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
    var p = road(REST, 0), a = P(p[0], p[1] + .75, p[2]), r = Math.max(56, W * F.M[0] / (2 * a[2]) * 1.35); grab.style.cssText = 'left:' + (a[0] - r) + 'px;top:' + (a[1] - r) + 'px;width:' + 2 * r + 'px;height:' + 2 * r + 'px';
    var bar = document.querySelector('.bar'); barY = (bar.offsetLeft > front.offsetLeft + W * .5 ? 9999 : bar.offsetTop - front.offsetTop); var q = P(p[0] + 1.42, p[1] + .7, p[2]); hint.style.left = q[0] + 22 + 'px'; hint.style.top = (barY > 9000 ? q[1] - 20 : Math.min(q[1] - (f === 'tall' ? 26 : 20), barY - hint.offsetHeight - 12)) + 'px'; load(); draw();
  }
  function load() { // the chick in this light, with the strap round its lid and without
    var k = F.c + '-' + time; if (pics[k]) return; var o = pics[k] = { n: 0 }; ['', '-free'].forEach(function (e, i) { var im = new Image(); im.onload = function () { o.n++; if (o.n === 2 && mode === 'load') { mode = 'rest'; c.a = calm() ? 1 : 0; wake(); } draw(); }; im.src = A + 'chick-' + F.c + '-' + (time === 'evening' ? 'eve' : time) + e + '.webp'; o[i ? 'free' : 'held'] = im; });
  }
  /* the strap. Seven points from post to post, a smooth line through them, drawn as a flat band (the same way the game does it) */
  var SEG = [5, 5, 4, 4, 5, 5];
  function strap(Q, from, to) {
    var L = [], D = Q.map(function (p, i) { var v = [0, 0, 0]; [i - 1, i].forEach(function (o) { if (o < 0 || o > 5) return; var a = Q[o], b = Q[o + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1; for (var k = 0; k < 3; k++) v[k] += (b[k] - a[k]) / l; }); var m = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / m, v[1] / m, v[2] / m]; });
    for (var s = 0; s < 6; s++) { var a = Q[s], b = Q[s + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = SEG[s]; for (var i = s ? 1 : 0; i <= n; i++) { var t = i / n, u = t * t, w = u * t; L.push([0, 1, 2].map(function (k) { return (2 * w - 3 * u + 1) * a[k] + (w - 2 * u + t) * l * D[s][k] + (3 * u - 2 * w) * b[k] + (w - u) * l * D[s + 1][k]; })); } }
    // how wide the band looks from here: its cross-section (flat, a little thick) seen side on
    var C = LIGHT[time].c, pr = L.map(function (p) { return P(p[0], p[1], p[2]); }), hw = L.map(function (p, i) {
      var a = L[Math.max(0, i - 1)], b = L[Math.min(28, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2], l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l; var ux = -ty * tx, uy = 1 - ty * ty, uz = -ty * tz, m = Math.hypot(ux, uy, uz) || 1; ux /= m; uy /= m; uz /= m; var sx = ty * uz - tz * uy, sy = tz * ux - tx * uz, sz = tx * uy - ty * ux, patch = i > 9 && i < 19, wv = patch ? .122 : i < 2 || i > 26 ? .072 : .09, wh = patch ? .05 : .062;
      var q = pr[i], qa = pr[Math.max(0, i - 1)], qb = pr[Math.min(28, i + 1)], nx = -(qb[1] - qa[1]), ny = qb[0] - qa[0], nl = Math.hypot(nx, ny) || 1, w = 0; nx /= nl; ny /= nl; [[0, 1], [1, .58], [1, -.58]].forEach(function (e) { var z = P(p[0] + sx * e[0] * wh + ux * e[1] * wv, p[1] + sy * e[0] * wh + uy * e[1] * wv, p[2] + sz * e[0] * wh + uz * e[1] * wv); w = Math.max(w, Math.abs((z[0] - q[0]) * nx + (z[1] - q[1]) * ny)); }); return [nx, ny, w];
    });
    var run = function (i0, i1, col) { [[-1, 1, col], [-.92, -.30, C[0]]].forEach(function (e, n) { if (n && col === C[2]) return; g.beginPath(); for (var i = i0; i <= i1; i++) { var h = hw[i], k = h[2] * e[0]; i > i0 ? g.lineTo(pr[i][0] + h[0] * k, pr[i][1] + h[1] * k) : g.moveTo(pr[i][0] + h[0] * k, pr[i][1] + h[1] * k); } for (i = i1; i >= i0; i--) { h = hw[i]; k = h[2] * e[1]; g.lineTo(pr[i][0] + h[0] * k, pr[i][1] + h[1] * k); } g.closePath(); g.fillStyle = e[2]; g.fill(); }); };
    if (to < 28 || from > 0) run(from, to, C[1]); else { run(0, 9, C[1]); run(19, 28, C[1]); run(9, 19, C[2]); }
  }
  function band(o) { // the seven points: round the lid, or loose between the posts
    var A0 = [-2.3, 2.7, -3.4], A1 = [2.3, 2.7, -3.4]; if (!free) return [A0, [o[0] - 1.006, o[1] + .139, o[2] + .371], [o[0] - .73, o[1] - .008, o[2] + .964], [o[0], o[1] - .064, o[2] + 1.187], [o[0] + .73, o[1] - .008, o[2] + .964], [o[0] + 1.006, o[1] + .139, o[2] + .371], A1];
    var q = free.c, w = free.w, b = clamp((q[2] + 3.4) * .5, -1, 1); return [A0, [q[0] - w, q[1] + .1, q[2] - b * .55], [q[0] - w * .62, q[1], q[2] - b * .1], [q[0], q[1] - .02, q[2]], [q[0] + w * .62, q[1], q[2] - b * .1], [q[0] + w, q[1] + .1, q[2] - b * .55], A1];
  }
  function draw() {
    g.setTransform(dpr, 0, 0, dpr, -ox * dpr, -oy * dpr); g.clearRect(ox, oy, cw, ch); var o = pics[F.c + '-' + time]; if (!o || o.n < 2) return; g.globalAlpha = c.a;
    var p = road(c.s, c.x), at = [p[0], p[1] + UP + c.h, p[2]], here = mode !== 'gone', away = c.s > 1.4, Q = band(at), strings = function () { if (free) strap(Q, 0, 28); else { strap(Q, 0, 5); strap(Q, 23, 28); } };
    if (away) strings();
    if (here) {
      // its shadow on the grass
      var S = LIGHT[time].sun, lift = c.h, fade = clamp(1 - lift / 7, .25, 1); g.save(); if (crest < H && P(p[0], p[1], p[2])[1] > crest + 1) { g.beginPath(); g.rect(ox, oy, cw, crest - oy); g.clip(); } // over the edge of the hill it drops out of sight
      g.save(); g.beginPath(); g.rect(ox, oy, cw, barY - oy); g.clip(); g.fillStyle = LIGHT[time].sh; g.globalAlpha = c.a * fade; g.beginPath(); BODY.forEach(function (e) { for (var i = 0; i <= 28; i++) { var t = i / 28 * 6.2832, y = e[1] + lift, q = P(p[0] + Math.cos(t) * e[0] + S[0] * y, p[1] + .02, p[2] + Math.sin(t) * e[0] + S[1] * y); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); } g.closePath(); }); g.fill(); g.restore(); g.globalAlpha = c.a;
      if (!away && free) strings();
      var q = P(at[0], at[1], at[2]), k = W * F.M[0] / (2 * q[2]) / K.u, im = free ? o.free : o.held; g.translate(q[0], q[1]); g.rotate(c.r); g.scale(k * (2 - c.q), k * c.q); g.imageSmoothingQuality = 'high'; g.drawImage(im, -K.ax, -K.ay); g.restore(); if (!away && !free) strings();
    } else if (!away) strings();
    for (var i = 0; i < puffs.length; i++) { var u = puffs[i], z = P(u.x, u.y, u.z), r = W * F.M[0] / (2 * z[2]) * u.r * (.55 + 1.1 * u.t); g.globalAlpha = .75 * (1 - u.t) * (1 - u.t); g.fillStyle = 'rgb(' + LIGHT[time].dust + ')'; g.beginPath(); g.arc(z[0], z[1], r, 0, 6.2832); g.fill(); } g.globalAlpha = 1;
  }
  function puff(n, sp) { var p = road(c.s, c.x); for (var i = 0; i < n; i++) { var a = Math.random() * 6.2832, v = sp * (.4 + Math.random() * .8); puffs.push({ x: p[0] + Math.cos(a) * .7, y: p[1] + .15, z: p[2] + Math.sin(a) * .6 + .3, vx: Math.cos(a) * v, vy: .5 + Math.random() * 1.2, vz: Math.sin(a) * v * .7, r: .22 + Math.random() * .24, t: 0, T: .45 + Math.random() * .35 }); } }

  // moving: spring back, fly off, wobble
  var fly = null, back = null, twitch = 0, pow = 0;
  function step(now) {
    raf = 0; var dt = clamp((now - last) / 1000, .001, .034); last = now; busy = 0;
    if (c.a < 1) { c.a = Math.min(1, c.a + dt * 3.4); busy = 1; }
    if (back) { back.v += ((back.to - c.s) * 210 - back.v * 15) * dt; c.s += back.v * dt; c.x += -c.x * Math.min(1, dt * 14); c.q += (1 - c.q) * Math.min(1, dt * 14); busy = 1; if (Math.abs(back.to - c.s) < .01 && Math.abs(back.v) < .05) { c.s = back.to; c.x = 0; c.q = 1; back = null; } }
    if (twitch > 0) { twitch = Math.max(0, twitch - dt / .7); var e = Math.sin((1 - twitch) * 18.8) * twitch; c.q = 1 - .05 * e; c.r = .05 * e; busy = 1; }
    if (free) { var T = [0, 2.12, -3.4], n = 3, d = dt / n, m = 0; for (var s = 0; s < n; s++) for (var i = 0; i < 3; i++) { free.v[i] += ((T[i] - free.c[i]) * 270 - free.v[i] * 5.2) * d; free.c[i] += free.v[i] * d; } free.w += (.34 - free.w) * Math.min(1, dt * 14); for (i = 0; i < 3; i++) m += Math.abs(free.v[i]) + Math.abs(T[i] - free.c[i]) * 4; if (m > .06) busy = 1; }
    if (fly) {
      busy = 1; fly.t += dt; c.s += fly.v * dt; c.x += (fly.x - c.x) * Math.min(1, dt * 5); fly.vy -= 17 * dt; c.h += fly.vy * dt; if (c.h < 0) { c.h = 0; if (fly.vy < -3) { puff(7, 2.6); c.q = .74; fly.vy *= -.3; } else fly.vy = 0; } c.q += ((c.h > .3 ? 1.06 : 1) - c.q) * Math.min(1, dt * 12); c.r = -c.x * .06; var p = road(c.s, c.x), y = P(p[0], p[1], p[2])[1]; crest = Math.min(crest, y);
      if (!fly.go && fly.t > .52) { fly.go = 1; follow(pow); } if (c.s > 92) { fly = null; mode = 'gone'; setTimeout(function () { if (mode === 'gone' && inView) { reset(); if (!calm()) { c.a = 0; wake(); } } }, 900); }
    }
    if (puffs.length) { busy = 1; puffs = puffs.filter(function (u) { u.t += dt / u.T; u.x += u.vx * dt; u.y += u.vy * dt; u.z += u.vz * dt; u.vx *= 1 - 2.4 * dt; u.vz *= 1 - 2.4 * dt; return u.t < 1; }); }
    draw(); if (busy) raf = requestAnimationFrame(step);
  }
  function wake() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } }
  function launch(p) {
    pow = p; var o = road(c.s, c.x); free = { c: [o[0], o[1] + UP - .064, o[2] + 1.187], v: [0, 0, 0], w: .98 }; mode = 'fly'; back = null; twitch = 0; crest = 9e9; c.q = 1.1; fly = { v: 27 + 20 * p, vy: 6.4 + 4.6 * p, x: -c.x * .8, t: 0, go: 0 }; puff(12, 3.4); hint.classList.remove('on'); if (navigator.vibrate && p > .3) try { navigator.vibrate(18); } catch (e) {} wake();
  }
  function reset() { if (mode !== 'gone' && mode !== 'fly') return; fly = null; free = null; back = null; puffs = []; c.s = REST; c.x = c.h = c.r = 0; c.q = 1; c.a = 1; crest = 9e9; mode = 'rest'; draw(); hintSoon(1400); }
  function auto() { // one tap or the Enter key: it pulls and lets go by itself
    if (mode !== 'rest') return; mode = 'auto'; twitch = 0; c.r = 0; hint.classList.remove('on'); var t0 = performance.now(), to = mix(REST, maxPull(), .8); (function pull(n) { var u = clamp((n - t0) / 420, 0, 1); c.s = mix(REST, to, 1 - Math.pow(1 - u, 3)); c.q = 1 - .05 * u; draw(); if (u < 1 || n - t0 < 520) requestAnimationFrame(pull); else launch(.8); })(t0);
  }
  var drag = null;
  grab.addEventListener('pointerdown', function (e) { if (mode !== 'rest' || e.button) return; e.preventDefault(); var r = front.getBoundingClientRect(), p = road(c.s, c.x), a = P(p[0], p[1] + UP, p[2]); try { grab.setPointerCapture(e.pointerId); } catch (_) {} drag = { touch: e.pointerType === 'touch', top: window.pageYOffset, v: 0, ly: e.clientY, lt: e.timeStamp, id: e.pointerId, dx: e.clientX - r.left - a[0], dy: e.clientY - r.top - a[1], x0: e.clientX, y0: e.clientY, m: 0 }; mode = 'drag'; back = null; twitch = 0; c.q = .96; c.r = 0; hint.classList.remove('on'); draw(); });
  grab.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return; var r = front.getBoundingClientRect(), y = e.clientY - r.top - drag.dy, x = e.clientX - r.left - drag.dx; drag.m = Math.max(drag.m, Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0));
    if (drag.touch && !drag.pull) { var up = drag.y0 - e.clientY; if (!drag.sc && up > 7 && up > Math.abs(e.clientX - drag.x0)) { drag.sc = 1; mode = 'rest'; c.x = c.r = 0; c.q = 1; back = { v: 0, to: REST }; wake(); } if (drag.sc) { if (e.timeStamp > drag.lt) drag.v = drag.v * .4 + .6 * (drag.ly - e.clientY) / (e.timeStamp - drag.lt); drag.ly = e.clientY; drag.lt = e.timeStamp; window.scrollTo(0, drag.top + up); return; } if (up < -7) drag.pull = 1; }
    var lo = maxPull(), hi = -.6; for (var i = 0; i < 18; i++) { var s = (lo + hi) / 2, p = road(s, 0); if (P(p[0], p[1] + UP, p[2])[1] > y) lo = s; else hi = s; } c.s = (lo + hi) / 2; p = road(c.s, 0); var a = P(p[0], p[1] + UP, p[2]); c.x = clamp((x - W / 2) / (W * F.M[0] / (2 * a[2])), -1.15, 1.15); c.r = c.x * .05; c.q = .97 - .05 * clamp((REST - c.s) / 6, 0, 1); draw();
  });
  function drop(e) { if (!drag || e.pointerId !== drag.id) return; var m = drag.m, p = (REST - c.s) / (REST - maxPull()), dg = drag; drag = null; if (dg.sc) { var v = e.type === 'pointerup' && e.timeStamp - dg.lt < 90 ? clamp(dg.v, -4, 4) : 0, y = window.pageYOffset; if (Math.abs(v) > .15) glide(y, y + v * 330, 850, function (u) { return 1 - Math.pow(1 - u, 3); }); hintSoon(2500); return; } mode = 'rest'; if (e.type === 'pointercancel') { back = { v: 0, to: REST }; c.r = 0; wake(); return; } if (p > .1) launch(clamp(p, .1, 1)); else if (m < 7) { c.s = REST; c.x = c.r = 0; c.q = 1; auto(); } else { back = { v: 0, to: REST }; c.r = 0; wake(); hintSoon(1500); } }
  grab.addEventListener('pointerup', drop); grab.addEventListener('pointercancel', drop); grab.addEventListener('click', function (e) { if (e.detail === 0) auto(); }); grab.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  var hT = 0; function hintSoon(ms) { clearTimeout(hT); hT = setTimeout(function () { if (mode === 'rest') hint.classList.add('on'); }, ms); }
  var inView = 1; setInterval(function () { if (inView && mode === 'rest' && !raf && !calm() && !document.hidden) { twitch = 1; wake(); } }, 5200);

  /* ---------- time of day ---------- */
  var times = [].slice.call($('times').querySelectorAll('button')), stage = $('stage'), names = ['day', 'evening', 'night'];
  function picked() { times.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.t === time ? 'true' : 'false'); }); var m = document.querySelector('meta[name=theme-color]'); if (m) m.content = LIGHT[time].bar; }
  function turn(t) { if (t === time) return; time = t; picked(); load(); draw(); var p = SCENE.picture(t); p.className = 'in'; stage.appendChild(p); var im = p.querySelector('img'), done = function () { requestAnimationFrame(function () { requestAnimationFrame(function () { p.className = ''; setTimeout(function () { while (stage.children.length > 1 && stage.lastElementChild === p) stage.removeChild(stage.firstElementChild); }, calm() ? 0 : 760); }); }); }; if (im.decode) im.decode().then(done, done); else im.onload = done; }
  times.forEach(function (b) { b.addEventListener('click', function () { turn(b.dataset.t === time ? names[(names.indexOf(time) + 1) % 3] : b.dataset.t); }); });

  /* ---------- the slide ---------- */
  var way = $('road'), bird = $('bird'), tilt = $('tilt'), tag = $('tag'), qP = matchMedia('(max-width:599px)'), land = 0, fall = { on: 0, t: 0 }, q2 = 0, lastY = null, trail = [], tn = 0, tagW = 0;
  for (var i = 0; i < 8; i++) { var d0 = document.createElement('i'); d0.className = 'puff'; way.insertBefore(d0, bird); trail.push(d0); }
  // where the chick is in the window: low at the start, so that the words above stay readable, then a little below the middle. y: how far down the slide, in its own units
  var y00 = 0; function level(y) { return window.innerHeight * (.56 + .21 * Math.exp(-(y - y00) / 230)); }

  /* on phones the cards lie across the road. The chick never hides under one: it waits in front of it, then jumps over */
  var cards = [], hop = null, shown = null, HOP = 400;
  function measure() {
    tagW = 0; cards = []; hop = null; shown = null; if (!qP.matches) return; var k = way.offsetWidth / G.slideP.w;
    [].forEach.call(way.querySelectorAll('.card'), function (e) { var row = e.querySelector('.row'), t = e.offsetTop - (row ? row.offsetHeight - 9 : 0); cards.push({ a: t / k - 28, b: (e.offsetTop + e.offsetHeight) / k + 92, past: -1 }); });
  }
  function dodge(y, now) {
    var to = y, jump = 0; cards.forEach(function (c) { var m = (c.a + c.b) / 2, p = c.past, n = y <= c.a ? 0 : y >= c.b ? 1 : p < 0 ? (y > m ? 1 : 0) : p ? (y < m - 6 ? 0 : 1) : (y > m + 6 ? 1 : 0); if (p >= 0 && n !== p) jump = 1; c.past = n; if (y > c.a && y < c.b) to = n ? c.b : c.a; });
    if (shown === null || calm() || Math.abs(to - shown) > 520) { hop = null; shown = to; return 0; }
    if (jump) hop = { t: now, y: shown };
    if (!hop) { shown = to; return 0; }
    var u = clamp((now - hop.t) / HOP, 0, 1); shown = mix(hop.y, to, u * u * (3 - 2 * u)); if (u >= 1) { hop = null; shown = to; return -1; } return 4 * u * (1 - u);
  }
  function place(now) {
    q2 = 0; now = now || performance.now(); var B = qP.matches ? G.slideP : G.slideD, r = way.getBoundingClientRect(), k = r.width / B.w, L = B.p, n = L.length - 1, y0 = y00 = L[0][2], y1 = L[n][2], y = y0, a = 0, b = n;
    for (var z = 0; z < 24; z++) { y = (y0 + y1) / 2; if (r.top + y * k > level(y)) y1 = y; else y0 = y; }
    var up = dodge(y, now); y = shown; while (b - a > 1) { var m = (a + b) >> 1; if (L[m][2] <= y) a = m; else b = m; }
    var p = L[a], q = L[b], u = (y - p[2]) / (q[2] - p[2] || 1), x = mix(p[1], q[1], u), d = mix(p[0], q[0], u), turnA = -Math.atan2(q[1] - p[1], q[2] - p[2]) * .66, lift = 0, sq = 1, big = 1, top = r.top + y * k, X = x * k, Y = y * k;
    // the first time you see it, it lands
    if (!fall.on && top < window.innerHeight * .9 && top > -200) { fall.on = calm() ? 2 : 1; fall.t = now; if (fall.on === 1) tag.style.visibility = 'hidden'; } if (top <= -200 && fall.on < 2) { fall.on = 2; tag.style.visibility = ''; bird.style.opacity = 1; }
    if (fall.on === 1) {
      var t = (now - fall.t) / 1000, h0 = Math.min(top + 120, qP.matches ? 120 : 210), w = (t - .40) / .32;
      if (t < .40) { lift = h0 * (1 - Math.pow(t / .40, 2)); bird.style.opacity = Math.min(1, t / .1); } else { bird.style.opacity = 1; if (t < .72) { lift = 136 * w * (1 - w); sq = 1 - .24 * Math.max(0, 1 - w * 3); } else if (t < .9) sq = 1 - .1 * Math.sin((t - .72) / .18 * 3.14); else fall.on = 2; if (!fall.p) { fall.p = 1; tag.style.visibility = ''; tag.classList.add('new'); ring(X, Y); } }
      if (fall.on === 1) again();
    } else if (fall.on === 2 && !calm()) {
      if (up > 0) { lift = 62 * up; big = 1 + .16 * up; again(); } else { if (up < 0) { ring(X, Y); again(); } lift = d - L[0][0] > .5 ? Math.abs(Math.sin(d * .42)) * 7 * k : 0; if (lastY !== null && Math.abs(y - lastY) > 22) { if (y > lastY && y - lastY < 200) spray(X, Y); lastY = y; } }
    }
    if (lastY === null) lastY = y; bird.style.zIndex = up > 0 ? 4 : ''; bird.style.visibility = fall.on ? 'visible' : 'hidden'; bird.style.transform = 'translate(' + X.toFixed(1) + 'px,' + Y.toFixed(1) + 'px)';
    tilt.style.transform = 'translateY(' + (-lift).toFixed(1) + 'px) rotate(' + (turnA * 33.2).toFixed(1) + 'deg) scale(' + ((2 - sq) * big).toFixed(3) + ',' + (sq * big).toFixed(3) + ')'; tag.style.setProperty('--up', -(lift + (big - 1) * 60).toFixed(1) + 'px');
    if (!tagW) tagW = tag.offsetWidth; var W1 = document.documentElement.clientWidth - tagW / 2 - 8, X1 = r.left + X; tag.style.setProperty('--in', (X1 > W1 ? W1 - X1 : Math.max(0, tagW / 2 + 8 - X1)).toFixed(1) + 'px'); // the name never leaves the window
    var l = clamp(Math.floor(d / B.len), 0, 13); if (l !== land) { land = l; tagW = 0; tag.textContent = G.names[l]; tag.classList.remove('new'); void tag.offsetWidth; tag.classList.add('new'); }
  }
  function ring(x, y) { for (var j = 0; j < 6; j++) spray(x, y, j); }
  function spray(x, y, nr) { var e = trail[tn++ % trail.length], a = nr === undefined ? -1.57 + (Math.random() - .5) * 1.6 : nr * 1.047 + .4, r = nr === undefined ? 14 + Math.random() * 12 : 58, s = nr === undefined ? .5 + Math.random() * .4 : 1; if (!e.animate) return; var x0 = x + (nr === undefined ? (Math.random() - .5) * 34 : 0); e.animate([{ transform: 'translate(' + x0 + 'px,' + y + 'px) scale(' + s * .5 + ')', opacity: .8 }, { transform: 'translate(' + (x0 + Math.cos(a) * r) + 'px,' + (y + Math.sin(a) * r * .6) + 'px) scale(' + s * 1.5 + ')', opacity: 0 }], { duration: 520, easing: 'ease-out' }); }
  function again() { if (!q2) q2 = requestAnimationFrame(place); }

  /* after a shot the page follows the chick: first to the top of the slide, then a few lands down. Any touch, wheel or key stops it */
  var ride = 0; function stop() { ride++; } ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(function (e) { window.addEventListener(e, stop, { passive: true }); });
  function spot(d) { var B = qP.matches ? G.slideP : G.slideD, r = way.getBoundingClientRect(), k = r.width / B.w, L = B.p, i = 0; while (i < L.length - 2 && L[i + 1][0] < d) i++; var y = mix(L[i][2], L[i + 1][2], clamp((d - L[i][0]) / (L[i + 1][0] - L[i][0]), 0, 1)); y00 = L[0][2]; return Math.max(0, r.top + window.pageYOffset + y * k - level(y)); }
  function glide(from, to, ms, ease, then) { var id = ++ride, me = id, t0 = performance.now(); (function go(n) { if (ride !== me) return; var u = clamp((n - t0) / ms, 0, 1); window.scrollTo(0, from + (to - from) * ease(u)); if (u < 1) requestAnimationFrame(go); else if (then) then(me); })(t0); }
  function swap(y) { // the calm way there: the page fades out, moves and fades in again
    var b = document.body, me = ++ride; if (!b.animate) { window.scrollTo(0, y); return; }
    b.animate([{ opacity: 1 }, { opacity: 0, offset: .4 }, { opacity: 0, offset: .55 }, { opacity: 1 }], 620); setTimeout(function () { if (ride === me) window.scrollTo(0, y); }, 290);
  }
  function follow(p) {
    var B = qP.matches ? G.slideP : G.slideD, y0 = window.pageYOffset, y1 = Math.max(spot(B.p[0][0]) + 2, $('hill').offsetTop); if (calm()) { swap(y1); return; }
    glide(y0, y1, 1050, function (u) { return u < .5 ? 4 * u * u * u : 1 - Math.pow(2 - 2 * u, 3) / 2; }, function (me) { setTimeout(function () { if (ride !== me) return; var lands = 1.4 + 3.2 * p, y2 = spot(B.len * lands); glide(window.pageYOffset, y2, 1500 + 620 * lands, function (u) { return (u < .1 ? u * u * 5 : .05 + .375 * (1 - Math.pow(1 - (u - .1) / .9, 2.4)) ) / .425; }); /* quick to start, slow to stop */ }, 520); });
  }
  $('again').addEventListener('click', function () { if (calm()) swap(0); else { var y = window.pageYOffset; glide(y, 0, clamp(y * .28, 700, 2600), function (u) { return u < .5 ? 4 * u * u * u : 1 - Math.pow(2 - 2 * u, 3) / 2; }); } });

  /* ---------- a way into the game while neither the top's nor the end's button is on screen ---------- */
  var fl = $('float'), seen = { a: 1, b: 0 };
  if (window.IntersectionObserver) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { seen[e.target.id === 'end' ? 'b' : 'a'] = e.isIntersecting ? 1 : 0; }); fl.classList.toggle('on', !seen.a && !seen.b); }); io.observe($('end')); io.observe(document.querySelector('.bar'));
    new IntersectionObserver(function (es) { inView = es[es.length - 1].isIntersecting ? 1 : 0; if (!inView) reset(); }).observe($('top'));
  }

  picked(); fit(); measure(); place(); hintSoon(1500);
  window.addEventListener('scroll', again, { passive: true }); window.addEventListener('resize', function () { fit(); measure(); again(); }); window.addEventListener('load', function () { measure(); again(); }); if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { measure(); again(); });
  if (qT.addEventListener) [qT, qM].forEach(function (q) { q.addEventListener('change', fit); });
})();
