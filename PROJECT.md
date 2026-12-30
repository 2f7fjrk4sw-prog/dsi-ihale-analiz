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
│   ├── verified_db.json                # İhaleler ve firmalar (v2.7.0)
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

N idari şartnamede yazar. Bütün teklifleri bilinen 5 DSİ ihalesinde (A grubu) N = 1,00'dır ve hesap açıklanan sınır değerle en fazla 0,39 TL fark verir. Önceki sürümlerdeki "altyapı işlerinde N = 1,20" kabulü yanlıştı; sınır değeri %16,67 düşük hesaplıyordu.

### 4.2. Firma analizi (`CompetitorPredictionEngine`)

- Yalnızca kayıtlı teklifler kullanılır. Yakın tarihli ihalelerin ağırlığı fazladır (λ = 0,045/ay). Aynı iş grubu 1,35, aynı bölge 1,25 ile çarpılır.
- Kullanıcının eklediği durum bilgileri 12 ay geçerlidir. Bunların indirime etkisi (puan) ölçülmüş değil, varsayımdır.
- Katılım olasılığı, iş kapasitesi ve şantiye doluluğu hesaplanmaz; bunlar için veri yoktur.

### 4.3. Simülasyon (`MonteCarloTenderSimulator`)

1. Teklif dağılımı bütün teklifleri bilinen ihalelerden alınır (`BidMarketModel`): şu an 5 ihale, 122 teklif, ortalama indirim %22,5.
2. Her denemede YM sapması, ihale düzeyi ve tek tek teklifler üretilir; sınır değer 4.1'deki formülle hesaplanır.
3. Kullanıcının işaretlediği firmaların yeterli kaydı varsa kendi geçmişi, yoksa genel dağılım kullanılır.
4. Sınır değerin altındaki teklifler elenmiş sayılır. Temkinli teklif: sınır değerin altında kalma riski en fazla %5. Önerilen: kazanma olasılığı en yüksek. Riskli: önerilenden 2 puan fazla indirim.

Örnek küçük olduğundan sonuç aralıkları geniştir. En yararlı geliştirme, bütün teklif listesi bilinen ihale sayısını artırmaktır (ihale bültenlerinde tam listeler yayımlanıyor).

## 5. Veritabanı alanları

- **tenders:** `id, ikn, kikDecisionNo, title, regionId, subeId, subeName, workGroup, date, approxCost, nCoeff, reportedBoundaryValue, verificationStatus, officialSourceType, officialSourceUrl, verificationSource, winnerCompetitorId, bids[{competitorId, amount, isValid}]`. İsteğe bağlı: `participantIds` (katıldığı bilinen, tutarı bilinmeyen firmalar), `allBidAmounts` (tam teklif listesi), `highestBid`, `lowestBid`, `dataNote`.
- **competitors:** `id, name, shortName, hqCity, primaryRegions, primaryBranches, workGroups, officialSourceType, verificationSource, website, signals`. Otomatik eklenenlerde `syncedAutomatically: true`.
- **metadata:** `version, includeSecondarySources, ignoredIkns` (kullanıcının sildiği, taramanın yeniden eklemeyeceği ihaleler), `lastUpdated, lastOfficialSync`.

Yeni elle girilen ihalelerin `id` değeri `T-`, taramanın eklediklerininki `TND-` ile başlar. Taşıma işlemi bu ayrımı kullanır.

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
