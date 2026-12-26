# Tanıtım videoları

`node scripts/make-videos.cjs` ile oyunun kendisinden kaydedilir (1080×1920, 30 fps, H.264 + AAC). Çıktılar `store/videos/` klasörüne yazılır, git'te tutulmaz.

| Video | Süre | Fikir | Nerede kullanılır |
|---|---|---|---|
| `*-cornered.mp4` | ~17 sn | "Bunu çözebilir misin?" kancası, dikkatsiz hamleler, **Kıstırıldın!**, "Sen daha iyisini yapabilir misin?" meydan okuması | TikTok, Reels, Shorts reklamları (en iyi kanca) |
| `*-satisfying.mp4` | ~22 sn | Hızlı ve hatasız çözüm, yükselen kombolar, "Kusursuz!" | Organik paylaşım, "tatmin edici" içerik |
| `*-cats.mp4` | ~24 sn | Üç özel kedi tek tek: fırıldak, uykucu, korkak | Play mağaza tanıtım videosu, nasıl oynanır |

Her videonun Türkçe (`tr-`) ve İngilizce (`en-`) sürümü var. Ses: oyunun kendi müziği ve kedi sesleri, telif sorunu yok.

**İpuçları**
- **Play mağaza videosu:** Play doğrudan video dosyası kabul etmiyor, YouTube bağlantısı istiyor. `*-cats.mp4` dosyasını YouTube'a "Liste dışı" ya da herkese açık olarak yükleyip linkini mağaza girişine ekle.
- **TikTok/Reels:** İlk 2 saniye her şeydir. `cornered` videosu doğrudan soruyla açılıyor. Yayınlarken TikTok'un trend seslerinden birini de altına ekleyebilirsin.
- **Reklam politikası:** Videolarda uydurma istatistik yok ("%99 çözemez" gibi). Reklam platformları yanıltıcı iddiaları reddediyor.

## Seslendirmeli 10 video (TikTok, Reels, Shorts)

`node scripts/make-social.cjs` ile kaydedilir, `store/videos/sosyal/` klasörüne yazılır (git'te tutulmaz). Aynı dosya üç uygulamaya da uyar: yazılar, uygulamaların düğmelerinin geldiği alanların dışında. Seslendirme Türkçe, iki sesli (yapay zekâ sesi). Satırların süreleri `scripts/social-voice.json` içinde. Ses kayıtları `store/videos/ses/<ad>.mp3`. Yalnız sesi yeniden karıştırmak için `--mix`, hızlı kare kontrolü için `--stills`.

| # | Video | Biçim | Paylaşım metni |
|---|---|---|---|
| 1 | `quiz` | Soru + geri sayım | Sadece biri kaçabilir 🐱 Kaçını bildin? #zekaoyunu #bulmaca #kedi #mobiloyun |
| 2 | `kistirildi` | "Bu oyuncu…" anlatımı | Sen olsan önce hangisine basardın? 😬 #bulmaca #kedi #mobiloyun #oyun |
| 3 | `nota` | Rahatlatıcı, sesli | Sesi aç, her kedi bir nota 🎹 #rahatlatıcı #kedi #satisfying #oyun |
| 4 | `pov` | "Sakin bir oyun açtın" ters köşe | Sen kaçıncı seviyeye kadar sakin kalırsın? 😌💀 #pov #kedi #mobiloyun |
| 5 | `ters` | Tahmin et | Beynin buna alışabilir mi? 🧠 #zekaoyunu #kedi #bulmaca |
| 6 | `djkedi` | Bölünmüş ekran, kulaklıklı kedi | Kedime oyun açtım, artık bana bakmıyor 🎧 #kedi #komik #mobiloyun |
| 7 | `boss` | Sahte zafer | Sakinim. 🫠 2. dalgayı geçebilir misin? #boss #oyun #kedi |
| 8 | `hangikedi` | Videoyu durdur | Sana hangi kedi çıktı? Yoruma yaz 👇 #hangikedi #kedi #test |
| 9 | `birbolum` | Tanıdık durum | Bunu yapan arkadaşını etiketle 😹 #kedi #uykusuz #mobiloyun |
| 10 | `kolaydediler` | Yapımcının gerçek hikâyesi | "Çok kolay" dediler, zorlaştırdım 😼 #oyungelistirme #indiegame #kedi |
