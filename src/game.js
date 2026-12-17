(() => {
'use strict';
const N = 8;
const $ = id => document.getElementById(id);
const cv = $('c'), ctx = cv.getContext('2d');
const COLS = [['#ff6b8b','#c2305a'],['#ffa94d','#d9731a'],['#ffe066','#d4a80c'],['#69db7c','#2f9e44'],['#4dd4ff','#1b8fc0'],['#7c8cff','#4a54d6'],['#d17bff','#9340c9']];
const WALL = 8, ICE = 9;

/* ---------- parça şekilleri ---------- */
const BASES = [
  // [hücreler, seviye(1 kolay, 2 orta, 3 zor)]
  [[[0,0]],1], [[[0,0],[0,1]],1], [[[0,0],[0,1],[0,2]],1], [[[0,0],[0,1],[1,0],[1,1]],1], [[[0,0],[1,0],[1,1]],1],
  [[[0,0],[0,1],[0,2],[0,3]],2], [[[0,0],[1,0],[2,0],[2,1]],2], [[[0,1],[1,1],[2,1],[2,0]],2], [[[0,0],[0,1],[0,2],[1,1]],2],
  [[[0,1],[0,2],[1,0],[1,1]],2], [[[0,0],[0,1],[1,1],[1,2]],2], [[[0,0],[0,1],[0,2],[1,0],[1,1],[1,2]],2],
  [[[0,0],[0,1],[0,2],[0,3],[0,4]],3], [[[0,0],[0,1],[0,2],[1,0],[1,1],[1,2],[2,0],[2,1],[2,2]],3], [[[0,0],[1,0],[2,0],[2,1],[2,2]],3],
];
function norm(cells) {
  const mr = Math.min(...cells.map(c => c[0])), mc = Math.min(...cells.map(c => c[1]));
  return cells.map(([r, c]) => [r - mr, c - mc]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}
const SHAPES = [];
BASES.forEach(([cells, tier]) => {
  const seen = new Set(); let cur = cells;
  for (let k = 0; k < 4; k++) {
    cur = norm(cur.map(([r, c]) => [c, -r]));
    const key = JSON.stringify(cur);
    if (seen.has(key)) continue; seen.add(key);
    SHAPES.push({ cells: cur, tier, w: Math.max(...cur.map(c => c[1])) + 1, h: Math.max(...cur.map(c => c[0])) + 1 });
  }
});

/* ---------- durum ---------- */
let W = 0, H = 0, dpr = 1, cell = 40, bx = 0, by = 0, trayTop = 0, trayH = 0, slotW = 0, tcell = 24;
let mode = 'menu', level = null, li = 0, phase = 'play';
const grid = new Uint8Array(64), gem = new Uint8Array(64), hp = new Uint8Array(64), popT = new Float64Array(64);
let pieces = [null, null, null], fits = [false, false, false];
let score = 0, shown = 0, streak = 0, sinceClear = 0, lines = 0, gems = 0, movesUsed = 0;
let best = +localStorage.getItem('pb_best') || 0, newBest = false;
let drag = null, effects = [], parts = [], pops = [], hint = !localStorage.getItem('pb_hint');
let prog = {}; try { prog = JSON.parse(localStorage.getItem('pb_prog') || '{}'); } catch (e) {}
let soundOn = localStorage.getItem('pb_snd') !== '0', vibOn = true;
const OPEN_ALL = /[?&]ac\b/.test(location.search);

/* ---------- ses ---------- */
let ac = null;
function audioInit() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (ac && ac.state === 'suspended') ac.resume(); }
function tone(f, d, type = 'sine', v = 0.12, delay = 0) {
  if (!soundOn || !ac) return;
  const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d + 0.02);
}
const vib = ms => { if (vibOn && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) {} };
const sfxPlace = () => { tone(330 + Math.random() * 40, 0.09, 'triangle', 0.14); vib(8); };
const sfxClear = n => { for (let i = 0; i < Math.min(2 + n, 7); i++) tone(520 * Math.pow(2, i / 6), 0.16, 'sine', 0.13, i * 0.055); vib([20, 30, 20]); };
const sfxWin = () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.28, 'triangle', 0.15, i * 0.11));
const sfxLose = () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'sawtooth', 0.08, i * 0.13));

/* ---------- yardımcılar ---------- */
const rand = n => Math.floor(Math.random() * n);
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
const themeOf = () => TEMALAR[(level && level.tema) || 'gece'] || TEMALAR.gece;
function applyTheme() { const t = themeOf(); document.body.style.background = `linear-gradient(${t.bg[0]},${t.bg[1]})`; }

function layout() {
  dpr = Math.min(window.devicePixelRatio || 1, 3); W = innerWidth; H = innerHeight;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  const topH = $('top').getBoundingClientRect().bottom + 6;
  const availH = H - topH - 10;
  cell = Math.floor(Math.min((W - 28) / N, availH * 0.64 / N));
  bx = Math.round((W - cell * N) / 2); by = Math.round(topH + 8);
  trayTop = by + cell * N + 14; trayH = Math.max(60, H - trayTop - 26);
  slotW = W / 3; tcell = Math.max(10, Math.min(cell * 0.74, (slotW - 14) / 5, trayH / 3.4));
}

/* ---------- tahta ---------- */
function loadMap(m) {
  grid.fill(0); gem.fill(0); hp.fill(0); popT.fill(0);
  if (!m) return;
  for (let r = 0; r < N; r++) {
    const row = String(m[r] || '').padEnd(N, '.');
    for (let c = 0; c < N; c++) {
      const ch = row[c], i = r * N + c;
      if (ch === '#') grid[i] = WALL;
      else if (ch === 'i') { grid[i] = ICE; hp[i] = 2; }
      else if (/[a-gA-G]/.test(ch)) { grid[i] = ch.toLowerCase().charCodeAt(0) - 96; if (ch < 'a') gem[i] = 1; }
    }
  }
}
const canPlace = (p, r, c) => p.cells.every(([dr, dc]) => { const rr_ = r + dr, cc = c + dc; return rr_ >= 0 && rr_ < N && cc >= 0 && cc < N && grid[rr_ * N + cc] === 0; });
function canFitAnywhere(p) { for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (canPlace(p, r, c)) return true; return false; }
function fullLines(g) {
  const rows = [], cols = [];
  for (let r = 0; r < N; r++) { let ok = true; for (let c = 0; c < N; c++) { const v = g[r * N + c]; if (v === 0 || v === WALL) { ok = false; break; } } if (ok) rows.push(r); }
  for (let c = 0; c < N; c++) { let ok = true; for (let r = 0; r < N; r++) { const v = g[r * N + c]; if (v === 0 || v === WALL) { ok = false; break; } } if (ok) cols.push(c); }
  return { rows, cols };
}

/* ---------- parça üretimi ---------- */
function shapeSet() {
  let s = level ? level.sekiller : 'normal';
  if (!level) s = score > 600 ? 'zor' : 'normal';
  const max = s === 'kolay' ? 1 : s === 'normal' ? 2 : 3;
  return SHAPES.filter(x => x.tier <= max).map(x => ({ x, wt: s === 'zor' ? (x.tier === 1 ? 0.5 : x.tier === 3 ? 1.5 : 1) : 1 }));
}
function newPiece(set, ncol) {
  const total = set.reduce((a, b) => a + b.wt, 0); let t = Math.random() * total, pick = set[0].x;
  for (const s of set) { t -= s.wt; if (t <= 0) { pick = s.x; break; } }
  return { cells: pick.cells, w: pick.w, h: pick.h, ci: 1 + rand(ncol) };
}
function refill() {
  const set = shapeSet(), ncol = Math.max(1, Math.min(7, (level && level.renk) || 6));
  let ps;
  for (let k = 0; k < 40; k++) { ps = [newPiece(set, ncol), newPiece(set, ncol), newPiece(set, ncol)]; if (ps.some(canFitAnywhere)) break; }
  pieces = ps; updateFits();
}
const updateFits = () => { fits = pieces.map(p => !!p && canFitAnywhere(p)); };

/* ---------- oyun akışı ---------- */
function hud() {
  $('sc').textContent = Math.round(shown); $('bt').textContent = mode === 'level' ? (prog.best ? prog.best : 0) : best;
  if (mode === 'level') {
    const g = level.hedef, cur = g.tur === 'puan' ? score : g.tur === 'satir' ? lines : gems;
    const unit = g.tur === 'puan' ? 'puan' : g.tur === 'satir' ? 'satır' : 'elmas';
    $('gn').textContent = (li + 1) + '. ' + level.ad;
    $('gb').style.width = Math.min(100, cur / g.deger * 100) + '%';
    $('gt').textContent = Math.min(cur, g.deger) + '/' + g.deger + ' ' + unit + (level.hamle ? '  ·  ' + Math.max(0, level.hamle - movesUsed) + ' hamle' : '');
  } else { $('gn').textContent = 'Sonsuz mod'; $('gb').style.width = '0'; $('gt').textContent = ''; }
}
function show(id) { ['menu', 'lv', 'res'].forEach(k => $(k).classList.toggle('show', k === id)); }
function resetCounters() { score = shown = streak = sinceClear = lines = gems = movesUsed = 0; effects = []; parts = []; pops = []; drag = null; phase = 'play'; newBest = false; }

function startLevel(i) {
  mode = 'level'; li = i; level = LEVELS[i]; resetCounters(); loadMap(level.harita); applyTheme(); layout(); refill(); show(null); hud();
  $('bt').parentElement.style.visibility = 'hidden';
}
function startEndless(resume) {
  mode = 'endless'; level = null; resetCounters(); loadMap(null); applyTheme(); layout();
  let ok = false;
  if (resume) { try { const s = JSON.parse(localStorage.getItem('pb_end')); if (s) { s.g.forEach((v, i) => grid[i] = v); pieces = s.p.map(p => p && { cells: p.c, ci: p.ci, w: Math.max(...p.c.map(x => x[1])) + 1, h: Math.max(...p.c.map(x => x[0])) + 1 }); score = shown = s.s; streak = s.st; sinceClear = s.sc; updateFits(); ok = pieces.some(Boolean) && fits.some(Boolean); } } catch (e) {} }
  if (!ok) { grid.fill(0); score = shown = 0; refill(); }
  show(null); hud(); $('bt').parentElement.style.visibility = 'visible';
}
function saveEndless() {
  if (mode !== 'endless') return;
  if (phase !== 'play') { localStorage.removeItem('pb_end'); return; }
  localStorage.setItem('pb_end', JSON.stringify({ g: Array.from(grid), p: pieces.map(p => p && { c: p.cells, ci: p.ci }), s: score, st: streak, sc: sinceClear }));
}
function restart() { mode === 'level' ? startLevel(li) : (localStorage.removeItem('pb_end'), startEndless(false)); }

function place(i, r, c, now) {
  const p = pieces[i]; let pts = p.cells.length;
  p.cells.forEach(([dr, dc]) => { const k = (r + dr) * N + c + dc; grid[k] = p.ci; gem[k] = 0; hp[k] = 0; popT[k] = now; });
  pieces[i] = null; movesUsed++; hint = false; localStorage.setItem('pb_hint', '1');
  const { rows, cols } = fullLines(grid), n = rows.length + cols.length;
  const clr = new Set();
  rows.forEach(rw => { for (let k = 0; k < N; k++) clr.add(rw * N + k); });
  cols.forEach(cl => { for (let k = 0; k < N; k++) clr.add(k * N + cl); });
  if (n) {
    streak++; sinceClear = 0; lines += n;
    const bonus = n * (n + 1) / 2 * 10 * streak; pts += bonus;
    let gainedGems = 0;
    clr.forEach(k => {
      const cx = bx + (k % N) * cell + cell / 2, cy = by + Math.floor(k / N) * cell + cell / 2;
      if (grid[k] === ICE && hp[k] > 1) { hp[k]--; for (let q = 0; q < 5; q++) parts.push(mkPart(cx, cy, '#cfeeff')); return; }
      if (gem[k]) { gems++; gainedGems++; pops.push({ t: now, txt: '💎', x: cx, y: cy, size: cell * 0.9, col: '#fff' }); }
      effects.push({ x: bx + (k % N) * cell, y: by + Math.floor(k / N) * cell, v: grid[k], t: now });
      for (let q = 0; q < 4; q++) parts.push(mkPart(cx, cy, COLS[(grid[k] >= 1 && grid[k] <= 7 ? grid[k] : 5) - 1][0]));
      grid[k] = 0; gem[k] = 0; hp[k] = 0;
    });
    const label = streak >= 2 ? 'KOMBO ×' + streak : ['', '', 'HARİKA!', 'MUHTEŞEM!', 'İNANILMAZ!', 'EFSANE!'][Math.min(n, 5)];
    if (label) pops.push({ t: now, txt: label, x: W / 2, y: by + cell * 3, size: cell * 0.8, col: '#ffe066' });
    pops.push({ t: now, txt: '+' + (pts), x: W / 2, y: by + cell * 4.3, size: cell * 0.6, col: '#fff' });
    sfxClear(n + (streak > 1 ? 1 : 0));
  } else { sinceClear++; if (sinceClear >= 3) streak = 0; sfxPlace(); }
  score += pts;
  if (grid.every((v, k) => v === 0 || v === WALL) && grid.some(v => v === WALL) === false && n) { score += 100; pops.push({ t: now, txt: 'TEMİZ TAHTA +100', x: W / 2, y: by + cell * 2, size: cell * 0.7, col: '#8affc1' }); }
  if (pieces.every(x => !x)) refill(); else updateFits();
  hud(); saveEndless();
  // bitiş kontrolleri
  if (mode === 'level') {
    const g = level.hedef, cur = g.tur === 'puan' ? score : g.tur === 'satir' ? lines : gems;
    if (cur >= g.deger) { phase = 'end'; setTimeout(winLevel, 750); return; }
    if (level.hamle && movesUsed >= level.hamle) { phase = 'end'; setTimeout(() => loseLevel('Hamlen bitti!'), 700); return; }
  }
  if (!fits.some(Boolean)) { phase = 'end'; setTimeout(() => mode === 'level' ? loseLevel('Yer kalmadı!') : endGame(), 700); }
}
function mkPart(x, y, col) { const a = Math.random() * 6.283, s = 60 + Math.random() * 190; return { x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 90, life: 0.55 + Math.random() * 0.35, age: 0, col, sz: cell * (0.1 + Math.random() * 0.12) }; }

function starsFor() {
  if (level.hamle) { const f = (level.hamle - movesUsed) / level.hamle; return f >= 0.4 ? 3 : f >= 0.15 ? 2 : 1; }
  if (level.yildiz) return movesUsed <= level.yildiz ? 3 : movesUsed <= level.yildiz * 1.5 ? 2 : 1;
  return 3;
}
const starHtml = n => [0, 1, 2].map(k => k < n ? '★' : '<span class="off">★</span>').join('');
function winLevel() {
  const st = starsFor(); sfxWin();
  const old = (prog.stars && prog.stars[li]) || 0;
  prog.stars = prog.stars || []; prog.stars[li] = Math.max(old, st); localStorage.setItem('pb_prog', JSON.stringify(prog));
  $('rT').textContent = 'Bölüm tamam! 🎉'; $('rS').innerHTML = starHtml(st); $('rS').style.display = '';
  $('rP').textContent = (li + 1) + '. ' + level.ad + ' · ' + score + ' puan · ' + movesUsed + ' hamle';
  const last = li >= LEVELS.length - 1;
  setBtn('rA', last ? 'Tüm bölümler bitti!' : 'Sonraki bölüm', () => last ? openLevels() : startLevel(li + 1));
  setBtn('rB', 'Tekrar oyna', () => startLevel(li)); setBtn('rC', 'Bölümler', openLevels);
  show('res');
}
function loseLevel(why) {
  sfxLose(); $('rT').textContent = why; $('rS').style.display = 'none';
  $('rP').textContent = (li + 1) + '. ' + level.ad + ' · hedefe ulaşamadın. Bir daha dene!';
  setBtn('rA', 'Tekrar dene', () => startLevel(li)); setBtn('rB', 'Bölümler', openLevels); setBtn('rC', 'Ana menü', openMenu);
  show('res');
}
function endGame() {
  if (score > best) { best = score; newBest = true; localStorage.setItem('pb_best', best); }
  localStorage.removeItem('pb_end'); hud(); sfxLose();
  $('rT').textContent = 'Oyun bitti'; $('rS').style.display = 'none';
  $('rP').innerHTML = 'Skor: <b>' + score + '</b>' + (newBest ? '<br>🏆 Yeni rekor!' : '<br>Rekor: ' + best);
  setBtn('rA', 'Tekrar oyna', () => startEndless(false)); setBtn('rB', 'Ana menü', openMenu); $('rC').style.display = 'none';
  show('res');
}
function setBtn(id, txt, fn) { const b = $(id); b.style.display = ''; b.textContent = txt; b.onclick = fn; }

function openMenu() { mode = 'menu'; level = null; applyTheme(); show('menu'); const has = !!localStorage.getItem('pb_end'); $('mEn').textContent = has ? 'Sonsuz Mod (devam)' : 'Sonsuz Mod'; }
function openLevels() {
  mode = 'menu'; const g = $('lg'); g.innerHTML = '';
  LEVELS.forEach((lv, i) => {
    const open = OPEN_ALL || i === 0 || ((prog.stars || [])[i - 1] > 0), st = (prog.stars || [])[i] || 0;
    const b = document.createElement('button'); b.className = 'lb'; b.disabled = !open;
    b.innerHTML = open ? (i + 1) + '<small>' + (st ? '★'.repeat(st) + '☆'.repeat(3 - st) : '☆☆☆') + '</small>' : '🔒';
    b.onclick = () => { audioInit(); startLevel(i); };
    g.appendChild(b);
  });
  show('lv');
}

/* ---------- çizim ---------- */
function block(x, y, s, ci, a = 1) {
  const [l, d] = COLS[ci - 1], r = s * 0.2;
  ctx.globalAlpha = a;
  const g = ctx.createLinearGradient(x, y, x, y + s); g.addColorStop(0, l); g.addColorStop(1, d);
  ctx.fillStyle = g; rr(x + 1, y + 1, s - 2, s - 2, r); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.3)'; rr(x + s * 0.13, y + s * 0.1, s * 0.74, s * 0.26, r * 0.7); ctx.fill();
  ctx.globalAlpha = 1;
}
function special(x, y, s, v, k, a = 1) {
  ctx.globalAlpha = a; const r = s * 0.2;
  if (v === WALL) {
    ctx.fillStyle = '#4a4f66'; rr(x + 1, y + 1, s - 2, s - 2, r); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1.5; ctx.beginPath();
    ctx.moveTo(x + 3, y + s / 2); ctx.lineTo(x + s - 3, y + s / 2); ctx.moveTo(x + s / 2, y + 3); ctx.lineTo(x + s / 2, y + s / 2); ctx.moveTo(x + s * 0.25, y + s / 2); ctx.lineTo(x + s * 0.25, y + s - 3); ctx.moveTo(x + s * 0.75, y + s / 2); ctx.lineTo(x + s * 0.75, y + s - 3); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.14)'; rr(x + s * 0.13, y + s * 0.08, s * 0.74, s * 0.18, r * 0.6); ctx.fill();
  } else if (v === ICE) {
    const g = ctx.createLinearGradient(x, y, x + s, y + s); g.addColorStop(0, '#d9f4ff'); g.addColorStop(1, '#6db8e8');
    ctx.fillStyle = g; rr(x + 1, y + 1, s - 2, s - 2, r); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.55)'; rr(x + s * 0.13, y + s * 0.1, s * 0.5, s * 0.2, r * 0.6); ctx.fill();
    if (hp[k] === 1) { ctx.strokeStyle = 'rgba(20,70,120,.75)'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(x + s * 0.2, y + s * 0.15); ctx.lineTo(x + s * 0.5, y + s * 0.5); ctx.lineTo(x + s * 0.4, y + s * 0.85); ctx.moveTo(x + s * 0.5, y + s * 0.5); ctx.lineTo(x + s * 0.85, y + s * 0.7); ctx.stroke(); }
  }
  ctx.globalAlpha = 1;
}
function gemIcon(x, y, s) {
  const cx = x + s / 2, cy = y + s / 2, q = s * 0.3;
  ctx.fillStyle = '#fff'; ctx.shadowColor = '#fff'; ctx.shadowBlur = 8;
  ctx.beginPath(); ctx.moveTo(cx, cy - q); ctx.lineTo(cx + q, cy); ctx.lineTo(cx, cy + q); ctx.lineTo(cx - q, cy); ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(120,200,255,.8)'; ctx.beginPath(); ctx.moveTo(cx, cy - q); ctx.lineTo(cx + q, cy); ctx.lineTo(cx, cy); ctx.closePath(); ctx.fill();
}
function drawPiece(p, ox, oy, s, a = 1) { p.cells.forEach(([r, c]) => block(ox + c * s, oy + r * s, s, p.ci, a)); }
const trayC = i => ({ x: slotW * (i + 0.5), y: trayTop + trayH / 2 });

function dragState() {
  if (!drag) return null;
  const p = pieces[drag.i], lift = cell * 1.9 + p.h * cell / 2;
  const tlx = drag.px - p.w * cell / 2, tly = drag.py - lift - p.h * cell / 2;
  const gc = Math.round((tlx - bx) / cell), gr = Math.round((tly - by) / cell);
  return { p, lift, gr, gc, ok: canPlace(p, gr, gc) };
}

let last = performance.now();
function render(now) {
  requestAnimationFrame(render);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (Math.abs(score - shown) > 0.4) { shown += (score - shown) * Math.min(1, dt * 9); if (Math.abs(score - shown) < 0.6) shown = score; $('sc').textContent = Math.round(shown); }
  if (mode === 'menu') return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
  const th = themeOf();
  ctx.fillStyle = th.panel; rr(bx - 8, by - 8, cell * N + 16, cell * N + 16, 18); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.055)';
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { rr(bx + c * cell + 1.5, by + r * cell + 1.5, cell - 3, cell - 3, cell * 0.18); ctx.fill(); }
  const ds = dragState();
  if (ds && ds.ok) {
    const tmp = Uint8Array.from(grid); ds.p.cells.forEach(([dr, dc]) => tmp[(ds.gr + dr) * N + ds.gc + dc] = ds.p.ci);
    const fl = fullLines(tmp); ctx.fillStyle = 'rgba(255,255,255,.17)';
    fl.rows.forEach(r => { rr(bx, by + r * cell, cell * N, cell, cell * 0.2); ctx.fill(); });
    fl.cols.forEach(c => { rr(bx + c * cell, by, cell, cell * N, cell * 0.2); ctx.fill(); });
  }
  // yerleşik bloklar
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const k = r * N + c, v = grid[k]; if (!v) continue;
    const t = (now - popT[k]) / 200, sc = t < 1 ? 1 + 0.16 * Math.sin(t * Math.PI) : 1, s = cell * sc, off = (cell - s) / 2;
    const x = bx + c * cell + off, y = by + r * cell + off;
    if (v <= 7) block(x, y, s, v); else special(x, y, s, v, k);
    if (gem[k]) gemIcon(x, y, s);
  }
  if (ds && ds.ok) ds.p.cells.forEach(([dr, dc]) => block(bx + (ds.gc + dc) * cell, by + (ds.gr + dr) * cell, cell, ds.p.ci, 0.42));
  // temizlenen bloklar
  effects = effects.filter(e => now - e.t < 380);
  effects.forEach(e => { const t = (now - e.t) / 380, s = cell * (1 + 0.25 * t) * (1 - t * 0.6), off = (cell - s) / 2, a = 1 - t; if (e.v >= 1 && e.v <= 7) block(e.x + off, e.y + off, s, e.v, a); else special(e.x + off, e.y + off, s, e.v, 0, a); });
  // parçacıklar
  parts = parts.filter(p => p.age < p.life);
  parts.forEach(p => { p.age += dt; p.vy += 520 * dt; p.x += p.vx * dt; p.y += p.vy * dt; ctx.globalAlpha = Math.max(0, 1 - p.age / p.life); ctx.fillStyle = p.col; ctx.fillRect(p.x - p.sz / 2, p.y - p.sz / 2, p.sz, p.sz); });
  ctx.globalAlpha = 1;
  // tepsi
  for (let i = 0; i < 3; i++) {
    const p = pieces[i]; if (!p) continue;
    const tc = trayC(i);
    if (drag && drag.i === i) { ctx.fillStyle = 'rgba(255,255,255,.05)'; rr(tc.x - slotW * 0.42, tc.y - trayH * 0.42, slotW * 0.84, trayH * 0.84, 16); ctx.fill(); continue; }
    drawPiece(p, tc.x - p.w * tcell / 2, tc.y - p.h * tcell / 2, tcell, fits[i] ? 1 : 0.3);
  }
  if (hint && !drag && mode !== 'menu' && phase === 'play') { ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.font = '700 ' + Math.round(cell * 0.4) + 'px system-ui'; ctx.textAlign = 'center'; ctx.fillText('Parçayı tahtaya sürükle', W / 2, trayTop - 2); }
  // sürüklenen parça
  if (drag) {
    drag.s = Math.min(1, drag.s + dt * 8); const e = 1 - Math.pow(1 - drag.s, 3), p = pieces[drag.i], tc = trayC(drag.i);
    const lx = drag.px, ly = drag.py - (cell * 1.9 + p.h * cell / 2), cx = tc.x + (lx - tc.x) * e, cy = tc.y + (ly - tc.y) * e, s = tcell + (cell - tcell) * e;
    ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 8;
    drawPiece(p, cx - p.w * s / 2, cy - p.h * s / 2, s); ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  }
  // yazılar
  pops = pops.filter(o => now - o.t < 1000);
  pops.forEach(o => { const t = (now - o.t) / 1000, a = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3, sc = t < 0.15 ? 0.6 + t / 0.15 * 0.5 : 1.1 - Math.min(0.1, (t - 0.15)), y = o.y - t * cell * 1.2;
    ctx.save(); ctx.globalAlpha = a; ctx.translate(o.x, y); ctx.scale(sc, sc); ctx.font = '800 ' + Math.round(o.size) + 'px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(20,10,50,.7)'; ctx.strokeText(o.txt, 0, 0); ctx.fillStyle = o.col; ctx.fillText(o.txt, 0, 0); ctx.restore(); });
}

/* ---------- girdi ---------- */
cv.addEventListener('pointerdown', e => {
  if (mode === 'menu' || phase !== 'play') return; audioInit();
  const x = e.clientX, y = e.clientY; if (y < trayTop - 12) return;
  const i = Math.min(2, Math.max(0, Math.floor(x / slotW))); if (!pieces[i]) return;
  drag = { i, px: x, py: y, s: 0 }; try { cv.setPointerCapture(e.pointerId); } catch (er) {} e.preventDefault();
});
cv.addEventListener('pointermove', e => { if (drag) { drag.px = e.clientX; drag.py = e.clientY; e.preventDefault(); } });
const endDrag = e => {
  if (!drag) return;
  drag.px = e.clientX; drag.py = e.clientY; const ds = dragState();
  const i = drag.i; drag = null;
  if (ds && ds.ok && phase === 'play') place(i, ds.gr, ds.gc, performance.now());
};
cv.addEventListener('pointerup', endDrag);
cv.addEventListener('pointercancel', () => { drag = null; });
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('resize', layout);
addEventListener('orientationchange', () => setTimeout(layout, 200));
document.addEventListener('visibilitychange', () => { if (document.hidden) saveEndless(); });

$('mLv').onclick = () => { audioInit(); openLevels(); };
$('mEn').onclick = () => { audioInit(); startEndless(true); };
$('lBack').onclick = openMenu;
$('bm').onclick = () => { saveEndless(); openMenu(); };
let rt = 0;
$('br').onclick = () => {
  if (rt) { clearTimeout(rt); rt = 0; $('br').textContent = '↻'; restart(); return; }
  $('br').textContent = '?'; rt = setTimeout(() => { rt = 0; $('br').textContent = '↻'; }, 1800);
};
const sndBtn = () => { $('bs').textContent = soundOn ? '🔊' : '🔇'; };
$('bs').onclick = () => { soundOn = !soundOn; localStorage.setItem('pb_snd', soundOn ? '1' : '0'); sndBtn(); audioInit(); tone(660, 0.1); };
sndBtn();

// Android geri tuşu (APK): menüdeyken çık, oyundayken menüye dön
window.naBack = () => {
  if ($('res').classList.contains('show') || $('lv').classList.contains('show')) { openMenu(); return true; }
  if (mode !== 'menu') { saveEndless(); openMenu(); return true; }
  return false;
};
const inApp = /; wv\)/.test(navigator.userAgent) || !!window.Capacitor;
if (!inApp && 'serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
layout(); openMenu(); requestAnimationFrame(render);
window.__pb = { startLevel, startEndless, place: (i, r, c) => place(i, r, c, performance.now()), state: () => ({ mode, phase, score, lines, gems, movesUsed, grid: Array.from(grid), pieces, fits, cell, bx, by, trayTop, slotW }) };
})();
