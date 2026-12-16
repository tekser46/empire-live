# TASKS

## Tamamlanan (2026-12-14)
- [x] Geliştirme ortamı kontrolü; Blender MCP bağlantısı test modeliyle doğrulandı
- [x] Monorepo iskeleti, ROADMAP.md, TASKS.md, CLAUDE.md, README.md
- [x] `packages/shared`: devlet tanımları, olay tipleri, harita ölçüleri
- [x] `packages/game-engine`: kaynaklar, inşaat, 7 seviye, güç, turnuva, günlük/sezon, ittifak, görev, moderasyon (10 test)
- [x] `packages/tiktok-connector`: adaptör, yeniden bağlanma, tekrar filtresi, simülatör (6 test)
- [x] `packages/database`: JSON dosya kaydı
- [x] `apps/server`: Socket.io yayını, panel komutları, derlenmiş arayüzlerin sunulması
- [x] Blender ile prosedürel modeller: 5 başkent, binalar, doğa, karakterler, aslan, arazi
- [x] `apps/game`: 9:16 yayın ekranı, kamera yönetmeni, hava/gece-gündüz, hediye animasyonları, sıralama
- [x] `apps/admin` ilk sürüm: TikTok bağlantısı, simülatör, devletler, hız/hava/turnuva/sıfırlama, kayıtlar, önizleme
- [x] Simülatörle uçtan uca deneme (tarayıcıda), tip kontrolü, testler, üretim derlemesi

## Sıradaki
- [ ] Gerçek TikTok yayınıyla bağlantı testi (kullanıcının canlı yayını gerekli)
- [ ] OBS Studio kurulumu (kullanıcı) ve OBS içinde deneme
- [ ] TikTok arayüzünün kapattığı alanlara göre ekran yerleşimi (sohbet alt kısmı örter)
- [ ] PostgreSQL + Prisma kaydı
- [ ] Panel: oyuncular, moderasyon, hediye eşleştirme, ekonomi ayarları, yedekten dönme, performans
- [ ] Panel parolası (sunucu dışarı açılacaksa zorunlu)
- [ ] Yerel/ücretsiz TTS ile sesli anlatıcı; KU/AR/FA/DE metinleri
- [ ] LOD, uzun süreli çalışma ve performans testi

## 2026-12-14 — savaş, rütbe ve harita aşaması
- [x] Kalıcı rütbeler, katılım akışı, taht devirme ve ekran afişi
- [x] Birlik hediyeleri, 3D birlik modelleri, haraç, fetih, müttefik yardımı
- [x] Devlete özgü unvan ve kademe adları; lider adları ve profil resimleri
- [x] Harita: gerçek sınırlar, göller, ince nehirler; Eyyûbî sınırlı Kürdistan, Pers sınırlı İran; Mısır kaldırıldı
- [x] Savaş kaybedene 7 gün dokunulmazlık; otomatik ticaret, nüfus ve gelir
- [x] Senaryo taslağı: `docs/SENARYO.md`
- [ ] Senaryo onayı ve büyüyen sınırlar
- [ ] Cami, kilise, kule, gemiler, görkemli saray
- [ ] Telifsiz müzik; simülatör ve panel güncellemesi; savaşın ekranda denenmesi
- [x] Harita: sultanlığa kadar yalnız sınır çizgisi, sonra renk; anlaşılır kademe adları

## 2026-12-14 — kaleler, seviye ve harita
- [x] Türkçe spiker (OpenAI `gpt-live-1.1`), izleyici karşılama, "nasıl oynanır", savaş afişi
- [x] Seviye puandan otomatik; jeton başına 10 puan
- [x] 20 bin puanda kale, 2 bin puanda garnizon; 30 kaleden sonra genişleyen sınır
- [x] Fetihte önce bütün kaleler; hediyeden 1/5 haraç; 50 bin puanda bağımsızlık
- [x] 3 gün desteksiz devletin koruması kalkar
- [x] Kale, pazar, kervansaray, çadır, iç kale ve surlu saray modelleri
- [x] Harita: Edirne/Trakya, boğazlar, Ege kıyısı, doğal nehirler
- [x] Avrupa ve kuzeye harita büyütme, yeni devletler
- [x] İzleyicinin adını taşıyan beylik kalesi

## 2026-12-14 — beylik, kuşatma, on devlet
- [x] 500 jetonla izleyici beyliği; uzun kuşatma, spiker anlatımı, `savunma` / `saldır` / `geri çekil` (yalnız hükümdar)
- [x] Savaş: kale haraca bağlanır; fetih: bir seferde tek kale; kuşatma sonrası 1 gün savaş yok
- [x] Universe sonrası "asker 0" hatası; hediye standardı
- [x] Devlet bir kez seçilir
- [x] İşgal edilen payitaht sınıra taşınır / beylik olarak yeniden kurulur
- [x] Büyütülmüş harita; tarihî şehir adlı kaleler; Türk payitahtı İstanbul
- [x] Altı yeni devlet: Rus, Lehistan, Alman, Fransız, İngiliz, Emevî (Blender `realms.py`)
- [x] Açılışta ve 30 saniyede bir ülke anlatımı; on devlete göre sıralama ve harita etiketleri
- [x] Orduların denizden gemiyle geçmesi (savaş kadırgası modeli, dümen suyu, kıyı kuşatması)

## 2026-12-14 — yeni denge
- [x] 3 beğeni = 1 asker; gül 25 asker (bütün hediyeler aynı oranda)
- [x] Seviye eşikleri yükseltildi (25 bin … 3 milyon puan)
- [x] 5.000 puanda 1 garnizon, 10 garnizonda 1 kale, devlet başına en çok 30
- [x] Her 500 jetonluk hediye gönderenin adıyla garnizon; 10'unda kendi kalesi
- [x] Garnizon kampı görünümü (kule + çadırlar); çakışan harita etiketleri sırayla gösteriliyor

## 2026-12-14 — ordugâh, büyük taarruz, savunma takviyesi
- [x] `!ordugah <devlet>`: hedefin yakınına ordugâh, toplanma, `saldır` ile ya da 60 saniye sonra hücum
- [x] Hedef kaleye öteki garnizonlardan kendiliğinden takviye yürüyüşü; kale dayanırsa askerler geri döner
- [x] Büyük ordu karadan ve denizden iki koldan ilerler (görsel); ordugâh çadırları ve afişleri
- [ ] Ekranda denenmedi: ordugâha müttefik katılımı ve ordugâhlı fetih (yalnız motor testleri geçti)

## 2026-12-14 — savaş hesabı
- [x] Her birime saldırı, savunma ve sur yıkma değeri
- [x] Sur ayaktayken savunan iki kat (2'ye 1), yıkılınca 1,5; toplar suru hızlı yıkar
- [x] Ekranda saldırı gücü, savunma gücü ve "sur ×2"; spiker kuşatma başında iki gücü söyler

## 2026-12-14 — topçu
- [x] Sur yıkılınca çarpışma bire bir (katsayı 1,5 yerine 1)
- [x] Topçu gücü arttıkça surlar daha çabuk yıkılır, savaş daha çabuk biter (en az 20 sn)
- [x] "Surlar yıkıldı" duyurusu ve savaş satırında yazısı

## 2026-12-14 — kuşatma, teslim, halk, yayıncı ayarı
- [x] Birim güçleri (süvari 2, tüfekli 3 kat; mızraklı atlıya karşı 4); hediye topu en çok 500
- [x] 10 top = 1 gedik (5 sn), 100 gedikte sur yıkılır; kayıttaki toplar yeni ölçeğe çevrilir
- [x] Devlet listesinde hükümdar, vezirler ve halk (panel)
- [x] İnce kesik yol çizgileri; ordugâhta birlik türleri ayrı ve üç sütun halinde
- [x] Kuşatma canlandırması: gemiden sırayla iniş, kuşatma, top atışı, ateş, yıkılan sur, göğüs göğüse çarpışma
- [x] `teslim` komutu; düşen sarayın 1 gün yanması, toprağın renge geçmesi, yeni beyliğe 3 gün koruma
- [x] Halk sayısı; halk biterse devlet dağılır; paylaşım 1 top getirir
- [x] Ekranda hediye–asker rehberi ve komut listesi
- [x] Panelde yapay zekâ sesini aç/kapa
- [ ] Ülkeye özgü saray, kale, asker taslakları (`docs/tasarim/`): kullanıcı onayı bekliyor, oyuna eklenmedi
- [ ] Ekranda denenmedi: `teslim` akışı ve toprağın kazanana geçmesi (motor testleri geçti)

## 2026-12-14 — halk kuralı, kurallar sitesi, denge paneli
- [x] Halk kendiliğinden azalmaz; yenilen kalenin halkı 5 dakikada 5 erir, bitince kale saldırana geçer;
      5.000 üstünde her 3 kişiden 1 asker
- [x] Kurallar sitesi (`/kurallar`): komutlar, asker güçleri, hediyeler, savaş, kale, halk, seviyeler
- [x] Panelde hediye–birim tablosu, saldırı/savunma ve "kim kime karşı güçlü" tablosu; savaş bunları kullanır
- [x] Panelde kaynak sütunları yerine asker dökümü
- [ ] Ekranda denenmedi: haraçtaki kalenin eriyip el değiştirmesi (motor testleri geçti)

## 2026-12-14 — devletlere özgü saray, kale ve asker
- [x] 10 devletin sarayı, sınır kalesi, piyadesi, okçusu ve süvarisi (Emevî'de deve) oyuna eklendi
- [x] Kale bayrağı her tasarımın direğinden dalgalanır; haraçta toplayanın bayrağı üstte
- [x] Başkent muhafızları da kendi devletinin kıyafetini giyer
- [x] Ekranda denendi: saraylar, kaleler, yürüyüş, iki kuşatma, haraca bağlanan kale
- [ ] Zayıf bir bilgisayarda ve OBS ile birlikte akıcılık denenmedi

## 2026-12-14 — seviye yapıları (taslak) ve mantık denetimi
- [x] 10 devlet için 1–5. seviye yapıları modellendi, çizim sayfaları üretildi (`docs/tasarim/6_…`, `7_…`)
- [ ] Kullanıcı onayı; onaydan sonra oyuna ekleme (GLB düğümleri ve `Kingdoms.tsx`)
- [x] Oyun motoru mantık denetimi; bulgular `docs/KARSILASTIRMA.md` içinde
- [ ] Bulunan hataların düzeltilmesi

## 2026-12-14 — altın ekonomisi, sınırsız kale, ikinci saray, çadır savaşı
- [x] Hediye hazineye altın yazar; askeri yalnız hükümdar komutla alır; fiyatlar panelden
- [x] Kale sınırı kalktı; kale en çok garnizonu verenin adını taşır; fethedilen şehirde ikinci saray
- [x] Müttefikteki ordu evine döner; savunma/saldırı komutları düzeltildi; beylikler arası çadır savaşı
- [x] İmparatorluk 4,4 milyon, son seviye 8,8 milyon puan
- [x] 1–5. seviye yapıları oyuna eklendi (saray yalnız 6. seviyeden itibaren)
- [x] Yatay (masaüstü) görünüm
- [ ] Ekranda net doğrulanmadı: ikinci saray

## 2026-12-14 — aylık sezon ve şampiyonlar sayfası
- [x] Sezon takvim ayı oldu; ay sonunda devletler sıfırlanır, oyuncu XP ve başarıları kalır
- [x] `/sampiyonlar`: ayın imparatoru, hükümdarlar, vezirler, toprak yüzdesi, kale, saray, puan
- [x] Motor testleri 109/109; test sunucusunda ay devri ve sayfa denendi
- [ ] İnternetten canlı izleme: internete açma (tünel ya da barındırma) — kullanıcı kararı bekliyor

## 2026-12-14 — canlı izleme hazırlığı ve kod yazanı engelleme
- [x] Yalnız izlenen ayrı kapı (`PUBLIC_PORT`); panel, komut ve ses yok; izleyici TikTok kimliği gönderilmez
- [x] Panel parolası (`ADMIN_PASSWORD`), 5 yanlış denemede 1 dakika kilit
- [x] Kod yazan izleyici otomatik engellenir; panelde liste ve engel kaldırma
- [x] Testler: motor 112, sunucu 12; deneme sunucusunda uçtan uca denendi
- [ ] İnternet üzerinden deneme yapılmadı; aydınlatma metni yazılmadı

## 2026-12-14 — yayıncı sesi, beğeni hedefi, takip teşekkürü, yayın hızı
- [x] Spiker TikTok yayıncısı üslubunda (örnek ses üretildi)
- [x] Takipçi/beğeni analizi ve oyun motorunda simülasyon (`docs/BUYUME-ANALIZI.md`)
- [x] Ortak beğeni hedefi çubuğu, “takip et” satırı, takip teşekkürü, panelde puan çarpanı
- [x] `pnpm kurallar` düzeltildi (altın ekonomisinden beri çalışmıyordu)
- [x] Testler: motor 116, sunucu 12; deneme sunucusunda ekranda denendi
- [ ] Gerçek yayında etkisi ölçülmedi; en çok beğenenler listesi ve yayın sayaçları yapılmadı

## 2026-12-14 — ordular suyun kenarından yürüyor
- [x] Bütün kara yürüyüşleri (büyük ordu, küçük ordu, takviye) koyları dolanıyor
- [x] Sığ suya denk gelen asker kıyıya alınıyor (kuşatma, ordugâh, muhafız ve halk dahil)
- [x] Test: gerçek haritada bütün başkent çiftleri, suda duran asker 0 (`apps/game/test/routes.test.ts`)

## 2026-12-14 — baştan sona kontrol
- [x] Tip denetimi, testler, derleme; rastgele olaylarla motor yük denemesi; ekran ve sunucu kodu incelemesi
- [x] Yorumla motoru hataya düşürme, yarıda kesilen indirmede açık kalan dosya, panelin adres kontrolü
- [x] Kaleden sonra gelen hediyelerin garnizon kurmaması, müttefikin tek başına hücumu, hemen geri çekilince
  24 saat koruma, saat geri alınınca ay sıfırlanması, bozuk sayıların kayda işlemesi
- [x] Büyük hediye gösterisinin atılması, geç oyunda asker/halk sığmaması, panelde “1.000”, saray sayacı,
  güç sıralaması, müttefik zafer yazısı, ilk büyük hediyede haritanın boşalması, ekran belleği
- [ ] Karar bekliyor: fetih seferindeyken satın alınan asker orduya katılmıyor; hediyeyle yerleşen izleyici
  devlet seçemiyor
- [ ] Açık: izleyici kayıtları hiç silinmiyor (çok kalabalık uzun yayında kayıt büyür); internetten izlemede
  izleyici başına yaklaşık 1 Mbit/sn gider

## 2026-12-14 — yayın akışı: yerleşim, sayaçlar, savaş saati, yayın sonu, sesler
- [x] TikTok yerleşimi (sıralama sohbetin üstünde, alt bölüm karartılır) ve solda/sağda kamera alanı
- [x] Ekranda yayının en çok jeton gönderen ve en çok beğenen üçer kişisi
- [x] Panelde yayın sayaçları ve önceki yayınlar (`data/yayin.json`); yayın sonu ekranı ve spiker vedası
- [x] Savaş saati (panelden aralık ya da hemen): beğeni/paylaşım 3 kat, alınan asker 2 kat
- [x] Oyun içinde üretilen ses efektleri ve fon müziği (en güçlü devletin makamıyla), panelden ses düzeyi
- [x] Fetih seferindeyken alınan asker orduya katılıyor; yalnız bakıp geçen izleyici kaydı ertesi gün siliniyor
- [x] Testler: motor 129, sunucu 15, ekran 2, bağlantı 6; deneme sunucusunda ekranda denendi
- [ ] Sesler kulakla dinlenmedi; TikTok yerleşimi gerçek yayında denenmedi

## 2026-12-14 — ekran, gerçek TikTok görüntüsüne göre
- [x] Sıralama ve komutlar 5 sn görünür, 5 sn gizli
- [x] Yerleşim kullanıcının gönderdiği yayın görüntüsünden ölçülüp yeniden yapıldı (y 360–1200, x 96–984)
- [x] Panel önizlemesi TikTok’un örttüğü yerleri gösteriyor
- [ ] Gerçek yayında telefonda bakılmadı; maç (PK) ekranında görüntü yarıya indiği için yazılar küçülür

## 2026-12-14 — cami, kilise, savaş gemisi
- [x] On devlete özgü cami/kilise (2. seviyeden itibaren payitahtta)
- [x] Savaş gemisi yeniden modellendi (mahmuz, kürekler, kalkanlar, çizgili yelken; eski yelkendeki delikler giderildi)
- [x] Harita etiketleri sabit; yalnız sıralama ve komutlar 5 sn görünüp 5 sn kayboluyor
- [x] Testler: motor 129, sunucu 15, ekran 2, bağlantı 6; deneme sunucusunda Rus kilisesi ve savaş filosu görüldü
- [ ] Diğer dokuz yapı oyun içinde yakından tek tek bakılmadı (Blender önizlemeleri kontrol edildi)

## 2026-12-14 — suda duran yapılar
- [x] Denize, göle ya da nehre taşan payitaht, kale, pazar, han ve çadırların altına taş rıhtım
- [x] Kuşatmada askerler taşın üstünde durur
- [x] Testler: ekran 5; oyunda İstanbul, Londra, Emevî ve Irak payitahtları ile üç kale yakından görüldü
- [ ] Taş üstünde canlı bir kuşatma izlenmedi

## 2026-12-14 — her şey karaya
- [x] 10 başkent ve 225 kale yerinde deniz ve nehir yok (nehirler dolanıyor, kıyı altlarına uzatıldı)
- [x] İstanbul Boğazı şehrin çevresinden yeniden açıldı
- [x] Pazar, han ve garnizon çadırları kuru tarafa kuruluyor
- [x] Testler: motor 129, sunucu 15, ekran 7; oyunda İstanbul, Londra, Irak ve Anadolu görüldü
- [ ] Gerçek oyun ekranında (yayın yerleşimiyle) bakılmadı

## 2026-12-14 — Marmara geri geldi
- [x] Kıyı çizgisi eski haline döndü (deniz doldurma kaldırıldı); Marmara ve Boğaz yerinde
- [x] İstanbul, Londra, Bağdat ve Şam biraz kaydırıldı; 54 kıyı kalesi en çok 1,4 birim içeri alındı
- [x] Kale yeri 225 → 222 (İstanbul'un yeni yerine denk gelenler); kayıtlı kaleler korundu
- [x] Testler: motor 129, sunucu 15, ekran 8; gerçek sunucu yeni haritayla yeniden başlatıldı

## 2026-12-14 — Haraçta iki bayrak
- [x] Haraç ödeyen kalenin iki yan burcunda kendi bayrağı ve haraç alanın bayrağı (haraç bitince eski tek bayrak)
- [x] Haraçgüzar payitaht ve haraç ödeyen ikinci saray da iki bayrak asıyor
- [x] Testler: ekran 9; derlendi; deneme sayfasında haraç verisi taklit edilerek gözle bakıldı

## 2026-12-14 — TikTok kuralları ve panel
- [x] Bütün kontroller baştan: 6 pakette tip hatası yok, testler geçti, derleme tamam
- [x] TikTok LIVE kuralları resmi sayfalardan okundu, `docs/TIKTOK.md`ye tablo yazıldı
- [x] Seyrek etkileşim çağrısı, yapay zekâ sesi etiketi, bağlantı reddi, kurallar sayfasına yaş ve “ödül yok” notu
- [x] Panel sekmeli; canlı akış, duyuru, kontrol listesi, oyuncu engelleme, yasaklı sözcük, yedek al/geri yükle
- [x] Testler: motor 134, sunucu 18, bağlayıcı 6, ekran 9; panel deneme sunucusunda elle denendi
- [x] Karar (kullanıcı): devlet adları değişmeyecek; TikTok çatışma/ayrışma kuralı riski biliniyor

## 2026-12-14 — Uygunsuz yazanların tespiti
- [x] Yorumlarda küfür/hakaret, siyaset/nefret, bağlantı/reklam ve ek sözcükler tanınıyor
- [x] Panel: “Uygunsuz yazanlar” listesi (Engelle / Geç / temizle), sekmede sayı, canlı akışta işaret
- [x] Testler: motor 135, sunucu 19; panel deneme sunucusunda denendi

## 2026-12-14 — Panel: Canlı ekranı
- [x] Canlı sekmesi: uyarılar, yayın sayıları, teşekkür sırası, akış, duyuru, grafikler, devlet güçleri
- [x] Oyuncu kartı (her ada tıklanır), isteğe bağlı sesli uyarı
- [x] Testler: motor 136, sunucu 20, ekran 9; panel deneme sunucusunda denendi

## 2026-12-14 — Büyük hediye kutlaması ve kazanç
- [x] 200+ jetonda ekran efekti, stadyum sesi, yapay zekâ spiker bağırışı; panel ayarı ve deneme düğmesi
- [x] Panel önizlemesinde ses açma düğmesi
- [x] Kazanç sekmesi (tahmini tutarlar, düzenlenebilir oranlar, yalnız gerçek hediyeler)
- [x] Testler: motor 136, sunucu 22, ekran 9
- [ ] Ücretli spiker bağırışı gerçek OpenAI sesiyle dinlenmedi

## 2026-12-14 — Kayıtlı sesler
- [x] OpenGameArt'tan müzik ve savaş/kutlama sesleri indirildi (kullanıcı onayı; CC0 + tezahürat CC BY 4.0)
- [x] Sakin ve savaş müziği, boru, top, kılıç, asker uğultusu, hediye kademesine göre tezahürat ve havai fişek
- [x] Deneme sunucusunda hediye ve kuşatmayla çaldıkları ölçüldü
- [ ] Seslerin kulakla dinlenip seviye ayarı (kullanıcı)

## 2026-12-14 — Kamera, logo, konuşurken kısma
- [x] Panelden kamera: sürükle, yaklaştır, devlete git; oyun ekranında fare
- [x] Geniş ekranda güç sıralaması sabit, küçük satırlarda puan kesilmiyor
- [x] Yeni logo ekranda, panelde ve sayfalarda
- [x] Spiker/bağırış/mikrofon konuşurken müzik ve efektler kısılır (bağırışta müziğin erken açılması düzeltildi)
- [x] Testler: motor 136, sunucu 22, ekran 9; tarayıcıda denendi (mikrofon yapay sesle)
- [ ] Gerçek mikrofonla denenmedi (kullanıcının izin vermesi gerekir)
- [x] Devletlere özgü müzik: 10 parça indirildi (onaylı), öndeki devletinki çalıyor, atıflar eklendi
- [x] Kutlamada futbol nidası ve “yapay zekâ sesi” yazısı kaldırıldı
- [ ] Parçalar kulakla dinlenmedi: ses düzeyleri ölçümle eşitlendi

## 2026-12-14 — Yayın öncesi kontrol (TikTok LIVE Studio kurulu)
- [ ] Oyunu LIVE Studio sahnesine ekle (Bağlantı kaynağı `http://localhost:3001/`, olmazsa pencere yakalama);
  ses geliyor mu bak; takipçi hedefi çubuğunu haritanın ortasından çek
- [ ] Gerçek yayında olay akışını doğrula (panel → kullanıcı adı → Bağlan)
- [ ] İlk yayından önce deneme kaydını sıfırla (yedek alarak; kullanıcı onayıyla)
- [ ] Kamera yok (web kamerası bulunamadı), mikrofon doğrulanmadı
- [ ] Panel ayarları: puan çarpanı ×10 → ×1, oyun sesleri %10, ücretli spiker ve yapay zekâ sunucu açık
- [ ] Sunucuyu kullanıcının tek tıkla başlatacağı bir dosya yok

## 2026-12-14 — Bayraklar ve yayın penceresi
- [x] Her devlete kendi bayrağı (Türk: ay yıldız); harita, ordular ve sıralama aynı çizimi kullanıyor
- [x] `yayin-penceresi.cmd`: sunucuyu ve dikey oyun penceresini açar (LIVE Studio bağlantı kaynağı yerine)
- [x] LIVE Studio'da “Pencere yakalama” ile eklendi, önizlemede görüldü
- [ ] Takipçi hedefi çubuğu sıralamayı örtüyor; yayında sesin gittiği doğrulanmadı

## 2026-12-14 — İlk yayın için temizlik
- [x] Kayıt `data/yedek-2026-12-14-yayin-oncesi/` klasörüne kopyalandı; 30 deneme oyuncusu ve puanlar sıfırlandı,
  puan çarpanı ×1
- [ ] Panelde eski yayın sayıları (`data/yayin.json` geçmişi) ve uyarı listesi deneme verisiyle duruyor

## 2026-12-14 — Yayın penceresi bekçisi
- [x] `yayin-bekci.ps1`: küçültülen oyun penceresini arkaya geri getirir (iki kez denendi); pencere kapanınca çıkar

## 2026-12-14 — Dikey yayın yerleşimi (ilk yayında görülen)
- [x] İzleyiciye uzun cevap kartı (“Nasıl oynanır?” gibi) artık sıralamanın üstüne binmiyor, onun yerini alıyor
- [x] Logo yaklaşık iki katına çıktı; deneme sunucusunda TikTok'un örttüğü yerlerle birlikte bakıldı
- [ ] Yayındaki oyuna alınmadı: `pnpm build` ve oyun penceresinde F5 (kullanıcı onayı)

## 2026-12-14 — Anlatım alanı yeniden tasarlandı
- [x] Dikey yayında boydan boya bant, yaklaşık iki kat büyük yazı; komutlar “Herkes” ve “Hükümdar”, adımlar ayrı
  sayfa. Beş sayfa ve “Nasıl oynanır?” kartı deneme sunucusunda görüldü; geniş ekran bozulmadı
- [x] Hediye kutlaması, taht ve savaş duyurusu sırasında bant gizleniyor
- [ ] Yayındaki oyuna yayından sonra alınacak (`pnpm build`, oyun penceresinde F5); telefonda bakılacak

## 2026-12-14 — Dikey yerleşim telefondaki görüntüye göre
- [x] Üst şerit yukarı (y 128), sıralama sohbetin hemen üstüne (y 1320), harita ortada açık; yazılar büyüdü;
  kamera bakış noktası 60 birim yukarı alındı. Deneme sunucusunda `?tiktok` ile görüldü
- [ ] Yayındaki oyuna alınmadı (`pnpm build`, oyun penceresinde F5) ve gerçek telefonda bakılmadı

## 2026-12-14 — Yeni gelene bildirim, ilk gerçek bağlantı
- [x] İlk kez gelen izleyici için üstten inen büyük “Yoruma ülkeni yaz!” bildirimi (on devlet bayraklı);
  deneme sunucusunda görüldü
- [x] Benzetim kapatıldı, sahte veri yedeklenip sıfırlandı, oyun gerçek TikTok yayınına bağlandı (yorum geldi)
- [ ] Bildirim ve yeni yerleşim yayındaki oyuna alınmadı; hediye/beğeni olayları gerçek yayında denetlenmedi

## 2026-12-14 — Yeni logo
- [x] Kullanıcının paylaştığı görsel (saydam PNG) kırpılıp `assets/brand/logo.webp` yapıldı; dikey yerleşimde
  görüldü. Yayındaki ekrana henüz alınmadı

## 2026-12-14 — Sıralama genişletildi
- [x] Dikey yayında liste x 40–1040 (üstü y 818), yazılar büyüdü, arkadaki yedi devlet üçer üçer. Deneme
  sunucusunda görüldü; yayındaki ekrana henüz alınmadı

## 2026-12-14 — Yeni ekran yayındaki oyuna alındı
- [x] Ayrı klasöre derlenip `apps/game/dist` üstüne eklendi (eski paketler silinmedi, açık sayfa bozulmaz);
  sunucu yeni dosyaları veriyor. Oyun penceresinde F5 gerekir (kullanıcı)
- [ ] Telefonda yeni görünüm henüz doğrulanmadı

## 2026-12-14 — Yayında çözünürlük
- [ ] Pencerenin içi 558×1024, yayın 1080×1920: yaklaşık iki kat büyütülüyor. Pencereyi ekrandan taşırmak
  denendi, yükseklik kendiliğinden 1100’e indi ve oyun masaüstü yerleşimine geçti; eski boyuta döndürüldü

## 2026-12-14 — Komut cevapları büyük
- [x] `!asker`/`!fiyat` cevapları, uyarılar ve asker takviyesi haberi haritanın ortasında büyük kutuda; deneme
  sunucusunda görüldü, yayındaki ekrana henüz alınmadı

## 2026-12-14 — Logo ve altındaki şeritler
- [x] Telefon fotoğrafında eski ekran vardı (F5 basılmamıştı); oyun penceresi yenilendi, yeni logo ve yukarı
  alınmış üst sıra yayındaki pencerede görüldü
- [x] Logo ve altındaki şeritler bir kademe daha büyütüldü; deneme sunucusunda görüldü, yayına henüz alınmadı

## 2026-12-15 — Günde üç savaş, saldırmazlık
- [x] Bir devlet günde 3 kez kuşatılabilir (arada 3 dakika, sonra gece yarısına kadar koruma); eskiden bir
  kuşatmadan sonra 1 gün korunuyordu
- [x] Yenilen devlet ayaklanırsa yeneni de ona karşı savaş açabilir
- [x] Kurallar sayfası ve senaryo güncellendi; motor 138, sunucu 22 test geçti. Çalışan sunucuya henüz alınmadı
  (yeniden başlatma ister)

## 2026-12-15 — Fetih ve toprakla imparatorluk
- [x] Fetih 4. seviyede açılır (önce 6); savaşta alınmış 5 kale ya da ordugâhı tutan devlet imparatorluk olur

## 2026-12-15 — TikTok etkileşim uyarısı
- [x] “Beğeni, takip ve hediye çağrıları: Hiç” artık beğeni hedefi çubuğunu, “beğen/paylaş/hediye” yazılarını,
  spikerin yorum sorularını, anlatıcının isteyen ipuçlarını ve kapanıştaki “takip et”i de kaldırır. Yayındaki
  sunucu ve ekrana henüz alınmadı

## 2026-12-15 — Savaşta sade ekran
- [x] Savaş ve fetih sürerken güç sıralaması, anlatım sayfaları, kahramanlar ve görev şeridi gizlenir; deneme
  sunucusunda görüldü, yayındaki ekrana henüz alınmadı

## 2026-12-15 — Fiyatlar ve paylaşım ödülü
- [x] Hediye altınıyla alınan asker 10 katına çıkarıldı (çalışan oyunda panel ayarı)
- [x] Paylaşımdan sonra 5 dakika beğeniler 3 kat asker getirir; motor 139, sunucu 22 test geçti. Çalışan
  sunucuya henüz alınmadı (yeniden başlatma ister)

## 2026-12-15 — Tabela komutu ve lider hükümdar
- [x] “Ülkeni seç” tabelasında nasıl seçileceği büyük yazıyla yazar
- [x] Panelde sekmelerin sağındaki düğme anlatım tabelasını kapatır / açar (ilk yeri ekran dışında kalıyordu)
- [x] Tabela kapalıyken güç sıralaması da gizlenir (deneme kopyasında görüldü)
- [x] “Aralık ayı” yerine lider hükümdarın resmi ve adı; deneme sunucusunda görüldü, yayına henüz alınmadı

## 2026-12-15 — Oyun sıfırlandı
- [x] Test hediyeleri temizlendi: yedek alınıp oyun sıfırlandı (kullanıcı onayıyla). Eski durum
  `data/state.once-sifirlama.json` ve `data/yayin.once-sifirlama.json`; ayarlar ve kazanç kaydı korundu

## 2026-12-15 — Yapay ses yazısı geri geldi
- [x] Yapay ses açıkken sağ üstte “Yapay zekâ sesi”, büyük hediye kutlamasında ve yayın sonunda aynı bilgi

## 2026-12-15 — Hediyesiz de yönetime girilir
- [x] Nüfuz: beğeni, yorum, paylaşım ve jeton toplanır; en nüfuzlu hükümdar olur (motor 140, sunucu 22 test geçti)
- [x] Beğeni ve paylaşımın devlete yazdığı puan artırıldı (3 beğeni 10 puan, paylaşım 500)

## 2026-12-15 — Hediye efektleri kaldırıldı (TikTok engelliyor)
- [x] Hediye gelince yalnız ekranda yazı satırı: 3B gösteriler (gül, kalp, galaksi, aslan, evren), hediye sesleri,
  büyük hediye “DEV HEDİYE” ekranı, konfeti ve yapay zekâ isim bağırışı, panelin “Büyük hediye kutlaması” bölümü silindi
- [x] Deneme sunucusunda görüldü: gül, aslan ve 29.999 jetonluk hediye yazı satırı olarak çıktı; kutlama öğesi yok
  (motor 140, sunucu 21, oyun 10 test geçti; sunucudan bir test çıktı çünkü kaldırılan bağırış testiydi)
- [ ] Yayındaki ekrana ve sunucuya henüz alınmadı (derleme + sunucu yeniden başlatma ister)
- Not: `openai.ts` içindeki “bağırarak söyle” ses biçimi (`VoiceStyle 'shout'`) artık hiçbir yerden çağrılmıyor

## 2026-12-15 — Yapay zekâ sunucu (kamera yerine 3B karakter)
Kullanıcının bilgisayarında kamera yok; kamera alanına spikerin sesiyle konuşan bir karakter konur.
Elle çizilen Blender modeli beğenilmedi (kaba kaldı, kullanıcıya benzemedi) ve bırakıldı; karakteri kullanıcı
VRoid Studio'da (ücretsiz) yapıp VRM olarak verir. Dosya `data/avatar/sunucu.vrm` (git'e girmez).
- [x] `@pixiv/three-vrm` (MIT) eklendi; `apps/game/src/hud/Presenter.tsx` yalnız panelden açılınca ayrı parça olarak yüklenir
- [x] Sunucu `/avatar/sunucu.vrm` adresinden dosyayı verir (yalnız yerel kapı; izleme kapısından verilmez), yoksa 404;
  `PRESENTER_FILE` ile yer değiştirilebilir (deneme için)
- [x] Ağız spikerin sesine göre oynar (`apps/game/src/hostVoice.ts`: ses elemanına çözümleyici; tarayıcı tıklama
  beklerken ses elemanına dokunulmaz, ağız yazıdan oynar), göz kırpar, nefes alır, başı yavaşça döner, önemli anlarda güler
- [x] Panel: Yayın sekmesinde “Yapay zekâ sunucu” düğmesi (`screen.presenter`, varsayılan kapalı; açınca kamera alanı da
  açılır), dosya yoksa düğme kapalı. Karakterin altında “Yapay zekâ sunucu” yazısı sabit
- [x] Deneme: küre ve kutulardan yapılmış sahte bir VRM 1.0 ile yükleme, kamera kadrajı, ağız, panel düğmesi görüldü;
  ses çözümleyicisi sentetik sesle denendi (sunucu 21, oyun 10 test geçti, tür denetimi temiz)
- [x] Karakter: kullanıcı “internette bul” dedi; VRoid'in resmî yardım sayfası CC0 saydığı `HairSample_Male` (OpenGameArt,
  “VRoid Studio CC0 models”, 15,5 MB zip) onayla indirildi ve `data/avatar/sunucu.vrm` olarak konuldu (git'e girmez). Dosyanın
  kendi künyesi de CC0, ticari kullanım serbest, anma gerekmez. Anime tarzı, kullanıcıya benzemez. `Base_Male` da denendi,
  okul üniformalıydı, seçilmedi. VRM 0.x ve 1.0 desteklenir
- [x] Kol indirme modelin dinlenme duruşuna göre ayarlanır (0.x modelde kollar havaya kalkıyordu; düzeltildi)
- [x] Yayındaki oyunda karakter kapatıldı (kullanıcı oyunun içinde istemedi)

## 2026-12-15 — Sunucu ayrı pencerede (LIVE Studio'da kamera yerine)
Kullanıcı: karakter oyunun içinde değil, LIVE Studio'da kamera olarak görünsün. Bilgisayarda web kamerası ve sanal kamera sürücüsü
(OBS) yok; bu yüzden karakter oyunun ayrı bir penceresinde açılır ve LIVE Studio'da “Pencere yakalama” kaynağı olarak, kamera
çerçevesinin üstüne konur.
- [x] `/?sunucu` adresi yalnız karakteri gösterir (`PresenterWindow`, kamera çerçevesinin oranında kart, altında “Yapay zekâ sunucu”)
- [x] Ağız için ses bilgisi pencereler arasında `BroadcastChannel` ile gider: oyun penceresi (spikerin sesini çözümleyen) saniyede 30 kez
  seviyeyi yollar, sunucu penceresi yalnız dinler (`hostVoice.ts` `broadcastHostVoice` / `followHostVoice`). İki pencere aynı Chrome
  profilinde olmalı
- [x] `yayin-sunucu.cmd`: pencereyi `yayin-penceresi.cmd` ile aynı profilde açar (oyun sunucusu kapalıysa uyarır)
- [x] Panel notu yenilendi; “Sunucu oyunun içinde de dursun” düğmesi duruyor, varsayılan kapalı
- [x] Deneme sunucusunda iki sekmeyle görüldü: sunucu sekmesi çıktı, oyun sekmesinden gelen seviyeyle ağzı oynadı
- [x] Yayındaki dosyalara alındı, oyun penceresi yenilendi, sunucu penceresi açıldı (pencere görüntüsüyle görüldü: oyunda boş kamera
  çerçevesi, sunucu penceresinde karakter). İkinci Chrome penceresi başlatıcının boyutunu yok saydığı için sayfa kendini
  420x550 içerik alanına getirir (`window.resizeTo`)
- [ ] LIVE Studio'da “Pencere yakalama” kaynağının eklenmesi (yönetici yetkisiyle çalıştığı için kullanıcıda); gerçek yayında
  spiker sesiyle ağız oynaması görülmedi
- [ ] Yayındaki ekrana ve sunucuya henüz alınmadı (derleme + sunucu yeniden başlatma ister)

## 2026-12-15 — Tek tıkla başlatıcı (`EmpireLive.exe`)
Kullanıcı: sunucuyu, yönetim panelini ve canlı yayın ekranını otomatik açan bir exe istedi.
- [x] `launcher/EmpireLive.cs` (Windows'un kendi C# derleyicisiyle derlenir, ek program gerekmez; `launcher/derle.cmd` →
  proje köküne `EmpireLive.exe`). Exe ve simge (`launcher/simge.ico`, logodan) git'e girmez
- [x] Sunucu kapalıysa `pnpm start` ile gizli başlatır (çıktı `logs/sunucu-konsol.log`), hazır olunca oyun penceresini
  (yayın profili, 574x1032), yapay zekâ sunucu penceresini (model dosyası varsa) ve yönetim panelini açar; açık olanı yeniden açmaz
- [x] Sistem tepsisinde durur (menü: panel, oyun penceresi, sunucu penceresi, çıkış); küçülen yayın pencerelerini geri getirir
  (`yayin-bekci.ps1` işini yapar). Çıkışta sunucu da kapatılsın mı diye sorar (yalnız kendi başlattığıysa)
- [x] TikTok'a **bağlanmaz**: bağlantı yalnız panelden “Bağlan” ile
- [x] Denendi: `--port=3005 --sadece-sunucu` ile deneme sunucusu 3 sn'de açıldı, hazır olunca çıkış kodu 0, sunucu ayakta kaldı
- [ ] Tam mod (tepsi + pencereler) henüz denenmedi: yayın penceresi profilini etkilediği için kullanıcı onayı bekliyor


## 2026-12-15 — Beğeniyle garnizon ve kale hediyesi
Kullanıcı kararı: her 5.000 beğeni 1 garnizon + 5.000 asker; 50.000 beğeni 1 kale; her 10 beğeni garnizonunda 10 top + 1.000 süvari + 1.000 tüfekli.
- [x] Devlet beğeni sayacı (`Kingdom.likes`, `likeMarks`), `war.raiseGarrisons`, `engine.likeMilestones`, anlatıcı satırları (tr, en)
- [x] Beğeniden gelen puan seviye verir ama garnizon saymaz (`likePoints`); yoksa kale ~11 bin beğenide gelirdi
- [x] Puanla kurulan kalelere hediye verilmez (ilk denemede Universe 9 kale = 90 top + 18 bin asker verip 2 savaş testini bozdu)
- [x] Testler: `packages/game-engine/test/likegarrison.test.ts` (4), motorun tamamı 145 geçti; kurallar sayfası, SENARYO-KALE.md, CLAUDE.md güncellendi
- [ ] Canlı sunucuda yok: derlenmiş oyun ve sunucu yeniden başlatılana kadar eski kural sürer (kullanıcı onayı)
- [x] Ortak beğeni hedefinin askeri yalnız beğeniyi veren devlete gider (eskiden oyundaki her devlete 100 asker): beğeni veren her devlet için 100 asker havuza girer, beğeni payına bölünür; ülkesiz izleyicinin beğenisi çubuğu doldurur ama kimseye asker yazmaz (`engine.ts` `cheer`, anlatıcı, ekran yazısı, kurallar sayfası, testler; motor 146 test geçti)

## 2026-12-15 — Haraçta asker vergisi
Kullanıcı kararı: haraca bağlanan her devletten her 5 saniyede 5 asker vergi alınır.
- [x] `war.ts` `collectSoldiers` / `levySoldiers`, `rules.ts` `TRIBUTE_SOLDIERS`, `TRIBUTE_SOLDIER_MS`; devlet (overlord) ve haraçtaki kale aynı devlete bağlıysa tek ödeme
- [x] Testler: `packages/game-engine/test/soldiertax.test.ts` (3); motor 149, sunucu 21 test geçti; kurallar sayfası, SENARYO-KALE.md, CLAUDE.md güncellendi
- [ ] Canlı sunucuda yok: yeniden başlatılana kadar eski kural sürer (kullanıcı onayı). Süre ve miktar `rules.ts` sabitleri

## 2026-12-15 — Saldırı ödülü
Kullanıcı kararı: her başarılı saldırıda 10 altın kazanılır.
- [x] `war.ts` `finish`: kazanılan saldırı seferi yöneten devletin hazinesine `rules.ts` `ATTACK_GOLD` (10) altın yazar; bir seferde bir kez, yardım yürüyüşü sayılmaz; panel akışında satır (anlatıcı konuşmaz)
- [x] Test: `war.test.ts` (kazanılan saldırı +10, yenilen devlete bir şey yok); motor 150 test geçti; kurallar sayfası, SENARYO-KALE.md, CLAUDE.md güncellendi
- [ ] Canlı sunucuda yok: yeniden başlatılana kadar eski kural sürer (kullanıcı onayı)

## 2026-12-15 — Asker sayısıyla garnizon
Kullanıcı kararı: beğeniyle garnizon kalsın, bir de asker sayısı 5.000e her ulaştığında garnizon kurulsun (ikisi birlikte); 10 garnizon kale, toprak büyür.
- [x] `war.ts` `soldiers` (ekrandaki ⚔ sayısı), `engine.ts` `soldierGarrisons`, `Kingdom.soldierMarks`, `rules.ts` `SOLDIERS_PER_GARRISON`; garnizon asker ölünce geri alınmaz
- [x] Testler: `soldiergarrison.test.ts` (3); iki eski savaş testi (`conquest`, `war`) büyük ordunun kurduğu garnizonu hesaba katacak biçimde güncellendi; motor 153 test geçti
- [ ] Dikkat (kullanıcıya söylendi): altınla alınan asker de sayıldığı için kale çok ucuzlar; Universe tek seferde yerin elverdiği kadar kale kurdurur
- [ ] Canlı sunucuda yok: yeniden başlatılana kadar eski kural sürer (kullanıcı onayı)

## 2026-12-15 — Test simülatörü gerçek izleyici adına
Sorun: panelde canlıdaki birinin adı yazılıp hediye yollanınca oyun aynı adlı **ayrı** bir sahte oyuncu (`sim:ad`) açıyordu.
- [x] `apps/server/src/viewer-name.ts` `realViewer`: yazılan ad oyundaki gerçek bir izleyiciyle (bütün ad; emoji/aksan/büyüklük önemsiz; `@kullanıcıadı`) eşleşirse olay onun kimliğiyle işlenir; iki kişi aynı adı taşıyorsa hata verir
- [x] `SimRequest.as` (simülatör), `admin:sim` işleyicisi, panelde Test sekmesine açıklama; testler: server 25, connector
- [ ] Canlı sunucuda yok: yeniden başlatılınca açılır (kullanıcı onayı); panelin yeni yazısı için `apps/admin/dist` de derlenmeli

## 2026-12-16 — Geri çekilme savaş sayılmaz
Sorun: kuşatma sürerken `geri çekil` / `!geri` denince kuşatılan devlete koruma yazılıyor (3 dakika ya da gece yarısı), bu yüzden aynı devlete hemen yeniden saldırılamıyordu.
- [x] `war.ts` `recall`: koruma (`shelter`) çağrısı kaldırıldı; ordu hemen eve döner, hedefe koruma ve günlük kuşatma sayısı yazılmaz. Sonuna kadar dövüşülen savaş (kazanılan ya da yenilen) eskisi gibi korur
- [x] Test: `review.test.ts` eski "kısa koruma" testi yerine "geri çekilme kimseyi korumaz, yeniden saldırılır"; belgeler (SENARYO-KALE.md §11, kurallar sayfası, CLAUDE.md)
- [ ] Not (kullanıcıya söylendi): kuşatıp geri çağırarak aynı devleti günde 3'ten fazla yoklamak artık mümkün
- [ ] Canlı sunucuda yok: yeniden başlatılana kadar eski kural sürer (kullanıcı onayı)
