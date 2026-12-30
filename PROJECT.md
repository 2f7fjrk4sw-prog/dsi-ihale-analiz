# DSİ İhale Zekası: geliştirici belgesi

Bu belge programın yapısını, veri kurallarını ve hesap yöntemini anlatır. Program tanıtımı için [README.md](README.md).

## 1. Amaç

DSİ yapım ihalelerine giren bir firmanın teklif birimi için: geçmiş ihaleleri kaynağıyla birlikte kaydetmek, sınır değeri mevzuata göre hesaplamak, yeni ihalede olası sınır değer aralığını ve teklif seçeneklerini göstermek.

## 2. Veri kuralları

Bu kurallar bütün kod yolları için geçerlidir (veritabanı, arayüz, otomatik tarama, içe aktarma).

1. **Değer uydurulmaz.** Kaynakta yazmayan tutar, tarih, şube, şehir veya firma bilgisi `null` kalır ve arayüzde "Bilinmiyor" yazar. Bilinen başka bir tutardan oranla (örneğin sözleşme × 0,985) sınır değer veya teklif türetilmez.
2. **Kaynak düzeyi doğru yazılır** (`verificationStatus`):

   | Değer | Anlamı | Hesaplara girer mi? |
   | :--- | :--- | :--- |
   | `VERIFIED_EKAP` | EKAP / KİK sayfasında görüldü | Evet |
   | `VERIFIED_MANUAL` | Kullanıcı girdi | Evet |
   | `SECONDARY_SOURCE` | Bülten, haber sitesi, internet araması | Evet; kullanıcı kapatabilir |
   | `PENDING_REVIEW` | Otomatik internet aramasının bulduğu kayıt | Hayır |

3. **Kazanan firma** yalnızca kaynakta yazıyorsa kaydedilir. KİK düzeltici işlem istemişse komisyonun seçtiği firma kazanan sayılmaz.
4. **Firma eşleştirmesi tam ada göredir.** Tek kelime benzerliğiyle iki firma birleştirilmez.
5. **Tahmin için en az 3 kayıt** gerekir (`MIN_RECORDS_FOR_ESTIMATE`). Altında "Veri yetersiz" gösterilir.
6. **Kullanıcının verisi silinmez.** Güncelleme veya sürüm farkı veritabanının üzerine yazamaz.

## 3. Yapı

- **Masaüstü:** .NET 10 (`net10.0-windows`), `HttpListener` ile yerel sunucu, Chrome uygulama penceresi (`--webview` ile WebView2).
- **Arayüz:** HTML, CSS ve çatısız JavaScript.
- **Veritabanı:** tek JSON dosyası ve SHA-256 özeti.

```text
dsi-ihale-analiz/
├── DSIIhaleZekasi.exe                  # Program
├── DSIIhaleZekasi_Kurulum_Setup.exe    # Kurulum sihirbazı
├── data/
│   ├── verified_db.json                # İhaleler ve firmalar (v2.8.0)
│   └── verified_db.json.sha256         # Dosyanın SHA-256 özeti
└── src/
    ├── ui/
    │   ├── index.html                  # 7 bölümlü arayüz
    │   ├── styles.css
    │   ├── kik-engine.js               # Sınır değer, firma analizi, simülasyon, gömülü veritabanı
    │   └── app.js                      # Arayüz kontrolü
    ├── DesktopApp/
    │   ├── Program.cs                  # Yerel sunucu ve pencere
    │   └── OfficialDataSyncService.cs  # Otomatik tarama
    └── Installer/
        └── SetupProgram.cs             # Kurulum
```

`verified_db.json` ile `kik-engine.js` içindeki `createInitialVerifiedDatabase()` aynı veriyi taşır; biri değişince diğeri de değişmelidir. Veritabanı yapısı değişirse `DATABASE_VERSION` (`kik-engine.js`) ve `DatabaseVersion` (`OfficialDataSyncService.cs`) birlikte artırılır ve `migrateLegacyDatabase` güncellenir.

## 4. Hesap yöntemi

### 4.1. Sınır değer (Kamu İhale Genel Tebliği 45.1.1)

1. YM'nin %40'ı ile %120'si arasındaki tekliflerin ortalaması ve örneklem standart sapması σ bulunur.
2. Ortalama ± σ aralığındaki tekliflerin ortalaması Tort2'dir.
3. C = Tort2 / YM (3 basamağa yuvarlanır). C < 0,60 ise K = C; 0,60 ≤ C ≤ 1,00 ise K = (3,2C − C² − 0,6) / (C + 1); C > 1,00 ise K = (C² − 0,8C + 1,4) / (C + 1).
4. SD = (K × Tort2) / (C × N).

N idari şartnamede yazar. Bütün teklifleri bilinen 796 DSİ ihalesinin 794'ünde N = 1,00'dır ve hesap bültendeki sınır değerle en fazla 0,84 TL fark verir. Şubat 2023 sonrası 2023 bültenlerinde C ≤ 1 olan sınır değerler C ve K yuvarlanmadan, diğerleri 3 basamağa yuvarlanarak tutuyor; `verifyTenderMath` ikisini de dener. Yuvarlama kuralı incelenen tebliğ metinlerinde bulunamadı. Önceki sürümlerdeki "altyapı işlerinde N = 1,20" kabulü yanlıştı; sınır değeri %16,67 düşük hesaplıyordu.

### 4.2. Firma analizi (`CompetitorPredictionEngine`)

- Yalnızca kayıtlı teklifler kullanılır. Yakın tarihli ihalelerin ağırlığı fazladır (λ = 0,045/ay). Aynı iş grubu 1,35, aynı bölge 1,25 ile çarpılır.
- Kullanıcının eklediği durum bilgileri 12 ay geçerlidir. Bunların indirime etkisi (puan) ölçülmüş değil, varsayımdır.
- Katılım olasılığı, iş kapasitesi ve şantiye doluluğu hesaplanmaz; bunlar için veri yoktur.

### 4.3. Simülasyon (`MonteCarloTenderSimulator`)

1. Teklif dağılımı bütün teklifleri bilinen ihalelerden alınır (`BidMarketModel`): aynı iş grubunda en az 10 liste varsa yalnız o grup, yoksa bütün listeler. Ortalama indirim beklenen teklif sayısına göre düzeltilir (ortalama = a + b·ln(n)); listelerde 3–6 teklifte ortalama %6, 26 ve daha çok teklifte %25 indirim var. Yakın tarihli listeler daha çok sayılır: bir listenin ağırlığı 6 ayda yarıya iner. Etkin liste sayısı 30'un altına düşerse bu süre uzatılır; 30 veya daha az liste varsa ağırlık verilmez. Tarihi olmayan liste en eski liste kadar sayılır.
2. Her denemede YM sapması, ihale düzeyi ve tek tek teklifler üretilir (tekliflerin ihale ortalamasından sapması gerçek listelerden çekilir; dağılım çan eğrisine uymuyor); sınır değer 4.1'deki formülle hesaplanır.
3. Kullanıcının işaretlediği firmaların yeterli kaydı varsa kendi geçmişi, yoksa genel dağılım kullanılır.
4. Sınır değerin altındaki teklifler elenmiş sayılır. Temkinli teklif: sınır değerin altında kalma riski en fazla %5. Önerilen: kazanma olasılığının en yüksek olduğu indirim bölgesinin ortası. Riskli: önerilenden 2 puan fazla indirim.

Geriye dönük sınama (v2.10.0): 2024–2026'da sınır değeri bilinen 679 ihalenin her biri yalnız kendinden önceki listelerle tahmin edildi. Hata, sınır değer indirimindeki ortalama mutlak farktır (puan); yön eksi ise tahmin düşüktür.

| Model | 2024 hata / yön | 2025 hata / yön | 2026 hata / yön |
|---|---|---|---|
| v2.9.0 | 3,53 / +0,68 | 3,64 / −1,25 | 3,64 / −1,62 |
| Yalnız gerçek teklif dağılımı | 3,57 / +0,96 | 3,49 / −0,75 | 3,42 / −0,97 |
| v2.10.0 (dağılım + 6 ay ağırlık) | 3,58 / +0,93 | 3,56 / −0,91 | 3,34 / −0,44 |

- Hatadaki azalmanın ölçülebilen bölümü gerçek dağılımdan geliyor (bütün yıllarda −0,12 ± 0,05 puan). Yakın tarih ağırlığının hataya ek etkisi rastlantıdan ayırt edilemiyor (−0,01 ± 0,05); 2026'daki düşük tahmini azaltıyor. 3, 6 ve 12 ay benzer sonuç verdi.
- Yıllar arasındaki farkın çoğu ihale başına teklif sayısının artmasından geliyor; aynı teklif sayısında fark 1–3 puandır (A/III).
- %15–85 aralığı gerçek değerlerin 2024'te %57, 2025'te %73, 2026'da %78'ini kapsıyor (beklenen %70).

Kazanma olasılığı ayarı (v2.11.0, `calibrateWinProbability`): hesaplanan olasılık h, ln(p/(1−p)) = a + b·ln(h/(1−h)) + c·(ln(n) − 2,5) ile düzeltilir (n teklif sayısı, 3–57 arasına sınırlanır; a = −0,518, b = 0,782, c = −0,706). Teklif gerçek listedeki tekliflerden birinin yerine konur, bütün yerler denenir; sınır değerin üstündeki en düşük teklif kazanmış sayılır. Katsayılar 665 ihaleden bulundu, sonuçta p sınır değerin altında kalmama olasılığını aşamaz.

| 2025–2026, 356 ihale (önerilen teklif) | Ayarsız tahmin | Ayarlı tahmin | Gerçekleşen |
|---|---|---|---|
| Hepsi | %18,0 | %15,2 | %12,6 ± 2,9 |
| 3–6 teklif | %56,6 | %58,9 | %52,6 ± 21 |
| 7–12 teklif | %33,0 | %30,5 | %22,4 ± 8,5 |
| 13 ve daha çok teklif | %11,1 | %7,8 | %7,0 ± 2,7 |

- Tablodaki ayar her çeyrekte yalnız önceki ihalelerden yeniden kuruldu. Ortalama şişme 5,4 puandan 2,6 puana indi; kalan fark ölçüm hatası içinde (%95 aralık −0,9 ile +6,5). 7–12 teklifli ihalelerde tahmin hâlâ yüksek olabilir.
- Ayar önerilen, temkinli ve riskli indirim oranlarını değiştirmez, yalnız gösterilen olasılığı düzeltir. "Katılacak firmalar" tablosundaki olasılıklar ayarlanmaz; orada kullanıcının kendi teklifi hesaba katılmaz.
- Sözleşmesi ve tam listesi bilinen 356 ihalenin 284'ünü (%80) sınır değerin üstündeki en düşük teklif, 38'ini sınır değerin altında bir teklif, 34'ünü daha yüksek bir teklif kazandı. Bu yüzden "kazanma" burada en düşük geçerli teklif olmaktır.
- Yayılımı teklif sayısına bağlamak ve teklifleri bütün liste olarak çekmek de denendi; ikisi de şişmeyi azaltmadı.

Önerilen indirimin sabitlenmesi (v2.12.0, `findPeakRegion`): kalabalık ihalelerde olasılık eğrisinin tepesi düzdür; tek bir en yüksek nokta her hesaplamada yer değiştiriyordu. Eğri hafifçe yumuşatılır, tepeyle bitişik olup olasılığı tepenin %80'inden yüksek olan bölge bulunur ve ağırlık merkezi önerilir. Deneme sayısı 25.000'dir ve rastgele dizi hep aynı sayıdan başlar; aynı girdiler aynı sonucu verir.

| A/III, 12 farklı rastgele dizi | v2.11.0 önerisi | v2.12.0 önerisi |
|---|---|---|
| 12 teklif | %20,5–22 | %21,5 |
| 20 teklif | %22,5–24,5 | %23,5 |
| 30 teklif | %24,5–28 | %25,5–26,5 |
| 45 teklif | %27–33,5 | %29,5–30,5 |

- 2025–2026'daki 356 ihalede (yaklaşık maliyet belirsizliği %2,5, ihale başına 8 sapma, iki sürümde aynı) önerilen teklif iki sürümde de ortalama %11,9 kazandı; fark −0,03 ± 0,58 puan. Ortalama indirim %22,1 ve %22,2.
- Önerilen teklifin sınır değerin altında kalma riski %5 veya daha azsa temkinli teklif önerilenle aynıdır.

Sınır değerin altında kalma riski ayarı (v2.13.0, `calibrateBoundaryRisk`): hesaplanan risk h, z = ln(h/(1−h)) olmak üzere ln(p/(1−p)) = a + b·z + c·z² ile düzeltilir (a = −0,477, b = 1,015, c = 0,0548; %0,5'in altında doğrusal). Kareli terim olmadan %5'in altındaki riskler olduğundan küçük çıkıyordu. Temkinli teklifin %5 sınırı düzeltilmiş riske uygulanır. Katsayılar 665 ihaleden bulundu.

| 2025–2026, 356 ihale | Ayarsız risk | Ayarlı risk | Gerçekleşen |
|---|---|---|---|
| Temkinli teklif | %3,9 | %4,2 | %4,5 |
| Önerilen teklif | %9,6 | %8,3 | %7,5 |
| Riskli teklif | %24,6 | %19,5 | %16,5 |

- Tablodaki ayar her çeyrekte yalnız önceki ihalelerden yeniden kuruldu; tahmin hatasındaki (log kayıp) azalma rastlantıdan ayırt ediliyor (−0,0053, %95 aralık −0,0084 ile −0,0025).
- **Bilinen sınır:** 2024'te durum tersti; riskler olduğundan düşük hesaplanıyordu (129 ihalede önerilen teklif için gerçekleşen %15, temkinli teklif için %7). Ayar 2025–2026'daki ilişkiye daha yakındır; piyasa yeniden değişirse katsayılar yenilenmelidir.

### 4.4. Bülten verisi (v2.8.0 ve v2.9.0)

Kaynak: [Taahhüt Haber](https://taahhuthaber.com) sayılarının yayıncının herkese açık bağlantılarındaki PDF'leri (3040–3548 arasından 160, 3549–4028 arasından 455 sayı) ve ihale haber sayfaları. Üyelik veya kilit isteyen dosyalar kullanılmadı.

- Bir liste şu koşulların hepsini sağlarsa alındı: okunan teklif sayısı = bültendeki teklif sayısı; yüzde sütunu = teklif / YM − 1; teklifler sıralı; yeniden hesaplanan sınır değer 1 TL'den az farklı. Sağlamayan listeler alınmadı.
- Firma adları haber sayfalarındaki 386 teklifle karşılaştırıldı; ad eşleştirme hatası bulunmadı.
- Kazanan yalnız sözleşme haberindeki bedel listedeki bir teklifle aynıysa (veya sözleşme haberindeki kırım yüzdesi tutarlarla uyuşuyorsa) yazıldı.
- En az 3 teklifi olan veya sözleşme imzalayan firmalara kayıt açıldı (`FRM-` ile başlar). Diğer tekliflerde ad `bids[].bidderName` alanındadır, `competitorId` boştur.
- Kısa ad ile tam unvan, aynı ihalede aynı tutarı verdikleri görülürse birleştirildi.
- Eski kayıtlardaki 47 ihale tarihi bültendeki ihale günüyle, 3 kaydın (2023/1066700, 2024/138617, 2023/1273876) sonradan güncellenmiş tutarları ihale günündeki tutarlarla değiştirildi. Bültenle karşılaştırılamayan eski kayıtlarda tarih notu vardır (v2.9.0'da 14 kayıt).

**v2.9.0'da eklenenler (2025–2026):**

- **Kısmi listeler:** Yayıncı 2025'ten beri uzun listelerin yalnız en düşük tekliflerini basıyor ("ve DİĞERLERİ (Toplam 62 Teklif)"). Bunlarda `allBidAmounts` yazılmaz, `totalBids` alanına toplam teklif sayısı konur. Sınır değerleri yeniden hesaplanamaz; yalnız yüzde sütunu, sıralama ve sınır değer/YM oranı denetlendi. Ad sayısı tutar sayısını tutmayan 13 listede firma adları eşleştirilmedi.
- **Sözleşmeler:** "İhale Sonuçları" bölümünden alındı; kaynak olarak KİK Yapım İhaleleri Bülteni'nin tarihi de yazılıdır. Teklif listesi olmayan ihalede yalnız kazanan teklif kaydedilir. Firma alanları birbiriyle tutmayan, tarihi çelişen veya kısımlara bölünen ihaleler alınmadı.
- **Denetim:** Aynı ihalenin liste haberi ile haftalar sonraki sonuç haberi karşılaştırıldı. 361 ihalenin 356'sında yaklaşık maliyet, 357'sinde sözleşme bedeli aynı. Tutmayan listeler alınmadı veya bedelin listede olmadığı nota yazıldı.
- **Düzeltilen eski kayıtlar:** 20 ihale tarihi; sonradan güncellenmiş tutar taşıyan 4 kayıt (2025/329759, 2025/590107, 2025/2067575, 2025/2059062); yaklaşık maliyeti yanlış 3 kayıt (2025/635261, 2025/1533483, 2024/1484027); sonradan başka firmayla sözleşme yapılan 2023/1283287.
- **Çelişkili bırakılan:** 2025/660496 için iki kaynak farklı yaklaşık maliyet yazıyor; kayıtta not var.
- **Yinelenen firmalar:** 5 kayıt birleştirildi; eski numaralar kalan firmanın `mergedIds` alanındadır ve taşımada ona bağlanır. Bültende "Eski Unvan" diye yazılan ad değişiklikleri tek kayıtta toplandı.

## 5. Veritabanı alanları

- **tenders:** `id, ikn, kikDecisionNo, title, regionId, subeId, subeName, workGroup, date, approxCost, nCoeff, reportedBoundaryValue, verificationStatus, officialSourceType, officialSourceUrl, verificationSource, winnerCompetitorId, bids[{competitorId, amount, isValid, bidderName}]`. İsteğe bağlı: `participantIds` (katıldığı bilinen, tutarı bilinmeyen firmalar), `allBidAmounts` (tam teklif listesi), `totalBids` (ihaleye verilen toplam teklif; `bids` bundan azsa liste eksiktir), `highestBid`, `lowestBid`, `dataNote`.
- **competitors:** `id, name, shortName, hqCity, primaryRegions, primaryBranches, workGroups, officialSourceType, verificationSource, website, signals`, isteğe bağlı `mergedIds`. Otomatik eklenenlerde `syncedAutomatically: true`.
- **metadata:** `version, includeSecondarySources, ignoredIkns` (kullanıcının sildiği, taramanın yeniden eklemeyeceği ihaleler), `lastUpdated, lastOfficialSync`.

Yeni elle girilen ihalelerin `id` değeri `T-`, taramanın eklediklerininki `TND-` ile başlar. 2.7.0 ve sonrasından taşımada kullanıcının ve taramanın kayıtları, silinenler ve ayarlar korunur (`migrateCleanDatabase`); 2.7.0 öncesinden taşımada yalnız `T-` kayıtları korunur.

## 6. Otomatik tarama (`OfficialDataSyncService`)

Varsayılan olarak 30 dakikada bir ve açılışta çalışır.

1. **KİK kararları** (`KurulKararGoster.aspx`): DSİ ihalelerinin kararlarından İKN, tarih, yaklaşık maliyet, sınır değer ve açıkça "teklif" olarak yazılmış tutarlar okunur.
2. **EKAP Bir Bakışta İhale** (`BirBakistaIhale.aspx`): yaklaşık maliyet, sözleşme bedeli, en yüksek ve en düşük teklif, yüklenici. Bu sayfada sınır değer yazmaz.
3. **DSİ bölge siteleri** (`bolge01..26.dsi.gov.tr`): duyurular listelenir.
4. **İnternet araması:** İKN ve firma adı geçen sonuçlar `PENDING_REVIEW` olarak eklenir. Sayfada adı geçen firma yalnızca nota yazılır, rakip veya kazanan yapılmaz.

Kayıtlı ihalelerde yalnızca boş alanlar doldurulur. Veritabanı sürümü eskiyse tarama kayıt eklemez; önce arayüz taşımayı yapar.

### Yerel HTTP API Uç Noktaları
- `GET /api/sync/status`: Canlı senkronizasyon durumu, kaynak sağlık tablosu, DSİ duyuru radarı ve işlem günlüğü.
- `POST /api/sync/run`: Tüm resmi kaynakları anında tarar ve `verified_db.json` + `SHA-256` mührünü günceller.
- `POST /api/sync/config`: Otomatik tarama durumunu (`autoSyncEnabled`) ve periyodunu (`intervalMinutes`) günceller.
- `POST /api/sync/fetch-url`: Kullanıcının girdiği tekil `.kik.gov.tr` veya `.dsi.gov.tr` URL'sini anında indirip ayrıştırır.
- `GET / POST /api/db`: veritabanını okur / kaydeder. Sürüm değişiyorsa eski dosyanın yedeği alınır.
- `POST /api/competitor/inspect-website`: firma web sitesinden bilgi okur. Bulunan şehir yalnızca site özetinde gösterilir.

## 7. Onaylanmış Mimari Kararlar (Kullanıcı Kararları - 14.11.2026)

1. **Veri Besleme ve EKAP Entegrasyonu (Karar 1):**
   - EKAP'ın CAPTCHA ve e-Devlet güvenlik duvarları nedeniyle doğrudan bot ile kazıma yapılmaz; bunun yerine **3 Kanallı Doğrulanmış Veri Giriş Sistemi** uygulanır:
     1. **Akıllı EKAP Sonuç İlanı / Tutanak Ayrıştırıcı (Smart Parser):** Kullanıcının EKAP'tan kopyaladığı resmi Sonuç İlanı metnini veya İhale Komisyon Tutanağı tablosunu otomatik ayrıştırıp İKN, Yaklaşık Maliyet, Sınır Değer ve Rakip Tekliflerini çıkaran, ardından KİK formülüyle matematiksel sağlamasını yapan modül.
     2. **Toplu Excel / CSV Tutanak İçe Aktarma:** Geçmiş ihale arşivlerinin toplu yüklenmesi ve otomatik doğrulama denetimi.
     3. **İKN Doğrulamalı Manuel Resmi Tutanak Girişi:** Adım adım KİK matematik sağlamalı veri giriş formu.
2. **İhale Değerlendirme Modu (Karar 2):**
   - **Çoklu Mod Desteği:** Varsayılan olarak DSİ'de en yaygın uygulanan **"Sınır Değerin Altında Kalan Tekliflerin Otomatik Reddi (4734 Md. 38)"** seçilidir. Kullanıcı ihale şartnamesine göre **"Aşırı Düşük Teklif Açıklaması (ADTA) İstenen Mod"** veya **"Fiyat Dışı Unsur (FDU) Puanlamalı Mod"** arasında geçiş yapabilir.
3. **Yaklaşık Maliyet ($YM$) Belirsizlik Simülasyonu (Karar 3):**
   - **Esnek $YM$ Bandı:** Müteahhidin kendi keşif/metraj çalışmasıyla hesapladığı nokta $YM$ tahmini baz alınır; buna ek olarak İdarenin (DSİ) yaklaşık maliyetinin $\pm \%X$ (örn. $\%-5$ ile $\%+5$ arası) sapma olasılığı Monte Carlo simülasyonuna dahil edilerek **"Riskten Arındırılmış Güvenli Teklif Bandı"** hesaplanır.

> Not (30.12.2026): Yukarıdaki ADTA ve fiyat dışı unsur seçenekleri için ölçülmüş veri yoktur. Simülasyon sınır değerin altındaki teklifi elenmiş sayar.

## 8. Geliştirme Fazları (Roadmap)

- [x] **Faz 0:** Proje mimarisinin kurgulanması ve `PROJECT.md` oluşturulması.
- [x] **Faz 1:** Kullanıcı ile kritik kararların (veri giriş yöntemi, öncelikli DSİ iş grupları, $YM$ belirsizlik modeli) netleştirilmesi.
- [x] **Faz 2:** Masaüstü Uygulama Çekirdeği (.NET 10 Yerel Sunucu & Masaüstü Pencere Yöneticisi) + Yerel Veritabanı Katmanının kurulması.
- [x] **Faz 3:** KİK 4734 Sınır Değer Motoru, Veri Doğrulama Denetçisi, Akıllı EKAP Metin/Tablo Ayrıştırıcı ve 10.000 İterasyonlu Monte Carlo Tahmin Algoritmasının kodlanması.
- [x] **Faz 4:** Kullanıcı dostu arayüz modüllerinin (İhale Kokpiti, Doğrulanmış Veri Kütüphanesi, Rakip X-Ray, İhale Simülatörü, Strateji Raporu) tamamlanması.
- [x] **Faz 5:** Windows Kurulum Sihirbazı (`DSIIhaleZekasi_Kurulum_Setup.exe`) üretimi, masaüstü kısayolu entegrasyonu ve doğrulama testleri.
- [x] **v2.7.0 (30.12.2026):** Kaynağı olmayan 86 sınır değer, türetilmiş teklifler ve firma alanları silindi; tarama ve hesap motoru 2. bölümdeki kurallara göre yeniden yazıldı.
- [x] **v2.8.0 (31.12.2026):** Bültenlerden 443 tam teklif listesi ve sözleşme bilgileri eklendi; eski tarih ve tutar hataları düzeltildi; simülasyon iş grubunu ve teklif sayısını kullanıyor; teklif listeleri arayüzde açılabiliyor.
- [x] **v2.9.0 (31.12.2026):** 2025–2026 bültenlerinden 738 ihale eklendi (tam ve kısmi listeler, sözleşmeler); firma profilleri tek geçişte hesaplanıyor, CSV aktarımı hızlandırıldı.
- [x] **v2.10.0 (31.12.2026):** Simülasyon yakın tarihli ihalelere ağırlık veriyor ve teklifleri gerçek dağılımdan çekiyor; sonuç geçmiş ihalelerle sınandı (4.3).
- [x] **v2.11.0 (31.12.2026):** Kazanma olasılığı geçmiş ihalelerin sonuçlarına göre ayarlandı ve sınandı (4.3).
- [x] **v2.12.0 (31.12.2026):** Önerilen indirim sabitlendi; aynı girdiler hep aynı sonucu veriyor (4.3).
- [x] **v2.13.0 (31.12.2026):** Sınır değerin altında kalma riski geçmiş ihalelere göre ayarlandı (4.3). Arayüz, tarama günlüğü ve kurulum metinleri sade ve resmî bir dille yeniden yazıldı; tarihler gg.aa.yyyy, sayılar virgüllü; uzun tablolar kendi içinde kayıyor. Kurulum penceresi Windows ekran ölçeğine göre büyüyor (yüksek ölçekte satırlar üst üste biniyordu).

## 9. Derleme

```powershell
dotnet publish "src/DesktopApp/DSIIhaleZekasi.csproj" -c Release -r win-x64 -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true --self-contained false -o "dist/app"
New-Item -ItemType Directory -Force "dist/app/ui", "dist/app/data" | Out-Null
Copy-Item "src/ui/*" "dist/app/ui" -Force
Copy-Item "data/verified_db.json", "data/verified_db.json.sha256" "dist/app/data" -Force
Compress-Archive -Path "dist/app/*" -DestinationPath "src/Installer/payload.zip" -Force
dotnet publish "src/Installer/DSIIhaleZekasi_Setup.csproj" -c Release -r win-x64 -p:PublishSingleFile=true --self-contained false -o "dist/installer"
Copy-Item "dist/app/DSIIhaleZekasi.exe", "dist/installer/DSIIhaleZekasi_Kurulum_Setup.exe" "." -Force
```

Program tek başına denenebilir: `--smoke-test` yerel sunucuyu, `--sync-test` bir tarama turunu çalıştırıp çıkar. `--sync-test` programın yanındaki `data` klasörüne yazar; kopya üzerinde çalıştırın.
