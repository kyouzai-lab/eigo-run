// 英語の読み上げ（iPad の読み上げ機能を使う）
let voice = null;
const ok = 'speechSynthesis' in window;

function pick() {
  if (!ok) return;
  const vs = speechSynthesis.getVoices();
  const en = vs.filter(v => /^en[-_]US/i.test(v.lang));
  voice = en.find(v => /Samantha|Aria|Jenny|Google US/i.test(v.name)) || en[0]
    || vs.find(v => /^en/i.test(v.lang)) || null;
}
if (ok) { pick(); speechSynthesis.onvoiceschanged = pick; }

// iPad は最初のタップの中で一度しゃべらせないと音が出ない
export function unlock() {
  if (!ok) return;
  const u = new SpeechSynthesisUtterance(' ');
  u.volume = 0;
  speechSynthesis.speak(u);
}

// onEnd：言いおわったら1回だけ呼ぶ（終わりの知らせが来ない端末のために、1.6秒でも呼ぶ）
export function speak(word, onEnd) {
  if (!ok) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(word);
  u.lang = 'en-US';
  u.rate = 0.9;
  if (voice) u.voice = voice;
  if (onEnd) {
    let done = false;
    const f = () => { if (!done) { done = true; onEnd(); } };
    u.onend = f; u.onerror = f; setTimeout(f, 1600);
  }
  speechSynthesis.speak(u);
}

// 英語の声があるか（まだ分からないときは null）
export function englishOK() {
  if (!ok) return false;
  const vs = speechSynthesis.getVoices();
  if (!vs.length) return null;
  return vs.some(v => /^en/i.test(v.lang));
}

export function hush() { if (ok) speechSynthesis.cancel(); }
export const canSpeak = ok;
