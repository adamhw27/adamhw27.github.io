/* Adam Welsh portfolio. Hand-written, no dependencies. */
(function () {
  'use strict';

  var doc = document.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)');
  var wide = matchMedia('(min-width: 861px)');
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  var SVGNS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs, parent) {
    var n = document.createElementNS(SVGNS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }

  /* ------------------------------------------------------------ theme */
  var themeBtn = $('#theme');
  function setTheme(t) {
    doc.setAttribute('data-theme', t);
    try { localStorage.setItem('aw-theme', t); } catch (e) {}
    var m = $('meta[name="theme-color"]');
    if (m) m.setAttribute('content', t === 'light' ? '#F0E2A0' : '#0C2A31');
    themeBtn.setAttribute('aria-label', t === 'light' ? 'Switch to dark theme' : 'Switch to light theme');
    window.dispatchEvent(new Event('themechange'));
  }
  setTheme(doc.getAttribute('data-theme') === 'light' ? 'light' : 'dark');
  themeBtn.addEventListener('click', function () {
    var next = doc.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    var r = themeBtn.getBoundingClientRect();
    doc.style.setProperty('--vx', (r.left + r.width / 2) + 'px');
    doc.style.setProperty('--vy', (r.top + r.height / 2) + 'px');
    if (document.startViewTransition && !reduce.matches) document.startViewTransition(function () { setTheme(next); });
    else setTheme(next);
  });

  /* -------------------------------------------------------------- nav */
  var nav = $('#nav'), lastY = 0, menuBtn = $('#menu');
  function setMenu(open) {
    nav.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  menuBtn.addEventListener('click', function () { setMenu(!nav.classList.contains('is-open')); });
  $$('#nav-links a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); menuBtn.focus(); } });
  document.addEventListener('click', function (e) { if (nav.classList.contains('is-open') && !nav.contains(e.target)) setMenu(false); });
  var navLinks = $$('.nav__links a');
  var sections = navLinks.map(function (a) { return $(a.getAttribute('href')); });

  /* --------------------------------------------------- die explode */
  var die = $('#die'), top = $('#top'), about = $('#about'), dieCap = $('.diecol__cap');
  var odTitle = $('.od__title'), od = $('#orbital');

  var ticking = false;
  function onScroll() {
    if (!ticking) { ticking = true; requestAnimationFrame(frame); }
  }
  function frame() {
    ticking = false;
    var y = window.scrollY;
    nav.classList.toggle('is-stuck', y > 40);
    nav.classList.toggle('is-hidden', y > 600 && y > lastY + 4 && !nav.classList.contains('is-open'));
    if (y < lastY - 4 || y < 600) nav.classList.remove('is-hidden');
    lastY = y;

    if (wide.matches && !reduce.matches) {
      var span = Math.max(300, about.offsetTop - 80);
      var p = clamp(y / span, 0, 1);
      p = p * p * (3 - 2 * p);
      die.style.setProperty('--p', p.toFixed(4));
      if (dieCap) dieCap.textContent = p > .55 ? 'Pads, routing, blocks, substrate. Pick a block.' : 'This die is the site map. Pick a block.';
      var r = od.getBoundingClientRect();
      odTitle.style.setProperty('--px', (clamp(-r.top / 8, -60, 60)).toFixed(1));
    } else if (!reduce.matches) {
      /* phones: the die opens as it scrolls up past the middle of the screen */
      var dr = die.getBoundingClientRect(), vh = window.innerHeight;
      var q = clamp((vh * .78 - dr.top) / (vh * .5), 0, 1);
      q = q * q * (3 - 2 * q);
      die.style.setProperty('--p', q.toFixed(4));
      if (dieCap) dieCap.textContent = q > .55 ? 'Pads, routing, blocks, substrate. Pick a block.' : 'This die is the site map. Pick a block.';
      odTitle.style.setProperty('--px', 0);
    } else {
      die.style.setProperty('--p', 0);
      odTitle.style.setProperty('--px', 0);
    }

    var mid = window.innerHeight * .35, on = -1;
    sections.forEach(function (s, i) { if (s && s.getBoundingClientRect().top < mid) on = i; });
    navLinks.forEach(function (a, i) { a.classList.toggle('is-on', i === on); });
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  frame();

  /* ------------------------------------------------- in-view flags */
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
  }, { threshold: .25 });
  $$('.scope, .meas, .sheet').forEach(function (n) { io.observe(n); });

  /* ======================================================== THE SKY */
  (function sky() {
    var c = $('#sky'); if (!c) return;
    var x = c.getContext('2d');
    var W = 0, H = 0, dpr = 1, running = false, visible = false, raf = 0, t0 = 0;
    var CYCLE = 4200, SWEEP = 3300;
    var playBtn = $('#sky-play'), paused = reduce.matches, phase = SWEEP * .62;
    var stars = [], objs = [];
    var rnd = (function (s) { return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; })(42);

    function seed() {
      stars = []; objs = [];
      var n = Math.round(W * H / 2200);
      for (var i = 0; i < n; i++) stars.push({ x: rnd() * W, y: rnd() * H, b: Math.pow(rnd(), 2.2) * .85 + .12, r: rnd() * 1 + .5 });
      var m = W < 600 ? 6 : 9;
      for (var j = 0; j < m; j++) {
        var big = rnd();
        objs.push({
          x: rnd() * W, y: (j + .5) / m * H * .92 + H * .04 + (rnd() - .5) * 30,
          vx: (rnd() - .5) * 18 + (rnd() < .5 ? 10 : -10), vy: (rnd() - .5) * 8,
          r: 2.4 + big * 4.5, b: .85 + rnd() * .15, id: j + 1
        });
      }
    }
    function size() {
      var r = c.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(1, r.width); H = Math.max(1, r.height);
      c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed(); draw(running ? 0 : phase, 0);
    }

    var CELL = 5;
    function draw(phase, dt) {
      var line = clamp(phase / SWEEP, 0, 1) * H;
      var done = phase >= SWEEP;
      x.fillStyle = '#02090B'; x.fillRect(0, 0, W, H);

      /* raw sky below the raster line */
      x.save(); x.beginPath(); x.rect(0, line, W, H - line); x.clip();
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        x.fillStyle = 'rgba(214,236,242,' + s.b + ')';
        x.fillRect(s.x, s.y, s.r, s.r);
      }
      for (var j = 0; j < objs.length; j++) {
        var o = objs[j];
        var g = x.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r * 2.2);
        g.addColorStop(0, 'rgba(240,250,255,' + o.b + ')'); g.addColorStop(.45, 'rgba(180,225,240,.45)'); g.addColorStop(1, 'rgba(134,216,232,0)');
        x.fillStyle = g; x.beginPath(); x.arc(o.x, o.y, o.r * 2.2, 0, 7); x.fill();
      }
      x.restore();

      /* binarised, labelled region above the line */
      x.save(); x.beginPath(); x.rect(0, 0, W, line); x.clip();
      x.fillStyle = '#041216'; x.fillRect(0, 0, W, line);
      x.fillStyle = 'rgba(134,216,232,.06)';
      for (var gy = 0; gy < line; gy += 40) x.fillRect(0, gy, W, 1);
      for (var k = 0; k < objs.length; k++) {
        var ob = objs[k], rr = ob.r * 1.25;
        var x0 = Math.floor((ob.x - rr) / CELL) * CELL, y0 = Math.floor((ob.y - rr) / CELL) * CELL;
        x.fillStyle = '#86D8E8';
        for (var py = y0; py < ob.y + rr; py += CELL) {
          for (var px = x0; px < ob.x + rr; px += CELL) {
            var dx = px + CELL / 2 - ob.x, dy = py + CELL / 2 - ob.y;
            if (dx * dx + dy * dy <= rr * rr) x.fillRect(px, py, CELL - 1, CELL - 1);
          }
        }
      }
      x.restore();

      /* labels and centroids */
      x.font = '500 11px "Martian Mono", monospace';
      x.textBaseline = 'middle';
      for (var q = 0; q < objs.length; q++) {
        var b = objs[q], R = b.r * 1.25 + 6;
        if (b.y + R < line) {
          x.strokeStyle = '#F2EBD9'; x.lineWidth = 1;
          x.beginPath();
          x.moveTo(b.x - R - 6, b.y); x.lineTo(b.x - R + 2, b.y);
          x.moveTo(b.x + R - 2, b.y); x.lineTo(b.x + R + 6, b.y);
          x.moveTo(b.x, b.y - R - 6); x.lineTo(b.x, b.y - R + 2);
          x.moveTo(b.x, b.y + R - 2); x.lineTo(b.x, b.y + R + 6);
          x.stroke();
          x.fillStyle = '#F2EBD9';
          var lab = 'L' + b.id + '  ' + Math.round(b.x / W * 1920) + ',' + Math.round(b.y / H * 1080);
          var lw = x.measureText(lab).width;
          if (b.x + R + 10 + lw > W - 8) { x.textAlign = 'right'; x.fillText(lab, b.x - R - 10, b.y - R + 2); x.textAlign = 'left'; }
          else x.fillText(lab, b.x + R + 10, b.y - R + 2);
        } else if (b.y - R < line) {
          x.strokeStyle = 'rgba(134,216,232,.8)'; x.setLineDash([3, 3]);
          x.strokeRect(b.x - R, b.y - R, R * 2, line - (b.y - R));
          x.setLineDash([]);
        }
      }

      /* the raster line */
      if (!done) {
        var grad = x.createLinearGradient(0, line - 26, 0, line);
        grad.addColorStop(0, 'rgba(134,216,232,0)'); grad.addColorStop(1, 'rgba(134,216,232,.18)');
        x.fillStyle = grad; x.fillRect(0, line - 26, W, 26);
        x.fillStyle = '#86D8E8'; x.fillRect(0, line - .5, W, 1.5);
        x.fillStyle = 'rgba(2,9,11,.8)';
        var tag = 'row ' + String(Math.round(line / H * 1079)).padStart(4, '0');
        var tw = x.measureText(tag).width + 14;
        var gut = Math.min(64, Math.max(20, W * .05));
        x.fillRect(W - gut - tw, line - 22, tw, 17);
        x.fillStyle = '#86D8E8'; x.fillText(tag, W - gut - tw + 7, line - 13);
      }

      /* objects drift */
      if (dt) for (var u = 0; u < objs.length; u++) {
        var v = objs[u];
        v.x += v.vx * dt; v.y += v.vy * dt;
        if (v.x < -20) v.x = W + 20; if (v.x > W + 20) v.x = -20;
        if (v.y < 10) v.vy = Math.abs(v.vy); if (v.y > H - 10) v.vy = -Math.abs(v.vy);
      }
    }

    var last = 0;
    function loop(t) {
      if (!running) return;
      if (!t0) t0 = t;
      var dt = last ? Math.min(.05, (t - last) / 1000) : 0; last = t;
      phase = (t - t0) % CYCLE;
      draw(phase, dt);
      raf = requestAnimationFrame(loop);
    }
    function start() { if (running || paused || !visible || document.hidden) return; running = true; last = 0; t0 = 0; raf = requestAnimationFrame(function (t) { t0 = t - phase; loop(t); }); }
    function stop() { running = false; cancelAnimationFrame(raf); }
    function syncBtn() {
      playBtn.setAttribute('aria-pressed', paused ? 'true' : 'false');
      playBtn.textContent = paused ? 'Play' : 'Pause';
      playBtn.setAttribute('aria-label', paused ? 'Play the star field animation' : 'Pause the star field animation');
    }
    playBtn.addEventListener('click', function () { paused = !paused; syncBtn(); paused ? stop() : start(); });
    syncBtn();
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; visible ? start() : stop(); }, { rootMargin: '100px' }).observe(c);
    document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });
    var rt; addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(size, 120); });
    if (document.fonts) document.fonts.ready.then(size);
    size();
  })();

  /* ====================================================== BEAT GRID */
  (function seq() {
    var root = $('#seq'), playBtn = $('#seq-play'), sndBtn = $('#seq-snd'); if (!root) return;

    /* 9x9 pixel icons, one per instrument */
    var INS = [
      { name: 'Kick', pat: 'x...x...x...x...', icon: 'M3 1h3v1h1v1h1v3H7v1H6v1H3V7H2V6H1V3h1V2h1zM4 4v1h1V4z' },
      { name: 'Snare', pat: '....x.......x...', icon: 'M1 0h1v1h1v1H2V1H1zM8 0v1H7v1H6V1h1V0zM1 3h7v1H1zM1 4h1v3h5V4h1v4H1z' },
      { name: 'Hi-hat', pat: 'x.x.x.x.x.x.x.x.', icon: 'M1 1h7v1H1zM2 3h5v1H2zM4 2h1v7H4zM2 8h5v1H2z' },
      { name: 'Clap', pat: '..x....x..x...x.', icon: 'M2 2h1v4h1V1h1v5h1V2h1v5H6v1H5v1H3V8H2zM0 0h1v1H0zM8 0h1v1H8zM0 3h1v1H0zM8 3h1v1H8z' }
    ];
    var STEPS = 16, MS = 125; /* sixteenth notes at 120 BPM */

    function svg(d) { return '<svg viewBox="0 0 9 9" aria-hidden="true"><path d="' + d + '"/></svg>'; }

    /* arrow row: a spacer over the icons, then one slot per beat */
    var gap = document.createElement('span'); gap.className = 'seq__gap'; root.appendChild(gap);
    var arrows = [];
    for (var a = 0; a < STEPS; a++) {
      var sl = document.createElement('span'); sl.className = 'seq__arrow'; sl.setAttribute('aria-hidden', 'true');
      sl.innerHTML = svg('M3 0h3v4h2v1H7v1H6v1H5v1H4V7H3V6H2V5H1V4h2z');
      root.appendChild(sl); arrows.push(sl);
    }
    var cells = [], insBtns = [];
    INS.forEach(function (ins, r) {
      var ib = document.createElement('button');
      ib.type = 'button'; ib.className = 'seq__ins'; ib.dataset.r = r;
      ib.setAttribute('aria-label', ins.name + ': play once');
      ib.innerHTML = svg(ins.icon);
      root.appendChild(ib); insBtns.push(ib);
      cells.push([]);
      for (var c = 0; c < STEPS; c++) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'seq__c'; b.dataset.r = r; b.dataset.c = c;
        b.setAttribute('aria-label', ins.name + ', beat ' + (c + 1));
        b.setAttribute('aria-pressed', ins.pat[c] === 'x' ? 'true' : 'false');
        root.appendChild(b); cells[r].push(b);
      }
    });

    /* ---- sound: synthesized drums, no samples ---- */
    var ctx = null, out = null, noise = null, soundOn = false;
    function audio() {
      if (ctx) return ctx;
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      ctx = new AC();
      var comp = ctx.createDynamicsCompressor();
      out = ctx.createGain(); out.gain.value = .55;
      out.connect(comp); comp.connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      var d = noise.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      return ctx;
    }
    function env(g, t, peak, dur) {
      g.gain.setValueAtTime(.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + .002);
      g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    }
    function burst(t, type, freq, q, peak, dur) {
      var src = ctx.createBufferSource(); src.buffer = noise;
      var f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; if (q) f.Q.value = q;
      var g = ctx.createGain(); env(g, t, peak, dur);
      src.connect(f); f.connect(g); g.connect(out);
      src.start(t, Math.random() * .5); src.stop(t + dur + .02);
    }
    var VOICE = [
      function kick(t) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + .12);
        env(g, t, 1, .32); o.connect(g); g.connect(out); o.start(t); o.stop(t + .35);
      },
      function snare(t) {
        burst(t, 'highpass', 1200, 0, .55, .18);
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'triangle'; o.frequency.setValueAtTime(190, t);
        env(g, t, .35, .09); o.connect(g); g.connect(out); o.start(t); o.stop(t + .12);
      },
      function hat(t) { burst(t, 'highpass', 7500, 0, .22, .05); },
      function clap(t) {
        for (var k = 0; k < 3; k++) burst(t + k * .011, 'bandpass', 1500, 1.2, .5, .02);
        burst(t + .033, 'bandpass', 1500, 1.2, .4, .16);
      }
    ];
    function hit(r) {
      insBtns[r].classList.add('is-hit');
      setTimeout(function () { insBtns[r].classList.remove('is-hit'); }, 110);
      if (soundOn && ctx) VOICE[r](ctx.currentTime + .005);
    }

    /* ---- sequencer ---- */
    var step = -1, timer = null, visible = false, paused = false;
    function show() {
      for (var a = 0; a < STEPS; a++) arrows[a].classList.toggle('is-now', a === step);
      for (var r = 0; r < INS.length; r++) for (var c = 0; c < STEPS; c++) cells[r][c].classList.toggle('is-now', c === step);
    }
    function tick() {
      step = (step + 1) % STEPS; show();
      for (var r = 0; r < INS.length; r++) if (cells[r][step].getAttribute('aria-pressed') === 'true') hit(r);
    }
    function start() { if (timer || paused || !visible || document.hidden) return; timer = setInterval(tick, MS); }
    function stop() { clearInterval(timer); timer = null; }

    root.addEventListener('click', function (e) {
      var ib = e.target.closest('.seq__ins');
      if (ib) {
        if (!soundOn) setSound(true);
        hit(+ib.dataset.r); return;
      }
      var b = e.target.closest('.seq__c'); if (!b) return;
      b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
    });

    function setSound(on) {
      if (on && !audio()) return;
      soundOn = on;
      if (on && ctx.state !== 'running') ctx.resume();
      sndBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      sndBtn.textContent = on ? 'Sound on' : 'Sound off';
      sndBtn.setAttribute('aria-label', on ? 'Turn the beat grid sound off' : 'Turn the beat grid sound on');
    }
    sndBtn.addEventListener('click', function () { setSound(!soundOn); });

    function sync() {
      playBtn.setAttribute('aria-pressed', paused ? 'true' : 'false');
      playBtn.textContent = paused ? 'Play' : 'Pause';
      playBtn.setAttribute('aria-label', paused ? 'Play the beat grid' : 'Pause the beat grid');
    }
    playBtn.addEventListener('click', function () { paused = !paused; sync(); paused ? stop() : start(); });

    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; visible ? start() : stop(); }).observe(root);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { stop(); if (ctx && ctx.state === 'running') ctx.suspend(); }
      else { if (soundOn && ctx) ctx.resume(); start(); }
    });
    sync(); show();
  })();

  /* ===================================================== THE TAP DEMO */
  (function jtag() {
    var root = $('#jtag'); if (!root || !window.Tap) return;
    var Tap = window.Tap, tap = new Tap();
    var target = new Array(49).fill(0);
    var hist = [], HIST = 48;
    var busy = null; /* timer id while a scripted run is going */

    /* ---- state diagram ---- */
    var COL = [72, 238, 404], ROW = [40, 104, 168, 232, 296, 360, 424, 488], HW = 60, HH = 17;
    var P = { TLR: [0, 0], RTI: [0, 1], SDR: [1, 1], CDR: [1, 2], SHDR: [1, 3], E1DR: [1, 4], PDR: [1, 5], E2DR: [1, 6], UDR: [1, 7],
      SIR: [2, 1], CIR: [2, 2], SHIR: [2, 3], E1IR: [2, 4], PIR: [2, 5], E2IR: [2, 6], UIR: [2, 7] };
    function route(a, bit) {
      var b = Tap.NEXT[a][bit], A = P[a], B = P[b];
      var x1 = COL[A[0]], y1 = ROW[A[1]], x2 = COL[B[0]], y2 = ROW[B[1]];
      if (a === b) {
        if (A[0] === 0) return [[x1 - HW, y1 - 6], [x1 - HW - 9, y1 - 6], [x1 - HW - 9, y1 + 6], [x1 - HW, y1 + 6]];
        return [[x1 + HW, y1 - 6], [x1 + HW + 8, y1 - 6], [x1 + HW + 8, y1 + 6], [x1 + HW, y1 + 6]];
      }
      if (a === 'SIR' && b === 'TLR') return [[x1, y1 - HH], [x1, ROW[0]], [x2 + HW, ROW[0]]];
      if (a === 'UDR' && b === 'RTI') return [[x1, y1 + HH], [x1, 528], [x2, 528], [x2, y2 + HH]];
      if (a === 'UIR' && b === 'RTI') return [[x1, y1 + HH], [x1, 548], [x2 + 14, 548], [x2 + 14, y2 + HH]];
      if (a === 'UDR' && b === 'SDR') return [[x1 - HW, y1], [x1 - HW - 26, y1], [x1 - HW - 26, y2 + 7], [x2 - HW, y2 + 7]];
      if (a === 'UIR' && b === 'SDR') return [[x1 - HW, y1], [x1 - HW - 22, y1], [x1 - HW - 22, y2 + 9], [x2 + HW, y2 + 9]];
      if (A[1] === B[1]) return [[x1 + HW, y1], [x2 - HW, y2]];
      if (A[0] === B[0] && B[1] === A[1] + 1) return [[x1, y1 + HH], [x2, y2 - HH]];
      if (A[0] === B[0] && B[1] > A[1]) return [[x1 + HW, y1 + 5], [x1 + HW + 14, y1 + 5], [x1 + HW + 14, y2 - 5], [x2 + HW, y2 - 5]];
      /* Exit2 back to Shift */
      return [[x1 - HW, y1], [x1 - HW - 14, y1], [x1 - HW - 14, y2 + 6], [x2 - HW, y2 + 6]];
    }

    var svg = $('#tap-svg');
    var defs = el('defs', {}, svg);
    [['ah', 'ma'], ['ah-on', 'ma-on']].forEach(function (m) {
      var mk = el('marker', { id: m[0], viewBox: '0 0 8 8', refX: 7.5, refY: 4, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse', markerUnits: 'userSpaceOnUse' }, defs);
      el('path', { d: 'M0 0L8 4L0 8z', 'class': m[1] }, mk);
    });
    var sty = el('style', {}, defs);
    sty.textContent = '.ma{fill:var(--line-2)}.ma-on{fill:var(--red)}';
    el('text', { x: COL[1], y: 72, 'class': 'colhead' }, svg).textContent = 'data register path';
    el('text', { x: COL[2], y: 72, 'class': 'colhead' }, svg).textContent = 'instruction path';

    var edges = {}, labels = {}, nodes = {};
    var gE = el('g', {}, svg), gN = el('g', {}, svg), gL = el('g', {}, svg);
    Object.keys(P).forEach(function (s) {
      [0, 1].forEach(function (bit) {
        var pts = route(s, bit);
        var d = 'M' + pts.map(function (p) { return p[0] + ' ' + p[1]; }).join('L');
        edges[s + bit] = el('path', { d: d, 'class': 'te', 'marker-end': 'url(#ah)' }, gE);
        var dx = pts[1][0] - pts[0][0], dy = pts[1][1] - pts[0][1], len = Math.hypot(dx, dy) || 1;
        var off = Math.min(10, len / 2);
        var lx = pts[0][0] + dx / len * off, ly = pts[0][1] + dy / len * off;
        var bg = el('rect', { x: lx - 6, y: ly - 7, width: 12, height: 14, 'class': 'tel-bg' }, gL);
        var tx = el('text', { x: lx, y: ly, 'class': 'tel' }, gL); tx.textContent = bit;
        labels[s + bit] = [bg, tx];
      });
      var A = P[s], g = el('g', { 'class': 'tn' }, gN);
      el('rect', { x: COL[A[0]] - HW, y: ROW[A[1]] - HH, width: HW * 2, height: HH * 2, rx: 2 }, g);
      el('text', { x: COL[A[0]], y: ROW[A[1]] + 1 }, g).textContent = Tap.STATES[s];
      nodes[s] = g;
    });

    /* ---- LEDs ---- */
    var grid = $('#leds'), btns = [];
    var cp = el('svg', { 'class': 'chainpath', 'aria-hidden': 'true' }, grid);
    var cpath = el('path', {}, cp);
    var rWord = $('#r-word'), rFifo = $('#r-fifo'), n0 = $('#n-tms0'), n1 = $('#n-tms1');
    for (var i = 0; i < 49; i++) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'led-b';
      b.setAttribute('aria-pressed', 'false');
      b.setAttribute('aria-label', 'Row ' + (Math.floor(i / 7) + 1) + ', column ' + (i % 7 + 1));
      b.dataset.i = i;
      grid.appendChild(b); btns.push(b);
    }
    function layoutChain() {
      var gr = grid.getBoundingClientRect();
      cp.setAttribute('viewBox', '0 0 ' + gr.width + ' ' + gr.height);
      /* seven column chains, all fed from the top */
      var d = '';
      for (var c = 0; c < 7; c++) {
        var t = btns[c].getBoundingClientRect(), b = btns[42 + c].getBoundingClientRect();
        var x = (t.left - gr.left + t.width / 2).toFixed(1);
        d += 'M' + x + ' ' + (t.top - gr.top - 12).toFixed(1) + 'V' + (b.top - gr.top + b.height / 2).toFixed(1);
      }
      cpath.setAttribute('d', d);
    }
    grid.addEventListener('click', function (e) {
      var b = e.target.closest('.led-b'); if (!b) return;
      var i = +b.dataset.i; target[i] ^= 1;
      b.setAttribute('aria-pressed', target[i] ? 'true' : 'false');
      $$('.presets button').forEach(function (p) { p.setAttribute('aria-pressed', 'false'); });
    });

    var PRESETS = {
      A: ['..###..', '.#...#.', '#.....#', '#######', '#.....#', '#.....#', '#.....#'],
      W: ['#.....#', '#.....#', '#.....#', '#..#..#', '#.#.#.#', '##...##', '#.....#'],
      chip: ['#.#.#.#', '.......', '#.###.#', '..#.#..', '#.###.#', '.......', '#.#.#.#'],
      wave: ['.......', '###.###', '..#.#..', '..#.#..', '..#.#..', '..###..', '.......'],
      none: ['.......', '.......', '.......', '.......', '.......', '.......', '.......']
    };
    function setTarget(name) {
      var rows = PRESETS[name];
      for (var i = 0; i < 49; i++) {
        target[i] = rows[Math.floor(i / 7)][i % 7] === '#' ? 1 : 0;
        btns[i].setAttribute('aria-pressed', target[i] ? 'true' : 'false');
      }
      $$('.presets button').forEach(function (p) { p.setAttribute('aria-pressed', p.dataset.preset === name ? 'true' : 'false'); });
    }
    $$('.presets button').forEach(function (p) { p.addEventListener('click', function () { setTarget(p.dataset.preset); }); });
    setTarget('A');

    /* ---- panel ---- */
    var rState = $('#r-state'), rIr = $('#r-ir'), rDr = $('#r-dr'), rN = $('#r-n'), say = $('#say');
    var tdiBtn = $('#b-tdi'), tdiOut = $('#tdi-v'), tdi = 0;
    var manual = [$('#b-tms0'), $('#b-tms1'), tdiBtn];
    var IRS = { SIR: 1, CIR: 1, SHIR: 1, E1IR: 1, PIR: 1, E2IR: 1, UIR: 1 };
    function bin(v) { return ('0000' + v.toString(2)).slice(-4); }

    var MSG = {
      TLR: 'Test-Logic-Reset. The instruction is BYPASS. The LEDs keep what they hold.',
      RTI: 'Run-Test/Idle. Nothing is scanning. TMS 1 heads for a scan.',
      SDR: 'Select-DR. TMS 0 starts a data scan. TMS 1 goes to the instruction path.',
      CDR: 'Capture-DR. The selected data register captures on the next pulse.',
      SHDR_word: 'Shift-DR into the word deserializer. Every 7th bit completes a word, which goes into the async FIFO.',
      SHDR_bypass: 'Shift-DR through the 1-bit bypass register. TDO is TDI, one pulse late.',
      E1DR: 'Exit1-DR. TMS 1 to update, TMS 0 to pause.',
      PDR: 'Pause-DR. The shift is held. TMS 1 to leave.',
      E2DR: 'Exit2-DR. TMS 0 goes back to shifting, TMS 1 to update.',
      UDR: 'Update-DR. Words went to the FIFO as they completed, so there is nothing left to latch.',
      SIR: 'Select-IR. TMS 0 starts an instruction scan. TMS 1 returns to reset.',
      CIR: 'Capture-IR. The IR shift register captures 0001 on the next pulse.',
      SHIR: 'Shift-IR. Shift in 0010, LSB first, to select PROGRAM.',
      E1IR: 'Exit1-IR. TMS 1 to update, TMS 0 to pause.',
      PIR: 'Pause-IR. The shift is held. TMS 1 to leave.',
      E2IR: 'Exit2-IR. TMS 0 goes back to shifting, TMS 1 to update.',
      UIR: 'Update-IR. The new instruction takes effect.'
    };
    function stateMsg() {
      var s = tap.state;
      if (s === 'SHDR') return MSG['SHDR_' + tap.drSelected()];
      if (s === 'UIR') return 'Update-IR. The instruction is now ' + bin(tap.ir) + ', ' + Tap.irName(tap.ir) + '.';
      return MSG[s];
    }

    function render(headK) {
      var s = tap.state;
      $$('.tn.is-on', svg).forEach(function (n) { n.classList.remove('is-on'); });
      nodes[s].classList.add('is-on');
      Object.keys(edges).forEach(function (k) {
        var on = k === s + '0' || k === s + '1';
        edges[k].classList.toggle('is-on', on);
        edges[k].setAttribute('marker-end', on ? 'url(#ah-on)' : 'url(#ah)');
        labels[k][0].classList.toggle('is-on', on); labels[k][1].classList.toggle('is-on', on);
      });
      /* raise active edges above the rest */
      gE.appendChild(edges[s + '0']); gE.appendChild(edges[s + '1']);

      for (var k = 0; k < 49; k++) {
        btns[k].classList.toggle('is-lit', !!tap.grid[k]);
        btns[k].classList.toggle('is-head', !!headK && k < 7);
      }
      rState.textContent = Tap.STATES[s];
      n0.textContent = '\u2192 ' + Tap.STATES[Tap.NEXT[s][0]];
      n1.textContent = '\u2192 ' + Tap.STATES[Tap.NEXT[s][1]];
      rIr.textContent = (s === 'SHIR' || s === 'E1IR' || s === 'PIR' || s === 'E2IR')
        ? bin(tap.ir) + ' ' + Tap.irName(tap.ir) + ' (shifting ' + bin(tap.irShift) + ')'
        : bin(tap.ir) + ' ' + Tap.irName(tap.ir);
      rDr.textContent = IRS[s] ? 'Instruction register, 4 bits' : (tap.drSelected() === 'word' ? 'Word, 7 bits' : 'Bypass, 1 bit');
      var wb = '';
      for (var j = 0; j < 7; j++) wb += j < tap.count ? ((tap.word >> (7 - tap.count + j)) & 1) : '\u00b7';
      rWord.textContent = tap.drSelected() === 'word' ? wb + ' ' + tap.count + '/7' : 'not selected';
      var fs = '';
      for (var q = 0; q < Tap.FIFO_DEPTH; q++) fs += q < tap.fifo.length ? '\u25a0' : '\u25a1';
      rFifo.textContent = fs + ' ' + tap.fifo.length + '/' + Tap.FIFO_DEPTH + (tap.overflow ? ', ' + tap.overflow + ' dropped' : '');
      rN.textContent = tap.pulses;
      drawWave();
    }

    function pulse(tms, tdiBit, phase) {
      var out = tap.step(tms, tdiBit);
      hist.push({ tms: tms, tdi: tdiBit, tdo: out, gclk: tap.gclk, ph: phase || (out !== null ? 'sh' : '') });
      if (hist.length > HIST) hist.shift();
      render(tap.gclk);
    }

    /* ---- waveform ---- */
    var wsvg = $('#wave');
    function drawWave() {
      var w = wsvg.clientWidth || 600, h = 186;
      wsvg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
      wsvg.textContent = '';
      var L = 40, cw = (w - L) / HIST, rows = [['TCK', 'tck'], ['TMS', 'tms'], ['TDI', 'tdi'], ['TDO', 'tdo'], ['GCLK', 'gclk']];
      var off = HIST - hist.length;
      for (var p = 0; p < hist.length; p++) {
        if (hist[p].tdo !== null) el('rect', { x: L + (off + p) * cw, y: 0, width: cw, height: h, 'class': 'wv-ph' }, wsvg);
      }
      rows.forEach(function (r, ri) {
        var yc = 18 + ri * 37, hi = yc - 9, lo = yc + 9;
        el('text', { x: 0, y: yc, 'class': 'wv-l' }, wsvg).textContent = r[0];
        el('line', { x1: L, x2: w, y1: lo + 9, y2: lo + 9, 'class': 'wv-grid' }, wsvg);
        if (!hist.length) return;
        var d = '', dz = '', x0, prev = null;
        for (var i = 0; i < hist.length; i++) {
          var hx = hist[i];
          x0 = L + (off + i) * cw;
          if (r[1] === 'tck' || r[1] === 'gclk') {
            var top = r[1] === 'tck' || hx.gclk ? hi : lo;
            d += (i ? 'L' : 'M') + x0 + ' ' + lo + 'L' + (x0 + cw / 2) + ' ' + lo + 'L' + (x0 + cw / 2) + ' ' + top + 'L' + (x0 + cw) + ' ' + top + 'L' + (x0 + cw) + ' ' + lo;
          } else if (r[1] === 'tdo') {
            var v = hx.tdo;
            if (v === null) { dz += 'M' + x0 + ' ' + yc + 'L' + (x0 + cw) + ' ' + yc; prev = null; }
            else {
              var yy = v ? hi : lo;
              d += (prev === null ? 'M' + x0 + ' ' + yy : 'L' + x0 + ' ' + yy) + 'L' + (x0 + cw) + ' ' + yy;
              prev = yy;
            }
          } else {
            var y = hx[r[1]] ? hi : lo;
            d += (i ? 'L' + x0 + ' ' + y : 'M' + x0 + ' ' + y) + 'L' + (x0 + cw) + ' ' + y;
          }
        }
        if (d) el('path', { d: d, 'class': 'wv wv--' + r[1] }, wsvg);
        if (dz) el('path', { d: dz, 'class': 'wv wv--z' }, wsvg);
      });
    }

    /* ---- scripted runs ---- */
    function setBusy(on) {
      manual.forEach(function (b) { b.disabled = on; });
      $('#b-load').disabled = on;
    }
    function stopRun() { if (busy) { clearTimeout(busy); busy = null; } setBusy(false); }
    var PHASE = {
      reset: 'Five pulses with TMS high. From any state, that ends in Test-Logic-Reset.',
      toIR: 'Walking to Shift-IR: Run-Test/Idle, Select-DR, Select-IR, Capture-IR.',
      ir: 'Shifting PROGRAM (0010) into the instruction register, LSB first.',
      toDR: 'Instruction updated. Walking to Shift-DR.',
      dr: 'Shifting 49 bits as 7 words. Each finished word crosses the FIFO, then one gated prog_clk pulse shifts all 7 columns at once.',
      drain: 'Waiting for the last word to cross the FIFO.'
    };
    var DELAY = { reset: 70, idle: 80, toIR: 80, ir: 110, update: 100, toDR: 80, dr: 55, drain: 110 };
    function run(seq, done) {
      stopRun(); setBusy(true);
      var i = 0, lastPh = '';
      (function step() {
        if (i >= seq.length) { busy = null; setBusy(false); done(); return; }
        var s = seq[i++];
        if (s.phase !== lastPh && PHASE[s.phase]) { say.textContent = PHASE[s.phase]; lastPh = s.phase; }
        pulse(s.tms, s.tdi);
        busy = setTimeout(step, DELAY[s.phase] || 120);
      })();
    }

    function showLeds() {
      var r = grid.getBoundingClientRect(), navH = nav.getBoundingClientRect().bottom;
      if (r.top < navH || r.bottom > window.innerHeight) {
        window.scrollBy({ top: r.top - navH - 16, behavior: reduce.matches ? 'auto' : 'smooth' });
      }
    }
    $('#b-load').addEventListener('click', function () {
      showLeds();
      var seq = Tap.loadSequence(target), start = tap.pulses, l0 = tap.loads;
      /* a few idle pulses so the last word can cross, if it has not already */
      for (var k = 0; k < Tap.SYNC + 1; k++) seq.push({ tms: 0, tdi: 0, phase: 'drain' });
      run(seq, function () { say.textContent = 'Loaded in ' + (tap.pulses - start) + ' TCK pulses and ' + (tap.loads - l0) + ' prog_clk loads. Each load filled a whole row across all 7 columns.'; });
    });
    $('#b-reset').addEventListener('click', function () {
      var seq = []; for (var k = 0; k < 5; k++) seq.push({ tms: 1, tdi: 0, phase: 'reset' });
      run(seq, function () { say.textContent = stateMsg(); });
    });
    $('#b-clear').addEventListener('click', function () {
      stopRun(); tap.powerOn(); hist = []; render(-1);
      say.textContent = 'Powered off and on. Every flop is 0 and the TAP is in Test-Logic-Reset.';
    });
    $('#b-tms0').addEventListener('click', function () { pulse(0, tdi); say.textContent = stateMsg(); });
    $('#b-tms1').addEventListener('click', function () { pulse(1, tdi); say.textContent = stateMsg(); });
    tdiBtn.addEventListener('click', function () {
      tdi ^= 1; tdiBtn.setAttribute('aria-checked', tdi ? 'true' : 'false'); tdiOut.textContent = tdi;
    });

    var rt; addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { layoutChain(); drawWave(); }, 100); });
    if (document.fonts) document.fonts.ready.then(layoutChain);
    layoutChain(); render(-1);
  })();
})();
