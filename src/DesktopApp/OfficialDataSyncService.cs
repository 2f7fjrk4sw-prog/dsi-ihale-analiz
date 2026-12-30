using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using System.Xml.Linq;

namespace DSIIhaleZekasi
{
    /// <summary>
    /// KİK (Kamu İhale Kurumu - ekap.kik.gov.tr / kik.gov.tr) ve DSİ (dsi.gov.tr / bolge01..26.dsi.gov.tr)
    /// kamuya açık resmi kaynaklarından düzenli aralıklarla (periyodik) yeni DSİ yapım ihalelerini,
    /// sınır değerleri, yaklaşık maliyetleri ve rakip müteahhit tekliflerini toplayıp
    /// doğrulanmış yerel veritabanını (verified_db.json) güncelleyen servis.
    /// </summary>
    internal sealed class OfficialDataSyncService
    {
        private static readonly UTF8Encoding Utf8NoBom = new(false);
        private static readonly CultureInfo TrCulture = new("tr-TR");
        public static readonly SemaphoreSlim DbFileLock = new(1, 1);
        // kik-engine.js içindeki DATABASE_VERSION ile aynı olmalıdır.
        internal const string DatabaseVersion = "2.11.0";

        private readonly string _dbFilePath;
        private readonly string _syncStateFilePath;
        private readonly HttpClient _httpClient;
        private readonly SemaphoreSlim _syncLock = new(1, 1);
        private System.Threading.Timer? _periodicTimer;

        private bool _isRunning;
        private bool _autoSyncEnabled = true;
        private int _intervalMinutes = 30;
        private DateTime? _lastSyncTime;
        private DateTime? _nextSyncTime;
        private int _totalScansRun;
        private int _totalNewTendersAdded;
        private int _totalNewCompetitorsAdded;
        private int _regionSearchCursor;
        private string _lastSyncTrigger = "Henüz çalıştırılmadı";
        private string _lastSyncStatus = "Hazır";

        private readonly List<SyncLogEntry> _recentLogs = new();
        private readonly List<OfficialAnnouncementItem> _discoveredAnnouncements = new();
        private readonly List<SourceHealthItem> _sourceHealth = new();
        private readonly HashSet<string> _monitoredEkapUrls = new(StringComparer.OrdinalIgnoreCase);
        private readonly HashSet<string> _searchedDsiProjectUrls = new(StringComparer.OrdinalIgnoreCase);

        public OfficialDataSyncService(string dbFilePath)
        {
            _dbFilePath = dbFilePath;
            string dataDir = Path.GetDirectoryName(dbFilePath) ?? AppContext.BaseDirectory;
            _syncStateFilePath = Path.Combine(dataDir, "official_sync_state.json");

            var handler = new HttpClientHandler
            {
                AutomaticDecompression = DecompressionMethods.GZip | DecompressionMethods.Deflate,
                AllowAutoRedirect = true
            };
            _httpClient = new HttpClient(handler)
            {
                Timeout = TimeSpan.FromSeconds(15)
            };
            _httpClient.DefaultRequestHeaders.TryAddWithoutValidation(
                "User-Agent",
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36"
            );
            _httpClient.DefaultRequestHeaders.TryAddWithoutValidation(
                "Sec-Ch-Ua",
                "\"Chromium\";v=\"136\", \"Google Chrome\";v=\"136\", \"Not.A/Brand\";v=\"99\""
            );
            _httpClient.DefaultRequestHeaders.TryAddWithoutValidation(
                "Sec-Ch-Ua-Platform",
                "\"Windows\""
            );
            _httpClient.DefaultRequestHeaders.TryAddWithoutValidation(
                "Accept",
                "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8"
            );
            _httpClient.DefaultRequestHeaders.TryAddWithoutValidation(
                "Accept-Language",
                "tr-TR,tr;q=0.9,en-US;q=0.8,en;q=0.7"
            );

            SeedDefaultOfficialEndpoints();
            LoadPersistedSyncState();
        }

        private void SeedDefaultOfficialEndpoints()
        {
            // EKAP Vatandaş Kurul Karar Göster (HTTPS 200 OK - Doğrudan Kamuya Açık Resmi KİK Kararları - Bölge ve Şube Müdürlükleri)
            string[] seedKararIds =
            {
                "36dbe294c85e3f82560977f6360b181e20969943eaef4682c1dda24d0286162f", // 2026/UY.I-949 - İKN 2025/1751337 - DSİ 20. Bölge / 204. Şube Kilis-Musabeyli İçmesuyu Arıtma Tesisi
                "82671fad68878417a98e2b44deec27a94fffad7bb7017720b07f9fc3d1467315", // 2026/UY.I-873 - İKN 2025/2255946 - DSİ 8. Bölge / 81. Şube Erzurum Aziziye Pulur Çayı 1. Kısım Taşkın Kontrol
                "253dff5cdaacf36c4c7bc71f9fb3cab1cbab46faa4f12ff2cb6ec98cc21a34fe", // 2026/UY.II-325 - İKN 2025/1354433 - DSİ 21. Bölge / 212. Şube Denizli-Sarayköy ve Muğla Akaryakıt İstasyonu
                "5eb22c2069ae89dcb8e9b05b455f90fcc3eb6d11b489e1a06862affec29c6593", // 2026/UY.I-892 - İKN 2025/1969352 - DSİ 12. Bölge / 123. Şube Yozgat Aydıncık Kösrelik Göleti İkmali 2. Kısım
                "259e48ebe687189c4c4a6f60dc23bdaf115a74e6f5c64dfb28ac0e48090b211a", // 2026/UY.II-643 - İKN 2025/2110590 - DSİ 1. Bölge / 15. Şube Kocaeli Kandıra Arıklar Göleti Sulaması 2. Kısım
                "883c4801a6359c8780e391b35cf0141f1964f524b08bbcbf3eb85677ec820913", // 2026/UY.II-1764 - İKN 2025/1888777 - DSİ 11. Bölge / 113. Şube Tekirdağ İnecik 1-2 ve Dedecik Barajları İsale Hattı
                "04cd70ce8b3fe8fa29c90b950ca490ef60c14c283caeab3fe663c1965f960666", // 2025/UY.I-2762 - İKN 2025/635261 - DSİ 12. Bölge / 122. Şube Nevşehir Bayramhacılı Pompaj Sulaması
                "f3a2818a4c24696278deb56d0468cf3a321ad4c59e6653d97e1e8a2d10575ef0", // 2025/UY.II-874 - İKN 2024/1548525 - DSİ 1. Bölge / 11. Şube Bursa Demirtaş Barajı Sulaması Yenilemesi
                "493e40ce6d3807a95c012e4eab4d23c4cd6668b1290d2c1ee1a1bd91c513d92c&KararMetni=b22c23a24e2ca2ca3da80c180335771bfd7e346af1ae3926fcd15685db2b8a1e" // 2024/UY.I-603 - İKN 2023/894949 - DSİ 10. Bölge / 101. Şube Diyarbakır
            };

            foreach (string kid in seedKararIds)
            {
                _monitoredEkapUrls.Add($"https://ekap.kik.gov.tr/EKAP/Vatandas/KurulKararGoster.aspx?KararId={kid}");
            }

            // EKAP Bir Bakışta İhale (HTTPS 200 OK - Doğrudan Kamuya Açık Resmi İhale Özeti & Sözleşme Bilgileri)
            _monitoredEkapUrls.Add(
                "https://ekap.kik.gov.tr/EKAP/Ortak/BirBakistaIhale.aspx?IdareId=d43e8dcb8867568afb82f21a60e8abb1be0d7994008ffeda8f0d841048c53e2c&IhaleId=f0479ec25e152acb3e21c47aa592064d15b213964bfff098e9581e8d453287df"
            );
        }

        public void StartBackgroundScheduler()
        {
            ScheduleTimer(initialDelaySeconds: 2);
        }

        private void ScheduleTimer(int initialDelaySeconds)
        {
            _periodicTimer?.Dispose();
            if (!_autoSyncEnabled)
            {
                _nextSyncTime = null;
                return;
            }

            int periodMs = Math.Max(5, _intervalMinutes) * 60 * 1000;
            _nextSyncTime = DateTime.Now.AddSeconds(initialDelaySeconds > 0 ? initialDelaySeconds : _intervalMinutes * 60);

            _periodicTimer = new System.Threading.Timer(async _ =>
            {
                await RunSyncCycleAsync("Periyodik Otomatik Tarama");
                if (_autoSyncEnabled)
                {
                    _nextSyncTime = DateTime.Now.AddMinutes(_intervalMinutes);
                }
            }, null, initialDelaySeconds * 1000, periodMs);
        }

        public async Task<string> GetStatusJsonAsync()
        {
            await Task.CompletedTask;
            int monitoredCount;
            lock (_monitoredEkapUrls)
            {
                monitoredCount = _monitoredEkapUrls.Count;
            }

            int pendingReviewCount = 0;
            try
            {
                if (File.Exists(_dbFilePath))
                {
                    await DbFileLock.WaitAsync();
                    try
                    {
                        string dbRaw = await File.ReadAllTextAsync(_dbFilePath, Encoding.UTF8);
                        var dbNode = JsonNode.Parse(dbRaw)?.AsObject();
                        if (dbNode?["tenders"] is JsonArray tendersNode)
                        {
                            pendingReviewCount = tendersNode.Count(t => t?["verificationStatus"]?.GetValue<string>() == "PENDING_REVIEW");
                        }
                    }
                    finally
                    {
                        DbFileLock.Release();
                    }
                }
            }
            catch { }

            var statusObj = new JsonObject
            {
                ["ok"] = true,
                ["isRunning"] = _isRunning,
                ["autoSyncEnabled"] = _autoSyncEnabled,
                ["intervalMinutes"] = _intervalMinutes,
                ["lastSyncTime"] = _lastSyncTime?.ToString("yyyy-MM-dd HH:mm:ss") ?? "",
                ["nextSyncTime"] = _nextSyncTime?.ToString("yyyy-MM-dd HH:mm:ss") ?? "",
                ["lastSyncTrigger"] = _lastSyncTrigger,
                ["lastSyncStatus"] = _lastSyncStatus,
                ["totalScansRun"] = _totalScansRun,
                ["totalNewTendersAdded"] = _totalNewTendersAdded,
                ["totalNewCompetitorsAdded"] = _totalNewCompetitorsAdded,
                ["monitoredEndpointCount"] = monitoredCount,
                ["pendingReviewCount"] = pendingReviewCount
            };

            var healthArr = new JsonArray();
            lock (_sourceHealth)
            {
                foreach (var h in _sourceHealth)
                {
                    healthArr.Add(new JsonObject
                    {
                        ["sourceName"] = h.SourceName,
                        ["endpointUrl"] = h.EndpointUrl,
                        ["status"] = h.Status,
                        ["httpCode"] = h.HttpCode,
                        ["lastChecked"] = h.LastChecked,
                        ["itemsFound"] = h.ItemsFound
                    });
                }
            }
            statusObj["sourceHealth"] = healthArr;

            var logsArr = new JsonArray();
            lock (_recentLogs)
            {
                foreach (var l in _recentLogs.Take(40))
                {
                    logsArr.Add(new JsonObject
                    {
                        ["timestamp"] = l.Timestamp,
                        ["source"] = l.Source,
                        ["level"] = l.Level,
                        ["message"] = l.Message,
                        ["ikn"] = l.Ikn ?? ""
                    });
                }
            }
            statusObj["recentLogs"] = logsArr;

            var annArr = new JsonArray();
            lock (_discoveredAnnouncements)
            {
                foreach (var a in _discoveredAnnouncements.Take(35))
                {
                    annArr.Add(new JsonObject
                    {
                        ["date"] = a.Date,
                        ["source"] = a.Source,
                        ["regionId"] = a.RegionId,
                        ["title"] = a.Title,
                        ["url"] = a.Url,
                        ["category"] = a.Category
                    });
                }
            }
            statusObj["discoveredAnnouncements"] = annArr;

            return statusObj.ToJsonString(new JsonSerializerOptions { WriteIndented = true });
        }

        public string UpdateConfig(bool autoSyncEnabled, int intervalMinutes)
        {
            _autoSyncEnabled = autoSyncEnabled;
            _intervalMinutes = Math.Clamp(intervalMinutes, 5, 1440);
            ScheduleTimer(initialDelaySeconds: _autoSyncEnabled ? _intervalMinutes * 60 : 0);
            SavePersistedSyncState();

            AddLog("Sistem Zamanlayıcı", "INFO",
                _autoSyncEnabled
                    ? $"Periyodik resmi veri tarama zamanlayıcısı güncellendi: Her {_intervalMinutes} dakikada bir otomatik kontrol aktif."
                    : "Periyodik otomatik tarama kullanıcı tarafından duraklatıldı.");

            return "{\"status\":\"updated\"}";
        }

        public async Task<string> FetchAndImportSingleOfficialUrlAsync(string targetUrl)
        {
            if (string.IsNullOrWhiteSpace(targetUrl))
                return "{\"ok\":false,\"error\":\"Geçerli bir resmi URL giriniz.\"}";

            targetUrl = targetUrl.Trim();
            if (!targetUrl.StartsWith("https://ekap.kik.gov.tr", StringComparison.OrdinalIgnoreCase) &&
                !targetUrl.StartsWith("https://kik.gov.tr", StringComparison.OrdinalIgnoreCase) &&
                !targetUrl.StartsWith("https://www.kik.gov.tr", StringComparison.OrdinalIgnoreCase) &&
                !targetUrl.Contains(".dsi.gov.tr", StringComparison.OrdinalIgnoreCase) &&
                !targetUrl.StartsWith("https://dsi.gov.tr", StringComparison.OrdinalIgnoreCase) &&
                !targetUrl.StartsWith("https://www.dsi.gov.tr", StringComparison.OrdinalIgnoreCase))
            {
                return "{\"ok\":false,\"error\":\"Sadece resmi kamu uzantılı (.kik.gov.tr ve .dsi.gov.tr) bağlantılar kabul edilmektedir.\"}";
            }

            lock (_monitoredEkapUrls)
            {
                _monitoredEkapUrls.Add(targetUrl);
            }
            var report = await RunSyncCycleAsync("Tekil Resmi Bağlantı İçe Aktarımı: " + targetUrl, prioritizedUrl: targetUrl);
            return report;
        }

        public async Task<string> RunSyncCycleAsync(string triggerReason, string? prioritizedUrl = null)
        {
            if (!await _syncLock.WaitAsync(0))
            {
                return await GetStatusJsonAsync();
            }

            _isRunning = true;
            _lastSyncTrigger = triggerReason;
            _lastSyncStatus = "Resmi kaynaklar taranıyor...";

            int cycleNewTenders = 0;
            int cycleNewCompetitors = 0;
            int cycleUpdatedTenders = 0;

            try
            {
                AddLog("Senkronizasyon Motoru", "INFO", $"Resmi kaynak taraması başlatıldı ({triggerReason}).");

                var currentHealth = new List<SourceHealthItem>();

                // 1. AŞAMA: Kamu RSS / İndeks Beslemelerinden Yeni EKAP KararId / BirBakistaIhale Bağlantılarını Keşfet
                try
                {
                    await DiscoverNewOfficialLinksFromRssAsync(currentHealth);
                }
                catch (Exception exRss)
                {
                    AddLog("Kamu İndeks Keşfi", "WARN", $"RSS/İndeks keşfinde kısmi uyarı: {exRss.Message}");
                }

                // 2. AŞAMA: DSİ Genel Müdürlüğü ve 26 Bölge Müdürlüğünün Kendi Resmi Web Sitelerini Tara
                try
                {
                    await ScanDsiRegionalWebsitesAsync(currentHealth);
                }
                catch (Exception exDsi)
                {
                    AddLog("DSİ Bölge Siteleri", "WARN", $"DSİ bölge taramasında kısmi uyarı: {exDsi.Message}");
                }

                // 3. AŞAMA: EKAP KurulKararGoster.aspx ve BirBakistaIhale.aspx Sayfalarını Eşzamanlı İndir ve Ayrıştır
                List<string> urlsToScan;
                lock (_monitoredEkapUrls)
                {
                    urlsToScan = _monitoredEkapUrls.ToList();
                }

                if (!string.IsNullOrWhiteSpace(prioritizedUrl))
                {
                    urlsToScan.RemoveAll(u => string.Equals(u, prioritizedUrl, StringComparison.OrdinalIgnoreCase));
                    urlsToScan.Insert(0, prioritizedUrl);
                }

                var parsedRecords = new List<ParsedOfficialTender>();
                int ekapSuccessCount = 0;

                using (var throttler = new SemaphoreSlim(6))
                {
                    var ekapTasks = urlsToScan.Select(async url =>
                    {
                        await throttler.WaitAsync();
                        try
                        {
                            using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(10));
                            var response = await _httpClient.GetAsync(url, cts.Token);
                            if (!response.IsSuccessStatusCode) return;

                            string html = await response.Content.ReadAsStringAsync(cts.Token);
                            if (string.IsNullOrWhiteSpace(html) || html.Length < 500) return;

                            Interlocked.Increment(ref ekapSuccessCount);

                            ParsedOfficialTender? parsed = null;
                            if (url.Contains("KurulKararGoster.aspx", StringComparison.OrdinalIgnoreCase))
                            {
                                parsed = ParseKikKurulKararHtml(html, url);
                            }
                            else if (url.Contains("BirBakistaIhale.aspx", StringComparison.OrdinalIgnoreCase))
                            {
                                parsed = ParseEkapBirBakistaIhaleHtml(html, url);
                            }

                            if (parsed != null && !string.IsNullOrWhiteSpace(parsed.Ikn))
                            {
                                lock (parsedRecords)
                                {
                                    parsedRecords.Add(parsed);
                                }
                            }
                        }
                        catch (Exception ex)
                        {
                            AddLog("EKAP Bağlantı", "WARN", $"Resmi sayfa okunurken zaman aşımı/uyarı: {ex.Message}");
                        }
                        finally
                        {
                            throttler.Release();
                        }
                    });
                    await Task.WhenAll(ekapTasks);
                }

                // 4. AŞAMA: DSİ Bölge Sitelerinden Çekilen İlan/Haberleri İnternette Arat ve Yüklenici Firmaları Doğrula
                try
                {
                    await SearchWebForDsiProjectContractorsAsync(currentHealth, parsedRecords);
                }
                catch (Exception exSearch)
                {
                    AddLog("DSİ Web+İnternet Arama", "WARN", $"DSİ proje internet aramasında uyarı: {exSearch.Message}");
                }

                currentHealth.Insert(0, new SourceHealthItem
                {
                    SourceName = "EKAP Resmi Kurul Kararları & Bir Bakışta İhale (ekap.kik.gov.tr)",
                    EndpointUrl = "https://ekap.kik.gov.tr/EKAP/Vatandas/KurulKararGoster.aspx",
                    Status = ekapSuccessCount > 0 ? "AKTİF (HTTPS 200 OK)" : "ERİŞİM UYARISI",
                    HttpCode = ekapSuccessCount > 0 ? 200 : 503,
                    LastChecked = DateTime.Now.ToString("HH:mm:ss"),
                    ItemsFound = parsedRecords.Count
                });

                // 5. AŞAMA: Ayrıştırılan Resmi İhale ve Rakip Kayıtlarını verified_db.json İçerisine Birleştir
                if (parsedRecords.Count > 0 && File.Exists(_dbFilePath))
                {
                    var mergeResult = await MergeOfficialRecordsIntoDatabaseAsync(parsedRecords);
                    cycleNewTenders = mergeResult.newTenders;
                    cycleNewCompetitors = mergeResult.newCompetitors;
                    cycleUpdatedTenders = mergeResult.updatedTenders;
                }

                lock (_sourceHealth)
                {
                    _sourceHealth.Clear();
                    _sourceHealth.AddRange(currentHealth);
                }

                _totalScansRun++;
                _totalNewTendersAdded += cycleNewTenders;
                _totalNewCompetitorsAdded += cycleNewCompetitors;
                _lastSyncTime = DateTime.Now;
                if (_autoSyncEnabled)
                {
                    _nextSyncTime = DateTime.Now.AddMinutes(_intervalMinutes);
                }

                _lastSyncStatus = cycleNewTenders > 0 || cycleNewCompetitors > 0
                    ? $"Tamamlandı ({cycleNewTenders} yeni ihale, {cycleNewCompetitors} yeni firma eklendi)"
                    : $"Yeni kayıt yok ({parsedRecords.Count} ihale sayfası okundu)";

                AddLog("Senkronizasyon Motoru", "SUCCESS",
                    $"Tarama tamamlandı: {parsedRecords.Count} ihale sayfası okundu, {cycleNewTenders} yeni ihale ve {cycleNewCompetitors} yeni firma eklendi, {cycleUpdatedTenders} kayıtta boş alan dolduruldu.");

                SavePersistedSyncState();
            }
            catch (Exception ex)
            {
                _lastSyncStatus = "Hata: " + ex.Message;
                AddLog("Senkronizasyon Motoru", "ERROR", "Senkronizasyon sırasında hata oluştu: " + ex.Message);
            }
            finally
            {
                _isRunning = false;
                _syncLock.Release();
            }

            return await GetStatusJsonAsync();
        }

        // =====================================================================
        // KANAL 1 & 2: EKAP KURUL KARARI VE BİR BAKIŞTA İHALE HTML AYRIŞTIRICILARI
        // =====================================================================
        private ParsedOfficialTender? ParseKikKurulKararHtml(string html, string sourceUrl)
        {
            string clean = CleanHtmlToPlainText(html);
            if (!clean.Contains("KAMU İHALE KURULU KARARI", StringComparison.OrdinalIgnoreCase))
                return null;

            // Sadece DSİ (Devlet Su İşleri) ihalelerini filtrele
            string idare = ExtractBetween(clean, "İHALEYİ YAPAN İDARE:", "BAŞVURUYA KONU İHALE:").Trim(' ', ',', ':', ';', '-');
            if (string.IsNullOrWhiteSpace(idare))
                return null;

            if (!idare.Contains("Devlet Su İşleri", StringComparison.OrdinalIgnoreCase) &&
                !idare.Contains("DSİ", StringComparison.OrdinalIgnoreCase) &&
                !idare.Contains("Dsi", StringComparison.OrdinalIgnoreCase))
            {
                return null;
            }

            string kararNo = ExtractRegexGroup(clean, @"Karar\s*No\s*:\s*([0-9]{4}\/[A-Z0-9\.\-]+)");
            string kararTarihi = ExtractRegexGroup(clean, @"Karar\s*Tarihi\s*:\s*([0-9]{2}\.[0-9]{2}\.[0-9]{4})");
            string basvuruSahibi = ExtractBetween(clean, "BAŞVURU SAHİBİ:", "İHALEYİ YAPAN İDARE:").Trim(' ', ',', ':', ';');

            string konuIhaleBlock = ExtractBetween(clean, "BAŞVURUYA KONU İHALE:", "KURUM TARAFINDAN YAPILAN İNCELEME:");
            string ikn = ExtractRegexGroup(konuIhaleBlock, @"([0-9]{4}\/[0-9]{4,8})");
            if (string.IsNullOrWhiteSpace(ikn))
            {
                ikn = ExtractRegexGroup(clean, @"([0-9]{4}\/[0-9]{5,8})\s*İhale\s*Kayıt\s*Numaralı");
            }
            if (string.IsNullOrWhiteSpace(ikn))
                return null;

            string title = ExtractRegexGroup(konuIhaleBlock, @"[“""]([^”""]{6,180})[”""]");
            if (string.IsNullOrWhiteSpace(title))
            {
                title = konuIhaleBlock
                    .Replace(ikn, "", StringComparison.OrdinalIgnoreCase)
                    .Replace("İhale Kayıt Numaralı", "", StringComparison.OrdinalIgnoreCase)
                    .Replace("İhalesi", "", StringComparison.OrdinalIgnoreCase)
                    .Trim(' ', '“', '”', '"', ',', '-', ':');
            }

            string ihaleTarihiRaw = ExtractRegexGroup(clean, @"tarafından\s+([0-9]{2}\.[0-9]{2}\.[0-9]{4})\s+tarihinde");
            string? isoDate = ConvertTrDateToIso(ihaleTarihiRaw);

            string regionId = MapIdareAndTitleToDsiRegion(idare, title);
            string workGroup = DetermineDsiWorkGroup(title);
            double? nCoeff = ExtractNCoefficient(clean);

            // Yaklaşık Maliyet ve Sınır Değer tespiti
            double approxCost = ExtractTurkishCurrencyNearKeyword(clean, new[]
            {
                @"yaklaşık\s+maliyet(?:in|i|inin)?\s+([0-9]{1,3}(?:\.[0-9]{3})+(?:,[0-9]{1,2})?)\s*(?:TL|TRY|₺|\?)",
                @"([0-9]{1,3}(?:\.[0-9]{3})+(?:,[0-9]{1,2})?)\s*(?:TL|TRY|₺|\?)\s+(?:olan\s+)?yaklaşık\s+maliyet"
            });

            double boundaryValue = ExtractTurkishCurrencyNearKeyword(clean, new[]
            {
                @"sınır\s+değer(?:in|i|inin)?\s+([0-9]{1,3}(?:\.[0-9]{3})+(?:,[0-9]{1,2})?)\s*(?:TL|TRY|₺|\?)",
                @"([0-9]{1,3}(?:\.[0-9]{3})+(?:,[0-9]{1,2})?)\s*(?:TL|TRY|₺|\?)\s+olarak\s+(?:belirlenen|hesaplanan)\s+sınır\s+değer"
            });

            // Teklif sahipleri: yalnızca kararda yazan ad ve tutarlar. Tutarı yazmayan istekli Amount = 0 ile katılımcı sayılır.
            // Ardından "-" gelen unvan, iş ortaklığının ilk üyesidir; ad orada kesilmez.
            const string companyEnd = @"(?:Şti\.|A\.Ş\.|Ortaklığı|Anonim\s+Şirketi|Limited\s+Şirketi)(?!\s*[-–&])";
            string winnerName = "";
            foreach (string pattern in new[]
            {
                @"ihalenin\s+(?:aşırı\s+düşük\s+teklif\s+açıklaması\s+uygun\s+görülen\s+)?([A-ZÇĞİÖŞÜ0-9][^,;]{5,130}?" + companyEnd + @")['’]?(?:nin|n[ıiuü]n)?\s+üzerinde\s+bırakıldığı",
                @"İhale\s+üzerinde\s+bırakılan\s+(?:istekli\s+)?(?:olan\s+)?([A-ZÇĞİÖŞÜ0-9][^,;]{5,130}?" + companyEnd + ")"
            })
            {
                winnerName = CleanCompanyName(ExtractRegexGroup(clean, pattern));
                if (IsValidExtractedCompanyName(winnerName)) break;
                winnerName = "";
            }

            var extractedBids = new List<ParsedBidItem>();
            var bidRegexMatches = Regex.Matches(clean,
                @"([A-ZÇĞİÖŞÜ][A-Za-zÇĞİÖŞÜçğıöşü0-9\.\-&\s]{4,110}?" + companyEnd + @")['’]?\s*(?:nin|n[ıiuü]n|e\s+ait|tarafından(?:\s+ihaleye)?)?\s*([0-9]{1,3}(?:\.[0-9]{3}){2,}(?:,[0-9]{2})?)\s*(?:TL|TRY|₺|\?)(.{0,40})",
                RegexOptions.CultureInvariant);
            foreach (Match m in bidRegexMatches)
            {
                // Aynı kalıp iş deneyim ve ciro tutarlarında da geçer; tutarın teklif olduğu açıkça yazmalı.
                if (!m.Groups[3].Value.Contains("teklif", StringComparison.OrdinalIgnoreCase)) continue;
                string name = CleanCompanyName(m.Groups[1].Value);
                double amount = ParseTrNumber(m.Groups[2].Value);
                if (!IsValidExtractedCompanyName(name) || IsTebligExampleAmount(amount)) continue;
                if (extractedBids.Any(b => IsSameCompany(b.CompanyName, name))) continue;
                extractedBids.Add(new ParsedBidItem { CompanyName = name, Amount = amount });
            }

            void AddParticipant(string rawName)
            {
                string name = CleanCompanyName(rawName);
                if (!IsValidExtractedCompanyName(name) || !Regex.IsMatch(name, companyEnd + "$", RegexOptions.IgnoreCase)) return;
                if (extractedBids.Any(b => IsSameCompany(b.CompanyName, name))) return;
                extractedBids.Add(new ParsedBidItem { CompanyName = name });
            }

            AddParticipant(winnerName);
            AddParticipant(ExtractRegexGroup(basvuruSahibi, "^(.*?" + companyEnd + ")"));

            // Kurul düzeltici işlem istemişse ihale yeniden değerlendirilir; komisyonun seçtiği firma kazanan sayılamaz.
            bool reEvaluated = Regex.IsMatch(clean, @"bendi\s+gereğince\s+(?:düzeltici\s+işlem\s+belirlenmesine|ihalenin\s+iptaline)", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);
            if (!reEvaluated && winnerName != "")
            {
                var winner = extractedBids.FirstOrDefault(b => IsSameCompany(b.CompanyName, winnerName));
                if (winner != null) winner.IsWinner = true;
            }

            if (approxCost <= 0 && boundaryValue <= 0 && extractedBids.Count == 0)
                return null;

            return new ParsedOfficialTender
            {
                Ikn = ikn,
                KikDecisionNo = kararNo,
                Title = title,
                AuthorityName = idare,
                RegionId = regionId,
                WorkGroup = workGroup,
                DateIso = isoDate,
                ApproxCost = approxCost,
                NCoeff = nCoeff,
                BoundaryValue = boundaryValue,
                OfficialSourceType = "KIK_KURUL_KARARI",
                OfficialSourceUrl = sourceUrl,
                VerificationSource = $"Kamu İhale Kurulu Kararı No: {kararNo} ({kararTarihi} - ekap.kik.gov.tr) & İKN: {ikn}",
                Note = reEvaluated
                    ? "Karar metninden otomatik okundu. KİK yeniden değerlendirme istemiş; nihai yüklenici bilinmiyor."
                    : "Karar metninden otomatik okundu; kararda yazmayan alanlar boş bırakıldı.",
                Bids = extractedBids
            };
        }

        // KİK kararlarında alıntılanan Tebliğ örneğindeki tutarlar (gerçek teklif değildir)
        private static bool IsTebligExampleAmount(double amount) =>
            amount is 100000000 or 110000000 or 90000000;

        private static bool IsSameCompany(string a, string b) => NormalizeCompanyName(a) == NormalizeCompanyName(b);

        private ParsedOfficialTender? ParseEkapBirBakistaIhaleHtml(string html, string sourceUrl)
        {
            string clean = CleanHtmlToPlainText(html);
            if (!clean.Contains("Bir Bakışta İhale", StringComparison.OrdinalIgnoreCase))
                return null;

            string ikn = ExtractRegexGroup(clean, @"İhale\s*Kayıt\s*No\s*([0-9]{4}\/[0-9]{4,8})");
            if (string.IsNullOrWhiteSpace(ikn))
                return null;

            string idare = ExtractBetween(clean, "İhaleyi Yapan İdare Adı", "İdarenin İli").Trim();
            if (!idare.Contains("DEVLET SU İŞLERİ", StringComparison.OrdinalIgnoreCase) &&
                !idare.Contains("DSİ", StringComparison.OrdinalIgnoreCase))
            {
                return null;
            }

            string title = ExtractBetween(clean, "İhale Adı", "İhale Türü").Trim();
            if (string.IsNullOrWhiteSpace(title))
                title = $"DSİ Yapım İhalesi ({ikn})";

            string ihaleTarihiRaw = ExtractRegexGroup(clean, @"([0-9]{2}\.[0-9]{2}\.[0-9]{4})\s+[0-9]{2}:[0-9]{2}");
            string sonucTarihiRaw = ExtractRegexGroup(clean, @"Sonuç\s*İlanı\s*([0-9]{2}\.[0-9]{2}\.[0-9]{4})");
            string? isoDate = ConvertTrDateToIso(ihaleTarihiRaw);

            double approxCost = ExtractTurkishCurrencyNearKeyword(clean, new[]
            {
                @"Yaklaşık\s*Maliyet\s*([0-9]{1,3}(?:\.[0-9]{3})+(?:,[0-9]{1,2})?)\s*(?:TRY|TL)"
            });

            double contractPrice = ExtractTurkishCurrencyNearKeyword(clean, new[]
            {
                @"İlk\s*Sözleşme\s*Bilgileri\s*([0-9]{1,3}(?:\.[0-9]{3})+(?:,[0-9]{1,2})?)\s*(?:TRY|TL)"
            });

            double highestBid = ExtractTurkishCurrencyNearKeyword(clean, new[]
            {
                @"En\s*Yüksek\s*Teklif\s*([0-9]{1,3}(?:\.[0-9]{3})+(?:,[0-9]{1,2})?)\s*(?:TRY|TL)"
            });

            double lowestBid = ExtractTurkishCurrencyNearKeyword(clean, new[]
            {
                @"En\s*Düşük\s*Teklif\s*([0-9]{1,3}(?:\.[0-9]{3})+(?:,[0-9]{1,2})?)\s*(?:TRY|TL)"
            });

            string winnerName = ExtractRegexGroup(clean, @"Sonuç\s*İlanı\s*[0-9]{2}\.[0-9]{2}\.[0-9]{4}\s+Sözleşme\s*Bilgileri\s+(.+?)\s+İdare\s*Adı");
            if (string.IsNullOrWhiteSpace(winnerName))
            {
                int lastIdx = clean.LastIndexOf("Sözleşme Bilgileri", StringComparison.OrdinalIgnoreCase);
                if (lastIdx >= 0)
                {
                    string tail = clean.Substring(lastIdx + "Sözleşme Bilgileri".Length);
                    int idareIdx = tail.IndexOf("İdare Adı", StringComparison.OrdinalIgnoreCase);
                    if (idareIdx > 0) winnerName = tail.Substring(0, idareIdx);
                }
            }
            winnerName = CleanCompanyName(winnerName);

            string regionId = MapIdareAndTitleToDsiRegion(idare, title);
            string workGroup = DetermineDsiWorkGroup(title);
            double? nCoeff = ExtractNCoefficient(clean);

            if (approxCost <= 0 && contractPrice <= 0)
                return null;

            var bids = new List<ParsedBidItem>();
            if (!string.IsNullOrWhiteSpace(winnerName) && contractPrice > 0)
            {
                bids.Add(new ParsedBidItem
                {
                    CompanyName = winnerName,
                    Amount = contractPrice,
                    IsWinner = true
                });
            }

            return new ParsedOfficialTender
            {
                Ikn = ikn,
                Title = title,
                AuthorityName = idare,
                RegionId = regionId,
                WorkGroup = workGroup,
                DateIso = isoDate,
                ApproxCost = approxCost,
                NCoeff = nCoeff,
                OfficialSourceType = "EKAP_SONUC_ILANI",
                OfficialSourceUrl = sourceUrl,
                VerificationSource = $"EKAP Bir Bakışta İhale sayfası, İKN: {ikn} (sonuç ilanı: {sonucTarihiRaw}, ekap.kik.gov.tr)",
                Bids = bids,
                HighestBid = highestBid,
                LowestBid = lowestBid,
                Note = "EKAP sonuç sayfasında sınır değer yazmıyor."
            };
        }

        // =====================================================================
        // KANAL 3: KAMU RSS / İNDEKS BESLEMELERİNDEN YENİ KARAR KEŞFİ
        // =====================================================================
        private async Task DiscoverNewOfficialLinksFromRssAsync(List<SourceHealthItem> healthList)
        {
            var priorityPool = new[]
            {
                ("DSI-01", "Bursa"), ("DSI-02", "İzmir"), ("DSI-13", "Antalya"),
                ("DSI-14", "İstanbul"), ("DSI-23", "Kastamonu"), ("DSI-26", "Artvin"),
                ("DSI-03", "Eskişehir"), ("DSI-07", "Samsun"), ("DSI-10", "Diyarbakır")
            };
            var rotTarget = priorityPool[_regionSearchCursor % priorityPool.Length];
            string rotCityEscaped = Uri.EscapeDataString(rotTarget.Item2);

            string[] rssQueries =
            {
                "https://www.bing.com/search?q=site%3Aekap.kik.gov.tr%2FEKAP%2FVatandas%2FKurulKararGoster.aspx+%22Devlet+Su+%C4%B0%C5%9Fleri%22&format=rss",
                "https://www.bing.com/search?q=site%3Aekap.kik.gov.tr%2FEKAP%2FOrtak%2FBirBakistaIhale.aspx+%22DEVLET+SU+%C4%B0%C5%9ELER%C4%B0%22&format=rss",
                $"https://www.bing.com/search?q=site%3Ataahhuthaber.com+DS%C4%B0+{rotCityEscaped}+ihale&format=rss",
                "https://news.google.com/rss/search?q=Devlet+Su+%C4%B0%C5%9Fleri+baraj+OR+g%C3%B6let+OR+sulama+ihale&hl=tr&gl=TR&ceid=TR:tr"
            };

            int totalRssItems = 0;
            int rssSuccess = 0;

            foreach (string rssUrl in rssQueries)
            {
                try
                {
                    using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(10));
                    var resp = await _httpClient.GetAsync(rssUrl, cts.Token);
                    if (!resp.IsSuccessStatusCode) continue;

                    rssSuccess++;
                    string xmlText = await resp.Content.ReadAsStringAsync(cts.Token);
                    if (!xmlText.Contains("<item", StringComparison.OrdinalIgnoreCase)) continue;

                    var doc = XDocument.Parse(xmlText);
                    foreach (var item in doc.Descendants("item").Take(15))
                    {
                        string title = WebUtility.HtmlDecode(item.Element("title")?.Value ?? "").Trim();
                        string desc = WebUtility.HtmlDecode(item.Element("description")?.Value ?? "");
                        string link = item.Element("link")?.Value?.Trim() ?? "";
                        string pubDate = item.Element("pubDate")?.Value ?? "";

                        if (TryRegisterEkapLink(link))
                        {
                            AddLog("Resmi İndeks Keşfi", "INFO", $"Yeni EKAP resmi karar/ihale bağlantısı keşfedildi: {link}");
                        }

                        // Açıklama içindeki EKAP bağlantılarını da havuza al
                        foreach (Match em in Regex.Matches(desc, @"https?://ekap\.kik\.gov\.tr/EKAP/(?:Vatandas/KurulKararGoster|Ortak/BirBakistaIhale)\.aspx\?[^\s""'<>]+", RegexOptions.IgnoreCase))
                        {
                            TryRegisterEkapLink(WebUtility.HtmlDecode(em.Value));
                        }

                        if (!string.IsNullOrWhiteSpace(title) &&
                            !IsNonConstructionNoiseTitle(title) &&
                            (IsDsiConstructionTitle(title) ||
                             link.Contains("kik.gov.tr", StringComparison.OrdinalIgnoreCase) ||
                             link.Contains("taahhuthaber", StringComparison.OrdinalIgnoreCase) ||
                             !string.IsNullOrWhiteSpace(ExtractIknFromText(title + " " + desc))))
                        {
                            totalRssItems++;
                            string mappedRegion = MapIdareAndTitleToDsiRegion(title, title + " " + CleanHtmlToPlainText(desc));
                            AddDiscoveredAnnouncement(new OfficialAnnouncementItem
                            {
                                Date = FormatRssDate(pubDate),
                                Source = link.Contains("kik.gov.tr", StringComparison.OrdinalIgnoreCase)
                                    ? "KİK / EKAP Resmi Kayıt"
                                    : (link.Contains("taahhuthaber", StringComparison.OrdinalIgnoreCase) ? "TaahhütHaber İhale İndeksi" : "Kamu İhale / DSİ Haber Radarı"),
                                RegionId = mappedRegion,
                                Title = title,
                                Url = link,
                                Category = "KAMU_RADAR"
                            });
                        }
                    }
                }
                catch
                {
                    // RSS zaman aşımı durumunda diğer kanallara devam et
                }
            }

            healthList.Add(new SourceHealthItem
            {
                SourceName = "Kamu İhale & DSİ Yeni İhale Keşif İndeksi (RSS/Atom)",
                EndpointUrl = "https://ekap.kik.gov.tr / TaahhütHaber / Kamu İndeks",
                Status = rssSuccess > 0 ? "AKTİF (HTTPS 200 OK)" : "BEKLEMEDE",
                HttpCode = rssSuccess > 0 ? 200 : 408,
                LastChecked = DateTime.Now.ToString("HH:mm:ss"),
                ItemsFound = totalRssItems
            });
        }

        // =====================================================================
        // KANAL 4: DSİ GENEL MÜDÜRLÜĞÜ VE 26 BÖLGE MÜDÜRLÜĞÜ RESMİ WEB SİTELERİ
        // =====================================================================
        private async Task ScanDsiRegionalWebsitesAsync(List<SourceHealthItem> healthList)
        {
            var dsiTargets = new (string RegionId, string Name, string BaseUrl)[]
            {
                ("DSI-GM", "DSİ Genel Müdürlüğü (dsi.gov.tr)", "https://dsi.gov.tr"),
                ("DSI-01", "DSİ 1. Bölge (Bursa/Kocaeli/Yalova)", "https://bolge01.dsi.gov.tr"),
                ("DSI-02", "DSİ 2. Bölge (İzmir/Manisa/Uşak)", "https://bolge02.dsi.gov.tr"),
                ("DSI-03", "DSİ 3. Bölge (Eskişehir/Sakarya/Bilecik/Kütahya)", "https://bolge03.dsi.gov.tr"),
                ("DSI-04", "DSİ 4. Bölge (Konya/Karaman/Aksaray/Niğde)", "https://bolge04.dsi.gov.tr"),
                ("DSI-05", "DSİ 5. Bölge (Ankara/Çankırı/Bolu/Düzce)", "https://bolge05.dsi.gov.tr"),
                ("DSI-06", "DSİ 6. Bölge (Adana/Mersin/Osmaniye/Hatay)", "https://bolge06.dsi.gov.tr"),
                ("DSI-07", "DSİ 7. Bölge (Samsun/Amasya/Tokat/Sinop/Ordu)", "https://bolge07.dsi.gov.tr"),
                ("DSI-08", "DSİ 8. Bölge (Erzurum/Ağrı/Erzincan/Bayburt)", "https://bolge08.dsi.gov.tr"),
                ("DSI-09", "DSİ 9. Bölge (Elazığ/Malatya/Tunceli/Bingöl)", "https://bolge09.dsi.gov.tr"),
                ("DSI-10", "DSİ 10. Bölge (Diyarbakır/Mardin/Batman/Siirt/Şırnak)", "https://bolge10.dsi.gov.tr"),
                ("DSI-11", "DSİ 11. Bölge (Edirne/Tekirdağ/Kırklareli)", "https://bolge11.dsi.gov.tr"),
                ("DSI-12", "DSİ 12. Bölge (Kayseri/Nevşehir/Yozgat/Kırşehir)", "https://bolge12.dsi.gov.tr"),
                ("DSI-13", "DSİ 13. Bölge (Antalya/Alanya)", "https://bolge13.dsi.gov.tr"),
                ("DSI-14", "DSİ 14. Bölge (İstanbul/Melen)", "https://bolge14.dsi.gov.tr"),
                ("DSI-15", "DSİ 15. Bölge (Şanlıurfa/Viranşehir)", "https://bolge15.dsi.gov.tr"),
                ("DSI-16", "DSİ 16. Bölge (Ilısu / Arşiv - 2025 Kararnamesi)", "https://bolge16.dsi.gov.tr"),
                ("DSI-17", "DSİ 17. Bölge (Van/Bitlis/Hakkari/Muş)", "https://bolge17.dsi.gov.tr"),
                ("DSI-18", "DSİ 18. Bölge (Isparta/Burdur/Afyonkarahisar)", "https://bolge18.dsi.gov.tr"),
                ("DSI-19", "DSİ 19. Bölge (Sivas)", "https://bolge19.dsi.gov.tr"),
                ("DSI-20", "DSİ 20. Bölge (Kahramanmaraş/Gaziantep/Adıyaman/Kilis)", "https://bolge20.dsi.gov.tr"),
                ("DSI-21", "DSİ 21. Bölge (Aydın/Denizli/Muğla)", "https://bolge21.dsi.gov.tr"),
                ("DSI-22", "DSİ 22. Bölge (Trabzon/Rize/Giresun/Gümüşhane)", "https://bolge22.dsi.gov.tr"),
                ("DSI-23", "DSİ 23. Bölge (Kastamonu/Karabük/Bartın/Zonguldak)", "https://bolge23.dsi.gov.tr"),
                ("DSI-24", "DSİ 24. Bölge (Kars/Ardahan/Iğdır)", "https://bolge24.dsi.gov.tr"),
                ("DSI-25", "DSİ 25. Bölge (Balıkesir/Çanakkale)", "https://bolge25.dsi.gov.tr"),
                ("DSI-26", "DSİ 26. Bölge (Artvin/Yusufeli/Çoruh)", "https://bolge26.dsi.gov.tr")
            };

            string[] subPaths = { "", "/Ihale/IhaleListe", "/Ihale/IhaleSonuc", "/Ihale/Arsiv", "/Duyuru/DuyuruListe", "/Duyuru/TumDuyurular" };

            int reachableRegions = 0;
            int archivedRegions = 0;
            int announcementsFound = 0;

            using var throttler = new SemaphoreSlim(6);
            var tasks = dsiTargets.Select(async target =>
            {
                await throttler.WaitAsync();
                bool regionReachable = false;
                bool saw404 = false;
                try
                {
                    foreach (string subPath in subPaths)
                    {
                        try
                        {
                            string pageUrl = target.BaseUrl.TrimEnd('/') + subPath;
                            using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(10));
                            var resp = await _httpClient.GetAsync(pageUrl, cts.Token);
                            if (resp.StatusCode == HttpStatusCode.NotFound)
                            {
                                saw404 = true;
                                continue;
                            }
                            if (!resp.IsSuccessStatusCode) continue;

                            regionReachable = true;
                            string html = await resp.Content.ReadAsStringAsync(cts.Token);

                            var linkMatches = Regex.Matches(html,
                                @"<a[^>]+href=[""']([^""']*?(?:/Ihale/Detay/|/Duyuru/Detay/|/Haber/Detay/)[^""']*)[""'][^>]*>([\s\S]*?)</a>([\s\S]{0,360})",
                                RegexOptions.IgnoreCase);

                            int pageValidCount = 0;
                            foreach (Match m in linkMatches.Cast<Match>().Take(40))
                            {
                                string href = m.Groups[1].Value.Trim();
                                string innerText = WebUtility.HtmlDecode(Regex.Replace(Regex.Replace(m.Groups[2].Value, "<[^>]+>", " "), @"\s+", " ")).Trim();
                                string rawText = innerText;

                                // Kart içindeki resme sarılı <a> boşsa yanındaki başlığı (<h1-h5>, title, strong) yakala
                                if (rawText.Length < 12)
                                {
                                    var headingMatch = Regex.Match(m.Groups[3].Value, @"<(?:h[1-5]|strong|p|div)[^>]*>([\s\S]{10,220}?)</(?:h[1-5]|strong|p|div)>", RegexOptions.IgnoreCase);
                                    if (headingMatch.Success)
                                    {
                                        rawText = WebUtility.HtmlDecode(Regex.Replace(Regex.Replace(headingMatch.Groups[1].Value, "<[^>]+>", " "), @"\s+", " ")).Trim();
                                    }
                                }

                                if (!IsDsiConstructionTitle(rawText)) continue;

                                string fullUrl = href.StartsWith("http", StringComparison.OrdinalIgnoreCase)
                                    ? href
                                    : target.BaseUrl.TrimEnd('/') + "/" + href.TrimStart('/');

                                Interlocked.Increment(ref announcementsFound);
                                AddDiscoveredAnnouncement(new OfficialAnnouncementItem
                                {
                                    Date = DateTime.Now.ToString("dd.MM.yyyy"),
                                    Source = target.Name,
                                    RegionId = target.RegionId,
                                    Title = rawText,
                                    Url = fullUrl,
                                    Category = href.Contains("/Ihale/", StringComparison.OrdinalIgnoreCase)
                                        ? "DSİ BÖLGE İHALE"
                                        : (href.Contains("/Duyuru/", StringComparison.OrdinalIgnoreCase) ? "DSİ RESMİ DUYURU" : "DSİ BÖLGE HABER")
                                });

                                pageValidCount++;
                                if (pageValidCount >= 6) break;
                            }
                        }
                        catch
                        {
                            // Tekil alt sayfa zaman aşımına uğrarsa sonraki alt sayfaya geç
                        }
                    }

                    if (regionReachable)
                    {
                        Interlocked.Increment(ref reachableRegions);
                    }
                    else if (saw404 || target.RegionId == "DSI-16")
                    {
                        Interlocked.Increment(ref archivedRegions);
                        AddLog("DSİ Bölge Siteleri", "INFO",
                            $"{target.RegionId} ({target.BaseUrl}) arşiv/kapalı bölge portalı (HTTP 404) olarak işaretlendi.");
                    }
                }
                finally
                {
                    throttler.Release();
                }
            });

            await Task.WhenAll(tasks);

            string statusSummary = reachableRegions > 0
                ? (archivedRegions > 0
                    ? $"AKTİF ({reachableRegions}/27 Aktif, {archivedRegions} Arşiv/Kapalı)"
                    : $"AKTİF ({reachableRegions}/27 Resmi Bölge Portalı)")
                : "BEKLEMEDE";

            healthList.Add(new SourceHealthItem
            {
                SourceName = "DSİ Genel Müdürlüğü ve 26 Bölge Müdürlüğü Resmi Web Siteleri (bolge01..26.dsi.gov.tr)",
                EndpointUrl = "https://dsi.gov.tr & https://bolge01..26.dsi.gov.tr (/Ihale/IhaleListe, /Ihale/IhaleSonuc, /Ihale/Arsiv, /Duyuru/DuyuruListe)",
                Status = statusSummary,
                HttpCode = reachableRegions > 0 ? 200 : 408,
                LastChecked = DateTime.Now.ToString("HH:mm:ss"),
                ItemsFound = announcementsFound
            });
        }

        // =====================================================================
        // YÜKLENİCİ FİRMA WEB SİTESİNDEN OTOMATİK ANALİZ VE PROFİL SORGULAMA
        // =====================================================================
        public async Task<string> InspectCompanyWebsiteAsync(string rawUrl, string? competitorId = null)
        {
            string candidate = (rawUrl ?? "").Trim();
            if (string.IsNullOrWhiteSpace(candidate))
            {
                return new JsonObject { ["ok"] = false, ["error"] = "Web adresi boş olamaz." }.ToJsonString();
            }

            if (!candidate.StartsWith("http://", StringComparison.OrdinalIgnoreCase) &&
                !candidate.StartsWith("https://", StringComparison.OrdinalIgnoreCase))
            {
                candidate = "https://" + candidate.TrimStart('/');
            }

            if (!Uri.TryCreate(candidate, UriKind.Absolute, out Uri? baseUri) ||
                (baseUri.Scheme != Uri.UriSchemeHttp && baseUri.Scheme != Uri.UriSchemeHttps))
            {
                return new JsonObject { ["ok"] = false, ["error"] = "Yalnızca geçerli http:// veya https:// adresleri sorgulanabilir." }.ToJsonString();
            }

            // SSRF koruması: yerel ağ ve loopback adreslerini reddet
            string host = baseUri.Host;
            if (host.Equals("localhost", StringComparison.OrdinalIgnoreCase) || host.EndsWith(".local", StringComparison.OrdinalIgnoreCase))
            {
                return new JsonObject { ["ok"] = false, ["error"] = "Yerel ağ adresleri sorgulanamaz." }.ToJsonString();
            }
            if (IPAddress.TryParse(host, out var directIp) && IsPrivateOrLoopbackIp(directIp))
            {
                return new JsonObject { ["ok"] = false, ["error"] = "Özel veya loopback IP adresleri sorgulanamaz." }.ToJsonString();
            }
            try
            {
                var resolved = await Dns.GetHostAddressesAsync(host);
                if (resolved.Any(IsPrivateOrLoopbackIp))
                {
                    return new JsonObject { ["ok"] = false, ["error"] = "Alan adı özel ağ IP adresine çözümlendiği için engellendi." }.ToJsonString();
                }
            }
            catch (Exception dnsEx)
            {
                return new JsonObject { ["ok"] = false, ["error"] = $"Alan adı çözümlenemedi ({host}): {dnsEx.Message}" }.ToJsonString();
            }

            string homeHtml = await TryFetchRawPageAsync(baseUri.AbsoluteUri, 10);
            if (string.IsNullOrWhiteSpace(homeHtml))
            {
                return new JsonObject { ["ok"] = false, ["error"] = $"{baseUri.Host} web sitesine bağlanılamadı veya sayfa boş döndü." }.ToJsonString();
            }

            var combinedText = new StringBuilder();
            combinedText.AppendLine(ExtractVisibleTextFromHtml(homeHtml));

            // Hakkımızda, Kurumsal, Projeler, İletişim alt sayfalarından ek bilgi topla (en fazla 3 alt sayfa)
            string origin = $"{baseUri.Scheme}://{baseUri.Authority}";
            string[] subCandidates = { "/hakkimizda", "/kurumsal", "/projeler", "/projelerimiz", "/referanslar", "/iletisim" };
            int subSuccess = 0;
            foreach (string sp in subCandidates)
            {
                if (subSuccess >= 3) break;
                string subHtml = await TryFetchRawPageAsync(origin + sp, 6);
                if (!string.IsNullOrWhiteSpace(subHtml) && subHtml.Length > 400)
                {
                    combinedText.AppendLine(ExtractVisibleTextFromHtml(subHtml));
                    subSuccess++;
                }
            }

            string fullText = combinedText.ToString();
            string title = ExtractHtmlTagText(homeHtml, "title");
            string metaDesc = ExtractMetaDescription(homeHtml);
            string h1 = ExtractHtmlTagText(homeHtml, "h1");

            string detectedCompanyName = InferCompanyNameFromWeb(title, h1, fullText, host);
            string detectedCity = InferTurkishCityFromWeb(fullText);
            var emails = Regex.Matches(fullText, @"\b[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}\b", RegexOptions.IgnoreCase)
                .Select(m => m.Value.ToLowerInvariant())
                .Distinct()
                .Take(4)
                .ToList();
            var phones = Regex.Matches(fullText, @"(?:\+90|0)\s*\(?\s*\d{3}\s*\)?[\s.\-]*\d{3}[\s.\-]*\d{2}[\s.\-]*\d{2}")
                .Select(m => Regex.Replace(m.Value, @"\s+", " ").Trim())
                .Distinct()
                .Take(4)
                .ToList();

            string[] dsiKeywords = { "DSİ", "Devlet Su İşleri", "Baraj", "Gölet", "Sulama", "Taşkın", "Dere Islahı", "İsale", "İçmesuyu", "Altyapı", "Tünel", "Regülatör", "Kanalizasyon", "HES" };
            var matchedKeywords = dsiKeywords
                .Where(kw => fullText.Contains(kw, StringComparison.OrdinalIgnoreCase))
                .Distinct()
                .ToList();

            var projectMentions = Regex.Matches(fullText, @"([A-ZÇĞİÖŞÜ0-9][^.\n]{6,90}(?:Barajı|Göleti|Sulaması|Islahı|Taşkın|İkmali|İnşaatı))", RegexOptions.IgnoreCase)
                .Select(m => Regex.Replace(m.Groups[1].Value, @"\s+", " ").Trim())
                .Where(s => s.Length >= 14 && s.Length <= 110)
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .Take(6)
                .ToList();

            var profileObj = new JsonObject
            {
                ["url"] = baseUri.AbsoluteUri,
                ["domain"] = host.Replace("www.", "", StringComparison.OrdinalIgnoreCase),
                ["title"] = title,
                ["metaDescription"] = metaDesc,
                ["detectedCompanyName"] = detectedCompanyName,
                ["detectedCity"] = detectedCity,
                ["emails"] = new JsonArray(emails.Select(e => JsonValue.Create(e)).ToArray()),
                ["phones"] = new JsonArray(phones.Select(p => JsonValue.Create(p)).ToArray()),
                ["sectorKeywords"] = new JsonArray(matchedKeywords.Select(k => JsonValue.Create(k)).ToArray()),
                ["projectMentions"] = new JsonArray(projectMentions.Select(p => JsonValue.Create(p)).ToArray()),
                ["inspectedAt"] = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss"),
                ["subpagesScanned"] = subSuccess
            };

            string? updatedCompId = null;
            if (!string.IsNullOrWhiteSpace(competitorId))
            {
                await DbFileLock.WaitAsync();
                try
                {
                    if (File.Exists(_dbFilePath))
                    {
                        string rawDb = await File.ReadAllTextAsync(_dbFilePath, Encoding.UTF8);
                        var root = JsonNode.Parse(rawDb)?.AsObject();
                        var comps = root?["competitors"]?.AsArray();
                        var targetComp = comps?
                            .Select(n => n as JsonObject)
                            .FirstOrDefault(c => c != null && string.Equals(c["id"]?.GetValue<string>(), competitorId, StringComparison.OrdinalIgnoreCase));

                        if (root != null && targetComp != null)
                        {
                            targetComp["website"] = baseUri.AbsoluteUri;
                            targetComp["websiteOwner"] = targetComp["shortName"]?.GetValue<string>() ?? detectedCompanyName;
                            targetComp["websiteProfile"] = JsonNode.Parse(profileObj.ToJsonString());
                            var partnersArr = targetComp["partnerWebsites"]?.AsArray() ?? new JsonArray();
                            if (!partnersArr.Any(x => string.Equals(x?["url"]?.GetValue<string>(), baseUri.AbsoluteUri, StringComparison.OrdinalIgnoreCase)))
                            {
                                partnersArr.Insert(0, new JsonObject
                                {
                                    ["name"] = targetComp["shortName"]?.GetValue<string>() ?? detectedCompanyName,
                                    ["url"] = baseUri.AbsoluteUri
                                });
                            }
                            targetComp["partnerWebsites"] = partnersArr;

                            string updatedJson = root.ToJsonString(new JsonSerializerOptions { WriteIndented = true });
                            await File.WriteAllTextAsync(_dbFilePath, updatedJson, Utf8NoBom);
                            byte[] hash = SHA256.HashData(Encoding.UTF8.GetBytes(updatedJson));
                            await File.WriteAllTextAsync(_dbFilePath + ".sha256", Convert.ToHexString(hash), Utf8NoBom);
                            updatedCompId = competitorId;
                        }
                    }
                }
                finally
                {
                    DbFileLock.Release();
                }
            }

            AddLog("Web Sitesi Sorgulama", "SUCCESS",
                $"Kurumsal web sitesi analiz edildi: {detectedCompanyName} ({baseUri.Host}) — {matchedKeywords.Count} DSİ/altyapı anahtar kelimesi, {projectMentions.Count} proje referansı bulundu.");

            return new JsonObject
            {
                ["ok"] = true,
                ["updatedCompetitorId"] = updatedCompId ?? "",
                ["profile"] = profileObj
            }.ToJsonString();
        }

        private static bool IsPrivateOrLoopbackIp(IPAddress ip)
        {
            if (IPAddress.IsLoopback(ip)) return true;
            if (ip.AddressFamily == System.Net.Sockets.AddressFamily.InterNetworkV6)
            {
                return ip.IsIPv6LinkLocal || ip.IsIPv6SiteLocal || ip.IsIPv6Multicast;
            }
            byte[] b = ip.GetAddressBytes();
            if (b.Length != 4) return false;
            return b[0] == 10 ||
                   (b[0] == 172 && b[1] >= 16 && b[1] <= 31) ||
                   (b[0] == 192 && b[1] == 168) ||
                   (b[0] == 169 && b[1] == 254) ||
                   b[0] == 0;
        }

        private static string ExtractVisibleTextFromHtml(string html)
        {
            string noScripts = Regex.Replace(html, @"<(?:script|style|noscript|svg)[^>]*>[\s\S]*?</(?:script|style|noscript|svg)>", " ", RegexOptions.IgnoreCase);
            string stripped = Regex.Replace(noScripts, @"<[^>]+>", "\n");
            return WebUtility.HtmlDecode(Regex.Replace(stripped, @"[ \t\r]+", " "));
        }

        private static string ExtractHtmlTagText(string html, string tagName)
        {
            var m = Regex.Match(html, $@"<{tagName}[^>]*>([\s\S]*?)</{tagName}>", RegexOptions.IgnoreCase);
            if (!m.Success) return "";
            return WebUtility.HtmlDecode(Regex.Replace(Regex.Replace(m.Groups[1].Value, "<[^>]+>", " "), @"\s+", " ")).Trim();
        }

        private static string ExtractMetaDescription(string html)
        {
            var m = Regex.Match(html, @"<meta[^>]+name=[""']description[""'][^>]+content=[""']([^""']*)[""']", RegexOptions.IgnoreCase);
            if (!m.Success) m = Regex.Match(html, @"<meta[^>]+content=[""']([^""']*)[""'][^>]+name=[""']description[""']", RegexOptions.IgnoreCase);
            return m.Success ? WebUtility.HtmlDecode(m.Groups[1].Value).Trim() : "";
        }

        private static string InferCompanyNameFromWeb(string title, string h1, string fullText, string host)
        {
            var legalMatch = Regex.Match(fullText, @"([A-ZÇĞİÖŞÜ][^\n|•]{4,85}?(?:A\.Ş\.|Anonim Şirketi|Ltd\. Şti\.|Limited Şirketi|İnşaat[^\n|•]{0,30}))");
            if (legalMatch.Success)
            {
                string found = Regex.Replace(legalMatch.Groups[1].Value, @"\s+", " ").Trim();
                if (found.Length >= 6 && found.Length <= 100) return found;
            }
            if (!string.IsNullOrWhiteSpace(title) && title.Length >= 4)
            {
                string firstPart = title.Split(new[] { '|', '-', '—', '•' }, StringSplitOptions.RemoveEmptyEntries).FirstOrDefault()?.Trim() ?? title;
                if (firstPart.Length >= 4) return firstPart;
            }
            if (!string.IsNullOrWhiteSpace(h1) && h1.Length >= 4) return h1;
            return host.Replace("www.", "", StringComparison.OrdinalIgnoreCase).ToUpperInvariant();
        }

        private static string InferTurkishCityFromWeb(string fullText)
        {
            string[] cities = { "Ankara", "İstanbul", "İzmir", "Bursa", "Antalya", "Adana", "Konya", "Gaziantep", "Şanlıurfa", "Diyarbakır", "Mersin", "Kayseri", "Eskişehir", "Samsun", "Trabzon", "Elazığ", "Malatya", "Erzurum", "Van", "Kahramanmaraş", "Isparta", "Balıkesir", "Kocaeli", "Tekirdağ", "Edirne", "Sivas", "Denizli", "Aydın", "Muğla", "Kastamonu" };
            foreach (string c in cities)
            {
                if (Regex.IsMatch(fullText, $@"\b{Regex.Escape(c)}\b", RegexOptions.IgnoreCase))
                    return c;
            }
            return "";
        }

        // =====================================================================
        // KANAL 5: DSİ BÖLGE PROJELERİNİ İNTERNETTE ARATARAK YÜKLENİCİ RAKİP KEŞFİ
        // =====================================================================
        private async Task SearchWebForDsiProjectContractorsAsync(
            List<SourceHealthItem> healthList,
            List<ParsedOfficialTender> parsedRecords)
        {
            var priorityRegions = new[] { "DSI-01", "DSI-02", "DSI-13", "DSI-14", "DSI-23", "DSI-26" };
            var searchTargets = new List<(string RegionId, string Title, string Source, string Url, bool IsRegionSweep)>();
            var coveredRegions = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

            lock (_discoveredAnnouncements)
            {
                // Önce öncelikli bölgelerden, sonra diğer bölgelerden her bölgeden en fazla 1 yapım projesi seç
                var ordered = _discoveredAnnouncements
                    .Where(a => !_searchedDsiProjectUrls.Contains(a.Url) && IsDsiConstructionTitle(a.Title))
                    .OrderByDescending(a => Array.IndexOf(priorityRegions, a.RegionId) >= 0 ? 1 : 0)
                    .ToList();

                foreach (var proj in ordered)
                {
                    if (coveredRegions.Add(proj.RegionId))
                    {
                        searchTargets.Add((proj.RegionId, proj.Title, proj.Source, proj.Url, false));
                        if (searchTargets.Count >= 4) break;
                    }
                }
            }

            // Eksik/öncelikli bölgeler + 26 bölge arasında round-robin bölge taraması ekle
            var all26Regions = Enumerable.Range(1, 26).Select(i => $"DSI-{i:D2}").ToArray();
            foreach (string pri in priorityRegions)
            {
                if (searchTargets.Count >= 7) break;
                if (!coveredRegions.Contains(pri))
                {
                    string city = GuessCityFromRegionOrTitle(pri, "");
                    int regNum = int.Parse(pri.Substring(4), CultureInfo.InvariantCulture);
                    searchTargets.Add((pri, $"DSİ {regNum}. Bölge {city} baraj gölet sulama yapım ihalesi", $"DSİ {regNum}. Bölge ({city})", $"https://bolge{regNum:D2}.dsi.gov.tr/Ihale/IhaleListe", true));
                    coveredRegions.Add(pri);
                }
            }

            for (int step = 0; step < 26 && searchTargets.Count < 8; step++)
            {
                int idx = (_regionSearchCursor + step) % all26Regions.Length;
                string regId = all26Regions[idx];
                if (coveredRegions.Add(regId))
                {
                    string city = GuessCityFromRegionOrTitle(regId, "");
                    int regNum = idx + 1;
                    searchTargets.Add((regId, $"DSİ {regNum}. Bölge {city} yapım ihalesi", $"DSİ {regNum}. Bölge ({city})", $"https://bolge{regNum:D2}.dsi.gov.tr/Ihale/IhaleListe", true));
                }
            }
            _regionSearchCursor = (_regionSearchCursor + 3) % 26;

            int queriedCount = 0;
            int contractorMatches = 0;
            var fetchedPageCache = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

            foreach (var target in searchTargets)
            {
                if (!target.IsRegionSweep)
                {
                    _searchedDsiProjectUrls.Add(target.Url);
                }
                queriedCount++;

                string city = GuessCityFromRegionOrTitle(target.RegionId, target.Title);
                string shortKeywords = BuildShortProjectKeywords(target.Title);
                string regNumText = target.RegionId.StartsWith("DSI-", StringComparison.OrdinalIgnoreCase) && int.TryParse(target.RegionId.Substring(4), out int rn)
                    ? $"DSİ {rn}. Bölge"
                    : "DSİ";

                string[] rawQueries = target.IsRegionSweep
                    ? new[]
                    {
                        $"{regNumText} {city} ihale (ekap OR taahhuthaber OR yüklenici OR sözleşme)",
                        $"DSİ {city} baraj OR gölet OR sulama OR taşkın ihale"
                    }
                    : new[]
                    {
                        $"{shortKeywords} {city} DSİ ihale (ekap OR taahhuthaber OR sözleşme)",
                        $"{shortKeywords} {city} ihale"
                    };

                var searchFeeds = new List<string>();
                foreach (string q in rawQueries)
                {
                    string eq = Uri.EscapeDataString(q);
                    searchFeeds.Add($"https://www.bing.com/search?q={eq}&format=rss");
                    searchFeeds.Add($"https://news.google.com/rss/search?q={eq}&hl=tr&gl=TR&ceid=TR:tr");
                }

                bool matchedTarget = false;
                foreach (string feedUrl in searchFeeds)
                {
                    if (matchedTarget) break;

                    try
                    {
                        using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(10));
                        var resp = await _httpClient.GetAsync(feedUrl, cts.Token);
                        if (!resp.IsSuccessStatusCode) continue;

                        string xmlText = await resp.Content.ReadAsStringAsync(cts.Token);
                        if (!xmlText.Contains("<item", StringComparison.OrdinalIgnoreCase))
                            continue;

                        var doc = XDocument.Parse(xmlText);
                        int pageFetchBudget = 2;

                        foreach (var item in doc.Descendants("item").Take(8))
                        {
                            string itemTitle = WebUtility.HtmlDecode(item.Element("title")?.Value ?? "").Trim();
                            string itemDesc = WebUtility.HtmlDecode(item.Element("description")?.Value ?? "");
                            string itemLink = item.Element("link")?.Value?.Trim() ?? "";
                            string combinedSnippet = itemTitle + " " + CleanHtmlToPlainText(itemDesc);

                            // Doğrudan EKAP Kurul Kararı / Bir Bakışta İhale linki çıkarsa havuza al ve hemen ayrıştırmayı dene
                            if (TryRegisterEkapLink(itemLink))
                            {
                                AddLog("DSİ Web + İnternet Keşfi", "INFO", $"Arama motorundan yeni EKAP bağlantısı bulundu: {itemLink}");
                            }

                            if (IsDirectEkapDetailUrl(itemLink) && fetchedPageCache.Add(itemLink))
                            {
                                string ekapHtml = await TryFetchRawPageAsync(itemLink, 10);
                                if (!string.IsNullOrWhiteSpace(ekapHtml))
                                {
                                    ParsedOfficialTender? ekapParsed = itemLink.Contains("KurulKararGoster.aspx", StringComparison.OrdinalIgnoreCase)
                                        ? ParseKikKurulKararHtml(ekapHtml, itemLink)
                                        : ParseEkapBirBakistaIhaleHtml(ekapHtml, itemLink);

                                    if (ekapParsed != null && !string.IsNullOrWhiteSpace(ekapParsed.Ikn))
                                    {
                                        lock (parsedRecords)
                                        {
                                            if (!parsedRecords.Any(r => r.Ikn.Equals(ekapParsed.Ikn, StringComparison.OrdinalIgnoreCase)))
                                            {
                                                parsedRecords.Add(ekapParsed);
                                                contractorMatches++;
                                                matchedTarget = true;
                                            }
                                        }
                                        if (matchedTarget) break;
                                    }
                                }
                            }

                            string foundIkn = ExtractIknFromText(combinedSnippet);
                            string foundContractor = ExtractContractorFlexible(combinedSnippet);
                            double approxCost = 0;
                            double contractPrice = 0;
                            bool isDsiPage = MentionsDsi(combinedSnippet);

                            // RSS özeti eksik kaldıysa ve link açık bir sayfa ise (Google News şifreli yönlendirmesi değilse) hedef sayfayı oku
                            bool hasDsiSignal = combinedSnippet.Contains("DSİ", StringComparison.OrdinalIgnoreCase) ||
                                                combinedSnippet.Contains("Devlet Su", StringComparison.OrdinalIgnoreCase) ||
                                                combinedSnippet.Contains(city, StringComparison.OrdinalIgnoreCase) ||
                                                IsDsiConstructionTitle(itemTitle);

                            if ((string.IsNullOrWhiteSpace(foundIkn) || string.IsNullOrWhiteSpace(foundContractor)) &&
                                pageFetchBudget > 0 &&
                                hasDsiSignal &&
                                CanFetchTargetPageUrl(itemLink) &&
                                fetchedPageCache.Add(itemLink))
                            {
                                pageFetchBudget--;
                                string pageHtml = await TryFetchRawPageAsync(itemLink, 9);
                                if (!string.IsNullOrWhiteSpace(pageHtml))
                                {
                                    foreach (Match em in Regex.Matches(pageHtml, @"https?://ekap\.kik\.gov\.tr/EKAP/(?:Vatandas/KurulKararGoster|Ortak/BirBakistaIhale)\.aspx\?[^\s""'<>]+", RegexOptions.IgnoreCase))
                                    {
                                        TryRegisterEkapLink(WebUtility.HtmlDecode(em.Value));
                                    }

                                    string pageText = CleanHtmlToPlainText(pageHtml);
                                    isDsiPage = isDsiPage || MentionsDsi(pageText);
                                    if (string.IsNullOrWhiteSpace(foundIkn))
                                        foundIkn = ExtractIknFromText(pageText);
                                    if (string.IsNullOrWhiteSpace(foundContractor))
                                        foundContractor = ExtractContractorFlexible(pageText);

                                    approxCost = ExtractTurkishCurrencyNearKeyword(pageText, new[]
                                    {
                                        @"Yaklaşık\s*Maliyet\s*[:\-]?\s*([0-9]{1,3}(?:\.[0-9]{3})+(?:,[0-9]{1,2})?)\s*(?:TL|TRY)",
                                        @"([0-9]{1,3}(?:\.[0-9]{3})+(?:,[0-9]{1,2})?)\s*(?:TL|TRY)\s*yaklaşık\s*maliyet"
                                    });
                                    contractPrice = ExtractTurkishCurrencyNearKeyword(pageText, new[]
                                    {
                                        @"Sözleşme\s*(?:Bedeli|Tutarı)\s*[:\-]?\s*([0-9]{1,3}(?:\.[0-9]{3})+(?:,[0-9]{1,2})?)\s*(?:TL|TRY)",
                                        @"([0-9]{1,3}(?:\.[0-9]{3})+(?:,[0-9]{1,2})?)\s*(?:TL|TRY)\s*(?:bedelle|sözleşme)"
                                    });
                                }
                            }

                            if (!string.IsNullOrWhiteSpace(foundIkn) && !string.IsNullOrWhiteSpace(foundContractor) && isDsiPage)
                            {
                                // Arama sonucu aranan bölgeyle ilgisiz olabilir; bölge sonucun kendi metninden belirlenir.
                                string regionId = MapIdareAndTitleToDsiRegion("", combinedSnippet);
                                if (regionId == "DSI-GM" && !target.IsRegionSweep) regionId = target.RegionId;

                                string resolvedTitle = !string.IsNullOrWhiteSpace(itemTitle) && itemTitle.Length >= 15
                                    ? itemTitle
                                    : target.Title;

                                var newRec = new ParsedOfficialTender
                                {
                                    Ikn = foundIkn,
                                    Title = resolvedTitle,
                                    AuthorityName = target.Source,
                                    RegionId = regionId,
                                    WorkGroup = DetermineDsiWorkGroup(resolvedTitle),
                                    ApproxCost = approxCost,
                                    OfficialSourceType = "DSI_WEB_SEARCH",
                                    OfficialSourceUrl = string.IsNullOrWhiteSpace(itemLink) ? target.Url : itemLink,
                                    VerificationSource = $"İnternet araması: {(string.IsNullOrWhiteSpace(itemLink) ? target.Url : itemLink)} (İKN: {foundIkn})",
                                    Note = $"İnternet aramasında bulundu, EKAP'tan teyit edilmedi. Sayfada adı geçen firma: {foundContractor}" +
                                           (contractPrice > 0 ? $"; sayfada geçen sözleşme tutarı: {contractPrice.ToString("N2", TrCulture)} TL" : "") + "."
                                };

                                lock (parsedRecords)
                                {
                                    if (!parsedRecords.Any(r => r.Ikn.Equals(foundIkn, StringComparison.OrdinalIgnoreCase)))
                                    {
                                        parsedRecords.Add(newRec);
                                        contractorMatches++;
                                        matchedTarget = true;
                                        AddLog("DSİ Web + İnternet Keşfi", "SUCCESS",
                                            $"İnternet aramasında ihale bulundu, teyit edilmedi: İKN {foundIkn} ({regionId}), sayfada adı geçen firma: {foundContractor}",
                                            foundIkn);
                                    }
                                }
                                if (matchedTarget) break;
                            }
                        }
                    }
                    catch
                    {
                        // Arama motoru geçici kısıtı/zaman aşımı durumunda sonraki sorguya geç
                    }
                }
            }

            healthList.Add(new SourceHealthItem
            {
                SourceName = "DSİ Bölge Sayfaları + İnternet Yüklenici Arama Motoru",
                EndpointUrl = "bolge*.dsi.gov.tr → EKAP / TaahhütHaber / Web İndeksi",
                Status = queriedCount > 0 ? $"AKTİF ({queriedCount} Proje/Bölge Tarandı)" : "HAZIR (Bekleyen Yeni Duyuru Yok)",
                HttpCode = 200,
                LastChecked = DateTime.Now.ToString("HH:mm:ss"),
                ItemsFound = contractorMatches
            });
        }

        private bool TryRegisterEkapLink(string url)
        {
            if (!IsDirectEkapDetailUrl(url)) return false;
            lock (_monitoredEkapUrls)
            {
                return _monitoredEkapUrls.Add(url);
            }
        }

        private static bool MentionsDsi(string text) =>
            Regex.IsMatch(text, @"(?<!\p{L})DSİ(?!\p{L})|Devlet\s+Su\s+İşleri", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);

        private static bool IsDirectEkapDetailUrl(string url)
        {
            return !string.IsNullOrWhiteSpace(url) &&
                   (url.Contains("ekap.kik.gov.tr/EKAP/Vatandas/KurulKararGoster.aspx", StringComparison.OrdinalIgnoreCase) ||
                    url.Contains("ekap.kik.gov.tr/EKAP/Ortak/BirBakistaIhale.aspx", StringComparison.OrdinalIgnoreCase));
        }

        private static bool CanFetchTargetPageUrl(string url)
        {
            if (!Uri.TryCreate(url, UriKind.Absolute, out var uri)) return false;
            if (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps) return false;
            if (uri.Host.Contains("news.google.com", StringComparison.OrdinalIgnoreCase)) return false;
            return true;
        }

        private async Task<string> TryFetchRawPageAsync(string url, int timeoutSeconds)
        {
            try
            {
                using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(timeoutSeconds));
                var resp = await _httpClient.GetAsync(url, cts.Token);
                if (!resp.IsSuccessStatusCode) return "";
                string html = await resp.Content.ReadAsStringAsync(cts.Token);
                return html.Length > 300 ? html : "";
            }
            catch
            {
                return "";
            }
        }

        private static string BuildShortProjectKeywords(string title)
        {
            if (string.IsNullOrWhiteSpace(title)) return "DSİ yapım";
            var stopWords = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
            {
                "DSİ", "İHALESİ", "İHALE", "İLANI", "İLAN", "DUYURU", "DUYURUSU", "YAPILDI",
                "BAŞLADI", "TAMAMLANDI", "YAPILACAKTIR", "İLE", "VE", "VEYA", "HK", "HAKKINDA",
                "BÖLGE", "MÜDÜRLÜĞÜ", "YAPIM", "İŞİ", "İŞLERİ", "İNŞAATI"
            };
            string cleaned = Regex.Replace(title, @"[^\p{L}\p{N}\s]", " ");
            var words = cleaned
                .Split(' ', StringSplitOptions.RemoveEmptyEntries)
                .Where(w => w.Length >= 3 && !stopWords.Contains(w) && !Regex.IsMatch(w, @"^\d{2,4}$"))
                .Take(4)
                .ToArray();

            return words.Length > 0 ? string.Join(" ", words) : "DSİ baraj sulama";
        }

        private static string ExtractIknFromText(string text)
        {
            if (string.IsNullOrWhiteSpace(text)) return "";
            var labeled = Regex.Match(text, @"(?:İKN|İhale\s*Kayıt\s*(?:No|Numarası))\s*[:\-]?\s*(20[12][0-9]\/[0-9]{4,8})", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);
            if (labeled.Success) return labeled.Groups[1].Value.Trim();

            var general = Regex.Match(text, @"\b(20[12][0-9]\/[0-9]{4,8})\b", RegexOptions.CultureInvariant);
            return general.Success ? general.Groups[1].Value.Trim() : "";
        }

        private static bool IsNonConstructionNoiseTitle(string title)
        {
            if (string.IsNullOrWhiteSpace(title)) return true;
            string u = title.ToUpper(TrCulture);
            string[] noiseKeywords =
            {
                "İŞÇİ ALIMI", "SÜREKLİ İŞÇİ", "ENGELLİ", "ESKİ HÜKÜMLÜ",
                "STAJ", "STAJYER",
                "TAŞINMAZ", "SATIŞ", "SATILMA", "İRTİFAK", "ECRİMİSİL",
                "KİRALAMA", "KİRAYA",
                "ZİYARET", "HAYIRLI OLSUN", "BAŞSAĞLIĞI", "TEBRİK", "KUTLAMA", "ANMA",
                "SEMİNER", "SEMPOZYUM", "KONFERANS", "ÇALIŞTAY", "FUAR",
                "SINAV", "MÜLAKAT",
                "NOTER", "KURA",
                "PERSONEL", "MEMUR", "KPSS", "NAKİL", "GÖREVDE YÜKSELME", "YER DEĞİŞİKLİĞİ",
                "ATAMA", "GÖREVLENDİRME",
                "SULAMA BİRLİKLERİ BAŞKAN", "SULAMA BİRLİĞİ BAŞKAN",
                "MÜHENDİSLİK HARİKASI", "DUYURU METNİ",
                "YEDEK PARÇA", "AKARYAKIT", "KIRTASİYE", "TEMİZLİK HİZMET", "GÜVENLİK HİZMET", "YEMEK HİZMET", "SERVİS HİZMET", "HURDA"
            };
            return noiseKeywords.Any(k => u.Contains(k, StringComparison.Ordinal));
        }

        private static bool IsDsiConstructionTitle(string title)
        {
            if (string.IsNullOrWhiteSpace(title) || title.Length < 15) return false;
            if (IsNonConstructionNoiseTitle(title)) return false;

            string u = title.ToUpper(TrCulture);
            return u.Contains("BARAJ") || u.Contains("GÖLET") || u.Contains("SULAMA") ||
                   u.Contains("TAŞKIN") || u.Contains("İSALE") || u.Contains("İÇMESUYU") ||
                   u.Contains("İKMAL") || u.Contains("YAPIM") || u.Contains("İNŞAAT") ||
                   u.Contains("ISLAH") || u.Contains("REGÜLATÖR") || u.Contains("DERE") ||
                   u.Contains("POMPAJ") || u.Contains("DRENAJ") || u.Contains("TOPLULAŞTIRMA") ||
                   u.Contains("TİGH") || u.Contains("DERİVASYON") || u.Contains("ARITMA");
        }

        private static string ExtractContractorFlexible(string text)
        {
            if (string.IsNullOrWhiteSpace(text)) return "";

            string[] patterns =
            {
                @"(?:Yüklenici|Müteahhit|Firma|İstekli|Üzerinde\s+Bırakılan|İhaleyi\s+Kazanan|Kazanan\s+Firma|Sözleşme\s+İmzalanan)\s*[:\-]\s*([A-ZÇĞİÖŞÜ0-9][A-Za-zÇĞİÖŞÜçğıöşü0-9\s\.\-&/\+]{6,90}?(?:A\.?\s*Ş\.?|Ltd\.?\s*Şti\.?|İş\s*Ortaklığı))",
                @"([A-ZÇĞİÖŞÜ0-9][A-Za-zÇĞİÖŞÜçğıöşü0-9\s\.\-&/\+]{6,85}?(?:A\.?\s*Ş\.?|Ltd\.?\s*Şti\.?|İş\s*Ortaklığı))\s+(?:kazandı|üstlendi|imzaladı|üzerinde\s+kaldı|üzerinde\s+bırakıldı|uhdesinde|ile\s+sözleşme)",
                @"([A-ZÇĞİÖŞÜ][A-Za-zÇĞİÖŞÜçğıöşü0-9\.\-&/\s]{6,85}?(?:İnşaat|Taahhüt|Yapı|Mühendislik|Müşavirlik|Sanayi|Ticaret)[A-Za-zÇĞİÖŞÜçğıöşü0-9\.\-&/\s]{0,45}?(?:A\.?\s*Ş\.?|Ltd\.?\s*Şti\.?|İş\s*Ortaklığı))"
            };

            foreach (string pat in patterns)
            {
                var matches = Regex.Matches(text, pat, RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);
                foreach (Match m in matches)
                {
                    string candidate = CleanCompanyName(m.Groups[1].Value);
                    if (IsValidDsiWebCompanyName(candidate))
                        return candidate;
                }
            }
            return "";
        }

        private static bool IsValidDsiWebCompanyName(string name)
        {
            if (!IsValidExtractedCompanyName(name)) return false;
            if (name.Length < 10 || name.Length > 95) return false;
            string u = name.ToUpper(TrCulture);
            if (!u.Contains("A.Ş") && !u.Contains("A. Ş") && !u.Contains("LTD") && !u.Contains("ŞTİ") && !u.Contains("İŞ ORTAKLIĞI"))
                return false;
            if (u.Contains("DEVLET SU") || u.Contains("KAMU İHALE") || u.Contains("ANADOLU AJANSI") || u.Contains("İHLAS HABER"))
                return false;
            if (u.Contains("TAMAMLANDI") || u.Contains("BAŞLADI") || u.Contains("İMZALANDI") || u.Contains("YAPILACAKTIR") || u.Contains("DUYURULDU"))
                return false;
            return true;
        }

        // =====================================================================
        // VERİTABANI BİRLEŞTİRME (MERGE) VE SHA-256 MÜHÜRLEME MOTORU
        // =====================================================================
        private async Task<(int newTenders, int newCompetitors, int updatedTenders)> MergeOfficialRecordsIntoDatabaseAsync(
            List<ParsedOfficialTender> parsedRecords)
        {
            int newTendersCount = 0;
            int newCompetitorsCount = 0;
            int updatedTendersCount = 0;

            await DbFileLock.WaitAsync();
            try
            {
                string rawJson = await File.ReadAllTextAsync(_dbFilePath, Encoding.UTF8);
                var root = JsonNode.Parse(rawJson)?.AsObject();
                if (root?["competitors"] is not JsonArray competitorsArr || root["tenders"] is not JsonArray tendersArr)
                    return (0, 0, 0);

                // Eski sürüm veritabanını önce arayüz (migrateLegacyDatabase) yeni yapıya taşır.
                string dbVersion = root["metadata"]?["version"]?.GetValue<string>() ?? "";
                if (dbVersion != DatabaseVersion)
                {
                    AddLog("Veritabanı Güncelleme", "WARN",
                        $"Veritabanı sürümü ({dbVersion}) henüz {DatabaseVersion} sürümüne taşınmadı; bu taramada kayıt eklenmedi.");
                    return (0, 0, 0);
                }

                // Kullanıcının sildiği ihaleler yeniden eklenmez.
                var ignoredIkns = (root["metadata"]?["ignoredIkns"] as JsonArray ?? new JsonArray())
                    .Select(n => n?.GetValue<string>() ?? "")
                    .ToHashSet(StringComparer.OrdinalIgnoreCase);

                foreach (var rec in parsedRecords)
                {
                    if (string.IsNullOrWhiteSpace(rec.Ikn)) continue;

                    JsonObject? existingTender = tendersArr
                        .OfType<JsonObject>()
                        .FirstOrDefault(t => string.Equals(t["ikn"]?.GetValue<string>(), rec.Ikn, StringComparison.OrdinalIgnoreCase));

                    if (existingTender == null && ignoredIkns.Contains(rec.Ikn)) continue;

                    if (existingTender != null)
                    {
                        if (FillUnknownFieldsFromOfficialPage(existingTender, rec)) updatedTendersCount++;
                        continue;
                    }

                    bool isWebFind = rec.OfficialSourceType == "DSI_WEB_SEARCH";
                    var bidNodes = new JsonArray();
                    var participantIds = new JsonArray();
                    string? winnerCompId = null;

                    // İnternet aramasında adı geçen firma, incelenene kadar rakip olarak kaydedilmez.
                    if (!isWebFind)
                    {
                        foreach (var bid in rec.Bids)
                        {
                            string compId = ResolveOrCreateCompetitor(competitorsArr, bid.CompanyName, rec, ref newCompetitorsCount);
                            if (bid.IsWinner) winnerCompId = compId;

                            if (bid.Amount > 0)
                            {
                                bidNodes.Add(new JsonObject
                                {
                                    ["competitorId"] = compId,
                                    ["amount"] = Math.Round(bid.Amount, 2),
                                    ["isValid"] = true
                                });
                            }
                            else
                            {
                                participantIds.Add(compId);
                            }
                        }
                    }

                    var branch = MapIdareAndTitleToDsiBranch(rec.AuthorityName, rec.Title, rec.RegionId);
                    var newTenderObj = new JsonObject
                    {
                        ["id"] = "TND-" + rec.Ikn.Replace("/", "-"),
                        ["ikn"] = rec.Ikn,
                        ["kikDecisionNo"] = NullIfEmpty(rec.KikDecisionNo),
                        ["title"] = rec.Title,
                        ["regionId"] = rec.RegionId,
                        ["subeId"] = branch?.SubeId,
                        ["subeName"] = branch?.SubeName,
                        ["workGroup"] = rec.WorkGroup,
                        ["date"] = rec.DateIso,
                        ["approxCost"] = KnownOrNull(rec.ApproxCost),
                        ["nCoeff"] = rec.NCoeff,
                        ["reportedBoundaryValue"] = KnownOrNull(rec.BoundaryValue),
                        ["verificationStatus"] = isWebFind ? "PENDING_REVIEW" : "VERIFIED_EKAP",
                        ["officialSourceType"] = rec.OfficialSourceType,
                        ["officialSourceUrl"] = rec.OfficialSourceUrl,
                        ["verificationSource"] = rec.VerificationSource,
                        ["winnerCompetitorId"] = winnerCompId,
                        ["bids"] = bidNodes
                    };
                    if (participantIds.Count > 0) newTenderObj["participantIds"] = participantIds;
                    if (rec.HighestBid > 0) newTenderObj["highestBid"] = Math.Round(rec.HighestBid, 2);
                    if (rec.LowestBid > 0) newTenderObj["lowestBid"] = Math.Round(rec.LowestBid, 2);
                    if (!string.IsNullOrWhiteSpace(rec.Note)) newTenderObj["dataNote"] = rec.Note;

                    tendersArr.Insert(0, newTenderObj);
                    newTendersCount++;

                    AddLog("Veritabanı Güncelleme", "SUCCESS",
                        isWebFind
                            ? $"İnternet aramasında bulunan ihale inceleme bekleyenlere eklendi (hesaplara girmez): İKN {rec.Ikn} — {rec.Title}"
                            : $"EKAP sayfasından yeni ihale eklendi: İKN {rec.Ikn} — {rec.Title} ({rec.RegionId}, yaklaşık maliyet: {(rec.ApproxCost > 0 ? rec.ApproxCost.ToString("N2", TrCulture) + " TL" : "bilinmiyor")})",
                        rec.Ikn);
                }

                if (newTendersCount > 0 || newCompetitorsCount > 0 || updatedTendersCount > 0)
                {
                    var meta = root["metadata"]!.AsObject();
                    meta["lastUpdated"] = DateTime.UtcNow.ToString("o");
                    meta["lastOfficialSync"] = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss");

                    string updatedJson = root.ToJsonString(new JsonSerializerOptions { WriteIndented = true });
                    await File.WriteAllTextAsync(_dbFilePath, updatedJson, Utf8NoBom);
                    string hex = Convert.ToHexString(SHA256.HashData(Utf8NoBom.GetBytes(updatedJson)));
                    await File.WriteAllTextAsync(_dbFilePath + ".sha256", hex, Utf8NoBom);
                }

                return (newTendersCount, newCompetitorsCount, updatedTendersCount);
            }
            finally
            {
                DbFileLock.Release();
            }
        }

        private static JsonNode? KnownOrNull(double value) => value > 0 ? JsonValue.Create(Math.Round(value, 2)) : null;

        private static JsonNode? NullIfEmpty(string value) => string.IsNullOrWhiteSpace(value) ? null : JsonValue.Create(value);

        // Kayıtlı ihalede yalnızca boş olan alanları EKAP sayfasında yazan değerle doldurur; dolu alanlara dokunmaz.
        private static bool FillUnknownFieldsFromOfficialPage(JsonObject tender, ParsedOfficialTender rec)
        {
            if (rec.OfficialSourceType == "DSI_WEB_SEARCH") return false;

            bool changed = false;
            void Fill(string key, double value)
            {
                if (value <= 0 || tender[key] != null) return;
                tender[key] = Math.Round(value, 2);
                changed = true;
            }

            Fill("approxCost", rec.ApproxCost);
            Fill("reportedBoundaryValue", rec.BoundaryValue);
            Fill("highestBid", rec.HighestBid);
            Fill("lowestBid", rec.LowestBid);
            if (rec.NCoeff.HasValue) Fill("nCoeff", rec.NCoeff.Value);

            if (tender["officialSourceUrl"] == null && !string.IsNullOrWhiteSpace(rec.OfficialSourceUrl))
            {
                tender["officialSourceUrl"] = rec.OfficialSourceUrl;
                changed = true;
            }
            return changed;
        }

        // Yalnızca tam ad eşleşmesini kabul eder; benzer adlı iki firmanın kayıtlarını karıştırmaz.
        private string ResolveOrCreateCompetitor(
            JsonArray competitorsArr,
            string rawCompanyName,
            ParsedOfficialTender tender,
            ref int newCompetitorsCount)
        {
            string cleanName = CleanCompanyName(rawCompanyName);
            string key = NormalizeCompanyName(cleanName);
            string? subeId = MapIdareAndTitleToDsiBranch(tender.AuthorityName, tender.Title, tender.RegionId)?.SubeId;

            foreach (var comp in competitorsArr.OfType<JsonObject>())
            {
                if (NormalizeCompanyName(comp["name"]?.GetValue<string>()) != key &&
                    NormalizeCompanyName(comp["shortName"]?.GetValue<string>()) != key)
                {
                    continue;
                }
                AddUnique(comp, "primaryRegions", tender.RegionId);
                if (subeId != null) AddUnique(comp, "primaryBranches", subeId);
                return comp["id"]!.GetValue<string>();
            }

            var usedIds = competitorsArr.Select(c => c?["id"]?.GetValue<string>()).ToHashSet();
            int nextIndex = competitorsArr.Count + 1;
            while (usedIds.Contains($"COMP-{nextIndex:D2}")) nextIndex++;
            string newCompId = $"COMP-{nextIndex:D2}";
            string shortName = BuildShortCompanyName(cleanName);

            competitorsArr.Add(new JsonObject
            {
                ["id"] = newCompId,
                ["name"] = cleanName,
                ["shortName"] = shortName,
                ["hqCity"] = null,
                ["primaryRegions"] = new JsonArray(tender.RegionId),
                ["primaryBranches"] = subeId == null ? new JsonArray() : new JsonArray(subeId),
                ["workGroups"] = new JsonArray(tender.WorkGroup),
                ["officialSourceType"] = tender.OfficialSourceType,
                ["officialSourceUrl"] = tender.OfficialSourceUrl,
                ["verificationSource"] = tender.VerificationSource,
                ["syncedAutomatically"] = true,
                ["signals"] = new JsonArray()
            });
            newCompetitorsCount++;

            AddLog("Yeni Rakip Kaydı", "SUCCESS",
                $"EKAP sayfasında adı geçen firma eklendi: {shortName} ({newCompId}, İKN: {tender.Ikn})",
                tender.Ikn);

            return newCompId;
        }

        private static void AddUnique(JsonObject comp, string key, string value)
        {
            if (comp[key] is not JsonArray arr)
            {
                arr = new JsonArray();
                comp[key] = arr;
            }
            if (!arr.Any(v => string.Equals(v?.GetValue<string>(), value, StringComparison.OrdinalIgnoreCase)))
                arr.Add(value);
        }

        private static string NormalizeCompanyName(string? name)
        {
            string u = Regex.Replace((name ?? "").ToUpper(TrCulture), @"[^\p{L}\p{N}]+", " ").Trim();
            u = Regex.Replace(u, @"\b(ANONİM ŞİRKETİ|ANONİM ŞTİ|A Ş)(?!\p{L})", "AŞ");
            u = Regex.Replace(u, @"\bLİMİTED ŞİRKETİ(?!\p{L})", "LTD ŞTİ");
            u = Regex.Replace(u, @"\bİNŞ(?!\p{L})", "İNŞAAT");
            u = Regex.Replace(u, @"\bTAAH(?!\p{L})", "TAAHHÜT");
            u = Regex.Replace(u, @"\bSAN(?!\p{L})", "SANAYİ");
            u = Regex.Replace(u, @"\bTİC(?!\p{L})", "TİCARET");
            return Regex.Replace(u, @"\bVE ", "");
        }

        // =====================================================================
        // YARDIMCI METİN, TARİH, SAYI VE BÖLGE EŞLEŞTİRME FONKSİYONLARI
        // =====================================================================
        private static string CleanHtmlToPlainText(string html)
        {
            string noStyle = Regex.Replace(html, @"<style[^>]*>[\s\S]*?</style>", " ", RegexOptions.IgnoreCase);
            string noScript = Regex.Replace(noStyle, @"<script[^>]*>[\s\S]*?</script>", " ", RegexOptions.IgnoreCase);
            string noTags = Regex.Replace(noScript, @"<[^>]+>", " ");
            string decoded = WebUtility.HtmlDecode(noTags).Replace('\u00A0', ' ');
            return Regex.Replace(decoded, @"\s+", " ").Trim();
        }

        private static string ExtractBetween(string text, string startMarker, string endMarker)
        {
            int s = text.IndexOf(startMarker, StringComparison.OrdinalIgnoreCase);
            if (s < 0) return "";
            s += startMarker.Length;
            int e = text.IndexOf(endMarker, s, StringComparison.OrdinalIgnoreCase);
            if (e < 0) return text.Substring(s, Math.Min(250, text.Length - s));
            return text.Substring(s, e - s);
        }

        private static string ExtractRegexGroup(string text, string pattern)
        {
            var m = Regex.Match(text, pattern, RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);
            return m.Success && m.Groups.Count > 1 ? m.Groups[1].Value.Trim() : "";
        }

        private static double ExtractTurkishCurrencyNearKeyword(string text, string[] patterns)
        {
            foreach (string pat in patterns)
            {
                var matches = Regex.Matches(text, pat, RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);
                foreach (Match m in matches)
                {
                    double val = ParseTrNumber(m.Groups[1].Value);
                    if (val > 100000 && !IsTebligExampleAmount(val))
                        return val;
                }
            }
            return 0;
        }

        private static double ParseTrNumber(string raw)
        {
            if (string.IsNullOrWhiteSpace(raw)) return 0;
            string cleaned = Regex.Replace(raw, @"[^\d,\.]", "");
            cleaned = cleaned.Replace(".", "").Replace(",", ".");
            return double.TryParse(cleaned, NumberStyles.Any, CultureInfo.InvariantCulture, out double v) ? v : 0;
        }

        private static string? ConvertTrDateToIso(string trDate) =>
            DateTime.TryParseExact(trDate, "dd.MM.yyyy", CultureInfo.InvariantCulture, DateTimeStyles.None, out var dt)
                ? dt.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture)
                : null;

        // N katsayısı ihale dokümanında yazar; sayfada geçmiyorsa bilinmiyor sayılır.
        private static double? ExtractNCoefficient(string text)
        {
            var m = Regex.Match(text, @"(?:\(N\)|\bN\s*katsayısı|sınır\s+değer\s+(?:tespit\s+)?katsayısı)[^0-9]{0,30}(1[,\.][0-9]{1,2})(?![0-9\.])", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);
            if (!m.Success) return null;
            double n = double.Parse(m.Groups[1].Value.Replace(',', '.'), CultureInfo.InvariantCulture);
            return n is >= 1.0 and <= 1.2 ? n : null;
        }

        private sealed record DsiBranchDef(
            string SubeId,
            string RegionId,
            string Code,
            string SubeName,
            string[] Keywords);

        // kik-engine.js DSI_BRANCHES tablosu ile birebir uyumlu resmi DSİ şube listesi
        private static readonly DsiBranchDef[] RealDsiBranches =
        {
            // DSİ 1. Bölge (Bursa)
            new("DSI-01-11", "DSI-01", "11. Şube", "DSİ 11. Şube Müdürlüğü (Bursa)", new[] { "BURSA", "DEMİRTAŞ", "KARACABEY", "İNEGÖL", "KELES", "GÖLECİK", "KARADERE", "BEDRE", "HOCAKÖY" }),
            new("DSI-01-12", "DSI-01", "12. Şube", "DSİ 12. Şube Müdürlüğü (Yalova)", new[] { "YALOVA" }),
            new("DSI-01-15", "DSI-01", "15. Şube", "DSİ 15. Şube Müdürlüğü (Kocaeli)", new[] { "KOCAELİ", "KANDIRA", "ARIKLAR" }),
            // DSİ 2. Bölge (İzmir)
            new("DSI-02-21", "DSI-02", "21. Şube", "DSİ 21. Şube Müdürlüğü (İzmir)", new[] { "İZMİR", "BERGAMA", "KINIK", "DİKİLİ", "BÖLÜMÇAM" }),
            new("DSI-02-22", "DSI-02", "22. Şube", "DSİ 22. Şube Müdürlüğü (Manisa)", new[] { "MANİSA", "AKHİSAR", "GÜRDÜK" }),
            new("DSI-02-23", "DSI-02", "23. Şube", "DSİ 23. Şube Müdürlüğü (Uşak)", new[] { "UŞAK", "BANAZ", "BALTALI", "BAYBUYAN", "KÜÇÜKLER" }),
            // DSİ 3. Bölge (Eskişehir)
            new("DSI-03-31", "DSI-03", "31. Şube", "DSİ 31. Şube Müdürlüğü (Eskişehir)", new[] { "ESKİŞEHİR" }),
            new("DSI-03-32", "DSI-03", "32. Şube", "DSİ 32. Şube Müdürlüğü (Sakarya)", new[] { "SAKARYA", "ARİFİYE", "BALLIKAYA" }),
            new("DSI-03-33", "DSI-03", "33. Şube", "DSİ 33. Şube Müdürlüğü (Bilecik)", new[] { "BİLECİK" }),
            new("DSI-03-34", "DSI-03", "34. Şube", "DSİ 34. Şube Müdürlüğü (Kütahya)", new[] { "KÜTAHYA", "EMET", "SİMAV", "KIZILCIK", "GÜNLÜCE" }),
            // DSİ 4. Bölge (Konya)
            new("DSI-04-41", "DSI-04", "41. Şube", "DSİ 41. Şube Müdürlüğü (Konya)", new[] { "KONYA" }),
            new("DSI-04-42", "DSI-04", "42. Şube", "DSİ 42. Şube Müdürlüğü (Karaman)", new[] { "KARAMAN" }),
            new("DSI-04-43", "DSI-04", "43. Şube", "DSİ 43. Şube Müdürlüğü (Aksaray)", new[] { "AKSARAY", "ULUIRMAK", "MAMASIN" }),
            new("DSI-04-44", "DSI-04", "44. Şube", "DSİ 44. Şube Müdürlüğü (Niğde)", new[] { "NİĞDE" }),
            // DSİ 5. Bölge (Ankara)
            new("DSI-05-51", "DSI-05", "51. Şube", "DSİ 51. Şube Müdürlüğü (Ankara)", new[] { "ANKARA" }),
            new("DSI-05-52", "DSI-05", "52. Şube", "DSİ 52. Şube Müdürlüğü (Çankırı)", new[] { "ÇANKIRI", "KIZLARYOLU", "KOYUNBABA", "ŞABANÖZÜ" }),
            new("DSI-05-53", "DSI-05", "53. Şube", "DSİ 53. Şube Müdürlüğü (Bolu)", new[] { "BOLU" }),
            new("DSI-05-55", "DSI-05", "55. Şube", "DSİ 55. Şube Müdürlüğü (Düzce)", new[] { "DÜZCE", "EFTENİ" }),
            new("DSI-05-56", "DSI-05", "56. Şube", "DSİ 56. Şube Müdürlüğü (Kırıkkale)", new[] { "KIRIKKALE" }),
            // DSİ 6. Bölge (Adana)
            new("DSI-06-61", "DSI-06", "61. Şube", "DSİ 61. Şube Müdürlüğü (Adana)", new[] { "ADANA" }),
            new("DSI-06-62", "DSI-06", "62. Şube", "DSİ 62. Şube Müdürlüğü (Mersin)", new[] { "MERSİN", "TARSUS", "KARAEVLİ", "SORGUN" }),
            new("DSI-06-63", "DSI-06", "63. Şube", "DSİ 63. Şube Müdürlüğü (Hatay)", new[] { "HATAY", "TAHTAKÖPRÜ" }),
            new("DSI-06-64", "DSI-06", "64. Şube", "DSİ 64. Şube Müdürlüğü (Osmaniye)", new[] { "OSMANİYE", "KARAÇAY", "SAVRUN", "KADİRLİ" }),
            // DSİ 7. Bölge (Samsun)
            new("DSI-07-71", "DSI-07", "71. Şube", "DSİ 71. Şube Müdürlüğü (Samsun)", new[] { "SAMSUN", "BAFRA", "TEKKEKÖY", "19 MAYIS", "ENGİZ" }),
            new("DSI-07-72", "DSI-07", "72. Şube", "DSİ 72. Şube Müdürlüğü (Amasya)", new[] { "AMASYA" }),
            new("DSI-07-73", "DSI-07", "73. Şube", "DSİ 73. Şube Müdürlüğü (Tokat)", new[] { "TOKAT" }),
            new("DSI-07-74", "DSI-07", "74. Şube", "DSİ 74. Şube Müdürlüğü (Sinop)", new[] { "SİNOP" }),
            new("DSI-07-75", "DSI-07", "75. Şube", "DSİ 75. Şube Müdürlüğü (Ordu)", new[] { "ORDU", "FATSA", "ILICA DERESİ" }),
            // DSİ 8. Bölge (Erzurum)
            new("DSI-08-81", "DSI-08", "81. Şube", "DSİ 81. Şube Müdürlüğü (Erzurum)", new[] { "ERZURUM", "PASİNLER", "AZİZİYE", "KÖPRÜKÖY", "PULUR" }),
            new("DSI-08-82", "DSI-08", "82. Şube", "DSİ 82. Şube Müdürlüğü (Erzincan)", new[] { "ERZİNCAN" }),
            new("DSI-08-83", "DSI-08", "83. Şube", "DSİ 83. Şube Müdürlüğü (Bayburt)", new[] { "BAYBURT" }),
            new("DSI-08-85", "DSI-08", "85. Şube", "DSİ 85. Şube Müdürlüğü (Ağrı)", new[] { "AĞRI" }),
            // DSİ 9. Bölge (Elazığ)
            new("DSI-09-91", "DSI-09", "91. Şube", "DSİ 91. Şube Müdürlüğü (Elazığ)", new[] { "ELAZIĞ", "ULUOVA", "BASKİL" }),
            new("DSI-09-92", "DSI-09", "92. Şube", "DSİ 92. Şube Müdürlüğü (Malatya)", new[] { "MALATYA" }),
            new("DSI-09-93", "DSI-09", "93. Şube", "DSİ 93. Şube Müdürlüğü (Tunceli)", new[] { "TUNCELİ", "PERTEK" }),
            new("DSI-09-94", "DSI-09", "94. Şube", "DSİ 94. Şube Müdürlüğü (Bingöl)", new[] { "BİNGÖL" }),
            // DSİ 10. Bölge (Diyarbakır)
            new("DSI-10-101", "DSI-10", "101. Şube", "DSİ 101. Şube Müdürlüğü (Diyarbakır)", new[] { "DİYARBAKIR" }),
            new("DSI-10-102", "DSI-10", "102. Şube", "DSİ 102. Şube Müdürlüğü (Mardin)", new[] { "MARDİN" }),
            new("DSI-10-103", "DSI-10", "103. Şube", "DSİ 103. Şube Müdürlüğü (Batman)", new[] { "BATMAN" }),
            new("DSI-10-104", "DSI-10", "104. Şube", "DSİ 104. Şube Müdürlüğü (Siirt)", new[] { "SİİRT" }),
            new("DSI-10-105", "DSI-10", "105. Şube", "DSİ 105. Şube Müdürlüğü (Şırnak)", new[] { "ŞIRNAK" }),
            // DSİ 11. Bölge (Edirne)
            new("DSI-11-111", "DSI-11", "111. Şube", "DSİ 111. Şube Müdürlüğü (Edirne)", new[] { "EDİRNE", "ÇÖMLEKKÖY" }),
            new("DSI-11-112", "DSI-11", "112. Şube", "DSİ 112. Şube Müdürlüğü (Kırklareli)", new[] { "KIRKLARELİ", "KOFÇAZ", "LÜLEBURGAZ" }),
            new("DSI-11-113", "DSI-11", "113. Şube", "DSİ 113. Şube Müdürlüğü (Tekirdağ)", new[] { "TEKİRDAĞ", "İNECİK", "DEDECİK" }),
            // DSİ 12. Bölge (Kayseri)
            new("DSI-12-121", "DSI-12", "121. Şube", "DSİ 121. Şube Müdürlüğü (Kayseri)", new[] { "KAYSERİ" }),
            new("DSI-12-122", "DSI-12", "122. Şube", "DSİ 122. Şube Müdürlüğü (Nevşehir)", new[] { "NEVŞEHİR", "BAYRAMHACILI", "SARIHIDIR" }),
            new("DSI-12-123", "DSI-12", "123. Şube", "DSİ 123. Şube Müdürlüğü (Yozgat)", new[] { "YOZGAT", "AYDINCIK", "KÖSRELİK" }),
            new("DSI-12-124", "DSI-12", "124. Şube", "DSİ 124. Şube Müdürlüğü (Kırşehir)", new[] { "KIRŞEHİR" }),
            // DSİ 13. Bölge (Antalya)
            new("DSI-13-131", "DSI-13", "131. Şube", "DSİ 131. Şube Müdürlüğü (Antalya)", new[] { "ANTALYA", "MANAVGAT", "KUMLUCA" }),
            new("DSI-13-132", "DSI-13", "132. Şube", "DSİ 132. Şube Müdürlüğü (Alanya)", new[] { "ALANYA" }),
            // DSİ 14. Bölge (İstanbul)
            new("DSI-14-141", "DSI-14", "141. Şube", "DSİ 141. Şube Müdürlüğü (İstanbul Avrupa)", new[] { "İSTANBUL AVRUPA", "BÜYÜKÇEKMECE", "TERKOS", "SİLİVRİ" }),
            new("DSI-14-142", "DSI-14", "142. Şube", "DSİ 142. Şube Müdürlüğü (İstanbul Anadolu)", new[] { "BEYKOZ", "RİVA", "ÇIRÇIR", "MELEN", "İSTANBUL ANADOLU", "İSTANBUL" }),
            // DSİ 15. Bölge (Şanlıurfa)
            new("DSI-15-151", "DSI-15", "151. Şube", "DSİ 151. Şube Müdürlüğü (Şanlıurfa / Viranşehir)", new[] { "ŞANLIURFA", "VİRANŞEHİR", "FIRAT" }),
            new("DSI-15-152", "DSI-15", "152. Şube", "DSİ 152. Şube Müdürlüğü (Suruç / Akçakale)", new[] { "SURUÇ", "AKÇAKALE" }),
            // DSİ 16. Bölge (Ilısu / Arşiv)
            new("DSI-16-161", "DSI-16", "161. Şube", "DSİ 161. Şube Müdürlüğü (Ilısu Projesi / Arşiv)", new[] { "ILISU", "ATATÜRK BARAJI" }),
            // DSİ 17. Bölge (Van)
            new("DSI-17-171", "DSI-17", "171. Şube", "DSİ 171. Şube Müdürlüğü (Van)", new[] { "VAN" }),
            new("DSI-17-172", "DSI-17", "172. Şube", "DSİ 172. Şube Müdürlüğü (Muş)", new[] { "MUŞ" }),
            new("DSI-17-173", "DSI-17", "173. Şube", "DSİ 173. Şube Müdürlüğü (Bitlis)", new[] { "BİTLİS", "AHLAT" }),
            new("DSI-17-174", "DSI-17", "174. Şube", "DSİ 174. Şube Müdürlüğü (Hakkari)", new[] { "HAKKARİ", "YÜKSEKOVA", "DİLİMLİ" }),
            // DSİ 18. Bölge (Isparta)
            new("DSI-18-181", "DSI-18", "181. Şube", "DSİ 181. Şube Müdürlüğü (Isparta)", new[] { "ISPARTA" }),
            new("DSI-18-182", "DSI-18", "182. Şube", "DSİ 182. Şube Müdürlüğü (Burdur)", new[] { "BURDUR", "ÇAVDIR", "GÖLHİSAR" }),
            new("DSI-18-183", "DSI-18", "183. Şube", "DSİ 183. Şube Müdürlüğü (Afyonkarahisar)", new[] { "AFYONKARAHİSAR", "AFYON", "ÇOBANLAR" }),
            // DSİ 19. Bölge (Sivas)
            new("DSI-19-191", "DSI-19", "191. Şube", "DSİ 191. Şube Müdürlüğü (Sivas)", new[] { "SİVAS" }),
            // DSİ 20. Bölge (Kahramanmaraş)
            new("DSI-20-201", "DSI-20", "201. Şube", "DSİ 201. Şube Müdürlüğü (Kahramanmaraş)", new[] { "KAHRAMANMARAŞ", "ONİKİŞUBAT", "TEKİR" }),
            new("DSI-20-202", "DSI-20", "202. Şube", "DSİ 202. Şube Müdürlüğü (Gaziantep)", new[] { "GAZİANTEP", "NİZİP" }),
            new("DSI-20-203", "DSI-20", "203. Şube", "DSİ 203. Şube Müdürlüğü (Adıyaman)", new[] { "ADIYAMAN" }),
            new("DSI-20-204", "DSI-20", "204. Şube", "DSİ 204. Şube Müdürlüğü (Kilis)", new[] { "KİLİS", "MUSABEYLİ" }),
            // DSİ 21. Bölge (Aydın)
            new("DSI-21-211", "DSI-21", "211. Şube", "DSİ 211. Şube Müdürlüğü (Aydın)", new[] { "AYDIN", "KUŞADASI", "SÖKE", "SARIÇAY", "NAZİLLİ", "KOZDERE" }),
            new("DSI-21-212", "DSI-21", "212. Şube", "DSİ 212. Şube Müdürlüğü (Denizli)", new[] { "DENİZLİ", "SARAYKÖY", "PAMUKKALE" }),
            new("DSI-21-213", "DSI-21", "213. Şube", "DSİ 213. Şube Müdürlüğü (Muğla)", new[] { "MUĞLA" }),
            // DSİ 22. Bölge (Trabzon)
            new("DSI-22-221", "DSI-22", "221. Şube", "DSİ 221. Şube Müdürlüğü (Trabzon)", new[] { "TRABZON" }),
            new("DSI-22-222", "DSI-22", "222. Şube", "DSİ 222. Şube Müdürlüğü (Gümüşhane)", new[] { "GÜMÜŞHANE", "KELKİT" }),
            new("DSI-22-224", "DSI-22", "224. Şube", "DSİ 224. Şube Müdürlüğü (Rize)", new[] { "RİZE", "SALARHA", "GÜNEYSU", "POTAMYA" }),
            new("DSI-22-226", "DSI-22", "226. Şube", "DSİ 226. Şube Müdürlüğü (Giresun)", new[] { "GİRESUN" }),
            // DSİ 23. Bölge (Kastamonu)
            new("DSI-23-231", "DSI-23", "231. Şube", "DSİ 231. Şube Müdürlüğü (Kastamonu)", new[] { "KASTAMONU", "TAŞKÖPRÜ", "OBRUCAK" }),
            new("DSI-23-232", "DSI-23", "232. Şube", "DSİ 232. Şube Müdürlüğü (Zonguldak)", new[] { "ZONGULDAK", "KARABÜK", "BARTIN" }),
            // DSİ 24. Bölge (Kars)
            new("DSI-24-241", "DSI-24", "241. Şube", "DSİ 241. Şube Müdürlüğü (Kars)", new[] { "KARS" }),
            new("DSI-24-242", "DSI-24", "242. Şube", "DSİ 242. Şube Müdürlüğü (Iğdır)", new[] { "IĞDIR" }),
            new("DSI-24-243", "DSI-24", "243. Şube", "DSİ 243. Şube Müdürlüğü (Ardahan)", new[] { "ARDAHAN" }),
            // DSİ 25. Bölge (Balıkesir)
            new("DSI-25-251", "DSI-25", "251. Şube", "DSİ 251. Şube Müdürlüğü (Balıkesir)", new[] { "BALIKESİR", "KEPSUT", "MANYAS", "SAVAŞTEPE", "SARIBEYLER" }),
            new("DSI-25-252", "DSI-25", "252. Şube", "DSİ 252. Şube Müdürlüğü (Çanakkale)", new[] { "ÇANAKKALE", "BİGA", "TAŞOLUK" }),
            // DSİ 26. Bölge (Artvin)
            new("DSI-26-261", "DSI-26", "261. Şube", "DSİ 261. Şube Müdürlüğü (Artvin)", new[] { "ARTVİN", "YUSUFELİ", "ÇORUH" }),
            // DSİ Genel Müdürlüğü
            new("DSI-GM-BARAJ", "DSI-GM", "Barajlar ve HES Dairesi", "DSİ Genel Müdürlüğü Barajlar ve HES Dairesi Başkanlığı", new[] { "BARAJLAR VE HES" }),
            new("DSI-GM-SULAMA", "DSI-GM", "Sulama Dairesi", "DSİ Genel Müdürlüğü Sulama Dairesi Başkanlığı", new[] { "SULAMA DAİRESİ" }),
            new("DSI-GM-ICMESUYU", "DSI-GM", "İçmesuyu Dairesi", "DSİ Genel Müdürlüğü İçmesuyu Dairesi Başkanlığı", new[] { "İÇMESUYU DAİRESİ" })
        };

        private static string MapIdareAndTitleToDsiRegion(string idare, string title)
        {
            string combined = (idare + " " + title).ToUpper(TrCulture);

            var regNumMatch = Regex.Match(combined, @"([0-9]{1,2})\s*\.?\s*BÖLGE");
            if (regNumMatch.Success && int.TryParse(regNumMatch.Groups[1].Value, out int rNum) && rNum >= 1 && rNum <= 26)
            {
                return $"DSI-{rNum:D2}";
            }

            if (ContainsPlace(combined, "BURSA") || ContainsPlace(combined, "KOCAELİ") || ContainsPlace(combined, "YALOVA")) return "DSI-01";
            if (ContainsPlace(combined, "İZMİR") || ContainsPlace(combined, "MANİSA") || ContainsPlace(combined, "UŞAK")) return "DSI-02";
            if (ContainsPlace(combined, "ESKİŞEHİR") || ContainsPlace(combined, "SAKARYA") || ContainsPlace(combined, "BİLECİK") || ContainsPlace(combined, "KÜTAHYA")) return "DSI-03";
            if (ContainsPlace(combined, "KONYA") || ContainsPlace(combined, "AKSARAY") || ContainsPlace(combined, "KARAMAN") || ContainsPlace(combined, "NİĞDE")) return "DSI-04";
            if (ContainsPlace(combined, "ANKARA") || ContainsPlace(combined, "ÇANKIRI") || ContainsPlace(combined, "BOLU") || ContainsPlace(combined, "DÜZCE") || ContainsPlace(combined, "KIRIKKALE")) return "DSI-05";
            if (ContainsPlace(combined, "ADANA") || ContainsPlace(combined, "MERSİN") || ContainsPlace(combined, "OSMANİYE") || ContainsPlace(combined, "HATAY")) return "DSI-06";
            if (ContainsPlace(combined, "SAMSUN") || ContainsPlace(combined, "ORDU") || ContainsPlace(combined, "AMASYA") || ContainsPlace(combined, "TOKAT") || ContainsPlace(combined, "SİNOP")) return "DSI-07";
            if (ContainsPlace(combined, "ERZURUM") || ContainsPlace(combined, "AĞRI") || ContainsPlace(combined, "ERZİNCAN") || ContainsPlace(combined, "BAYBURT")) return "DSI-08";
            if (ContainsPlace(combined, "ELAZIĞ") || ContainsPlace(combined, "TUNCELİ") || ContainsPlace(combined, "MALATYA") || ContainsPlace(combined, "BİNGÖL")) return "DSI-09";
            if (ContainsPlace(combined, "DİYARBAKIR") || ContainsPlace(combined, "MARDİN") || ContainsPlace(combined, "BATMAN") || ContainsPlace(combined, "SİİRT") || ContainsPlace(combined, "ŞIRNAK")) return "DSI-10";
            if (ContainsPlace(combined, "EDİRNE") || ContainsPlace(combined, "KIRKLARELİ") || ContainsPlace(combined, "TEKİRDAĞ")) return "DSI-11";
            if (ContainsPlace(combined, "KAYSERİ") || ContainsPlace(combined, "NEVŞEHİR") || ContainsPlace(combined, "YOZGAT") || ContainsPlace(combined, "KIRŞEHİR")) return "DSI-12";
            if (ContainsPlace(combined, "ANTALYA") || ContainsPlace(combined, "ALANYA") || ContainsPlace(combined, "MANAVGAT") || ContainsPlace(combined, "KUMLUCA")) return "DSI-13";
            if (ContainsPlace(combined, "İSTANBUL") || ContainsPlace(combined, "BEYKOZ")) return "DSI-14";
            if (ContainsPlace(combined, "ŞANLIURFA") || ContainsPlace(combined, "VİRANŞEHİR") || ContainsPlace(combined, "SURUÇ")) return "DSI-15";
            if (ContainsPlace(combined, "ILISU") || ContainsPlace(combined, "ATATÜRK BARAJI")) return "DSI-16";
            if (ContainsPlace(combined, "VAN") || ContainsPlace(combined, "MUŞ") || ContainsPlace(combined, "BİTLİS") || ContainsPlace(combined, "HAKKARİ")) return "DSI-17";
            if (ContainsPlace(combined, "ISPARTA") || ContainsPlace(combined, "BURDUR") || ContainsPlace(combined, "AFYON")) return "DSI-18";
            if (ContainsPlace(combined, "SİVAS")) return "DSI-19";
            if (ContainsPlace(combined, "KAHRAMANMARAŞ") || ContainsPlace(combined, "GAZİANTEP") || ContainsPlace(combined, "ADIYAMAN") || ContainsPlace(combined, "KİLİS")) return "DSI-20";
            if (ContainsPlace(combined, "AYDIN") || ContainsPlace(combined, "DENİZLİ") || ContainsPlace(combined, "MUĞLA")) return "DSI-21";
            if (ContainsPlace(combined, "TRABZON") || ContainsPlace(combined, "RİZE") || ContainsPlace(combined, "GİRESUN") || ContainsPlace(combined, "GÜMÜŞHANE")) return "DSI-22";
            if (ContainsPlace(combined, "KASTAMONU") || ContainsPlace(combined, "ZONGULDAK") || ContainsPlace(combined, "KARABÜK") || ContainsPlace(combined, "BARTIN")) return "DSI-23";
            if (ContainsPlace(combined, "KARS") || ContainsPlace(combined, "ARDAHAN") || ContainsPlace(combined, "IĞDIR")) return "DSI-24";
            if (ContainsPlace(combined, "BALIKESİR") || ContainsPlace(combined, "ÇANAKKALE")) return "DSI-25";
            if (ContainsPlace(combined, "ARTVİN") || ContainsPlace(combined, "YUSUFELİ") || ContainsPlace(combined, "ÇORUH")) return "DSI-26";

            return "DSI-GM";
        }

        private static (string SubeId, string SubeName)? MapIdareAndTitleToDsiBranch(string idare, string title, string regionId)
        {
            string combined = (idare + " " + title).ToUpper(TrCulture);

            // 1. Açık Şube numarası eşleşmesi (ör. "211. ŞUBE", "33. ŞUBE")
            var numMatch = Regex.Match(combined, @"(\d{2,3})\.\s*ŞUBE");
            if (numMatch.Success)
            {
                string codeStr = $"{numMatch.Groups[1].Value}. Şube";
                var byCode = RealDsiBranches.FirstOrDefault(b => b.Code.Equals(codeStr, StringComparison.OrdinalIgnoreCase));
                if (byCode != null) return (byCode.SubeId, byCode.SubeName);
            }

            // 2. DSİ Genel Müdürlüğü Daireleri özel kontrolü
            if (regionId == "DSI-GM")
            {
                if (combined.Contains("İÇMESUYU") || combined.Contains("İSALE") || combined.Contains("ARITMA"))
                    return ("DSI-GM-ICMESUYU", "DSİ Genel Müdürlüğü İçmesuyu Dairesi Başkanlığı");
                if (combined.Contains("SULAMA") && !combined.Contains("BARAJ"))
                    return ("DSI-GM-SULAMA", "DSİ Genel Müdürlüğü Sulama Dairesi Başkanlığı");
                if (combined.Contains("BARAJ") || combined.Contains("HES"))
                    return ("DSI-GM-BARAJ", "DSİ Genel Müdürlüğü Barajlar ve HES Dairesi Başkanlığı");
            }

            // 3. Bölgenin kendi şubelerinde il/ilçe/proje adını ara. Bulunamazsa şube bilinmiyor.
            var regionMatch = RealDsiBranches
                .Where(b => b.RegionId.Equals(regionId, StringComparison.OrdinalIgnoreCase))
                .FirstOrDefault(b => b.Keywords.Any(k => ContainsPlace(combined, k)));
            return regionMatch == null ? null : (regionMatch.SubeId, regionMatch.SubeName);
        }

        // "VAN", "ORDU" gibi kısa adların başka kelimelerin içinde eşleşmesini önler.
        private static bool ContainsPlace(string upperText, string place) =>
            Regex.IsMatch(upperText, @"(?<!\p{L})" + Regex.Escape(place) + (place.Length <= 5 ? @"(?!\p{L})" : ""), RegexOptions.CultureInvariant);

        private static string DetermineDsiWorkGroup(string title)
        {
            string u = title.ToUpper(new CultureInfo("tr-TR"));
            if (u.Contains("İSALE") || u.Contains("İÇMESUYU") || u.Contains("ARITMA")) return "A/IV";
            if (u.Contains("SULAMA") || u.Contains("TAŞKIN") || u.Contains("ISLAH")) return "A/III";
            if (u.Contains("BARAJ") || u.Contains("GÖLET")) return "A/I";
            if (u.Contains("BİNA") || u.Contains("İSTASYON") || u.Contains("TESİS")) return "B/III";
            return "A/III";
        }

        private static string CleanCompanyName(string raw)
        {
            if (string.IsNullOrWhiteSpace(raw)) return "";
            string s = Regex.Replace(raw, @"\s+", " ").Trim(' ', ',', ';', ':', '-', '“', '”', '"', '\'');
            s = Regex.Replace(s, @"^.*?(?:gerçekleşen|teklif\s+veren|teklif\s+ve|ihalenin|işinin|istekli|başvuru\s+sahibi|üzerinde\s+bırakılan|ihale\s+üzerinde\s+bırakılan)\s+", "", RegexOptions.IgnoreCase);
            return s.Trim(' ', ',', ';', ':', '-', '“', '”', '"', '\'');
        }

        private static bool IsValidExtractedCompanyName(string name)
        {
            if (string.IsNullOrWhiteSpace(name) || name.Length < 5) return false;
            string u = name.ToUpper(new CultureInfo("tr-TR"));
            if (u.StartsWith("ANILAN ") || u.StartsWith("BAHSE KONU") || u.StartsWith("SÖZ KONUSU") ||
                u.Contains("İHALE BİLGİLERİ") || u.Contains("İDARE BİLGİLERİ") || u.StartsWith("TL TEKLİF"))
            {
                return false;
            }
            return true;
        }

        private static string BuildShortCompanyName(string fullName)
        {
            if (fullName.Length <= 42) return fullName;
            string[] parts = fullName.Split(new[] { '-', '&' }, StringSplitOptions.RemoveEmptyEntries);
            if (parts.Length >= 2)
            {
                string p1 = string.Join(" ", parts[0].Trim().Split(' ').Take(2));
                string p2 = string.Join(" ", parts[1].Trim().Split(' ').Take(2));
                return $"{p1} & {p2} İş Ort.";
            }
            return string.Join(" ", fullName.Split(' ').Take(4));
        }

        private static string GuessCityFromRegionOrTitle(string regionId, string title)
        {
            string u = (title ?? "").ToUpper(TrCulture);
            var branchHint = RealDsiBranches.FirstOrDefault(b =>
                b.RegionId.Equals(regionId, StringComparison.OrdinalIgnoreCase) &&
                b.Keywords.Any(k => u.Contains(k, StringComparison.Ordinal)));
            if (branchHint != null)
            {
                var parenMatch = Regex.Match(branchHint.SubeName, @"\(([^/)]+)");
                if (parenMatch.Success) return parenMatch.Groups[1].Value.Trim();
            }

            return regionId switch
            {
                "DSI-01" => "Bursa",
                "DSI-02" => "İzmir",
                "DSI-03" => "Eskişehir",
                "DSI-04" => "Konya",
                "DSI-05" => "Ankara",
                "DSI-06" => "Adana",
                "DSI-07" => "Samsun",
                "DSI-08" => "Erzurum",
                "DSI-09" => "Elazığ",
                "DSI-10" => "Diyarbakır",
                "DSI-11" => "Edirne",
                "DSI-12" => "Kayseri",
                "DSI-13" => "Antalya",
                "DSI-14" => "İstanbul",
                "DSI-15" => "Şanlıurfa",
                "DSI-16" => "Mardin",
                "DSI-17" => "Van",
                "DSI-18" => "Isparta",
                "DSI-19" => "Sivas",
                "DSI-20" => "Kahramanmaraş",
                "DSI-21" => "Aydın",
                "DSI-22" => "Trabzon",
                "DSI-23" => "Kastamonu",
                "DSI-24" => "Kars",
                "DSI-25" => "Balıkesir",
                "DSI-26" => "Artvin",
                "DSI-GM" => "Ankara",
                _ => "Ankara"
            };
        }

        private static string FormatRssDate(string pubDate)
        {
            if (DateTime.TryParse(pubDate, out var dt))
                return dt.ToString("dd.MM.yyyy HH:mm");
            return DateTime.Now.ToString("dd.MM.yyyy");
        }

        private void AddLog(string source, string level, string message, string? ikn = null)
        {
            lock (_recentLogs)
            {
                _recentLogs.Insert(0, new SyncLogEntry
                {
                    Timestamp = DateTime.Now.ToString("dd.MM.yyyy HH:mm:ss"),
                    Source = source,
                    Level = level,
                    Message = message,
                    Ikn = ikn
                });
                if (_recentLogs.Count > 100)
                {
                    _recentLogs.RemoveRange(100, _recentLogs.Count - 100);
                }
            }
        }

        private void AddDiscoveredAnnouncement(OfficialAnnouncementItem item)
        {
            if (string.IsNullOrWhiteSpace(item.Title) || IsNonConstructionNoiseTitle(item.Title))
                return;

            lock (_discoveredAnnouncements)
            {
                if (_discoveredAnnouncements.Any(a =>
                        a.Title.Equals(item.Title, StringComparison.OrdinalIgnoreCase) ||
                        (!string.IsNullOrWhiteSpace(item.Url) && a.Url.Equals(item.Url, StringComparison.OrdinalIgnoreCase))))
                {
                    return;
                }

                // Bölge çeşitliliğini koru: aynı bölgeden en fazla 3 kayıt tut (böylece sonraki bölgeler öncekileri ezmez)
                int sameRegionCount = _discoveredAnnouncements.Count(a => a.RegionId.Equals(item.RegionId, StringComparison.OrdinalIgnoreCase));
                if (sameRegionCount >= 3)
                {
                    if (item.Category == "DSİ BÖLGE İHALE")
                    {
                        int nonTenderIdx = _discoveredAnnouncements.FindLastIndex(a =>
                            a.RegionId.Equals(item.RegionId, StringComparison.OrdinalIgnoreCase) &&
                            a.Category != "DSİ BÖLGE İHALE");
                        if (nonTenderIdx < 0) return;
                        _discoveredAnnouncements.RemoveAt(nonTenderIdx);
                    }
                    else
                    {
                        return;
                    }
                }

                _discoveredAnnouncements.Insert(0, item);

                // 60 kayıt sınırında her zaman en yoğun bölgenin en eski kaydını çıkar; tekil bölgeleri koru
                while (_discoveredAnnouncements.Count > 60)
                {
                    var crowdedRegion = _discoveredAnnouncements
                        .GroupBy(a => a.RegionId, StringComparer.OrdinalIgnoreCase)
                        .OrderByDescending(g => g.Count())
                        .First().Key;

                    int removeIdx = _discoveredAnnouncements.FindLastIndex(a =>
                        a.RegionId.Equals(crowdedRegion, StringComparison.OrdinalIgnoreCase));
                    if (removeIdx < 0) removeIdx = _discoveredAnnouncements.Count - 1;
                    _discoveredAnnouncements.RemoveAt(removeIdx);
                }
            }
        }

        private void LoadPersistedSyncState()
        {
            try
            {
                if (!File.Exists(_syncStateFilePath)) return;
                string json = File.ReadAllText(_syncStateFilePath, Encoding.UTF8);
                var node = JsonNode.Parse(json)?.AsObject();
                if (node == null) return;

                _autoSyncEnabled = node["autoSyncEnabled"]?.GetValue<bool>() ?? true;
                _intervalMinutes = node["intervalMinutes"]?.GetValue<int>() ?? 30;
                _totalScansRun = node["totalScansRun"]?.GetValue<int>() ?? 0;
                _totalNewTendersAdded = node["totalNewTendersAdded"]?.GetValue<int>() ?? 0;
                _totalNewCompetitorsAdded = node["totalNewCompetitorsAdded"]?.GetValue<int>() ?? 0;

                if (node["monitoredUrls"] is JsonArray urlsArr)
                {
                    lock (_monitoredEkapUrls)
                    {
                        foreach (var u in urlsArr)
                        {
                            string? s = u?.GetValue<string>();
                            if (!string.IsNullOrWhiteSpace(s)) _monitoredEkapUrls.Add(s);
                        }
                    }
                }
            }
            catch { }
        }

        private void SavePersistedSyncState()
        {
            try
            {
                var urlsArr = new JsonArray();
                lock (_monitoredEkapUrls)
                {
                    foreach (string u in _monitoredEkapUrls) urlsArr.Add(u);
                }

                var obj = new JsonObject
                {
                    ["autoSyncEnabled"] = _autoSyncEnabled,
                    ["intervalMinutes"] = _intervalMinutes,
                    ["lastSyncTime"] = _lastSyncTime?.ToString("o") ?? "",
                    ["totalScansRun"] = _totalScansRun,
                    ["totalNewTendersAdded"] = _totalNewTendersAdded,
                    ["totalNewCompetitorsAdded"] = _totalNewCompetitorsAdded,
                    ["monitoredUrls"] = urlsArr
                };

                File.WriteAllText(_syncStateFilePath, obj.ToJsonString(new JsonSerializerOptions { WriteIndented = true }), Utf8NoBom);
            }
            catch { }
        }

        // Tutarlarda 0, diğer alanlarda null veya boş metin "bilinmiyor" demektir.
        private sealed class ParsedOfficialTender
        {
            public string Ikn { get; set; } = "";
            public string KikDecisionNo { get; set; } = "";
            public string Title { get; set; } = "";
            public string AuthorityName { get; set; } = "";
            public string RegionId { get; set; } = "DSI-GM";
            public string WorkGroup { get; set; } = "A/III";
            public string? DateIso { get; set; }
            public double ApproxCost { get; set; }
            public double? NCoeff { get; set; }
            public double BoundaryValue { get; set; }
            public double HighestBid { get; set; }
            public double LowestBid { get; set; }
            public string OfficialSourceType { get; set; } = "KIK_KURUL_KARARI";
            public string OfficialSourceUrl { get; set; } = "";
            public string VerificationSource { get; set; } = "";
            public string Note { get; set; } = "";
            public List<ParsedBidItem> Bids { get; set; } = new();
        }

        private sealed class ParsedBidItem
        {
            public string CompanyName { get; set; } = "";
            public double Amount { get; set; }
            public bool IsWinner { get; set; }
        }

        private sealed class SyncLogEntry
        {
            public string Timestamp { get; set; } = "";
            public string Source { get; set; } = "";
            public string Level { get; set; } = "INFO";
            public string Message { get; set; } = "";
            public string? Ikn { get; set; }
        }

        private sealed class OfficialAnnouncementItem
        {
            public string Date { get; set; } = "";
            public string Source { get; set; } = "";
            public string RegionId { get; set; } = "";
            public string Title { get; set; } = "";
            public string Url { get; set; } = "";
            public string Category { get; set; } = "";
        }

        private sealed class SourceHealthItem
        {
            public string SourceName { get; set; } = "";
            public string EndpointUrl { get; set; } = "";
            public string Status { get; set; } = "";
            public int HttpCode { get; set; }
            public string LastChecked { get; set; } = "";
            public int ItemsFound { get; set; }
        }
    }
}
