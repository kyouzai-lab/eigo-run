// 効果音（ファイルなし・その場で音を作る）。英語の声をじゃましないように小さめ・短め
let ctx = null;
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
// iPad は指でさわった中で一度鳴らす準備をしないと音が出ない
addEventListener('pointerdown', () => ac(), { once: true, capture: true });

// 1つの音：f1 から f2 へ高さを変える
function tone({ f1, f2 = f1, dur, type = 'sine', vol = 0.12, at = 0 }) {
  const a = ac(); if (!a) return;
  const t = a.currentTime + at;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f1, t);
  o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t); o.stop(t + dur + 0.02);
}

export const sfx = {
  // ジャンプ：ひゅっと上がる
  jump() { tone({ f1: 320, f2: 760, dur: 0.16, type: 'triangle', vol: 0.08 }); },
  // つまずく：ぼすっ
  trip() { tone({ f1: 180, f2: 60, dur: 0.28, type: 'square', vol: 0.07 }); },
  // がけに落ちる：ひゅーんと下がる
  fall() { tone({ f1: 700, f2: 90, dur: 0.7, type: 'triangle', vol: 0.09 }); },
  // 新記録：ド・ミ・ソ・ド
  record() { [523, 659, 784, 1047].forEach((f, i) => tone({ f1: f, dur: i === 3 ? 0.45 : 0.14, type: 'triangle', vol: 0.11, at: i * 0.12 })); },
};
