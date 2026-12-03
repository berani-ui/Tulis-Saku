// Tulis Saku – penyimpan offline & penerima file. Created by ALF KEREN
// Naikkan nomor versi ini setiap kali index.html diperbarui.
const VERSI = 'tulis-saku-v2';
const FILE = [
  './', 'index.html', 'manifest.json', 'ikon-192.png', 'ikon-512.png',
  'https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js',
  'https://cdn.jsdelivr.net/npm/docx@8.5.0/build/index.umd.js',
  'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js'
];
self.addEventListener('install', e => {
  // simpan satu per satu: kalau satu gagal (mis. sinyal putus), yang lain tetap tersimpan
  e.waitUntil(caches.open(VERSI).then(c => Promise.all(FILE.map(f => c.add(f).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== VERSI && n !== 'ts-terima').map(n => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  // file yang dibagikan dari aplikasi lain (WhatsApp, pengelola file) → "Bagikan ke Tulis Saku"
  if (e.request.method === 'POST' && url.pathname.endsWith('/terima-berkas')) {
    e.respondWith((async () => {
      try {
        const fd = await e.request.formData();
        const f = fd.getAll('berkas').find(x => x && x.name);
        if (f) {
          const c = await caches.open('ts-terima');
          await c.put('./berkas-masuk', new Response(f, { headers: { 'Content-Type': f.type || 'application/octet-stream', 'X-Nama': encodeURIComponent(f.name) } }));
        }
      } catch (err) {}
      return Response.redirect('./index.html?terima=1', 303);
    })());
    return;
  }
  if (e.request.method !== 'GET') return;
  if (url.origin === location.origin) {
    // halaman sendiri: coba internet dulu (agar dapat versi terbaru), kalau offline pakai simpanan
    e.respondWith(fetch(e.request).then(r => { const salin = r.clone(); caches.open(VERSI).then(c => c.put(e.request, salin)); return r; })
      .catch(() => caches.match(e.request, {ignoreSearch: true}).then(r => r || caches.match('index.html'))));
  } else {
    // pustaka & huruf dari CDN: pakai simpanan dulu (cepat & offline), simpan yang baru diunduh
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => {
      if (res.ok || res.type === 'opaque') { const salin = res.clone(); caches.open(VERSI).then(c => c.put(e.request, salin)); }
      return res;
    })));
  }
});
