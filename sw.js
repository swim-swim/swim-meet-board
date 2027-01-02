// オフラインでも全部の機能が動くように、最初に開いたときに必要なものを端末に保存する。
// 開くときは最新を取りに行くが、つながらない・遅い（3秒以上）ときは保存済みを使う（大会会場の弱い電波でも待たされない）
const CACHE = 'swim-meet-board-v1131';
const OCR_CACHE = 'swim-ocr-v1';
const HELP_CACHE = 'swim-help-v1';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'manifest-pad.webmanifest', 'xlsx-0.20.3.min.js', 'icon.svg', 'favicon.ico', 'app-icon-192.png', 'app-icon-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(CORE.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})))));
});
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k.indexOf('swim-meet-board') === 0).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const nav = req.mode === 'navigate';
  const fromCache = () => caches.match(req, { ignoreSearch: nav }).then(r => r || (nav ? caches.match('./') : undefined));
  const net = () => fetch(req).then(res => { if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return res; });
  const path = new URL(req.url).pathname;
  // 取扱説明書（PDF）は専用キャッシュから先に返す。動画・目次はページ側で保存するのでそのまま通す
  if (/\/help\//.test(path)) {
    if (/\.pdf$/i.test(path)) {
      e.respondWith(caches.open(HELP_CACHE).then(c => c.match(req).then(r => r || fetch(req).then(res => {
        if (res && res.status === 200 && res.type !== 'opaque') { const copy = res.clone(); c.put(req, copy).catch(() => {}); }
        return res;
      }))));
    }
    return;
  }
  // 文字認識のモデル・WASM と、PDF を開く部品は変わらないので別のキャッシュから先に返す（200 の完全応答だけ保存）
  if (/\/(?:ocr\/(?:.+\.(?:onnx|wasm|mjs)|ort\.wasm\.min\.js)|pdf\/.+\.mjs)$/.test(path)) {
    e.respondWith(caches.open(OCR_CACHE).then(c => c.match(req).then(r => r || fetch(req).then(res => {
      if (res && res.status === 200 && res.type !== 'opaque') { const copy = res.clone(); c.put(req, copy).catch(() => {}); }
      return res;
    }))));
    return;
  }
  // 変わらない部品（Excel 用）は保存済みを先に使う
  if (/xlsx-[\d.]+\.min\.js$/.test(path)) { e.respondWith(caches.match(req, { ignoreSearch: true }).then(r => r || net())); return; }
  e.respondWith(new Promise(resolve => {
    let done = false;
    const give = r => { if (!done && r) { done = true; resolve(r); return true; } return false; };
    const t = setTimeout(() => { fromCache().then(give); }, 3000);
    net().then(r => { clearTimeout(t); give(r); }).catch(() => fromCache().then(r => { clearTimeout(t); if (!give(r)) give(Response.error()); }));
  }));
});
