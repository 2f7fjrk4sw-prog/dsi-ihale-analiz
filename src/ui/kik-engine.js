/**
 * DSİ İHALE ZEKASI — KİK 4734 Mevzuat Matematiği, Bölge & Şube Analizi ve Monte Carlo Öngörü Motoru
 * -------------------------------------------------------------------------------------------------
 * Bu modül, 4734 Sayılı Kamu İhale Kanunu ve Kamu İhale Genel Tebliği Madde 45.1.1
 * hükümlerine %100 sadık kalarak Sınır Değer (SD = (K * Tort,2) / (C * N)), Tenkisat (Kırım),
 * DSİ Bölge ve Şube Müdürlükleri Bazlı Rakip Analizi ve 10.000 İterasyonlu Monte Carlo Simülasyonunu gerçekleştirir.
 */

const DSI_REGIONS = [
  { id: 'DSI-01', name: 'DSİ 1. Bölge Müdürlüğü (Bursa)', city: 'Bursa' },
  { id: 'DSI-02', name: 'DSİ 2. Bölge Müdürlüğü (İzmir)', city: 'İzmir' },
  { id: 'DSI-03', name: 'DSİ 3. Bölge Müdürlüğü (Eskişehir)', city: 'Eskişehir' },
  { id: 'DSI-04', name: 'DSİ 4. Bölge Müdürlüğü (Konya)', city: 'Konya' },
  { id: 'DSI-05', name: 'DSİ 5. Bölge Müdürlüğü (Ankara)', city: 'Ankara' },
  { id: 'DSI-06', name: 'DSİ 6. Bölge Müdürlüğü (Adana)', city: 'Adana' },
  { id: 'DSI-07', name: 'DSİ 7. Bölge Müdürlüğü (Samsun)', city: 'Samsun' },
  { id: 'DSI-08', name: 'DSİ 8. Bölge Müdürlüğü (Erzurum)', city: 'Erzurum' },
  { id: 'DSI-09', name: 'DSİ 9. Bölge Müdürlüğü (Elazığ)', city: 'Elazığ' },
  { id: 'DSI-10', name: 'DSİ 10. Bölge Müdürlüğü (Diyarbakır)', city: 'Diyarbakır' },
  { id: 'DSI-11', name: 'DSİ 11. Bölge Müdürlüğü (Edirne)', city: 'Edirne' },
  { id: 'DSI-12', name: 'DSİ 12. Bölge Müdürlüğü (Kayseri)', city: 'Kayseri' },
  { id: 'DSI-13', name: 'DSİ 13. Bölge Müdürlüğü (Antalya)', city: 'Antalya' },
  { id: 'DSI-14', name: 'DSİ 14. Bölge Müdürlüğü (İstanbul)', city: 'İstanbul' },
  { id: 'DSI-15', name: 'DSİ 15. Bölge Müdürlüğü (Şanlıurfa)', city: 'Şanlıurfa' },
  { id: 'DSI-16', name: 'DSİ Ilısu Projesi 16. Bölge Müdürlüğü (Mardin / Arşiv - 2025 Kararnamesi)', city: 'Mardin' },
  { id: 'DSI-17', name: 'DSİ 17. Bölge Müdürlüğü (Van)', city: 'Van' },
  { id: 'DSI-18', name: 'DSİ 18. Bölge Müdürlüğü (Isparta)', city: 'Isparta' },
  { id: 'DSI-19', name: 'DSİ 19. Bölge Müdürlüğü (Sivas)', city: 'Sivas' },
  { id: 'DSI-20', name: 'DSİ 20. Bölge Müdürlüğü (Kahramanmaraş)', city: 'Kahramanmaraş' },
  { id: 'DSI-21', name: 'DSİ 21. Bölge Müdürlüğü (Aydın)', city: 'Aydın' },
  { id: 'DSI-22', name: 'DSİ 22. Bölge Müdürlüğü (Trabzon)', city: 'Trabzon' },
  { id: 'DSI-23', name: 'DSİ 23. Bölge Müdürlüğü (Kastamonu)', city: 'Kastamonu' },
  { id: 'DSI-24', name: 'DSİ 24. Bölge Müdürlüğü (Kars)', city: 'Kars' },
  { id: 'DSI-25', name: 'DSİ 25. Bölge Müdürlüğü (Balıkesir)', city: 'Balıkesir' },
  { id: 'DSI-26', name: 'DSİ 26. Bölge Müdürlüğü (Artvin)', city: 'Artvin' },
  { id: 'DSI-GM', name: 'DSİ Genel Müdürlüğü (Merkez / Ankara)', city: 'Ankara' }
];

const DSI_BRANCHES = [
  // DSİ 1. Bölge (Bursa)
  { id: 'DSI-01-11', regionId: 'DSI-01', code: '11. Şube', name: 'DSİ 11. Şube Müdürlüğü (Bursa)', city: 'Bursa' },
  { id: 'DSI-01-12', regionId: 'DSI-01', code: '12. Şube', name: 'DSİ 12. Şube Müdürlüğü (Yalova)', city: 'Yalova' },
  { id: 'DSI-01-15', regionId: 'DSI-01', code: '15. Şube', name: 'DSİ 15. Şube Müdürlüğü (Kocaeli)', city: 'Kocaeli' },
  // DSİ 2. Bölge (İzmir)
  { id: 'DSI-02-21', regionId: 'DSI-02', code: '21. Şube', name: 'DSİ 21. Şube Müdürlüğü (İzmir)', city: 'İzmir' },
  { id: 'DSI-02-22', regionId: 'DSI-02', code: '22. Şube', name: 'DSİ 22. Şube Müdürlüğü (Manisa)', city: 'Manisa' },
  { id: 'DSI-02-23', regionId: 'DSI-02', code: '23. Şube', name: 'DSİ 23. Şube Müdürlüğü (Uşak)', city: 'Uşak' },
  // DSİ 3. Bölge (Eskişehir)
  { id: 'DSI-03-31', regionId: 'DSI-03', code: '31. Şube', name: 'DSİ 31. Şube Müdürlüğü (Eskişehir)', city: 'Eskişehir' },
  { id: 'DSI-03-32', regionId: 'DSI-03', code: '32. Şube', name: 'DSİ 32. Şube Müdürlüğü (Sakarya)', city: 'Sakarya' },
  { id: 'DSI-03-33', regionId: 'DSI-03', code: '33. Şube', name: 'DSİ 33. Şube Müdürlüğü (Bilecik)', city: 'Bilecik' },
  { id: 'DSI-03-34', regionId: 'DSI-03', code: '34. Şube', name: 'DSİ 34. Şube Müdürlüğü (Kütahya)', city: 'Kütahya' },
  // DSİ 4. Bölge (Konya)
  { id: 'DSI-04-41', regionId: 'DSI-04', code: '41. Şube', name: 'DSİ 41. Şube Müdürlüğü (Konya)', city: 'Konya' },
  { id: 'DSI-04-42', regionId: 'DSI-04', code: '42. Şube', name: 'DSİ 42. Şube Müdürlüğü (Karaman)', city: 'Karaman' },
  { id: 'DSI-04-43', regionId: 'DSI-04', code: '43. Şube', name: 'DSİ 43. Şube Müdürlüğü (Aksaray)', city: 'Aksaray' },
  { id: 'DSI-04-44', regionId: 'DSI-04', code: '44. Şube', name: 'DSİ 44. Şube Müdürlüğü (Niğde)', city: 'Niğde' },
  // DSİ 5. Bölge (Ankara)
  { id: 'DSI-05-51', regionId: 'DSI-05', code: '51. Şube', name: 'DSİ 51. Şube Müdürlüğü (Ankara)', city: 'Ankara' },
  { id: 'DSI-05-52', regionId: 'DSI-05', code: '52. Şube', name: 'DSİ 52. Şube Müdürlüğü (Çankırı)', city: 'Çankırı' },
  { id: 'DSI-05-53', regionId: 'DSI-05', code: '53. Şube', name: 'DSİ 53. Şube Müdürlüğü (Bolu)', city: 'Bolu' },
  { id: 'DSI-05-55', regionId: 'DSI-05', code: '55. Şube', name: 'DSİ 55. Şube Müdürlüğü (Düzce)', city: 'Düzce' },
  { id: 'DSI-05-56', regionId: 'DSI-05', code: '56. Şube', name: 'DSİ 56. Şube Müdürlüğü (Kırıkkale)', city: 'Kırıkkale' },
  // DSİ 6. Bölge (Adana)
  { id: 'DSI-06-61', regionId: 'DSI-06', code: '61. Şube', name: 'DSİ 61. Şube Müdürlüğü (Adana)', city: 'Adana' },
  { id: 'DSI-06-62', regionId: 'DSI-06', code: '62. Şube', name: 'DSİ 62. Şube Müdürlüğü (Mersin)', city: 'Mersin' },
  { id: 'DSI-06-63', regionId: 'DSI-06', code: '63. Şube', name: 'DSİ 63. Şube Müdürlüğü (Hatay)', city: 'Hatay' },
  { id: 'DSI-06-64', regionId: 'DSI-06', code: '64. Şube', name: 'DSİ 64. Şube Müdürlüğü (Osmaniye)', city: 'Osmaniye' },
  // DSİ 7. Bölge (Samsun)
  { id: 'DSI-07-71', regionId: 'DSI-07', code: '71. Şube', name: 'DSİ 71. Şube Müdürlüğü (Samsun)', city: 'Samsun' },
  { id: 'DSI-07-72', regionId: 'DSI-07', code: '72. Şube', name: 'DSİ 72. Şube Müdürlüğü (Amasya)', city: 'Amasya' },
  { id: 'DSI-07-73', regionId: 'DSI-07', code: '73. Şube', name: 'DSİ 73. Şube Müdürlüğü (Tokat)', city: 'Tokat' },
  { id: 'DSI-07-74', regionId: 'DSI-07', code: '74. Şube', name: 'DSİ 74. Şube Müdürlüğü (Sinop)', city: 'Sinop' },
  { id: 'DSI-07-75', regionId: 'DSI-07', code: '75. Şube', name: 'DSİ 75. Şube Müdürlüğü (Ordu)', city: 'Ordu' },
  // DSİ 8. Bölge (Erzurum)
  { id: 'DSI-08-81', regionId: 'DSI-08', code: '81. Şube', name: 'DSİ 81. Şube Müdürlüğü (Erzurum)', city: 'Erzurum' },
  { id: 'DSI-08-82', regionId: 'DSI-08', code: '82. Şube', name: 'DSİ 82. Şube Müdürlüğü (Erzincan)', city: 'Erzincan' },
  { id: 'DSI-08-83', regionId: 'DSI-08', code: '83. Şube', name: 'DSİ 83. Şube Müdürlüğü (Bayburt)', city: 'Bayburt' },
  { id: 'DSI-08-85', regionId: 'DSI-08', code: '85. Şube', name: 'DSİ 85. Şube Müdürlüğü (Ağrı)', city: 'Ağrı' },
  // DSİ 9. Bölge (Elazığ)
  { id: 'DSI-09-91', regionId: 'DSI-09', code: '91. Şube', name: 'DSİ 91. Şube Müdürlüğü (Elazığ)', city: 'Elazığ' },
  { id: 'DSI-09-92', regionId: 'DSI-09', code: '92. Şube', name: 'DSİ 92. Şube Müdürlüğü (Malatya)', city: 'Malatya' },
  { id: 'DSI-09-93', regionId: 'DSI-09', code: '93. Şube', name: 'DSİ 93. Şube Müdürlüğü (Tunceli)', city: 'Tunceli' },
  { id: 'DSI-09-94', regionId: 'DSI-09', code: '94. Şube', name: 'DSİ 94. Şube Müdürlüğü (Bingöl)', city: 'Bingöl' },
  // DSİ 10. Bölge (Diyarbakır)
  { id: 'DSI-10-101', regionId: 'DSI-10', code: '101. Şube', name: 'DSİ 101. Şube Müdürlüğü (Diyarbakır)', city: 'Diyarbakır' },
  { id: 'DSI-10-102', regionId: 'DSI-10', code: '102. Şube', name: 'DSİ 102. Şube Müdürlüğü (Mardin)', city: 'Mardin' },
  { id: 'DSI-10-103', regionId: 'DSI-10', code: '103. Şube', name: 'DSİ 103. Şube Müdürlüğü (Batman)', city: 'Batman' },
  { id: 'DSI-10-104', regionId: 'DSI-10', code: '104. Şube', name: 'DSİ 104. Şube Müdürlüğü (Siirt)', city: 'Siirt' },
  { id: 'DSI-10-105', regionId: 'DSI-10', code: '105. Şube', name: 'DSİ 105. Şube Müdürlüğü (Şırnak)', city: 'Şırnak' },
  // DSİ 11. Bölge (Edirne)
  { id: 'DSI-11-111', regionId: 'DSI-11', code: '111. Şube', name: 'DSİ 111. Şube Müdürlüğü (Edirne)', city: 'Edirne' },
  { id: 'DSI-11-112', regionId: 'DSI-11', code: '112. Şube', name: 'DSİ 112. Şube Müdürlüğü (Kırklareli)', city: 'Kırklareli' },
  { id: 'DSI-11-113', regionId: 'DSI-11', code: '113. Şube', name: 'DSİ 113. Şube Müdürlüğü (Tekirdağ)', city: 'Tekirdağ' },
  // DSİ 12. Bölge (Kayseri)
  { id: 'DSI-12-121', regionId: 'DSI-12', code: '121. Şube', name: 'DSİ 121. Şube Müdürlüğü (Kayseri)', city: 'Kayseri' },
  { id: 'DSI-12-122', regionId: 'DSI-12', code: '122. Şube', name: 'DSİ 122. Şube Müdürlüğü (Nevşehir)', city: 'Nevşehir' },
  { id: 'DSI-12-123', regionId: 'DSI-12', code: '123. Şube', name: 'DSİ 123. Şube Müdürlüğü (Yozgat)', city: 'Yozgat' },
  { id: 'DSI-12-124', regionId: 'DSI-12', code: '124. Şube', name: 'DSİ 124. Şube Müdürlüğü (Kırşehir)', city: 'Kırşehir' },
  // DSİ 13. Bölge (Antalya)
  { id: 'DSI-13-131', regionId: 'DSI-13', code: '131. Şube', name: 'DSİ 131. Şube Müdürlüğü (Antalya)', city: 'Antalya' },
  { id: 'DSI-13-132', regionId: 'DSI-13', code: '132. Şube', name: 'DSİ 132. Şube Müdürlüğü (Alanya)', city: 'Antalya' },
  // DSİ 14. Bölge (İstanbul)
  { id: 'DSI-14-141', regionId: 'DSI-14', code: '141. Şube', name: 'DSİ 141. Şube Müdürlüğü (İstanbul Avrupa)', city: 'İstanbul' },
  { id: 'DSI-14-142', regionId: 'DSI-14', code: '142. Şube', name: 'DSİ 142. Şube Müdürlüğü (İstanbul Anadolu)', city: 'İstanbul' },
  // DSİ 15. Bölge (Şanlıurfa)
  { id: 'DSI-15-151', regionId: 'DSI-15', code: '151. Şube', name: 'DSİ 151. Şube Müdürlüğü (Şanlıurfa / Viranşehir)', city: 'Şanlıurfa' },
  { id: 'DSI-15-152', regionId: 'DSI-15', code: '152. Şube', name: 'DSİ 152. Şube Müdürlüğü (Suruç / Akçakale)', city: 'Şanlıurfa' },
  // DSİ Ilısu Projesi 16. Bölge (Mardin - 2025 Kararnamesi Arşivi)
  { id: 'DSI-16-161', regionId: 'DSI-16', code: '161. Şube', name: 'DSİ 161. Şube Müdürlüğü (Ilısu Projesi / Mardin-Batman-Siirt-Şırnak Arşivi)', city: 'Mardin' },
  // DSİ 17. Bölge (Van)
  { id: 'DSI-17-171', regionId: 'DSI-17', code: '171. Şube', name: 'DSİ 171. Şube Müdürlüğü (Van)', city: 'Van' },
  { id: 'DSI-17-172', regionId: 'DSI-17', code: '172. Şube', name: 'DSİ 172. Şube Müdürlüğü (Muş)', city: 'Muş' },
  { id: 'DSI-17-173', regionId: 'DSI-17', code: '173. Şube', name: 'DSİ 173. Şube Müdürlüğü (Bitlis)', city: 'Bitlis' },
  { id: 'DSI-17-174', regionId: 'DSI-17', code: '174. Şube', name: 'DSİ 174. Şube Müdürlüğü (Hakkari)', city: 'Hakkari' },
  // DSİ 18. Bölge (Isparta)
  { id: 'DSI-18-181', regionId: 'DSI-18', code: '181. Şube', name: 'DSİ 181. Şube Müdürlüğü (Isparta)', city: 'Isparta' },
  { id: 'DSI-18-182', regionId: 'DSI-18', code: '182. Şube', name: 'DSİ 182. Şube Müdürlüğü (Burdur)', city: 'Burdur' },
  { id: 'DSI-18-183', regionId: 'DSI-18', code: '183. Şube', name: 'DSİ 183. Şube Müdürlüğü (Afyonkarahisar)', city: 'Afyonkarahisar' },
  // DSİ 19. Bölge (Sivas)
  { id: 'DSI-19-191', regionId: 'DSI-19', code: '191. Şube', name: 'DSİ 191. Şube Müdürlüğü (Sivas)', city: 'Sivas' },
  // DSİ 20. Bölge (Kahramanmaraş)
  { id: 'DSI-20-201', regionId: 'DSI-20', code: '201. Şube', name: 'DSİ 201. Şube Müdürlüğü (Kahramanmaraş)', city: 'Kahramanmaraş' },
  { id: 'DSI-20-202', regionId: 'DSI-20', code: '202. Şube', name: 'DSİ 202. Şube Müdürlüğü (Gaziantep)', city: 'Gaziantep' },
  { id: 'DSI-20-203', regionId: 'DSI-20', code: '203. Şube', name: 'DSİ 203. Şube Müdürlüğü (Adıyaman)', city: 'Adıyaman' },
  { id: 'DSI-20-204', regionId: 'DSI-20', code: '204. Şube', name: 'DSİ 204. Şube Müdürlüğü (Kilis)', city: 'Kilis' },
  // DSİ 21. Bölge (Aydın)
  { id: 'DSI-21-211', regionId: 'DSI-21', code: '211. Şube', name: 'DSİ 211. Şube Müdürlüğü (Aydın)', city: 'Aydın' },
  { id: 'DSI-21-212', regionId: 'DSI-21', code: '212. Şube', name: 'DSİ 212. Şube Müdürlüğü (Denizli)', city: 'Denizli' },
  { id: 'DSI-21-213', regionId: 'DSI-21', code: '213. Şube', name: 'DSİ 213. Şube Müdürlüğü (Muğla)', city: 'Muğla' },
  // DSİ 22. Bölge (Trabzon)
  { id: 'DSI-22-221', regionId: 'DSI-22', code: '221. Şube', name: 'DSİ 221. Şube Müdürlüğü (Trabzon)', city: 'Trabzon' },
  { id: 'DSI-22-222', regionId: 'DSI-22', code: '222. Şube', name: 'DSİ 222. Şube Müdürlüğü (Gümüşhane)', city: 'Gümüşhane' },
  { id: 'DSI-22-224', regionId: 'DSI-22', code: '224. Şube', name: 'DSİ 224. Şube Müdürlüğü (Rize)', city: 'Rize' },
  { id: 'DSI-22-226', regionId: 'DSI-22', code: '226. Şube', name: 'DSİ 226. Şube Müdürlüğü (Giresun)', city: 'Giresun' },
  // DSİ 23. Bölge (Kastamonu)
  { id: 'DSI-23-231', regionId: 'DSI-23', code: '231. Şube', name: 'DSİ 231. Şube Müdürlüğü (Kastamonu)', city: 'Kastamonu' },
  { id: 'DSI-23-232', regionId: 'DSI-23', code: '232. Şube', name: 'DSİ 232. Şube Müdürlüğü (Zonguldak)', city: 'Zonguldak' },
  // DSİ 24. Bölge (Kars)
  { id: 'DSI-24-241', regionId: 'DSI-24', code: '241. Şube', name: 'DSİ 241. Şube Müdürlüğü (Kars)', city: 'Kars' },
  { id: 'DSI-24-242', regionId: 'DSI-24', code: '242. Şube', name: 'DSİ 242. Şube Müdürlüğü (Iğdır)', city: 'Iğdır' },
  { id: 'DSI-24-243', regionId: 'DSI-24', code: '243. Şube', name: 'DSİ 243. Şube Müdürlüğü (Ardahan)', city: 'Ardahan' },
  // DSİ 25. Bölge (Balıkesir)
  { id: 'DSI-25-251', regionId: 'DSI-25', code: '251. Şube', name: 'DSİ 251. Şube Müdürlüğü (Balıkesir)', city: 'Balıkesir' },
  { id: 'DSI-25-252', regionId: 'DSI-25', code: '252. Şube', name: 'DSİ 252. Şube Müdürlüğü (Çanakkale)', city: 'Çanakkale' },
  // DSİ 26. Bölge (Artvin)
  { id: 'DSI-26-261', regionId: 'DSI-26', code: '261. Şube', name: 'DSİ 261. Şube Müdürlüğü (Artvin)', city: 'Artvin' },
  // DSİ Genel Müdürlüğü Merkez Daire Başkanlıkları
  { id: 'DSI-GM-BARAJ', regionId: 'DSI-GM', code: 'Barajlar ve HES Dairesi', name: 'DSİ Genel Müdürlüğü Barajlar ve HES Dairesi Başkanlığı', city: 'Ankara' },
  { id: 'DSI-GM-SULAMA', regionId: 'DSI-GM', code: 'Sulama Dairesi', name: 'DSİ Genel Müdürlüğü Sulama Dairesi Başkanlığı', city: 'Ankara' },
  { id: 'DSI-GM-ICMESUYU', regionId: 'DSI-GM', code: 'İçmesuyu Dairesi', name: 'DSİ Genel Müdürlüğü İçmesuyu Dairesi Başkanlığı', city: 'Ankara' }
];

// Metinde şube numarası veya yer adı yoksa null döner; bölgenin ilk şubesi tahminen yazılmaz.
function inferDsiBranch(regionId, text) {
  const branch = matchBranchByText(regionId, text);
  return branch && (!regionId || branch.regionId === regionId) ? branch : null;
}

function matchBranchByText(regionId, text) {
  const t = String(text || '').toLocaleUpperCase('tr-TR');
  const numMatch = t.match(/(\d{2,3})\.\s*ŞUBE/);
  if (numMatch) {
    const codeStr = `${numMatch[1]}. Şube`;
    const foundByCode = DSI_BRANCHES.find(b => b.code === codeStr);
    if (foundByCode) return foundByCode;
  }

  if (regionId === 'DSI-GM') {
    if (t.includes('SULAMA') && !t.includes('BARAJ')) return DSI_BRANCHES.find(b => b.id === 'DSI-GM-SULAMA');
    if (t.includes('İÇMESUYU') || t.includes('İSALE') || t.includes('ARITMA')) return DSI_BRANCHES.find(b => b.id === 'DSI-GM-ICMESUYU');
    return t.includes('BARAJ') || t.includes('HES') ? DSI_BRANCHES.find(b => b.id === 'DSI-GM-BARAJ') : null;
  }

  const inRegion = id => !regionId || regionId === id;
  if (inRegion('DSI-01') && (t.includes('YALOVA'))) return DSI_BRANCHES.find(b => b.id === 'DSI-01-12');
  if (inRegion('DSI-01') && (t.includes('KOCAELİ') || t.includes('KANDIRA'))) return DSI_BRANCHES.find(b => b.id === 'DSI-01-15');
  if (inRegion('DSI-01') && (t.includes('BURSA') || t.includes('DEMİRTAŞ') || t.includes('KARACABEY') || t.includes('İNEGÖL') || t.includes('KELES') || t.includes('GÖLECİK') || t.includes('HOCAKÖY'))) return DSI_BRANCHES.find(b => b.id === 'DSI-01-11');
  if (inRegion('DSI-02') && (t.includes('MANİSA') || t.includes('AKHİSAR') || t.includes('GÜRDÜK'))) return DSI_BRANCHES.find(b => b.id === 'DSI-02-22');
  if (inRegion('DSI-02') && (t.includes('UŞAK') || t.includes('BANAZ') || t.includes('BALTALI') || t.includes('BAYBUYAN'))) return DSI_BRANCHES.find(b => b.id === 'DSI-02-23');
  if (inRegion('DSI-02') && (t.includes('İZMİR') || t.includes('BERGAMA') || t.includes('KINIK') || t.includes('DİKİLİ'))) return DSI_BRANCHES.find(b => b.id === 'DSI-02-21');
  if (inRegion('DSI-03') && (t.includes('BİLECİK') || t.includes('KIZILDAMLAR') || t.includes('YUKARIÇAYLI'))) return DSI_BRANCHES.find(b => b.id === 'DSI-03-33');
  if (inRegion('DSI-03') && (t.includes('KÜTAHYA') || t.includes('EMET') || t.includes('GÜNLÜCE') || t.includes('SİMAV') || t.includes('ALTINTAŞ'))) return DSI_BRANCHES.find(b => b.id === 'DSI-03-34');
  if (inRegion('DSI-03') && (t.includes('SAKARYA') || t.includes('BALLIKAYA'))) return DSI_BRANCHES.find(b => b.id === 'DSI-03-32');
  if (inRegion('DSI-03') && (t.includes('ESKİŞEHİR') || t.includes('İLYASPAŞA'))) return DSI_BRANCHES.find(b => b.id === 'DSI-03-31');
  if (inRegion('DSI-04') && (t.includes('AKSARAY') || t.includes('ULUIRMAK') || t.includes('MAMASIN'))) return DSI_BRANCHES.find(b => b.id === 'DSI-04-43');
  if (inRegion('DSI-04') && (t.includes('KARAMAN'))) return DSI_BRANCHES.find(b => b.id === 'DSI-04-42');
  if (inRegion('DSI-04') && (t.includes('KONYA'))) return DSI_BRANCHES.find(b => b.id === 'DSI-04-41');
  if (inRegion('DSI-05') && (t.includes('DÜZCE') || t.includes('EFTENİ'))) return DSI_BRANCHES.find(b => b.id === 'DSI-05-55');
  if (inRegion('DSI-05') && (t.includes('ÇANKIRI') || t.includes('KIZLARYOLU') || t.includes('KOYUNBABA') || t.includes('DEVREZ') || t.includes('ŞABANÖZÜ'))) return DSI_BRANCHES.find(b => b.id === 'DSI-05-52');
  if (inRegion('DSI-06') && (t.includes('MERSİN') || t.includes('TARSUS') || t.includes('KARAEVLİ') || t.includes('SORGUN'))) return DSI_BRANCHES.find(b => b.id === 'DSI-06-62');
  if (inRegion('DSI-06') && (t.includes('OSMANİYE') || t.includes('KARAÇAY') || t.includes('SAVRUN') || t.includes('KADİRLİ'))) return DSI_BRANCHES.find(b => b.id === 'DSI-06-64');
  if (inRegion('DSI-06') && (t.includes('HATAY') || t.includes('TAHTAKÖPRÜ'))) return DSI_BRANCHES.find(b => b.id === 'DSI-06-63');
  if (inRegion('DSI-07') && (t.includes('ORDU') || t.includes('FATSA'))) return DSI_BRANCHES.find(b => b.id === 'DSI-07-75');
  if (inRegion('DSI-07') && (t.includes('SAMSUN') || t.includes('19 MAYIS') || t.includes('ENGİZ') || t.includes('BAFRA') || t.includes('TEKKEKÖY'))) return DSI_BRANCHES.find(b => b.id === 'DSI-07-71');
  if (inRegion('DSI-07') && (t.includes('AMASYA'))) return DSI_BRANCHES.find(b => b.id === 'DSI-07-72');
  if (inRegion('DSI-08') && (t.includes('ERZURUM') || t.includes('PASİNLER') || t.includes('AZİZİYE') || t.includes('KÖPRÜKÖY'))) return DSI_BRANCHES.find(b => b.id === 'DSI-08-81');
  if (inRegion('DSI-09') && (t.includes('TUNCELİ') || t.includes('PERTEK'))) return DSI_BRANCHES.find(b => b.id === 'DSI-09-93');
  if (inRegion('DSI-09') && (t.includes('BİNGÖL') || t.includes('GÖLTEPESİ'))) return DSI_BRANCHES.find(b => b.id === 'DSI-09-94');
  if (inRegion('DSI-09') && (t.includes('MALATYA'))) return DSI_BRANCHES.find(b => b.id === 'DSI-09-92');
  if (inRegion('DSI-09') && (t.includes('ELAZIĞ') || t.includes('ULUOVA') || t.includes('BASKİL') || t.includes('YURTBAŞI'))) return DSI_BRANCHES.find(b => b.id === 'DSI-09-91');
  if (inRegion('DSI-16') && (regionId === 'DSI-16' || t.includes('ILISU') || t.includes('YIĞINLI') || t.includes('HASANKEYF'))) return DSI_BRANCHES.find(b => b.id === 'DSI-16-161');
  if (inRegion('DSI-10') && (t.includes('BATMAN'))) return DSI_BRANCHES.find(b => b.id === 'DSI-10-103');
  if (inRegion('DSI-10') && (t.includes('DİYARBAKIR') || t.includes('KRALKIZI') || t.includes('KALE BARAJI'))) return DSI_BRANCHES.find(b => b.id === 'DSI-10-101');
  if (inRegion('DSI-11') && (t.includes('KIRKLARELİ') || t.includes('KOFÇAZ') || t.includes('KULA') || t.includes('LÜLEBURGAZ'))) return DSI_BRANCHES.find(b => b.id === 'DSI-11-112');
  if (inRegion('DSI-11') && (t.includes('TEKİRDAĞ') || t.includes('İNECİK') || t.includes('DEDECİK'))) return DSI_BRANCHES.find(b => b.id === 'DSI-11-113');
  if (inRegion('DSI-11') && (t.includes('EDİRNE') || t.includes('ÇÖMLEKKÖY'))) return DSI_BRANCHES.find(b => b.id === 'DSI-11-111');
  if (inRegion('DSI-12') && (t.includes('NEVŞEHİR') || t.includes('BAYRAMHACILI') || t.includes('SARIHIDIR'))) return DSI_BRANCHES.find(b => b.id === 'DSI-12-122');
  if (inRegion('DSI-12') && (t.includes('YOZGAT') || t.includes('AYDINCIK') || t.includes('KÖSRELİK'))) return DSI_BRANCHES.find(b => b.id === 'DSI-12-123');
  if (inRegion('DSI-12') && (t.includes('KAYSERİ'))) return DSI_BRANCHES.find(b => b.id === 'DSI-12-121');
  if (inRegion('DSI-13') && (t.includes('ALANYA'))) return DSI_BRANCHES.find(b => b.id === 'DSI-13-132');
  if (inRegion('DSI-13') && (t.includes('ANTALYA') || t.includes('MANAVGAT') || t.includes('KUMLUCA'))) return DSI_BRANCHES.find(b => b.id === 'DSI-13-131');
  if (inRegion('DSI-14') && (t.includes('BEYKOZ') || t.includes('RİVA') || t.includes('ÇIRÇIR') || t.includes('ANADOLU'))) return DSI_BRANCHES.find(b => b.id === 'DSI-14-142');
  if (inRegion('DSI-14') && (t.includes('İSTANBUL') || t.includes('ARNAVUTKÖY') || t.includes('BÜYÜKÇEKMECE'))) return DSI_BRANCHES.find(b => b.id === 'DSI-14-141');
  if (inRegion('DSI-15') && (t.includes('SURUÇ') || t.includes('AKÇAKALE'))) return DSI_BRANCHES.find(b => b.id === 'DSI-15-152');
  if (inRegion('DSI-15') && (t.includes('ŞANLIURFA') || t.includes('VİRANŞEHİR') || t.includes('HARRAN') || t.includes('KARAKOYUN') || t.includes('SIRRIN') || t.includes('FIRAT'))) return DSI_BRANCHES.find(b => b.id === 'DSI-15-151');
  if (inRegion('DSI-17') && (t.includes('BİTLİS') || t.includes('AHLAT'))) return DSI_BRANCHES.find(b => b.id === 'DSI-17-173');
  if (inRegion('DSI-17') && (t.includes('HAKKARİ') || t.includes('YÜKSEKOVA') || t.includes('DİLİMLİ'))) return DSI_BRANCHES.find(b => b.id === 'DSI-17-174');
  if (inRegion('DSI-17') && (t.includes('VAN'))) return DSI_BRANCHES.find(b => b.id === 'DSI-17-171');
  if (inRegion('DSI-18') && (t.includes('BURDUR') || t.includes('ÇAVDIR') || t.includes('GÖLHİSAR'))) return DSI_BRANCHES.find(b => b.id === 'DSI-18-182');
  if (inRegion('DSI-18') && (t.includes('AFYON') || t.includes('ÇOBANLAR'))) return DSI_BRANCHES.find(b => b.id === 'DSI-18-183');
  if (inRegion('DSI-18') && (t.includes('ISPARTA'))) return DSI_BRANCHES.find(b => b.id === 'DSI-18-181');
  if (inRegion('DSI-19') && (t.includes('SİVAS') || t.includes('DİVRİĞİ') || t.includes('UZUNYAYLA'))) return DSI_BRANCHES.find(b => b.id === 'DSI-19-191');
  if (inRegion('DSI-20') && (t.includes('ADIYAMAN') || t.includes('KAHTA'))) return DSI_BRANCHES.find(b => b.id === 'DSI-20-203');
  if (inRegion('DSI-20') && (t.includes('KİLİS') || t.includes('MUSABEYLİ'))) return DSI_BRANCHES.find(b => b.id === 'DSI-20-204');
  if (inRegion('DSI-20') && (t.includes('GAZİANTEP') || t.includes('NİZİP'))) return DSI_BRANCHES.find(b => b.id === 'DSI-20-202');
  if (inRegion('DSI-20') && (t.includes('KAHRAMANMARAŞ') || t.includes('ONİKİŞUBAT') || t.includes('TEKİR'))) return DSI_BRANCHES.find(b => b.id === 'DSI-20-201');
  if (inRegion('DSI-21') && (t.includes('DENİZLİ') || t.includes('SARAYKÖY') || t.includes('PAMUKKALE'))) return DSI_BRANCHES.find(b => b.id === 'DSI-21-212');
  if (inRegion('DSI-21') && (t.includes('MUĞLA'))) return DSI_BRANCHES.find(b => b.id === 'DSI-21-213');
  if (inRegion('DSI-21') && (t.includes('AYDIN') || t.includes('KUŞADASI') || t.includes('SÖKE') || t.includes('SARIÇAY') || t.includes('NAZİLLİ') || t.includes('KOZDERE'))) return DSI_BRANCHES.find(b => b.id === 'DSI-21-211');
  if (inRegion('DSI-22') && (t.includes('RİZE') || t.includes('SALARHA') || t.includes('GÜNEYSU') || t.includes('POTAMYA'))) return DSI_BRANCHES.find(b => b.id === 'DSI-22-224');
  if (inRegion('DSI-22') && (t.includes('GÜMÜŞHANE') || t.includes('KELKİT'))) return DSI_BRANCHES.find(b => b.id === 'DSI-22-222');
  if (inRegion('DSI-22') && (t.includes('TRABZON'))) return DSI_BRANCHES.find(b => b.id === 'DSI-22-221');
  if (inRegion('DSI-23') && (t.includes('ZONGULDAK') || t.includes('EREĞLİ') || t.includes('ÇAYLIOĞLU'))) return DSI_BRANCHES.find(b => b.id === 'DSI-23-232');
  if (inRegion('DSI-23') && (t.includes('KASTAMONU') || t.includes('İNEBOLU') || t.includes('TAŞKÖPRÜ') || t.includes('OBRUCAK'))) return DSI_BRANCHES.find(b => b.id === 'DSI-23-231');
  if (inRegion('DSI-24') && (t.includes('ARDAHAN') || /(^|[^\p{L}])GÖLE(?!\p{L})/u.test(t) || t.includes('DURANÇAM'))) return DSI_BRANCHES.find(b => b.id === 'DSI-24-243');
  if (inRegion('DSI-24') && (t.includes('KARS') || t.includes('ARPAÇAY') || t.includes('KAĞIZMAN'))) return DSI_BRANCHES.find(b => b.id === 'DSI-24-241');
  if (inRegion('DSI-25') && (t.includes('ÇANAKKALE') || t.includes('BİGA') || t.includes('TAŞOLUK'))) return DSI_BRANCHES.find(b => b.id === 'DSI-25-252');
  if (inRegion('DSI-25') && (t.includes('BALIKESİR') || t.includes('KEPSUT') || t.includes('GÜNEY MARMARA') || t.includes('SAVAŞTEPE') || t.includes('SARIBEYLER') || t.includes('MANYAS'))) return DSI_BRANCHES.find(b => b.id === 'DSI-25-251');
  if (inRegion('DSI-26') && (t.includes('ARTVİN') || t.includes('ARDANUÇ') || t.includes('KEMALPAŞA'))) return DSI_BRANCHES.find(b => b.id === 'DSI-26-261');

  // Yukarıdaki yer adları geçmiyorsa bölgenin şubelerinin bulunduğu il adını ara.
  const words = new Set(t.split(/[^\p{L}]+/u));
  return DSI_BRANCHES.find(b => inRegion(b.regionId) && words.has(String(b.city || '').toLocaleUpperCase('tr-TR'))) || null;
}

const DSI_WORK_GROUPS = [
  {
    code: 'A/I',
    name: 'A/I — Barajlar ve Göletler (Kil Çekirdekli, Kaya Dolgu, SSB/RCC, Önyüzü Beton Kaplı)',
    defaultN: 1.00
  },
  {
    code: 'A/II',
    name: 'A/II — Tünel ve Yeraltı Yapıları (Derivasyon, İletim Tünelleri - TBM / NATM)',
    defaultN: 1.00
  },
  {
    code: 'A/III',
    name: 'A/III — Sulama, Drenaj, Taşkın Koruma, Dere Islahı ve Borulu Şebekeler (CTP/HDPE/Çelik)',
    defaultN: 1.00
  },
  {
    code: 'A/IV',
    name: 'A/IV — İçmesuyu İsale Hatları, Depolar ve Arıtma Tesisleri',
    defaultN: 1.00
  },
  {
    code: 'A/V',
    name: 'A/V — Hidroelektrik Santraller (HES), Regülatörler ve Pompa İstasyonları',
    defaultN: 1.00
  },
  {
    code: 'B/C/D',
    name: 'B/C/D — Pompa İstasyonu Mekanik-Elektrik / İdari Bina ve Üstyapı Tesisleri',
    defaultN: 1.00
  }
];

const SIGNAL_TYPES = [
  {
    code: 'SITE_FINISHING',
    label: 'Mevcut İşin Tamamlanması / Geçici Kabul Aşaması (Makine ve Ekipman Boşa Çıkıyor)',
    partDelta: +0.22,
    discountShift: +1.35,
    description: 'Firmanın devam eden işi tamamlanma aşamasına gelmiştir. Makine parkını ve teknik personeli atıl bırakmamak için yeni ihaleye katılma ve daha yüksek indirim (tenkisat) yapma eğilimi artar.'
  },
  {
    code: 'NEW_TENDER_WON',
    label: 'Yeni İhale Sözleşmesi İmzalandı (İş ve Teminat Kapasitesi Doluluğu)',
    partDelta: -0.24,
    discountShift: -1.65,
    description: 'Firma yakın tarihte yeni bir yapım işi sözleşmesi imzalamıştır. İş hacmi ve teminat kapasitesi dolduğu için yeni ihalelerde indirim oranı düşer (daha yüksek fiyatlı teklif verir).'
  },
  {
    code: 'REGIONAL_MOBILIZATION',
    label: 'İhale Bölgesinde / Şubesinde Kurulu Şantiye, Konkasör veya Beton Santrali Mevcut',
    partDelta: +0.28,
    discountShift: +1.10,
    description: 'Firmanın ihale bölgesinde veya ilgili DSİ Şube Müdürlüğü sahasında kurulu şantiyesi bulunmaktadır. Şantiye kurulum ve nakliye maliyet avantajı nedeniyle %1,0 - %1,5 oranında daha düşük fiyat teklif edebilir.'
  },
  {
    code: 'CAPITAL_INCREASE',
    label: 'Ticaret Sicil Kaydı: Sermaye Artışı veya Yeni Makine Yatırımı',
    partDelta: +0.15,
    discountShift: +0.55,
    description: 'Firma mali yapısını ve ekipman kapasitesini büyütmüştür; orta ve büyük ölçekli DSİ ihalelerine katılım olasılığı artar.'
  },
  {
    code: 'JV_PARTNERSHIP',
    label: 'İş Ortaklığı (Ortak Girişim) Hazırlığı',
    partDelta: +0.18,
    discountShift: +0.45,
    description: 'İş deneyim belgesi veya mali yeterlilik şartlarını sağlamak üzere başka bir yüklenici ile ortak girişim olarak ihaleye katılma durumu.'
  },
  {
    code: 'FINANCIAL_TIGHTNESS',
    label: 'Mali Kısıt / Teminat Limiti Daralması Durumu',
    partDelta: -0.20,
    discountShift: -1.25,
    description: 'Banka teminat limiti veya nakit akışı kısıtları nedeniyle firmanın yalnızca yüksek kâr marjlı (düşük indirimli) teklif verme eğilimi.'
  }
];

/** Bir firma veya bölge için ortalama/tahmin üretmeden önce aranan en az kayıt sayısı. */
const MIN_RECORDS_FOR_ESTIMATE = 3;

/** Firma durum bilgilerinin (şantiye, sözleşme vb.) hesaba katıldığı süre. */
const SIGNAL_VALID_MONTHS = 12;

const VERIFICATION_LEVELS = {
  VERIFIED_EKAP: { label: 'EKAP / KİK sayfasından', badge: 'badge-verified' },
  VERIFIED_MANUAL: { label: 'Elle girildi', badge: 'badge-blue' },
  SECONDARY_SOURCE: { label: 'İkincil kaynak', badge: 'badge-amber' },
  PENDING_REVIEW: { label: 'İnceleme bekliyor', badge: 'badge-rose' }
};

/** Boş, sıfır veya sayı olmayan tutarı null yapar; "bilinmiyor" ile "0" karışmasın. */
function knownAmount(value) {
  const n = Number(value);
  return value !== null && value !== undefined && value !== '' && Number.isFinite(n) && n > 0 ? n : null;
}

function meanOrNull(values) {
  const known = values.filter(v => v !== null && v !== undefined && Number.isFinite(v));
  return known.length > 0 ? known.reduce((a, b) => a + b, 0) / known.length : null;
}

function sampleStd(values) {
  if (values.length < 2) return null;
  const m = values.reduce((a, b) => a + b, 0) / values.length;
  return Math.sqrt(values.reduce((a, v) => a + (v - m) ** 2, 0) / (values.length - 1));
}

/** İhalenin yaklaşık maliyete göre sınır değer indirimi; ikisinden biri bilinmiyorsa null. */
function tenderSdDiscountPct(tender) {
  const ym = knownAmount(tender.approxCost);
  const sd = knownAmount(tender.reportedBoundaryValue);
  return ym && sd ? ((ym - sd) / ym) * 100 : null;
}

/** Kazananı ve bedeli bilinen ihalenin sözleşme bedeli; bilinmiyorsa null (ilk teklif kazanan sayılmaz). */
function tenderWinnerAmount(tender) {
  if (!tender.winnerCompetitorId) return null;
  const bid = (tender.bids || []).find(b => b.competitorId === tender.winnerCompetitorId);
  return bid ? knownAmount(bid.amount) : null;
}

function tenderWinnerDiscountPct(tender) {
  const ym = knownAmount(tender.approxCost);
  const win = tenderWinnerAmount(tender);
  return ym && win ? ((ym - win) / ym) * 100 : null;
}

/**
 * 1. KİK 4734 YAPIM İŞLERİ SINIR DEĞER (SD) HESAPLAMA MOTORU
 * Kamu İhale Genel Tebliği Madde 45.1.1 formülü:
 * C ve K virgülden sonra 3 basamağa yuvarlanır; SD = (K * T_ort,2) / (C * N)
 *
 * N katsayısı ihalenin idari şartnamesinde yazar. Tam teklif listesi eldeki beş DSİ A-IX
 * ihalesinde N = 1,00'dır ve formül resmî sınır değeri birebir verir.
 */
class KikBoundaryEngine {
  static calculateBoundaryValue(ym, bids, nCoeff = 1.00) {
    if (!ym || ym <= 0 || !Array.isArray(bids) || bids.length === 0) {
      return {
        valid: false,
        error: 'Yaklaşık maliyet (YM > 0) ve en az 1 geçerli teklif gereklidir.'
      };
    }

    let N = Number(nCoeff || 1.00);
    if (N > 0 && N < 0.88) {
      N = Number((1 / N).toFixed(2));
    }

    const cleanBids = bids.map(Number).filter(b => !isNaN(b) && b > 0);
    const lowerLimit = 0.40 * ym;
    const upperLimit = 1.20 * ym;

    const stage1Bids = cleanBids.filter(b => b >= lowerLimit && b <= upperLimit);
    const excludedStage1 = cleanBids.filter(b => b < lowerLimit || b > upperLimit);

    const n = stage1Bids.length;
    if (n === 0) {
      return {
        valid: false,
        error: "Yaklaşık maliyetin %40'ı ile %120'si arasında teklif yok; sınır değer hesaplanamaz."
      };
    }

    const sum1 = stage1Bids.reduce((acc, v) => acc + v, 0);
    const mean1 = sum1 / n;

    let stdDev = 0;
    let stage2Bids = [...stage1Bids];

    if (n >= 2) {
      const varianceSum = stage1Bids.reduce((acc, v) => acc + Math.pow(v - mean1, 2), 0);
      stdDev = Math.sqrt(varianceSum / (n - 1));

      const filtered2 = stage1Bids.filter(b => b >= (mean1 - stdDev - 1e-6) && b <= (mean1 + stdDev + 1e-6));
      if (filtered2.length > 0) {
        stage2Bids = filtered2;
      }
    }

    const sum2 = stage2Bids.reduce((acc, v) => acc + v, 0);
    const mean2 = sum2 / stage2Bids.length;

    const rawC = mean2 / ym;
    const C = Math.round(rawC * 1000) / 1000;

    let rawK;
    if (C < 0.60) {
      rawK = C;
    } else if (C <= 1.00) {
      rawK = (3.2 * C - (C * C) - 0.6) / (C + 1);
    } else {
      rawK = ((C * C) - 0.8 * C + 1.4) / (C + 1);
    }
    const K = Math.round(rawK * 1000) / 1000;

    const boundaryValue = (K * mean2) / (C * N);
    const boundaryDiscountPct = ((ym - boundaryValue) / ym) * 100;

    return {
      valid: true,
      ym,
      nCoeff: N,
      lowerLimit,
      upperLimit,
      totalBidCount: cleanBids.length,
      stage1Bids,
      excludedStage1,
      stage1Count: n,
      mean1,
      stdDev,
      stage2Bids,
      stage2Count: stage2Bids.length,
      mean2,
      C,
      K,
      boundaryValue,
      boundaryDiscountPct
    };
  }

  /**
   * Kayıtlı sınır değeri, elde tam teklif listesi varsa formülle yeniden hesaplayıp karşılaştırır.
   * status: MATCH | MISMATCH | NOT_CHECKABLE
   */
  static verifyTenderMath(tender) {
    const ym = knownAmount(tender.approxCost);
    const sd = knownAmount(tender.reportedBoundaryValue);
    const fullList = Array.isArray(tender.allBidAmounts) && tender.allBidAmounts.length > 0
      ? tender.allBidAmounts
      : (tender.bidListComplete ? (tender.bids || []).filter(b => b.isValid !== false).map(b => Number(b.amount)) : null);

    const notCheckable = message => ({ status: 'NOT_CHECKABLE', calculatedSD: null, reportedSD: sd, details: null, message });
    if (!sd) return notCheckable('Sınır değer bilinmiyor.');
    if (!ym) return notCheckable('Yaklaşık maliyet bilinmediği için hesap sınanamadı.');
    if (!fullList) return notCheckable('Tekliflerin tamamı kayıtlı olmadığı için hesap sınanamadı.');

    const calc = this.calculateBoundaryValue(ym, fullList, Number(tender.nCoeff || 1.00));
    if (!calc.valid) return notCheckable(calc.error);

    const diffTL = Math.abs(calc.boundaryValue - sd);
    const deviationPct = (diffTL / sd) * 100;
    const match = deviationPct <= 0.01;
    return {
      status: match ? 'MATCH' : 'MISMATCH',
      calculatedSD: calc.boundaryValue,
      reportedSD: sd,
      diffTL,
      deviationPct,
      details: calc,
      message: match
        ? `${fullList.length} teklifle hesaplanan sınır değer kayıtlı değerle aynı (N=${calc.nCoeff.toFixed(2)}, fark ${diffTL.toFixed(2)} TL).`
        : `Hesaplanan sınır değer ${Math.round(calc.boundaryValue).toLocaleString('tr-TR')} TL; kayıtlı değerle arasında %${deviationPct.toFixed(2)} fark var.`
    };
  }
}

/**
 * 2. FİRMA TEKLİF GEÇMİŞİ ANALİZİ
 * Yalnızca kayıtlı tekliflerden hesap yapar. Dayanağı olmayan değer null döner.
 */
class CompetitorPredictionEngine {
  static analyzeCompetitor(competitor, tenders, targetTender = null) {
    const now = new Date();
    const lambda = 0.045;
    const history = [];

    for (const t of tenders || []) {
      if (t.verificationStatus === 'PENDING_REVIEW') continue;
      const bidObj = (t.bids || []).find(b => b.competitorId === competitor.id);
      const participated = bidObj || t.winnerCompetitorId === competitor.id ||
        (t.participantIds || []).includes(competitor.id);
      if (!participated) continue;

      const ym = knownAmount(t.approxCost);
      const sd = knownAmount(t.reportedBoundaryValue);
      const bidAmount = bidObj ? knownAmount(bidObj.amount) : null;

      const branchMeta = t.subeId
        ? (DSI_BRANCHES.find(b => b.id === t.subeId) || inferDsiBranch(t.regionId, t.title))
        : inferDsiBranch(t.regionId, t.title);
      const tSubeId = branchMeta ? branchMeta.id : (t.subeId || '');

      const monthsAgo = Math.max(0, (now - new Date(t.date)) / (1000 * 60 * 60 * 24 * 30.4375)) || 0;
      const groupBonus = (targetTender && targetTender.workGroup === t.workGroup) ? 1.35 : 1.0;
      const regionBonus = (targetTender && targetTender.regionId === t.regionId) ? 1.25 : 1.0;

      history.push({
        tenderId: t.id,
        ikn: t.ikn,
        title: t.title,
        date: t.date,
        regionId: t.regionId,
        subeId: tSubeId,
        subeName: t.subeName || (branchMeta ? branchMeta.name : ''),
        workGroup: t.workGroup,
        ym,
        bidAmount,
        sd,
        discountPct: ym && bidAmount ? ((ym - bidAmount) / ym) * 100 : null,
        relToSdPct: sd && bidAmount ? ((bidAmount - sd) / sd) * 100 : null,
        isWinner: t.winnerCompetitorId === competitor.id,
        belowSD: Boolean(sd && bidAmount && bidAmount < sd),
        monthsAgo,
        weight: Math.exp(-lambda * monthsAgo) * groupBonus * regionBonus
      });
    }

    const priced = history.filter(h => h.discountPct !== null);
    const withSd = history.filter(h => h.relToSdPct !== null);
    const isSufficient = priced.length >= MIN_RECORDS_FOR_ESTIMATE;

    const activeSignals = (competitor.signals || []).filter(s => {
      if (s.verified === false) return false;
      const age = (now - new Date(s.date)) / (1000 * 60 * 60 * 24 * 30.4375);
      return !(age > SIGNAL_VALID_MONTHS);
    });
    let signalDiscountShift = 0;
    for (const sig of activeSignals) {
      const meta = SIGNAL_TYPES.find(st => st.code === sig.type);
      if (!meta) continue;
      if (sig.type === 'REGIONAL_MOBILIZATION' && targetTender && sig.regionId && sig.regionId !== targetTender.regionId) continue;
      signalDiscountShift += Number(sig.customDiscountShift ?? meta.discountShift);
    }

    let expectedDiscountPct = null;
    let expectedDiscountStd = null;
    if (isSufficient) {
      const weightSum = priced.reduce((acc, h) => acc + h.weight, 0);
      expectedDiscountPct = priced.reduce((acc, h) => acc + h.discountPct * h.weight, 0) / weightSum + signalDiscountShift;
      expectedDiscountStd = Math.max(0.5, sampleStd(priced.map(h => h.discountPct)));
    }

    const relToSdMeanPct = meanOrNull(withSd.map(h => h.relToSdPct));
    let archetype = 'Veri yetersiz';
    let archetypeCode = 'INSUFFICIENT';
    if (withSd.length >= MIN_RECORDS_FOR_ESTIMATE) {
      if (relToSdMeanPct < 0) {
        archetype = 'Sınır değerin altında teklif verme eğiliminde';
        archetypeCode = 'AGGRESSIVE';
      } else if (relToSdMeanPct <= 2.8) {
        archetype = 'Sınır değere yakın teklif veriyor';
        archetypeCode = 'BOUNDARY_HUNTER';
      } else if (relToSdMeanPct > 15) {
        archetype = 'Yüksek fiyat verme eğiliminde';
        archetypeCode = 'CONSERVATIVE';
      } else {
        archetype = 'Ortalama indirim veriyor';
        archetypeCode = 'BALANCED';
      }
    }

    const summarize = rows => ({
      tenderCount: rows.length,
      winCount: rows.filter(h => h.isWinner).length,
      avgDiscountPct: meanOrNull(rows.map(h => h.discountPct)),
      avgRelToSdPct: meanOrNull(rows.map(h => h.relToSdPct)),
      wonVolumeTL: rows.filter(h => h.isWinner).reduce((s, h) => s + (h.bidAmount || 0), 0),
      totalBidVolumeTL: rows.reduce((s, h) => s + (h.bidAmount || 0), 0),
      tenders: rows
    });
    const byActivity = (a, b) => (b.winCount - a.winCount) || (b.tenderCount - a.tenderCount);

    const regionIds = Array.from(new Set([
      ...(competitor.primaryRegions || []),
      ...history.map(h => h.regionId)
    ].filter(Boolean)));
    const regionalBreakdown = regionIds.map(regId => {
      const regMeta = DSI_REGIONS.find(r => r.id === regId);
      const s = summarize(history.filter(h => h.regionId === regId));
      return {
        regionId: regId,
        regionName: regMeta ? regMeta.name : regId,
        city: regMeta ? regMeta.city : '',
        ...s,
        signals: activeSignals.filter(x => x.regionId === regId),
        dominanceStatus: s.winCount > 0
          ? 'Bölgede ihale kazandı'
          : (s.tenderCount > 0 ? 'Bölgede ihaleye katıldı' : 'Kayıtlı ihalesi yok')
      };
    }).sort(byActivity);

    const branchIds = Array.from(new Set([
      ...(competitor.primaryBranches || []),
      ...history.map(h => h.subeId)
    ].filter(Boolean)));
    const branchBreakdown = branchIds.map(sId => {
      const bMeta = DSI_BRANCHES.find(b => b.id === sId);
      const s = summarize(history.filter(h => h.subeId === sId));
      return {
        subeId: sId,
        subeCode: bMeta ? bMeta.code : sId,
        subeName: bMeta ? bMeta.name : sId,
        regionId: bMeta ? bMeta.regionId : '',
        city: bMeta ? bMeta.city : '',
        ...s,
        branchStatus: s.winCount > 0
          ? 'Şubede ihale kazandı'
          : (s.tenderCount > 0 ? 'Şubede ihaleye katıldı' : 'Kayıtlı ihalesi yok')
      };
    }).sort(byActivity);

    const targetRegionCount = targetTender ? history.filter(h => h.regionId === targetTender.regionId).length : 0;
    const targetBranchCount = targetTender && targetTender.subeId && targetTender.subeId !== 'ALL'
      ? history.filter(h => h.subeId === targetTender.subeId).length
      : 0;
    const winCount = history.filter(h => h.isWinner).length;

    return {
      competitorId: competitor.id,
      competitorName: competitor.name,
      shortName: competitor.shortName || competitor.name,
      taxId: competitor.taxId || null,
      hqCity: competitor.hqCity || null,
      workGroups: competitor.workGroups || [],
      primaryRegions: competitor.primaryRegions || [],
      primaryBranches: branchIds,
      allActiveRegions: regionIds,
      allActiveBranches: branchIds,
      regionalBreakdown,
      branchBreakdown,
      targetRegionCount,
      targetBranchCount,
      hasTargetRegionExperience: targetRegionCount > 0,
      hasTargetBranchExperience: targetBranchCount > 0,
      isSufficient,
      verifiedTenderCount: history.length,
      pricedTenderCount: priced.length,
      sdTenderCount: withSd.length,
      winCount,
      winRatePct: history.length > 0 ? (winCount / history.length) * 100 : 0,
      belowSdCount: history.filter(h => h.belowSD).length,
      historicalMeanDiscountPct: meanOrNull(priced.map(h => h.discountPct)),
      historicalStdDiscountPct: sampleStd(priced.map(h => h.discountPct)),
      relToSdMeanPct,
      signalDiscountShift,
      expectedDiscountPct,
      expectedDiscountStd,
      archetype,
      archetypeCode,
      activeSignals,
      history: history.sort((a, b) => new Date(b.date) - new Date(a.date))
    };
  }
}

/**
 * 2.B. DSİ BÖLGE VE ŞUBE MÜDÜRLÜKLERİNE GÖRE ÖZET
 * Ortalamalar yalnızca ilgili tutarları bilinen ihalelerden alınır; kaç ihaleye dayandığı da döner.
 */
class RegionalAnalysisEngine {
  static summarizeTenders(tenders) {
    const sdDiscounts = tenders.map(tenderSdDiscountPct).filter(v => v !== null);
    const winDiscounts = tenders.map(tenderWinnerDiscountPct).filter(v => v !== null);
    return {
      tenderCount: tenders.length,
      tenders,
      totalApproxCostTL: tenders.reduce((s, t) => s + (knownAmount(t.approxCost) || 0), 0),
      avgSdDiscountPct: meanOrNull(sdDiscounts),
      sdSampleCount: sdDiscounts.length,
      avgWinnerDiscountPct: meanOrNull(winDiscounts),
      winnerSampleCount: winDiscounts.length,
      // Bölgede gerçekleşmiş sınır değer aralığı; öneri değil, gözlem.
      observedSdBand: sdDiscounts.length >= MIN_RECORDS_FOR_ESTIMATE
        ? [Math.min(...sdDiscounts), Math.max(...sdDiscounts)]
        : null
    };
  }

  static analyzeAllRegions(competitors, tenders) {
    const usable = (tenders || []).filter(t => t.verificationStatus !== 'PENDING_REVIEW');
    const allProfiles = (competitors || []).map(c => CompetitorPredictionEngine.analyzeCompetitor(c, usable));
    const byActivity = (a, b) => (b.winCount - a.winCount) || (b.tenderCount - a.tenderCount) || (b.wonVolumeTL - a.wonVolumeTL);

    const regionReports = DSI_REGIONS.map(reg => {
      const regTenders = usable.filter(t => t.regionId === reg.id);
      const summary = this.summarizeTenders(regTenders);

      const activeCompetitors = allProfiles
        .map(prof => ({ prof, rb: prof.regionalBreakdown.find(r => r.regionId === reg.id) }))
        .filter(x => x.rb)
        .sort((a, b) => byActivity(a.rb, b.rb))
        .map(({ prof, rb }) => ({
          competitorId: prof.competitorId,
          competitorName: prof.competitorName,
          shortName: prof.shortName,
          hqCity: prof.hqCity,
          workGroups: prof.workGroups,
          archetype: prof.archetype,
          archetypeCode: prof.archetypeCode,
          regionTenderCount: rb.tenderCount,
          regionWinCount: rb.winCount,
          regionAvgDiscountPct: rb.avgDiscountPct,
          regionAvgRelToSdPct: rb.avgRelToSdPct,
          regionWonVolumeTL: rb.wonVolumeTL,
          regionTotalBidVolumeTL: rb.totalBidVolumeTL,
          dominanceStatus: rb.dominanceStatus,
          regionTenders: rb.tenders,
          regionSignals: rb.signals,
          regionBranches: prof.branchBreakdown.filter(b => b.regionId === reg.id)
        }));

      const branchReports = DSI_BRANCHES.filter(b => b.regionId === reg.id).map(bDef => {
        const bTenders = regTenders.filter(t => (t.subeId || inferDsiBranch(t.regionId, t.title)?.id) === bDef.id);
        const bCompetitors = allProfiles
          .map(prof => ({ prof, bb: prof.branchBreakdown.find(x => x.subeId === bDef.id) }))
          .filter(x => x.bb)
          .sort((a, b) => byActivity(a.bb, b.bb))
          .map(({ prof, bb }) => ({
            competitorId: prof.competitorId,
            competitorName: prof.competitorName,
            shortName: prof.shortName,
            hqCity: prof.hqCity,
            workGroups: prof.workGroups,
            tenderCount: bb.tenderCount,
            winCount: bb.winCount,
            avgDiscountPct: bb.avgDiscountPct,
            wonVolumeTL: bb.wonVolumeTL,
            totalBidVolumeTL: bb.totalBidVolumeTL,
            branchStatus: bb.branchStatus
          }));
        return {
          subeId: bDef.id,
          subeCode: bDef.code,
          subeName: bDef.name,
          regionId: reg.id,
          city: bDef.city,
          ...this.summarizeTenders(bTenders),
          competitorCount: bCompetitors.length,
          competitors: bCompetitors,
          isActive: bTenders.length > 0 || bCompetitors.length > 0
        };
      });

      return {
        regionId: reg.id,
        regionName: reg.name,
        city: reg.city,
        ...summary,
        competitorCount: activeCompetitors.length,
        competitors: activeCompetitors,
        branchReports,
        activeBranchCount: branchReports.filter(b => b.isActive).length,
        summaryText: this.buildSummaryText(reg, summary, activeCompetitors),
        isActive: regTenders.length > 0 || activeCompetitors.length > 0
      };
    });

    const byVolume = (a, b) => (b.tenderCount - a.tenderCount) || (b.totalApproxCostTL - a.totalApproxCostTL);
    const activeRegions = regionReports.filter(r => r.isActive).sort(byVolume);
    const allBranches = regionReports.flatMap(r => r.branchReports);
    const activeBranches = allBranches.filter(b => b.isActive).sort(byVolume);
    const multiRegionCompetitors = allProfiles.filter(p => p.regionalBreakdown.filter(r => r.tenderCount > 0).length >= 2);

    const ranked = activeRegions
      .filter(r => r.winnerSampleCount >= MIN_RECORDS_FOR_ESTIMATE)
      .sort((a, b) => b.avgWinnerDiscountPct - a.avgWinnerDiscountPct);

    return {
      allRegions: regionReports,
      activeRegions,
      activeRegionCount: activeRegions.length,
      allBranches,
      activeBranches,
      activeBranchCount: activeBranches.length,
      multiRegionCompetitorCount: multiRegionCompetitors.length,
      multiRegionCompetitors,
      highestDiscountRegion: ranked[0] || null,
      lowestDiscountRegion: ranked.length > 1 ? ranked[ranked.length - 1] : null
    };
  }

  static buildSummaryText(reg, s, activeCompetitors) {
    if (s.tenderCount === 0) return `${reg.name} için kayıtlı ihale yok.`;
    const parts = [`${reg.name} için ${s.tenderCount} ihale kayıtlı.`];
    parts.push(s.winnerSampleCount > 0
      ? `Kazanan teklifler yaklaşık maliyetin ortalama %${s.avgWinnerDiscountPct.toFixed(2)} altında (${s.winnerSampleCount} ihale).`
      : 'Kazanan teklif tutarı bilinen ihale yok.');
    parts.push(s.sdSampleCount > 0
      ? `Sınır değeri bilinen ${s.sdSampleCount} ihalede sınır değer ortalama %${s.avgSdDiscountPct.toFixed(2)} indirimde oluşmuş.`
      : 'Sınır değeri bilinen ihale yok.');
    const names = activeCompetitors.filter(c => c.regionTenderCount > 0).slice(0, 6).map(c => c.shortName);
    if (names.length > 0) parts.push(`Kaydı olan firmalar: ${names.join(', ')}.`);
    return parts.join(' ');
  }
}

/**
 * 3. SİMÜLASYON
 * Teklif dağılımı, tam teklif listesi bilinen gerçek ihalelerden çıkarılır (allBidAmounts).
 * Kendi geçmişi yeterli olan ve ihaleye katılacağı işaretlenen firmalar kendi ortalamasıyla,
 * diğer bütün teklifler bu genel dağılımla üretilir.
 */
class BidMarketModel {
  static fromTenders(tenders) {
    const lists = [];
    for (const t of tenders || []) {
      const ym = knownAmount(t.approxCost);
      if (!ym || !Array.isArray(t.allBidAmounts)) continue;
      const discounts = t.allBidAmounts
        .filter(b => b >= 0.40 * ym && b <= 1.20 * ym)
        .map(b => ((ym - b) / ym) * 100);
      if (discounts.length < 2) continue;
      lists.push({ mean: meanOrNull(discounts), std: sampleStd(discounts), bidCount: t.allBidAmounts.length });
    }
    if (lists.length < MIN_RECORDS_FOR_ESTIMATE) return null;
    const counts = lists.map(l => l.bidCount);
    return {
      tenderCount: lists.length,
      bidCount: counts.reduce((a, b) => a + b, 0),
      meanDiscountPct: meanOrNull(lists.map(l => l.mean)),
      betweenTenderStd: sampleStd(lists.map(l => l.mean)),
      withinTenderStd: Math.sqrt(meanOrNull(lists.map(l => l.std ** 2))),
      minBidCount: Math.min(...counts),
      maxBidCount: Math.max(...counts)
    };
  }
}

class MonteCarloTenderSimulator {
  static randomNormal(mean = 0, std = 1) {
    let u = 0, v = 0;
    while (u === 0) u = Math.random();
    while (v === 0) v = Math.random();
    const z = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
    return mean + z * std;
  }

  /**
   * config: estimatedYM, ymUncertaintyPct, nCoeff, expectedBidCount,
   * iterations, marketModel, namedCompetitors (katılacağı işaretlenen firma profilleri)
   */
  static runSimulation(config) {
    const market = config.marketModel;
    const baseYM = Number(config.estimatedYM);
    if (!market) return { valid: false, error: 'Simülasyon için tam teklif listesi bilinen en az 3 ihale gerekir.' };
    if (!(baseYM > 0)) return { valid: false, error: 'Yaklaşık maliyet giriniz.' };

    const ymSpread = Number(config.ymUncertaintyPct ?? 3.0) / 100;
    const nCoeff = Number(config.nCoeff || 1.00);
    const iterations = Math.min(25000, Math.max(1000, Number(config.iterations || 10000)));
    const named = config.namedCompetitors || [];
    // Bizim teklifimiz de listeye girer; rakip sayısı toplamdan bir eksiktir.
    const rivalCount = Math.max(named.length, Math.max(2, Math.round(Number(config.expectedBidCount || 20))) - 1);

    const candidates = [];
    for (let d = 0; d <= 50.0001; d += 0.5) {
      candidates.push({ discountPct: d, bidAmount: baseYM * (1 - d / 100), winCount: 0, belowSdCount: 0 });
    }

    const sdSamples = [];
    const namedStats = named.map(() => ({ wins: 0, bids: [] }));

    for (let iter = 0; iter < iterations; iter++) {
      const actualYM = ymSpread > 0
        ? baseYM * Math.max(1 - ymSpread * 1.5, Math.min(1 + ymSpread * 1.5, this.randomNormal(1.0, ymSpread / 1.645)))
        : baseYM;
      const tenderMean = this.randomNormal(market.meanDiscountPct, market.betweenTenderStd);

      const rivals = [];
      for (let i = 0; i < rivalCount; i++) {
        const own = i < named.length && named[i].isSufficient ? named[i] : null;
        const d = own
          ? this.randomNormal(own.expectedDiscountPct, own.expectedDiscountStd)
          : this.randomNormal(tenderMean, market.withinTenderStd);
        const amount = actualYM * (1 - Math.min(d, 90) / 100);
        rivals.push(amount);
        if (i < named.length) namedStats[i].bids.push(amount);
      }

      // Sınır değer bizim teklifimize de bağlı; tek tek hesaplamak yerine rakiplerin ortalamasında bir teklif varsayılır.
      const avgRival = rivals.reduce((a, b) => a + b, 0) / rivals.length;
      const sdCalc = KikBoundaryEngine.calculateBoundaryValue(actualYM, [...rivals, avgRival], nCoeff);
      if (!sdCalc.valid) continue;
      const sd = sdCalc.boundaryValue;
      sdSamples.push(sd);

      // Sınır değerin altındaki teklifler elenmiş sayılır. Açıklama istenen ihalelerde açıklamanın
      // kabul edilme olasılığına dair veri yok; arayüz bunu ayrıca belirtir.
      let best = Infinity;
      let bestIdx = -1;
      rivals.forEach((b, i) => {
        if (b >= sd && b < best) { best = b; bestIdx = i; }
      });
      if (bestIdx >= 0 && bestIdx < named.length) namedStats[bestIdx].wins++;

      for (const c of candidates) {
        if (c.bidAmount < sd) c.belowSdCount++;
        else if (c.bidAmount < best) c.winCount++;
      }
    }

    const n = sdSamples.length;
    if (n === 0) return { valid: false, error: 'Bu girdilerle sınır değer hesaplanamadı.' };
    sdSamples.sort((a, b) => a - b);
    const pct = (arr, p) => arr[Math.min(arr.length - 1, Math.max(0, Math.floor(p * arr.length)))];
    const disc = amount => ((baseYM - amount) / baseYM) * 100;

    const strategyCurve = candidates.map(c => ({
      discountPct: c.discountPct,
      bidAmount: c.bidAmount,
      winProbPct: (c.winCount / n) * 100,
      belowSdRiskPct: (c.belowSdCount / n) * 100
    }));

    const optimal = strategyCurve.reduce((a, b) => (b.winProbPct > a.winProbPct ? b : a));
    // Temkinli: sınır değerin altında kalma riski en fazla %5 olan en yüksek kazanma olasılığı.
    const lowRisk = strategyCurve.filter(s => s.belowSdRiskPct <= 5);
    const safe = (lowRisk.length > 0 ? lowRisk : [strategyCurve[0]]).reduce((a, b) => (b.winProbPct > a.winProbPct ? b : a));
    // Riskli: en iyi noktanın 2 puan üstü indirim.
    const aggressive = strategyCurve.find(s => s.discountPct >= optimal.discountPct + 2) || strategyCurve[strategyCurve.length - 1];

    const mean = sdSamples.reduce((a, b) => a + b, 0) / n;
    return {
      valid: true,
      iterations: n,
      baseYM,
      nCoeff,
      market,
      rivalCount,
      boundaryStats: {
        mean,
        meanDiscountPct: disc(mean),
        p15: pct(sdSamples, 0.15),
        p85: pct(sdSamples, 0.85),
        p15DiscountPct: disc(pct(sdSamples, 0.85)),
        p85DiscountPct: disc(pct(sdSamples, 0.15))
      },
      recommendations: { safe, optimal, aggressive },
      strategyCurve,
      namedResults: named.map((p, i) => {
        const bids = namedStats[i].bids.sort((a, b) => a - b);
        return {
          ...p,
          simulatedWinProbPct: (namedStats[i].wins / n) * 100,
          simulatedMeanBid: meanOrNull(bids),
          simulatedMeanDiscountPct: disc(meanOrNull(bids)),
          simulatedBidRange: [pct(bids, 0.15), pct(bids, 0.85)]
        };
      }).sort((a, b) => b.simulatedWinProbPct - a.simulatedWinProbPct)
    };
  }
}

/**
 * 4. AKILLI EKAP SONUÇ İLANI / İHALE TUTANAĞI METİN AYRIŞTIRICI (SMART PARSER)
 */
class EkapSmartParser {
  static parseTurkishNumber(str) {
    if (!str) return null;
    let cleaned = String(str).replace(/TL|TRY|₺|\s/gi, '').trim();
    if (cleaned.includes('.') && cleaned.includes(',')) {
      if (cleaned.lastIndexOf(',') > cleaned.lastIndexOf('.')) {
        cleaned = cleaned.replace(/\./g, '').replace(',', '.');
      } else {
        cleaned = cleaned.replace(/,/g, '');
      }
    } else if (cleaned.includes(',')) {
      const parts = cleaned.split(',');
      if (parts[parts.length - 1].length <= 2) {
        cleaned = cleaned.replace(',', '.');
      } else {
        cleaned = cleaned.replace(/,/g, '');
      }
    } else if (cleaned.includes('.')) {
      const parts = cleaned.split('.');
      if (parts.length > 2 || (parts.length === 2 && parts[1].length === 3)) {
        cleaned = cleaned.replace(/\./g, '');
      }
    }
    const val = parseFloat(cleaned);
    return isNaN(val) ? null : val;
  }

  static parseText(rawText) {
    const result = {
      ikn: '',
      title: '',
      regionId: '',
      subeId: '',
      workGroup: 'A/III',
      date: new Date().toISOString().slice(0, 10),
      approxCost: 0,
      nCoeff: null,
      reportedBoundaryValue: 0,
      bids: []
    };

    if (!rawText || !rawText.trim()) return result;

    const iknMatch = rawText.match(/(20\d{2}\s*\/\s*\d{4,8})/);
    if (iknMatch) {
      result.ikn = iknMatch[1].replace(/\s+/g, '');
    }

    const ymMatch = rawText.match(/(?:Yaklaşık\s*Maliyet[i]?|YM)\s*[:=\-]?\s*([\d\.,]+)\s*(?:TL|₺)?/i);
    if (ymMatch) {
      const val = this.parseTurkishNumber(ymMatch[1]);
      if (val && val > 1000) result.approxCost = val;
    }

    const sdMatch = rawText.match(/(?:Sınır\s*Değer[i]?|SD)\s*[:=\-]?\s*([\d\.,]+)\s*(?:TL|₺)?/i);
    if (sdMatch) {
      const val = this.parseTurkishNumber(sdMatch[1]);
      if (val && val > 1000) result.reportedBoundaryValue = val;
    }

    const nMatch = rawText.match(/(?:Sınır\s*Değer\s*Katsayısı|N\s*Katsayısı|\bN\b)\s*[:=\-]?\s*(1[\.,]\d{1,2})/i);
    if (nMatch) {
      const nVal = parseFloat(nMatch[1].replace(',', '.'));
      if (nVal >= 0.90 && nVal <= 1.30) result.nCoeff = nVal;
    }

    const titleMatch = rawText.match(/(?:İhalenin\s*Adı|İşin\s*Adı|Konusu)\s*[:=\-]\s*(.+)/i);
    if (titleMatch) {
      result.title = titleMatch[1].trim();
    }

    const regionMatch = rawText.match(/DSİ\s*(\d{1,2})\.\s*Bölge/i);
    if (regionMatch) {
      const num = String(regionMatch[1]).padStart(2, '0');
      const found = DSI_REGIONS.find(r => r.id === `DSI-${num}`);
      if (found) result.regionId = found.id;
    }

    const inferredBranch = result.regionId ? inferDsiBranch(result.regionId, rawText) : null;
    if (inferredBranch) {
      result.subeId = inferredBranch.id;
      result.regionId = inferredBranch.regionId;
    }

    if (/baraj|gölet|kil çekirdek|ssb|rcc/i.test(rawText)) result.workGroup = 'A/I';
    else if (/tünel|derivasyon|natm|tbm/i.test(rawText)) result.workGroup = 'A/II';
    else if (/içmesuyu|isale|arıtma/i.test(rawText)) result.workGroup = 'A/IV';
    else if (/hes|hidroelektrik|pompa istasyonu/i.test(rawText)) result.workGroup = 'A/V';
    else result.workGroup = 'A/III';

    const lines = rawText.split(/\r?\n/);
    for (const line of lines) {
      if (/Yaklaşık\s*Maliyet|Sınır\s*Değer|İhale\s*Kayıt/i.test(line)) continue;
      const bidLineMatch = line.match(/^(?:\d+[\.\)\-\s]+)?([A-Za-zÇĞİÖŞÜçğıöşü0-9\s\.\-&\/]+?)\s*[:;\-\t\|]+\s*([\d\.,]{7,})\s*(?:TL|₺)?/i);
      if (bidLineMatch) {
        const compName = bidLineMatch[1].trim();
        const bidVal = this.parseTurkishNumber(bidLineMatch[2]);
        if (compName.length >= 3 && bidVal && bidVal > 100000) {
          result.bids.push({
            competitorName: compName,
            amount: bidVal
          });
        }
      }
    }

    return result;
  }
}

const OFFICIAL_SOURCE_TYPES = [
  {
    code: 'KIK_KURUL_KARARI',
    label: 'Kamu İhale Kurulu (KİK) Resmi Uyuşmazlık Kararı (kik.gov.tr)',
    domain: 'https://www.kik.gov.tr',
    placeholder: 'Örn: KİK Karar No: 2024/UY.II-553 (İKN: 2023/1241906)'
  },
  {
    code: 'EKAP_SONUC_ILANI',
    label: 'EKAP Resmi İhale Sonuç İlanı / Tutanak Kaydı (ekap.kik.gov.tr)',
    domain: 'https://ekap.kik.gov.tr',
    placeholder: 'Örn: EKAP Resmi Sonuç İlanı İKN: 2025/489470'
  },
  {
    code: 'DSI_KOMISYON_TUTANAGI',
    label: 'T.C. DSİ Genel / Bölge / Şube Müdürlüğü Resmi İhale Komisyon Tutanağı (dsi.gov.tr)',
    domain: 'https://www.dsi.gov.tr',
    placeholder: 'Örn: DSİ 11. Şube (Bursa) İhale Komisyonu Kararı İKN: 2024/1548525'
  },
  {
    code: 'DSI_WEB_SEARCH',
    label: 'DSİ Bölge Sayfası + İnternet / EKAP Yüklenici Doğrulaması (bolgeXX.dsi.gov.tr)',
    domain: 'https://dsi.gov.tr',
    placeholder: 'Örn: bolge25.dsi.gov.tr/Duyuru/Detay/19209 & İKN: 2024/138617'
  },
  {
    code: 'TICARET_SICIL_GAZETESI',
    label: 'Türkiye Ticaret Sicili Gazetesi Resmi İlanı (ticaretsicil.gov.tr)',
    domain: 'https://www.ticaretsicil.gov.tr',
    placeholder: 'Örn: TTSG Resmi Sicil / MERSİS İlan No'
  },
  {
    code: 'RESMI_ILAN_PORTALI',
    label: 'Basın İlan Kurumu Resmi İlan Portalı (ilan.gov.tr) / T.C. Resmi Gazete',
    domain: 'https://www.ilan.gov.tr',
    placeholder: 'Örn: BİK Resmi İhale İlan No / Resmi Gazete Tarih-Sayı'
  },
  {
    code: 'IKINCIL_KAYNAK',
    label: 'İkincil kaynak: ihale bülteni, haber sitesi, internet araması (resmî değil)',
    domain: '',
    placeholder: 'Örn: Taahhüt Haber bülteni, 06.02.2025, sayfa 42'
  }
];

/**
 * 5. PROGRAMLA GELEN VERİTABANI
 * data/verified_db.json dosyasının birebir kopyasıdır; sunucuya ulaşılamadığında kullanılır.
 * Her ihalenin nereden alındığı verificationStatus ve verificationSource alanlarında yazar.
 * Kaynağı bulunamayan tutarlar null'dır.
 */
function createInitialVerifiedDatabase() {
  return {
  "metadata": {
    "appName": "DSİ Yapım İhaleleri Teklif Analiz ve Sınır Değer Hesaplama Sistemi",
    "version": "2.7.0",
    "includeSecondarySources": true,
    "lastUpdated": "2026-12-30T00:00:00.000Z",
    "lastOfficialSync": null
  },
  "competitors": [
    {
      "id": "COMP-01",
      "name": "Mete Altyapı İnşaat Ticaret A.Ş. (& Güven Karaman İş Ortaklığı)",
      "shortName": "Mete Altyapı İnşaat A.Ş.",
      "hqCity": null,
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-01",
        "DSI-20",
        "DSI-12"
      ],
      "officialSourceType": "KIK_KURUL_KARARI",
      "verificationSource": "İhale kayıtları: 2024/1548525 (EKAP), 2023/1580956 (ikincil kaynak), 2023/1099327 (ikincil kaynak), 2023/716691 (ikincil kaynak)",
      "signals": [],
      "primaryBranches": [
        "DSI-01-11",
        "DSI-20-201",
        "DSI-01-12",
        "DSI-12-122"
      ],
      "website": "https://www.metealtyapi.com.tr",
      "websiteOwner": "Mete Altyapı İnşaat Ticaret A.Ş.",
      "partnerWebsites": [
        {
          "name": "Mete Altyapı İnşaat Ticaret A.Ş.",
          "url": "https://www.metealtyapi.com.tr"
        }
      ]
    },
    {
      "id": "COMP-02",
      "name": "Ilgazlar İnşaat Tic. ve San. A.Ş. & SMH Grup Madencilik İnş. San. Tic. Ltd. Şti.",
      "shortName": "Ilgazlar İnşaat & SMH Grup",
      "hqCity": null,
      "workGroups": [
        "A/III",
        "A/I"
      ],
      "primaryRegions": [
        "DSI-20",
        "DSI-11"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2023/1580956 (ikincil kaynak), 2023/1241906 (ikincil kaynak)",
      "signals": [],
      "primaryBranches": [
        "DSI-20-201",
        "DSI-11-112"
      ],
      "discoveredFromDsi": true,
      "dsiRegionId": "DSI-06",
      "dsiSubeId": "DSI-06-62",
      "dsiSubeName": "DSİ 62. Şube Müdürlüğü (Mersin)",
      "dsiProjectTitle": "Mersin Sorgun Barajı Sulaması İkmali İnşaatı",
      "dsiSourceUrl": "https://bolge06.dsi.gov.tr/Haber/Detay/18574",
      "webSearchSource": "https://ekap.kik.gov.tr/EKAP/Ortak/IhaleArama/index.html",
      "relatedIkn": "2024/256093",
      "contractAmountTL": 2633000000,
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-03",
      "name": "Erkilet İnşaat A.Ş. & Baran Yapı İnşaat Metal Nak. Mad. San. Tic. A.Ş.",
      "shortName": "Erkilet İnşaat & Baran Yapı",
      "hqCity": null,
      "workGroups": [
        "A/I"
      ],
      "primaryRegions": [
        "DSI-11",
        "DSI-08"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2023/1241906 (ikincil kaynak), 2023/620107 (ikincil kaynak)",
      "signals": [],
      "primaryBranches": [
        "DSI-11-112",
        "DSI-08-81"
      ],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-04",
      "name": "Öntürkler İnşaat Turizm Tarım Taşımacılık San. ve Tic. Ltd. Şti.",
      "shortName": "Öntürkler İnşaat Ltd. Şti.",
      "hqCity": "Samsun",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-07"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2023/1471844 (ikincil kaynak)",
      "signals": [],
      "primaryBranches": [
        "DSI-07-71"
      ],
      "website": "http://www.onturklerinsaat.com.tr",
      "websiteOwner": "Öntürkler İnşaat Ltd. Şti.",
      "partnerWebsites": [
        {
          "name": "Öntürkler İnşaat Ltd. Şti.",
          "url": "http://www.onturklerinsaat.com.tr"
        }
      ]
    },
    {
      "id": "COMP-05",
      "name": "Sistem Elektromekanik Tesisler San. ve Tic. A.Ş. & Körfez Haritacılık Planlama Ltd. Şti.",
      "shortName": "Sistem Elektromekanik & Körfez İş Ort.",
      "hqCity": null,
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-25",
        "DSI-19"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2023/1273876 (ikincil kaynak), 2023/1382347 (ikincil kaynak)",
      "signals": [],
      "primaryBranches": [
        "DSI-25-251",
        "DSI-19-191"
      ],
      "website": "https://www.sistemel.com",
      "websiteOwner": "Sistem Elektromekanik Tesisler San. ve Tic. A.Ş.",
      "partnerWebsites": [
        {
          "name": "Sistem Elektromekanik Tesisler San. ve Tic. A.Ş.",
          "url": "https://www.sistemel.com"
        },
        {
          "name": "Körfez Haritacılık Planlama Ltd. Şti.",
          "url": "https://korfezharita.com"
        }
      ]
    },
    {
      "id": "COMP-06",
      "name": "BRJ İnşaat Sanayi ve Ticaret A.Ş.",
      "shortName": "BRJ İnşaat A.Ş.",
      "hqCity": null,
      "workGroups": [
        "A/I"
      ],
      "primaryRegions": [
        "DSI-GM"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2023/404580 (ikincil kaynak)",
      "signals": [],
      "primaryBranches": [
        "DSI-GM-BARAJ"
      ],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-07",
      "name": "Burka Yapı Enerji San. ve Tic. A.Ş. & AB İş Makinaları İnşaat Nak. San. ve Tic. A.Ş.",
      "shortName": "Burka Yapı & AB İş Makinaları",
      "hqCity": null,
      "workGroups": [
        "A/I"
      ],
      "primaryRegions": [
        "DSI-GM"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2023/404580 (ikincil kaynak)",
      "signals": [],
      "primaryBranches": [
        "DSI-GM-BARAJ"
      ],
      "website": "https://burkayapi.com",
      "websiteOwner": "Burka Yapı Enerji San. ve Tic. A.Ş.",
      "partnerWebsites": [
        {
          "name": "Burka Yapı Enerji San. ve Tic. A.Ş.",
          "url": "https://burkayapi.com"
        }
      ]
    },
    {
      "id": "COMP-08",
      "name": "Yapıyol Altyapı İnşaat San. ve Tic. A.Ş. & Solakoğlu Yol Yapım İnş. Taah. Ltd. Şti.",
      "shortName": "Yapıyol Altyapı & Solakoğlu İnş.",
      "hqCity": "Erzurum",
      "workGroups": [
        "A/I"
      ],
      "primaryRegions": [
        "DSI-08"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2023/620107 (ikincil kaynak)",
      "signals": [],
      "primaryBranches": [
        "DSI-08-81"
      ],
      "website": "https://yapiyol.com.tr",
      "websiteOwner": "Yapıyol Altyapı İnşaat San. ve Tic. A.Ş.",
      "partnerWebsites": [
        {
          "name": "Yapıyol Altyapı İnşaat San. ve Tic. A.Ş.",
          "url": "https://yapiyol.com.tr"
        }
      ]
    },
    {
      "id": "COMP-09",
      "name": "Adnan Ekmen & GRŞ İnşaat Nakliyat San. Tic. Ltd. Şti. İş Ortaklığı",
      "shortName": "Adnan Ekmen & GRŞ İnşaat",
      "hqCity": null,
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-09"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2025/489470 (ikincil kaynak)",
      "signals": [],
      "primaryBranches": [
        "DSI-09-93"
      ],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-10",
      "name": "Özbek İnşaat Taahhüt San. ve Tic. Ltd. Şti. (& Muzaffer Kaygın İnş. İş Ortaklığı)",
      "shortName": "Özbek İnşaat & Muzaffer Kaygın",
      "hqCity": "Kayseri",
      "workGroups": [
        "A/IV",
        "A/III"
      ],
      "primaryRegions": [
        "DSI-11",
        "DSI-12"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2025/1888777 (ikincil kaynak), 2025/635261 (ikincil kaynak)",
      "signals": [],
      "primaryBranches": [
        "DSI-11-113",
        "DSI-12-122"
      ],
      "website": "https://ozbekinsaat.com",
      "websiteOwner": "Özbek İnşaat Taahhüt San. ve Tic. Ltd. Şti.",
      "partnerWebsites": [
        {
          "name": "Özbek İnşaat Taahhüt San. ve Tic. Ltd. Şti.",
          "url": "https://ozbekinsaat.com"
        }
      ]
    },
    {
      "id": "COMP-11",
      "name": "Harbiye İnşaat Madencilik Taahhüt Petrol Ürünleri San. Tic. A.Ş.",
      "shortName": "Harbiye İnşaat Madencilik A.Ş.",
      "hqCity": null,
      "workGroups": [
        "A/I"
      ],
      "primaryRegions": [
        "DSI-20",
        "DSI-09"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2024/1484027 (ikincil kaynak), 2024/1748961 (ikincil kaynak)",
      "signals": [],
      "primaryBranches": [
        "DSI-20-204",
        "DSI-09-91"
      ],
      "website": "https://www.harbiyeinsaat.com.tr",
      "websiteOwner": "Harbiye İnşaat Madencilik A.Ş.",
      "partnerWebsites": [
        {
          "name": "Harbiye İnşaat Madencilik A.Ş.",
          "url": "https://www.harbiyeinsaat.com.tr"
        }
      ]
    },
    {
      "id": "COMP-12",
      "name": "K2 Grup İnşaat A.Ş. & Everest Madencilik İnşaat İş Ortaklığı",
      "shortName": "K2 Grup İnşaat & Everest Madencilik",
      "hqCity": "Ankara",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-04"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2024/1377593 (ikincil kaynak)",
      "signals": [],
      "primaryBranches": [
        "DSI-04-43"
      ],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-13",
      "name": "Uras Endüstri İnşaat A.Ş. & Rahmi Özkan Tümer İş Ortaklığı",
      "shortName": "Uras Endüstri & Rahmi Özkan Tümer",
      "hqCity": "Ankara",
      "workGroups": [
        "A/III",
        "A/IV"
      ],
      "primaryRegions": [
        "DSI-04"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "KİK Karar No: 2025/UY.II-877 (27.03.2025 - kik.gov.tr) & EKAP İKN: 2024/1377593 — teyit edilmedi",
      "signals": [],
      "primaryBranches": [
        "DSI-04-43"
      ],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-14",
      "name": "İlici İnşaat San. ve Tic. A.Ş. & BTS Taahhüt İnşaat Altyapı San. ve Tic. A.Ş. İş Ortaklığı",
      "shortName": "İlici İnşaat & BTS Taahhüt İş Ort.",
      "hqCity": "Ankara",
      "workGroups": [
        "B/III"
      ],
      "primaryRegions": [
        "DSI-05"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2024/1152749 (ikincil kaynak)",
      "signals": [],
      "primaryBranches": [
        "DSI-05-52"
      ],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-15",
      "name": "Bulak Yapı İnşaat Proje San. Tic. Ltd. Şti. & Grup Lider İnşaat A.Ş. İş Ortaklığı",
      "shortName": "Bulak Yapı & Grup Lider İnşaat",
      "hqCity": null,
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-06"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2025/1163497 (ikincil kaynak)",
      "signals": [],
      "primaryBranches": [
        "DSI-06-64"
      ],
      "website": "https://bulakyapi.com.tr",
      "websiteOwner": "Bulak Yapı İnşaat Proje Ltd. Şti.",
      "partnerWebsites": [
        {
          "name": "Bulak Yapı İnşaat Proje Ltd. Şti.",
          "url": "https://bulakyapi.com.tr"
        },
        {
          "name": "Grup Lider İnşaat A.Ş.",
          "url": "https://gruplider.com.tr"
        }
      ]
    },
    {
      "id": "COMP-16",
      "name": "Mardest İnşaat Sanayi ve Ticaret A.Ş. & İhsan Güven İş Ortaklığı",
      "shortName": "Mardest İnşaat & İhsan Güven İş Ort.",
      "hqCity": "Mersin",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-06"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2025/1053977 (ikincil kaynak)",
      "signals": [],
      "primaryBranches": [
        "DSI-06-62"
      ],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-17",
      "name": "AK-TA Yapı İnşaat A.Ş. & NİL-TA Petrol İnşaat İş Ortaklığı",
      "shortName": "AK-TA Yapı & NİL-TA İnşaat İş Ort.",
      "hqCity": null,
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-01"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2025/2110590 (ikincil kaynak)",
      "signals": [],
      "primaryBranches": [
        "DSI-01-15"
      ],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-18",
      "name": "Salma İnşaat Taahhüt Emlak Turizm Tic. ve San. Ltd. Şti. & Feridun Baltacı İş Ortaklığı",
      "shortName": "Salma İnşaat & Baltacı İnşaat",
      "hqCity": "Bursa",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-01"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2025/2110590 (ikincil kaynak)",
      "signals": [],
      "primaryBranches": [
        "DSI-01-15"
      ],
      "website": "https://www.salmainsaat.com.tr",
      "websiteOwner": "Salma İnşaat Taahhüt Ltd. Şti.",
      "partnerWebsites": [
        {
          "name": "Salma İnşaat Taahhüt Ltd. Şti.",
          "url": "https://www.salmainsaat.com.tr"
        }
      ]
    },
    {
      "id": "COMP-19",
      "name": "HLS İnşaat Turizm ve Tic. Ltd. Şti.",
      "shortName": "HLS İnşaat Turizm Ltd. Şti.",
      "hqCity": "Kayseri",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-12"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2025/635261 (ikincil kaynak)",
      "signals": [],
      "primaryBranches": [
        "DSI-12-122"
      ],
      "website": "https://www.hlsinsaat.com",
      "websiteOwner": "HLS İnşaat Taahhüt Sanayi ve Ticaret A.Ş.",
      "partnerWebsites": [
        {
          "name": "HLS İnşaat Taahhüt Sanayi ve Ticaret A.Ş.",
          "url": "https://www.hlsinsaat.com"
        }
      ]
    },
    {
      "id": "COMP-20",
      "name": "Pınar Telekomünikasyon İnşaat San. Tic. Ltd. Şti. & Veysel Bilgen İş Ortaklığı",
      "shortName": "Pınar İnşaat & Veysel Bilgen İş Ort.",
      "hqCity": "Aydın",
      "workGroups": [
        "B/III"
      ],
      "primaryRegions": [
        "DSI-21"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2023/1521358 (ikincil kaynak)",
      "signals": [],
      "primaryBranches": [
        "DSI-21-211"
      ],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-21",
      "name": "Spg Danışmanlık Yatırım Yapım İşletme ve Tic. Ltd. Şti.",
      "shortName": "Spg Danışmanlık Yatırım Yapım",
      "hqCity": null,
      "primaryRegions": [
        "DSI-20"
      ],
      "workGroups": [
        "A/IV"
      ],
      "officialSourceType": "KIK_KURUL_KARARI",
      "verificationSource": "İhale kayıtları: 2025/1751337 (EKAP)",
      "signals": [],
      "primaryBranches": [
        "DSI-20-204"
      ],
      "website": "https://www.spgwater.com",
      "websiteOwner": "SPG Danışmanlık Yatırım (SPG Water)",
      "partnerWebsites": [
        {
          "name": "SPG Danışmanlık Yatırım (SPG Water)",
          "url": "https://www.spgwater.com"
        }
      ]
    },
    {
      "id": "COMP-22",
      "name": "Mavi Altyapı A.Ş.",
      "shortName": "Mavi Altyapı A.Ş.",
      "hqCity": null,
      "primaryRegions": [
        "DSI-08"
      ],
      "workGroups": [
        "A/III"
      ],
      "officialSourceType": "KIK_KURUL_KARARI",
      "verificationSource": "İhale kayıtları: 2025/2255946 (EKAP)",
      "signals": [],
      "primaryBranches": [
        "DSI-08-81"
      ],
      "website": "https://www.mavialtyapi.com.tr",
      "websiteOwner": "Mavi Altyapı A.Ş.",
      "partnerWebsites": [
        {
          "name": "Mavi Altyapı A.Ş.",
          "url": "https://www.mavialtyapi.com.tr"
        }
      ]
    },
    {
      "id": "COMP-23",
      "name": "Dila Yapı Madencilik İnşaat Petrol Otomotiv Nakliyat Ticaret ve San. Ltd. Şti.- Ahmet Kartal İş Ortaklığı",
      "shortName": "Dila Yapı & Ahmet Kartal İş Ort.",
      "hqCity": null,
      "primaryRegions": [
        "DSI-08"
      ],
      "workGroups": [
        "A/III"
      ],
      "officialSourceType": "KIK_KURUL_KARARI",
      "verificationSource": "İhale kayıtları: 2025/2255946 (EKAP)",
      "signals": [],
      "primaryBranches": [
        "DSI-08-81"
      ],
      "website": "https://dilayapi.com",
      "websiteOwner": "Dila Yapı Madencilik İnşaat Ltd. Şti.",
      "partnerWebsites": [
        {
          "name": "Dila Yapı Madencilik İnşaat Ltd. Şti.",
          "url": "https://dilayapi.com"
        }
      ]
    },
    {
      "id": "COMP-24",
      "name": "Çınar İstasyonları Petrol İnşaat Ve Tekstil Ürünleri San Tic. Ltd Şti.",
      "shortName": "Çınar İstasyonları Petrol İnşaat",
      "hqCity": null,
      "primaryRegions": [
        "DSI-21"
      ],
      "workGroups": [
        "B/III"
      ],
      "officialSourceType": "KIK_KURUL_KARARI",
      "verificationSource": "İhale kayıtları: 2025/1354433 (EKAP)",
      "signals": [],
      "primaryBranches": [
        "DSI-21-212"
      ],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-25",
      "name": "Alayont Mimarlık Mühendislik İnşaat Malzemesi Yapı Tasarım San. Ve Tic. Ltd. Şti.",
      "shortName": "Alayont Mimarlık Mühendislik İnşaat",
      "hqCity": null,
      "primaryRegions": [
        "DSI-21"
      ],
      "workGroups": [
        "B/III"
      ],
      "officialSourceType": "KIK_KURUL_KARARI",
      "verificationSource": "İhale kayıtları: 2025/1354433 (EKAP)",
      "signals": [],
      "primaryBranches": [
        "DSI-21-212"
      ],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-26",
      "name": "Ergün BİLİR",
      "shortName": "Ergün BİLİR",
      "hqCity": null,
      "primaryRegions": [
        "DSI-21"
      ],
      "workGroups": [
        "B/III"
      ],
      "officialSourceType": "KIK_KURUL_KARARI",
      "verificationSource": "İhale kayıtları: 2025/1354433 (EKAP)",
      "signals": [],
      "primaryBranches": [
        "DSI-21-212"
      ],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-27",
      "name": "Gökalp Proje Müşavirlik A.Ş.",
      "shortName": "Gökalp Proje Müşavirlik A.Ş.",
      "hqCity": null,
      "primaryRegions": [
        "DSI-12"
      ],
      "workGroups": [
        "A/I"
      ],
      "officialSourceType": "KIK_KURUL_KARARI",
      "verificationSource": "İhale kayıtları: 2025/1969352 (EKAP)",
      "signals": [],
      "primaryBranches": [
        "DSI-12-123"
      ],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-28",
      "name": "Arkon Müş. Müh. İnş. Tic. Ltd. Şti.",
      "shortName": "Arkon Müş. Müh. İnş. Tic. Ltd. Şti.",
      "hqCity": null,
      "primaryRegions": [
        "DSI-12"
      ],
      "workGroups": [
        "A/I"
      ],
      "officialSourceType": "KIK_KURUL_KARARI",
      "verificationSource": "İhale kayıtları: 2025/1969352 (EKAP)",
      "signals": [],
      "primaryBranches": [
        "DSI-12-123"
      ],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-29",
      "name": "Agreon İnş. Taah. Ltd. Şti.- Pakyol İnş. Taah. ve Tic. A.Ş. İş Ortaklığı",
      "shortName": "Agreon İnş. & Pakyol İnş. İş Ort.",
      "hqCity": null,
      "primaryRegions": [
        "DSI-12"
      ],
      "workGroups": [
        "A/I"
      ],
      "officialSourceType": "KIK_KURUL_KARARI",
      "verificationSource": "İhale kayıtları: 2025/1969352 (EKAP)",
      "signals": [],
      "primaryBranches": [
        "DSI-12-123"
      ],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-30",
      "name": "Özdemireller Harf. Nak. Tic. ve San. Ltd. Şti.",
      "shortName": "Özdemireller Harf. Nak. Tic.",
      "hqCity": null,
      "primaryRegions": [
        "DSI-12",
        "DSI-03"
      ],
      "workGroups": [
        "A/I"
      ],
      "officialSourceType": "KIK_KURUL_KARARI",
      "verificationSource": "İhale kayıtları: 2025/1969352 (EKAP), 2023/1494832 (ikincil kaynak)",
      "signals": [],
      "primaryBranches": [
        "DSI-12-123",
        "DSI-03-33"
      ],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-31",
      "name": "Hitit Taah. İnş. San. Tic. Ltd. Şti.",
      "shortName": "Hitit Taah. İnş. San. Tic. Ltd. Şti.",
      "hqCity": null,
      "primaryRegions": [
        "DSI-12"
      ],
      "workGroups": [
        "A/I"
      ],
      "officialSourceType": "KIK_KURUL_KARARI",
      "verificationSource": "İhale kayıtları: 2025/1969352 (EKAP)",
      "signals": [],
      "primaryBranches": [
        "DSI-12-123"
      ],
      "website": "https://www.hitittaahhut.com",
      "websiteOwner": "Hitit Taahhüt İnşaat Ltd. Şti.",
      "partnerWebsites": [
        {
          "name": "Hitit Taahhüt İnşaat Ltd. Şti.",
          "url": "https://www.hitittaahhut.com"
        }
      ]
    },
    {
      "id": "COMP-32",
      "name": "ALİ OSMAN BİRİNCİ",
      "shortName": "ALİ OSMAN BİRİNCİ",
      "hqCity": null,
      "primaryRegions": [
        "DSI-08"
      ],
      "workGroups": [
        "A/III"
      ],
      "officialSourceType": "EKAP_SONUC_ILANI",
      "verificationSource": "İhale kayıtları: 2025/462536 (EKAP)",
      "signals": [],
      "primaryBranches": [
        "DSI-08-81"
      ],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-33",
      "name": "İsmail Özhelvacı İnşaat Taahhüt Turizm ve Ticaret Ltd. Şti.",
      "shortName": "İsmail Özhelvacı İnşaat Ltd. Şti.",
      "hqCity": "Bursa",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-01"
      ],
      "primaryBranches": [
        "DSI-01-11"
      ],
      "officialSourceType": "KIK_KURUL_KARARI",
      "verificationSource": "İhale kayıtları: 2024/1548525 (EKAP)",
      "signals": [],
      "website": "https://ozhelvaciyapi.com.tr",
      "websiteOwner": "İsmail Özhelvacı İnşaat Ltd. Şti.",
      "partnerWebsites": [
        {
          "name": "İsmail Özhelvacı İnşaat Ltd. Şti.",
          "url": "https://ozhelvaciyapi.com.tr"
        }
      ]
    },
    {
      "id": "COMP-34",
      "name": "Nena Serkar İnşaat San. ve Tic. A.Ş. & Özbal İnşaat Taah. Tic. A.Ş. İş Ortaklığı",
      "shortName": "Nena Serkar İnşaat & Özbal İnşaat",
      "hqCity": null,
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-01"
      ],
      "primaryBranches": [
        "DSI-01-11"
      ],
      "officialSourceType": "KIK_KURUL_KARARI",
      "verificationSource": "İhale kayıtları: 2024/1548525 (EKAP)",
      "notes": "Bursa Demirtaş Barajı Sulaması Yenilemesi (İKN: 2024/1548525) ihalesinde 502.621.365,00 TL teklif sahibi; ayrıca DSİ 18. Bölge (183. Şube Afyonkarahisar) Çobanlar Seyitler Sulaması Yenileme İnşaatı (22.855.547,20 TL sözleşme bedelli A-IX grubu) resmi iş deneyim belgesi sahibi.",
      "signals": [],
      "website": "https://nenagrup.com",
      "websiteOwner": "Nena Grup / Nena Serkar İnşaat A.Ş.",
      "partnerWebsites": [
        {
          "name": "Nena Grup / Nena Serkar İnşaat A.Ş.",
          "url": "https://nenagrup.com"
        }
      ]
    },
    {
      "id": "COMP-35",
      "name": "Gürsesli İnşaat Sanayi ve Ticaret A.Ş.",
      "shortName": "Gürsesli İnşaat A.Ş.",
      "hqCity": null,
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-01"
      ],
      "primaryBranches": [
        "DSI-01-11"
      ],
      "officialSourceType": "KIK_KURUL_KARARI",
      "verificationSource": "İhale kayıtları: 2024/1548525 (EKAP)",
      "signals": [],
      "website": "https://gursesli.com.tr",
      "websiteOwner": "Gürsesli İnşaat Sanayi ve Ticaret A.Ş.",
      "partnerWebsites": [
        {
          "name": "Gürsesli İnşaat Sanayi ve Ticaret A.Ş.",
          "url": "https://gursesli.com.tr"
        }
      ]
    },
    {
      "id": "COMP-36",
      "name": "Tokgün İnşaat San. Tic. Ltd. Şti. & Ayz Mühendislik İnşaat San. ve Tic. Ltd. Şti. İş Ortaklığı",
      "shortName": "Tokgün İnşaat & Ayz Mühendislik",
      "hqCity": null,
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-01"
      ],
      "primaryBranches": [
        "DSI-01-11"
      ],
      "officialSourceType": "KIK_KURUL_KARARI",
      "verificationSource": "İhale kayıtları: 2024/1548525 (EKAP)",
      "signals": [],
      "website": "https://ayzmuhendislik.com.tr",
      "websiteOwner": "AYZ Mühendislik İnşaat Ltd. Şti.",
      "partnerWebsites": [
        {
          "name": "AYZ Mühendislik İnşaat Ltd. Şti.",
          "url": "https://ayzmuhendislik.com.tr"
        }
      ]
    },
    {
      "id": "COMP-37",
      "name": "MSK Altyapı İnşaat Taahhüt Sanayi A.Ş.",
      "shortName": "MSK Altyapı İnşaat A.Ş.",
      "hqCity": "Diyarbakır / Ankara",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-10"
      ],
      "primaryBranches": [
        "DSI-10-101"
      ],
      "officialSourceType": "KIK_KURUL_KARARI",
      "verificationSource": "İhale kayıtları: 2023/894949 (EKAP)",
      "signals": [],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-38",
      "name": "Nuda İnşaat Otomotiv Sanayi ve Ticaret A.Ş.",
      "shortName": "Nuda İnşaat Otomotiv A.Ş.",
      "hqCity": null,
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-10"
      ],
      "primaryBranches": [
        "DSI-10-101"
      ],
      "officialSourceType": "KIK_KURUL_KARARI",
      "verificationSource": "İhale kayıtları: 2023/894949 (EKAP)",
      "signals": [],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-39",
      "name": "Harun Sugözü Mühendislik İnşaat Taahhüt",
      "shortName": "Harun Sugözü Mühendislik İnş.",
      "hqCity": null,
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-18"
      ],
      "primaryBranches": [
        "DSI-18-182"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2024/1633720 (ikincil kaynak)",
      "signals": [],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-40",
      "name": "Mehmet Şerif Arslan — MŞA İnşaat Taahhüt",
      "shortName": "MŞA İnşaat (Mehmet Şerif Arslan)",
      "hqCity": "Denizli",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-21"
      ],
      "primaryBranches": [
        "DSI-21-212"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2024/1541999 (ikincil kaynak)",
      "signals": [],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-41",
      "name": "Par-San Yapı A.Ş. (Eski Unvan: Parsan Pazar Ardeşen İnşaat A.Ş.)",
      "shortName": "Par-San Yapı A.Ş.",
      "hqCity": "Trabzon / Rize",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-22"
      ],
      "primaryBranches": [
        "DSI-22-224"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2024/1911692 (ikincil kaynak), 2024/1911693 (ikincil kaynak)",
      "notes": "Kamu kurumlarında toplam 538.919.552,59 TL sözleşme bedelli 27 adet bitirilen yapım işi ve devam eden DSİ taşkın koruma projeleri bulunmaktadır.",
      "signals": [],
      "website": "https://parsan.com.tr",
      "websiteOwner": "Par-San Yapı A.Ş.",
      "partnerWebsites": [
        {
          "name": "Par-San Yapı A.Ş.",
          "url": "https://parsan.com.tr"
        }
      ]
    },
    {
      "id": "COMP-42",
      "name": "Gala Altyapı Sanayi ve Ticaret A.Ş.",
      "shortName": "Gala Altyapı San. ve Tic. A.Ş.",
      "hqCity": null,
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-22"
      ],
      "primaryBranches": [
        "DSI-22-224"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2024/1911692 (ikincil kaynak), 2024/1911693 (ikincil kaynak)",
      "signals": [],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-43",
      "name": "Kuzey Yapı Mühendislik Müşavirlik İnşaat Taahhüt Hafriyat San. ve Tic. Ltd. Şti.",
      "shortName": "Kuzey Yapı Mühendislik Ltd. Şti.",
      "hqCity": null,
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-22"
      ],
      "primaryBranches": [
        "DSI-22-224"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2024/1911692 (ikincil kaynak), 2024/1911693 (ikincil kaynak)",
      "notes": "Doğu Karadeniz DSİ 22. Bölge (Trabzon ve Rize 224. Şube) taşkın koruma ihalelerinde toplam 254.471.621,37 TL hacimli 21 adet tamamlanmış yapım işi kaydı bulunmaktadır.",
      "signals": [],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-44",
      "name": "Kani Aliyazıcıoğlu İnşaat Taahhüt Ticaret",
      "shortName": "Kani Aliyazıcıoğlu İnşaat",
      "hqCity": null,
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-22"
      ],
      "primaryBranches": [
        "DSI-22-224"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2024/1911692 (ikincil kaynak), 2024/1911693 (ikincil kaynak)",
      "notes": "DSİ 22. Bölge sorumluluk alanında toplam 485.303.812,83 TL sözleşme hacimli 35 adet bitirilen kamu yapım işi kaydı bulunmaktadır.",
      "signals": [],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-45",
      "name": "Abdulkadir Güzel — GZL İnşaat Mühendislik Taahhüt",
      "shortName": "GZL İnşaat (Abdulkadir Güzel)",
      "hqCity": null,
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-04"
      ],
      "primaryBranches": [
        "DSI-04-41"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2024/1792851 (ikincil kaynak)",
      "signals": [],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-46",
      "name": "Mehmet Piran Kaya Mühendislik İnşaat Taahhüt",
      "shortName": "Mehmet Piran Kaya Mühendislik",
      "hqCity": null,
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-04"
      ],
      "primaryBranches": [
        "DSI-04-41"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2024/1792851 (ikincil kaynak)",
      "notes": "DSİ 4. Bölge (41. Şube Konya) sorumluluk alanında toplam 305.614.035,25 TL sözleşme bedelli 25 adet bitirilen kamu yapım işi bulunmaktadır.",
      "signals": [],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-47",
      "name": "Halitoğlu Su Ürünleri İnşaat Sanayi ve Ticaret A.Ş.",
      "shortName": "Halitoğlu İnşaat San. ve Tic. A.Ş.",
      "hqCity": "Van",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-17"
      ],
      "primaryBranches": [
        "DSI-17-174",
        "DSI-17-173"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2024/1878585 (ikincil kaynak), 2024/1878583 (ikincil kaynak)",
      "signals": [],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-48",
      "name": "Arsen Yapı Mühendislik İnşaat Malz. Tesisat San. ve Tic. Ltd. Şti.",
      "shortName": "Arsen Yapı Mühendislik Ltd. Şti.",
      "hqCity": "Ankara",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-17"
      ],
      "primaryBranches": [
        "DSI-17-173"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2024/1878583 (ikincil kaynak)",
      "signals": [],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-49",
      "name": "Sures İnşaat Enerji A.Ş.",
      "shortName": "Sures İnşaat Enerji A.Ş.",
      "hqCity": "Şanlıurfa",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-15"
      ],
      "primaryBranches": [
        "DSI-15-151"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2025/1043449 (ikincil kaynak)",
      "signals": [],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-50",
      "name": "Ahes İnşaat Ticaret ve Sanayi A.Ş.",
      "shortName": "Ahes İnşaat Tic. ve San. A.Ş.",
      "hqCity": "Sivas",
      "workGroups": [
        "B/C/D"
      ],
      "primaryRegions": [
        "DSI-19"
      ],
      "primaryBranches": [
        "DSI-19-191"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2026/1493283 (ikincil kaynak)",
      "signals": [],
      "website": "https://ahesholding.com.tr",
      "websiteOwner": "Ahes Holding / Ahes İnşaat A.Ş.",
      "partnerWebsites": [
        {
          "name": "Ahes Holding / Ahes İnşaat A.Ş.",
          "url": "https://ahesholding.com.tr"
        }
      ]
    },
    {
      "id": "COMP-51",
      "name": "Özaltın İnşaat Ticaret ve Sanayi A.Ş.",
      "shortName": "Özaltın İnşaat Tic. ve San. A.Ş.",
      "hqCity": "Aydın",
      "workGroups": [
        "A/I"
      ],
      "primaryRegions": [
        "DSI-21"
      ],
      "primaryBranches": [
        "DSI-21-211"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2026/721102 (ikincil kaynak)",
      "notes": "Aydın Kuşadası-Söke Sarıçay İçmesuyu Barajı ana yapım yüklenicisi ve DSİ 211. Şube Müdürlüğü ENH Deplasesi (367.842.188,00 TL) sözleşmeli yüklenicisi.",
      "signals": [],
      "website": "https://www.ozaltin.com.tr",
      "websiteOwner": "Özaltın Holding / Özaltın İnşaat A.Ş.",
      "partnerWebsites": [
        {
          "name": "Özaltın Holding / Özaltın İnşaat A.Ş.",
          "url": "https://www.ozaltin.com.tr"
        }
      ]
    },
    {
      "id": "COMP-52",
      "name": "Gapyol İnşaat Nakliyat Turizm San. ve Tic. Ltd. Şti. & Sofalt Yapı İnşaat A.Ş. İş Ortaklığı",
      "shortName": "Gapyol İnşaat & Sofalt Yapı İş Ort.",
      "hqCity": "Kütahya",
      "workGroups": [
        "A/I"
      ],
      "primaryRegions": [
        "DSI-03"
      ],
      "primaryBranches": [
        "DSI-03-34"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2023/1066700 (ikincil kaynak)",
      "discoveredFromDsi": true,
      "dsiRegionId": "DSI-03",
      "dsiSubeId": "DSI-03-34",
      "dsiSubeName": "DSİ 34. Şube Müdürlüğü (Kütahya)",
      "dsiProjectTitle": "Kütahya Emet Günlüce Göleti Yapım İşi",
      "dsiSourceUrl": "https://bolge03.dsi.gov.tr/Haber/Detay/18809",
      "webSearchSource": "https://ekap.kik.gov.tr/EKAP/Ortak/IhaleArama/index.html",
      "relatedIkn": "2023/1066700",
      "contractAmountTL": 134036738.46,
      "notes": "DSİ 3. Bölge Müdürlüğü (Eskişehir) / 34. Şube (Kütahya) sahasında Emet Günlüce Göleti yapımını İKN 2023/1066700 ile 134.036.738,46 TL bedelle üstlenmiştir.",
      "signals": [],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-53",
      "name": "İntes Grup İnşaat A.Ş. & Özbek İnşaat Taahhüt Ortak Girişimi",
      "shortName": "İntes Grup & Özbek İnşaat OG",
      "hqCity": "Mersin",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-06"
      ],
      "primaryBranches": [
        "DSI-06-62"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2024/256093 (ikincil kaynak)",
      "discoveredFromDsi": true,
      "dsiRegionId": "DSI-06",
      "dsiSubeId": "DSI-06-62",
      "dsiSubeName": "DSİ 62. Şube Müdürlüğü (Mersin)",
      "dsiProjectTitle": "Mersin Sorgun Barajı Sulaması İkmali İnşaatı",
      "dsiSourceUrl": "https://bolge06.dsi.gov.tr/Haber/Detay/18574",
      "webSearchSource": "https://ekap.kik.gov.tr/EKAP/Ortak/IhaleArama/index.html",
      "relatedIkn": "2024/256093",
      "contractAmountTL": 2633000000,
      "notes": "DSİ 6. Bölge Müdürlüğü (Adana) / 62. Şube (Mersin) sahasında Sorgun Barajı Sulaması İkmali işini İKN 2024/256093 ile 2.633.000.000 TL bedelle üstlenmiştir.",
      "signals": [],
      "website": "https://ozbekinsaat.com",
      "websiteOwner": "Özbek İnşaat Taahhüt San. ve Tic. Ltd. Şti.",
      "partnerWebsites": [
        {
          "name": "Özbek İnşaat Taahhüt San. ve Tic. Ltd. Şti.",
          "url": "https://ozbekinsaat.com"
        },
        {
          "name": "İntes Grup İnşaat ve Ticaret A.Ş.",
          "url": "https://www.intesgrup.com.tr"
        }
      ]
    },
    {
      "id": "COMP-54",
      "name": "Adakale Madencilik İnşaat Anonim Şirketi",
      "shortName": "Adakale Madencilik İnş. A.Ş.",
      "hqCity": "Adana",
      "workGroups": [
        "A/IV",
        "A/I"
      ],
      "primaryRegions": [
        "DSI-06",
        "DSI-02"
      ],
      "primaryBranches": [
        "DSI-06-64",
        "DSI-02-21"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2025/2067575 (ikincil kaynak), 2023/959666 (ikincil kaynak)",
      "discoveredFromDsi": true,
      "dsiRegionId": "DSI-06",
      "dsiSubeId": "DSI-06-64",
      "dsiSubeName": "DSİ 64. Şube Müdürlüğü (Osmaniye)",
      "dsiProjectTitle": "Osmaniye Kadirli Savrun Barajı Karakütük Köyü İçmesuyu Rölekasyonu & Taşköprü Obrucak Barajı",
      "dsiSourceUrl": "https://bolge06.dsi.gov.tr/Haber/Detay/18414",
      "webSearchSource": "https://ekap.kik.gov.tr/EKAP/Ortak/IhaleArama/index.html",
      "relatedIkn": "2025/2067575",
      "contractAmountTL": 76223938.73,
      "notes": "DSİ 6. Bölge (Savrun Barajı Rölekasyonu İKN 2025/2067575 - 76.223.938,73 TL) ve DSİ 23. Bölge (Taşköprü Obrucak Barajı İkmali İKN 2021/150484 - 62.609.747 TL) yapım yüklenicisidir.",
      "signals": [],
      "website": "https://adakaleinsaat.com.tr",
      "websiteOwner": "Adakale Madencilik İnşaat A.Ş.",
      "partnerWebsites": [
        {
          "name": "Adakale Madencilik İnşaat A.Ş.",
          "url": "https://adakaleinsaat.com.tr"
        }
      ]
    },
    {
      "id": "COMP-55",
      "name": "Ziver İnşaat Taahhüt Madencilik Turizm Pazarlama San. Tic. A.Ş.",
      "shortName": "Ziver İnşaat Taahhüt A.Ş.",
      "hqCity": null,
      "workGroups": [
        "A/I",
        "A/III"
      ],
      "primaryRegions": [
        "DSI-06"
      ],
      "primaryBranches": [
        "DSI-06-63"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "DSİ 6. Bölge Resmi Haber (bolge06.dsi.gov.tr/Haber/Detay/18937) + TaahhütHaber/Kamu İhaleleri İKN: 2021/543257 — teyit edilmedi",
      "discoveredFromDsi": true,
      "dsiRegionId": "DSI-06",
      "dsiSubeId": "DSI-06-63",
      "dsiSubeName": "DSİ 63. Şube Müdürlüğü (Hatay)",
      "dsiProjectTitle": "Hatay Tahtaköprü Barajı Sulaması 1. Kısım Yapım İşi",
      "dsiSourceUrl": "https://bolge06.dsi.gov.tr/Haber/Detay/18937",
      "webSearchSource": "https://ekap.kik.gov.tr/EKAP/Ortak/IhaleArama/index.html",
      "relatedIkn": "2021/543257",
      "contractAmountTL": 917918919,
      "notes": "DSİ 6. Bölge Müdürlüğü / 63. Şube (Hatay) sahasında Tahtaköprü Barajı Sulaması 1. Kısım inşaatının 917.918.919,00 TL bedelli yüklenicisidir.",
      "signals": [
        {
          "id": "SIG-5501",
          "type": "REGIONAL_MOBILIZATION",
          "date": "2025-12-10",
          "regionId": "DSI-06",
          "subeId": "DSI-06-63",
          "source": "DSİ 6. Bölge Sayfası (Haber/Detay/18937) + İKN: 2021/543257 — sayfa açılamadı, teyit edilmedi",
          "note": "Hatay Tahtaköprü Barajı Sulaması 1. Kısım şantiyesinde aktif yapım çalışmaları sürüyor.",
          "verified": false
        }
      ],
      "website": "https://www.ziverholding.com.tr",
      "websiteOwner": "Ziver Holding / Ziver İnşaat A.Ş.",
      "partnerWebsites": [
        {
          "name": "Ziver Holding / Ziver İnşaat A.Ş.",
          "url": "https://www.ziverholding.com.tr"
        }
      ]
    },
    {
      "id": "COMP-56",
      "name": "Serfen İnşaat San. ve Tic. A.Ş. & Gür Çelik İnşaat Taahhüt İş Ortaklığı",
      "shortName": "Serfen İnşaat & Gür Çelik İş Ort.",
      "hqCity": null,
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-17"
      ],
      "primaryBranches": [
        "DSI-17-174"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2023/1581506 (ikincil kaynak)",
      "discoveredFromDsi": true,
      "dsiRegionId": "DSI-17",
      "dsiSubeId": "DSI-17-174",
      "dsiSubeName": "DSİ 174. Şube Müdürlüğü (Hakkari)",
      "dsiProjectTitle": "Hakkari Yüksekova Dilimli Barajı Sulaması 1. Kısım Yapım İnşaatı",
      "dsiSourceUrl": "https://bolge17.dsi.gov.tr/Haber/Detay/18530",
      "webSearchSource": "https://ekap.kik.gov.tr/EKAP/Ortak/IhaleArama/index.html",
      "relatedIkn": "2023/1581506",
      "contractAmountTL": 534941798,
      "notes": "DSİ 17. Bölge / 174. Şube (Hakkari Yüksekova) Dilimli Barajı Sulaması 1. Kısım işini İKN 2023/1581506 ile 534.941.798,00 TL bedelle üstlenmiştir.",
      "signals": [],
      "website": "https://www.serfeninsaat.com.tr",
      "websiteOwner": "Serfen İnşaat San. ve Tic. A.Ş.",
      "partnerWebsites": [
        {
          "name": "Serfen İnşaat San. ve Tic. A.Ş.",
          "url": "https://www.serfeninsaat.com.tr"
        }
      ]
    },
    {
      "id": "COMP-57",
      "name": "Everest Madencilik A.Ş. & Egecan Akaryakıt A.Ş. İş Ortaklığı",
      "shortName": "Everest Madencilik & Egecan İş Ort.",
      "hqCity": "Burdur",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-18"
      ],
      "primaryBranches": [
        "DSI-18-182"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2022/1508792 (ikincil kaynak)",
      "discoveredFromDsi": true,
      "dsiRegionId": "DSI-18",
      "dsiSubeId": "DSI-18-182",
      "dsiSubeName": "DSİ 182. Şube Müdürlüğü (Burdur)",
      "dsiProjectTitle": "Burdur Gölhisar Sulaması Modernizasyonu (Yenileme İnşaatı)",
      "dsiSourceUrl": "https://bolge18.dsi.gov.tr/Haber/Detay/18888",
      "webSearchSource": "https://ekap.kik.gov.tr/EKAP/Ortak/IhaleArama/index.html",
      "relatedIkn": "2022/1508792",
      "contractAmountTL": 2378021015.06,
      "notes": "DSİ 18. Bölge Müdürlüğü / 182. Şube (Burdur) Gölhisar Sulaması Yenileme İnşaatını İKN 2022/1508792 ile 2.378.021.015,06 TL bedelle yürütmektedir.",
      "signals": [
        {
          "id": "SIG-5701",
          "type": "REGIONAL_MOBILIZATION",
          "date": "2025-11-18",
          "regionId": "DSI-18",
          "subeId": "DSI-18-182",
          "source": "DSİ 18. Bölge Sayfası (Haber/Detay/18888) + İKN: 2022/1508792 — sayfa açılamadı, teyit edilmedi",
          "note": "Burdur Gölhisar Sulaması Modernizasyonu şantiyesinde aktif saha yüklenicisi.",
          "verified": false
        }
      ],
      "website": "https://www.egecanas.com",
      "websiteOwner": "Egecan Akaryakıt Tem. Nak. İnş. A.Ş.",
      "partnerWebsites": [
        {
          "name": "Egecan Akaryakıt Tem. Nak. İnş. A.Ş.",
          "url": "https://www.egecanas.com"
        }
      ]
    },
    {
      "id": "COMP-58",
      "name": "Üçer İnşaat ve Ticaret",
      "shortName": "Üçer İnşaat ve Ticaret",
      "hqCity": "Gaziantep",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-20"
      ],
      "primaryBranches": [
        "DSI-20-202"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2021/132122 (ikincil kaynak)",
      "discoveredFromDsi": true,
      "dsiRegionId": "DSI-20",
      "dsiSubeId": "DSI-20-202",
      "dsiSubeName": "DSİ 202. Şube Müdürlüğü (Gaziantep)",
      "dsiProjectTitle": "Gaziantep Nizip AT ve TİGH Tamamlama Yapım İşi",
      "dsiSourceUrl": "https://bolge20.dsi.gov.tr/Duyuru/Detay/19220",
      "webSearchSource": "https://ekap.kik.gov.tr/EKAP/Ortak/IhaleArama/index.html",
      "relatedIkn": "2021/132122",
      "contractAmountTL": 34627000,
      "notes": "DSİ 20. Bölge / 202. Şube (Gaziantep Nizip) AT ve TİGH Tamamlama yapım işini İKN 2021/132122 ile 34.627.000 TL bedelle üstlenmiştir.",
      "signals": [],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-59",
      "name": "Hesta Enerji Nakliyat Madencilik Akaryakıt İnşaat San. ve Tic. Ltd. Şti.",
      "shortName": "Hesta Enerji İnşaat Ltd. Şti.",
      "hqCity": "Aydın",
      "workGroups": [
        "A/I",
        "A/III"
      ],
      "primaryRegions": [
        "DSI-21"
      ],
      "primaryBranches": [
        "DSI-21-211"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "DSİ 21. Bölge Resmi Haber (bolge21.dsi.gov.tr/Haber/Detay/18832) + TaahhütHaber/İhaleci İKN: 2022/865658 — teyit edilmedi",
      "discoveredFromDsi": true,
      "dsiRegionId": "DSI-21",
      "dsiSubeId": "DSI-21-211",
      "dsiSubeName": "DSİ 211. Şube Müdürlüğü (Aydın)",
      "dsiProjectTitle": "Aydın Nazilli Kozdere Göleti ve Sulaması Yapım İşi",
      "dsiSourceUrl": "https://bolge21.dsi.gov.tr/Haber/Detay/18832",
      "webSearchSource": "https://ekap.kik.gov.tr/EKAP/Ortak/IhaleArama/index.html",
      "relatedIkn": "2022/865658",
      "contractAmountTL": 61499045,
      "notes": "DSİ 21. Bölge / 211. Şube (Aydın Nazilli) Kozdere Göleti ve Sulaması yapım işini İKN 2022/865658 ile 61.499.045,00 TL bedelle yürütmektedir.",
      "signals": [
        {
          "id": "SIG-5901",
          "type": "REGIONAL_MOBILIZATION",
          "date": "2025-10-01",
          "regionId": "DSI-21",
          "subeId": "DSI-21-211",
          "source": "DSİ 21. Bölge Sayfası (Haber/Detay/18832) + İKN: 2022/865658 — sayfa açılamadı, teyit edilmedi",
          "note": "Aydın Nazilli Kozdere Göleti şantiyesinde aktif yapım çalışmalarını sürdürmektedir.",
          "verified": false
        }
      ],
      "website": "https://www.hestas.com.tr",
      "websiteOwner": "Hestaş / Hesta Enerji Ltd. Şti.",
      "partnerWebsites": [
        {
          "name": "Hestaş / Hesta Enerji Ltd. Şti.",
          "url": "https://www.hestas.com.tr"
        }
      ]
    },
    {
      "id": "COMP-60",
      "name": "Arsel Enerji Çevre Telekom İnşaat A.Ş. & BMG Taahhüt İnşaat Yapı Teknik A.Ş. İş Ortaklığı",
      "shortName": "Arsel Enerji & BMG Taahhüt İş Ort.",
      "hqCity": "Kars",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-24"
      ],
      "primaryBranches": [
        "DSI-24-241"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2021/844065 (ikincil kaynak)",
      "discoveredFromDsi": true,
      "dsiRegionId": "DSI-24",
      "dsiSubeId": "DSI-24-241",
      "dsiSubeName": "DSİ 241. Şube Müdürlüğü (Kars)",
      "dsiProjectTitle": "Kars Barajı Sulaması İletim Hattı İkmali İnşaatı",
      "dsiSourceUrl": "https://bolge24.dsi.gov.tr/Haber/Detay/19260",
      "webSearchSource": "https://ekap.kik.gov.tr/EKAP/Ortak/IhaleArama/index.html",
      "relatedIkn": "2021/844065",
      "contractAmountTL": 242775380,
      "notes": "DSİ 24. Bölge / 241. Şube (Kars) Kars Barajı Sulaması İletim Hattı İkmali inşaatının İKN 2021/844065 sözleşmeli yüklenicisidir.",
      "signals": [
        {
          "id": "SIG-6001",
          "type": "REGIONAL_MOBILIZATION",
          "date": "2026-03-01",
          "regionId": "DSI-24",
          "subeId": "DSI-24-241",
          "source": "DSİ 24. Bölge Sayfası (Haber/Detay/19260) + İKN: 2021/844065 — sayfa açılamadı, teyit edilmedi",
          "note": "Kars Barajı Sulaması İletim Hattı İkmali sahasında saha incelemeleri devam ediyor.",
          "verified": false
        }
      ],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-61",
      "name": "Baraj Grup İnşaat Taahhüt Tic. ve San. A.Ş. & Eseka İnşaat Tic. A.Ş. İş Ortaklığı",
      "shortName": "Baraj Grup & Eseka İnşaat İş Ort.",
      "hqCity": "Çanakkale",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-25"
      ],
      "primaryBranches": [
        "DSI-25-252"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2024/138617 (ikincil kaynak)",
      "discoveredFromDsi": true,
      "dsiRegionId": "DSI-25",
      "dsiSubeId": "DSI-25-252",
      "dsiSubeName": "DSİ 252. Şube Müdürlüğü (Çanakkale)",
      "dsiProjectTitle": "Biga Taşoluk Sulaması 2. Kısım İkmali İnşaatı",
      "dsiSourceUrl": "https://bolge25.dsi.gov.tr/Duyuru/Detay/19209",
      "webSearchSource": "https://ekap.kik.gov.tr/EKAP/Ortak/IhaleArama/index.html",
      "relatedIkn": "2024/138617",
      "contractAmountTL": 1601856209.84,
      "notes": "DSİ 25. Bölge / 252. Şube (Çanakkale Biga) Taşoluk Sulaması 2. Kısım İkmali işini İKN 2024/138617 ile %24,70 kırım oranıyla üstlenmiştir.",
      "signals": [],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-62",
      "name": "Uluova İnşaat ve Makina Sanayi Ltd. Şti.",
      "shortName": "Uluova İnşaat ve Makina Ltd. Şti.",
      "hqCity": "Balıkesir",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-25",
        "DSI-03",
        "DSI-05"
      ],
      "primaryBranches": [
        "DSI-25-251",
        "DSI-03-33",
        "DSI-05-55"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2025/329759 (ikincil kaynak), 2025/2456582 (ikincil kaynak), 2023/1448601 (ikincil kaynak)",
      "discoveredFromDsi": true,
      "dsiRegionId": "DSI-25",
      "dsiSubeId": "DSI-25-251",
      "dsiSubeName": "DSİ 251. Şube Müdürlüğü (Balıkesir)",
      "dsiProjectTitle": "Balıkesir Savaştepe Sarıbeyler Ovası Sulaması Yenileme İnşaatı",
      "dsiSourceUrl": "https://bolge25.dsi.gov.tr/Duyuru/Detay/19240",
      "webSearchSource": "https://ekap.kik.gov.tr/EKAP/Ortak/IhaleArama/index.html",
      "relatedIkn": "2025/329759",
      "contractAmountTL": 726725613.22,
      "notes": "DSİ 25. Bölge / 251. Şube (Balıkesir) Savaştepe Sarıbeyler Ovası Sulaması Yenileme işini İKN 2025/329759 ile %28,07 kırım oranıyla üstlenmiştir.",
      "signals": [],
      "website": "https://www.uluova.com.tr",
      "websiteOwner": "Uluova İnşaat ve Makina Sanayi Ltd. Şti.",
      "partnerWebsites": [
        {
          "name": "Uluova İnşaat ve Makina Sanayi Ltd. Şti.",
          "url": "https://www.uluova.com.tr"
        }
      ]
    },
    {
      "id": "COMP-63",
      "name": "Öz Aras Grup İnşaat Taahhüt A.Ş. & İnelsan İnşaat Elektrik Ltd. Şti. İş Ortaklığı",
      "shortName": "Öz Aras Grup & İnelsan İş Ort.",
      "hqCity": null,
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-25"
      ],
      "primaryBranches": [
        "DSI-25-251"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2022/1027126 (ikincil kaynak)",
      "discoveredFromDsi": true,
      "dsiRegionId": "DSI-25",
      "dsiSubeId": "DSI-25-251",
      "dsiSubeName": "DSİ 251. Şube Müdürlüğü (Balıkesir)",
      "dsiProjectTitle": "Manyas Ovası Sol Sahil Sulaması İkmali İnşaatı",
      "dsiSourceUrl": "https://bolge25.dsi.gov.tr/Haber/Detay/18350",
      "webSearchSource": "https://ekap.kik.gov.tr/EKAP/Ortak/IhaleArama/index.html",
      "relatedIkn": "2022/1027126",
      "contractAmountTL": 1184574241,
      "signals": [
        {
          "id": "SIG-6301",
          "type": "REGIONAL_MOBILIZATION",
          "date": "2025-09-10",
          "regionId": "DSI-25",
          "subeId": "DSI-25-251",
          "source": "DSİ 25. Bölge Sayfası (Haber/Detay/18350) + İKN: 2022/1027126 — sayfa açılamadı, teyit edilmedi",
          "note": "Manyas Ovası Sol Sahil Sulaması şantiyesinde aktif yapım yüklenicisi.",
          "verified": false
        }
      ],
      "website": "https://ozarasgrup.com",
      "websiteOwner": "Özaras Grup İnşaat Taahhüt A.Ş.",
      "partnerWebsites": [
        {
          "name": "Özaras Grup İnşaat Taahhüt A.Ş.",
          "url": "https://ozarasgrup.com"
        },
        {
          "name": "İnelsan İnşaat Elektrik Ltd. Şti.",
          "url": "https://www.inelsan.net"
        }
      ]
    },
    {
      "id": "COMP-64",
      "name": "Ark Su İnşaat Proje Mühendislik Ltd. Şti. & Derinsu Proje İnşaat A.Ş. İş Ortaklığı",
      "shortName": "Ark Su & Derinsu Proje İş Ort.",
      "hqCity": null,
      "workGroups": [
        "A/II"
      ],
      "primaryRegions": [
        "DSI-25"
      ],
      "primaryBranches": [
        "DSI-25-251"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2021/245903 (ikincil kaynak)",
      "discoveredFromDsi": true,
      "dsiRegionId": "DSI-25",
      "dsiSubeId": "DSI-25-251",
      "dsiSubeName": "DSİ 251. Şube Müdürlüğü (Balıkesir)",
      "dsiProjectTitle": "Manyas Ovası Sol Sahil Sulaması İkmali İletim Tüneli İnşaatı",
      "dsiSourceUrl": "https://bolge25.dsi.gov.tr/Haber/Detay/18350",
      "webSearchSource": "https://ekap.kik.gov.tr/EKAP/Ortak/IhaleArama/index.html",
      "relatedIkn": "2021/245903",
      "contractAmountTL": 82950074,
      "signals": [
        {
          "id": "SIG-6401",
          "type": "REGIONAL_MOBILIZATION",
          "date": "2025-09-10",
          "regionId": "DSI-25",
          "subeId": "DSI-25-251",
          "source": "DSİ 25. Bölge Sayfası (Haber/Detay/18350) + İKN: 2021/245903 — sayfa açılamadı, teyit edilmedi",
          "note": "Manyas Ovası Sol Sahil Sulaması İletim Tüneli yüklenicisi.",
          "verified": false
        }
      ],
      "website": "http://arksuas.com.tr",
      "websiteOwner": "Ark Su İnşaat Proje Mühendislik A.Ş.",
      "partnerWebsites": [
        {
          "name": "Ark Su İnşaat Proje Mühendislik A.Ş.",
          "url": "http://arksuas.com.tr"
        },
        {
          "name": "Derinsu Proje İnşaat San. ve Tic. A.Ş.",
          "url": "https://derinsuas.com.tr"
        }
      ]
    },
    {
      "id": "COMP-65",
      "name": "Adesse İnşaat Oto. Tur. Nak. Gıda San. ve Tic. A.Ş.- Esa Turizm İnş. San. ve Tic. Ltd. Şti. İş Ortaklığı",
      "shortName": "Adesse İnşaat & Esa Turizm İş Ort.",
      "hqCity": null,
      "primaryRegions": [
        "DSI-10"
      ],
      "primaryBranches": [
        "DSI-10-101"
      ],
      "workGroups": [
        "A/III"
      ],
      "officialSourceType": "KIK_KURUL_KARARI",
      "verificationSource": "İhale kayıtları: 2023/894949 (EKAP)",
      "discoveredFromDsi": false,
      "dsiSourceUrl": "",
      "dsiProjectTitle": "",
      "webSearchSource": "",
      "signals": [],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-66",
      "name": "Özkar İnşaat Sanayi ve Ticaret A.Ş.",
      "shortName": "Özkar İnşaat A.Ş.",
      "hqCity": "Ankara",
      "workGroups": [
        "A/I"
      ],
      "primaryRegions": [
        "DSI-01"
      ],
      "primaryBranches": [
        "DSI-01-11"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2024/1393925 (ikincil kaynak)",
      "signals": [],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-67",
      "name": "Cesur Kardoğan İnşaat Ltd. Şti. & Cekar Taahhüt İnşaat A.Ş. İş Ortaklığı",
      "shortName": "Cesur Kardoğan & Cekar Taahhüt",
      "hqCity": "Bursa",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-01"
      ],
      "primaryBranches": [
        "DSI-01-11"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2025/2441061 (ikincil kaynak)",
      "signals": [],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-68",
      "name": "B. Ergünler Yol Yapı İnşaat Taahhüt Sanayi ve Ticaret A.Ş.",
      "shortName": "B. Ergünler Yol Yapı A.Ş.",
      "hqCity": "Bursa",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-01"
      ],
      "primaryBranches": [
        "DSI-01-11"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2025/1308203 (ikincil kaynak)",
      "signals": [],
      "website": "https://ergunleryolyapi.com.tr",
      "websiteOwner": "B. Ergünler Yol Yapı İnşaat A.Ş.",
      "partnerWebsites": [
        {
          "name": "B. Ergünler Yol Yapı İnşaat A.Ş.",
          "url": "https://ergunleryolyapi.com.tr"
        }
      ]
    },
    {
      "id": "COMP-69",
      "name": "Kanık İnşaat San. ve Tic. Ltd. Şti. & Lavi İnşaat A.Ş. İş Ortaklığı",
      "shortName": "Kanık İnşaat & Lavi İnşaat",
      "hqCity": "Bursa",
      "workGroups": [
        "A/I"
      ],
      "primaryRegions": [
        "DSI-01"
      ],
      "primaryBranches": [
        "DSI-01-11"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2023/1269532 (ikincil kaynak)",
      "signals": [],
      "website": "https://kanikinsaat.com.tr",
      "websiteOwner": "Kanık İnşaat San. ve Tic. Ltd. Şti.",
      "partnerWebsites": [
        {
          "name": "Kanık İnşaat San. ve Tic. Ltd. Şti.",
          "url": "https://kanikinsaat.com.tr"
        }
      ]
    },
    {
      "id": "COMP-70",
      "name": "Pırlanta Taahhüt İnşaat A.Ş. & Durmaz Yatırım İnşaat A.Ş. İş Ortaklığı",
      "shortName": "Pırlanta Taahhüt & Durmaz Yatırım",
      "hqCity": "Bursa",
      "workGroups": [
        "A/I"
      ],
      "primaryRegions": [
        "DSI-01"
      ],
      "primaryBranches": [
        "DSI-01-11"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2021/250604 (ikincil kaynak)",
      "signals": [],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-71",
      "name": "Derinsu Proje İnşaat Sanayi ve Ticaret A.Ş.",
      "shortName": "Derinsu Proje İnşaat A.Ş.",
      "hqCity": "Ankara / İzmir",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-02"
      ],
      "primaryBranches": [
        "DSI-02-21"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2026/845639 (ikincil kaynak)",
      "signals": [],
      "website": "https://derinsuas.com.tr",
      "websiteOwner": "Derinsu Proje İnşaat San. ve Tic. A.Ş.",
      "partnerWebsites": [
        {
          "name": "Derinsu Proje İnşaat San. ve Tic. A.Ş.",
          "url": "https://derinsuas.com.tr"
        }
      ]
    },
    {
      "id": "COMP-72",
      "name": "Bordo Taahhüt İnşaat A.Ş. & Demir İnşaat San. Tic. Ltd. Şti. İş Ortaklığı",
      "shortName": "Bordo Taahhüt & Demir İnşaat",
      "hqCity": "İzmir",
      "workGroups": [
        "A/I"
      ],
      "primaryRegions": [
        "DSI-02"
      ],
      "primaryBranches": [
        "DSI-02-22"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2024/1219113 (ikincil kaynak)",
      "signals": [],
      "website": "https://bordotaahhut.com.tr",
      "websiteOwner": "Bordo Taahhüt Enerji / İnşaat A.Ş.",
      "partnerWebsites": [
        {
          "name": "Bordo Taahhüt Enerji / İnşaat A.Ş.",
          "url": "https://bordotaahhut.com.tr"
        }
      ]
    },
    {
      "id": "COMP-73",
      "name": "Yasmak İnşaat San. Tic. Ltd. Şti. & Avas İnşaat Ltd. Şti. İş Ortaklığı",
      "shortName": "Yasmak İnşaat & Avas İnşaat",
      "hqCity": "İzmir",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-02"
      ],
      "primaryBranches": [
        "DSI-02-23"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2023/1508531 (ikincil kaynak)",
      "signals": [],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-74",
      "name": "Makro-Tel Mühendislik İnşaat A.Ş. & EMF Yapı San. Tic. Ltd. Şti. İş Ortaklığı",
      "shortName": "Makro-Tel & EMF Yapı",
      "hqCity": null,
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-02"
      ],
      "primaryBranches": [
        "DSI-02-23"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2023/1343500 (ikincil kaynak)",
      "signals": [],
      "website": "https://www.emfyapi.com.tr",
      "websiteOwner": "EMF Yapı San. Tic. Ltd. Şti.",
      "partnerWebsites": [
        {
          "name": "EMF Yapı San. Tic. Ltd. Şti.",
          "url": "https://www.emfyapi.com.tr"
        }
      ]
    },
    {
      "id": "COMP-75",
      "name": "ICC Grup İnşaat Mühendislik Taahhüt San. ve Tic. A.Ş.",
      "shortName": "ICC Grup İnşaat A.Ş.",
      "hqCity": null,
      "workGroups": [
        "A/I"
      ],
      "primaryRegions": [
        "DSI-02"
      ],
      "primaryBranches": [
        "DSI-02-21"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2022/905600 (ikincil kaynak)",
      "signals": [],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-76",
      "name": "Sistem Elektromekanik Tesisler San. ve Tic. A.Ş.",
      "shortName": "Sistem Elektromekanik A.Ş.",
      "hqCity": null,
      "workGroups": [
        "A/I"
      ],
      "primaryRegions": [
        "DSI-03"
      ],
      "primaryBranches": [
        "DSI-03-34"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2023/1117603 (ikincil kaynak)",
      "signals": [],
      "website": "https://www.sistemel.com",
      "websiteOwner": "Sistem Elektromekanik Tesisler San. ve Tic. A.Ş.",
      "partnerWebsites": [
        {
          "name": "Sistem Elektromekanik Tesisler San. ve Tic. A.Ş.",
          "url": "https://www.sistemel.com"
        }
      ]
    },
    {
      "id": "COMP-77",
      "name": "Kayaoğlu İnşaat San. ve Tic. A.Ş. & EMF Yapı San. Tic. Ltd. Şti. İş Ortaklığı",
      "shortName": "Kayaoğlu İnşaat & EMF Yapı",
      "hqCity": null,
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-03"
      ],
      "primaryBranches": [
        "DSI-03-32"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2024/1451314 (ikincil kaynak)",
      "signals": [],
      "website": "https://www.emfyapi.com.tr",
      "websiteOwner": "EMF Yapı San. Tic. Ltd. Şti.",
      "partnerWebsites": [
        {
          "name": "EMF Yapı San. Tic. Ltd. Şti.",
          "url": "https://www.emfyapi.com.tr"
        },
        {
          "name": "Kayaoğlu İnşaat San. ve Tic. A.Ş.",
          "url": "https://www.kayaogluinsaat.com.tr"
        }
      ]
    },
    {
      "id": "COMP-78",
      "name": "Ardam İnsan Kaynakları Hizmetleri Temizlik ve İnşaat San. Tic. Ltd. Şti.",
      "shortName": "Ardam İnşaat Ltd. Şti.",
      "hqCity": null,
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-03",
        "DSI-09"
      ],
      "primaryBranches": [
        "DSI-03-34",
        "DSI-09-94"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2023/1554432 (ikincil kaynak), 2025/1998653 (ikincil kaynak)",
      "signals": [],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-79",
      "name": "Gürsesli İnşaat San. ve Tic. A.Ş. & Güleker İnşaat Taah. Ltd. Şti. İş Ortaklığı",
      "shortName": "Gürsesli İnşaat & Güleker İnşaat",
      "hqCity": "Eskişehir",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-03"
      ],
      "primaryBranches": [
        "DSI-03-31"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2022/1498948 (ikincil kaynak)",
      "signals": [],
      "website": "https://gursesli.com.tr",
      "websiteOwner": "Gürsesli İnşaat Sanayi ve Ticaret A.Ş.",
      "partnerWebsites": [
        {
          "name": "Gürsesli İnşaat Sanayi ve Ticaret A.Ş.",
          "url": "https://gursesli.com.tr"
        },
        {
          "name": "Güleker İnşaat Taah. Ltd. Şti.",
          "url": "https://www.guleker.com.tr"
        }
      ]
    },
    {
      "id": "COMP-80",
      "name": "İnelsan İnşaat Elektrik San. Tic. Ltd. Şti. & Dido-Ray Yapı San. Tic. A.Ş. İş Ortaklığı",
      "shortName": "İnelsan & Dido-Ray İş Ort.",
      "hqCity": "Ankara",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-05"
      ],
      "primaryBranches": [
        "DSI-05-52"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2025/660496 (ikincil kaynak)",
      "signals": [],
      "website": "https://www.inelsan.net",
      "websiteOwner": "İnelsan İnşaat Elektrik Ltd. Şti.",
      "partnerWebsites": [
        {
          "name": "İnelsan İnşaat Elektrik Ltd. Şti.",
          "url": "https://www.inelsan.net"
        },
        {
          "name": "Dido-Ray Yapı San. Tic. A.Ş.",
          "url": "https://didoray.com"
        }
      ]
    },
    {
      "id": "COMP-81",
      "name": "Vestan İnşaat Ticaret ve Sanayi A.Ş.",
      "shortName": "Vestan İnşaat A.Ş.",
      "hqCity": "Ankara",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-05",
        "DSI-15"
      ],
      "primaryBranches": [
        "DSI-05-52",
        "DSI-15-151"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2025/590107 (ikincil kaynak), 2023/839470 (ikincil kaynak)",
      "signals": [],
      "website": "https://www.vestan.com.tr",
      "websiteOwner": "Vestan İnşaat Tic. ve San. A.Ş.",
      "partnerWebsites": [
        {
          "name": "Vestan İnşaat Tic. ve San. A.Ş.",
          "url": "https://www.vestan.com.tr"
        }
      ]
    },
    {
      "id": "COMP-82",
      "name": "Yüksel İnşaat A.Ş. & Simge-Yol İnşaat San. Tic. Ltd. Şti. İş Ortaklığı",
      "shortName": "Yüksel İnşaat & Simge-Yol",
      "hqCity": "Ankara",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-05"
      ],
      "primaryBranches": [
        "DSI-05-52"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2025/2416528 (ikincil kaynak)",
      "signals": [],
      "website": "https://yuksel.net",
      "websiteOwner": "Yüksel İnşaat A.Ş.",
      "partnerWebsites": [
        {
          "name": "Yüksel İnşaat A.Ş.",
          "url": "https://yuksel.net"
        },
        {
          "name": "Simge-Yol İnşaat San. Tic. Ltd. Şti.",
          "url": "https://www.simgeyol.com.tr"
        }
      ]
    },
    {
      "id": "COMP-83",
      "name": "Berak İnşaat Taahhüt Sanayi ve Ticaret A.Ş.",
      "shortName": "Berak İnşaat A.Ş.",
      "hqCity": "Samsun",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-07"
      ],
      "primaryBranches": [
        "DSI-07-71"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2024/472693 (ikincil kaynak)",
      "signals": [],
      "website": "https://berakgroup.com",
      "websiteOwner": "Berak İnşaat Taahhüt A.Ş.",
      "partnerWebsites": [
        {
          "name": "Berak İnşaat Taahhüt A.Ş.",
          "url": "https://berakgroup.com"
        }
      ]
    },
    {
      "id": "COMP-84",
      "name": "Asmet İnşaat San. Tic. A.Ş. & Burka Yapı Enerji San. ve Tic. A.Ş. İş Ortaklığı",
      "shortName": "Asmet & Burka Yapı",
      "hqCity": null,
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-07"
      ],
      "primaryBranches": [
        "DSI-07-71"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2025/1078693 (ikincil kaynak)",
      "signals": [],
      "website": "https://burkayapi.com",
      "websiteOwner": "Burka Yapı Enerji San. ve Tic. A.Ş.",
      "partnerWebsites": [
        {
          "name": "Burka Yapı Enerji San. ve Tic. A.Ş.",
          "url": "https://burkayapi.com"
        },
        {
          "name": "Asmet Yapı / Asmet İnşaat A.Ş.",
          "url": "https://asmetyapi.com.tr"
        }
      ]
    },
    {
      "id": "COMP-85",
      "name": "Parsu Yapı A.Ş. & Ahis Yapı San. ve Tic. Ltd. Şti. İş Ortaklığı",
      "shortName": "Parsu Yapı & Ahis Yapı",
      "hqCity": "Ordu",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-07"
      ],
      "primaryBranches": [
        "DSI-07-75"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2026/1006926 (ikincil kaynak)",
      "signals": [],
      "website": "https://parsu.com.tr",
      "websiteOwner": "Par-SU Yapı A.Ş.",
      "partnerWebsites": [
        {
          "name": "Par-SU Yapı A.Ş.",
          "url": "https://parsu.com.tr"
        }
      ]
    },
    {
      "id": "COMP-86",
      "name": "Burka Yapı Enerji Sanayi ve Ticaret A.Ş.",
      "shortName": "Burka Yapı Enerji A.Ş.",
      "hqCity": null,
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-07"
      ],
      "primaryBranches": [
        "DSI-07-71"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2024/1205350 (ikincil kaynak)",
      "signals": [],
      "website": "https://burkayapi.com",
      "websiteOwner": "Burka Yapı Enerji San. ve Tic. A.Ş.",
      "partnerWebsites": [
        {
          "name": "Burka Yapı Enerji San. ve Tic. A.Ş.",
          "url": "https://burkayapi.com"
        }
      ]
    },
    {
      "id": "COMP-87",
      "name": "Harbiye İnşaat Madencilik A.Ş. & Vestan İnşaat Tic. San. A.Ş. İş Ortaklığı",
      "shortName": "Harbiye & Vestan İş Ort.",
      "hqCity": null,
      "workGroups": [
        "A/V"
      ],
      "primaryRegions": [
        "DSI-09"
      ],
      "primaryBranches": [
        "DSI-09-91"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2023/1355230 (ikincil kaynak)",
      "signals": [],
      "website": "https://www.harbiyeinsaat.com.tr",
      "websiteOwner": "Harbiye İnşaat Madencilik A.Ş.",
      "partnerWebsites": [
        {
          "name": "Harbiye İnşaat Madencilik A.Ş.",
          "url": "https://www.harbiyeinsaat.com.tr"
        },
        {
          "name": "Vestan İnşaat Tic. ve San. A.Ş.",
          "url": "https://www.vestan.com.tr"
        }
      ]
    },
    {
      "id": "COMP-88",
      "name": "Harbiye İnşaat Madencilik A.Ş. & Hayma İnşaat Ltd. Şti. İş Ortaklığı",
      "shortName": "Harbiye & Hayma İnşaat",
      "hqCity": "Elazığ",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-09"
      ],
      "primaryBranches": [
        "DSI-09-91"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2025/2167561 (ikincil kaynak)",
      "signals": [],
      "website": "https://www.harbiyeinsaat.com.tr",
      "websiteOwner": "Harbiye İnşaat Madencilik A.Ş.",
      "partnerWebsites": [
        {
          "name": "Harbiye İnşaat Madencilik A.Ş.",
          "url": "https://www.harbiyeinsaat.com.tr"
        }
      ]
    },
    {
      "id": "COMP-89",
      "name": "Güntoğar Kardeşler İnşaat Taahhüt Ltd. Şti.",
      "shortName": "Güntoğar Kardeşler İnşaat",
      "hqCity": "Elazığ / Bingöl",
      "workGroups": [
        "A/I"
      ],
      "primaryRegions": [
        "DSI-09"
      ],
      "primaryBranches": [
        "DSI-09-94"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2025/1016755 (ikincil kaynak)",
      "signals": [],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-90",
      "name": "Dido-Ray Yapı San. Tic. A.Ş. & İnelsan İnşaat Elektrik San. Tic. Ltd. Şti. İş Ortaklığı",
      "shortName": "Dido-Ray & İnelsan İş Ort.",
      "hqCity": null,
      "workGroups": [
        "A/II"
      ],
      "primaryRegions": [
        "DSI-10"
      ],
      "primaryBranches": [
        "DSI-10-101"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2023/336724 (ikincil kaynak)",
      "signals": [],
      "website": "https://www.inelsan.net",
      "websiteOwner": "İnelsan İnşaat Elektrik Ltd. Şti.",
      "partnerWebsites": [
        {
          "name": "İnelsan İnşaat Elektrik Ltd. Şti.",
          "url": "https://www.inelsan.net"
        },
        {
          "name": "Dido-Ray Yapı San. Tic. A.Ş.",
          "url": "https://didoray.com"
        }
      ]
    },
    {
      "id": "COMP-91",
      "name": "FEMA İnşaat San. Tic. Ltd. Şti. & UNTD İnşaat A.Ş. İş Ortaklığı",
      "shortName": "FEMA & UNTD İnşaat",
      "hqCity": "Diyarbakır",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-10"
      ],
      "primaryBranches": [
        "DSI-10-101"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2026/114873 (ikincil kaynak)",
      "signals": [],
      "website": "https://www.femainsaat.com.tr",
      "websiteOwner": "Fema İnşaat Ticaret A.Ş.",
      "partnerWebsites": [
        {
          "name": "Fema İnşaat Ticaret A.Ş.",
          "url": "https://www.femainsaat.com.tr"
        },
        {
          "name": "UNTD İnşaat A.Ş.",
          "url": "https://www.untdinsaat.com.tr"
        }
      ]
    },
    {
      "id": "COMP-92",
      "name": "Egecan Akaryakıt Tem. Nak. İnş. A.Ş. & Manesol İnşaat Ltd. Şti. İş Ortaklığı",
      "shortName": "Egecan & Manesol İnşaat",
      "hqCity": "Batman",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-10"
      ],
      "primaryBranches": [
        "DSI-10-103"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2023/480987 (ikincil kaynak)",
      "signals": [],
      "website": "https://www.egecanas.com",
      "websiteOwner": "Egecan Akaryakıt Tem. Nak. İnş. A.Ş.",
      "partnerWebsites": [
        {
          "name": "Egecan Akaryakıt Tem. Nak. İnş. A.Ş.",
          "url": "https://www.egecanas.com"
        }
      ]
    },
    {
      "id": "COMP-93",
      "name": "Farsel İnşaat A.Ş. & Baykara Grup İnşaat & Adakale Madencilik A.Ş. İş Ortaklığı",
      "shortName": "Farsel & Baykara & Adakale",
      "hqCity": null,
      "workGroups": [
        "A/I"
      ],
      "primaryRegions": [
        "DSI-10"
      ],
      "primaryBranches": [
        "DSI-10-101"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2022/1046282 (ikincil kaynak)",
      "signals": [],
      "website": "https://adakaleinsaat.com.tr",
      "websiteOwner": "Adakale Madencilik İnşaat A.Ş.",
      "partnerWebsites": [
        {
          "name": "Adakale Madencilik İnşaat A.Ş.",
          "url": "https://adakaleinsaat.com.tr"
        },
        {
          "name": "Farsel İnşaat ve Ticaret A.Ş.",
          "url": "https://farselinsaat.com"
        },
        {
          "name": "Baykara Grup İnşaat",
          "url": "https://www.baykara.com"
        }
      ]
    },
    {
      "id": "COMP-94",
      "name": "K2 Grup İnşaat A.Ş. & Asil İnşaat San. ve Tic. A.Ş. İş Ortaklığı",
      "shortName": "K2 Grup & Asil İnşaat",
      "hqCity": "Ankara",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-11"
      ],
      "primaryBranches": [
        "DSI-11-111"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2025/2490699 (ikincil kaynak)",
      "signals": [],
      "website": "https://www.asilinsaat.com.tr",
      "websiteOwner": "Asil İnşaat San. ve Tic. A.Ş.",
      "partnerWebsites": [
        {
          "name": "Asil İnşaat San. ve Tic. A.Ş.",
          "url": "https://www.asilinsaat.com.tr"
        }
      ]
    },
    {
      "id": "COMP-95",
      "name": "Pars Proje İnşaat San. Tic. A.Ş. & Irmakyol İnşaat A.Ş. İş Ortaklığı",
      "shortName": "Pars Proje & Irmakyol",
      "hqCity": null,
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-11"
      ],
      "primaryBranches": [
        "DSI-11-112"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2025/1352148 (ikincil kaynak)",
      "signals": [],
      "website": "https://parsprojeyapi.com",
      "websiteOwner": "Pars Proje İnşaat A.Ş.",
      "partnerWebsites": [
        {
          "name": "Pars Proje İnşaat A.Ş.",
          "url": "https://parsprojeyapi.com"
        }
      ]
    },
    {
      "id": "COMP-96",
      "name": "Antsu Mühendislik İnşaat Ltd. Şti. & Ferak İnşaat Ltd. Şti. İş Ortaklığı",
      "shortName": "Antsu & Ferak İnşaat",
      "hqCity": "Antalya",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-13"
      ],
      "primaryBranches": [
        "DSI-13-131"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2023/506376 (ikincil kaynak)",
      "signals": [],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-97",
      "name": "Ustaca İnşaat Ltd. Şti. & Grup Lider İnşaat A.Ş. & Bulden İnşaat İş Ortaklığı",
      "shortName": "Ustaca & Grup Lider & Bulden",
      "hqCity": "Antalya",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-13"
      ],
      "primaryBranches": [
        "DSI-13-131"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2023/664339 (ikincil kaynak)",
      "signals": [],
      "website": "https://gruplider.com.tr",
      "websiteOwner": "Grup Lider İnşaat A.Ş.",
      "partnerWebsites": [
        {
          "name": "Grup Lider İnşaat A.Ş.",
          "url": "https://gruplider.com.tr"
        }
      ]
    },
    {
      "id": "COMP-98",
      "name": "Ilıcak Proje İnşaat A.Ş. & Ceren İnşaat Taahhüt Ltd. Şti. İş Ortaklığı",
      "shortName": "Ilıcak Proje & Ceren İnşaat",
      "hqCity": "Antalya",
      "workGroups": [
        "B/C/D"
      ],
      "primaryRegions": [
        "DSI-13"
      ],
      "primaryBranches": [
        "DSI-13-131"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2023/1503987 (ikincil kaynak)",
      "signals": [],
      "website": "https://cereninsaatvan.com.tr",
      "websiteOwner": "Ceren İnşaat Taahhüt Ltd. Şti.",
      "partnerWebsites": [
        {
          "name": "Ceren İnşaat Taahhüt Ltd. Şti.",
          "url": "https://cereninsaatvan.com.tr"
        }
      ]
    },
    {
      "id": "COMP-99",
      "name": "Altek Grup İnşaat Madencilik Ltd. Şti. & Mehmet Karanfil İş Ortaklığı",
      "shortName": "Altek Grup & Mehmet Karanfil",
      "hqCity": "İstanbul",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-14"
      ],
      "primaryBranches": [
        "DSI-14-142"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2023/1083354 (ikincil kaynak)",
      "signals": [],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-100",
      "name": "Özgür Ünal — Altea İnşaat A.Ş.",
      "shortName": "Özgür Ünal (Altea İnşaat)",
      "hqCity": "İstanbul",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-14"
      ],
      "primaryBranches": [
        "DSI-14-142"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2024/1529207 (ikincil kaynak)",
      "signals": [],
      "website": "https://www.alteamuhendislik.com.tr",
      "websiteOwner": "Altea İnşaat / Mühendislik",
      "partnerWebsites": [
        {
          "name": "Altea İnşaat / Mühendislik",
          "url": "https://www.alteamuhendislik.com.tr"
        }
      ]
    },
    {
      "id": "COMP-101",
      "name": "Özden Yel & Ataş Mühendislik Harita İmar Planlama İnş. Ltd. Şti. İş Ortaklığı",
      "shortName": "Özden Yel & Ataş Mühendislik",
      "hqCity": "İstanbul",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-14"
      ],
      "primaryBranches": [
        "DSI-14-141"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2025/2198370 (ikincil kaynak)",
      "signals": [],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-102",
      "name": "Ahmet Tenşi & Zer Mühendislik Proje Danışmanlık & Evren Çetin İş Ortaklığı",
      "shortName": "Ahmet Tenşi & Zer Müh. & Evren Çetin",
      "hqCity": "İstanbul",
      "workGroups": [
        "A/I"
      ],
      "primaryRegions": [
        "DSI-14"
      ],
      "primaryBranches": [
        "DSI-14-141"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2020/677523 (ikincil kaynak)",
      "signals": [],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-103",
      "name": "Öz Er-Ka İnşaat Turizm Elektrik Taahhüt Tic. ve San. A.Ş.",
      "shortName": "Öz Er-Ka İnşaat A.Ş.",
      "hqCity": "Şanlıurfa",
      "workGroups": [
        "A/I"
      ],
      "primaryRegions": [
        "DSI-15"
      ],
      "primaryBranches": [
        "DSI-15-151"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2023/1344884 (ikincil kaynak)",
      "signals": [],
      "website": "https://ozerka.com.tr",
      "websiteOwner": "Öz Er-Ka İnşaat A.Ş.",
      "partnerWebsites": [
        {
          "name": "Öz Er-Ka İnşaat A.Ş.",
          "url": "https://ozerka.com.tr"
        }
      ]
    },
    {
      "id": "COMP-104",
      "name": "Mehmet Güneş İnşaat Yatırım San. ve Tic. A.Ş.",
      "shortName": "Mehmet Güneş İnşaat A.Ş.",
      "hqCity": "Şanlıurfa",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-15"
      ],
      "primaryBranches": [
        "DSI-15-152"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2025/928140 (ikincil kaynak)",
      "signals": [],
      "website": "https://www.gunesholding.com.tr",
      "websiteOwner": "Güneş Holding (Mehmet Güneş İnşaat A.Ş.)",
      "partnerWebsites": [
        {
          "name": "Güneş Holding (Mehmet Güneş İnşaat A.Ş.)",
          "url": "https://www.gunesholding.com.tr"
        }
      ]
    },
    {
      "id": "COMP-105",
      "name": "İntes Grup İnşaat A.Ş. & Özbek İnşaat Taah. Ltd. Şti. & Muzaffer Kaygın İş Ortaklığı",
      "shortName": "İntes & Özbek & Muzaffer Kaygın",
      "hqCity": "Şanlıurfa",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-15"
      ],
      "primaryBranches": [
        "DSI-15-151"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2023/893118 (ikincil kaynak)",
      "signals": [],
      "website": "https://ozbekinsaat.com",
      "websiteOwner": "Özbek İnşaat Taahhüt San. ve Tic. Ltd. Şti.",
      "partnerWebsites": [
        {
          "name": "Özbek İnşaat Taahhüt San. ve Tic. Ltd. Şti.",
          "url": "https://ozbekinsaat.com"
        },
        {
          "name": "İntes Grup İnşaat ve Ticaret A.Ş.",
          "url": "https://www.intesgrup.com.tr"
        }
      ]
    },
    {
      "id": "COMP-106",
      "name": "Maktaş Tarım Ürünleri İnşaat Taahhüt A.Ş.",
      "shortName": "Maktaş Tarım İnşaat A.Ş.",
      "hqCity": "Mardin",
      "workGroups": [
        "A/II"
      ],
      "primaryRegions": [
        "DSI-16"
      ],
      "primaryBranches": [
        "DSI-16-161"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2024/366099 (ikincil kaynak)",
      "signals": [],
      "website": "https://www.maktasinsaat.com",
      "websiteOwner": "Maktaş İnşaat A.Ş.",
      "partnerWebsites": [
        {
          "name": "Maktaş İnşaat A.Ş.",
          "url": "https://www.maktasinsaat.com"
        }
      ]
    },
    {
      "id": "COMP-107",
      "name": "Vehbi Koç İnşaat Ltd. Şti. & Egegrup İnşaat A.Ş. İş Ortaklığı",
      "shortName": "Vehbi Koç & Egegrup",
      "hqCity": null,
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-16"
      ],
      "primaryBranches": [
        "DSI-16-161"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2021/163401 (ikincil kaynak)",
      "signals": [],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-108",
      "name": "Ali Demirok İnşaat & DMK İnşaat Mühendislik Ltd. Şti. İş Ortaklığı",
      "shortName": "Ali Demirok & DMK İnşaat",
      "hqCity": "Sivas",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-19"
      ],
      "primaryBranches": [
        "DSI-19-191"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2024/695484 (ikincil kaynak)",
      "signals": [],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-109",
      "name": "Baytimur İnşaat A.Ş.",
      "shortName": "Baytimur İnşaat A.Ş.",
      "hqCity": "Sivas",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-19"
      ],
      "primaryBranches": [
        "DSI-19-191"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2023/376735 (ikincil kaynak)",
      "signals": [],
      "website": "https://baytimurinsaat.com",
      "websiteOwner": "Baytimur İnşaat A.Ş.",
      "partnerWebsites": [
        {
          "name": "Baytimur İnşaat A.Ş.",
          "url": "https://baytimurinsaat.com"
        }
      ]
    },
    {
      "id": "COMP-110",
      "name": "BNB İnşaat Taahhüt Sanayi ve Ticaret A.Ş.",
      "shortName": "BNB İnşaat A.Ş.",
      "hqCity": "Zonguldak",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-23"
      ],
      "primaryBranches": [
        "DSI-23-232"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2025/1533483 (ikincil kaynak)",
      "signals": [],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-111",
      "name": "Atılım İnşaat Taahhüt San. ve Tic. Ltd. Şti.",
      "shortName": "Atılım İnşaat Ltd. Şti.",
      "hqCity": "Kastamonu / Ankara",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-23"
      ],
      "primaryBranches": [
        "DSI-23-231"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2026/1415726 (ikincil kaynak)",
      "signals": [],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-112",
      "name": "Belbeton Beton Elemanları A.Ş. & Barutçuoğlu İnşaat Ltd. Şti. & Bilsezer İnşaat Ltd. Şti. İş Ortaklığı",
      "shortName": "Belbeton & Barutçuoğlu & Bilsezer",
      "hqCity": "Kastamonu",
      "workGroups": [
        "B/C/D"
      ],
      "primaryRegions": [
        "DSI-23"
      ],
      "primaryBranches": [
        "DSI-23-231"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2023/326847 (ikincil kaynak)",
      "signals": [],
      "website": "https://belbeton.com.tr",
      "websiteOwner": "Belbeton Beton Elemanları A.Ş.",
      "partnerWebsites": [
        {
          "name": "Belbeton Beton Elemanları A.Ş.",
          "url": "https://belbeton.com.tr"
        },
        {
          "name": "Barutçuoğlu Grup / İnşaat",
          "url": "https://barutcuoglugrup.com"
        },
        {
          "name": "Bilsezer İnşaat Ltd. Şti.",
          "url": "https://www.bilsezer.com"
        }
      ]
    },
    {
      "id": "COMP-113",
      "name": "Sahara İnşaat Ltd. Şti. & NKD İnşaat A.Ş. İş Ortaklığı",
      "shortName": "Sahara & NKD İnşaat",
      "hqCity": "Ardahan",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-24"
      ],
      "primaryBranches": [
        "DSI-24-243"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2022/1496807 (ikincil kaynak)",
      "signals": [],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-114",
      "name": "Hür Yıldız İnşaat Taahhüt Ltd. Şti.",
      "shortName": "Hür Yıldız İnşaat",
      "hqCity": "Kars",
      "workGroups": [
        "A/I"
      ],
      "primaryRegions": [
        "DSI-24"
      ],
      "primaryBranches": [
        "DSI-24-243"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2024/1745030 (ikincil kaynak)",
      "signals": [],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-115",
      "name": "Taşkın Harita İnşaat Ltd. Şti. & Kasmet İnşaat & Mardest İnşaat A.Ş. İş Ortaklığı",
      "shortName": "Taşkın Harita & Kasmet & Mardest",
      "hqCity": "Kars",
      "workGroups": [
        "A/I"
      ],
      "primaryRegions": [
        "DSI-24"
      ],
      "primaryBranches": [
        "DSI-24-241"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2023/943468 (ikincil kaynak)",
      "signals": [],
      "website": "https://asmetyapi.com.tr",
      "websiteOwner": "Asmet Yapı / Asmet İnşaat A.Ş.",
      "partnerWebsites": [
        {
          "name": "Asmet Yapı / Asmet İnşaat A.Ş.",
          "url": "https://asmetyapi.com.tr"
        }
      ]
    },
    {
      "id": "COMP-116",
      "name": "Dirgün İnşaat Taahhüt San. ve Tic. Ltd. Şti.",
      "shortName": "Dirgün İnşaat",
      "hqCity": "Kars / Ankara",
      "workGroups": [
        "A/I"
      ],
      "primaryRegions": [
        "DSI-24"
      ],
      "primaryBranches": [
        "DSI-24-241"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2023/1196034 (ikincil kaynak)",
      "signals": [],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-117",
      "name": "Yılmazlar İnşaat Taahhüt San. ve Tic. Ltd. Şti.",
      "shortName": "Yılmazlar İnşaat",
      "hqCity": "Artvin",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-26"
      ],
      "primaryBranches": [
        "DSI-26-261"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2023/418034 (ikincil kaynak)",
      "signals": [],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-118",
      "name": "Binbay Yapı İnşaat A.Ş. & Harbiye İnşaat Madencilik A.Ş. İş Ortaklığı",
      "shortName": "Binbay Yapı & Harbiye İnşaat",
      "hqCity": "Hatay",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-26"
      ],
      "primaryBranches": [
        "DSI-26-261"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2023/1314188 (ikincil kaynak)",
      "signals": [],
      "website": "https://www.harbiyeinsaat.com.tr",
      "websiteOwner": "Harbiye İnşaat Madencilik A.Ş.",
      "partnerWebsites": [
        {
          "name": "Harbiye İnşaat Madencilik A.Ş.",
          "url": "https://www.harbiyeinsaat.com.tr"
        },
        {
          "name": "Binbay Yapı İnşaat A.Ş.",
          "url": "https://www.binbayyapi.com.tr"
        }
      ]
    },
    {
      "id": "COMP-119",
      "name": "ADM Mimarlık Mühendislik İnşaat A.Ş. & Royal Group İnşaat İş Ortaklığı",
      "shortName": "ADM Mimarlık & Royal Group",
      "hqCity": "Artvin",
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-26"
      ],
      "primaryBranches": [
        "DSI-26-261"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2023/957531 (ikincil kaynak)",
      "signals": [],
      "website": "",
      "partnerWebsites": []
    },
    {
      "id": "COMP-120",
      "name": "Limak İnşaat Sanayi ve Ticaret A.Ş.",
      "shortName": "Limak İnşaat A.Ş.",
      "hqCity": "İstanbul",
      "workGroups": [
        "A/I"
      ],
      "primaryRegions": [
        "DSI-GM"
      ],
      "primaryBranches": [
        "DSI-GM-BARAJ"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2026/1019891 (ikincil kaynak)",
      "signals": [],
      "website": "https://www.limak.com.tr",
      "websiteOwner": "Limak Holding / Limak İnşaat A.Ş.",
      "partnerWebsites": [
        {
          "name": "Limak Holding / Limak İnşaat A.Ş.",
          "url": "https://www.limak.com.tr"
        }
      ]
    },
    {
      "id": "COMP-121",
      "name": "Maksima Elektrik Enerji İnşaat San. ve Tic. A.Ş.",
      "shortName": "Maksima Elektrik İnşaat A.Ş.",
      "hqCity": null,
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-GM"
      ],
      "primaryBranches": [
        "DSI-GM-SULAMA"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2023/1290507 (ikincil kaynak)",
      "signals": [],
      "website": "https://maksima.com.tr",
      "websiteOwner": "Maksima Elektrik Enerji İnşaat A.Ş.",
      "partnerWebsites": [
        {
          "name": "Maksima Elektrik Enerji İnşaat A.Ş.",
          "url": "https://maksima.com.tr"
        }
      ]
    },
    {
      "id": "COMP-122",
      "name": "Seza İnşaat A.Ş. & Maksima Elektrik A.Ş. & Mustafa Ekşi İnşaat Ltd. Şti. & Açılım İnşaat Ltd. Şti. İş Ortaklığı",
      "shortName": "Seza & Maksima & Mustafa Ekşi & Açılım",
      "hqCity": null,
      "workGroups": [
        "A/I"
      ],
      "primaryRegions": [
        "DSI-GM"
      ],
      "primaryBranches": [
        "DSI-GM-BARAJ"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2020/571125 (ikincil kaynak)",
      "signals": [],
      "website": "https://maksima.com.tr",
      "websiteOwner": "Maksima Elektrik Enerji İnşaat A.Ş.",
      "partnerWebsites": [
        {
          "name": "Maksima Elektrik Enerji İnşaat A.Ş.",
          "url": "https://maksima.com.tr"
        },
        {
          "name": "Seza İnşaat A.Ş.",
          "url": "https://www.sezainsaat.com"
        },
        {
          "name": "Mustafa Ekşi İnşaat Ltd. Şti.",
          "url": "https://www.mustafaeksi.com.tr"
        },
        {
          "name": "Açılım İnşaat Ltd. Şti.",
          "url": "https://www.acilim.com.tr"
        }
      ]
    },
    {
      "id": "COMP-123",
      "name": "Erdo Hafriyat Nakliyat Taahhüt Tic. Ltd. Şti.",
      "shortName": "Erdo Hafriyat",
      "hqCity": null,
      "workGroups": [
        "A/I"
      ],
      "primaryRegions": [
        "DSI-09"
      ],
      "primaryBranches": [
        "DSI-09-92"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2025/2359886 (ikincil kaynak)",
      "dsiSourceUrl": "https://bolge09.dsi.gov.tr/Ihale/Detay/16955",
      "dsiRegionId": "DSI-09",
      "dsiSubeId": "DSI-09-92",
      "dsiSubeName": "DSİ 92. Şube Müdürlüğü (Malatya)",
      "dsiProjectTitle": "Malatya-Doğanyol Kutan (HİS) Göleti Yapım İşi",
      "webSearchSource": "https://ekap.kik.gov.tr/EKAP/Ortak/IhaleArama/index.html",
      "relatedIkn": "2025/2359886",
      "contractAmountTL": 83827102,
      "discoveredFromDsi": true,
      "website": "",
      "partnerWebsites": [],
      "notes": "Malatya Doğanyol Kutan (HİS) Göleti yapım işini 118.297.428,31 TL yaklaşık maliyet üzerinden 83.827.102,00 TL sözleşme bedeliyle üstlendi.",
      "signals": []
    },
    {
      "id": "COMP-124",
      "name": "İlgiz İnşaat ve Tic. A.Ş. & MNS Grup İnşaat Taahhüt İş Ortaklığı",
      "shortName": "İlgiz İnşaat & MNS Grup",
      "hqCity": null,
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-13"
      ],
      "primaryBranches": [
        "DSI-13-131"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2025/2388890 (ikincil kaynak)",
      "dsiSourceUrl": "https://bolge13.dsi.gov.tr/Ihale/Detay/16950",
      "dsiRegionId": "DSI-13",
      "dsiSubeId": "DSI-13-131",
      "dsiSubeName": "DSİ 131. Şube Müdürlüğü (Antalya)",
      "dsiProjectTitle": "Antalya Gazipaşa Ovası Sulaması İkmali Tamamlama Yapım İşi",
      "webSearchSource": "https://ekap.kik.gov.tr/EKAP/Ortak/IhaleArama/index.html",
      "relatedIkn": "2025/2388890",
      "contractAmountTL": 331984440,
      "discoveredFromDsi": true,
      "website": "",
      "partnerWebsites": [],
      "notes": "Antalya Gazipaşa Ovası Sulaması İkmali Tamamlama işini 449.992.201,39 TL yaklaşık maliyet üzerinden 331.984.440,00 TL sözleşme bedeliyle üstlendi.",
      "signals": []
    },
    {
      "id": "COMP-125",
      "name": "Bilal Şahin & Eryuse Yapı İşleri İnşaat İş Ortaklığı",
      "shortName": "Bilal Şahin & Eryuse Yapı",
      "hqCity": null,
      "workGroups": [
        "A/II"
      ],
      "primaryRegions": [
        "DSI-13"
      ],
      "primaryBranches": [
        "DSI-13-131"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2025/2358052 (ikincil kaynak)",
      "dsiSourceUrl": "https://bolge13.dsi.gov.tr/Ihale/Detay/16947",
      "dsiRegionId": "DSI-13",
      "dsiSubeId": "DSI-13-131",
      "dsiSubeName": "DSİ 131. Şube Müdürlüğü (Antalya)",
      "dsiProjectTitle": "Antalya-İbradı İlçe Merkezi 2. Kısım Taşkın Kontrol Yapım İşi",
      "webSearchSource": "https://ekap.kik.gov.tr/EKAP/Ortak/IhaleArama/index.html",
      "relatedIkn": "2025/2358052",
      "contractAmountTL": 20668000,
      "discoveredFromDsi": true,
      "website": "",
      "partnerWebsites": [],
      "notes": "Antalya-İbradı İlçe Merkezi 2. Kısım Taşkın Kontrol işini 26.997.529,83 TL yaklaşık maliyet üzerinden 20.668.000,00 TL sözleşme bedeliyle üstlendi.",
      "signals": []
    },
    {
      "id": "COMP-126",
      "name": "Mehmet Ali Ceyhan İnşaat Müh. Müt. San. Tic. Ltd. Şti.",
      "shortName": "Mehmet Ali Ceyhan İnşaat",
      "hqCity": null,
      "workGroups": [
        "A/II"
      ],
      "primaryRegions": [
        "DSI-04"
      ],
      "primaryBranches": [
        "DSI-04-43"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2025/1794836 (ikincil kaynak)",
      "dsiSourceUrl": "https://bolge04.dsi.gov.tr/Ihale/IhaleListe",
      "dsiRegionId": "DSI-04",
      "dsiSubeId": "DSI-04-43",
      "dsiSubeName": "DSİ 43. Şube Müdürlüğü (Niğde)",
      "dsiProjectTitle": "Niğde Ulukışla Ovacık Köyü Taşkın Koruma Yapım İşi",
      "webSearchSource": "https://ekap.kik.gov.tr/EKAP/Ortak/IhaleArama/index.html",
      "relatedIkn": "2025/1794836",
      "contractAmountTL": 25992500,
      "discoveredFromDsi": true,
      "website": "",
      "partnerWebsites": [],
      "notes": "Niğde Ulukışla Ovacık Köyü Taşkın Koruma işini 34.419.761,00 TL yaklaşık maliyet üzerinden 25.992.500,00 TL sözleşme bedeliyle kazandı.",
      "signals": []
    },
    {
      "id": "COMP-127",
      "name": "Ema Gürün İnşaat",
      "shortName": "Ema Gürün İnşaat",
      "hqCity": null,
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-02"
      ],
      "primaryBranches": [
        "DSI-02-22"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2025/2059062 (ikincil kaynak)",
      "dsiSourceUrl": "https://bolge02.dsi.gov.tr/Ihale/IhaleListe",
      "dsiRegionId": "DSI-02",
      "dsiSubeId": "DSI-02-22",
      "dsiSubeName": "DSİ 22. Şube Müdürlüğü (Manisa)",
      "dsiProjectTitle": "Manisa-Demirci Alaağaç Göleti Sulaması Yapım İşi",
      "webSearchSource": "https://ekap.kik.gov.tr/EKAP/Ortak/IhaleArama/index.html",
      "relatedIkn": "2025/2059062",
      "contractAmountTL": 127739541.52,
      "discoveredFromDsi": true,
      "website": "",
      "partnerWebsites": [],
      "notes": "DSİ 2. Bölge Manisa-Demirci Alaağaç Göleti Sulaması işini 159.794.658,76 TL yaklaşık maliyet üzerinden 127.739.541,52 TL sözleşme bedeliyle üstlendi.",
      "signals": []
    },
    {
      "id": "COMP-128",
      "name": "Argesan İnşaat",
      "shortName": "Argesan İnşaat",
      "hqCity": null,
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-20"
      ],
      "primaryBranches": [
        "DSI-20-201"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2022/1195895 (ikincil kaynak)",
      "dsiSourceUrl": "https://bolge20.dsi.gov.tr/Ihale/Detay/7849",
      "dsiRegionId": "DSI-20",
      "dsiSubeId": "DSI-20-201",
      "dsiSubeName": "DSİ 201. Şube Müdürlüğü (Kahramanmaraş)",
      "dsiProjectTitle": "Kahramanmaraş-Türkoğlu Kızıliniş Göleti Sulaması Yenilemesi Yapım İşi",
      "webSearchSource": "https://ekap.kik.gov.tr/EKAP/Ortak/IhaleArama/index.html",
      "relatedIkn": "2022/1195895",
      "contractAmountTL": 26621000,
      "discoveredFromDsi": true,
      "website": "",
      "partnerWebsites": [],
      "notes": "Kahramanmaraş-Türkoğlu Kızıliniş Göleti Sulaması Yenilemesi işini 35.251.521,95 TL yaklaşık maliyet üzerinden 26.621.000,00 TL sözleşme bedeliyle kazandı.",
      "signals": []
    },
    {
      "id": "COMP-129",
      "name": "Fikri Demirtaş",
      "shortName": "Fikri Demirtaş",
      "hqCity": null,
      "workGroups": [
        "A/II"
      ],
      "primaryRegions": [
        "DSI-18"
      ],
      "primaryBranches": [
        "DSI-18-181"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2024/700713 (ikincil kaynak)",
      "dsiSourceUrl": "https://bolge18.dsi.gov.tr/Ihale/IhaleListe",
      "dsiRegionId": "DSI-18",
      "dsiSubeId": "DSI-18-181",
      "dsiSubeName": "DSİ 181. Şube Müdürlüğü (Isparta)",
      "dsiProjectTitle": "DSİ 181. Şube (Isparta) Taşkın ve Kurutma Tesisleri Onarımı (2024)",
      "webSearchSource": "https://ekap.kik.gov.tr/EKAP/Ortak/IhaleArama/index.html",
      "relatedIkn": "2024/700713",
      "contractAmountTL": 21457311.18,
      "discoveredFromDsi": true,
      "website": "",
      "partnerWebsites": [],
      "notes": "DSİ 181. Şube (Isparta) Taşkın ve Kurutma Tesisleri Onarımı işini 24.572.129,79 TL yaklaşık maliyet üzerinden 21.457.311,18 TL sözleşme bedeliyle üstlendi.",
      "signals": []
    },
    {
      "id": "COMP-130",
      "name": "Varyant Proje Mühendislik İnşaat Ltd. Şti.",
      "shortName": "Varyant Proje",
      "hqCity": null,
      "workGroups": [
        "A/I"
      ],
      "primaryRegions": [
        "DSI-20"
      ],
      "primaryBranches": [
        "DSI-20-202"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2021/683053 (ikincil kaynak)",
      "dsiSourceUrl": "https://bolge20.dsi.gov.tr/Ihale/IhaleListe",
      "dsiRegionId": "DSI-20",
      "dsiSubeId": "DSI-20-202",
      "dsiSubeName": "DSİ 202. Şube Müdürlüğü (Gaziantep)",
      "dsiProjectTitle": "Gaziantep-Merkez Yamaçoba Göleti Yükseltilmesi ve Sulaması Yapım İşi",
      "webSearchSource": "https://ekap.kik.gov.tr/EKAP/Ortak/IhaleArama/index.html",
      "relatedIkn": "2021/683053",
      "contractAmountTL": 71830154.34,
      "discoveredFromDsi": true,
      "website": "",
      "partnerWebsites": [],
      "notes": "Gaziantep-Merkez Yamaçoba Göleti Yükseltilmesi ve Sulaması işini 62.480.968,01 TL yaklaşık maliyet üzerinden 71.830.154,34 TL sözleşme bedeliyle kazandı.",
      "signals": []
    },
    {
      "id": "COMP-131",
      "name": "MRN Yapı İnşaat",
      "shortName": "MRN Yapı İnşaat",
      "hqCity": null,
      "workGroups": [
        "A/III"
      ],
      "primaryRegions": [
        "DSI-06"
      ],
      "primaryBranches": [
        "DSI-06-62"
      ],
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İhale kayıtları: 2019/309768 (ikincil kaynak)",
      "dsiSourceUrl": "https://bolge06.dsi.gov.tr/Ihale/Detay/4588",
      "dsiRegionId": "DSI-06",
      "dsiSubeId": "DSI-06-62",
      "dsiSubeName": "DSİ 62. Şube Müdürlüğü (Mersin)",
      "dsiProjectTitle": "Mersin-Gülnar Yassıbağ Göleti Sulaması İkmali Yapım İşi",
      "webSearchSource": "https://ekap.kik.gov.tr/EKAP/Ortak/IhaleArama/index.html",
      "relatedIkn": "2019/309768",
      "contractAmountTL": 27523759.8,
      "discoveredFromDsi": true,
      "website": "",
      "partnerWebsites": [],
      "notes": "Mersin-Gülnar Yassıbağ Göleti Sulaması İkmali işini 37.262.856,64 TL yaklaşık maliyet üzerinden 27.523.759,80 TL sözleşme bedeliyle tamamladı.",
      "signals": []
    }
  ],
  "tenders": [
    {
      "id": "TND-2026-1493283",
      "ikn": "2026/1493283",
      "kikDecisionNo": null,
      "title": "DSİ 19. Bölge Müdürlüğü (Sivas) 191. Şube ve Bölge Hizmet Binaları ile Tesisleri Yapımı İşi",
      "regionId": "DSI-19",
      "subeId": "DSI-19-191",
      "subeName": "DSİ 191. Şube Müdürlüğü (Sivas)",
      "workGroup": "B/C/D",
      "date": "2026-09-23",
      "approxCost": 1377960318.69,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber / Diyosis / Yatırımlar — EKAP İKN: 2026/1493283 (Pazarlık 21/b, İhale: 20.08.2026, Sözleşme: 23.09.2026). Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-50",
      "bids": [
        {
          "competitorId": "COMP-50",
          "amount": 1190058053,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2026-21102",
      "ikn": "2026/721102",
      "kikDecisionNo": null,
      "title": "Aydın Kuşadası-Söke Sarıçay İçme Suyu Barajı Enerji Nakil Hattı (ENH) Deplasesi ve Tesisleri Yapım İşi",
      "regionId": "DSI-21",
      "subeId": "DSI-21-211",
      "subeName": "DSİ 211. Şube Müdürlüğü (Aydın)",
      "workGroup": "A/I",
      "date": "2026-08-25",
      "approxCost": null,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İnternet araması, İKN: 2026/721102. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-51",
      "bids": [
        {
          "competitorId": "COMP-51",
          "amount": 367842188,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2025-1043449",
      "ikn": "2025/1043449",
      "kikDecisionNo": null,
      "title": "Fırat 2. Kısım Arazi Toplulaştırma ve Tarla İçi Geliştirme Hizmetleri Projesi (Şanlıurfa Viranşehir 13.000 Hektar AT ve TİGH)",
      "regionId": "DSI-15",
      "subeId": "DSI-15-151",
      "subeName": "DSİ 151. Şube Müdürlüğü (Şanlıurfa / Viranşehir)",
      "workGroup": "A/III",
      "date": "2025-08-26",
      "approxCost": 249942790.41,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "ADTA_EXPLAIN",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İnternet araması, İKN: 2025/1043449. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-49",
      "bids": [
        {
          "competitorId": "COMP-49",
          "amount": 159475100,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2024-1911692",
      "ikn": "2024/1911692",
      "kikDecisionNo": null,
      "title": "Rize-Merkez Salarha Deresi ve Yan Kollar 3. Kısım Taşkın Koruma İnşaatı Yapım İşi",
      "regionId": "DSI-22",
      "subeId": "DSI-22-224",
      "subeName": "DSİ 224. Şube Müdürlüğü (Rize)",
      "workGroup": "A/III",
      "date": "2025-02-05",
      "approxCost": 186884817.86,
      "nCoeff": 1,
      "reportedBoundaryValue": 124507493.99,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "Taahhüt Haber bülteni, 06.02.2025 (ihale: 05.02.2025, İKN: 2024/1911692). Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": null,
      "bids": [
        {
          "competitorId": "COMP-42",
          "amount": 122476000.53,
          "isValid": true
        },
        {
          "competitorId": "COMP-43",
          "amount": 122518943.05,
          "isValid": true
        },
        {
          "competitorId": "COMP-44",
          "amount": 123139253,
          "isValid": true
        },
        {
          "competitorId": "COMP-41",
          "amount": 124921820.8,
          "isValid": true
        }
      ],
      "dataNote": "Bültendeki teklif listesinden alındı; sözleşmenin kimle imzalandığı doğrulanmadı.",
      "allBidAmounts": [
        119908311,
        121346609,
        121933495.5,
        122290053.53,
        122476000.53,
        122518943.05,
        123139253,
        123287459,
        123686860.96,
        124346449.64,
        124921820.8,
        124935517.85,
        127216259.7,
        128671448.6,
        129818740,
        132721540.25,
        133206692.25,
        133745223.14,
        133844533,
        138561000,
        140000000,
        144733000,
        149353353.53,
        161000000,
        163576414,
        166202795
      ]
    },
    {
      "id": "TND-2024-1911693",
      "ikn": "2024/1911693",
      "kikDecisionNo": null,
      "title": "Rize-Güneysu Potamya Deresi Yan Dereleri 4. Kısım Taşkın Koruma İnşaatı Yapım İşi",
      "regionId": "DSI-22",
      "subeId": "DSI-22-224",
      "subeName": "DSİ 224. Şube Müdürlüğü (Rize)",
      "workGroup": "A/III",
      "date": "2025-02-05",
      "approxCost": 183092948.28,
      "nCoeff": 1,
      "reportedBoundaryValue": 123410424.99,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "Taahhüt Haber bülteni, 06.02.2025 (ihale: 05.02.2025, İKN: 2024/1911693). Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": null,
      "bids": [
        {
          "competitorId": "COMP-43",
          "amount": 119814121.13,
          "isValid": true
        },
        {
          "competitorId": "COMP-44",
          "amount": 120500476.15,
          "isValid": true
        },
        {
          "competitorId": "COMP-42",
          "amount": 123725308.4,
          "isValid": true
        },
        {
          "competitorId": "COMP-41",
          "amount": 127727525.64,
          "isValid": true
        }
      ],
      "dataNote": "Bültendeki teklif listesinden alındı; sözleşmenin kimle imzalandığı doğrulanmadı.",
      "allBidAmounts": [
        110883089.45,
        117377835.15,
        119233721.1,
        119814121.13,
        120500476.15,
        122194366.16,
        122253000,
        123725308.4,
        126218844.91,
        126480000,
        127433770.96,
        127569475.54,
        127727525.64,
        127902596,
        128000000,
        128661061,
        128889166.25,
        130431391.65,
        130599974.28,
        131016493.86,
        131427048.65,
        132353353.53,
        135914024.09,
        139333000,
        158456660.15,
        160423509
      ]
    },
    {
      "id": "TND-2024-1792851",
      "ikn": "2024/1792851",
      "kikDecisionNo": null,
      "title": "DSİ 4. Bölge (41. Şube Konya) İşletmedeki Taşkın Kontrol Tesislerinde Yetersiz Geçiş Yapılarının Yenilenmesi 2. Kısım Yapım İşi",
      "regionId": "DSI-04",
      "subeId": "DSI-04-41",
      "subeName": "DSİ 41. Şube Müdürlüğü (Konya)",
      "workGroup": "A/III",
      "date": "2025-02-05",
      "approxCost": 49979234.63,
      "nCoeff": 1,
      "reportedBoundaryValue": 39176077.42,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "Taahhüt Haber bülteni, 06.02.2025 (ihale: 05.02.2025, İKN: 2024/1792851). Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": null,
      "bids": [
        {
          "competitorId": "COMP-45",
          "amount": 42699178,
          "isValid": true
        },
        {
          "competitorId": "COMP-46",
          "amount": 42819600,
          "isValid": true
        }
      ],
      "dataNote": "Bültendeki teklif listesinden alındı; sözleşmenin kimle imzalandığı doğrulanmadı.",
      "allBidAmounts": [
        42699178,
        42819600,
        43000280,
        51000000,
        53838444,
        55742300
      ]
    },
    {
      "id": "TND-2024-1878585",
      "ikn": "2024/1878585",
      "kikDecisionNo": null,
      "title": "Hakkari Merkez Bağlar Mahallesi Taşkın Koruma Yapım İşi",
      "regionId": "DSI-17",
      "subeId": "DSI-17-174",
      "subeName": "DSİ 174. Şube Müdürlüğü (Hakkari)",
      "workGroup": "A/III",
      "date": "2025-02-05",
      "approxCost": 27361452.14,
      "nCoeff": 1,
      "reportedBoundaryValue": 18847092.44,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "Taahhüt Haber bülteni, 06.02.2025 (ihale: 05.02.2025, İKN: 2024/1878585). Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": null,
      "bids": [
        {
          "competitorId": "COMP-47",
          "amount": 18896886,
          "isValid": true
        }
      ],
      "dataNote": "Bültendeki teklif listesinden alındı; sözleşmenin kimle imzalandığı doğrulanmadı.",
      "allBidAmounts": [
        18320268,
        18461983,
        18896886,
        18994238,
        19058520,
        19209727,
        19399603,
        19436463,
        19658184,
        19734383,
        19751255,
        19768537,
        19890398,
        19896868,
        20000637,
        20121008,
        20997550,
        21000018,
        21609888,
        23402793,
        24399235,
        25886044,
        27967783
      ]
    },
    {
      "id": "TND-2024-1878583",
      "ikn": "2024/1878583",
      "kikDecisionNo": null,
      "title": "Bitlis-Ahlat Tunus Mahallesi Abdurrahmangazi Deresi Taşkın Koruma Yapım İşi",
      "regionId": "DSI-17",
      "subeId": "DSI-17-173",
      "subeName": "DSİ 173. Şube Müdürlüğü (Bitlis)",
      "workGroup": "A/III",
      "date": "2025-02-05",
      "approxCost": 19612193.24,
      "nCoeff": 1,
      "reportedBoundaryValue": 13706058.71,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "Taahhüt Haber bülteni, 06.02.2025 (ihale: 05.02.2025, İKN: 2024/1878583). Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": null,
      "bids": [
        {
          "competitorId": "COMP-48",
          "amount": 13841150,
          "isValid": true
        },
        {
          "competitorId": "COMP-47",
          "amount": 14887765,
          "isValid": true
        }
      ],
      "dataNote": "Bültendeki teklif listesinden alındı; sözleşmenin kimle imzalandığı doğrulanmadı.",
      "allBidAmounts": [
        11901990,
        11998737,
        12290010,
        12476615,
        12694050,
        12812777,
        12856013,
        12886740,
        13214150,
        13309776,
        13351938,
        13398555,
        13517520,
        13562440,
        13841150,
        13893408,
        13997735,
        14074650,
        14292400,
        14328625,
        14368150,
        14394220,
        14422453,
        14796989,
        14833200,
        14834980,
        14887765,
        14903830,
        14947615,
        14981480,
        15145148,
        15245325,
        15481590,
        15724550,
        15859020,
        15995000,
        16031890,
        17889550,
        18279158,
        18335205,
        18997580
      ]
    },
    {
      "id": "TND-2024-1541999",
      "ikn": "2024/1541999",
      "kikDecisionNo": null,
      "title": "Denizli Pamukkale Küçükdere Mahallesi Küçükderesi Islahı (996m Kargir Duvarlı Kanal ve Menfez İnşaatı)",
      "regionId": "DSI-21",
      "subeId": "DSI-21-212",
      "subeName": "DSİ 212. Şube Müdürlüğü (Denizli)",
      "workGroup": "A/III",
      "date": "2024-12-24",
      "approxCost": 21999656.09,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İnternet araması, İKN: 2024/1541999. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-40",
      "bids": [
        {
          "competitorId": "COMP-40",
          "amount": 16140700,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2024-1633720",
      "ikn": "2024/1633720",
      "kikDecisionNo": null,
      "title": "Burdur Çavdır Kozağacı Köyü Taşkın Kontrol İnşaatı (1810m Kargir Duvarlı Kanal, 12 Menfez ve 650m Kuşaklama Kanalı)",
      "regionId": "DSI-18",
      "subeId": "DSI-18-182",
      "subeName": "DSİ 182. Şube Müdürlüğü (Burdur)",
      "workGroup": "A/III",
      "date": "2024-12-23",
      "approxCost": 29844510,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İnternet araması, İKN: 2024/1633720. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-39",
      "bids": [
        {
          "competitorId": "COMP-39",
          "amount": 21427698,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2024-1548525",
      "ikn": "2024/1548525",
      "kikDecisionNo": "2025/UY.II-874",
      "title": "Bursa Demirtaş Barajı Sulaması Yenilemesi Yapımı (Proje No: 2024A01-227148)",
      "regionId": "DSI-01",
      "subeId": "DSI-01-11",
      "subeName": "DSİ 11. Şube Müdürlüğü (Bursa)",
      "workGroup": "A/III",
      "date": "2024-12-20",
      "approxCost": null,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "ADTA_EXPLAIN",
      "verificationStatus": "VERIFIED_EKAP",
      "officialSourceType": "KIK_KURUL_KARARI",
      "officialSourceUrl": "https://ekap.kik.gov.tr/EKAP/Vatandas/KurulKararGoster.aspx?KararId=f3a2818a4c24696278deb56d0468cf3a321ad4c59e6653d97e1e8a2d10575ef0",
      "verificationSource": "Kamu İhale Kurulu Kararı No: 2025/UY.II-874 (27.03.2025 - ekap.kik.gov.tr) & EKAP İKN: 2024/1548525 (DSİ 1. Bölge / 11. Şube Bursa)",
      "winnerCompetitorId": null,
      "bids": [
        {
          "competitorId": "COMP-34",
          "amount": 502621365,
          "isValid": true
        },
        {
          "competitorId": "COMP-36",
          "amount": 588121223,
          "isValid": true
        }
      ],
      "participantIds": [
        "COMP-33",
        "COMP-35",
        "COMP-01"
      ],
      "dataNote": "Yaklaşık maliyet ve sınır değer kararda yazmıyor. KİK yeniden değerlendirme istemiş; nihai yüklenici bilinmiyor."
    },
    {
      "id": "TND-2023-894949",
      "ikn": "2023/894949",
      "kikDecisionNo": "2024/UY.I-603",
      "title": "Diyarbakır Sulama Tesisleri Koruyucu Güvenlik Tedbirleri Yapım İşi",
      "regionId": "DSI-10",
      "subeId": "DSI-10-101",
      "subeName": "DSİ 101. Şube Müdürlüğü (Diyarbakır)",
      "workGroup": "A/III",
      "date": "2023-10-12",
      "approxCost": null,
      "nCoeff": null,
      "reportedBoundaryValue": 34331022.17,
      "evalRule": "ADTA_EXPLAIN",
      "verificationStatus": "VERIFIED_EKAP",
      "officialSourceType": "KIK_KURUL_KARARI",
      "officialSourceUrl": "https://ekap.kik.gov.tr/EKAP/Vatandas/KurulKararGoster.aspx?KararId=493e40ce6d3807a95c012e4eab4d23c4cd6668b1290d2c1ee1a1bd91c513d92c&KararMetni=b22c23a24e2ca2ca3da80c180335771bfd7e346af1ae3926fcd15685db2b8a1e",
      "verificationSource": "Kamu İhale Kurulu Kararı No: 2024/UY.I-603 ve 2023/UY.I-1615 (ekap.kik.gov.tr) & EKAP İKN: 2023/894949 (DSİ 10. Bölge / 101. Şube Diyarbakır)",
      "winnerCompetitorId": null,
      "bids": [],
      "participantIds": [
        "COMP-37",
        "COMP-38",
        "COMP-65"
      ],
      "dataNote": "Yaklaşık maliyet ve teklif tutarları kararda yazmıyor. MSK Altyapı'ya verilen ihale kararını KİK düzelttirmiş; nihai yüklenici bilinmiyor."
    },
    {
      "id": "TND-2025-462536",
      "ikn": "2025/462536",
      "kikDecisionNo": null,
      "title": "Erzurum Köprüköy Akçam Mahallesi Taşkın Koruma İnşaatı",
      "regionId": "DSI-08",
      "workGroup": "A/III",
      "date": "2025-04-17",
      "approxCost": 23614428.45,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "ADTA_EXPLAIN",
      "verificationStatus": "VERIFIED_EKAP",
      "officialSourceType": "EKAP_SONUC_ILANI",
      "officialSourceUrl": "https://ekap.kik.gov.tr/EKAP/Ortak/BirBakistaIhale.aspx?IdareId=d43e8dcb8867568afb82f21a60e8abb1be0d7994008ffeda8f0d841048c53e2c&IhaleId=f0479ec25e152acb3e21c47aa592064d15b213964bfff098e9581e8d453287df",
      "verificationSource": "EKAP Bir Bakışta İhale Resmi Sonuç Kaydı İKN: 2025/462536 (Sözleşme: 16.05.2025 - ekap.kik.gov.tr) — Yüklenici: ALİ OSMAN BİRİNCİ",
      "winnerCompetitorId": "COMP-32",
      "bids": [
        {
          "competitorId": "COMP-32",
          "amount": 16332479.1,
          "isValid": true
        }
      ],
      "subeId": "DSI-08-81",
      "subeName": "DSİ 81. Şube Müdürlüğü (Erzurum)",
      "highestBid": 28307550,
      "lowestBid": 16332479.1,
      "dataNote": "Sınır değer EKAP kaydında yazmıyor. En yüksek teklif 28.307.550 TL; sahibi yazmıyor."
    },
    {
      "id": "TND-2025-1969352",
      "ikn": "2025/1969352",
      "kikDecisionNo": "2026/UY.I-892",
      "title": "Yozgat Aydıncık Kösrelik Göleti İkmali 2 Kısım",
      "regionId": "DSI-12",
      "workGroup": "A/I",
      "date": "2025-12-30",
      "approxCost": null,
      "nCoeff": null,
      "reportedBoundaryValue": 248953768.78,
      "evalRule": "ADTA_EXPLAIN",
      "verificationStatus": "VERIFIED_EKAP",
      "officialSourceType": "KIK_KURUL_KARARI",
      "officialSourceUrl": "https://ekap.kik.gov.tr/EKAP/Vatandas/KurulKararGoster.aspx?KararId=5eb22c2069ae89dcb8e9b05b455f90fcc3eb6d11b489e1a06862affec29c6593",
      "verificationSource": "Kamu İhale Kurulu Kararı No: 2026/UY.I-892 (26.03.2026 - ekap.kik.gov.tr) & İKN: 2025/1969352",
      "winnerCompetitorId": "COMP-30",
      "bids": [],
      "subeId": "DSI-12-123",
      "subeName": "DSİ 123. Şube Müdürlüğü (Yozgat)",
      "participantIds": [
        "COMP-27",
        "COMP-28",
        "COMP-29",
        "COMP-31"
      ],
      "dataNote": "Yaklaşık maliyet ve teklif tutarları kararda yazmıyor."
    },
    {
      "id": "TND-2025-1354433",
      "ikn": "2025/1354433",
      "kikDecisionNo": "2026/UY.II-325",
      "title": "Denizli-Sarayköy ve Muğla Akaryakıt İstasyonu Yapımı",
      "regionId": "DSI-21",
      "workGroup": "B/III",
      "date": "2025-10-02",
      "approxCost": 32290955.37,
      "nCoeff": null,
      "reportedBoundaryValue": 25825829.17,
      "evalRule": "ADTA_EXPLAIN",
      "verificationStatus": "VERIFIED_EKAP",
      "officialSourceType": "KIK_KURUL_KARARI",
      "officialSourceUrl": "https://ekap.kik.gov.tr/EKAP/Vatandas/KurulKararGoster.aspx?KararId=253dff5cdaacf36c4c7bc71f9fb3cab1cbab46faa4f12ff2cb6ec98cc21a34fe",
      "verificationSource": "Kamu İhale Kurulu Kararı No: 2026/UY.II-325 (28.01.2026 - ekap.kik.gov.tr) & İKN: 2025/1354433",
      "winnerCompetitorId": null,
      "bids": [
        {
          "competitorId": "COMP-24",
          "amount": 43511008.17,
          "isValid": true
        },
        {
          "competitorId": "COMP-25",
          "amount": 31229137.5,
          "isValid": true
        },
        {
          "competitorId": "COMP-26",
          "amount": 33400000,
          "isValid": true
        }
      ],
      "subeId": "DSI-21-212",
      "subeName": "DSİ 212. Şube Müdürlüğü (Denizli)",
      "dataNote": "Komisyon ihaleyi Alayont Mimarlık'a bırakmış, KİK tekliflerin yeniden değerlendirilmesini istemiş; nihai yüklenici bilinmiyor."
    },
    {
      "id": "TND-2025-2255946",
      "ikn": "2025/2255946",
      "kikDecisionNo": "2026/UY.I-873",
      "title": "Erzurum Aziziye İlçe Merkezi Pulur Çayı 1. Kısım Taşkın Kontrol İnşaatı",
      "regionId": "DSI-08",
      "workGroup": "A/III",
      "date": "2026-01-08",
      "approxCost": null,
      "nCoeff": null,
      "reportedBoundaryValue": 131368425.68,
      "evalRule": "ADTA_EXPLAIN",
      "verificationStatus": "VERIFIED_EKAP",
      "officialSourceType": "KIK_KURUL_KARARI",
      "officialSourceUrl": "https://ekap.kik.gov.tr/EKAP/Vatandas/KurulKararGoster.aspx?KararId=82671fad68878417a98e2b44deec27a94fffad7bb7017720b07f9fc3d1467315",
      "verificationSource": "Kamu İhale Kurulu Kararı No: 2026/UY.I-873 (12.03.2026 - ekap.kik.gov.tr) & İKN: 2025/2255946",
      "winnerCompetitorId": "COMP-22",
      "bids": [
        {
          "competitorId": "COMP-22",
          "amount": 124879515.5,
          "isValid": true
        }
      ],
      "subeId": "DSI-08-81",
      "subeName": "DSİ 81. Şube Müdürlüğü (Erzurum)",
      "participantIds": [
        "COMP-23"
      ],
      "dataNote": "Yaklaşık maliyet kararda yazmıyor. Dila Yapı–Ahmet Kartal ortaklığı ihaleye katılmış, teklif tutarı bilinmiyor."
    },
    {
      "id": "TND-2025-1751337",
      "ikn": "2025/1751337",
      "kikDecisionNo": "2026/UY.I-949",
      "title": "Kilis-Musabeyli ve Köyleri İçmesuyu Arıtma Tesisi",
      "regionId": "DSI-20",
      "workGroup": "A/IV",
      "date": "2025-12-12",
      "approxCost": 259757818.03,
      "nCoeff": null,
      "reportedBoundaryValue": 204478967.6,
      "evalRule": "ADTA_EXPLAIN",
      "verificationStatus": "VERIFIED_EKAP",
      "officialSourceType": "KIK_KURUL_KARARI",
      "officialSourceUrl": "https://ekap.kik.gov.tr/EKAP/Vatandas/KurulKararGoster.aspx?KararId=36dbe294c85e3f82560977f6360b181e20969943eaef4682c1dda24d0286162f",
      "verificationSource": "Kamu İhale Kurulu Kararı No: 2026/UY.I-949 (26.03.2026 - ekap.kik.gov.tr) & İKN: 2025/1751337",
      "winnerCompetitorId": null,
      "bids": [],
      "subeId": "DSI-20-204",
      "subeName": "DSİ 204. Şube Müdürlüğü (Kilis)",
      "participantIds": [
        "COMP-21"
      ],
      "dataNote": "Teklif tutarları kararda yazmıyor. Komisyon ihaleyi Binaş–Akem ortaklığına bırakmış, KİK bu teklifin değerlendirme dışı bırakılmasını istemiş; nihai yüklenici bilinmiyor."
    },
    {
      "id": "TND-2025-1888777",
      "ikn": "2025/1888777",
      "kikDecisionNo": "2026/UY.II-1764",
      "title": "Tekirdağ İnecik 1-2 ve Dedecik Barajları İçmesuyu İsale Hattı Yapım İşi",
      "regionId": "DSI-11",
      "workGroup": "A/IV",
      "date": "2026-01-08",
      "approxCost": 1505809084.7,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "ADTA_EXPLAIN",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İnternet araması, İKN: 2025/1888777, KİK kararı 2026/UY.II-1764. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-10",
      "bids": [
        {
          "competitorId": "COMP-10",
          "amount": 1059000000,
          "isValid": true
        }
      ],
      "subeId": "DSI-11-113",
      "subeName": "DSİ 113. Şube Müdürlüğü (Tekirdağ)",
      "officialSourceUrl": "https://ekap.kik.gov.tr/EKAP/Vatandas/KurulKararGoster.aspx?KararId=883c4801a6359c8780e391b35cf0141f1964f524b08bbcbf3eb85677ec820913",
      "dataNote": "Yaklaşık maliyet ve sözleşme bedeli internet aramasından; sınır değer bilinmiyor."
    },
    {
      "id": "TND-2025-2110590",
      "ikn": "2025/2110590",
      "kikDecisionNo": "2026/UY.II-643",
      "title": "Kocaeli Kandıra Arıklar Göleti Sulaması 2. Kısım Yapım İşi",
      "regionId": "DSI-01",
      "workGroup": "A/III",
      "date": "2026-01-05",
      "approxCost": 325538431,
      "nCoeff": null,
      "reportedBoundaryValue": 236216763.83,
      "evalRule": "ADTA_EXPLAIN",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İnternet araması, İKN: 2025/2110590, KİK kararı 2026/UY.II-643. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-17",
      "bids": [
        {
          "competitorId": "COMP-17",
          "amount": 240016331,
          "isValid": true
        }
      ],
      "officialSourceUrl": "https://ekap.kik.gov.tr/EKAP/Vatandas/KurulKararGoster.aspx?KararId=259e48ebe687189c4c4a6f60dc23bdaf115a74e6f5c64dfb28ac0e48090b211a",
      "subeId": "DSI-01-15",
      "subeName": "DSİ 15. Şube Müdürlüğü (Kocaeli)",
      "participantIds": [
        "COMP-18"
      ],
      "dataNote": "Sınır değer KİK kararından; yaklaşık maliyet ve sözleşme bedeli internet aramasından. Salma–Baltacı ortaklığı sınır değerin altında teklif vermiş, tutarı bilinmiyor."
    },
    {
      "id": "TND-2025-1053977",
      "ikn": "2025/1053977",
      "title": "Mersin Tarsus Karaevli Göleti Sulaması İkmali Yapım İşi",
      "regionId": "DSI-06",
      "workGroup": "A/III",
      "date": "2025-10-31",
      "approxCost": 215658151.27,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İnternet araması, İKN: 2025/1053977. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-16",
      "bids": [
        {
          "competitorId": "COMP-16",
          "amount": 168847000,
          "isValid": true
        }
      ],
      "subeId": "DSI-06-62",
      "subeName": "DSİ 62. Şube Müdürlüğü (Mersin)",
      "kikDecisionNo": null
    },
    {
      "id": "TND-2025-1163497",
      "ikn": "2025/1163497",
      "title": "Osmaniye İli Karaçay Deresi Islahı 6. Kısım Yapım İşi",
      "regionId": "DSI-06",
      "workGroup": "A/III",
      "date": "2025-09-30",
      "approxCost": 499996289.13,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İnternet araması, İKN: 2025/1163497. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-15",
      "bids": [
        {
          "competitorId": "COMP-15",
          "amount": 324710000,
          "isValid": true
        }
      ],
      "subeId": "DSI-06-64",
      "subeName": "DSİ 64. Şube Müdürlüğü (Osmaniye)",
      "kikDecisionNo": null
    },
    {
      "id": "TND-2025-635261",
      "ikn": "2025/635261",
      "kikDecisionNo": "2025/UY.I-2762",
      "title": "Nevşehir Bayramhacılı Pompaj Sulaması Yapım İşi",
      "regionId": "DSI-12",
      "workGroup": "A/III",
      "date": "2025-06-03",
      "approxCost": 945038470,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "ADTA_EXPLAIN",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İnternet araması, İKN: 2025/635261, KİK kararı 2025/UY.I-2762. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-10",
      "bids": [
        {
          "competitorId": "COMP-10",
          "amount": 797000000,
          "isValid": true
        }
      ],
      "subeId": "DSI-12-122",
      "subeName": "DSİ 122. Şube Müdürlüğü (Nevşehir)",
      "participantIds": [
        "COMP-19"
      ],
      "officialSourceUrl": "https://ekap.kik.gov.tr/EKAP/Vatandas/KurulKararGoster.aspx?KararId=04cd70ce8b3fe8fa29c90b950ca490ef60c14c283caeab3fe663c1965f960666",
      "dataNote": "Yaklaşık maliyet ve sözleşme bedeli internet aramasından; sınır değer bilinmiyor."
    },
    {
      "id": "TND-2025-489470",
      "ikn": "2025/489470",
      "title": "Tunceli-Pertek Kacarlar Göleti Sulaması Eksiklerinin Tamamlanması 2. Kısım Yapım İşi",
      "regionId": "DSI-09",
      "workGroup": "A/III",
      "date": "2025-04-07",
      "approxCost": 211126958.15,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İnternet araması, İKN: 2025/489470. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-09",
      "bids": [
        {
          "competitorId": "COMP-09",
          "amount": 158990354,
          "isValid": true
        }
      ],
      "subeId": "DSI-09-93",
      "subeName": "DSİ 93. Şube Müdürlüğü (Tunceli)",
      "kikDecisionNo": null
    },
    {
      "id": "TND-2024-1484027",
      "ikn": "2024/1484027",
      "kikDecisionNo": "2025/UY.I-1439",
      "title": "Musabeyli Barajı İkmali (Kilis - Musabeyli) Yapım İşi",
      "regionId": "DSI-20",
      "workGroup": "A/I",
      "date": "2024-12-18",
      "approxCost": 1549891000,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "ADTA_EXPLAIN",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İnternet araması, İKN: 2024/1484027, KİK kararı 2025/UY.I-1439. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-11",
      "bids": [
        {
          "competitorId": "COMP-11",
          "amount": 976123000,
          "isValid": true
        }
      ],
      "subeId": "DSI-20-204",
      "subeName": "DSİ 204. Şube Müdürlüğü (Kilis)"
    },
    {
      "id": "TND-2024-1377593",
      "ikn": "2024/1377593",
      "kikDecisionNo": "2025/UY.II-878",
      "title": "Aksaray Uluırmak (Mamasın) Barajı Sulaması Ana İletim Hattı Sanat Yapıları Yapım İşi",
      "regionId": "DSI-04",
      "workGroup": "A/III",
      "date": "2024-11-14",
      "approxCost": 1194027603,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "ADTA_EXPLAIN",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İnternet araması, İKN: 2024/1377593, KİK kararı 2025/UY.II-878. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-12",
      "bids": [
        {
          "competitorId": "COMP-12",
          "amount": 861861861.99,
          "isValid": true
        }
      ],
      "subeId": "DSI-04-43",
      "subeName": "DSİ 43. Şube Müdürlüğü (Aksaray)"
    },
    {
      "id": "TND-2024-1152749",
      "ikn": "2024/1152749",
      "title": "Çankırı Kızlaryolu Barajı Yeniden Yerleşim Yeri Yapımı İşi",
      "regionId": "DSI-05",
      "workGroup": "B/III",
      "date": "2024-09-03",
      "approxCost": 1299571040.96,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İnternet araması, İKN: 2024/1152749. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-14",
      "bids": [
        {
          "competitorId": "COMP-14",
          "amount": 954541049.13,
          "isValid": true
        }
      ],
      "subeId": "DSI-05-52",
      "subeName": "DSİ 52. Şube Müdürlüğü (Çankırı)",
      "kikDecisionNo": null
    },
    {
      "id": "TND-2023-1521358",
      "ikn": "2023/1521358",
      "title": "DSİ Aydın 211. Şube Müdürlüğü İdare Binası ve Tesisleri İnşaatı",
      "regionId": "DSI-21",
      "workGroup": "B/III",
      "date": "2024-01-25",
      "approxCost": 149987147,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İnternet araması, İKN: 2023/1521358. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-20",
      "bids": [
        {
          "competitorId": "COMP-20",
          "amount": 146975000,
          "isValid": true
        }
      ],
      "subeId": "DSI-21-211",
      "subeName": "DSİ 211. Şube Müdürlüğü (Aydın)",
      "kikDecisionNo": null
    },
    {
      "id": "TND-2023-1580956",
      "ikn": "2023/1580956",
      "kikDecisionNo": "2024/UY.I-799",
      "title": "Kahramanmaraş-Onikişubat Kurucaova ve Tekir Mahalleleri Tekir Çayı, Boğazkavak ve Kandil Dereleri Taşkın Koruma İnşaatı",
      "regionId": "DSI-20",
      "workGroup": "A/III",
      "date": "2024-02-22",
      "approxCost": 553488040,
      "nCoeff": null,
      "reportedBoundaryValue": 428163434,
      "evalRule": "ADTA_EXPLAIN",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İnternet araması, İKN: 2023/1580956, KİK kararı 2024/UY.I-799. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-01",
      "bids": [
        {
          "competitorId": "COMP-02",
          "amount": 427027027,
          "isValid": true
        },
        {
          "competitorId": "COMP-01",
          "amount": 445105000,
          "isValid": true
        }
      ],
      "subeId": "DSI-20-201",
      "subeName": "DSİ 201. Şube Müdürlüğü (Kahramanmaraş)"
    },
    {
      "id": "TND-2023-1471844",
      "ikn": "2023/1471844",
      "kikDecisionNo": "2024/UY.II-567",
      "title": "Samsun 19 Mayıs İlçe Merkezi Kuşkayası Mahallesi ve Kaldırım Mahallesi Tarım Arazilerinin Engiz Çayı 2. Kısım Taşkın ve Rüsubat Zararlarından Korunması İnşaatı",
      "regionId": "DSI-07",
      "workGroup": "A/III",
      "date": "2024-01-18",
      "approxCost": 164927094,
      "nCoeff": null,
      "reportedBoundaryValue": 126677351,
      "evalRule": "ADTA_EXPLAIN",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İnternet araması, İKN: 2023/1471844, KİK kararı 2024/UY.II-567. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-04",
      "bids": [
        {
          "competitorId": "COMP-04",
          "amount": 119884150,
          "isValid": true
        }
      ],
      "subeId": "DSI-07-71",
      "subeName": "DSİ 71. Şube Müdürlüğü (Samsun)"
    },
    {
      "id": "TND-2023-1241906",
      "ikn": "2023/1241906",
      "kikDecisionNo": "2024/UY.II-553",
      "title": "Kırklareli-Kofçaz Kula 2 Göleti ve İletim Hattı İnşaatı",
      "regionId": "DSI-11",
      "workGroup": "A/I",
      "date": "2023-12-26",
      "approxCost": 571315757,
      "nCoeff": null,
      "reportedBoundaryValue": 407516472,
      "evalRule": "ADTA_EXPLAIN",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İnternet araması, İKN: 2023/1241906, KİK kararı 2024/UY.II-553. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-02",
      "bids": [
        {
          "competitorId": "COMP-02",
          "amount": 394693577,
          "isValid": true
        },
        {
          "competitorId": "COMP-03",
          "amount": 414319878.75,
          "isValid": true
        }
      ],
      "subeId": "DSI-11-112",
      "subeName": "DSİ 112. Şube Müdürlüğü (Kırklareli)"
    },
    {
      "id": "TND-2023-1273876",
      "ikn": "2023/1273876",
      "kikDecisionNo": "2024/UY.II-503",
      "title": "Güney Marmara AT ve TİGH Projesi İle Tarla İçi Yollarının İyileştirilmesi İnşaatı",
      "regionId": "DSI-25",
      "workGroup": "A/III",
      "date": "2023-12-18",
      "approxCost": 665721432.16,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "ADTA_EXPLAIN",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İnternet araması, İKN: 2023/1273876, KİK kararı 2024/UY.II-503. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-05",
      "bids": [
        {
          "competitorId": "COMP-05",
          "amount": 438557713.24,
          "isValid": true
        }
      ],
      "subeId": "DSI-25-251",
      "subeName": "DSİ 251. Şube Müdürlüğü (Balıkesir)"
    },
    {
      "id": "TND-2023-1099327",
      "ikn": "2023/1099327",
      "title": "Yalova İli Balaban Deresi Islahı 2. Kısım İnşaatı",
      "regionId": "DSI-01",
      "workGroup": "A/III",
      "date": "2023-11-09",
      "approxCost": 199939920.44,
      "nCoeff": null,
      "reportedBoundaryValue": 154098322.6,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İnternet araması, İKN: 2023/1099327. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-01",
      "bids": [
        {
          "competitorId": "COMP-01",
          "amount": 156999905,
          "isValid": true
        }
      ],
      "subeId": "DSI-01-12",
      "subeName": "DSİ 12. Şube Müdürlüğü (Yalova)",
      "kikDecisionNo": null
    },
    {
      "id": "TND-2023-716691",
      "ikn": "2023/716691",
      "title": "Nevşehir Sarıhıdır Pompaj Sulaması Yenileme İnşaatı",
      "regionId": "DSI-12",
      "workGroup": "A/III",
      "date": "2023-08-14",
      "approxCost": 249490385,
      "nCoeff": null,
      "reportedBoundaryValue": 205625455,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İnternet araması, İKN: 2023/716691. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-01",
      "bids": [
        {
          "competitorId": "COMP-01",
          "amount": 270000000,
          "isValid": true
        }
      ],
      "subeId": "DSI-12-122",
      "subeName": "DSİ 122. Şube Müdürlüğü (Nevşehir)",
      "kikDecisionNo": null
    },
    {
      "id": "TND-2023-620107",
      "ikn": "2023/620107",
      "title": "Erzurum-Pasinler Küçüktüy Göleti Yapım İşi",
      "regionId": "DSI-08",
      "workGroup": "A/I",
      "date": "2023-07-17",
      "approxCost": 245677954,
      "nCoeff": null,
      "reportedBoundaryValue": 178555729,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İnternet araması, İKN: 2023/620107. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-08",
      "bids": [
        {
          "competitorId": "COMP-03",
          "amount": 188497245,
          "isValid": true
        },
        {
          "competitorId": "COMP-08",
          "amount": 195871633,
          "isValid": true
        }
      ],
      "subeId": "DSI-08-81",
      "subeName": "DSİ 81. Şube Müdürlüğü (Erzurum)",
      "kikDecisionNo": null
    },
    {
      "id": "TND-2023-404580",
      "ikn": "2023/404580",
      "kikDecisionNo": "2023/UY.II-1278",
      "title": "Balıkesir Kepsut Barajı Yapımı (88m Ön Yüzü Beton Kaplı Kaya Dolgu Baraj İnşaatı)",
      "regionId": "DSI-GM",
      "workGroup": "A/I",
      "date": "2023-05-25",
      "approxCost": 1386328596,
      "nCoeff": null,
      "reportedBoundaryValue": 904504302,
      "evalRule": "ADTA_EXPLAIN",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İnternet araması, İKN: 2023/404580, KİK kararı 2023/UY.II-1278. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-06",
      "bids": [
        {
          "competitorId": "COMP-07",
          "amount": 829712548,
          "isValid": true
        },
        {
          "competitorId": "COMP-06",
          "amount": 867330392,
          "isValid": true
        }
      ],
      "subeId": "DSI-GM-BARAJ",
      "subeName": "DSİ Genel Müdürlüğü Barajlar ve HES Dairesi Başkanlığı"
    },
    {
      "id": "TND-2023-1066700",
      "ikn": "2023/1066700",
      "kikDecisionNo": null,
      "title": "Kütahya Emet Günlüce Göleti Yapım İşi",
      "regionId": "DSI-03",
      "subeId": "DSI-03-34",
      "subeName": "DSİ 34. Şube Müdürlüğü (Kütahya)",
      "workGroup": "A/I",
      "date": "2024-02-15",
      "approxCost": 180257901.71,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "DSİ 3. Bölge Sayfası + Herpoz/EKAP İKN: 2023/1066700. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-52",
      "bids": [
        {
          "competitorId": "COMP-52",
          "amount": 134036738.46,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2024-256093",
      "ikn": "2024/256093",
      "kikDecisionNo": null,
      "title": "Mersin Sorgun Barajı Sulaması İkmali İnşaatı",
      "regionId": "DSI-06",
      "subeId": "DSI-06-62",
      "subeName": "DSİ 62. Şube Müdürlüğü (Mersin)",
      "workGroup": "A/III",
      "date": "2024-06-15",
      "approxCost": 2999004905,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "DSİ 6. Bölge Sayfası + Yatırımlar/EKAP İKN: 2024/256093. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-53",
      "bids": [
        {
          "competitorId": "COMP-53",
          "amount": 2633000000,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2025-2067575",
      "ikn": "2025/2067575",
      "kikDecisionNo": null,
      "title": "Osmaniye Kadirli Savrun Barajı Karakütük Köyü İçmesuyu Rölekasyonu Yapım İşi",
      "regionId": "DSI-06",
      "subeId": "DSI-06-64",
      "subeName": "DSİ 64. Şube Müdürlüğü (Osmaniye)",
      "workGroup": "A/IV",
      "date": "2026-01-15",
      "approxCost": 115638241.36,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "DSİ 6. Bölge Sayfası + Herpoz/EKAP İKN: 2025/2067575. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-54",
      "bids": [
        {
          "competitorId": "COMP-54",
          "amount": 76223938.73,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2023-1581506",
      "ikn": "2023/1581506",
      "kikDecisionNo": null,
      "title": "Hakkari Yüksekova Dilimli Barajı Sulaması 1. Kısım Yapım İnşaatı",
      "regionId": "DSI-17",
      "subeId": "DSI-17-174",
      "subeName": "DSİ 174. Şube Müdürlüğü (Hakkari)",
      "workGroup": "A/III",
      "date": "2024-05-10",
      "approxCost": 646340291,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "DSİ 17. Bölge Sayfası + TaahhütHaber/EKAP İKN: 2023/1581506. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-56",
      "bids": [
        {
          "competitorId": "COMP-56",
          "amount": 534941798,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2022-1508792",
      "ikn": "2022/1508792",
      "kikDecisionNo": null,
      "title": "Burdur Gölhisar Sulaması Modernizasyonu (Yenileme İnşaatı)",
      "regionId": "DSI-18",
      "subeId": "DSI-18-182",
      "subeName": "DSİ 182. Şube Müdürlüğü (Burdur)",
      "workGroup": "A/III",
      "date": "2023-03-10",
      "approxCost": 2108161280,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "DSİ 18. Bölge Sayfası + TaahhütHaber/EKAP İKN: 2022/1508792. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-57",
      "bids": [
        {
          "competitorId": "COMP-57",
          "amount": 2378021015.06,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2021-132122",
      "ikn": "2021/132122",
      "kikDecisionNo": null,
      "title": "Gaziantep Nizip AT ve TİGH Tamamlama Yapım İşi",
      "regionId": "DSI-20",
      "subeId": "DSI-20-202",
      "subeName": "DSİ 202. Şube Müdürlüğü (Gaziantep)",
      "workGroup": "A/III",
      "date": "2022-03-20",
      "approxCost": 56617117,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "DSİ 20. Bölge Sayfası + TaahhütHaber İKN: 2021/132122. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-58",
      "bids": [
        {
          "competitorId": "COMP-58",
          "amount": 34627000,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2021-844065",
      "ikn": "2021/844065",
      "kikDecisionNo": null,
      "title": "Kars Barajı Sulaması İletim Hattı İkmali İnşaatı",
      "regionId": "DSI-24",
      "subeId": "DSI-24-241",
      "subeName": "DSİ 241. Şube Müdürlüğü (Kars)",
      "workGroup": "A/III",
      "date": "2022-01-21",
      "approxCost": 248004250,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "DSİ 24. Bölge Sayfası + TaahhütHaber İKN: 2021/844065. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-60",
      "bids": [
        {
          "competitorId": "COMP-60",
          "amount": 242775380,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2024-138617",
      "ikn": "2024/138617",
      "kikDecisionNo": null,
      "title": "Biga Taşoluk Sulaması 2. Kısım İkmali İnşaatı",
      "regionId": "DSI-25",
      "subeId": "DSI-25-252",
      "subeName": "DSİ 252. Şube Müdürlüğü (Çanakkale)",
      "workGroup": "A/III",
      "date": "2024-08-10",
      "approxCost": 2127312284.34,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "DSİ 25. Bölge Duyuru (Detay/19209) + Herpoz/TaahhütHaber İKN: 2024/138617. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-61",
      "bids": [
        {
          "competitorId": "COMP-61",
          "amount": 1601856209.84,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2025-329759",
      "ikn": "2025/329759",
      "kikDecisionNo": null,
      "title": "Balıkesir Savaştepe Sarıbeyler Ovası Sulaması Yenileme İnşaatı",
      "regionId": "DSI-25",
      "subeId": "DSI-25-251",
      "subeName": "DSİ 251. Şube Müdürlüğü (Balıkesir)",
      "workGroup": "A/III",
      "date": "2025-05-15",
      "approxCost": 1010315585.09,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "DSİ 25. Bölge Duyuru (Detay/19240) + Herpoz/TaahhütHaber İKN: 2025/329759. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-62",
      "bids": [
        {
          "competitorId": "COMP-62",
          "amount": 726725613.22,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2022-1027126",
      "ikn": "2022/1027126",
      "kikDecisionNo": null,
      "title": "Manyas Ovası Sol Sahil Sulaması İkmali İnşaatı",
      "regionId": "DSI-25",
      "subeId": "DSI-25-251",
      "subeName": "DSİ 251. Şube Müdürlüğü (Balıkesir)",
      "workGroup": "A/III",
      "date": "2023-02-01",
      "approxCost": 1599425366,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "DSİ 25. Bölge Sayfası (Haber/Detay/18350) + TaahhütHaber İKN: 2022/1027126. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-63",
      "bids": [
        {
          "competitorId": "COMP-63",
          "amount": 1184574241,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2021-245903",
      "ikn": "2021/245903",
      "kikDecisionNo": null,
      "title": "Manyas Ovası Sol Sahil Sulaması İkmali İletim Tüneli İnşaatı",
      "regionId": "DSI-25",
      "subeId": "DSI-25-251",
      "subeName": "DSİ 251. Şube Müdürlüğü (Balıkesir)",
      "workGroup": "A/II",
      "date": "2021-07-15",
      "approxCost": 119999996,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "DSİ 25. Bölge Sayfası (Haber/Detay/18350) + TaahhütHaber İKN: 2021/245903. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-64",
      "bids": [
        {
          "competitorId": "COMP-64",
          "amount": 82950074,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2024-1393925",
      "ikn": "2024/1393925",
      "kikDecisionNo": null,
      "title": "Bursa Karacabey Gölecik Barajı İkmali İnşaatı",
      "regionId": "DSI-01",
      "subeId": "DSI-01-11",
      "subeName": "DSİ 11. Şube Müdürlüğü (Bursa)",
      "workGroup": "A/I",
      "date": "2024-11-08",
      "approxCost": 2311537594,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber / EKAP İKN: 2024/1393925 (Pazarlık 21/b, Sözleşme: 08.11.2024). Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-66",
      "bids": [
        {
          "competitorId": "COMP-66",
          "amount": 2202030830,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2025-2441061",
      "ikn": "2025/2441061",
      "kikDecisionNo": null,
      "title": "Bursa İli İnegöl İlçesi Karadere Islahı İnşaatı",
      "regionId": "DSI-01",
      "subeId": "DSI-01-11",
      "subeName": "DSİ 11. Şube Müdürlüğü (Bursa)",
      "workGroup": "A/III",
      "date": "2026-02-15",
      "approxCost": 449987069.63,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber / Diyosis — EKAP İKN: 2025/2441061. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-67",
      "bids": [
        {
          "competitorId": "COMP-67",
          "amount": 255934885.16,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2025-1308203",
      "ikn": "2025/1308203",
      "kikDecisionNo": null,
      "title": "Bursa İli İnegöl İlçesi Bedre Deresi Islahı İnşaatı",
      "regionId": "DSI-01",
      "subeId": "DSI-01-11",
      "subeName": "DSİ 11. Şube Müdürlüğü (Bursa)",
      "workGroup": "A/III",
      "date": "2025-10-20",
      "approxCost": 575263355.68,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber / eihalebul — EKAP İKN: 2025/1308203. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-68",
      "bids": [
        {
          "competitorId": "COMP-68",
          "amount": 386265985.12,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2023-1269532",
      "ikn": "2023/1269532",
      "kikDecisionNo": null,
      "title": "Bursa Keles Başak Avdan Göleti İnşaatı",
      "regionId": "DSI-01",
      "subeId": "DSI-01-11",
      "subeName": "DSİ 11. Şube Müdürlüğü (Bursa)",
      "workGroup": "A/I",
      "date": "2023-12-19",
      "approxCost": 174590786,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber — EKAP İKN: 2023/1269532 (İhale: 19.12.2023; ilk ihale bazlı bedel). Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-69",
      "bids": [
        {
          "competitorId": "COMP-69",
          "amount": 125824000,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2021-250604",
      "ikn": "2021/250604",
      "kikDecisionNo": null,
      "title": "Bursa İnegöl Hocaköy Barajı Tamamlama İnşaatı",
      "regionId": "DSI-01",
      "subeId": "DSI-01-11",
      "subeName": "DSİ 11. Şube Müdürlüğü (Bursa)",
      "workGroup": "A/I",
      "date": "2021-06-17",
      "approxCost": 244920192,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber — EKAP İKN: 2021/250604 (İhale: 17.06.2021; ilk ihale bazlı bedel). Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-70",
      "bids": [
        {
          "competitorId": "COMP-70",
          "amount": 164248025,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2026-845639",
      "ikn": "2026/845639",
      "kikDecisionNo": null,
      "title": "İzmir Bergama Kınık Dikili AT ve TİGH İnşaatı",
      "regionId": "DSI-02",
      "subeId": "DSI-02-21",
      "subeName": "DSİ 21. Şube Müdürlüğü (İzmir)",
      "workGroup": "A/III",
      "date": "2026-09-10",
      "approxCost": 710467234,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "ihalehaberi.net / TaahhütHaber — EKAP İKN: 2026/845639 (Sözleşme: 10.09.2026). Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-71",
      "bids": [
        {
          "competitorId": "COMP-71",
          "amount": 438639736.26,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2024-1219113",
      "ikn": "2024/1219113",
      "kikDecisionNo": null,
      "title": "Manisa Akhisar Gürdük Göleti Tamamlama İnşaatı",
      "regionId": "DSI-02",
      "subeId": "DSI-02-22",
      "subeName": "DSİ 22. Şube Müdürlüğü (Manisa)",
      "workGroup": "A/I",
      "date": "2024-11-15",
      "approxCost": 699945146,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber — EKAP İKN: 2024/1219113. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-72",
      "bids": [
        {
          "competitorId": "COMP-72",
          "amount": 682661000,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2023-1508531",
      "ikn": "2023/1508531",
      "kikDecisionNo": null,
      "title": "Uşak Banaz Baltalı Göleti İletim Hattı İnşaatı",
      "regionId": "DSI-02",
      "subeId": "DSI-02-23",
      "subeName": "DSİ 23. Şube Müdürlüğü (Uşak)",
      "workGroup": "A/III",
      "date": "2024-02-12",
      "approxCost": 188810060,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber — EKAP İKN: 2023/1508531. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-73",
      "bids": [
        {
          "competitorId": "COMP-73",
          "amount": 158650000,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2023-1343500",
      "ikn": "2023/1343500",
      "kikDecisionNo": null,
      "title": "Uşak Banaz Baybuyan Küçükler Derivasyon Tesisleri İnşaatı",
      "regionId": "DSI-02",
      "subeId": "DSI-02-23",
      "subeName": "DSİ 23. Şube Müdürlüğü (Uşak)",
      "workGroup": "A/III",
      "date": "2024-01-18",
      "approxCost": 186460707,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber — EKAP İKN: 2023/1343500 (ilk ihale bazlı YM/Sözleşme). Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-74",
      "bids": [
        {
          "competitorId": "COMP-74",
          "amount": 148682627,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2023-959666",
      "ikn": "2023/959666",
      "kikDecisionNo": null,
      "title": "İzmir Bergama Bölümçam Göleti İnşaatı",
      "regionId": "DSI-02",
      "subeId": "DSI-02-21",
      "subeName": "DSİ 21. Şube Müdürlüğü (İzmir)",
      "workGroup": "A/I",
      "date": "2023-11-20",
      "approxCost": 139578314,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber — EKAP İKN: 2023/959666. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-54",
      "bids": [
        {
          "competitorId": "COMP-54",
          "amount": 90747747,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2022-905600",
      "ikn": "2022/905600",
      "kikDecisionNo": null,
      "title": "İzmir Kınık Karadere Barajı İnşaatı",
      "regionId": "DSI-02",
      "subeId": "DSI-02-21",
      "subeName": "DSİ 21. Şube Müdürlüğü (İzmir)",
      "workGroup": "A/I",
      "date": "2022-11-10",
      "approxCost": 799942856,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber — EKAP İKN: 2022/905600. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-75",
      "bids": [
        {
          "competitorId": "COMP-75",
          "amount": 513345638,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2023-1117603",
      "ikn": "2023/1117603",
      "kikDecisionNo": null,
      "title": "Kütahya Simav Kızılcık Göleti İnşaatı",
      "regionId": "DSI-03",
      "subeId": "DSI-03-34",
      "subeName": "DSİ 34. Şube Müdürlüğü (Kütahya)",
      "workGroup": "A/I",
      "date": "2024-03-15",
      "approxCost": 530110971,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber — EKAP İKN: 2023/1117603 (Sözleşme: 15.03.2024). Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-76",
      "bids": [
        {
          "competitorId": "COMP-76",
          "amount": 405502240,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2024-1451314",
      "ikn": "2024/1451314",
      "kikDecisionNo": null,
      "title": "Sakarya Ballıkaya Barajı Köy Ulaşım Yolları 3. Kısım İnşaatı",
      "regionId": "DSI-03",
      "subeId": "DSI-03-32",
      "subeName": "DSİ 32. Şube Müdürlüğü (Sakarya)",
      "workGroup": "A/III",
      "date": "2024-11-20",
      "approxCost": 299950099,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber — EKAP İKN: 2024/1451314 (Pazarlık 21/b, İhale: 05.11.2024, Sözleşme: 20.11.2024). Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-77",
      "bids": [
        {
          "competitorId": "COMP-77",
          "amount": 295745000,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2025-2456582",
      "ikn": "2025/2456582",
      "kikDecisionNo": null,
      "title": "Bilecik-Kızıldamlar Sulaması Namı Hesabına Yaptırılması Yapım İşi",
      "regionId": "DSI-03",
      "subeId": "DSI-03-33",
      "subeName": "DSİ 33. Şube Müdürlüğü (Bilecik)",
      "workGroup": "A/III",
      "date": "2026-07-06",
      "approxCost": 579245465.49,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "eihalebul / ihalehaberi / TaahhütHaber — EKAP İKN: 2025/2456582 (İhale: 30.04.2026, Sözleşme: 06.07.2026). Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-62",
      "bids": [
        {
          "competitorId": "COMP-62",
          "amount": 450000000,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2023-1554432",
      "ikn": "2023/1554432",
      "kikDecisionNo": null,
      "title": "Kütahya Altıntaş 2. Kısım AT ve TİGH Projesi İnşaatı",
      "regionId": "DSI-03",
      "subeId": "DSI-03-34",
      "subeName": "DSİ 34. Şube Müdürlüğü (Kütahya)",
      "workGroup": "A/III",
      "date": "2024-08-25",
      "approxCost": 235672609,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber — EKAP İKN: 2023/1554432. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-78",
      "bids": [
        {
          "competitorId": "COMP-78",
          "amount": 144382119,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2023-1494832",
      "ikn": "2023/1494832",
      "kikDecisionNo": null,
      "title": "Bilecik-Yenipazar Yukarıçaylı Göleti İkmali İnşaatı",
      "regionId": "DSI-03",
      "subeId": "DSI-03-33",
      "subeName": "DSİ 33. Şube Müdürlüğü (Bilecik)",
      "workGroup": "A/I",
      "date": "2024-02-20",
      "approxCost": 148881648,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber — EKAP İKN: 2023/1494832. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-30",
      "bids": [
        {
          "competitorId": "COMP-30",
          "amount": 115555556,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2022-1498948",
      "ikn": "2022/1498948",
      "kikDecisionNo": null,
      "title": "Yukarı Sakarya İlyaspaşa Sulaması İnşaatı",
      "regionId": "DSI-03",
      "subeId": "DSI-03-31",
      "subeName": "DSİ 31. Şube Müdürlüğü (Eskişehir)",
      "workGroup": "A/III",
      "date": "2023-05-15",
      "approxCost": 749992482,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber — EKAP İKN: 2022/1498948. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-79",
      "bids": [
        {
          "competitorId": "COMP-79",
          "amount": 598952650,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2025-660496",
      "ikn": "2025/660496",
      "kikDecisionNo": null,
      "title": "Çankırı Devrez Kızlaryolu Barajı Sulaması İnşaatı",
      "regionId": "DSI-05",
      "subeId": "DSI-05-52",
      "subeName": "DSİ 52. Şube Müdürlüğü (Çankırı)",
      "workGroup": "A/III",
      "date": "2025-07-04",
      "approxCost": 6948204846.75,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber / Diyosis — EKAP İKN: 2025/660496 (İhale: 04.07.2025; ilk ihale bazlı YM/Sözleşme). Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-80",
      "bids": [
        {
          "competitorId": "COMP-80",
          "amount": 4866000000,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2025-590107",
      "ikn": "2025/590107",
      "kikDecisionNo": null,
      "title": "Çankırı Acıçay Koyunbaba Barajı Sulaması Tamamlama İnşaatı",
      "regionId": "DSI-05",
      "subeId": "DSI-05-52",
      "subeName": "DSİ 52. Şube Müdürlüğü (Çankırı)",
      "workGroup": "A/III",
      "date": "2025-09-04",
      "approxCost": 1506191779.15,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İnternet araması, İKN: 2025/590107. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-81",
      "bids": [
        {
          "competitorId": "COMP-81",
          "amount": 829659023.15,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2025-2416528",
      "ikn": "2025/2416528",
      "kikDecisionNo": null,
      "title": "Çankırı Şabanözü Sanı Çayı Islahı İnşaatı",
      "regionId": "DSI-05",
      "subeId": "DSI-05-52",
      "subeName": "DSİ 52. Şube Müdürlüğü (Çankırı)",
      "workGroup": "A/III",
      "date": "2026-02-06",
      "approxCost": 479992127.85,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "eihalebul — EKAP İKN: 2025/2416528 (İhale: 06.02.2026; ilk ihale bazlı YM/Sözleşme). Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-82",
      "bids": [
        {
          "competitorId": "COMP-82",
          "amount": 307637850,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2023-1448601",
      "ikn": "2023/1448601",
      "kikDecisionNo": null,
      "title": "Düzce Efteni Gölü Islahı 2. Kısım İnşaatı",
      "regionId": "DSI-05",
      "subeId": "DSI-05-55",
      "subeName": "DSİ 55. Şube Müdürlüğü (Düzce)",
      "workGroup": "A/III",
      "date": "2024-02-15",
      "approxCost": 1199659052,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber — EKAP İKN: 2023/1448601 (Pazarlık 21/b; ilk ihale bazlı YM/Sözleşme). Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-62",
      "bids": [
        {
          "competitorId": "COMP-62",
          "amount": 1152000000,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2024-472693",
      "ikn": "2024/472693",
      "kikDecisionNo": null,
      "title": "Samsun Bafra Ovası Sulaması 2. Kısım İkmali İnşaatı",
      "regionId": "DSI-07",
      "subeId": "DSI-07-71",
      "subeName": "DSİ 71. Şube Müdürlüğü (Samsun)",
      "workGroup": "A/III",
      "date": "2024-08-16",
      "approxCost": 1356183468,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber — EKAP İKN: 2024/472693 (Açık İhale, Sözleşme: 16.08.2024, Sözleşme > YM +%3,10 teyitli). Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-83",
      "bids": [
        {
          "competitorId": "COMP-83",
          "amount": 1398205896,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2025-1078693",
      "ikn": "2025/1078693",
      "kikDecisionNo": null,
      "title": "Samsun Tekkeköy Ortaköprü Deresi Taşkın Koruma İnşaatı",
      "regionId": "DSI-07",
      "subeId": "DSI-07-71",
      "subeName": "DSİ 71. Şube Müdürlüğü (Samsun)",
      "workGroup": "A/III",
      "date": "2025-11-10",
      "approxCost": 1379213531,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber / ihalehaberi — EKAP İKN: 2025/1078693. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-84",
      "bids": [
        {
          "competitorId": "COMP-84",
          "amount": 897330349,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2026-1006926",
      "ikn": "2026/1006926",
      "kikDecisionNo": null,
      "title": "Ordu Fatsa Ilıca Deresi Islahı İnşaatı",
      "regionId": "DSI-07",
      "subeId": "DSI-07-75",
      "subeName": "DSİ 75. Şube Müdürlüğü (Ordu)",
      "workGroup": "A/III",
      "date": "2026-07-30",
      "approxCost": 349970119.05,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "Diyosis / TaahhütHaber — EKAP İKN: 2026/1006926 (Pazarlık 21/b, İhale: 30.06.2026, Sözleşme: 30.07.2026). Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-85",
      "bids": [
        {
          "competitorId": "COMP-85",
          "amount": 276497250,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2024-1205350",
      "ikn": "2024/1205350",
      "kikDecisionNo": null,
      "title": "Samsun Bafra Kızılırmak Islahı 3. Kısım İnşaatı",
      "regionId": "DSI-07",
      "subeId": "DSI-07-71",
      "subeName": "DSİ 71. Şube Müdürlüğü (Samsun)",
      "workGroup": "A/III",
      "date": "2024-12-05",
      "approxCost": 599922005,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber — EKAP İKN: 2024/1205350. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-86",
      "bids": [
        {
          "competitorId": "COMP-86",
          "amount": 402372600,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2023-1355230",
      "ikn": "2023/1355230",
      "kikDecisionNo": null,
      "title": "Elazığ Uluova Sulaması Pompa İstasyonu İnşaatı",
      "regionId": "DSI-09",
      "subeId": "DSI-09-91",
      "subeName": "DSİ 91. Şube Müdürlüğü (Elazığ)",
      "workGroup": "A/V",
      "date": "2024-02-01",
      "approxCost": 1749982698,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber — EKAP İKN: 2023/1355230. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-87",
      "bids": [
        {
          "competitorId": "COMP-87",
          "amount": 1675990000,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2024-1748961",
      "ikn": "2024/1748961",
      "kikDecisionNo": null,
      "title": "Elazığ Baskil Odabaşı ve Akuşağı Göletleri İnşaatı",
      "regionId": "DSI-09",
      "subeId": "DSI-09-91",
      "subeName": "DSİ 91. Şube Müdürlüğü (Elazığ)",
      "workGroup": "A/I",
      "date": "2025-02-15",
      "approxCost": 301094451,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "EKAP / Herpoz — İKN: 2024/1748961 (ilk ihale bazlı YM/Sözleşme). Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-11",
      "bids": [
        {
          "competitorId": "COMP-11",
          "amount": 268960550,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2025-2167561",
      "ikn": "2025/2167561",
      "kikDecisionNo": null,
      "title": "Elazığ-Merkez Yurtbaşı Beldesi Taşkın Kontrol İnşaatı",
      "regionId": "DSI-09",
      "subeId": "DSI-09-91",
      "subeName": "DSİ 91. Şube Müdürlüğü (Elazığ)",
      "workGroup": "A/III",
      "date": "2026-07-16",
      "approxCost": 299995567.6,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "eihalebul / TaahhütHaber — EKAP İKN: 2025/2167561 (Sözleşme: 16.07.2026). Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-88",
      "bids": [
        {
          "competitorId": "COMP-88",
          "amount": 187188189,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2025-1998653",
      "ikn": "2025/1998653",
      "kikDecisionNo": null,
      "title": "Bingöl 2. Kısım AT ve TİGH Yapım İnşaatı",
      "regionId": "DSI-09",
      "subeId": "DSI-09-94",
      "subeName": "DSİ 94. Şube Müdürlüğü (Bingöl)",
      "workGroup": "A/III",
      "date": "2026-03-16",
      "approxCost": 403536495.09,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "eihalebul / Diyosis / TaahhütHaber — EKAP İKN: 2025/1998653 (Sözleşme: 16.03.2026). Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-78",
      "bids": [
        {
          "competitorId": "COMP-78",
          "amount": 252439290,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2025-1016755",
      "ikn": "2025/1016755",
      "kikDecisionNo": null,
      "title": "Bingöl-Merkez Göltepesi 15 Temmuz Şehitler Göleti Rezervuar İyileştirme Yapım İnşaatı",
      "regionId": "DSI-09",
      "subeId": "DSI-09-94",
      "subeName": "DSİ 94. Şube Müdürlüğü (Bingöl)",
      "workGroup": "A/I",
      "date": "2025-10-15",
      "approxCost": 360482707.5,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber — EKAP İKN: 2025/1016755. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-89",
      "bids": [
        {
          "competitorId": "COMP-89",
          "amount": 259269909.9,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2023-336724",
      "ikn": "2023/336724",
      "kikDecisionNo": null,
      "title": "Diyarbakır Kale Barajı Sulaması Ana İletim Hattı Tüneli İnşaatı",
      "regionId": "DSI-10",
      "subeId": "DSI-10-101",
      "subeName": "DSİ 101. Şube Müdürlüğü (Diyarbakır)",
      "workGroup": "A/II",
      "date": "2023-08-15",
      "approxCost": 2357944101.55,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "Yatırımlar / TaahhütHaber — EKAP İKN: 2023/336724. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-90",
      "bids": [
        {
          "competitorId": "COMP-90",
          "amount": 1834012295,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2026-114873",
      "ikn": "2026/114873",
      "kikDecisionNo": null,
      "title": "Kralkızı-Dicle Cazibe Sulaması Ana Kanalı Su Kontrol Yapıları Yapımı İnşaatı",
      "regionId": "DSI-10",
      "subeId": "DSI-10-101",
      "subeName": "DSİ 101. Şube Müdürlüğü (Diyarbakır)",
      "workGroup": "A/III",
      "date": "2026-04-20",
      "approxCost": 249973101.5,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "eihalebul / KİK / TaahhütHaber — EKAP İKN: 2026/114873. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-91",
      "bids": [
        {
          "competitorId": "COMP-91",
          "amount": 225294550,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2023-480987",
      "ikn": "2023/480987",
      "kikDecisionNo": null,
      "title": "Batman Çayı Islahı 3. Kısım İnşaatı",
      "regionId": "DSI-10",
      "subeId": "DSI-10-103",
      "subeName": "DSİ 103. Şube Müdürlüğü (Batman)",
      "workGroup": "A/III",
      "date": "2023-08-25",
      "approxCost": 190041265,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber — EKAP İKN: 2023/480987. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-92",
      "bids": [
        {
          "competitorId": "COMP-92",
          "amount": 121405597,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2022-1046282",
      "ikn": "2022/1046282",
      "kikDecisionNo": null,
      "title": "Diyarbakır Kale Barajı İkmali İnşaatı",
      "regionId": "DSI-10",
      "subeId": "DSI-10-101",
      "subeName": "DSİ 101. Şube Müdürlüğü (Diyarbakır)",
      "workGroup": "A/I",
      "date": "2023-01-12",
      "approxCost": 280478594,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber — EKAP İKN: 2022/1046282. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-93",
      "bids": [
        {
          "competitorId": "COMP-93",
          "amount": 260753747,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2025-2490699",
      "ikn": "2025/2490699",
      "kikDecisionNo": null,
      "title": "Edirne Çömlekköy Barajı Sulaması İnşaatı",
      "regionId": "DSI-11",
      "subeId": "DSI-11-111",
      "subeName": "DSİ 111. Şube Müdürlüğü (Edirne)",
      "workGroup": "A/III",
      "date": "2026-03-10",
      "approxCost": 2417870932,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber — EKAP İKN: 2025/2490699 (ilk ihale bazlı YM/Sözleşme). Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-94",
      "bids": [
        {
          "competitorId": "COMP-94",
          "amount": 1780061062,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2025-1352148",
      "ikn": "2025/1352148",
      "kikDecisionNo": null,
      "title": "Kırklareli Lüleburgaz Deresi 2. Kısım Islahı İnşaatı",
      "regionId": "DSI-11",
      "subeId": "DSI-11-112",
      "subeName": "DSİ 112. Şube Müdürlüğü (Kırklareli)",
      "workGroup": "A/III",
      "date": "2026-03-27",
      "approxCost": 2417788320.91,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber / eihalebul — EKAP İKN: 2025/1352148 (Sözleşme: 27.03.2026; ilk ihale bazlı YM/Sözleşme). Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-95",
      "bids": [
        {
          "competitorId": "COMP-95",
          "amount": 1659042910,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2023-506376",
      "ikn": "2023/506376",
      "kikDecisionNo": null,
      "title": "Antalya Manavgat Çardak Taşkın Koruma İnşaatı",
      "regionId": "DSI-13",
      "subeId": "DSI-13-131",
      "subeName": "DSİ 131. Şube Müdürlüğü (Antalya)",
      "workGroup": "A/III",
      "date": "2023-08-18",
      "approxCost": 163759332,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber — EKAP İKN: 2023/506376 (Açık İhale 19. md, Sözleşme > YM +%3,76 teyitli). Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-96",
      "bids": [
        {
          "competitorId": "COMP-96",
          "amount": 169921548,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2023-664339",
      "ikn": "2023/664339",
      "kikDecisionNo": null,
      "title": "Antalya Kumluca Yapraklı Deresi Islahı İnşaatı",
      "regionId": "DSI-13",
      "subeId": "DSI-13-131",
      "subeName": "DSİ 131. Şube Müdürlüğü (Antalya)",
      "workGroup": "A/III",
      "date": "2023-09-20",
      "approxCost": 149754193,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber — EKAP İKN: 2023/664339 (Açık İhale, Sözleşme > YM +%2,32 teyitli). Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-97",
      "bids": [
        {
          "competitorId": "COMP-97",
          "amount": 153232500,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2023-1503987",
      "ikn": "2023/1503987",
      "kikDecisionNo": null,
      "title": "DSİ 13. Bölge Müdürlüğü (Antalya) Hizmet Binası Yapımı İşi",
      "regionId": "DSI-13",
      "subeId": "DSI-13-131",
      "subeName": "DSİ 131. Şube Müdürlüğü (Antalya)",
      "workGroup": "B/C/D",
      "date": "2024-03-05",
      "approxCost": 267630721,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber — EKAP İKN: 2023/1503987 (Açık İhale, Sözleşme > YM +%27,04 teyitli). Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-98",
      "bids": [
        {
          "competitorId": "COMP-98",
          "amount": 340000000,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2023-1083354",
      "ikn": "2023/1083354",
      "kikDecisionNo": null,
      "title": "İstanbul Beykoz Riva Deresi Mahmuz Yapımı İnşaatı",
      "regionId": "DSI-14",
      "subeId": "DSI-14-142",
      "subeName": "DSİ 142. Şube Müdürlüğü (İstanbul Anadolu)",
      "workGroup": "A/III",
      "date": "2023-11-14",
      "approxCost": 200154377.34,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber / Herpoz — EKAP İKN: 2023/1083354 (İhale: 14.11.2023). Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-99",
      "bids": [
        {
          "competitorId": "COMP-99",
          "amount": 197465497.74,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2024-1529207",
      "ikn": "2024/1529207",
      "kikDecisionNo": null,
      "title": "İstanbul Beykoz Çırçır Deresi Islahı İnşaatı",
      "regionId": "DSI-14",
      "subeId": "DSI-14-142",
      "subeName": "DSİ 142. Şube Müdürlüğü (İstanbul Anadolu)",
      "workGroup": "A/III",
      "date": "2024-12-19",
      "approxCost": 47547446.19,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber / Diyosis — EKAP İKN: 2024/1529207 (İhale: 19.12.2024; tek yüklenici teyitli). Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-100",
      "bids": [
        {
          "competitorId": "COMP-100",
          "amount": 37692424.35,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2025-2198370",
      "ikn": "2025/2198370",
      "kikDecisionNo": null,
      "title": "İstanbul Arnavutköy Türkköşe Deresi Islahı Sanat Yapısı İnşaatı",
      "regionId": "DSI-14",
      "subeId": "DSI-14-141",
      "subeName": "DSİ 141. Şube Müdürlüğü (İstanbul Avrupa)",
      "workGroup": "A/III",
      "date": "2026-02-13",
      "approxCost": 29802943.48,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "eihalebul / ihalehaberi — EKAP İKN: 2025/2198370 (İhale: 31.12.2025, Sözleşme: 13.02.2026). Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-101",
      "bids": [
        {
          "competitorId": "COMP-101",
          "amount": 19709997.4,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2020-677523",
      "ikn": "2020/677523",
      "kikDecisionNo": null,
      "title": "İstanbul Büyükçekmece Barajı Onarımı İnşaatı",
      "regionId": "DSI-14",
      "subeId": "DSI-14-141",
      "subeName": "DSİ 141. Şube Müdürlüğü (İstanbul Avrupa)",
      "workGroup": "A/I",
      "date": "2021-03-09",
      "approxCost": 4998438.44,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber / Diyosis — EKAP İKN: 2020/677523 (İhale: 12.01.2021, Sözleşme: 09.03.2021; ilk ihale bazlı bedel). Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-102",
      "bids": [
        {
          "competitorId": "COMP-102",
          "amount": 3566813.67,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2023-1344884",
      "ikn": "2023/1344884",
      "kikDecisionNo": null,
      "title": "Mardin Depolaması 2. Kademe ve Pompa İstasyonu İnşaatı (DSİ 15. Bölge)",
      "regionId": "DSI-15",
      "subeId": null,
      "subeName": null,
      "workGroup": "A/I",
      "date": "2024-03-15",
      "approxCost": 4227143653.25,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber / Diyosis — EKAP İKN: 2023/1344884 (Sözleşme: 15.03.2024). Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-103",
      "bids": [
        {
          "competitorId": "COMP-103",
          "amount": 3959934495,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2025-928140",
      "ikn": "2025/928140",
      "kikDecisionNo": null,
      "title": "Şanlıurfa Harran Ovaları Sulaması Sulamadan Dönen Suların Değerlendirilmesi İnşaatı",
      "regionId": "DSI-15",
      "subeId": null,
      "subeName": null,
      "workGroup": "A/III",
      "date": "2025-12-04",
      "approxCost": 1028135384.85,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "KİK Karar No: 2025/UY.II-2363 & TaahhütHaber — EKAP İKN: 2025/928140 (Sözleşme: 04.12.2025; ilk ihale bazlı YM/Sözleşme). Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-104",
      "bids": [
        {
          "competitorId": "COMP-104",
          "amount": 726000000,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2023-893118",
      "ikn": "2023/893118",
      "kikDecisionNo": null,
      "title": "Şanlıurfa-Merkez Karakoyun Deresi ve Yan Kolları 1. Kısım İnşaatı",
      "regionId": "DSI-15",
      "subeId": "DSI-15-151",
      "subeName": "DSİ 151. Şube Müdürlüğü (Şanlıurfa / Viranşehir)",
      "workGroup": "A/III",
      "date": "2023-10-20",
      "approxCost": 999955931,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber / KİK — EKAP İKN: 2023/893118. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-105",
      "bids": [
        {
          "competitorId": "COMP-105",
          "amount": 892047000,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2023-839470",
      "ikn": "2023/839470",
      "kikDecisionNo": null,
      "title": "Şanlıurfa-Merkez Sırrın Deresi ve Yan Kolları 1. Kısım İnşaatı",
      "regionId": "DSI-15",
      "subeId": "DSI-15-151",
      "subeName": "DSİ 151. Şube Müdürlüğü (Şanlıurfa / Viranşehir)",
      "workGroup": "A/III",
      "date": "2023-10-05",
      "approxCost": 899377132,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber / KİK — EKAP İKN: 2023/839470. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-81",
      "bids": [
        {
          "competitorId": "COMP-81",
          "amount": 768834000,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2024-366099",
      "ikn": "2024/366099",
      "kikDecisionNo": null,
      "title": "Yığınlı Tüneli Bağlantı Yolu ile Baraj Kapsamındaki Köy Yollarının İyileştirilmesi İnşaatı (Siirt)",
      "regionId": "DSI-16",
      "subeId": "DSI-16-161",
      "subeName": "DSİ 161. Şube Müdürlüğü (Ilısu Projesi / Mardin-Batman-Siirt-Şırnak Arşivi)",
      "workGroup": "A/II",
      "date": "2024-07-18",
      "approxCost": 1899653101,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber / ihalehaberi — EKAP İKN: 2024/366099 (Sözleşme: 18.07.2024). Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-106",
      "bids": [
        {
          "competitorId": "COMP-106",
          "amount": 1154992500,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2021-163401",
      "ikn": "2021/163401",
      "kikDecisionNo": null,
      "title": "Batman Hasankeyf Taşkın Koruma İnşaatı (DSİ Ilısu Projesi 16. Bölge)",
      "regionId": "DSI-16",
      "subeId": "DSI-16-161",
      "subeName": "DSİ 161. Şube Müdürlüğü (Ilısu Projesi / Mardin-Batman-Siirt-Şırnak Arşivi)",
      "workGroup": "A/III",
      "date": "2021-06-15",
      "approxCost": 366645451.64,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "KİK / Diyosis / Herpoz — EKAP İKN: 2021/163401. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-107",
      "bids": [
        {
          "competitorId": "COMP-107",
          "amount": 226646157.99,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2024-695484",
      "ikn": "2024/695484",
      "kikDecisionNo": null,
      "title": "Sivas 14 Bozkurt Arazi Toplulaştırma ve TİGH Yapım İnşaatı",
      "regionId": "DSI-19",
      "subeId": "DSI-19-191",
      "subeName": "DSİ 191. Şube Müdürlüğü (Sivas)",
      "workGroup": "A/III",
      "date": "2024-09-10",
      "approxCost": 319858707,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber — EKAP İKN: 2024/695484. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-108",
      "bids": [
        {
          "competitorId": "COMP-108",
          "amount": 194347992,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2023-1382347",
      "ikn": "2023/1382347",
      "kikDecisionNo": null,
      "title": "Sivas 13 Uzunyayla Arazi Toplulaştırma ve TİGH İnşaatı",
      "regionId": "DSI-19",
      "subeId": "DSI-19-191",
      "subeName": "DSİ 191. Şube Müdürlüğü (Sivas)",
      "workGroup": "A/III",
      "date": "2024-09-03",
      "approxCost": 289773711.81,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "Diyosis / TaahhütHaber — EKAP İKN: 2023/1382347 (Sözleşme: 03.09.2024). Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-05",
      "bids": [
        {
          "competitorId": "COMP-05",
          "amount": 176634173.1,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2023-376735",
      "ikn": "2023/376735",
      "kikDecisionNo": null,
      "title": "Sivas Divriği Kevendüzü Sulaması İkmali İnşaatı",
      "regionId": "DSI-19",
      "subeId": "DSI-19-191",
      "subeName": "DSİ 191. Şube Müdürlüğü (Sivas)",
      "workGroup": "A/III",
      "date": "2023-07-10",
      "approxCost": 249721729,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber — EKAP İKN: 2023/376735. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-109",
      "bids": [
        {
          "competitorId": "COMP-109",
          "amount": 199752964,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2025-1533483",
      "ikn": "2025/1533483",
      "kikDecisionNo": null,
      "title": "Zonguldak Ereğli Çaylıoğlu Kızlar Çayı Islahı İnşaatı",
      "regionId": "DSI-23",
      "subeId": "DSI-23-232",
      "subeName": "DSİ 232. Şube Müdürlüğü (Zonguldak)",
      "workGroup": "A/III",
      "date": "2025-10-03",
      "approxCost": 374189423.45,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber — EKAP İKN: 2025/1533483 (Pazarlık 21/b, İhale: 03.10.2025). Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-110",
      "bids": [
        {
          "competitorId": "COMP-110",
          "amount": 269522000,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2026-1415726",
      "ikn": "2026/1415726",
      "kikDecisionNo": null,
      "title": "Kastamonu İnebolu Kızılkara Mahallesi Karadağ Deresi Yapım İşi",
      "regionId": "DSI-23",
      "subeId": "DSI-23-231",
      "subeName": "DSİ 231. Şube Müdürlüğü (Kastamonu)",
      "workGroup": "A/III",
      "date": "2026-10-16",
      "approxCost": 135259346,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "eihalebul — EKAP İKN: 2026/1415726 (İhale: 28.08.2026, Sözleşme: 16.10.2026). Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-111",
      "bids": [
        {
          "competitorId": "COMP-111",
          "amount": 86575000,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2023-326847",
      "ikn": "2023/326847",
      "kikDecisionNo": null,
      "title": "DSİ 23. Bölge Müdürlüğü (Kastamonu) Hizmet Binaları ve Tesisleri İnşaatı",
      "regionId": "DSI-23",
      "subeId": "DSI-23-231",
      "subeName": "DSİ 231. Şube Müdürlüğü (Kastamonu)",
      "workGroup": "B/C/D",
      "date": "2023-06-20",
      "approxCost": 546938992.32,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber — EKAP İKN: 2023/326847 (Açık İhale, Sözleşme > YM +%0,11 ve 3 üyeli ortaklık teyitli). Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-112",
      "bids": [
        {
          "competitorId": "COMP-112",
          "amount": 547537013,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2022-1496807",
      "ikn": "2022/1496807",
      "kikDecisionNo": null,
      "title": "Ardahan Ovası AT ve TİGH Projesi İnşaatı",
      "regionId": "DSI-24",
      "subeId": "DSI-24-243",
      "subeName": "DSİ 243. Şube Müdürlüğü (Ardahan)",
      "workGroup": "A/III",
      "date": "2023-02-01",
      "approxCost": 119928206,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber — EKAP İKN: 2022/1496807 (Sözleşme: 01.02.2023). Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-113",
      "bids": [
        {
          "competitorId": "COMP-113",
          "amount": 75575001,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2024-1745030",
      "ikn": "2024/1745030",
      "kikDecisionNo": null,
      "title": "Ardahan Göle Durançam Göleti İkmali İnşaatı",
      "regionId": "DSI-24",
      "subeId": "DSI-24-243",
      "subeName": "DSİ 243. Şube Müdürlüğü (Ardahan)",
      "workGroup": "A/I",
      "date": "2025-02-21",
      "approxCost": 228062887.88,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber / Diyosis — EKAP İKN: 2024/1745030 (İhale: 15.01.2025, Sözleşme: 21.02.2025). Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-114",
      "bids": [
        {
          "competitorId": "COMP-114",
          "amount": 206023800,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2023-943468",
      "ikn": "2023/943468",
      "kikDecisionNo": null,
      "title": "Kars Arpaçay Koçköy Barajı ve Sulaması İkmali 2. Kısım İnşaatı",
      "regionId": "DSI-24",
      "subeId": "DSI-24-241",
      "subeName": "DSİ 241. Şube Müdürlüğü (Kars)",
      "workGroup": "A/I",
      "date": "2023-10-12",
      "approxCost": 321027634,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber — EKAP İKN: 2023/943468 (İhale: 12.10.2023). Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-115",
      "bids": [
        {
          "competitorId": "COMP-115",
          "amount": 319385000,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2023-1196034",
      "ikn": "2023/1196034",
      "kikDecisionNo": null,
      "title": "Kars Kağızman Çayarası Göleti İnşaatı",
      "regionId": "DSI-24",
      "subeId": "DSI-24-241",
      "subeName": "DSİ 241. Şube Müdürlüğü (Kars)",
      "workGroup": "A/I",
      "date": "2024-01-22",
      "approxCost": 215842927,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber — EKAP İKN: 2023/1196034 (İhale: 27.11.2023, Sözleşme: 22.01.2024). Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-116",
      "bids": [
        {
          "competitorId": "COMP-116",
          "amount": 187558662,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2023-418034",
      "ikn": "2023/418034",
      "kikDecisionNo": null,
      "title": "Artvin Merkez Köyler Taşkın Koruma İnşaatı",
      "regionId": "DSI-26",
      "subeId": "DSI-26-261",
      "subeName": "DSİ 261. Şube Müdürlüğü (Artvin)",
      "workGroup": "A/III",
      "date": "2023-07-25",
      "approxCost": 214498935,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber — EKAP İKN: 2023/418034. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-117",
      "bids": [
        {
          "competitorId": "COMP-117",
          "amount": 131106750,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2023-1314188",
      "ikn": "2023/1314188",
      "kikDecisionNo": null,
      "title": "Artvin Ardanuç Bulanık Deresi Sulama İnşaatı",
      "regionId": "DSI-26",
      "subeId": "DSI-26-261",
      "subeName": "DSİ 261. Şube Müdürlüğü (Artvin)",
      "workGroup": "A/III",
      "date": "2024-01-10",
      "approxCost": 799046198,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber — EKAP İKN: 2023/1314188. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-118",
      "bids": [
        {
          "competitorId": "COMP-118",
          "amount": 776730596.35,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2023-957531",
      "ikn": "2023/957531",
      "kikDecisionNo": null,
      "title": "Artvin Kemalpaşa Karaosmaniye Deresi Üst Havzası Taşkın ve Rüsubat Kontrolü 2. Kısım İnşaatı",
      "regionId": "DSI-26",
      "subeId": "DSI-26-261",
      "subeName": "DSİ 261. Şube Müdürlüğü (Artvin)",
      "workGroup": "A/III",
      "date": "2023-11-15",
      "approxCost": 299977067,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber — EKAP İKN: 2023/957531. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-119",
      "bids": [
        {
          "competitorId": "COMP-119",
          "amount": 228029000,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2026-1019891",
      "ikn": "2026/1019891",
      "kikDecisionNo": null,
      "title": "İstanbul Melen Barajı Tamamlama İnşaatı (DSİ Barajlar ve HES Dairesi)",
      "regionId": "DSI-GM",
      "subeId": "DSI-GM-BARAJ",
      "subeName": "DSİ Genel Müdürlüğü Barajlar ve HES Dairesi Başkanlığı",
      "workGroup": "A/I",
      "date": "2026-06-22",
      "approxCost": 17052124028.42,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "eihalebul / TaahhütHaber / Herpoz — EKAP İKN: 2026/1019891 (Pazarlık 21/b, Sözleşme: 22.06.2026). Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-120",
      "bids": [
        {
          "competitorId": "COMP-120",
          "amount": 14496000000,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2023-1290507",
      "ikn": "2023/1290507",
      "kikDecisionNo": null,
      "title": "Malatya Yoncalı Sulaması İnşaatı (DSİ Sulama Dairesi)",
      "regionId": "DSI-GM",
      "subeId": "DSI-GM-SULAMA",
      "subeName": "DSİ Genel Müdürlüğü Sulama Dairesi Başkanlığı",
      "workGroup": "A/III",
      "date": "2024-06-14",
      "approxCost": 3305963306,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "TaahhütHaber / Yatırımlar — EKAP İKN: 2023/1290507 (İhale: 18.12.2023, Sözleşme: 14.06.2024). Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-121",
      "bids": [
        {
          "competitorId": "COMP-121",
          "amount": 3283123000,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2020-571125",
      "ikn": "2020/571125",
      "kikDecisionNo": null,
      "title": "Adıyaman Kahta Büyükçay Barajı Yapımı İşi (DSİ Barajlar ve HES Dairesi)",
      "regionId": "DSI-GM",
      "subeId": "DSI-GM-BARAJ",
      "subeName": "DSİ Genel Müdürlüğü Barajlar ve HES Dairesi Başkanlığı",
      "workGroup": "A/I",
      "date": "2021-06-30",
      "approxCost": 671651312,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "KİK Kararları & TaahhütHaber — EKAP İKN: 2020/571125 (20. md Belli İstekliler; kesinleşen sözleşme). Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-122",
      "bids": [
        {
          "competitorId": "COMP-122",
          "amount": 486760800,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2025-2359886",
      "ikn": "2025/2359886",
      "kikDecisionNo": null,
      "title": "Malatya-Doğanyol Kutan (HİS) Göleti Yapım İşi",
      "regionId": "DSI-09",
      "subeId": "DSI-09-92",
      "subeName": "DSİ 92. Şube Müdürlüğü (Malatya)",
      "workGroup": "A/I",
      "date": "2026-02-06",
      "approxCost": 118297428.31,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İnternet araması, İKN: 2025/2359886. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-123",
      "bids": [
        {
          "competitorId": "COMP-123",
          "amount": 83827102,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2025-2388890",
      "ikn": "2025/2388890",
      "kikDecisionNo": null,
      "title": "Antalya Gazipaşa Ovası Sulaması İkmali Tamamlama Yapım İşi",
      "regionId": "DSI-13",
      "subeId": "DSI-13-131",
      "subeName": "DSİ 131. Şube Müdürlüğü (Antalya)",
      "workGroup": "A/III",
      "date": "2026-02-06",
      "approxCost": 449992201.39,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İnternet araması, İKN: 2025/2388890. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-124",
      "bids": [
        {
          "competitorId": "COMP-124",
          "amount": 331984440,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2025-2358052",
      "ikn": "2025/2358052",
      "kikDecisionNo": null,
      "title": "Antalya-İbradı İlçe Merkezi 2. Kısım Taşkın Kontrol Yapım İşi",
      "regionId": "DSI-13",
      "subeId": "DSI-13-131",
      "subeName": "DSİ 131. Şube Müdürlüğü (Antalya)",
      "workGroup": "A/II",
      "date": "2026-02-03",
      "approxCost": 26997529.83,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İnternet araması, İKN: 2025/2358052. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-125",
      "bids": [
        {
          "competitorId": "COMP-125",
          "amount": 20668000,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2025-1794836",
      "ikn": "2025/1794836",
      "kikDecisionNo": null,
      "title": "Niğde Ulukışla Ovacık Köyü Taşkın Koruma Yapım İşi",
      "regionId": "DSI-04",
      "subeId": "DSI-04-44",
      "subeName": "DSİ 44. Şube Müdürlüğü (Niğde)",
      "workGroup": "A/II",
      "date": "2025-11-20",
      "approxCost": 34419761,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İnternet araması, İKN: 2025/1794836. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-126",
      "bids": [
        {
          "competitorId": "COMP-126",
          "amount": 25992500,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2025-2059062",
      "ikn": "2025/2059062",
      "kikDecisionNo": null,
      "title": "Manisa-Demirci Alaağaç Göleti Sulaması Yapım İşi",
      "regionId": "DSI-02",
      "subeId": "DSI-02-22",
      "subeName": "DSİ 22. Şube Müdürlüğü (Manisa)",
      "workGroup": "A/III",
      "date": "2025-12-23",
      "approxCost": 159794658.76,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İnternet araması, İKN: 2025/2059062. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-127",
      "bids": [
        {
          "competitorId": "COMP-127",
          "amount": 127739541.52,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2022-1195895",
      "ikn": "2022/1195895",
      "kikDecisionNo": null,
      "title": "Kahramanmaraş-Türkoğlu Kızıliniş Göleti Sulaması Yenilemesi Yapım İşi",
      "regionId": "DSI-20",
      "subeId": "DSI-20-201",
      "subeName": "DSİ 201. Şube Müdürlüğü (Kahramanmaraş)",
      "workGroup": "A/III",
      "date": "2022-11-28",
      "approxCost": 35251521.95,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İnternet araması, İKN: 2022/1195895. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-128",
      "bids": [
        {
          "competitorId": "COMP-128",
          "amount": 26621000,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2024-700713",
      "ikn": "2024/700713",
      "kikDecisionNo": null,
      "title": "DSİ 181. Şube (Isparta) Taşkın ve Kurutma Tesisleri Onarımı (2024)",
      "regionId": "DSI-18",
      "subeId": "DSI-18-181",
      "subeName": "DSİ 181. Şube Müdürlüğü (Isparta)",
      "workGroup": "A/II",
      "date": "2024-06-28",
      "approxCost": 24572129.79,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İnternet araması, İKN: 2024/700713. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-129",
      "bids": [
        {
          "competitorId": "COMP-129",
          "amount": 21457311.18,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2021-683053",
      "ikn": "2021/683053",
      "kikDecisionNo": null,
      "title": "Gaziantep-Merkez Yamaçoba Göleti Yükseltilmesi ve Sulaması Yapım İşi",
      "regionId": "DSI-20",
      "subeId": "DSI-20-202",
      "subeName": "DSİ 202. Şube Müdürlüğü (Gaziantep)",
      "workGroup": "A/I",
      "date": "2021-12-08",
      "approxCost": 62480968.01,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İnternet araması, İKN: 2021/683053. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-130",
      "bids": [
        {
          "competitorId": "COMP-130",
          "amount": 71830154.34,
          "isValid": true
        }
      ]
    },
    {
      "id": "TND-2019-309768",
      "ikn": "2019/309768",
      "kikDecisionNo": null,
      "title": "Mersin-Gülnar Yassıbağ Göleti Sulaması İkmali Yapım İşi",
      "regionId": "DSI-06",
      "subeId": "DSI-06-62",
      "subeName": "DSİ 62. Şube Müdürlüğü (Mersin)",
      "workGroup": "A/III",
      "date": "2019-07-23",
      "approxCost": 37262856.64,
      "nCoeff": null,
      "reportedBoundaryValue": null,
      "evalRule": "AUTO_REJECT",
      "verificationStatus": "SECONDARY_SOURCE",
      "officialSourceType": "IKINCIL_KAYNAK",
      "verificationSource": "İnternet araması, İKN: 2019/309768. Resmî sayfada teyit edilmedi.",
      "winnerCompetitorId": "COMP-131",
      "bids": [
        {
          "competitorId": "COMP-131",
          "amount": 27523759.8,
          "isValid": true
        }
      ]
    }
  ]
};
}

const DATABASE_VERSION = '2.7.0';

/**
 * 2.7.0 öncesi veritabanlarında uydurulmuş sınır değer ve teklifler vardı. Bu sürüme geçerken
 * programla gelen kayıtlar temiz halleriyle değişir, otomatik taramanın eklediği eski kayıtlar
 * atılır (tarama onları yeniden bulur), kullanıcının kendi girdiği kayıtlar ise korunur.
 */
function migrateLegacyDatabase(old) {
  const db = createInitialVerifiedDatabase();
  const knownIkn = new Set(db.tenders.map(t => t.ikn));
  const byId = new Map(db.competitors.map(c => [c.id, c]));
  const invented = ['capacitySaturationPct', 'maxTenderCapacityTL', 'activeProjectCount', 'fduCompetencyScore'];

  const userTenders = (old.tenders || []).filter(t => /^T-/.test(t.id || '') && !knownIkn.has(t.ikn));
  const referenced = new Set(userTenders.flatMap(t => (t.bids || []).map(b => b.competitorId)));

  for (const c of old.competitors || []) {
    const current = byId.get(c.id);
    if (current) {
      for (const key of ['website', 'websiteOwner', 'partnerWebsites', 'websiteProfile']) {
        if (c[key] !== undefined) current[key] = c[key];
      }
      // Kullanıcının eklediği durum bilgileri customDiscountShift alanıyla ayrılır.
      const added = (c.signals || []).filter(s => s.customDiscountShift !== undefined && !(current.signals || []).some(x => x.id === s.id));
      current.signals = [...(current.signals || []), ...added];
    } else if (!c.syncedAutomatically || referenced.has(c.id)) {
      const kept = { ...c };
      invented.forEach(k => delete kept[k]);
      if (/^(EKAP-|CSV-)/.test(kept.taxId || '')) kept.taxId = null;
      db.competitors.push(kept);
    }
  }

  for (const t of userTenders) {
    const kept = { ...t, verificationStatus: 'VERIFIED_MANUAL' };
    // Eski form sınır değeri sormuyor, N = 1,20 varsayımıyla kendisi hesaplıyordu.
    kept.reportedBoundaryValue = null;
    kept.winnerCompetitorId = null;
    kept.dataNote = 'Eski sürümde sınır değer ve kazanan otomatik hesaplanmıştı; silindi. Biliyorsanız kaydı yeniden giriniz.';
    db.tenders.unshift(kept);
  }
  return db;
}

if (typeof window !== 'undefined') {
  window.DSI_REGIONS = DSI_REGIONS;
  window.DSI_BRANCHES = DSI_BRANCHES;
  window.inferDsiBranch = inferDsiBranch;
  window.DSI_WORK_GROUPS = DSI_WORK_GROUPS;
  window.SIGNAL_TYPES = SIGNAL_TYPES;
  window.OFFICIAL_SOURCE_TYPES = OFFICIAL_SOURCE_TYPES;
  window.DATABASE_VERSION = DATABASE_VERSION;
  window.migrateLegacyDatabase = migrateLegacyDatabase;
  window.VERIFICATION_LEVELS = VERIFICATION_LEVELS;
  window.MIN_RECORDS_FOR_ESTIMATE = MIN_RECORDS_FOR_ESTIMATE;
  window.BidMarketModel = BidMarketModel;
  window.KikBoundaryEngine = KikBoundaryEngine;
  window.CompetitorPredictionEngine = CompetitorPredictionEngine;
  window.RegionalAnalysisEngine = RegionalAnalysisEngine;
  window.MonteCarloTenderSimulator = MonteCarloTenderSimulator;
  window.EkapSmartParser = EkapSmartParser;
  window.createInitialVerifiedDatabase = createInitialVerifiedDatabase;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    DSI_REGIONS,
    DSI_BRANCHES,
    inferDsiBranch,
    DSI_WORK_GROUPS,
    SIGNAL_TYPES,
    OFFICIAL_SOURCE_TYPES,
    DATABASE_VERSION,
    migrateLegacyDatabase,
    VERIFICATION_LEVELS,
    MIN_RECORDS_FOR_ESTIMATE,
    BidMarketModel,
    knownAmount,
    tenderSdDiscountPct,
    tenderWinnerAmount,
    tenderWinnerDiscountPct,
    KikBoundaryEngine,
    CompetitorPredictionEngine,
    RegionalAnalysisEngine,
    MonteCarloTenderSimulator,
    EkapSmartParser,
    createInitialVerifiedDatabase
  };
}
