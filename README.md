# English RUN（えいごラン）

小5・6向けの英単語ランゲーム。学校の iPad（横画面）で遊ぶ。ビルドなし・素の HTML/CSS/JS。

## 動かし方
- このフォルダを静的サーバーで開く（例：`python -m http.server 8832`）→ `http://localhost:8832/`
- Claude の確認用サーバーは `~/.claude/launch.json` の `eigo-run`（ポート8832）

## ファイル
- `index.html` … 画面（走る・結果・タイトル・キャラえらび・なまえ登録・ランキング・一時停止・横にしてね）
- `css/style.css` … 見た目（色・文字は docs/05-design-system.md）
- `js/main.js` … ゲームの進み方。速さや問題の時間は先頭の `CFG` で調整
- `js/world.js` … 2D の山道（景色5層・道と崖・障害物・砂ぼこり）
- `js/chars.js` … キャラ13体（ひと4・どうぶつ4・ロボット3・ふしぎ2）。すべてオリジナル
- `js/words.js` … 単語201語（9ジャンル）
- `js/speech.js` … 英語の読み上げ（iPad の読み上げ機能）
- `js/store.js` … クラスランキングの保存（Firebase／テストモード）
- `js/firebase-config.js` … Firebase の設定。**空のままだとテストモード**（ランキングはその iPad の中だけ）

## ランキング（Firebase）
- 保存場所：`eigorun/rank/{クラスの あいことば}/m{モード}/{ニックネーム}` = `{ name, best, char, uid, at }`
- ランキングにのるのは「ぜんぶ」で走った記録だけ
- ルールは `docs/firebase-rules-eigorun.json`（Realtime Database のルールに足す）

## 確認用
- `window.__run.tick(秒)` … 画面が隠れていても時間を進められる
- `window.__run.correct()` / `wrong()` … 正しい答え／まちがいをえらぶ
