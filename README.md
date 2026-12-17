# Prizma Blok

Blok bulmaca: parçaları 8×8 tahtaya sürükle, satır ve sütunları doldurup temizle. Bölüm modu (hedef, duvar, buz, elmas, hamle sınırı) ve Sonsuz Mod var. Telefonda dikey oynanır.

## Android'e kurulum

1. Telefonda şu bağlantıyı aç: <https://github.com/Ahmetyakan43/prizma-blok/releases/latest/download/prizma-blok.apk>
2. İndirilen `prizma-blok.apk` dosyasına dokun; ilk seferde **"bilinmeyen kaynaklardan yükle"** izni istenir.
3. Play Protect uyarırsa **"Yine de yükle"** de (uygulama Google Play'de değil).

Sonraki sürümler aynı anahtarla imzalanır; eskisinin üstüne kurulur, ilerleme silinmez. İnternetsiz çalışır.

## Tarayıcıdan oynamak

<https://ahmetyakan43.github.io/prizma-blok/>

## Bölümleri düzenlemek

`src/levels.js` dosyasını düzenle (üstündeki yorumlar alanları anlatır), sonra `python build.py` ile `index.html` yeniden oluşur. Web için `sw.js` içindeki `V` sürümünü artırmayı unutma.
