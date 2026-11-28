// クラスランキングの保存
// ・js/firebase-config.js に設定があれば Firebase（Realtime Database＋匿名ログイン）
// ・空なら「テストモード」（この端末の localStorage だけ）
// 場所：eigorun/rank/{クラスの合言葉}/m{モード}/{名前} = { name, best, char, uid, at }

const SDK = '10.14.1';
const SDK_FILES = {
  'firebase-app-compat.js': 'sha384-ZaR6mWzmJtrRibZ1Vm7SoHFr8OXjyAuGAXalGDKqbxFT18oi/z+oZLIRFkpeNor1',
  'firebase-auth-compat.js': 'sha384-I1LYojsZ5RM1cOda44Z2h42Qa6YfsQ1XkXxREnhp4ueYBR/4d1pG1K+NZM537Vsj',
  'firebase-database-compat.js': 'sha384-g5H2aNdtgRBYOBLsuOAuHvUXWnw4bswmU+tYjmGc1G3JfKxl79uWwV4sQarJsLwu',
};
const ROOT = 'eigorun/rank';

const ls = {
  get(k, d) { try { const v = localStorage.getItem('eigoRun.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('eigoRun.' + k, JSON.stringify(v)); } catch {} },
};

// 名前・合言葉 → キー（Firebase に使えない . # $ [ ] / と見えない文字をのぞく）
export const norm = (s) => String(s || '').normalize('NFKC').replace(/\s+/g, ' ').trim();
export const keyOf = (s) => norm(s).toLowerCase().replace(/[.#$[\]/\u0000-\u001f\u007f]/g, '') || null;

function loadScript(src, integrity) {
  return new Promise((ok, ng) => {
    const s = document.createElement('script');
    s.integrity = integrity; s.crossOrigin = 'anonymous'; s.src = src;
    s.onload = ok; s.onerror = () => ng(new Error('load ' + src));
    document.head.appendChild(s);
  });
}
const timeout = (p, ms) => Promise.race([p, new Promise((_, ng) => setTimeout(() => ng(new Error('timeout')), ms))]);

let db = null, uid = null, initP = null, idleT = null;
// 同時につながる台数を少なくするため、使っていないときは切っておく（使うときだけつなぐ）
function online() { if (db) { clearTimeout(idleT); db.goOnline(); } }
function idle() { if (db) { clearTimeout(idleT); idleT = setTimeout(() => db.goOffline(), 4000); } }
export const Store = {
  mode: (() => { const c = window.EIGORUN_FIREBASE || {}; return c.apiKey && c.databaseURL ? 'firebase' : 'test'; })(),

  init() {
    if (initP) return initP;
    initP = (async () => {
      if (this.mode === 'test') { uid = 'test-device'; return true; }
      for (const [f, h] of Object.entries(SDK_FILES)) {
        if (f === 'firebase-app-compat.js' && window.firebase) continue;
        await loadScript(`https://www.gstatic.com/firebasejs/${SDK}/${f}`, h);
      }
      const app = firebase.apps.length ? firebase.app() : firebase.initializeApp(window.EIGORUN_FIREBASE);
      const auth = app.auth();
      const u = auth.currentUser || (await timeout(new Promise(r => { const off = auth.onAuthStateChanged(x => { off(); r(x); }); }), 8000));
      uid = (u || (await timeout(auth.signInAnonymously(), 8000)).user).uid;
      db = app.database();
      return true;
    })().catch(e => { initP = null; throw e; });
    return initP;
  },

  // 記録を送る。ok:false のとき reason = 'offline' | 'taken'（同じ名前がほかのiPadで使われている）
  async submit({ cls, name, mode, best, char }) {
    const ck = keyOf(cls), nk = keyOf(name);
    if (!ck || !nk) return { ok: false, reason: 'noname' };
    const rec = { name: norm(name).slice(0, 10), best: Math.max(0, Math.floor(best)), char, at: Date.now() };
    try {
      await timeout(this.init(), 10000);
      online();
      if (this.mode === 'test') {
        const all = ls.get('testdb', {});
        const t = ((all[ck] ||= {})['m' + mode] ||= {});
        const old = t[nk];
        if (!old || rec.best >= old.best) t[nk] = { ...rec, uid };
        ls.set('testdb', all);
        return { ok: true };
      }
      const ref = db.ref(`${ROOT}/${ck}/m${mode}/${nk}`);
      const snap = await timeout(ref.once('value'), 8000);
      const old = snap.val();
      if (old && old.uid !== uid) return { ok: false, reason: 'taken' };
      if (old && old.best >= rec.best) { if (old.char !== char) await ref.child('char').set(char); return { ok: true }; }
      await timeout(ref.set({ ...rec, uid }), 8000);
      return { ok: true };
    } catch (e) {
      console.warn('submit', e);
      return { ok: false, reason: 'offline' };
    } finally { idle(); }
  },

  // 上位 n 人
  async top(cls, mode, n = 10) {
    const ck = keyOf(cls);
    if (!ck) return [];
    await timeout(this.init(), 10000);
    online();
    try {
    let rows;
    if (this.mode === 'test') {
      rows = Object.values((ls.get('testdb', {})[ck] || {})['m' + mode] || {});
    } else {
      const snap = await timeout(db.ref(`${ROOT}/${ck}/m${mode}`).orderByChild('best').limitToLast(n).once('value'), 8000);
      rows = []; snap.forEach(ch => { rows.push(ch.val()); });
    }
    return rows.sort((a, b) => b.best - a.best || a.at - b.at).slice(0, n).map(r => ({ ...r, mine: r.uid === uid }));
    } finally { idle(); }
  },

  // 自分より上に何人いるか → 順位
  async rankOf(cls, mode, best) {
    const ck = keyOf(cls);
    await timeout(this.init(), 10000);
    if (this.mode === 'test') {
      const rows = Object.values((ls.get('testdb', {})[ck] || {})['m' + mode] || {});
      return rows.filter(r => r.best > best).length + 1;
    }
    online();
    try {
      const snap = await timeout(db.ref(`${ROOT}/${ck}/m${mode}`).orderByChild('best').startAt(best + 1).once('value'), 8000);
      return snap.numChildren() + 1;
    } finally { idle(); }
  },

  // 送れなかった記録（あとで送る）
  pending: {
    add(rec) { const l = ls.get('pending', []).filter(r => !(r.mode === rec.mode && r.cls === rec.cls && r.name === rec.name)); l.push(rec); ls.set('pending', l); },
    async flush() {
      const l = ls.get('pending', []); if (!l.length) return;
      const left = [];
      for (const r of l) { const res = await Store.submit(r); if (!res.ok && res.reason === 'offline') left.push(r); }
      ls.set('pending', left);
    },
  },
};
