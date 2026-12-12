// オフライン用：アプリ本体とFirebaseのプログラムを端末に保存する
// 中身を更新したら VERSION の数字を上げると、各端末が新しいものに入れ替わります
const VERSION = "jfnavi-v10";
const SHELL = ["./", "./index.html", "./app.js", "./styles.css", "./config.js", "./data.js", "./manifest.webmanifest", "./icon-180.png", "./icon-192.png"];
const FB = "https://www.gstatic.com/firebasejs/";

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // Firebaseのプログラム（版番号つきで中身が変わらない）→ 保存したものを優先
  if (req.url.startsWith(FB)) {
    e.respondWith(caches.open(VERSION).then(async (c) => {
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) c.put(req, res.clone());
      return res;
    }));
    return;
  }
  if (url.origin !== location.origin) return; // データ通信（Firestore）はFirebase側で端末保存される
  // 同じサイトのファイル → ネット優先、だめなら保存したもの
  e.respondWith(fetch(req).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
    return res;
  }).catch(async () => (await caches.match(req, { ignoreSearch: true })) || caches.match("./index.html")));
});
