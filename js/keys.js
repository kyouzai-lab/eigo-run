// キーボードで答えをえらぶ：1 2 3 4 ／ C V B N（全角の１２３４も）。Enter はスタート・もう1回。
// iPad の Safari は、文字を打てる場所にカーソルがないとキーをページに知らせないことがあるので、
// 見えない入力欄（#keyCatcher）にカーソルを入れておき、そこでも受けとる（早押しクイズと同じ方法）。
// 日本語入力のままだと keydown が「打ちかけ（229）」になるので、そのときは入力された文字を見る。

const MAP = { '1': 0, '2': 1, '3': 2, '4': 3, c: 0, v: 1, b: 2, n: 3 };
const CODE = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Numpad1: 0, Numpad2: 1, Numpad3: 2, Numpad4: 3, KeyC: 0, KeyV: 1, KeyB: 2, KeyN: 3 };

let onPick = null, onEnter = null, catcher = null;

const fromChar = (ch) => MAP[String(ch || '').normalize('NFKC').toLowerCase()];

function handleKey(e) {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return false;
  if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) { onEnter && onEnter(); return true; }
  if (e.isComposing || e.keyCode === 229) return false;   // 日本語入力中 → input で受けとる
  const i = CODE[e.code] ?? fromChar(e.key);
  if (i == null) return false;
  onPick && onPick(i);
  return true;
}

export function setupKeys({ pick, enter }) {
  onPick = pick; onEnter = enter;
  catcher = document.getElementById('keyCatcher');
  // PC など：ページ全体で受けとる（なまえを入れているときは使わない）
  document.addEventListener('keydown', (e) => {
    const t = e.target;
    if (t && t !== catcher && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
    if (handleKey(e)) e.preventDefault();
  });
  if (!catcher) return;
  // 日本語入力のとき：入った文字の最後の1文字を見る
  catcher.addEventListener('input', () => {
    const v = catcher.value;
    const i = fromChar(v.slice(-1));
    catcher.value = '';
    if (i != null && onPick) onPick(i);
  });
  catcher.addEventListener('compositionend', () => { catcher.value = ''; });
}

// 見えない入力欄にカーソルを入れる（iPad はボタンを押したその場でないと入らない）
export function focusKeys() {
  if (!catcher || document.activeElement === catcher) return;
  try { catcher.focus({ preventScroll: true }); } catch { catcher.focus(); }
}
export function blurKeys() { if (catcher && document.activeElement === catcher) catcher.blur(); }
