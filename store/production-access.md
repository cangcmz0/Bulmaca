# Production erişimi formu: cevaplar

Play Console → **Test → Kapalı test → Production erişimi için başvur**. 14 gün dolduktan sonra açılır.

Cevaplar İngilizce (inceleme ekibi için). Kutulara olduğu gibi yapıştırabilirsin. **Sadece doğru olanı yaz:** arkadaş veya aile de denediyse 1. soruya ekle, denemediyse ekleme. Testers Community'nin hazır metnindeki "anketler, birebir görüşmeler" gibi yapmadığın şeyleri yazma; Google tutarsızlık görürse başvuruyu reddedebiliyor.

Test raporundaki dört önerinin hepsi **1.5.6** sürümünde yapıldı:

| Öneri | 1.5.6'da ne yapıldı |
|---|---|
| Mağaza açıklaması (ASO) | Açıklama bölümlere ayrıldı (Nasıl oynanır, Özel kediler, Bölümler, Koleksiyon, Rahatlatan oyun), anahtar kelimeler eklendi: kedi bulmacası, zeka oyunu, mantık bulmacası, beyin jimnastiği, internetsiz |
| "Rate Your App" düğmesi | Ayarlar → ⭐ Oyunu puanla (Play sayfasını açar); ayrıca 12., 40. ve 100. kazanılan bölümden sonra Google Play'in kendi puanlama penceresi (sadece 2-3 yıldızlı bir galibiyetten sonra) |
| Çıkış onayı | Ana ekranda geri tuşu "Çıkmak mı istiyorsun?" diye soruyor (Oynamaya devam / Çık); bölümdeyken geri tuşu ana ekrana döner |
| "Share App" | Ayarlar → 📤 Arkadaşına gönder: telefonun paylaşma menüsü, hazır davet mesajı + Play linki; mesaj gönderilmeden önce değiştirilebilir |

**Önemli:** 1.5.6'yı kapalı teste yükle ve incelemeden geçmesini bekle, **sonra** formu doldur. Form "değişiklik yaptık" diyor; Google yüklü sürüme bakabilir.

---

### 1) How did you recruit users for your closed test?

```
We used a paid testing service (Testers Community) so the game was tested by enough people on many different devices and Android versions. In addition, the developer installed and played every build on their own phone throughout the 14 days.
```

(Arkadaş/aile de katıldıysa sona ekle: `Some friends and family members who enjoy puzzle games also joined the test.`)

### 2) How easy was it to recruit testers for your app?

Kendi deneyimine göre seç. Ücretli servis kullandıysan genelde **Easy / Kolay**.

### 3) Describe the engagement you received from testers during your closed test

```
Testers installed the game on a range of devices and Android versions and went through its features: the levels and special cats, the daily puzzle, hints and undo, the cat collection, the shop and the optional rewarded ads. Their written report found no crashes or bugs and gave four concrete suggestions, all of which we shipped in version 1.5.6. Throughout the test we kept releasing updates (1.5.0 to 1.5.6), so testers always had the latest build.
```

### 4) Provide a summary of the feedback that you received from testers. Include how you collected the feedback.

```
Feedback was collected in two ways: a written test report from the testing service, based on testing across multiple devices and SDK versions, and our own daily play testing on a phone.

The report found the app stable, with no crashes or bugs, and every feature working as intended. It suggested: (1) a richer, keyword-relevant store description (ASO), (2) a "Rate the app" option in Settings, (3) an exit confirmation when pressing Back on the home screen, and (4) a "Share the app" option.

Our own testing showed that the cat sounds were inconsistent (sometimes a different voice, sometimes silent), that the ad frequency needed tuning, and that the Remove Ads purchase should remove every ad, including the rewarded offers.
```

### 5) Who is the intended audience for your app?

```
Players aged 13 and over who enjoy casual logic puzzles, brain teasers and cat games, and want a relaxing game for short breaks or longer sessions that also works offline.
```

### 6) Describe how your app provides value to the users

```
Patikaç is a calm but thoughtful puzzle game: each cat runs the way it faces, and the player has to find the order that lets every cat out without collisions. It offers 100,000 levels that get gradually harder, each one guaranteed solvable, plus special cats that add new rules (spinners, sleepy cats, scaredy cats), a daily puzzle, a collection of 36 cats to unlock with stars, and smart hints that always find a winning move. It trains planning and logical thinking, plays offline with one hand, needs no account, and keeps ads optional: rewarded ads are always the player's choice, and a one-time purchase removes every ad.
```

### 7) How many installs do you expect your app to have in your first year?

Kendi tahminini seç. Tanıtım yapmayacaksan gerçekçi aralık **1.000 – 10.000**; reklam veya sosyal medya tanıtımı planlıyorsan **10.000 – 100.000**.

### 8) What changes did you make to your app based on what you learned during your closed test?

```
Version 1.5.6 applies every suggestion from the test report:
- Settings now has "Rate the game", which opens the Play Store page, and the Google Play in-app review sheet is offered at natural moments (after a good win on the 12th, 40th and 100th level won).
- Settings now has "Share with a friend", which opens the Android share sheet with a ready-made invite message and the store link that the player can edit before sending.
- Pressing Back on the home screen now asks "Leave the game?" instead of closing; inside a level, Back returns to the home screen.
- We rewrote the store description with clear sections (how to play, special cats, modes, collection) and relevant keywords.

Based on our own testing during the closed test we also rebuilt the sound design (every escaping cat now plays the next note of a tune), made Remove Ads remove every ad, tuned how often ads appear, added 16 new collectible cats and fixed bugs.
```

### 9) How did you decide that your app is ready for production?

```
The test report found no crashes or bugs on any of the tested devices, and we implemented and checked all four of its suggestions. Before each release we run our automated tests, including a browser test that plays through dozens of levels with no errors, and we install the signed release build on a real phone and play it. With the closed test feedback addressed and no open issues, we consider the game ready for production.
```

### 10) What did you do differently this time?

Bu soru genelde sadece daha önce reddedilmiş bir başvurudan sonra çıkar. İlk başvurundaysa görmeyebilirsin. Çıkarsa:

```
This time we used a testing service for wider device coverage, we applied every suggestion from the test report before applying, and we kept shipping updates throughout the closed test instead of leaving a single build untouched.
```
