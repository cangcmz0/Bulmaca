# Play Store'a yükleme rehberi

Oyun teknik olarak hazır. Bu rehber, Play Console'da senin yapman gereken adımları sırasıyla anlatıyor.

## Hazır olanlar

| | Durum |
|---|---|
| Hedef API | Android 16 (API 36), Play'in şu anki kuralı |
| Paket | `release/Patikac-1.6.0.aab`, yükleme anahtarıyla imzalı |
| Paket adı | `com.patikac.game` (ilk yüklemeden sonra **asla değişmez**) |
| Sürüm | 1.6.0 (versionCode 28) |
| Reklam | AdMob ödüllü ve geçiş reklamları, Google'ın AB onay formuyla birlikte. **Şimdilik test kimlikleriyle geliyor.** |
| Satın alma | Google Play Billing 9.1: 5 ürün, oyun içi mağaza ve satın alımların geri yüklenmesi |
| Simge, açılış ekranı, mağaza görselleri | `store/` klasöründe |
| Mağaza metinleri | `store/listing.md` (Türkçe ve İngilizce) |
| Gizlilik politikası | `docs/privacy-policy.html` |

> ⚠️ **Yükleme anahtarı:** `release/upload-keystore.jks` ve `release/KEYSTORE-BILGILERI.txt` git'te yok, sana ayrıca verildi. İkisini güvenli bir yere yedekle.

---

## 1. Geliştirici hesabı
1. https://play.google.com/console adresinden hesap aç (tek seferlik 25$).
2. Kimlik doğrulamasını tamamla (kimlik ve adres, birkaç gün sürebilir).
3. **Kişisel hesaplarda kural:** Production'a çıkmadan önce **en az 12 test kullanıcısıyla, aralıksız 14 gün kapalı test** zorunlu. Bu yüzden kapalı teste hemen başla (5. adım).

## 2. Gizlilik politikası ve kullanım koşulları
**Oyunun içinde:** iki belge 1.5.0'dan itibaren uygulamanın içine gömülü (`public/legal/`). **Ayarlar → Gizlilik politikası / Kullanım koşulları** internet olmadan da açılıyor.

**Play Console için herkese açık bir adres gerekiyor.** GitHub deposu özel olduğu için `github.com/...` bağlantıları başkalarında 404 veriyor; Play bu yüzden güncellemeyi reddedebilir. En kolay yol, Google Sites (ücretsiz):
1. sites.google.com → **Boş site** → başlık: `Patikaç Gizlilik Politikası`.
2. `release/Patikac-Gizlilik-Politikasi-Google-Sites.txt` içeriğini yapıştır → **Yayınla** (herkese açık).
3. Aynısını kullanım koşulları için yap (`release/Patikac-Kullanim-Kosullari-Google-Sites.txt`).
4. Gizlilik sayfasının adresini **Uygulama içeriği → Gizlilik politikası** alanına yaz. Gizli sekmede açılıp açılmadığını kontrol et.
Metinler `PRIVACY.md` ve `TERMS.md` dosyalarında; değişiklikten sonra `python3 scripts/make-legal.py` HTML ve düz metin kopyaları yeniden üretir.

## 3. AdMob (gerçek reklam geliri için)
1. https://admob.google.com adresinden hesap aç, ödeme bilgilerini gir.
2. **Uygulamalar → Uygulama ekle → Android**. "Mağazada yayınlandı mı?" sorusuna şimdilik **Hayır** de, yayından sonra Play ile bağlarsın.
3. İki reklam birimi oluştur:
   - **Ödüllü (Rewarded)**: adı "rewarded" olabilir.
   - **Geçiş (Interstitial)**: adı "interstitial" olabilir.
4. **Gizlilik ve mesajlaşma → GDPR**: AB onay mesajı oluşturup bu uygulamaya bağla. Oyundaki onay formu buradan beslenir.
5. Kimlikleri oyuna tek komutla gir:
   ```bash
   npm run set-admob -- ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY ca-app-pub-XXXXXXXXXXXXXXXX/RRRRRRRRRR ca-app-pub-XXXXXXXXXXXXXXXX/IIIIIIIIII
   ```
   Sıra: uygulama kimliği (`~` içerir), ödüllü birim, geçiş birimi.
6. Yeni paketi derle (bunu ben de yapabilirim, kimlikleri göndermen yeter).
7. **Kendi reklamlarına asla tıklama.** AdMob hesabı kapanabilir. Test için telefonunu AdMob'da "test cihazı" olarak ekle.

> Test kimlikleriyle yayınlanan sürüm sadece "Test Ad" gösterir ve **para kazandırmaz.** Kapalı test için sorun değil. Production'dan önce gerçek kimliklerle yeniden derle.

## 4. Uygulama içi ürünler ve fiyatlar
Play Console → **Para kazanma → Ürünler → Uygulama içi ürünler → Ürün oluştur**. Bu menü, ilk AAB yüklendikten sonra açılır. Ürün kimlikleri koddakiyle **birebir aynı** olmalı:

| Ürün kimliği | Ad | Tür | Varsayılan fiyat (USD) | Türkiye fiyatı (elle gir) |
|---|---|---|---|---|
| `starter_pack` | Başlangıç Paketi: Reklamsız + 60 ipucu | Tek seferlik | **$3.99** | **₺109,99** |
| `remove_ads` | Reklamsız + 10 ipucu | Tek seferlik | **$2.99** | **₺89,99** |
| `hints_15` | 15 ipucu | Tek seferlik (oyun tekrar tekrar alınmasını sağlar) | **$0.99** | **₺29,99** |
| `hints_60` | 60 ipucu (en popüler) | Tek seferlik | **$2.99** | **₺79,99** |
| `hints_200` | 200 ipucu (en avantajlı) | Tek seferlik | **$6.99** | **₺179,99** |

**Ürün açıklaması** (Play her ürün için kısa bir açıklama ister):
- `starter_pack`: "Bütün reklamlar kalkar, reklamlı ödüller reklamsız gelir. Üstüne 60 ipucu." / "Removes every ad; ad rewards come without ads. Plus 60 hints."
- `remove_ads`: "Bütün reklamlar kalkar, reklamlı ödüller reklamsız gelir. Üstüne 10 ipucu." / "Removes every ad; ad rewards come without ads. Plus 10 hints."
- İpucu paketleri: "{n} ipucu: ipucu, geri alma, +1 can, +30 sn için." / "{n} hints: for hints, undo, +1 life, +30 sec."

**Reklamsız ne yapar:** Satın alan kişi **hiç reklam görmez**. Geçiş reklamı yok, ödüllü reklam yok, reklam SDK'sı ve onay penceresi hiç açılmaz. Reklamla verilen ödüller "🎁" düğmesiyle reklamsız verilir: ipucu düğmesinden günde 3 kez +2 ipucu, bölüm başına 3 kurtarma (+1 can, +30 sn, geri al, hepsini uyandır), günlük hediye ve boss ödülü hep 3 katı, kazanma bonusları ve koleksiyondaki +5 ⭐ (günde 3) ücretsiz.

**Nasıl girilir:**
1. Her ürün için varsayılan fiyatı **USD** olarak gir ve **"Döviz kurlarına göre diğer ülkelerin fiyatlarını ayarla"** seçeneğini kullan. Play diğer ülkeleri yerel alım gücüne göre otomatik fiyatlandırır.
2. Ardından **Türkiye** satırını bulup tablodaki TL fiyatını elle yaz. Otomatik çeviri kura bakar (~$1 = ₺52), bu da Türkiye için pahalı kalır.
3. Ürünü **Etkin** yap.

**Fiyatlar neden böyle:**
- **Reklamsız $2.99:** Türün ortası. Rakip bulmaca oyunlarında 2,99-4,99 $ arası en yaygın fiyat.
- **İpucu merdiveni:** Her paket bir öncekinden belirgin derecede ucuz (ipucu başına ~6,6 → 5,0 → 3,5 cent). Bu yüzden ortadaki "en popüler" paket doğal tercih oluyor.
- **Başlangıç paketi:** Reklamsız ve 60 ipucu ayrı ayrı $5.98 ediyor, pakette $3.99 (%33 indirim; Türkiye'de ₺169,98 yerine ₺109,99, %35 indirim). Sadece en az 12 seviye geçmiş oyunculara, en fazla 3 günde bir, iki seviye arasında gösteriliyor.
- **Türkiye fiyatları (Aralık 2026 güncellemesi):** Kurla çevrilmiş değerin yarısından biraz fazlası. Örnek: $2.99 kurla ~₺155 eder, biz ₺89,99 koyduk. Türk oyuncuların gerçekten ödediği seviye bu.
- **Tahmini net gelir:** Google ilk 1 milyon $'da %15 alır, Türkiye fiyatlarına %20 KDV dahildir. Yani ₺89,99'luk bir satıştan sana yaklaşık ₺64 kalır, ABD'deki $2.99'luk satıştan yaklaşık $2.54.
- **İpuçlarının değeri:** İpucu oyunda para gibi kullanılıyor: ipucu 1, geri alma 1, +1 can 1, +30 sn 1, hepsini uyandır 1, seviye geçme 3. Böylece paketlerin gerçek bir karşılığı var. Bedava kaynaklar da (günlük hediye, boss ödülü, ödüllü reklam) sürüyor, oyun parasız da oynanabiliyor.

> Fiyatı sonradan değiştirmek kolay ve uygulama güncellemesi gerektirmiyor. İlk birkaç haftanın satış verisine bakıp gerekirse ayarlarız.

## 5. Uygulamayı oluştur
Play Console → **Uygulama oluştur**:
- Uygulama adı: `Patikaç: Kedi Bulmacası` (Türkçe varsayılan) ya da `Patikaç: Cat Puzzle`
- Varsayılan dil: Türkçe (tr-TR). İngilizce'yi mağaza girişinde çeviri olarak ekle.
- Uygulama mı oyun mu: **Oyun**
- Ücretsiz mi ücretli mi: **Ücretsiz**

Sonra **Kontrol paneli → Uygulamanızı ayarlayın** listesini doldur:

| Bölüm | Cevap |
|---|---|
| Uygulama erişimi | Tüm işlevler kısıtlama olmadan kullanılabilir (giriş yok) |
| Reklamlar | **Evet, uygulamam reklam içeriyor** |
| İçerik derecelendirmesi | Anket: kategori **Oyun**. Şiddet, korku, kumar, kullanıcı etkileşimi, konum paylaşımı: **Hayır**. **Dijital ürün satın alma: Evet.** Beklenen sonuç: PEGI 3 / Everyone ("Uygulama içi satın alma" etiketiyle) |
| Hedef kitle | **13-15, 16-17, 18+** seç (13 yaş altını seçme, aksi halde Aile programının ek kuralları devreye girer). "Çocuklara istemeden hitap edebilir mi?" sorusunu dürüstçe cevapla. |
| Haber uygulaması | Hayır |
| Devlet uygulaması / sağlık / finans | Hayır |
| Veri güvenliği | Aşağıdaki tablo |
| Gizlilik politikası | 2. adımdaki Google Sites adresi |
| Reklam kimliği | **Evet** → amaçlar: Reklam, Analiz, Dolandırıcılık önleme |

### Veri güvenliği formu
Oyunun kendisi veri toplamıyor, ilerleme sadece cihazda duruyor. Ama **AdMob SDK veri topluyor**, o yüzden şunları beyan et:

- Veri topluyor veya paylaşıyor musunuz? **Evet**
- Aktarım sırasında şifreleniyor mu? **Evet**
- Kullanıcı veri silinmesini isteyebilir mi? Hesap olmadığı için: oyunu kaldırınca veriler silinir, reklam kimliği Android ayarlarından sıfırlanır.

| Veri türü | Toplanıyor | Paylaşılıyor | Amaç |
|---|---|---|---|
| Konum → Yaklaşık konum (IP'den) | Evet | Evet | Reklam, Analiz, Dolandırıcılık önleme |
| Uygulama etkinliği → Uygulama etkileşimleri | Evet | Evet | Reklam, Analiz |
| Uygulama bilgisi ve performans → Kilitlenme günlükleri, Teşhis | Evet | Evet | Analiz, Dolandırıcılık önleme |
| Cihaz veya diğer kimlikler (reklam kimliği) | Evet | Evet | Reklam, Analiz, Dolandırıcılık önleme |

Google'ın güncel resmi listesiyle karşılaştır: https://developers.google.com/admob/android/privacy/play-data-disclosure

Satın alımları Google Play kendisi işliyor. Oyun satın alma bilgisini bir sunucuya göndermiyor, sadece cihazda okuyor. Bu yüzden "Finansal bilgiler → Satın alma geçmişi" maddesi **toplanmıyor** olarak işaretlenir.

## 6. Kapalı test (14 günlük sayaç)
1. **Test → Kapalı test → Kanal oluştur**.
2. Test kullanıcıları: en az **12 kişinin** Gmail adresini ekle (aile, arkadaş, test grupları).
3. **Yeni sürüm oluştur → `release/Patikac-1.6.0.aab` dosyasını yükle**.
   - İlk yüklemede **Play Uygulama İmzalama**'yı kabul et (önerilen). Google son imzayı kendisi atar, bizim anahtarımız yükleme anahtarı olarak kalır.
   - Sürüm notu (1.6.0 için, Play'in `<dil>` etiketli kutusuna yapıştır). Play yalnızca mağaza sayfasında olan dillerin notunu kabul eder: önce `store/listing-languages.md` içindeki çevirileri ekle, sonra bu notu yapıştır.
     ```
     <tr-TR>
     • Oyun artık 8 dilde: Türkçe, İngilizce, İspanyolca, Portekizce, Almanca, Fransızca, Rusça ve Endonezce
     • Telefonun dili neyse oyun o dilde açılır
     • Gece odalarında soluk görünen düğme yazısı düzeltildi
     </tr-TR>
     <en-US>
     • Patikaç now speaks 8 languages: Turkish, English, Spanish, Portuguese, German, French, Russian and Indonesian
     • The game opens in your phone's language
     • Fixed a faded button label in night rooms
     </en-US>
     <es-ES>
     • Patikaç ya está en 8 idiomas, incluido el español
     • El juego se abre en el idioma de tu teléfono
     • Corregido un texto de botón poco visible en las habitaciones nocturnas
     </es-ES>
     <es-419>
     • Patikaç ya está en 8 idiomas, incluido el español
     • El juego se abre en el idioma de tu teléfono
     • Corregido un texto de botón poco visible en las habitaciones nocturnas
     </es-419>
     <pt-BR>
     • Patikaç agora está em 8 idiomas, incluindo português
     • O jogo abre no idioma do seu celular
     • Corrigido um texto de botão apagado nos cenários noturnos
     </pt-BR>
     <de-DE>
     • Patikaç gibt es jetzt in 8 Sprachen, auch auf Deutsch
     • Das Spiel startet in der Sprache deines Handys
     • Blasse Schrift auf einer Schaltfläche in Nachtzimmern behoben
     </de-DE>
     <fr-FR>
     • Patikaç est maintenant disponible en 8 langues, dont le français
     • Le jeu s'ouvre dans la langue de ton téléphone
     • Correction d'un texte de bouton peu lisible dans les pièces de nuit
     </fr-FR>
     <ru-RU>
     • Patikaç теперь на 8 языках, включая русский
     • Игра открывается на языке твоего телефона
     • Исправлен бледный текст кнопки в ночных комнатах
     </ru-RU>
     <id>
     • Patikaç kini tersedia dalam 8 bahasa, termasuk Bahasa Indonesia
     • Game terbuka dalam bahasa ponselmu
     • Memperbaiki teks tombol yang pudar di ruangan malam
     </id>
     ```
4. İncelemeye gönder. Onay gelince test kullanıcılarına katılım linkini gönder. **12 kişi katılıp 14 gün boyunca kalmalı.** Arada oynamaları ve geri bildirim vermeleri iyi olur, Google etkileşime de bakıyor.
5. 14 gün dolunca **Production erişimi için başvur**. Formun cevapları: `store/production-access.md` (test raporundaki önerilerin hepsi 1.5.6'da, ikinci test kullanıcısının geri bildirimleri 1.5.8'de yapıldı).

## 7. Production
1. Gerçek AdMob kimlikleriyle derlenmiş, versionCode'u artırılmış yeni AAB'yi yükle.
2. Mağaza girişini `store/listing.md` dosyasındaki metin ve görsellerle doldur.
3. Ülkeler: tüm ülkeler.
4. İncelemeye gönder (genelde 1-7 gün sürer).
5. Yayına çıkınca AdMob'da uygulamayı Play mağaza kaydıyla bağla.

---

## Yeni sürüm nasıl derlenir
Gereken: JDK 21, Android SDK (36), ve `android/keystore.properties` dosyası (şablon aşağıda). `release/` klasörünü projenin köküne koy.

```
storeFile=../../release/upload-keystore.jks
storePassword=<KEYSTORE-BILGILERI.txt içindeki şifre>
keyAlias=upload
keyPassword=<aynı şifre>
```

1. `android/app/build.gradle` içinde `versionCode`'u 1 artır (24 → 25), `versionName`'i ve `package.json` sürümünü güncelle.
2. `npm run release` komutunu çalıştır.
3. Çıktılar:
   - `android/app/build/outputs/bundle/release/app-release.aab` (Play'e yüklenecek olan)
   - `android/app/build/outputs/apk/release/app-release.apk` (telefona doğrudan kurmak için)
