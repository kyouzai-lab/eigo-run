// キャラクター（ぜんぶオリジナル）。横から見て右向きに走る。
// drawChar(ctx, id, st) … 足もと(0,0)を原点に、高さ約120pxでかく（ゲームでは1.25倍）
// st = { mode:'run'|'jump'|'trip'|'fall'|'idle'|'wave', phase, t }

export const KINDS = [
  { id: 'human', name: 'ひと' },
  { id: 'animal', name: 'どうぶつ' },
  { id: 'robot', name: 'ロボット' },
  { id: 'magic', name: 'ふしぎ' },
];

const INK = '#2e241b';
const R = (c, x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const O = (c, x, y, rx, ry, col, rot = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); c.fill(); };
const P = (c, col, pts) => { c.fillStyle = col; c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fill(); };
const eye = (c, x, y, s = 1) => { O(c, x, y, 2.8 * s, 4 * s, INK); O(c, x + 0.9 * s, y - 1.4 * s, 1 * s, 1.2 * s, '#fff'); };
const cheek = (c, x, y, col = '#f29a8a') => O(c, x, y, 5, 3, col);

// ---------- ポーズ ----------
export function pose(st) {
  const p = st.phase || 0, t = st.t || 0;
  const q = { legA: [0, 0], knee: [0.3, 0.3], armA: [0, 0], elbow: [1.4, 1.4], lean: 0.2, bob: 0, rot: 0, dx: 0, dy: 0 };
  if (st.mode === 'run') {
    for (const [i, ph] of [[0, p], [1, p + Math.PI]]) {
      q.legA[i] = Math.sin(ph) * 0.95;
      q.knee[i] = 0.25 + Math.max(0, Math.cos(ph)) * 1.6;
      q.armA[i] = -Math.sin(ph) * 1.0;
    }
    q.bob = -Math.abs(Math.sin(p)) * 7;
  } else if (st.mode === 'jump') {
    q.legA = [0.9, -0.4]; q.knee = [1.7, 0.9]; q.armA = [-2.4, 1.0]; q.elbow = [0.4, 1.2]; q.lean = 0.1;
  } else if (st.mode === 'trip') {
    const k = Math.min(1, t * 2.4);
    q.rot = k * 1.35; q.dx = k * 26; q.dy = -Math.sin(Math.min(1, t * 1.8) * Math.PI) * 30 + k * 10;
    q.legA = [-0.6 * k, 0.3]; q.knee = [0.5, 0.9]; q.armA = [1.6 * k, 1.9 * k]; q.elbow = [0.2, 0.2];
  } else if (st.mode === 'fall') {
    q.rot = -t * 2.2; q.legA = [Math.sin(t * 22), -Math.sin(t * 22)]; q.armA = [-2.8, -2.4]; q.elbow = [0.3, 0.3];
  } else if (st.mode === 'wave') { // えらんだときの「やったー」
    q.legA = [0.05, -0.05]; q.knee = [0.1, 0.1]; q.armA = [-2.9, -0.2 + Math.sin(p * 1.5) * 0.15]; q.elbow = [0.3 + Math.sin(p * 3) * 0.4, 1.2]; q.lean = 0; q.bob = -Math.abs(Math.sin(p * 1.5)) * 6;
  } else { // idle
    q.legA = [0.08, -0.08]; q.knee = [0.15, 0.15]; q.armA = [0.15, -0.1]; q.elbow = [0.5, 0.5]; q.lean = 0.02; q.bob = Math.sin(p * 0.8) * 1.5;
  }
  return q;
}

// ---------- 手足 ----------
// a1: つけねの角度（下が0、前＝右が正）、a2: ひざ（うしろへ）・ひじ（前へ）の曲がり
function limb(c, ox, oy, a1, a2, l1, l2, w, col, end, isLeg, joint) {
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round';
  const kx = ox + Math.sin(a1) * l1, ky = oy + Math.cos(a1) * l1;
  const a3 = a1 - (isLeg ? a2 : -a2);
  const ex = kx + Math.sin(a3) * l2, ey = ky + Math.cos(a3) * l2;
  c.beginPath(); c.moveTo(ox, oy); c.lineTo(kx, ky); c.lineTo(ex, ey); c.stroke();
  if (joint) { O(c, kx, ky, w * 0.55, w * 0.55, joint); }
  c.save(); c.translate(ex, ey);
  if (isLeg) {
    c.rotate(-a3 * 0.6);
    if (end.type === 'shoe') { R(c, -6, -6, 24, 12, 6, end.col); c.fillStyle = end.col2; c.fillRect(-6, 3, 24, 3); }
    else if (end.type === 'paw') { O(c, 5, 0, 12, 7, end.col); O(c, 11, 2, 3, 2, end.col2); }
    else if (end.type === 'boot') { R(c, -7, -7, 26, 13, 3, end.col); c.fillStyle = end.col2; c.fillRect(-7, 3, 26, 3); }
    else if (end.type === 'claw') { O(c, 5, 0, 12, 7, end.col); for (const x of [10, 15]) P(c, '#fff7e8', [x, 4, x + 4, 4, x + 2, 9]); }
  } else {
    if (end.type === 'mitt') { O(c, 0, 0, w * 0.75, w * 0.75, end.col); O(c, 0, 0, w * 0.35, w * 0.35, end.col2); }
    else O(c, 0, 0, w * 0.62, w * 0.62, end.col);
  }
  c.restore();
}

// ---------- ゆれるもの（マフラー・はちまき・しっぽ） ----------
function ribbon(c, x, y, len, wave, col, w = 8) {
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x, y);
  c.quadraticCurveTo(x - len * 0.5, y - 2 + wave, x - len, y + 6 - wave); c.stroke();
}

// ================= キャラ =================
// 各キャラ：legs/arms の色、tops（からだ）、head（頭）、back（せなか）、neck（首まわり）
// p: phase（走るリズム）, sp: 速さ感（0〜1）
const HUMAN_LIMB = (pants, pantsD, sleeve, sleeveD, skin, skinD, shoe, sole) => ({
  leg: pants, legD: pantsD, arm: sleeve, armD: sleeveD,
  foot: { type: 'shoe', col: shoe, col2: sole }, hand: { col: skin }, handD: { col: skinD },
});

export const CHARS = [
  // ---------------- ひと ----------------
  {
    id: 'haru', name: 'ハル', kind: 'human', desc: 'ニット帽とマフラーの山道ランナー',
    ...HUMAN_LIMB('#2c3e66', '#22304f', '#f2b134', '#d9962a', '#f1c7a1', '#e3ae84', '#fff7e8', '#c9bfae'),
    back(c, p) { R(c, -30, -46, 20, 40, 6, '#1f776c'); R(c, -27, -44, 18, 36, 6, '#2a9d8f'); c.fillStyle = '#1f776c'; c.fillRect(-27, -38, 18, 5); },
    tops(c) { R(c, -14, -48, 30, 50, 10, '#f2b134'); c.fillStyle = '#d9962a'; c.fillRect(-14, -6, 30, 6); },
    neck(c, p) { R(c, -12, -54, 28, 10, 5, '#e23b3b'); ribbon(c, -8, -48, 32, Math.sin(p * 2) * 5, '#b92a2c', 9); },
    head(c, p) {
      O(c, 0, 0, 21, 21, '#f1c7a1');
      c.fillStyle = '#3b2a20'; c.beginPath(); c.arc(-4, -2, 21, Math.PI * 0.55, Math.PI * 1.55); c.fill();
      eye(c, 11, 1); cheek(c, 9, 10); O(c, -4, 4, 4.5, 4.5, '#e3ae84');
      c.fillStyle = '#e23b3b'; c.beginPath(); c.arc(-1, -6, 22, Math.PI * 1.02, Math.PI * 1.98); c.fill();
      R(c, -24, -10, 46, 9, 4, '#b92a2c');
      O(c, -6 - Math.sin(p) * 1.5, -30, 7, 7, '#fff7e8');
    },
  },
  {
    id: 'sora', name: 'ソラ', kind: 'human', desc: 'ポニーテールがはねる陸上部',
    ...HUMAN_LIMB('#1f3a6b', '#172b50', '#3d8fd6', '#2f74b3', '#f5d0b0', '#e8b791', '#ff6b3d', '#c4471f'),
    back(c, p) { // ポニーテール
      const sw = Math.sin(p * 2) * 0.25;
      c.save(); c.translate(-8, -84); c.rotate(-0.5 + sw);
      O(c, -18, 6, 18, 8, '#2b211c', 0.3); O(c, -30, 12, 9, 6, '#2b211c', 0.6); c.restore();
    },
    tops(c) { R(c, -14, -48, 30, 46, 10, '#3d8fd6'); c.fillStyle = '#fff'; c.fillRect(-14, -36, 30, 5); c.font = 'bold 16px Fredoka, sans-serif'; c.fillStyle = '#fff'; c.fillText('5', 2, -12); R(c, -15, -6, 32, 10, 4, '#1f3a6b'); },
    neck() {},
    head(c) {
      O(c, 0, 0, 21, 21, '#f5d0b0');
      c.fillStyle = '#2b211c'; c.beginPath(); c.arc(-3, -3, 21, Math.PI * 0.6, Math.PI * 1.6); c.fill();
      eye(c, 11, 2); cheek(c, 9, 11); O(c, -3, 4, 4.5, 4.5, '#e8b791');
      // ぼうし（つばは前）
      c.fillStyle = '#ff6b3d'; c.beginPath(); c.arc(0, -6, 21, Math.PI, Math.PI * 2); c.fill();
      R(c, 4, -9, 28, 7, 4, '#c4471f');
      O(c, 0, -27, 3.5, 3.5, '#c4471f');
    },
  },
  {
    id: 'ken', name: 'ケン', kind: 'human', desc: 'はちまきの元気なスプリンター',
    ...HUMAN_LIMB('#333a44', '#262b33', '#d9a074', '#c48a5f', '#d9a074', '#c48a5f', '#ffd23f', '#d4a90f'),
    back() {},
    tops(c) { R(c, -13, -48, 28, 46, 9, '#3fae6a'); c.fillStyle = '#2f8a52'; c.fillRect(-13, -48, 6, 46); R(c, -15, -6, 32, 10, 4, '#333a44'); },
    neck() {},
    head(c, p) {
      O(c, 0, 0, 21, 21, '#d9a074');
      // ツンツン頭
      P(c, '#1d1714', [-22, -2, -20, -16, -26, -22, -14, -22, -12, -32, -4, -24, 2, -34, 6, -22, 16, -27, 14, -14, 21, -8, 10, -12, -10, -8, -14, 4]);
      eye(c, 11, 2); cheek(c, 9, 11, '#e0826f'); O(c, -3, 4, 4.5, 4.5, '#c48a5f');
      // はちまき（うしろにたなびく）
      R(c, -22, -11, 44, 7, 3, '#e23b3b');
      ribbon(c, -20, -8, 26, Math.sin(p * 2.4) * 6, '#e23b3b', 6);
      ribbon(c, -20, -6, 20, Math.sin(p * 2.4 + 1) * 6, '#b92a2c', 5);
    },
  },
  {
    id: 'mio', name: 'ミオ', kind: 'human', desc: 'おだんご頭のメガネっ子',
    ...HUMAN_LIMB('#5b4a7a', '#47395f', '#f28cb1', '#d96f96', '#f7d7bd', '#ebbf9f', '#fff7e8', '#c9bfae'),
    back(c) { R(c, -28, -44, 16, 30, 6, '#8e6fc9'); O(c, -20, -18, 7, 7, '#ffd23f'); },
    tops(c) { R(c, -14, -48, 30, 50, 10, '#f28cb1'); c.fillStyle = '#fff7e8'; c.fillRect(-2, -44, 3, 24); P(c, '#d96f96', [-16, -2, 18, -2, 22, 10, -18, 10]); },
    neck() {},
    head(c, p) {
      const b = Math.sin(p * 2) * 1.5;
      O(c, -12, -18 + b, 9, 9, '#7a4a2c'); O(c, 8, -22 + b, 9, 9, '#7a4a2c');
      O(c, 0, 0, 21, 21, '#f7d7bd');
      c.fillStyle = '#7a4a2c'; c.beginPath(); c.arc(-2, -3, 22, Math.PI * 0.62, Math.PI * 1.95); c.fill();
      eye(c, 12, 3); cheek(c, 9, 12);
      c.strokeStyle = INK; c.lineWidth = 2.2; c.beginPath(); c.arc(12, 3, 6.5, 0, 7); c.stroke(); c.beginPath(); c.moveTo(6, 2); c.lineTo(-6, 0); c.stroke();
      O(c, -4, 5, 4.5, 4.5, '#ebbf9f');
    },
  },
  // ---------------- どうぶつ ----------------
  {
    id: 'tora', name: 'トラネコ', kind: 'animal', desc: 'しましましっぽのネコ',
    leg: '#f2a541', legD: '#d9822b', arm: '#f2a541', armD: '#d9822b',
    foot: { type: 'paw', col: '#f2a541', col2: '#f7c3b0' }, hand: { col: '#fbe3c0' }, handD: { col: '#e8c99c' },
    back(c, p) { // しっぽ（くねくね）
      c.strokeStyle = '#d9822b'; c.lineWidth = 9; c.lineCap = 'round';
      const w = Math.sin(p * 1.5) * 10;
      c.beginPath(); c.moveTo(-12, -6); c.bezierCurveTo(-34, -4, -36, -30 + w, -46, -40 + w); c.stroke();
      c.strokeStyle = '#f2a541'; c.lineWidth = 6; c.setLineDash([5, 6]); c.stroke(); c.setLineDash([]);
    },
    tops(c) { R(c, -14, -48, 30, 50, 12, '#f2a541'); O(c, 6, -20, 9, 16, '#fbe3c0'); c.fillStyle = '#d9822b'; for (const y of [-40, -30]) c.fillRect(-14, y, 8, 4); },
    neck(c, p) { P(c, '#3d8fd6', [-12, -50, 16, -50, 4, -38]); ribbon(c, -10, -48, 16, Math.sin(p * 2) * 4, '#2f74b3', 6); },
    head(c, p) {
      const e = Math.sin(p) * 0.06;
      c.save(); c.rotate(e);
      P(c, '#f2a541', [-16, -10, -10, -32, 0, -16]); P(c, '#f2a541', [2, -16, 14, -32, 18, -8]);
      P(c, '#f7c3b0', [-12, -12, -9, -25, -3, -15]); P(c, '#f7c3b0', [5, -15, 13, -26, 15, -10]);
      c.restore();
      O(c, 0, 0, 22, 19, '#f2a541');
      c.fillStyle = '#d9822b'; c.fillRect(-6, -19, 4, 8); c.fillRect(1, -19, 4, 7);
      O(c, 12, 7, 11, 8, '#fbe3c0');
      eye(c, 10, -2); O(c, 21, 5, 3, 2.4, '#e87a8a');
      c.strokeStyle = INK; c.lineWidth = 1.2; for (const d of [-2, 2]) { c.beginPath(); c.moveTo(18, 8 + d); c.lineTo(30, 6 + d * 2.5); c.stroke(); }
    },
  },
  {
    id: 'shiba', name: 'シバ', kind: 'animal', desc: 'くるんしっぽのしば犬',
    leg: '#e0954a', legD: '#c27a33', arm: '#e0954a', armD: '#c27a33',
    foot: { type: 'paw', col: '#fff3e0', col2: '#3b2a20' }, hand: { col: '#fff3e0' }, handD: { col: '#efdcc0' },
    back(c, p) { // くるんとしたしっぽ（ふりふり）
      const w = Math.sin(p * 3) * 0.25;
      c.save(); c.translate(-12, -36); c.rotate(w);
      c.strokeStyle = '#e0954a'; c.lineWidth = 11; c.lineCap = 'round';
      c.beginPath(); c.arc(-10, -8, 10, Math.PI * 0.2, Math.PI * 1.7); c.stroke();
      c.strokeStyle = '#fff3e0'; c.lineWidth = 4; c.beginPath(); c.arc(-10, -8, 10, Math.PI * 0.6, Math.PI * 1.3); c.stroke();
      c.restore();
    },
    tops(c) { R(c, -14, -48, 30, 50, 12, '#e0954a'); O(c, 7, -20, 9, 17, '#fff3e0'); },
    neck(c, p) { R(c, -12, -54, 28, 8, 4, '#e23b3b'); O(c, 12, -44 + Math.abs(Math.sin(p)) * 2, 4.5, 4.5, '#ffd23f'); },
    head(c, p) {
      P(c, '#e0954a', [-15, -10, -12, -32, 0, -15]); P(c, '#e0954a', [0, -15, 10, -32, 16, -8]);
      P(c, '#b8642a', [-11, -13, -10, -25, -4, -15]);
      O(c, 0, 0, 21, 19, '#e0954a');
      O(c, 13, 7, 12, 9, '#fff3e0'); O(c, 4, 9, 7, 6, '#fff3e0');
      eye(c, 9, -3); O(c, 6, -9, 3, 1.8, '#fff3e0');
      O(c, 24, 4, 4, 3.2, INK);
      c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath(); c.arc(18, 10, 4, 0.2, 2.2); c.stroke();
    },
  },
  {
    id: 'usagi', name: 'ウサ', kind: 'animal', desc: '長い耳がゆれるウサギ',
    leg: '#f7f4ee', legD: '#e2dbd0', arm: '#f7f4ee', armD: '#e2dbd0',
    foot: { type: 'paw', col: '#f7f4ee', col2: '#f2a9b8' }, hand: { col: '#f7f4ee' }, handD: { col: '#e2dbd0' },
    back(c) { // にんじんのリュック
      c.save(); c.translate(-26, -24); c.rotate(-0.3);
      P(c, '#ff8a3d', [-8, -20, 8, -20, 0, 18]); c.fillStyle = '#d9692a'; c.fillRect(-5, -10, 9, 2); c.fillRect(-3, 0, 6, 2);
      P(c, '#4fae5f', [-6, -20, -10, -32, 0, -22, 4, -34, 6, -20]); c.restore();
      O(c, -14, -2, 8, 8, '#fff');
    },
    tops(c) { R(c, -14, -48, 30, 50, 12, '#f7f4ee'); R(c, -15, -40, 32, 22, 8, '#ffd23f'); c.fillStyle = '#e6b800'; c.fillRect(0, -40, 2, 22); },
    neck() {},
    head(c, p) {
      const k = Math.sin(p) * 0.12;
      for (const [x, a, col] of [[-6, -0.55 + k, '#e2dbd0'], [2, -0.35 - k, '#f7f4ee']]) {
        c.save(); c.translate(x, -14); c.rotate(a);
        O(c, 0, -20, 7, 20, col); O(c, 0, -18, 3.5, 14, '#f2a9b8'); c.restore();
      }
      O(c, 0, 0, 21, 20, '#f7f4ee');
      eye(c, 10, -1); cheek(c, 8, 9); O(c, 20, 4, 3, 2.4, '#e87a8a');
      c.strokeStyle = '#c9bfae'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(17, 8); c.lineTo(27, 7); c.stroke();
    },
  },
  {
    id: 'panda', name: 'パンダ', kind: 'animal', desc: 'ささのリュックのパンダ',
    leg: '#2b2b2b', legD: '#1c1c1c', arm: '#2b2b2b', armD: '#1c1c1c',
    foot: { type: 'paw', col: '#2b2b2b', col2: '#555' }, hand: { col: '#2b2b2b' }, handD: { col: '#1c1c1c' },
    back(c, p) { // ささ
      for (const [x, a] of [[-24, -0.35], [-18, -0.15]]) {
        c.save(); c.translate(x, -6); c.rotate(a);
        R(c, -3, -58, 6, 58, 3, '#5aa06c'); c.fillStyle = '#3f8a5f'; c.fillRect(-3, -40, 6, 2); c.fillRect(-3, -22, 6, 2);
        O(c, 8, -56 + Math.sin(p * 2) * 2, 9, 4, '#6fbf7a', -0.5); c.restore();
      }
    },
    tops(c) { R(c, -14, -48, 30, 50, 13, '#fafaf7'); R(c, -15, -50, 32, 14, 7, '#2b2b2b'); },
    neck() {},
    head(c) {
      O(c, -12, -16, 8, 8, '#2b2b2b'); O(c, 9, -18, 8, 8, '#2b2b2b');
      O(c, 0, 0, 22, 20, '#fafaf7');
      O(c, 10, -1, 7, 9, '#2b2b2b', -0.4); O(c, 11, -1, 2.4, 3.2, '#fff');
      O(c, 21, 5, 3.2, 2.6, INK); cheek(c, 6, 11);
    },
  },
  // ---------------- ロボット ----------------
  {
    id: 'robo', name: 'ロボ', kind: 'robot', desc: 'アンテナが光るロボット',
    leg: '#9aa8b2', legD: '#7d8a94', arm: '#9aa8b2', armD: '#7d8a94', joint: '#5f6b74',
    foot: { type: 'boot', col: '#5f6b74', col2: '#3f484f' }, hand: { col: '#5f6b74' }, handD: { col: '#4a545b' },
    back(c, p) { R(c, -26, -46, 14, 36, 4, '#5f6b74'); for (const y of [-40, -30, -20]) R(c, -24, y, 10, 4, 2, '#3f484f'); },
    tops(c, p) {
      R(c, -15, -50, 32, 48, 6, '#c3ced6'); R(c, -15, -50, 32, 6, 3, '#dfe7ec');
      R(c, -6, -40, 18, 16, 3, '#3f484f');
      const on = Math.floor(p * 1.2) % 3;
      ['#5ff2ff', '#ffd23f', '#ff6b3d'].forEach((col, i) => O(c, -1 + i * 6, -32, 2.4, 2.4, i === on ? col : '#5f6b74'));
    },
    neck(c) { R(c, -4, -58, 14, 8, 2, '#7d8a94'); },
    head(c, p) {
      c.strokeStyle = '#5f6b74'; c.lineWidth = 3; c.beginPath(); c.moveTo(-2, -20); c.lineTo(-6, -36); c.stroke();
      O(c, -6, -38, 5, 5, Math.sin(p * 2) > 0 ? '#ff4d4d' : '#ffb3b3');
      R(c, -20, -20, 40, 38, 9, '#c3ced6'); R(c, -20, -20, 40, 7, 4, '#dfe7ec');
      R(c, -2, -8, 24, 14, 6, '#1d2b33'); O(c, 13, -1, 6, 3.4, '#5ff2ff'); O(c, 15, -2, 2, 1, '#fff');
      O(c, -22, 0, 4, 7, '#7d8a94');
      c.fillStyle = '#7d8a94'; for (const x of [2, 8, 14]) c.fillRect(x, 10, 3, 4);
    },
  },
  {
    id: 'jet', name: 'ジェット', kind: 'robot', desc: 'ジェット噴射のまるいロボ',
    leg: '#e9ecef', legD: '#c9ced3', arm: '#e9ecef', armD: '#c9ced3', joint: '#e23b3b',
    foot: { type: 'boot', col: '#e23b3b', col2: '#a8282c' }, hand: { col: '#e23b3b' }, handD: { col: '#a8282c' },
    back(c, p) {
      R(c, -32, -50, 18, 40, 7, '#8e9aa4'); R(c, -30, -48, 14, 6, 3, '#c3ced6');
      const f = 14 + Math.sin(p * 6) * 4 + Math.random() * 3;
      P(c, '#ff8a3d', [-30, -10, -16, -10, -23, -10 + f]); P(c, '#ffd23f', [-27, -10, -19, -10, -23, -10 + f * 0.6]);
    },
    tops(c) { O(c, 2, -24, 18, 26, '#f6f7f8'); O(c, 2, -24, 18, 26, 'rgba(0,0,0,0)'); R(c, -14, -18, 32, 7, 3, '#e23b3b'); O(c, 10, -32, 4, 4, '#5ff2ff'); },
    neck() {},
    head(c, p) {
      O(c, 0, 0, 21, 20, '#f6f7f8'); c.fillStyle = '#e23b3b'; c.beginPath(); c.arc(0, -2, 21, Math.PI * 1.05, Math.PI * 1.95); c.fill();
      O(c, 9, 2, 10, 9, '#1d2b33'); O(c, 11, 1, 5, 5, '#5ff2ff'); O(c, 12, 0, 2, 2, '#fff');
      O(c, -10, 2, 4, 4, '#c9ced3');
    },
  },
  {
    id: 'buriki', name: 'ブリキ', kind: 'robot', desc: 'ねじまき式のレトロロボ',
    leg: '#c0392b', legD: '#962d22', arm: '#c0392b', armD: '#962d22', joint: '#e0b04a',
    foot: { type: 'boot', col: '#7d8a94', col2: '#5f6b74' }, hand: { col: '#e0b04a' }, handD: { col: '#b8902f' },
    back(c, p) { // ねじまき（くるくる回る）
      c.save(); c.translate(-20, -28); c.fillStyle = '#b8902f'; c.fillRect(-10, -2, 10, 4);
      c.translate(-12, 0); c.rotate(p * 0.8);
      O(c, 0, -7, 4, 7, '#e0b04a'); O(c, 0, 7, 4, 7, '#e0b04a'); O(c, 0, 0, 2.5, 2.5, '#8a6a1f'); c.restore();
    },
    tops(c) { R(c, -15, -50, 32, 48, 3, '#c0392b'); c.fillStyle = '#e0b04a'; for (const [x, y] of [[-11, -46], [13, -46], [-11, -8], [13, -8]]) { c.beginPath(); c.arc(x, y, 2, 0, 7); c.fill(); } R(c, -7, -38, 18, 18, 2, '#e9ecef'); c.fillStyle = '#c0392b'; c.font = 'bold 14px Fredoka, sans-serif'; c.fillText('E', -2, -24); },
    neck(c) { R(c, -6, -56, 18, 7, 1, '#7d8a94'); },
    head(c, p) {
      R(c, -20, -22, 40, 40, 4, '#d5dbe0'); R(c, -20, -22, 40, 6, 2, '#eef1f3');
      O(c, 0, 0, 6, 6, '#fff'); O(c, 13, 0, 6, 6, '#fff'); O(c, 1 + Math.sin(p) * 0.6, 0, 3, 3, INK); O(c, 14 + Math.sin(p) * 0.6, 0, 3, 3, INK);
      R(c, 0, 9, 18, 6, 1, '#7d8a94'); c.fillStyle = '#d5dbe0'; for (const x of [4, 8, 12]) c.fillRect(x, 9, 1.5, 6);
      O(c, -21, 0, 3, 6, '#e0b04a'); O(c, 21, -2, 2, 4, '#e0b04a');
    },
  },
  // ---------------- ふしぎ ----------------
  {
    id: 'doragon', name: 'ドラン', kind: 'magic', desc: 'つばさをパタパタ、ちびドラゴン',
    leg: '#5bb06a', legD: '#47915a', arm: '#5bb06a', armD: '#47915a',
    foot: { type: 'claw', col: '#5bb06a' }, hand: { col: '#5bb06a' }, handD: { col: '#47915a' },
    back(c, p) {
      // しっぽ
      c.fillStyle = '#47915a'; c.beginPath(); c.moveTo(-12, -14); c.quadraticCurveTo(-34, -8 + Math.sin(p * 1.5) * 4, -44, -18 + Math.sin(p * 1.5) * 6); c.lineTo(-14, -2); c.fill();
      P(c, '#ffd23f', [-44, -18 + Math.sin(p * 1.5) * 6, -50, -26, -40, -24]);
      // つばさ（パタパタ）
      const f = Math.sin(p * 2) * 0.35;
      c.save(); c.translate(-8, -44); c.rotate(-0.6 + f);
      P(c, '#7fd18b', [0, 0, -30, -20, -26, -6, -36, -2, -24, 4, -28, 12, 0, 8]); c.restore();
    },
    tops(c) { R(c, -14, -48, 30, 50, 13, '#5bb06a'); O(c, 7, -20, 9, 18, '#f3e3a6'); c.strokeStyle = '#d9c47a'; c.lineWidth = 1.5; for (const y of [-30, -22, -14]) { c.beginPath(); c.moveTo(0, y); c.lineTo(14, y); c.stroke(); } },
    neck() {},
    head(c, p) {
      P(c, '#ffd23f', [-10, -16, -16, -30, -4, -18]); P(c, '#ffd23f', [0, -18, 0, -32, 8, -17]);
      O(c, 0, 0, 21, 19, '#5bb06a'); O(c, 15, 6, 12, 9, '#7fd18b');
      O(c, 23, 3, 1.6, 1.6, INK);
      eye(c, 7, -4, 1.1); cheek(c, 5, 8);
      if (Math.sin(p * 0.7) > 0.95) { O(c, 32, 4, 4, 3, 'rgba(255,138,61,.8)'); }
    },
  },
  {
    id: 'pipi', name: 'ピピ', kind: 'magic', desc: 'ほしから来たうちゅうじん',
    leg: '#9b7be0', legD: '#7c5fc2', arm: '#9b7be0', armD: '#7c5fc2',
    foot: { type: 'boot', col: '#ffd23f', col2: '#d4a90f' }, hand: { col: '#b89cf0' }, handD: { col: '#9b7be0' },
    back(c, p) { O(c, -18, -30, 10, 10, 'rgba(95,242,255,.25)'); },
    tops(c) { R(c, -14, -48, 30, 50, 12, '#3a3f6b'); P(c, '#ffd23f', [2, -40, 5, -32, 13, -32, 7, -27, 9, -19, 2, -24, -5, -19, -3, -27, -9, -32, -1, -32]); },
    neck() {},
    head(c, p) {
      for (const [x, a] of [[-6, -0.3], [6, 0.3]]) {
        const w = Math.sin(p * 2 + x) * 0.15;
        c.save(); c.translate(x, -16); c.rotate(a + w);
        c.strokeStyle = '#7c5fc2'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -16); c.stroke();
        O(c, 0, -19, 5, 5, '#5ff2ff'); c.restore();
      }
      O(c, 0, 0, 22, 20, '#9b7be0');
      O(c, 8, -2, 8, 9, '#fff'); O(c, 10, -1, 4.5, 5.5, INK); O(c, 11, -3, 1.6, 1.6, '#fff');
      cheek(c, 7, 11, '#f2a9d8');
      c.strokeStyle = INK; c.lineWidth = 1.8; c.beginPath(); c.arc(14, 11, 3, 0.2, 2.6); c.stroke();
    },
  },
];
export const CHAR_BY_ID = Object.fromEntries(CHARS.map(ch => [ch.id, ch]));

// ---------- かく ----------
export function drawChar(c, id, st) {
  const ch = CHAR_BY_ID[id] || CHARS[0];
  const q = pose(st), p = st.phase || 0;
  c.save();
  c.translate(q.dx, q.dy); c.rotate(q.rot); c.translate(0, q.bob);
  const hip = [0, -58], sh = [6, -100];
  // 奥の手足
  limb(c, hip[0] - 2, hip[1], q.legA[1], q.knee[1], 30, 30, 14, ch.legD, ch.foot.type === 'shoe' ? { ...ch.foot, col: shade(ch.foot.col) } : { ...ch.foot, col: shade(ch.foot.col) }, true, ch.joint && shade(ch.joint));
  limb(c, sh[0] - 4, sh[1], q.armA[1], q.elbow[1], 24, 22, 11, ch.armD, ch.handD, false, ch.joint && shade(ch.joint));
  // からだ
  c.save(); c.translate(0, hip[1]); c.rotate(q.lean);
  ch.back(c, p, st);
  ch.tops(c, p);
  ch.neck(c, p);
  c.translate(6, -76);
  ch.head(c, p);
  c.restore();
  // 手前の手足
  limb(c, hip[0] + 2, hip[1], q.legA[0], q.knee[0], 30, 30, 15, ch.leg, ch.foot, true, ch.joint);
  limb(c, sh[0] + 2, sh[1] + 2, q.armA[0], q.elbow[0], 24, 22, 12, ch.arm, ch.hand, false, ch.joint);
  c.restore();
}

// 少し暗い色（奥の手足用）
function shade(hex) {
  if (!hex || hex[0] !== '#') return hex;
  const n = parseInt(hex.slice(1), 16), f = 0.82;
  const r = Math.round((n >> 16) * f), g = Math.round(((n >> 8) & 255) * f), b = Math.round((n & 255) * f);
  return `rgb(${r},${g},${b})`;
}
