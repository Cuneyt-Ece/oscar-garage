# Oscar Garage – canlıya alma

Site: www.oscargarage.com.tr · Yönetim paneli: www.oscargarage.com.tr/yonetim/

## 1. GitHub
1. GitHub'da yeni bir depo aç (örn. `oscar-garage`, Private olabilir).
2. Bu klasörün içindeki her şeyi depoya yükle (Add file > Upload files, klasör yapısını bozmadan).

## 2. Netlify
1. Netlify > Add new site > Import an existing project > GitHub > `oscar-garage`.
2. Build ayarları otomatik gelir (`netlify.toml`). Build command boş, publish `.`.
3. Site configuration > Environment variables:
   - `ADMIN_PASSWORD` = yönetim paneli şifresi (en az 12 karakter, kimseyle paylaşma)
   - (isteğe bağlı) `TELEGRAM_BOT_TOKEN` ve `TELEGRAM_CHAT_ID` = yeni yorum gelince Telegram bildirimi
4. Deploys > Trigger deploy.

## 3. Alan adı (Natro)
1. Netlify > Domain management > Add domain > `oscargarage.com.tr` (www ile birlikte).
2. Natro DNS'te:
   - `www` için CNAME → `<site-adi>.netlify.app`
   - kök alan (`@`) için A kaydı → `75.2.60.5`
3. Netlify'da HTTPS (Let's Encrypt) otomatik açılır, birkaç saat sürebilir.
4. **Mail kayıtlarına (MX) dokunma**: info@oscargarage.com.tr Natro'da çalışmaya devam eder.

## 4. Yönetim paneli
- `/yonetim/` adresinden şifreyle girilir; sitenin içinde bağlantısı yoktur, Google'da da listelenmez.
- Her şey düzenlenebilir: iletişim bilgileri, saatler, duyuru, SEO, ana sayfa metinleri, hizmetler, PPF rehberi, COLIN ürünleri, galeri fotoğrafları, yorumlar, renk kataloğu (HEX/RGB/CMYK).
- "Kaydet"e basınca site anında güncellenir. "Yedek indir" ile içerik dosyası alınabilir.

## 5. Yorumlar
- Sitedeki form ile gelen yorumlar **onay bekler**, panelden "Yayınla" denince görünür.
- Google yorumları için panelde Google puanı, yorum sayısı ve seçilen Google yorumları elle girilir. Sadece Google'da gerçekten yazılmış yorumlar eklenmeli.
- "Google'da gör ve yorum yaz" bağlantısı için Google İşletme Profili'ndeki "Yorum iste" linkini panele yapıştır.

## 6. Son kontroller
- Google Search Console'a `https://www.oscargarage.com.tr/sitemap.xml` ekle.
- Google İşletme Profili'ne web sitesi olarak www.oscargarage.com.tr yaz.
