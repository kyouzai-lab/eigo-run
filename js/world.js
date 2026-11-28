// 2Dの世界（横スクロール）：朝もやの山道・崖・森・障害物・主人公
// 画面は 1180×820 を基準にかく（ほかの大きさでは拡大縮小し、はみ出た分も景色をかく）。
// きょりの単位は m。1m = PX ピクセル。主人公は画面の左（RUN_X）で、景色が右から左へ流れる。

import { drawChar } from './chars.js';

const PX = 50;           // 1m のピクセル数
const RUN_X = 215;       // 主人公の足もとの x
const GROUND = 500;      // 道の表面の y
const W = 1180, H = 820;

const COL = {
  sky0: '#86c6e4', sky1: '#bfe0e8', haze: '#e4ebe3',
  mtn0: '#cdd9d8', mtn1: '#b5c8c7', mtnSnow: '#f3f5f1',
  spire: ['#b3aa9c', '#a39a8b'], spireShade: '#958c7e',
  pineFar: ['#93bba3', '#88b29a'], pineMid: ['#4f9168', '#3f8a5f', '#5aa06c'], pineMidD: '#2f6a4f',
  sand: '#d8b98c', sandD: '#c4a274', lip: '#b8955f',
  rock: ['#8b7e70', '#857869', '#7b7064', '#928575'], rockD: '#6f655b', crack: 'rgba(46,36,27,.22)',
  near: ['#2c5e45', '#356f4c'], bark: '#7a5234', barkD: '#5e3f27', wood: '#e2bd84', ring: '#b98a52',
  hoodie: '#f2b134', hoodieD: '#d9962a', pants: '#2c3e66', pantsD: '#22304f', shoe: '#fff7e8', sole: '#c9bfae',
  pack: '#2a9d8f', packD: '#1f776c', skin: '#f1c7a1', skinD: '#e3ae84', hair: '#3b2a20',
  hat: '#e23b3b', hatD: '#b92a2c', pom: '#fff7e8', ink: '#2e241b', cheek: '#f29a8a', flag: '#e23b3b',
};

// 決まった並びの乱数（同じ場所にはいつも同じ木が生える）
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const noise = (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash(i) * (1 - u) + hash(i + 1) * u; };

export class World {
  constructor(canvas) {
    this.cv = canvas;
    this.ctx = canvas.getContext('2d');
    this.s = 0;
    this.gaps = [];
    this.obstacles = [];
    this.rs = { y: 0, mode: 'run', t: 0, phase: 0 };
    this.dust = [];
    this.leaves = [];
    this.lastStep = 0;
    this.charId = 'haru';
    this.resize();
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (!w || !h) { this.K = 0; return; }   // まだ画面の大きさが決まっていない（あとで計算しなおす）
    this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr);
    this.K = Math.min(w / W, h / H);
    this.ox = (w - W * this.K) / 2; this.oy = (h - H * this.K) / 2;
    this.dpr = dpr;
    // 見えている範囲（基準の座標で）
    this.L = -this.ox / this.K; this.R = (w - this.ox) / this.K;
    this.T = -this.oy / this.K; this.B = (h - this.oy) / this.K;
  }

  // 世界の点（m）→ 画面（ウィンドウのピクセル）
  toScreen(a) {
    const x = RUN_X + (a.x - this.s) * PX, y = GROUND - a.y * PX;
    return { x: this.ox + x * this.K, y: this.oy + y * this.K };
  }

  // ---------- 障害物 ----------
  spawn(type, at) {
    let o;
    if (type === 'gap') {
      o = { type, at, start: at - 1.25, end: at + 1.25, front: at - 1.25 };
      o.post = o.start - 0.55;
      this.gaps.push(o);
    } else if (type === 'log') {
      o = { type, at, front: at - 0.55, post: at - 1.15, seed: Math.random() };
    } else {
      o = { type, at, front: at - 0.75, post: at - 1.3, seed: Math.random() };
    }
    o.anchor = { x: o.post, y: 3.7 };
    this.obstacles.push(o);
    return o;
  }
  clearObstacles() { this.obstacles = []; this.gaps = []; }

  setRunner(st) { Object.assign(this.rs, st); }

  update(dt, speed) {
    const rs = this.rs, s = this.s;
    this.obstacles = this.obstacles.filter(o => (o.end ?? o.at) > s - 8);
    this.gaps = this.gaps.filter(g => g.end > s - 8);
    // 走るリズム（速いほど足の回転も速い）
    if (rs.mode === 'run') {
      rs.phase += dt * (13 + speed * 1.3);
      // 足が地面についた瞬間に砂ぼこり
      const step = Math.floor(rs.phase / Math.PI);
      if (step !== this.lastStep) { this.lastStep = step; this.puff(RUN_X + 6, GROUND, 3); }
    } else rs.phase += dt * 6;
    rs.speed = speed;
    for (const d of this.dust) { d.t += dt; d.x += (d.vx - speed * PX) * dt; d.y += d.vy * dt; d.vy += 20 * dt; }
    this.dust = this.dust.filter(d => d.t < d.life);
    // 舞う葉っぱ（手前の層）
    if (speed > 0 && Math.random() < dt * 0.9) this.leaves.push({ x: this.R + 30, y: this.T + Math.random() * 420, r: Math.random() * 6, vy: 20 + Math.random() * 30, t: 0 });
    for (const l of this.leaves) { l.t += dt; l.x -= (speed * PX * 1.5 + 30) * dt; l.y += l.vy * dt; l.r += dt * 4; }
    this.leaves = this.leaves.filter(l => l.x > this.L - 40);
  }
  puff(x, y, n) {
    for (let i = 0; i < n; i++) this.dust.push({ x: x + Math.random() * 10 - 5, y: y - 2, vx: -30 - Math.random() * 60, vy: -30 - Math.random() * 40, t: 0, life: 0.45 + Math.random() * 0.25, r: 5 + Math.random() * 6 });
  }
  landPuff() { this.puff(RUN_X, GROUND, 8); }

  // ---------- かく ----------
  render() {
    if (!this.K || this.cv.width !== Math.round(window.innerWidth * this.dpr)) { this.resize(); if (!this.K) return; }
    const c = this.ctx, K = this.K;
    c.setTransform(this.dpr * K, 0, 0, this.dpr * K, this.dpr * this.ox, this.dpr * this.oy);
    const { L, R, T, B } = this, s = this.s;
    // 空
    const g = c.createLinearGradient(0, T, 0, 470);
    g.addColorStop(0, COL.sky0); g.addColorStop(0.55, COL.sky1); g.addColorStop(1, COL.haze);
    c.fillStyle = g; c.fillRect(L, T, R - L, B - T);
    // おひさま
    const sg = c.createRadialGradient(900, 120, 10, 900, 120, 220);
    sg.addColorStop(0, 'rgba(255,246,214,.95)'); sg.addColorStop(0.18, 'rgba(255,246,214,.55)'); sg.addColorStop(1, 'rgba(255,246,214,0)');
    c.fillStyle = sg; c.fillRect(L, T, R - L, 520);

    this.mountains(s * PX * 0.04, 300, 150, COL.mtn0, 0.0045, 1);
    this.mountains(s * PX * 0.08, 350, 130, COL.mtn1, 0.006, 7);
    this.spires(s * PX * 0.18);
    // もや
    const hz = c.createLinearGradient(0, 330, 0, 470);
    hz.addColorStop(0, 'rgba(228,235,227,0)'); hz.addColorStop(1, 'rgba(228,235,227,.85)');
    c.fillStyle = hz; c.fillRect(L, 330, R - L, 160);
    this.pines(s * PX * 0.32, 36, 470, 60, 120, COL.pineFar, null, 3);
    this.pines(s * PX * 0.56, 58, 545, 120, 230, COL.pineMid, COL.pineMidD, 5);
    this.ground();
    for (const o of this.obstacles) this.obstacle(o);
    this.runner();
    for (const d of this.dust) {
      const k = d.t / d.life;
      c.fillStyle = `rgba(230,214,186,${0.75 * (1 - k)})`;
      c.beginPath(); c.arc(d.x, d.y, d.r * (1 + k * 1.4), 0, 7); c.fill();
    }
    this.near(s * PX * 1.6);
    for (const l of this.leaves) {
      c.save(); c.translate(l.x, l.y); c.rotate(l.r);
      c.fillStyle = '#6fae6a'; c.beginPath(); c.ellipse(0, 0, 9, 4, 0, 0, 7); c.fill(); c.restore();
    }
  }

  mountains(off, base, amp, color, freq, seed) {
    const c = this.ctx, { L, R } = this;
    c.fillStyle = color; c.beginPath(); c.moveTo(L, 520);
    for (let x = L - 20; x <= R + 40; x += 40) {
      const wx = (x + off) * freq + seed * 10;
      const y = base - amp * (noise(wx) * 0.7 + noise(wx * 2.3) * 0.3);
      c.lineTo(x, y);
    }
    c.lineTo(R + 40, 520); c.closePath(); c.fill();
  }

  // 遠くの岩の塔（ローポリ風に2色の面）
  spires(off) {
    const c = this.ctx, { L, R } = this, SP = 210;
    for (let i = Math.floor((L + off) / SP) - 1; i <= Math.floor((R + off) / SP) + 1; i++) {
      const h = hash(i * 3.1);
      if (h < 0.35) continue;
      const cx = i * SP - off + hash(i) * 90, w = 120 + hash(i * 1.7) * 150, top = 150 + hash(i * 2.3) * 170;
      const pk = cx + (hash(i * 5.1) - 0.5) * w * 0.4;
      c.fillStyle = COL.spire[i & 1];
      c.beginPath(); c.moveTo(cx - w / 2, 480); c.lineTo(cx - w * 0.3, top + 60); c.lineTo(pk, top); c.lineTo(cx + w * 0.32, top + 50); c.lineTo(cx + w / 2, 480); c.fill();
      c.fillStyle = COL.spireShade;
      c.beginPath(); c.moveTo(pk, top); c.lineTo(cx + w * 0.32, top + 50); c.lineTo(cx + w / 2, 480); c.lineTo(cx + w * 0.08, 480); c.fill();
    }
  }

  pines(off, SP, base, hMin, hMax, cols, dark, seed) {
    const c = this.ctx, { L, R } = this;
    for (let i = Math.floor((L + off) / SP) - 2; i <= Math.floor((R + off) / SP) + 2; i++) {
      const r = hash(i * 1.3 + seed), x = i * SP - off + r * SP * 0.6;
      const h = hMin + hash(i * 2.9 + seed) * (hMax - hMin), w = h * 0.36;
      const col = cols[Math.floor(hash(i * 4.7 + seed) * cols.length)];
      // 3段の三角
      for (let k = 0; k < 3; k++) {
        const ty = base - h + k * h * 0.22, by = base - h * (0.42 - k * 0.2) + k * 6, ww = w * (0.55 + k * 0.28);
        c.fillStyle = col;
        c.beginPath(); c.moveTo(x, ty); c.lineTo(x + ww, by); c.lineTo(x - ww, by); c.fill();
        if (dark) { c.fillStyle = dark; c.beginPath(); c.moveTo(x, ty); c.lineTo(x + ww, by); c.lineTo(x + ww * 0.1, by); c.fill(); }
      }
    }
  }

  // 道（尾根）と崖
  ground() {
    const c = this.ctx, { L, R, B } = this, s = this.s, off = s * PX;
    const holes = this.gaps.map(g => [RUN_X + (g.start - s) * PX, RUN_X + (g.end - s) * PX]);
    const SEG = 50;
    for (let i = Math.floor((L - RUN_X + off) / SEG) - 1; i <= Math.floor((R - RUN_X + off) / SEG) + 1; i++) {
      const x0 = RUN_X + i * SEG - off, x1 = x0 + SEG;
      // 穴に重なる部分を切る
      let a = x0, b = x1;
      for (const [h0, h1] of holes) { if (x1 > h0 && x0 < h1) { if (x0 < h0) b = Math.min(b, h0); else if (x1 > h1) a = Math.max(a, h1); else { a = b; } } }
      if (b <= a) continue;
      // 崖の岩（下へ3段）
      let y = GROUND + 14;
      for (let k = 0; k < 3; k++) {
        const hh = [60 + hash(i * 1.1) * 40, 90 + hash(i * 2.2) * 50, 600][k];
        c.fillStyle = COL.rock[Math.floor(hash(i * 3.3 + k) * 4)];
        c.fillRect(a, y, b - a + 0.6, hh);
        if (hash(i * 7.7 + k) < 0.55) { c.fillStyle = COL.crack; c.fillRect(a + (b - a) * hash(i * 9.1 + k), y + 6, 3, hh * 0.7); }
        y += hh;
      }
      // 道の表面
      c.fillStyle = COL.sand; c.fillRect(a, GROUND, b - a + 0.6, 14);
      c.fillStyle = COL.lip; c.fillRect(a, GROUND + 12, b - a + 0.6, 4);
      c.fillStyle = COL.sandD; c.fillRect(a, GROUND, b - a + 0.6, 3);
      // 小石と草
      if (hash(i * 5.3) < 0.4 && b - a > 30) { c.fillStyle = COL.rockD; c.beginPath(); c.ellipse(a + 20, GROUND - 2, 7, 4, 0, 0, 7); c.fill(); }
      if (hash(i * 6.1) < 0.3 && b - a > 30) { this.tuft(a + 34, GROUND, '#6f9d55'); }
    }
    // 下へ行くほど暗く
    const dg = c.createLinearGradient(0, GROUND + 20, 0, B);
    dg.addColorStop(0, 'rgba(46,36,27,0)'); dg.addColorStop(1, 'rgba(46,36,27,.35)');
    c.fillStyle = dg; c.fillRect(L, GROUND + 16, R - L, B - GROUND);
    // 穴：のぞくと深い谷
    for (const [h0, h1] of holes) {
      // 谷底の森（道より下は濃い緑）→ 下ほど暗く
      c.fillStyle = '#3d7352'; c.fillRect(h0, GROUND + 30, h1 - h0, B - GROUND);
      for (let k = 0; k < 4; k++) {
        const tx = h0 + (h1 - h0) * (0.15 + k * 0.25);
        c.fillStyle = k & 1 ? '#2f6a4f' : '#356f4c';
        c.beginPath(); c.moveTo(tx, GROUND + 10 + hash(k + h0) * 30); c.lineTo(tx + 26, GROUND + 90); c.lineTo(tx - 26, GROUND + 90); c.fill();
      }
      const dk = c.createLinearGradient(0, GROUND, 0, B);
      dk.addColorStop(0, 'rgba(20,35,28,0)'); dk.addColorStop(0.35, 'rgba(20,35,28,.45)'); dk.addColorStop(1, 'rgba(14,24,20,.9)');
      c.fillStyle = dk; c.fillRect(h0, GROUND + 10, h1 - h0, B - GROUND);
      // 切れ目のギザギザのふち
      c.fillStyle = COL.rockD;
      for (const [x, d] of [[h0, -1], [h1, 1]]) {
        c.beginPath(); c.moveTo(x, GROUND);
        for (let yy = GROUND; yy < B; yy += 24) c.lineTo(x + d * (4 + hash(yy + x) * 10), yy + 12);
        c.lineTo(x, B); c.fill();
      }
    }
  }
  tuft(x, y, col) {
    const c = this.ctx; c.strokeStyle = col; c.lineWidth = 3; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x, y); c.lineTo(x - 5, y - 12); c.moveTo(x, y); c.lineTo(x + 1, y - 15); c.moveTo(x, y); c.lineTo(x + 7, y - 10); c.stroke();
  }

  obstacle(o) {
    const c = this.ctx, s = this.s, X = (m) => RUN_X + (m - s) * PX;
    // 看板の柱
    const px = X(o.post);
    c.fillStyle = COL.barkD; c.fillRect(px - 6, GROUND - o.anchor.y * PX, 12, o.anchor.y * PX + 4);
    c.fillStyle = COL.bark; c.fillRect(px - 6, GROUND - o.anchor.y * PX, 6, o.anchor.y * PX + 4);
    if (o.type === 'log') {
      const x = X(o.at), r = 34;
      // たおれた木を横から（切り口が見える）
      c.fillStyle = COL.barkD; c.beginPath(); c.ellipse(x + 6, GROUND - r + 2, r + 2, r, 0, 0, 7); c.fill();
      c.fillStyle = COL.bark; c.beginPath(); c.ellipse(x, GROUND - r, r, r, 0, 0, 7); c.fill();
      c.fillStyle = COL.wood; c.beginPath(); c.ellipse(x - 3, GROUND - r, r - 7, r - 7, 0, 0, 7); c.fill();
      c.strokeStyle = COL.ring; c.lineWidth = 2.5;
      for (const rr of [16, 9]) { c.beginPath(); c.arc(x - 3, GROUND - r, rr, 0, 7); c.stroke(); }
      c.fillStyle = COL.ring; c.beginPath(); c.arc(x - 3, GROUND - r, 3, 0, 7); c.fill();
      // 枝と葉
      c.strokeStyle = COL.bark; c.lineWidth = 6; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x + 16, GROUND - 52); c.lineTo(x + 30, GROUND - 78); c.stroke();
      c.fillStyle = COL.pineMid[2]; c.beginPath(); c.arc(x + 33, GROUND - 84, 11, 0, 7); c.fill();
    } else if (o.type === 'rock') {
      const x = X(o.at);
      const blob = (cx, cy, rw, rh, col, sh) => {
        c.fillStyle = col; c.beginPath();
        c.moveTo(cx - rw, cy); c.lineTo(cx - rw * 0.8, cy - rh * 0.7); c.lineTo(cx - rw * 0.2, cy - rh); c.lineTo(cx + rw * 0.55, cy - rh * 0.85); c.lineTo(cx + rw, cy - rh * 0.25); c.lineTo(cx + rw, cy); c.fill();
        c.fillStyle = sh; c.beginPath(); c.moveTo(cx + rw * 0.05, cy - rh * 0.95); c.lineTo(cx + rw * 0.55, cy - rh * 0.85); c.lineTo(cx + rw, cy - rh * 0.25); c.lineTo(cx + rw, cy); c.lineTo(cx + rw * 0.2, cy); c.fill();
      };
      blob(x + 22, GROUND + 2, 26, 44, COL.rock[3], COL.rockD);
      blob(x - 8, GROUND + 2, 36, 68, COL.rock[0], COL.rockD);
      c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.moveTo(x - 36, GROUND - 6); c.lineTo(x - 30, GROUND - 46); c.lineTo(x - 16, GROUND - 66); c.lineTo(x - 22, GROUND - 30); c.fill();
    } else {
      // 崖の手前に赤い旗
      for (const fx of [X(o.start) - 10, X(o.end) + 10]) {
        c.fillStyle = COL.barkD; c.fillRect(fx - 3, GROUND - 74, 6, 76);
        c.fillStyle = COL.flag; c.beginPath(); c.moveTo(fx + 3, GROUND - 74); c.lineTo(fx + 34, GROUND - 62); c.lineTo(fx + 3, GROUND - 50); c.fill();
      }
    }
  }

  // ---------- 主人公（キャラは js/chars.js） ----------
  runner() {
    const c = this.ctx, rs = this.rs;
    c.save();
    c.translate(RUN_X, GROUND - rs.y * PX); c.scale(1.25, 1.25);
    drawChar(c, this.charId, rs);
    c.restore();
    // 影
    if (rs.mode !== 'fall' || rs.y > -0.5) {
      const k = Math.max(0.3, 1 - Math.max(0, rs.y) / 3);
      c.fillStyle = `rgba(46,36,27,${0.22 * k})`; c.beginPath(); c.ellipse(RUN_X + 4, GROUND + 2, 26 * k, 5 * k, 0, 0, 7); c.fill();
    }
  }

  // 手前を速く流れるしげみ（画面の下）
  near(off) {
    const c = this.ctx, { L, R, B } = this, SP = 170;
    for (let i = Math.floor((L + off) / SP) - 1; i <= Math.floor((R + off) / SP) + 1; i++) {
      if (hash(i * 8.3) < 0.45) continue;
      const x = i * SP - off + hash(i) * 80, h = 50 + hash(i * 2.1) * 60;
      c.fillStyle = COL.near[i & 1];
      for (let k = -2; k <= 2; k++) { c.beginPath(); c.ellipse(x + k * 22, B - 4, 26, h - Math.abs(k) * 12, 0, Math.PI, 0); c.fill(); }
    }
  }
}
