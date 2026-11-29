// えいごラン：ゲームの進み方と画面
import { World } from './world.js';
import { WORDS, GENRES } from './words.js';
import { speak, unlock, hush, englishOK } from './speech.js?v=7';
import { CHARS, CHAR_BY_ID, KINDS, drawChar } from './chars.js';
import { Store, norm } from './store.js';
import { setupKeys, focusKeys } from './keys.js';
import { sfx } from './sound.js?v=8';

// ---------- 数字の調整はここ ----------
const CFG = {
  T0: 4.0, TMIN: 2.4, TSTEP: 0.1,      // 問題が出てから判定（とぶ地点）までの秒数（最初・最短・1問ごとに短く）
  V0: 5.0, VMAX: 7.5, VSTEP: 0.12,     // 走る速さ（m/秒）。答えたあとも速さは変えない
  METER: 1,                            // 表示する m ＝ 進んだきょり × これ
  JUMP: 0.75, JUMP_H: 2.1,             // ジャンプの長さ（秒）と高さ（m）
  GAP_AFTER: 1.0,                      // 着地から次の問題までの秒数（ただ走る時間）
  TYPES: [['log', 0.4], ['rock', 0.35], ['gap', 0.25]],
};

// ランキングは自分のクラスだけで使う（あいことばなし・2026-11-28 ゆぐの判断）。記録の場所は eigorun/rank/class
const CLASS = 'class';
// 線でかいたアイコン（絵文字のアイコンは使わない）
const SPEAKER = (w = 110, h = 96) => `<svg width="${w}" height="${h}" viewBox="0 0 66 58" aria-hidden="true"><g fill="none" stroke="#2e241b" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 22 H18 L32 9 V49 L18 36 H6 Z" fill="#fff"/><path d="M42 20 C47 25 47 33 42 38 M50 13 C59 22 59 36 50 45"/></g></svg>`;
const MEDAL = (fill) => `<svg viewBox="0 0 52 52" aria-hidden="true"><g stroke="#2e241b" stroke-width="3" stroke-linejoin="round"><path d="M16 2 L24 18 M36 2 L28 18" fill="none"/><circle cx="26" cy="31" r="17" fill="${fill}"/></g></svg>`;
const MEDALS = ['#ffd84a', '#d5dbe2', '#e6a46a'];
const $ = (id) => document.getElementById(id);
const $$ = (q) => document.querySelectorAll(q);
const ui = $('ui');
const world = new World($('scene'));
window.__world = world;

const ls = {
  get(k, d) { try { const v = localStorage.getItem('eigoRun.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('eigoRun.' + k, JSON.stringify(v)); } catch {} },
};

const G = {
  state: 'title', mode: ls.get('mode', 1), genre: 'all', char: ls.get('char', 'haru'),
  profile: (p => p && p.name ? { name: p.name } : null)(ls.get('profile', null)), skipName: false,
  s0: 0, n: 0, v: CFG.V0, T: CFG.T0, q: null, opts: [], obs: null, sel: -1, recent: [], cause: '', t: 0, paused: false,
};
if (!CHAR_BY_ID[G.char]) G.char = 'haru';
if (!GENRES.some(g => g.id === G.genre)) G.genre = 'all';
world.charId = G.char;
// 前の版の記録（best1/best2）は「ぜんぶ」の記録として引きつぐ
for (const m of [1, 2]) { const old = ls.get('best' + m, null); if (old != null && ls.get(`best${m}_all`, null) == null) ls.set(`best${m}_all`, old); }
const bestOf = (m = G.mode, g = G.genre) => ls.get(`best${m}_${g}`, 0);

// ---------- 画面の大きさ ----------
let K = 1;
function fit() {
  K = Math.min(window.innerWidth / 1180, window.innerHeight / 820);
  if (!K) return;   // まだ画面の大きさが決まっていない → 次のコマでもう一度
  ui.style.transform = `translate(-50%,-50%) scale(${K})`;
  world.resize();
}
window.addEventListener('resize', fit);
window.addEventListener('orientationchange', () => setTimeout(fit, 300));
fit();

const show = (id, on = true) => { $(id).hidden = !on; };

// ================= タイトル =================
// ふだんは「ぜんぶ」。ジャンルは「ジャンルで復習する」からえらんで、そのまま走る（ランキングにはのらない）
function buildGenres() {
  $('genres').innerHTML = GENRES.filter(g => g.id !== 'all').map(g => `<button class="genre" data-g="${g.id}"><span class="gi">${g.icon}</span><span class="gn">${g.name}</span><span class="gb">ベスト <b data-gbest="${g.id}">0</b> m</span></button>`).join('');
  $$('.genre').forEach(b => b.addEventListener('click', () => {
    unlock(); G.genre = b.dataset.g; show('genreDlg', false); startRun();
  }));
}
function openGenres() {
  $$('[data-gbest]').forEach(b => b.textContent = bestOf(G.mode, b.dataset.gbest));
  show('genreDlg');
}
$('tGenre').addEventListener('click', openGenres);
$('gBack').addEventListener('click', () => show('genreDlg', false));
function setMode(m) {
  G.mode = m; ls.set('mode', m);
  $$('.mode').forEach(b => b.classList.toggle('on', +b.dataset.mode === m));
  refreshTitle();
}
$$('.mode').forEach(b => b.addEventListener('click', () => setMode(+b.dataset.mode)));
function refreshTitle() {
  $$('[data-best]').forEach(b => b.textContent = bestOf(+b.dataset.best));
  $('best').textContent = bestOf();
  $('tCharName').textContent = CHAR_BY_ID[G.char].name;
  const p = G.profile;
  $('tMeName').textContent = p ? p.name : 'なまえを入れる';
}
function toTitle() {
  hush(); clearQ(); world.clearObstacles();
  world.setRunner({ mode: 'run', y: 0, t: 0 });
  G.state = 'title'; G.paused = false; G.genre = 'all';
  ['result', 'chars', 'nameDlg', 'rank', 'pause', 'genreDlg'].forEach(id => show(id, false));
  show('title'); ui.classList.add('on-title'); show('count', false);
  refreshTitle();
}
buildGenres(); setMode(G.mode); ui.classList.add('on-title');

// 英語の音声が使えないときは「音→絵」モードをえらべなくする
setTimeout(() => {
  if (englishOK() === false) {
    document.querySelector('.mode[data-mode="2"]').classList.add('off');
    if (G.mode === 2) setMode(1);
  }
}, 1500);

$('start').addEventListener('click', () => {
  unlock(); G.genre = 'all';
  if (!G.profile && !G.skipName) openName(() => startRun());
  else startRun();
});
$('tChar').addEventListener('click', openChars);
$('tMe').addEventListener('click', () => openName(null));
$('tRank').addEventListener('click', () => openRank(G.mode));

// ================= キャラえらび =================
let pick = G.char, pickT = 0;
function openChars() {
  pick = G.char; pickT = 0;
  const grid = $('cGrid');
  if (!grid.childElementCount) {
    grid.innerHTML = KINDS.map(k => `<div class="kind-h"><span>${k.name}</span></div>` +
      CHARS.filter(c => c.kind === k.id).map(c => `<button class="cg" data-id="${c.id}"><canvas width="240" height="240"></canvas><span>${c.name}</span></button>`).join('')).join('');
    grid.querySelectorAll('.cg').forEach(b => b.addEventListener('click', () => { pick = b.dataset.id; pickT = 0; markPick(); }));
  }
  markPick(); show('chars');
}
function markPick() {
  $$('.cg').forEach(b => b.classList.toggle('on', b.dataset.id === pick));
  const ch = CHAR_BY_ID[pick];
  $('cName').textContent = ch.name; $('cDesc').textContent = ch.desc;
  $('cKind').textContent = KINDS.find(k => k.id === ch.kind).name;
}
$('cOk').addEventListener('click', () => { G.char = pick; ls.set('char', pick); world.charId = pick; show('chars', false); refreshTitle(); });
$('cBack').addEventListener('click', () => show('chars', false));

// ================= なまえ登録 =================
let nameNext = null;
function openName(next) {
  nameNext = next;
  $('nName').value = G.profile?.name || ''; $('nErr').textContent = '';
  show('nameDlg');
}
$('nLater').addEventListener('click', () => { G.skipName = true; show('nameDlg', false); const n = nameNext; nameNext = null; n && n(); });
$('nOk').addEventListener('click', () => {
  const name = norm($('nName').value).slice(0, 10);
  if (!name) { $('nErr').textContent = 'ニックネームを入れてね'; return; }
  if (/[.#$[\]/]/.test(name)) { $('nErr').textContent = '. # $ [ ] / は使えないよ'; return; }
  G.profile = { name }; ls.set('profile', G.profile);
  document.activeElement && document.activeElement.blur();
  show('nameDlg', false); refreshTitle();
  // これまでの「ぜんぶ」のベストを送っておく
  for (const m of [1, 2]) { const b = bestOf(m, 'all'); if (b > 0) sendBest(m, b); }
  const n = nameNext; nameNext = null; n && n();
});

// ================= 1回分 =================
function startRun() {
  focusKeys();   // ボタンを押したその場でカーソルを入れる（iPad のキーボード用）
  ['result', 'title', 'rank', 'chars'].forEach(id => show(id, false));
  ui.classList.remove('on-title');
  world.clearObstacles(); clearQ();
  world.setRunner({ mode: 'run', y: 0, t: 0 });
  G.n = 0; G.v = CFG.V0; G.T = CFG.T0; G.recent = []; G.paused = false;
  G.state = 'count'; G.t = 0; G.countN = -1;
  $('best').textContent = bestOf();
  $('bestLbl').textContent = genreLabel('ベスト');
}
// 「ジャンルで復習」のときは「食べ物の ベスト」のように出す
function genreLabel(s) {
  if (G.genre === 'all') return s;
  return `${GENRES.find(g => g.id === G.genre).name}の ${s}`;
}
$('quit').addEventListener('click', () => { if (G.state !== 'title') toTitle(); });

function pool() { return G.genre === 'all' ? WORDS : WORDS.filter(w => w[2] === G.genre); }

// にがて単語：ぶつかった単語は少し出やすく（重さ 1＋にがて 最大2）。正しく答えると1へる
const NIGATE_MAX = 2;
const nigate = ls.get('nigate', {});
function nigateAdd(word, d) {
  const n = Math.max(0, Math.min(NIGATE_MAX, (nigate[word] || 0) + d));
  if (n) nigate[word] = n; else delete nigate[word];
  ls.set('nigate', nigate);
}
function pickWeighted(list) {
  const w = list.map(x => 1 + (nigate[x[0]] || 0));
  let r = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < list.length; i++) { r -= w[i]; if (r < 0) return list[i]; }
  return list[list.length - 1];
}

function nextQ() {
  G.T = Math.max(CFG.TMIN, CFG.T0 - CFG.TSTEP * G.n);
  G.v = Math.min(CFG.VMAX, CFG.V0 + CFG.VSTEP * G.n);
  const words = pool();
  const cand = words.filter(w => !G.recent.includes(w));
  const q = pickWeighted(cand);
  G.recent.push(q); if (G.recent.length > Math.min(5, words.length - 4)) G.recent.shift();
  // まちがいの選択肢は同じジャンルから（同じつづり・同じ絵はさける）
  const others = shuffle(WORDS.filter(w => w[2] === q[2] && w !== q && w[0] !== q[0] && w[1] !== q[1])).slice(0, 3);
  G.q = q; G.opts = shuffle([q, ...others]); G.sel = -1;

  let r = Math.random(), type = 'log';
  for (const [t, p] of CFG.TYPES) { if (r < p) { type = t; break; } r -= p; }
  if (G.n === 0) type = 'log';
  // 判定は、障害物の手前（ここでとべば、てっぺんが障害物の真上）
  const at = world.s + G.v * G.T + G.v * CFG.JUMP * 0.5;
  G.obs = world.spawn(type, at);
  G.takeoff = at - G.v * CFG.JUMP * 0.5;
  G.contact = type === 'gap' ? G.obs.start + 0.15 : G.obs.front - 0.25;

  const sign = $('sign'), body = $('signBody');
  if (G.mode === 1) body.innerHTML = `<span class="q-pic">${q[1]}</span>`;
  else {
    body.innerHTML = `<button class="q-sound">${SPEAKER()}<span class="lb">もう1回きく</span></button>`;
    // 走っている間に2回いう（自分で「もう1回きく」を押したら、自動の2回目はやめる）
    let tapped = false;
    const live = () => G.q === q && G.state === 'approach' && !G.paused;
    body.querySelector('.q-sound').addEventListener('pointerdown', e => { e.preventDefault(); tapped = true; speak(q[0]); });
    const again = () => setTimeout(() => { if (live() && !tapped) speak(q[0]); }, 300);
    setTimeout(() => { if (live() && !tapped) speak(q[0], again); }, 220);
  }
  sign.hidden = false; sign.classList.remove('drop', 'fly'); void sign.offsetWidth; sign.classList.add('drop');

  $$('.choice').forEach((b, i) => {
    const o = G.opts[i];
    b.className = 'choice';
    if (G.mode === 1) {
      b.textContent = o[0];
      if (o[0].length > 12) b.classList.add('xxsmall'); else if (o[0].length > 9) b.classList.add('xsmall'); else if (o[0].length > 7) b.classList.add('small');
    } else b.innerHTML = `<span class="pic">${o[1]}</span>`;
    void b.offsetWidth; b.classList.add('show');
  });
  G.state = 'approach';
}

function clearQ() {
  $('sign').hidden = true; $('sign').classList.remove('fly');
  $$('.choice').forEach(b => { b.className = 'choice'; b.innerHTML = ''; });
}

// 押したときは「えらぶ」だけ。障害物のところに来るまでは何度でもえらびなおせる
function answer(i) {
  if (G.state !== 'approach' || G.paused) return;
  G.sel = i;
  $$('.choice').forEach((b, j) => b.classList.toggle('sel', j === i));
}
$$('.choice').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); focusKeys(); answer(+b.dataset.i); }));

// キーボード：1234 ／ CVBN で答えをえらぶ。Enter でスタート・もう1回
setupKeys({
  pick: (i) => answer(i),
  enter: () => {
    const open = (id) => !$(id).hidden;
    if (['nameDlg', 'chars', 'rank', 'pause', 'genreDlg'].some(open)) return;
    if (open('title')) $('start').click();
    else if (open('result')) $('rAgain').click();
  },
});

// 障害物のところで判定
function judge() {
  const btns = $$('.choice'), i = G.sel;
  btns.forEach(b => b.classList.remove('sel'));
  $('sign').classList.add('fly');
  if (i >= 0 && G.opts[i] === G.q) {
    speak(G.q[0]);   // 正解：音声と同時にジャンプ
    btns.forEach((b, j) => b.classList.add(j === i ? 'ok' : 'dim'));
    $('signBody').innerHTML = `<div class="reveal"><span class="q-pic">${G.q[1]}</span><span class="q-word">${G.q[0]}</span></div>`;
    fitReveal($('signBody'));
    G.jump = { t: 0 }; G.state = 'jump';
    world.setRunner({ mode: 'jump', t: 0 });
    sfx.jump();
    if (nigate[G.q[0]]) nigateAdd(G.q[0], -1);
  } else {
    // まちがい：正しい答えには「こたえ」（「せいかい」は自分で当てたときだけ）
    btns.forEach((b, j) => { if (j === i) b.classList.add('ng'); else if (G.opts[j] === G.q) b.classList.add('ok', 'ans'); else b.classList.add('dim'); });
    G.state = 'doomed';   // そのまま走って、つまずく／崖から落ちる
  }
}

// 札の中に絵と単語がおさまるまで小さくする（2行になる単語のため）
function fitReveal(body) {
  const box = body.firstElementChild, w = box.querySelector('.q-word'), p = box.querySelector('.q-pic');
  const maxW = body.clientWidth - 26, maxH = body.clientHeight - 22;
  let fs = 46, ps = 96;
  const set = () => { w.style.fontSize = fs + 'px'; p.style.fontSize = ps + 'px'; };
  // ① 横：いちばん長い単語が1行に入るまで文字を小さく
  w.style.width = 'min-content';   // min-content の幅＝いちばん長い1語の幅
  while (fs > 22 && w.offsetWidth > maxW) { fs -= 2; set(); }
  w.style.width = '';
  // ② たて：絵と文字を交互に少しずつ小さく（絵は60まで）
  let turn = 0;
  while (box.offsetHeight > maxH && (ps > 60 || fs > 22)) {
    if (ps > 60 && (turn++ % 2 === 0 || fs <= 22)) ps -= 6; else fs -= 2;
    set();
  }
}

function crash(cause) {
  G.state = 'crash'; G.cause = cause; G.t = 0; G.vy = 0;
  if (!document.querySelector('.choice.ok')) $$('.choice').forEach(b => { if (G.opts[+b.dataset.i] === G.q) b.classList.add('ok', 'ans'); else b.classList.add('dim'); });
  world.setRunner({ mode: cause, t: 0 });
  (cause === 'fall' ? sfx.fall : sfx.trip)();
  nigateAdd(G.q[0], +1);
}

// ================= 結果 =================
function showResult() {
  G.state = 'over';
  const m = Math.floor((world.s - G.s0) * CFG.METER);
  const old = bestOf(), isNew = m > old;
  if (isNew) ls.set(`best${G.mode}_${G.genre}`, m);
  $('rTitle').textContent = { fall: 'がけに おちた…！', trip: 'つまずいた…！' }[G.cause];
  $('rPic').textContent = G.q[1];
  $('rWord').innerHTML = `<span></span>${SPEAKER(40, 34)}`; $('rWord').firstChild.textContent = G.q[0];
  $('rM').textContent = m; $('rN').textContent = G.n;
  $('rBest').textContent = Math.max(m, old);
  $('rBestLbl').textContent = genreLabel('ベスト');
  show('rNew', isNew);
  $('sign').hidden = true;
  $('best').textContent = bestOf();
  show('result');
  if (isNew) { sfx.record(); setTimeout(() => { if (G.state === 'over') speak(G.q[0]); }, 650); }
  else speak(G.q[0]);
  rankLine();
}
function rankLine() {
  const el = $('rRank');
  if (G.genre !== 'all') { el.innerHTML = 'ランキングは「ぜんぶ」で走ると のるよ'; return; }
  if (!G.profile) { el.innerHTML = 'なまえを入れると ランキングにのるよ <button id="rName">なまえを入れる</button>'; $('rName').onclick = () => openName(() => rankLine()); return; }
  const b = bestOf(G.mode, 'all');
  if (b <= 0) { el.innerHTML = '1こ こえると ランキングにのるよ'; return; }
  el.innerHTML = 'ランキングを たしかめています…';
  sendBest(G.mode, b, el);
}
async function sendBest(mode, best, el) {
  const p = G.profile; if (!p) return;
  const rec = { cls: CLASS, name: p.name, mode, best, char: G.char };
  const res = await Store.submit(rec);
  if (!el) { if (!res.ok && res.reason === 'offline') Store.pending.add(rec); return; }
  if (res.ok) {
    try { const r = await Store.rankOf(CLASS, mode, best); el.innerHTML = `クラスで <b>${r}</b> 位！（ベスト ${best}m）`; }
    catch { el.innerHTML = 'ランキングに 送ったよ'; }
  } else if (res.reason === 'taken') {
    el.innerHTML = 'その なまえは ほかの人が使っているよ <button id="rName">なまえをかえる</button>'; $('rName').onclick = () => openName(() => rankLine());
  } else {
    Store.pending.add(rec);
    el.innerHTML = 'ランキングに送れなかったよ（記録はこのiPadに のこっています） <button id="rRetry">もう一度</button>'; $('rRetry').onclick = () => rankLine();
  }
}
$('rAgain').addEventListener('click', () => { unlock(); startRun(); });
$('rTitleBtn').addEventListener('click', toTitle);
$('rRanking').addEventListener('click', () => openRank(G.mode));
$('rWord').addEventListener('click', () => G.q && speak(G.q[0]));

// ================= ランキング =================
let rankMode = 1, rankReq = 0;
function openRank(m) { rankMode = m; show('rank'); loadRank(); }
$$('.tab').forEach(t => t.addEventListener('click', () => { rankMode = +t.dataset.m; loadRank(); }));
$('kBack').addEventListener('click', () => show('rank', false));
async function loadRank() {
  $$('.tab').forEach(t => t.classList.toggle('on', +t.dataset.m === rankMode));
  const list = $('kList'), me = $('kMe'), p = G.profile, req = ++rankReq;
  me.textContent = '';
  if (!p) {
    list.innerHTML = '<div class="rank-msg">なまえを入れると<br>クラスのランキングが見られるよ<br><button class="btn main" id="kName">なまえを入れる</button></div>';
    $('kName').onclick = () => openName(() => loadRank());
    return;
  }
  list.innerHTML = Array.from({ length: 6 }, () => '<div class="rrow skel"></div>').join('');
  try {
    const rows = await Store.top(CLASS, rankMode, 10);
    if (req !== rankReq) return;
    if (!rows.length) { list.innerHTML = '<div class="rank-msg">まだ だれも走っていないよ。<br>1番のりしよう！</div>'; return; }
    list.innerHTML = rows.map((r, i) => `<div class="rrow${r.mine ? ' mine' : ''}"><span class="no">${i < 3 ? MEDAL(MEDALS[i]) : ''}<span>${i + 1}</span></span><canvas width="92" height="92" data-char="${CHAR_BY_ID[r.char] ? r.char : 'haru'}"></canvas><span class="nm"></span><span class="sp"></span><span class="m">${r.best}<small>m</small></span></div>`).join('');
    list.querySelectorAll('.rrow').forEach((row, i) => { row.querySelector('.nm').textContent = rows[i].name; });
    list.querySelectorAll('canvas').forEach(cv => {
      const c = cv.getContext('2d'); c.translate(38, 212); c.scale(1.25, 1.25);   // 顔のあたりを大きく
      drawChar(c, cv.dataset.char, { mode: 'idle', phase: 0 });
    });
    const mine = bestOf(rankMode, 'all');
    if (!rows.some(r => r.mine) && mine > 0) {
      const r = await Store.rankOf(CLASS, rankMode, mine).catch(() => null);
      if (req === rankReq) me.textContent = `あなたのベスト：${mine}m${r ? `（${r}位）` : ''}`;
    }
  } catch {
    if (req !== rankReq) return;
    list.innerHTML = '<div class="rank-msg">つながりにくいよ。<br>ネットを たしかめてね<br><button class="btn main" id="kRetry">もう一度</button></div>';
    $('kRetry').onclick = () => loadRank();
  }
}

// ================= 一時停止（ほかのアプリに切りかえたとき） =================
const RUNNING = ['count', 'wait', 'approach', 'doomed', 'jump'];
document.addEventListener('visibilitychange', () => {
  if (document.hidden && RUNNING.includes(G.state) && !G.paused) { G.paused = true; G.resume = null; hush(); show('pause'); }
});
$('pGo').addEventListener('click', () => { focusKeys(); show('pause', false); G.resume = 1.95; G.resumeN = -1; });
$('pQuit').addEventListener('click', () => { show('pause', false); toTitle(); });

// ================= 毎コマ =================
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!K) fit();
  step(dt);
  requestAnimationFrame(loop);
}
function countText(n, words) {
  const c = $('count');
  if (n < words.length) { c.hidden = false; c.textContent = words[n]; c.classList.remove('tick'); void c.offsetWidth; c.classList.add('tick'); }
  else c.hidden = true;
}
function step(dt) {
  let speed = 0;
  const rs = world.rs;
  if (G.paused) {
    if (G.resume != null) {
      G.resume -= dt;
      const n = 2 - Math.floor(Math.max(0, G.resume) / 0.65);
      if (n !== G.resumeN) { G.resumeN = n; countText(n, ['3', '2', '1']); }
      if (G.resume <= 0) { G.paused = false; G.resume = null; $('count').hidden = true; }
    }
    world.update(0, 0); placeSign(); world.render(); anim(dt); return;
  }
  switch (G.state) {
    case 'title': speed = CFG.V0; world.s += speed * dt; break;
    case 'count': {
      speed = CFG.V0; world.s += speed * dt; G.t += dt;
      const n = Math.floor(G.t / 0.65);
      if (n !== G.countN) {
        G.countN = n; countText(n, ['3', '2', '1', 'GO!']);
        if (n === 3) speak('Go!');
        if (n >= 4) { G.s0 = world.s; G.state = 'wait'; G.t = 0.3; }
      }
      break;
    }
    case 'wait':
      speed = G.v; world.s += speed * dt; G.t -= dt;
      if (G.t <= 0) nextQ();
      break;
    case 'approach':
      speed = G.v; world.s += speed * dt;
      if (world.s >= G.takeoff) judge();
      break;
    case 'doomed':
      speed = G.v; world.s += speed * dt;
      if (world.s >= G.contact) crash(G.obs.type === 'gap' ? 'fall' : 'trip');
      break;
    case 'jump': {
      const J = G.jump; J.t += dt / CFG.JUMP;
      const t = Math.min(1, J.t);
      speed = G.v; world.s += speed * dt;
      world.setRunner({ mode: 'jump', t, y: 4 * CFG.JUMP_H * t * (1 - t) });
      if (J.t >= 1) {
        world.setRunner({ mode: 'run', y: 0 }); world.landPuff();
        G.n++; clearQ(); G.state = 'wait'; G.t = CFG.GAP_AFTER;
      }
      break;
    }
    case 'crash': {
      G.t += dt;
      if (G.cause === 'fall') {
        G.vy -= 26 * dt; rs.y = Math.max(-11, rs.y + G.vy * dt); world.s += G.v * 0.5 * Math.max(0, 1 - G.t) * dt;
        world.setRunner({ t: G.t });
        if (G.t > 1.15) showResult();
      } else {
        world.setRunner({ t: G.t });
        world.s += G.v * Math.max(0, 1 - G.t / 0.1) * dt;   // 勢いで少し進み、障害物の上にたおれる
        if (G.t > 0.95) showResult();
      }
      break;
    }
    case 'over': break;
  }
  const m = G.state === 'title' || G.state === 'count' ? 0 : Math.max(0, Math.floor((world.s - G.s0) * CFG.METER));
  $('dist').textContent = m;
  world.update(dt, speed);
  placeSign();
  world.render();
  anim(dt);
}

// タイトルとキャラえらびのキャラを動かす
let animP = 0;
const tCv = $('tCharCv').getContext('2d'), bCv = $('cBig').getContext('2d');
function anim(dt) {
  animP += dt * 14;
  if (!$('title').hidden) {
    tCv.setTransform(1, 0, 0, 1, 0, 0); tCv.clearRect(0, 0, 400, 400);
    tCv.setTransform(2.1, 0, 0, 2.1, 190, 372); drawChar(tCv, G.char, { mode: 'run', phase: animP });
  }
  if (!$('chars').hidden) {
    pickT += dt;
    bCv.setTransform(1, 0, 0, 1, 0, 0); bCv.clearRect(0, 0, 760, 760);
    bCv.fillStyle = 'rgba(46,36,27,.13)'; bCv.beginPath(); bCv.ellipse(380, 690, 170, 26, 0, 0, 7); bCv.fill();
    bCv.setTransform(3.6, 0, 0, 3.6, 370, 690);
    drawChar(bCv, pick, pickT < 1.1 ? { mode: 'wave', phase: pickT * 10 } : { mode: 'run', phase: animP });
    $$('.cg canvas').forEach(cv => {
      const c = cv.getContext('2d'), id = cv.parentElement.dataset.id;
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 240, 240);
      c.setTransform(1.45, 0, 0, 1.45, 116, 226);
      drawChar(c, id, id === pick ? { mode: 'run', phase: animP } : { mode: 'idle', phase: animP * 0.2 });
    });
  }
}
requestAnimationFrame(loop);
Store.pending.flush().catch(() => {});

// 問題の札を、障害物の柱のてっぺんにつける
function placeSign() {
  const sign = $('sign');
  if (sign.hidden || !G.obs || !G.obs.anchor) return;
  const p = world.toScreen(G.obs.anchor);
  const x = (p.x - window.innerWidth / 2) / K + 590, y = (p.y - window.innerHeight / 2) / K + 410;
  sign.style.left = (x - 125) + 'px';
  sign.style.top = (y - 214) + 'px';
}

function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// 確認用
window.__run = {
  G, CFG, Store, tick: (sec) => { for (let t = 0; t < sec; t += 1 / 60) step(1 / 60); }, answer,
  correct: () => answer(G.opts.indexOf(G.q)), wrong: () => answer(G.opts.findIndex(o => o !== G.q)),
};
