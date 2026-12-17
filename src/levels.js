// ================================================================
//  PRİZMA BLOK — BÖLÜM AYARLARI  (burayı istediğin gibi düzenle)
// ================================================================
//  Her bölüm LEVELS listesinde bir { ... } kutusudur. Sıra = oyundaki sıra.
//  Düzenledikten sonra:  python build.py   (index.html yeniden oluşur)
//
//  ALANLAR
//  ad        Bölümün adı (yazı)
//  hedef     { tur:'puan' | 'satir' | 'elmas', deger: SAYI }
//              puan  = şu kadar puana ulaş
//              satir = toplam şu kadar satır/sütun temizle
//              elmas = şu kadar elmas topla (elmaslı blokları patlat)
//  hamle     (isteğe bağlı) hamle sınırı. Yazmazsan sınırsız.
//  harita    (isteğe bağlı) başlangıç tahtası, 8 satır x 8 karakter:
//              .  boş
//              a-g  renkli blok (a b c d e f g = 7 renk)
//              A-G  ELMASLI renkli blok (elmas hedefi için)
//              #  DUVAR: silinmez, o satır/sütun hiç temizlenemez
//              i  BUZ: satır temizlenince önce çatlar, 2. kez gidince kırılır
//  sekiller  'kolay' | 'normal' | 'zor'   (hangi parçalar gelsin)
//  renk      kaç farklı parça rengi gelsin (1-7)
//  tema      aşağıdaki TEMALAR'dan biri
//  yildiz    (isteğe bağlı, hamle sınırı yoksa) kaç hamlede bitirirsen 3 yıldız
//
//  İPUCU: Puan hesabı: yerleştirilen kare sayısı + satır başına bonus
//  (1 satır=10, 2 satır=30, 3 satır=60, 4 satır=100) x kombo.
//  Hamle sınırlı bölümlerde hedefi küçük tut (hamle başına ~8 puan gibi).
//  URL sonuna  ?ac  eklersen tüm bölümler kilitsiz açılır (test için).
// ================================================================

const TEMALAR = {
  gece:     { bg: ['#1b2352', '#0a0e26'], panel: '#121a3a' },
  orman:    { bg: ['#1f5d3a', '#0a1f16'], panel: '#12382a' },
  okyanus:  { bg: ['#0f4c75', '#071b34'], panel: '#0c2b4d' },
  gun:      { bg: ['#8a3a6e', '#1d1038'], panel: '#2c1a50' },
  volkan:   { bg: ['#7a1f1f', '#1c0808'], panel: '#3a1212' },
};

const LEVELS = [
  { ad: 'Merhaba', hedef: { tur: 'puan', deger: 100 }, sekiller: 'kolay', renk: 4, tema: 'gece' },

  { ad: 'Isınma', hedef: { tur: 'satir', deger: 5 }, sekiller: 'kolay', renk: 4, tema: 'gece' },

  { ad: 'İlk Elmaslar', hedef: { tur: 'elmas', deger: 3 }, sekiller: 'kolay', renk: 5, tema: 'gece',
    harita: [
      '........',
      '........',
      '........',
      '........',
      '........',
      '........',
      'aAaa..aa',
      'aaaA..Aa',
    ] },

  { ad: 'Duvarlar', hedef: { tur: 'puan', deger: 250 }, sekiller: 'normal', renk: 5, tema: 'orman',
    harita: [
      '........',
      '........',
      '........',
      '...##...',
      '........',
      '........',
      '........',
      '........',
    ] },

  { ad: 'Hamle Sayar', hedef: { tur: 'puan', deger: 120 }, hamle: 16, sekiller: 'normal', renk: 5, tema: 'orman' },

  { ad: 'Buz Çağı', hedef: { tur: 'satir', deger: 6 }, sekiller: 'normal', renk: 5, tema: 'okyanus',
    harita: [
      '........',
      '........',
      '........',
      '........',
      '........',
      '........',
      'aiia.iia',
      'biib.bib',
    ] },

  { ad: 'Elmas Avı', hedef: { tur: 'elmas', deger: 6 }, hamle: 25, sekiller: 'normal', renk: 5, tema: 'okyanus',
    harita: [
      '........',
      '........',
      '........',
      '........',
      'eEe.eeEe',
      'bbB.bbbb',
      'ccc.Cccc',
      'dDd.ddDd',
    ] },

  { ad: 'Labirent', hedef: { tur: 'puan', deger: 400 }, sekiller: 'normal', renk: 6, tema: 'gun',
    harita: [
      '........',
      '.#....#.',
      '........',
      '...##...',
      '...##...',
      '........',
      '.#....#.',
      '........',
    ] },

  { ad: 'Zor Parçalar', hedef: { tur: 'puan', deger: 400 }, sekiller: 'zor', renk: 7, tema: 'gun' },

  { ad: 'Buz ve Elmas', hedef: { tur: 'elmas', deger: 4 }, hamle: 30, sekiller: 'zor', renk: 6, tema: 'volkan',
    harita: [
      '........',
      '........',
      '........',
      '........',
      '........',
      'iiA..Aii',
      'bBbb.bbB',
      'aaaaa..a',
    ] },

  { ad: 'Son Sıçrama', hedef: { tur: 'satir', deger: 12 }, hamle: 24, sekiller: 'zor', renk: 6, tema: 'volkan' },

  { ad: 'Büyük Final', hedef: { tur: 'puan', deger: 1000 }, sekiller: 'zor', renk: 7, tema: 'volkan',
    harita: [
      '........',
      '...ii...',
      '........',
      '#......#',
      '#......#',
      '........',
      '...ii...',
      '........',
    ] },
];
