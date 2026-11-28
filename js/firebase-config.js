// ===== クラスランキングの保存先（Firebase Realtime Database） =====
// 早押しクイズと同じ Firebase（hayaoshi-quiz-635b7）の「eigorun」の場所を使う。
// ルールは早押しクイズ5年のフォルダの database.rules.json（えいごランの分も入っている）を貼る。
// 中身を空にすると「テストモード」になり、ランキングはこのiPadの中だけに残ります。
window.EIGORUN_FIREBASE = {
  apiKey: 'AIzaSyDPJyWBzkkFFMsVXLtmbwX-Z9OIEL2mtOo',
  authDomain: 'hayaoshi-quiz-635b7.firebaseapp.com',
  databaseURL: 'https://hayaoshi-quiz-635b7-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'hayaoshi-quiz-635b7',
  storageBucket: 'hayaoshi-quiz-635b7.firebasestorage.app',
  messagingSenderId: '1084024224289',
  appId: '1:1084024224289:web:67f8bccf96c13690e54160',
};
