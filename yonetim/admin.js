/* Oscar Garage yönetim paneli
   İçerik /api/content üzerinden okunur ve kaydedilir (Netlify Blobs).
   Canlı ortam dışında (önizleme) içerik data/content.json'dan okunur, kaydetme kapalıdır. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const API = '/api';
let C = null, KEY = '', LIVE = false, DIRTY = false, SEC = 'genel', REVIEWS = null;

const ss = {
  get: k => { try { return sessionStorage.getItem(k) || ''; } catch { return ''; } },
  set: (k, v) => { try { v ? sessionStorage.setItem(k, v) : sessionStorage.removeItem(k); } catch {} }
};

function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  if (attrs) for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'text') e.textContent = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null && k !== false) e.append(k.nodeType ? k : document.createTextNode(k));
  return e;
}

/* ---------- durum ---------- */
function status(text, cls = '') { const s = $('#st'); s.textContent = text; s.className = 'st ' + cls; }
function dirty() {
  DIRTY = true;
  $('#save').disabled = !LIVE;
  status(LIVE ? 'Kaydedilmemiş değişiklikler var' : 'Önizleme: kaydetme canlı sitede çalışır', 'dirty');
}
addEventListener('beforeunload', e => { if (DIRTY && LIVE) { e.preventDefault(); e.returnValue = ''; } });

async function api(path, opt = {}) {
  const r = await fetch(API + path, { ...opt, headers: { 'content-type': 'application/json', 'x-admin-key': KEY, ...(opt.headers || {}) } });
  const ct = r.headers.get('content-type') || '';
  const body = ct.includes('json') ? await r.json() : null;
  if (!r.ok || !body) throw Object.assign(new Error((body && body.error) || ('Hata ' + r.status)), { status: r.status, nojson: !body });
  return body;
}

/* ---------- giriş ---------- */
async function tryLogin(pw) {
  KEY = pw;
  try {
    await api('/auth', { method: 'POST', body: '{}' });
    LIVE = true; ss.set('og-key', pw); return true;
  } catch (e) {
    if (e.nojson || e.status === 404) { LIVE = false; return true; } // önizleme: sunucu fonksiyonu yok
    if (e.status === 500) { $('#loginMsg').textContent = 'Sunucuda ADMIN_PASSWORD ayarlı değil. Netlify ortam değişkenlerine ekleyin.'; }
    else $('#loginMsg').textContent = 'Şifre hatalı.';
    $('#loginMsg').className = 'msg err';
    return false;
  }
}

async function loadContent() {
  try { const r = await fetch(API + '/content', { cache: 'no-store' }); if (r.ok && (r.headers.get('content-type') || '').includes('json')) return await r.json(); } catch {}
  const r = await fetch('../data/content.json', { cache: 'no-store' });
  return r.json();
}

async function start() {
  C = await loadContent();
  C.site ||= {}; C.google ||= { rating: '', count: '', reviews: [] }; C.colors ||= [];
  $('#login').hidden = true; $('#appWrap').hidden = false;
  status(LIVE ? 'Kayıtlı' : 'Önizleme: kaydetme canlı sitede çalışır', LIVE ? '' : 'dirty');
  if (LIVE) loadReviews();
  side(); show(SEC);
}

$('#loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  const b = e.submitter || $('#loginForm button'); b.disabled = true;
  if (await tryLogin($('#pw').value)) await start();
  b.disabled = false;
});
$('#logout').addEventListener('click', () => { ss.set('og-key', ''); location.reload(); });
(async () => { const k = ss.get('og-key'); if (k && await tryLogin(k) && LIVE) start(); })();

/* ---------- menü ---------- */
const SECTIONS = [
  ['genel', 'Genel bilgiler'], ['anasayfa', 'Ana sayfa'], ['hizmetler', 'Hizmetler'], ['ppf', 'PPF rehberi'],
  ['urunler', 'Ürünler (COLIN)'], ['maskot', 'Maskot Oscar'], ['yorumlar', 'Yorumlar'], ['renkler', 'Renk kataloğu'], ['seo', 'SEO ve duyuru']
];
function side() {
  const n = $('#side'); n.replaceChildren();
  const pend = REVIEWS ? REVIEWS.filter(r => r.status === 'pending').length : 0;
  for (const [id, label] of SECTIONS) n.append(h('button', { type: 'button', 'aria-current': id === SEC ? 'true' : 'false', onclick: () => show(id) },
    label, id === 'yorumlar' && pend ? h('span', { class: 'badge', text: pend }) : null));
}
function show(id) { SEC = id; side(); const m = $('#main'); m.replaceChildren(...VIEWS[id]()); m.scrollIntoView({ block: 'start' }); scrollTo(0, 0); }

/* ---------- alan yardımcıları ---------- */
function field(obj, key, label, opts = {}) {
  const tag = opts.area ? 'textarea' : (opts.options ? 'select' : 'input');
  const el = h(tag, { type: tag === 'input' ? (opts.type || 'text') : null, placeholder: opts.ph || null, rows: opts.area ? (opts.rows || 4) : null });
  if (opts.options) for (const [v, t] of opts.options) el.append(h('option', { value: v, text: t }));
  el.value = obj[key] ?? '';
  el.addEventListener('input', () => { obj[key] = el.value; dirty(); opts.on && opts.on(el.value); });
  return h('label', { class: 'f' }, label, el, opts.help ? h('small', { text: opts.help }) : null);
}
function check(obj, key, label) {
  const el = h('input', { type: 'checkbox' }); el.checked = !!obj[key];
  el.addEventListener('change', () => { obj[key] = el.checked; dirty(); });
  return h('label', { class: 'chk' }, el, label);
}
function fs(title, ...kids) { return h('fieldset', null, h('legend', { text: title }), ...kids); }
function head(title, hint) { return [h('h2', { text: title }), hint ? h('p', { class: 'hint', text: hint }) : null]; }
const g2 = (...k) => h('div', { class: 'grid2' }, ...k);

function imgField(obj, key, label) {
  const src = v => !v ? '' : (/^(https?:|\/)/.test(v) ? v : '../' + v);
  const pv = h('img', { alt: '', src: src(obj[key]) });
  const t = h('input', { type: 'text', placeholder: 'assets/img/... veya yükleyin' }); t.value = obj[key] || '';
  t.addEventListener('input', () => { obj[key] = t.value; pv.src = src(t.value); dirty(); });
  const file = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', hidden: true });
  const up = h('button', { type: 'button', class: 'btn sm', onclick: () => { if (!LIVE) return alert('Görsel yükleme canlı sitede çalışır.'); file.click(); } }, 'Görsel yükle');
  file.addEventListener('change', async () => {
    const f = file.files[0]; if (!f) return;
    up.disabled = true; up.textContent = 'Yükleniyor…';
    try {
      const data = await shrink(f);
      const r = await api('/upload', { method: 'POST', body: JSON.stringify({ name: f.name.replace(/\.[^.]+$/, ''), type: data.type, data: data.b64 }) });
      obj[key] = r.url; t.value = r.url; pv.src = r.url; dirty();
    } catch (e) { alert('Yüklenemedi: ' + e.message); }
    up.disabled = false; up.textContent = 'Görsel yükle'; file.value = '';
  });
  return h('div', { class: 'f' }, label, h('div', { class: 'img-f' }, pv, t, up, file));
}
// Büyük fotoğrafları tarayıcıda 1800 px'e küçültüp JPEG yapar
function shrink(f) {
  return new Promise((res, rej) => {
    const img = new Image(), u = URL.createObjectURL(f);
    img.onload = () => {
      const s = Math.min(1, 1800 / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      const x = c.getContext('2d'); x.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
      const type = f.type === 'image/png' && s === 1 ? 'image/png' : 'image/jpeg';
      const b64 = c.toDataURL(type, .86).split(',')[1];
      res({ type, b64 });
    };
    img.onerror = () => rej(new Error('görsel okunamadı'));
    img.src = u;
  });
}

// Liste düzenleyici: ekle / sil / yukarı / aşağı
function list(arr, title, render, blank, addLabel = 'Ekle') {
  const box = h('div');
  const draw = () => {
    box.replaceChildren(...arr.map((it, i) => {
      const t = typeof title === 'function' ? title(it, i) : `${title} ${i + 1}`;
      const mv = d => { const j = i + d; if (j < 0 || j >= arr.length) return; [arr[i], arr[j]] = [arr[j], arr[i]]; dirty(); draw(); };
      return h('div', { class: 'item' },
        h('div', { class: 'item-h' }, h('b', { text: t }),
          h('button', { type: 'button', class: 'btn sm', 'aria-label': 'Yukarı taşı', onclick: () => mv(-1), disabled: i === 0 }, '↑'),
          h('button', { type: 'button', class: 'btn sm', 'aria-label': 'Aşağı taşı', onclick: () => mv(1), disabled: i === arr.length - 1 }, '↓'),
          h('button', { type: 'button', class: 'btn sm del', onclick: () => { if (confirm('Silinsin mi?')) { arr.splice(i, 1); dirty(); draw(); } } }, 'Sil')),
        ...[render(it, i, arr)].flat());
    }), h('button', { type: 'button', class: 'btn sm', onclick: () => { arr.push(blank()); dirty(); draw(); } }, '+ ' + addLabel));
  };
  draw(); return box;
}
// Düz metin listesi (her satır bir madde)
function lines(obj, key, label, help) {
  const el = h('textarea', { rows: Math.max(4, (obj[key] || []).length + 1) });
  el.value = (obj[key] || []).join('\n');
  el.addEventListener('input', () => { obj[key] = el.value.split('\n').map(s => s.trim()).filter(Boolean); dirty(); });
  return h('label', { class: 'f' }, label, el, h('small', { text: help || 'Her satır bir madde.' }));
}

/* ---------- bölümler ---------- */
const ICONS = [['shield', 'Kalkan'], ['matte', 'Mat'], ['palette', 'Renk paleti'], ['front', 'Araç önü'], ['parts', 'Parçalar'], ['sparkle', 'Parıltı']];
const VIEWS = {
  genel() {
    const s = C.site; s.hours ||= [];
    return [...head('Genel bilgiler', 'Telefon, WhatsApp, adres, saatler ve sosyal medya; sitenin her yerinde bu bilgiler kullanılır.'),
      fs('Firma', g2(field(s, 'name', 'Firma adı'), field(s, 'tagline', 'Alt başlık')), field(s, 'slogan', 'Slogan')),
      fs('İletişim',
        g2(field(s, 'phone', 'Telefon (görünen)', { ph: '0533 141 58 98' }),
           field(s, 'whatsapp', 'WhatsApp numarası', { ph: '905331415898', help: 'Başında 90 olacak şekilde, boşluksuz.' })),
        g2(field(s, 'email', 'E-posta', { type: 'email' }), field(s, 'web', 'Web adresi')),
        field(s, 'address', 'Adres', { area: true, rows: 2 }),
        field(s, 'mapsUrl', 'Yol tarifi bağlantısı', { help: 'Google Haritalar’da işletmenizi açıp “Paylaş” bağlantısını yapıştırın.' }),
        field(s, 'mapsEmbed', 'Harita gömme adresi', { help: 'Google Haritalar > Paylaş > Harita yerleştir içindeki src="..." adresi.' }),
        g2(field(s, 'instagram', 'Instagram bağlantısı'), field(s, 'instagramHandle', 'Instagram kullanıcı adı'))),
      fs('Çalışma saatleri', list(s.hours, (it) => it.days || 'Gün', it => g2(field(it, 'days', 'Günler', { ph: 'Pazartesi – Cumartesi' }), field(it, 'time', 'Saat', { ph: '08:30 – 18:30 veya Kapalı' })), () => ({ days: '', time: '' }), 'Satır ekle'),
        h('p', { class: 'hint', text: '“Şu an açık” etiketi bu saatlerden hesaplanır. Gün aralığını “Pazartesi – Cumartesi”, kapalı günü “Kapalı” yazın.' })),
      fs('Alt bilgi', field(s, 'footerNote', 'İmza satırı'))];
  },
  seo() {
    const s = C.site; s.announcement ||= { on: false, text: '' };
    return [...head('SEO ve duyuru', 'Google’da görünen başlık ve açıklama; sitenin üstünde çıkan duyuru şeridi.'),
      fs('Arama motoru', field(s, 'seoTitle', 'Sayfa başlığı', { help: 'En fazla 60 karakter önerilir.' }), field(s, 'seoDescription', 'Açıklama', { area: true, rows: 3, help: 'En fazla 160 karakter önerilir.' })),
      fs('Duyuru şeridi', check(s.announcement, 'on', 'Duyuruyu göster'), field(s.announcement, 'text', 'Duyuru metni', { ph: 'Örn. Bayram süresince kapalıyız.' }))];
  },
  anasayfa() {
    C.hero ||= {}; C.why ||= []; C.warranty ||= {};
    return [...head('Ana sayfa', 'İntronun altında açılan tanıtım metni, “neden biz” kartları ve garanti kutusu.'),
      fs('Karşılama', field(C.hero, 'title', 'Başlık'), field(C.hero, 'text', 'Metin', { area: true })),
      fs('Neden Oscar Garage', list(C.why, it => it.title || 'Kart', it => [field(it, 'title', 'Başlık'), field(it, 'text', 'Metin', { area: true, rows: 3 })], () => ({ title: '', text: '' }), 'Kart ekle')),
      fs('Garanti', field(C.warranty, 'title', 'Başlık'), field(C.warranty, 'text', 'Metin', { area: true }), imgField(C.warranty, 'img', 'Garanti kartı görseli')),
    ];
  },
  hizmetler() {
    C.services ||= [];
    return [...head('Hizmetler', 'Ana sayfadaki hizmet kartları ve randevu formundaki hizmet listesi.'),
      list(C.services, it => it.title || 'Hizmet', it => [
        g2(field(it, 'title', 'Hizmet adı'), field(it, 'icon', 'Simge', { options: ICONS })),
        field(it, 'short', 'Kısa açıklama', { area: true, rows: 2 }),
        field(it, 'body', 'Detay', { area: true }),
        field(it, 'price', 'Fiyat notu', { ph: 'Fiyat için WhatsApp’tan yazın.' })],
        () => ({ id: 's' + Date.now().toString(36), icon: 'shield', title: '', short: '', body: '', price: '' }), 'Hizmet ekle')];
  },
  ppf() {
    const p = (C.ppf ||= {}); p.layers ||= []; p.steps ||= []; p.faq ||= [];
    return [...head('PPF rehberi', 'Ana sayfadaki PPF bölümü ve “PPF Kaplama” sayfasının tamamı.'),
      fs('Giriş', field(p, 'title', 'Başlık'), field(p, 'intro', 'Açıklama', { area: true, rows: 5 })),
      fs('Neye karşı korur?', lines(p, 'protects', 'Maddeler')),
      fs('Filmin katmanları', list(p.layers, it => it.title || 'Katman', it => [field(it, 'title', 'Katman'), field(it, 'text', 'Açıklama', { area: true, rows: 2 })], () => ({ title: '', text: '' }), 'Katman ekle')),
      fs('Uygulama adımları', list(p.steps, (it, i) => `${i + 1}. ${it.title || 'Adım'}`, it => [field(it, 'title', 'Adım'), field(it, 'text', 'Açıklama', { area: true, rows: 3 })], () => ({ title: '', text: '' }), 'Adım ekle')),
      fs('Bakım önerileri', lines(p, 'care', 'Öneriler')),
      fs('Sık sorulan sorular', list(p.faq, it => it.q || 'Soru', it => [field(it, 'q', 'Soru'), field(it, 'a', 'Cevap', { area: true, rows: 3 })], () => ({ q: '', a: '' }), 'Soru ekle'))];
  },
  urunler() {
    C.products ||= [];
    return [...head('Ürünler', 'COLIN film serileri ve teknik özellikleri.'),
      list(C.products, it => it.name || 'Ürün', it => [
        field(it, 'name', 'Ürün adı'), imgField(it, 'img', 'Ürün görseli'),
        g2(field(it, 'finish', 'Görünüm'), field(it, 'base', 'Ana malzeme')),
        g2(field(it, 'adhesive', 'Yapışkan'), field(it, 'micron', 'Kalınlık (mikron)')),
        field(it, 'thickness', 'Kalınlık (mil)'),
        lines(it, 'features', 'Özellikler')],
        () => ({ name: '', img: '', finish: '', base: '', adhesive: '', micron: '', thickness: '', features: [] }), 'Ürün ekle')];
  },
  maskot() {
    const m = (C.mascot ||= { title: '', text: '', tips: [] });
    return [...head('Maskot Oscar', 'Ana sayfadaki animasyonlu Oscar bölümü. Ziyaretçi Oscar’a dokundukça sıradaki ipucunu konuşma balonunda söyler.'),
      fs('Metin', field(m, 'title', 'Başlık'), field(m, 'text', 'Açıklama', { area: true })),
      fs('Oscar’ın ipuçları', lines(m, 'tips', 'İpuçları', 'Her satır bir ipucu. Kısa tutun (bir cümle).'))];
  },
  yorumlar() {
    const g = C.google; g.reviews ||= [];
    const siteBox = h('div');
    drawReviews(siteBox);
    return [...head('Yorumlar', 'Sitemizden gelen yorumlar onayınızdan sonra yayınlanır. Google yorumlarını buraya elle ekleyebilirsiniz.'),
      fs('Sitemizden gelen yorumlar', siteBox),
      fs('Google puanı',
        g2(field(g, 'rating', 'Puan', { ph: '4,9' }), field(g, 'count', 'Yorum sayısı', { ph: '120' })),
        field(C.site, 'googleReviewsUrl', 'Google yorum bağlantısı', { help: 'Google işletme profilinizdeki “Yorum iste” bağlantısı en iyisidir.' }),
        h('p', { class: 'hint', text: 'Puan ve sayıyı Google profilinizde gördüğünüz değerlerle aynı tutun.' })),
      fs('Google yorumları (seçtikleriniz)',
        list(g.reviews, it => it.name || 'Yorum', it => [
          g2(field(it, 'name', 'Ad'), field(it, 'rating', 'Puan', { options: [['5', '5'], ['4', '4'], ['3', '3'], ['2', '2'], ['1', '1']] })),
          field(it, 'text', 'Yorum', { area: true, rows: 3 }), field(it, 'date', 'Tarih', { ph: 'Kasım 2026' })],
          () => ({ name: '', rating: '5', text: '', date: '' }), 'Google yorumu ekle'),
        h('p', { class: 'hint', text: 'Yalnızca Google’da gerçekten yazılmış yorumları, yazıldığı gibi ekleyin.' }))];
  },
  renkler() { return colorsView(); }
};

/* ---------- site yorumları ---------- */
async function loadReviews() {
  try { REVIEWS = (await api('/reviews?all=1')).reviews; } catch { REVIEWS = []; }
  side(); if (SEC === 'yorumlar') show('yorumlar');
}
function drawReviews(box) {
  if (!LIVE) return box.append(h('p', { class: 'hint', text: 'Site yorumları canlı sitede burada listelenir.' }));
  if (!REVIEWS) return box.append(h('p', { class: 'hint', text: 'Yükleniyor…' }));
  if (!REVIEWS.length) return box.append(h('p', { class: 'hint', text: 'Henüz yorum yok.' }));
  const L = { pending: 'Onay bekliyor', approved: 'Yayında', hidden: 'Gizli' };
  const order = { pending: 0, approved: 1, hidden: 2 };
  for (const r of [...REVIEWS].sort((a, b) => order[a.status] - order[b.status])) {
    const set = async st => { try { await api('/reviews', { method: 'PATCH', body: JSON.stringify({ id: r.id, status: st }) }); r.status = st; side(); show('yorumlar'); } catch (e) { alert(e.message); } };
    box.append(h('div', { class: 'rv' },
      h('div', { class: 'meta' }, h('b', { text: r.name }), r.car ? h('span', { text: r.car }) : null, h('span', { 'aria-label': r.rating + ' yıldız', text: '★'.repeat(r.rating) }), h('span', { class: 'pill ' + r.status, text: L[r.status] }), h('small', { text: r.date })),
      h('p', { text: r.text }),
      h('div', { class: 'acts' },
        r.status !== 'approved' ? h('button', { type: 'button', class: 'btn sm gold', onclick: () => set('approved') }, 'Yayınla') : null,
        r.status !== 'hidden' ? h('button', { type: 'button', class: 'btn sm', onclick: () => set('hidden') }, 'Gizle') : null,
        h('button', { type: 'button', class: 'btn sm del', onclick: async () => { if (!confirm('Yorum kalıcı olarak silinsin mi?')) return; try { await api('/reviews?id=' + encodeURIComponent(r.id), { method: 'DELETE' }); REVIEWS = REVIEWS.filter(x => x.id !== r.id); side(); show('yorumlar'); } catch (e) { alert(e.message); } } }, 'Sil'))));
  }
}

/* ---------- renk kataloğu ---------- */
const hex2rgb = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16));
const rgb2hex = (r, g, b) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase();
const cmyk2rgb = (c, m, y, k) => [c, m, y].map(v => 255 * (1 - v / 100) * (1 - k / 100));
function rgb2cmyk(r, g, b) {
  const k = 1 - Math.max(r, g, b) / 255; if (k >= 1) return [0, 0, 0, 100];
  return [r, g, b].map(v => Math.round((1 - v / 255 - k) / (1 - k) * 100)).concat(Math.round(k * 100));
}
function colorsView() {
  const arr = C.colors;
  return [...head('Renk kataloğu', 'Buraya eklediğiniz renkler intro’daki “Renk Seç” kataloğunda “Özel renkler” olarak çıkar. HEX, RGB veya CMYK ile girebilirsiniz.'),
    list(arr, it => it.name || 'Renk', it => {
      it.hex ||= '#3A6EA5'; it.finish ||= 'gloss'; it.id ||= 'c' + Date.now().toString(36);
      const sw = h('span', { style: 'background:' + it.hex });
      const out = h('div', { class: 'f' });
      let mode = 'hex';
      const modes = h('div', { class: 'modes', role: 'group', 'aria-label': 'Renk giriş biçimi' });
      const drawIn = () => {
        modes.replaceChildren(...[['hex', 'HEX'], ['rgb', 'RGB'], ['cmyk', 'CMYK']].map(([m, t]) =>
          h('button', { type: 'button', class: 'btn sm', 'aria-pressed': String(m === mode), onclick: () => { mode = m; drawIn(); } }, t)));
        const set = hx => { if (!/^#[0-9A-F]{6}$/i.test(hx)) return; it.hex = hx.toUpperCase(); sw.style.background = it.hex; info.textContent = desc(); dirty(); };
        const num = (lab, v, max, on) => { const e = h('input', { type: 'number', min: 0, max, value: v, inputmode: 'numeric' }); e.addEventListener('input', on); return h('label', { class: 'f' }, lab, e); };
        let body;
        if (mode === 'hex') {
          const t = h('input', { type: 'text', value: it.hex, maxlength: 7, placeholder: '#RRGGBB' });
          const pick = h('input', { type: 'color', value: it.hex, 'aria-label': 'Renk seçici', style: 'width:60px;padding:4px' });
          t.addEventListener('input', () => { let v = t.value.trim(); if (!v.startsWith('#')) v = '#' + v; set(v); if (/^#[0-9A-F]{6}$/i.test(v)) pick.value = v; });
          pick.addEventListener('input', () => { t.value = pick.value.toUpperCase(); set(pick.value); });
          body = h('label', { class: 'f' }, 'HEX kodu', h('div', { class: 'img-f' }, t, pick));
        } else if (mode === 'rgb') {
          const v = hex2rgb(it.hex); const ins = [];
          const on = () => set(rgb2hex(...ins.map(e => +e.querySelector('input').value || 0)));
          ['R', 'G', 'B'].forEach((l, i) => ins.push(num(l, v[i], 255, on)));
          body = h('div', { class: 'grid2', style: 'grid-template-columns:repeat(3,minmax(0,1fr))' }, ...ins);
        } else {
          const v = rgb2cmyk(...hex2rgb(it.hex)); const ins = [];
          const on = () => set(rgb2hex(...cmyk2rgb(...ins.map(e => Math.min(100, +e.querySelector('input').value || 0)))));
          ['C %', 'M %', 'Y %', 'K %'].forEach((l, i) => ins.push(num(l, v[i], 100, on)));
          body = h('div', { class: 'grid2', style: 'grid-template-columns:repeat(4,minmax(0,1fr))' }, ...ins);
        }
        out.replaceChildren(modes, body);
      };
      const desc = () => { const [r, g, b] = hex2rgb(it.hex), [c, m, y, k] = rgb2cmyk(r, g, b); return `${it.hex} · RGB ${r}, ${g}, ${b} · CMYK ${c}, ${m}, ${y}, ${k}`; };
      const info = h('small', { text: desc() });
      drawIn();
      return [g2(field(it, 'name', 'Renk adı', { ph: 'Örn. Nardo Gri' }), field(it, 'code', 'Katalog kodu', { ph: 'Örn. CR-112' })),
        field(it, 'finish', 'Yüzey', { options: [['gloss', 'Parlak'], ['satin', 'Saten'], ['matte', 'Mat'], ['chrome', 'Krom']] }),
        out, h('div', { class: 'sw' }, sw, info),
        h('p', { class: 'hint', text: 'Not: CMYK baskı için bir renk sistemidir; ekranda RGB’ye çevrilerek yaklaşık gösterilir.' })];
    }, () => ({ id: 'c' + Date.now().toString(36), name: '', code: '', finish: 'gloss', hex: '#3A6EA5' }), 'Renk ekle')];
}

/* ---------- kaydet / yedek ---------- */
$('#save').addEventListener('click', async () => {
  const b = $('#save'); b.disabled = true; status('Kaydediliyor…');
  try {
    await api('/content', { method: 'PUT', body: JSON.stringify(C) });
    DIRTY = false; status('Kaydedildi. Site güncellendi.', 'ok');
  } catch (e) {
    b.disabled = false; status('Kaydedilemedi: ' + e.message, 'err');
    if (e.status === 401) { ss.set('og-key', ''); alert('Oturum düştü, lütfen tekrar giriş yapın.'); }
  }
});
$('#backup').addEventListener('click', () => {
  const a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(C, null, 2)], { type: 'application/json' })), download: 'oscar-garage-icerik-' + new Date().toISOString().slice(0, 10) + '.json' });
  document.body.append(a); a.click(); a.remove();
});
$('#restore').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return;
  try { const d = JSON.parse(await f.text()); if (!d.site) throw 0; if (!confirm('Yedekteki içerik yüklensin mi? Kaydet’e basana kadar site değişmez.')) return; C = d; C.google ||= { reviews: [] }; C.colors ||= []; dirty(); show(SEC); }
  catch { alert('Bu dosya geçerli bir yedek değil.'); }
  e.target.value = '';
});
})();
