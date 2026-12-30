# DSİ İhale Zekası (v2.7.0)

DSİ yapım ihalelerine teklif hazırlayan firmalar için Windows masaüstü programı. Geçmiş ihaleleri ve teklifleri kaydeder, sınır değeri Kamu İhale Genel Tebliği 45.1.1'e göre hesaplar, yeni bir ihale için tahmini sınır değer aralığı ve teklif seçenekleri gösterir.

Sonuçlar tahmindir. Teklif vermeden önce idari şartname, EKAP kayıtları ve kendi keşfiniz esas alınmalıdır.

## Veritabanında ne var?

`data/verified_db.json` içinde 120 ihale ve 131 firma kayıtlıdır.

| Kaynak düzeyi | Anlamı | İhale sayısı |
| :--- | :--- | ---: |
| EKAP / KİK sayfasından | Bilgi resmî sayfada görüldü | 7 |
| İkincil kaynak | İhale bülteni, haber sitesi veya internet araması. Resmî sayfada teyit edilmedi | 113 |
| Elle girildi | Kullanıcının kendi girdiği kayıt | 0 |
| İnceleme bekliyor | Otomatik internet aramasının bulduğu kayıt. Hesaplara girmez | 0 |

- Kaynağı bulunamayan değerler boş bırakılır ve "Bilinmiyor" yazar.
- Sınır değer 18 ihalede biliniyor. Bunların 15'inde yaklaşık maliyet de var.
- Bütün teklifleri bilinen 5 ihale var (122 teklif). Tekliflerin genel dağılımı bu 5 ihaleden hesaplanır.
- Bir firma için tahmin yapılabilmesi için tutarı bilinen en az 3 teklif gerekir. Şu an 2 firma bu koşulu sağlıyor; diğerlerinde "Veri yetersiz" yazar.
- Genel Özet ekranındaki kutuyla ikincil kaynaklı kayıtlar hesap dışında bırakılabilir.

## Ekranlar

1. **Genel Özet ve İhale Arşivi:** kayıtlı ihaleler, firmalar ve ortalama indirimler.
2. **Yeni İhale Teklif Hesaplama:** yaklaşık maliyet, N katsayısı ve beklenen teklif sayısıyla 10.000 denemelik simülasyon.
3. **Rakip Firma Kayıtları:** firmaların kayıtlı ihaleleri ve web sitesinden bilgi sorgulama.
4. **Bölge ve Şube Bazlı Rakip Analizi:** 26 bölge, Genel Müdürlük ve bağlı şubeler.
5. **İhale Tutanağı ve Veri Girişi:** elle giriş, EKAP metni yapıştırma, CSV aktarımı.
6. **Otomatik Resmi Veri Tarama:** EKAP, DSİ bölge siteleri ve internet araması.
7. **KİK Sınır Değer Hesap Cetveli:** hesabın bütün adımları.

## Sınır değer hesabı

`KikBoundaryEngine` (`src/ui/kik-engine.js`) şu adımları uygular:

1. Yaklaşık maliyetin (YM) %40'ından düşük ve %120'sinden yüksek teklifler çıkarılır. Kalanların ortalaması ve standart sapması (σ) bulunur.
2. Ortalama ± σ aralığındaki tekliflerin ortalaması alınır (Tort2).
3. $C = T_{ort2} / YM$ ve
   - $C < 0{,}60$ ise $K = C$
   - $0{,}60 \le C \le 1{,}00$ ise $K = (3{,}2C - C^2 - 0{,}6) / (C + 1)$
   - $C > 1{,}00$ ise $K = (C^2 - 0{,}8C + 1{,}4) / (C + 1)$
4. $SD = (K \times T_{ort2}) / (C \times N)$

**N katsayısı idari şartnamede yazar.** Bütün teklifleri bilinen 5 DSİ ihalesinde N = 1,00'dır ve formül bu ihalelerde açıklanan sınır değeri en fazla 0,39 TL farkla verir. Programın varsayılanı bu nedenle 1,00'dır.

## Kurulum

`DSIIhaleZekasi_Kurulum_Setup.exe` dosyasını çalıştırın. .NET 10 Masaüstü Çalışma Zamanı gerekir. Program `%LOCALAPPDATA%\Programs\DSI_Ihale_Zekasi` klasörüne kurulur. Sessiz kurulum:

```powershell
.\DSIIhaleZekasi_Kurulum_Setup.exe --silent
```

Güncelleme, kurulu veritabanının üzerine yazmaz. Eski sürümden gelen veritabanı ilk açılışta yeni yapıya taşınır, elle girilen ihale ve firmalar korunur, eski dosya `verified_db.yedek-….json` adıyla saklanır.

Derleme komutları, dosya yapısı ve veri kuralları [PROJECT.md](PROJECT.md) içindedir.
