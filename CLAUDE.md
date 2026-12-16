# CLAUDE.md — Proje durumu

## Proje
EMPIRE LIVE – Rise of Nations. TikTok LIVE ile entegre, gerçek zamanlı 3D medeniyet strateji oyunu.
Konum: `D:\Projeler\tiktok\empire-live` (Windows). Kullanıcıyla dil: Türkçe.

## Mevcut durum (2026-12-14)
Çalışan prototip: **10 devlet** (Türk, Kürdistan, Irak, İran, Rus, Lehistan, Alman, Fransız, İngiliz, Emevî),
Avrupa'dan İran'a uzanan 3D harita, canlı güç sıralaması, TikTok olay simülatörü, panel.
Güncel oyun kuralları: `docs/SENARYO-KALE.md`. Kurulu olanlar:
- Ekonomi: 1 jeton = 1 altın (hazine) ve 10 puan; askeri yalnız hükümdar komutla alır (`UNIT_PRICES`, panelden
  değişir); 3 beğeni = 1 asker ve 10 puan, paylaşım 500 puan
- Devlet ayda bir seçilir; rütbeler (hükümdar, 2 vezir, serasker, 5 komutan), taht devirme. Sıra **nüfuz** iledir
  (`court.ts` `standing`, `rules.STANDING`): jeton 100, beğeni 1, yorum 10, paylaşım 300 — hediyesiz de hükümdar
  olunur (kullanıcı kararı, 15.12.2026). Beğeni ve paylaşım devlete de puan yazar (`POINTS`)
- Seviye eşikleri: 25 bin, 100 bin (savaş), 300 bin, 1 milyon, 4,4 milyon (fetih, saray), 8,8 milyon
- 5.000 puan 1 garnizon, 10 garnizon 1 kale, **kale sınırı yok** (222 yer); kale en çok garnizonu verenin adıyla;
  her 500 jetonluk hediye izleyicinin adına garnizon
- **Beğeniyle garnizon** (kullanıcı kararı, 15.12.2026): devletin halkından her 5.000 beğeni 1 garnizon ve 5.000 asker; 50.000 beğeni
  1 kale, her 10 beğeni garnizonunda 10 top + 1.000 süvari + 1.000 tüfekli (`rules.ts` `LIKES_PER_GARRISON`, `CASTLE_GIFT`;
  `engine.ts` `likeMilestones`, `war.ts` `raiseGarrisons`). Beğeniden gelen puan seviye verir ama garnizon saymaz (`Kingdom.likePoints`).
  Puanla kurulan kalelere hediye verilmez (Universe tek seferde 9 kale kurar, hediye patlardı)
- Haraç ödeyen kale, saray ve payitaht iki bayrak asar (kendi devleti ve haraç alan): kalede iki yan burca
  (`apps/game/src/scene/towers.ts`), payitaht ve ikinci sarayda kapı önüne (`Kingdoms.tsx` `Tributary`).
  10 garnizonu olmayan ordugâhta burç tek olduğu için alt alta
- **Asker sayısıyla garnizon** (kullanıcı kararı, 15.12.2026; beğeni garnizonuna ek): devletin askeri (ekrandaki ⚔ sayısı) her 5.000'e
  ilk ulaştığında 1 garnizon (`rules.ts` `SOLDIERS_PER_GARRISON`, `engine.ts` `soldierGarrisons`, `war.ts` `soldiers`); asker ölünce
  geri alınmaz. Altınla alınan asker de sayıldığı için kale ucuzlar; Universe tek seferde yerin elverdiği kadar kale kurdurur
- **Test simülatörü gerçek izleyici adına** (kullanıcı isteği, 15.12.2026): panelin Test sekmesine canlıdaki/oyundaki gerçek bir izleyicinin adı yazılırsa
  (bütün ad, harf büyüklüğü, aksan ve emoji önemsiz; aynı ad ikiden fazlaysa `@kullanıcıadı`) olay o kişinin kimliğiyle işlenir, aynı adlı sahte biri açılmaz
  (`apps/server/src/viewer-name.ts` `realViewer`, `SimRequest.as`). Sahte kimlik (`sim:`) hâlâ başka adlar içindir; kazanca yazılmaz, yalnız oyuna işler
- **Asker vergisi** (kullanıcı kararı, 15.12.2026): haraca bağlı her devlet (başka devletin altında ya da kaleleri haraçta), haraç
  aldığı devlete her 5 saniyede 5 asker verir (`rules.ts` `TRIBUTE_SOLDIERS`/`TRIBUTE_SOLDIER_MS`, `war.ts` `collectSoldiers`;
  askerler önce saray yedeğinden, sonra kuşatılmayan kamplardan; ne varsa o kadar)
- **Saldırı ödülü** (kullanıcı kararı, 15.12.2026): kazanılan her saldırı seferi yöneten devletin hazinesine 10 altın yazar
  (`rules.ts` `ATTACK_GOLD`, `war.ts` `finish`; bir seferde bir kez, yardım yürüyüşü sayılmaz)
- Savaş: kale haraca bağlanır. Fetih: tek kale. Beylikler arası çadır savaşı. Saray düşüp bey çıkmazsa kazanan
  ikinci saray yükseltir
- Kuşatmada savunma, saldırı, geri çekilme (yalnız hükümdar), `teslim`; müttefikteki ordu evine döner
- Savaş sayısı (kullanıcı kararı): bir devlet **günde 3 kez** kuşatılır (`SIEGES_PER_DAY`), arada 3 dakika, üçüncüden
  sonra gece yarısına kadar korunur. Yenilen yeniden sefere çıkarsa saldırmazlık biter: koruması kalkar, yeneni de
  ona savaş açabilir (`war.ts` `spendSiege`, `bare`, `defiant`). **`geri çekil` savaş sayılmaz** (kullanıcı kararı, 16.12.2026):
  kesilen kuşatma devlete koruma yazmaz, günlük sayıdan düşmez (`war.ts` `recall`); yalnız sonuna kadar dövüşülen savaş korur
- Asker fiyatları (kullanıcı kararı, 15.12.2026): varsayılanın **10 katı** (1 altın = 100 asker, 10 altın = 10 top).
  Koddaki varsayılan değil, panel ayarıdır (`data/settings.json`); “varsayılana dön” eski fiyata götürür.
  Yayını paylaşan izleyicinin beğenileri 5 dakika 3 kat asker getirir (`SHARE_BOOST`)
- Fetih **4. seviyede** açılır; savaşta alınmış 5 kale/ordugâh (`EMPIRE_CASTLES`) devleti puansız imparatorluk
  (6. seviye, saray) yapar (kullanıcı kararı; `Kingdom.empire`, `CastleState.won`)
- **Sezon = takvim ayı**: ay sonunda devletler sıfırlanır (XP kalır), ay kaydı `/sampiyonlar` sayfasında
  (`apps/server/src/champions-page.ts`; izleyici adları kaçışlanır, sayfa betik çalıştırmaz)
- Kurallar sitesi `/kurallar` (`apps/server/src/rules-page.ts`)
- Kod yazan izleyici (ad ya da yorum) otomatik engellenir (`moderation.ts` `isCode`; panelde “Engellenenler”,
  engel kaldırma; aylık sezon ve oyun sıfırlama engeli silmez)
- Canlı izleme hazırlığı: ayrı, yalnız izlenen kapı (`PUBLIC_PORT`, `apps/server/src/spectator.ts`) ve panel
  parolası (`ADMIN_PASSWORD`); varsayılan kapalı, ayrıntı `docs/CANLI-IZLEME.md`
- 1–5. seviye yapıları (çadırdan başlar, her devlete özgü) ve 6. seviyeden itibaren saray
  (`blender/scripts/levels_east.py` / `levels_west.py` / `cultures.py`; `kingdoms.glb` düğümleri `seat1..seat5`)
- 2. seviyeden itibaren her payitahtta devlete özgü cami ya da kilise (`blender/scripts/temples.py`, düğüm
  `L2_temple`); savaş gemisi `props.py` içinde (`warship`, `warsail`)
- Ekran: dikey (TikTok) ve geniş pencerede yatay masaüstü görünümü
- Savaş hesabı: birim başına saldırı/savunma (`UNITS`); sur ayaktayken savunan 2 kat; 10 top = 1 gedik (5 sn),
  100 gedikte sur yıkılır; büyük taarruz `!ordugah` + `saldır`
- OpenAI ile Türkçe spiker (`gpt-live-1.1`, ücretli, kullanıcı onayladı); TikTok yayıncısı üslubu, hediye istemez
- Ortak beğeni hedefi (her beğeni sayılır; dolunca asker **yalnız beğeniyi veren devlete**: beğeni veren her devlet için 100 asker
  havuza girer, beğeni payına bölünür — `engine.ts` `cheer`; kullanıcı kararı 15.12.2026, hedef beğeni hızına göre
  büyür), takip edene toplu teşekkür, panelde puan çarpanı ×1/2/5/10 (`pace`, varsayılan ×1)
- Takipçi/beğeni analizi ve simülasyon: `docs/BUYUME-ANALIZI.md`
- TikTok kurallarına uyum (`docs/TIKTOK.md` → “Yayın kuralları”): spiker beğeni/takip/hediyeyi seyrek ister
  (panelde `screen.calls`: seyrek/sık/hiç), yapay ses açıkken ekranda “Yapay zekâ sesi” yazar (sağ üst kutunun altında ve
  yayın sonunda; 15.12.2026’da kullanıcı geri istedi), duyuru ve kapanış yazısında
  bağlantı reddedilir (`moderation.ts` `leadsAway`), `/kurallar` sayfasında 18 yaş ve “ödül yok” notu
- Panel sekmeli. İlk sekme **Canlı** (yayın sırasında): uyarılar, yayın sayıları, teşekkür sırası, canlı akış,
  duyuru, son 30 dakikanın grafikleri (`charts.tsx`), devlet güçleri, isteğe bağlı sesli uyarı; ada tıklayınca
  oyuncu kartı (`apps/server/src/insights.ts`, `engine.profile`). Diğerlerinde yayın öncesi kontrol listesi,
  oyuncu arama/engelleme, ek yasaklı sözcükler, yedek alma ve geri yükleme (`apps/server/src/backups.ts`;
  açılışta ve saatte bir otomatik, son 24)
- **Hediyenin kutlaması yok** (kullanıcı kararı, 15.12.2026: TikTok engelliyor): hediye gelince ekranda yalnız
  bir yazı satırı çıkar (`Hud.tsx` `Spotlights`, 3,5 sn; sıraya girer). 3B hediye gösterisi, hediye sesi,
  “DEV HEDİYE” ekranı, konfeti ve isim bağırışı kaldırıldı (`Shout.tsx`, `shout.ts`, panelin kutlama bölümü
  silindi). Terfi, taht ve beğeni hedefi havai fişekleri hediyeden doğmaz, kalır. Hediyeye yeniden efekt
  eklenmeden önce TikTok kurallarına bakın
- **Yapay zekâ sunucu** (15.12.2026, kullanıcının bilgisayarında kamera yok): kamera alanında duran 3B VRM karakter
  (`apps/game/src/hud/Presenter.tsx`, `three-vrm`), panelden açılır (`screen.presenter`, varsayılan kapalı), spikerin sesiyle
  ağzını oynatır (`hostVoice.ts`), altında “Yapay zekâ sunucu” yazar. Model kullanıcının kendi dosyasıdır:
  `data/avatar/sunucu.vrm` (VRoid Studio'da yapılır, **git'e girmez**; yüz fotoğrafı ve karakterin kendisi depoya konmaz).
  Sunucu dosyayı `/avatar/sunucu.vrm` adresinden yalnız yerel kapıdan verir. Gerçek kişi görüntüsü taklit edilmez.
  Kullanıcı karakterin oyunun içinde değil LIVE Studio'da kamera gibi görünmesini istedi: `yayin-sunucu.cmd` karakteri ayrı bir
  pencerede (`/?sunucu`) açar, LIVE Studio'da “Pencere yakalama” kaynağı olur; ağız oyun penceresinden `BroadcastChannel` ile beslenir
  (iki pencere aynı Chrome profilinde). Oyun içi gösterim (`screen.presenter`) varsayılan kapalıdır
- Panelde **Kazanç** sekmesi: tahmini izleyici ödemesi, TikTok+mağaza payı, size kalan; oranlar düzenlenir
  (14 Aralık 2026: 1 jeton ≈ 0,88 TL uygulama / 0,67 TL web, 0,005 $ yayıncıya, 51,2 TL/$; TikTok oran açıklamaz).
  Yalnız TikTok'tan gelen hediyeler sayılır (`apps/server/src/earnings.ts`, `data/kazanc.json`)
- Panel önizlemesi sessizdir (spiker sesi dahil); altındaki düğmeyle açılır
- Uygunsuz yazanlar: yorumdaki küfür, siyaset/nefret sözü, reklam ve ek sözcükler (`moderation.ts` `foulness`)
  panelde listelenir (`apps/server/src/flags.ts`, `data/uyarilar.json`); kendiliğinden engellemez. Listeyi
  genişletirken gündelik Türkçeyi yakalamadığını testle (`panel.test.ts`) denetle
- Kara birlikleri suya basmaz (`apps/game/src/scene/routes.ts` `footRoad`, `ashore`): yol koyları dolanır,
  dar boğazdan ya da başka yol yoksa denizden geçer (açık denizde yalnız gemiler çizilir)
- **Kıyı çizgisine dokunulmaz** (deniz, boğazlar, Marmara, adalar). Suya denk gelen yapı taşınır:
  `geography.py` `CAPITALS` ve `NUDGED` (İstanbul bu yüzden Avrupa yakasında, biraz batıda). Nehirler
  yapıların arasından dolanır (`terrain.py` `drawn_aside`). Pazar, han ve çadırlar kalenin kuru tarafını
  seçer, yer yoksa çizilmez (`apps/game/src/scene/posts.ts`). Taş rıhtım (`quay.ts`) yalnız sığmayan yerlerde:
  Londra, birkaç ada ve liman kalesi
- Yayın akışı: TikTok yerleşimi ve kamera alanı (`hud.css` `.safe`, `.cam-*`), yayının kahramanları ve sayaçları
  (`apps/server/src/session.ts`, `data/yayin.json`), yayın sonu ekranı, savaş saati (`setWarHour`); ayarlar panelde
- **Devlet müziği**: güç sıralamasında önde olan devletin parçası çalar (`sound.ts` `THEMES`, `assets/sounds/theme-*`);
  yeni öndere 20 sn sonra geçilir, kimsenin puanı yokken sakin iki parça, kuşatmada savaş müziği. CC BY parçaların
  adları kurallar sayfasında ve yayın sonu ekranında kalmalı (yayında adres gösterilmez)
- Sesler (`apps/game/src/sound.ts`): müzik, boru, top, kılıç,
  asker uğultusu, havai fişek ve tezahürat **kayıttır** (`assets/sounds/`, CC0; tezahürat CC BY 4.0 — Gregor
  Quendel'in adı kurallar sayfası ve yayın sonu ekranında kalmalı, bkz. `assets/sounds/CREDITS.md`). Boru öttürme,
  sikke ve davul kodla üretilir. Yeni ses yalnız ticari kullanıma açık lisansla ve kullanıcı onayıyla eklenir
- **Bayraklar** kullanıcı isteğiyle devletlerin kendi bayrağıdır (14.12.2026, `apps/game/src/scene/flags.ts`; İngiliz
  için Birlik Bayrağı, Emevî için hurmalı beyaz sancak). Irak ve İran bayraklarındaki dinî yazı ve arma bilerek
  çizilmedi: bu oyunda bayrak ele geçirilen kaleye asılıyor
- **Logo** kullanıcının verdiği görsel: `assets/brand/logo.webp` (oyun üst şeridi, panel, kurallar ve şampiyonlar
  sayfası). 14.12.2026’da kullanıcı yeni görsel verdi; altında “Rise of Nations” şeridi var (bilinen bir Microsoft
  oyununun adı, marka riski kullanıcıya söylendi)
- **Kamera yayıncının elinde**: panel önizlemesinde sürükle/tekerlek ve devlet düğmeleri (`apps/admin/src/camera.tsx`,
  `admin:camera`, `Snapshot.camera`), her ekrana gider; oyun ekranı doğrudan açıksa fare yalnız o pencereyi oynatır.
  3 dakika (fare 60 sn) dokunulmazsa otomatik kamera döner
- TikTok 15.12.2026’da “tekrar tekrar beğeni, takip, yorum istemeyin” uyarısı verdi. `screen.calls = hiç` ekran,
  spiker, anlatıcı ipuçları ve kapanış yazısındaki bütün istekleri kaldırır (`Hud.tsx` `useAsking`, `host.ts`
  `NOT_ASKING`, `engine.asking`); yalnız “ülkeni yaz” oynanış talimatı kalır
- Savaş ve fetih sürerken (yardım yürüyüşü ve eve dönüş sayılmaz) dikey yayında güç sıralaması, anlatım
  sayfaları, yayının kahramanları ve görev şeridi gizlenir (`Hud.tsx` `useFighting`; kullanıcı isteği)
- Üst şeridin solunda “Aralık ayı” yerine lider hükümdarın resmi ve adı durur (en güçlü, hükümdarı olan devlet;
  hükümdar yoksa ay adı) — kullanıcı isteği
- Anlatım tabelası panelden açılıp kapanır: sekmelerin sağındaki “Ekrandaki tabelayı kapat” düğmesi
  (`screen.board`). Kapalıyken dikey yayında güç sıralaması ve komut şeridi de gizlenir. Kullanıcı sohbet komutu istemedi, panel düğmesi istedi; önizlemenin altına konan düğmeyi
  göremedi (sağ sütun ekrandan uzun)
- **Konuşurken sesler kısılır**: spiker, bağırış ve panelde açılırsa yayıncının mikrofonu (`apps/admin/src/mic.ts`;
  ses kaydedilmez, ekrana yalnız “konuşuyor/sustu” gider). Müzik beşte bire, efektler yarıya iner
- Sıralama ve komutların 5 sn’de bir gizlenmesi yalnız dikey (TikTok) yayında; geniş ekranda sabit
- İlk kez gelen izleyiciye üstten büyük bildirim iner (“Yoruma ülkeni yaz!”, `Hud.tsx` `Welcome`); motorun
  “Hoş geldin …” kartından beslenir, en sık 15 sn’de bir
- Ekran adresine `?onizleme` eklenirse oyun sesleri çalmaz (panel önizlemesi böyle açar)
- TikTok yerleşimi kullanıcının kendi LIVE Studio yayınının iPhone görüntüsünden ölçüldü (14.12.2026): görünen
  alan x 37–1060, üstte y 115’e kadar profil ve lig satırı, altta y 1340’tan sonrası sohbet; okunacak her şey
  y 128–1320, x 80–1000 içinde. LIVE Studio’da pencere kaynağı yeniden boyutlandırılırsa ölçü değişir.
  `?tiktok` örtülen yerleri gri kutuyla çizer
  (`apps/game/src/hud/Covered.tsx`); yeni bir arayüz öğesi eklerken bununla bakılır
- Komut cevapları, uyarılar ve asker takviyesi haberi (satın alma, `!savun`, beğeni hedefi) haritanın ortasında
  büyük kutuda çıkar (`Hud.tsx` `Notice`; takviye haberi `hud/news.ts` ile metninden tanınır, `announcer.ts`
  sözleri değişirse `news.test.ts` kırılır). Beğeni ve paylaşımdan gelen tek tük asker kutu açmaz
- Anlatım sayfaları dikey yayında sıralamanın yerini alan boydan boya bir banttır: her
  sayfada tek konu, büyük yazı, yazılar kenardan 100 içeride (kullanıcı küçük yazıyı okuyamadı)
- Parolasız sunucu yalnız `localhost` / `127.0.0.1` adıyla gelen isteklere yanıt verir (`ownHost`)
- Ay yalnız ileri döner: bilgisayar saati geri alınırsa oyun sıfırlanmaz
- Eski kayıtlar açılışta taşınır (`GameEngine.migrate`); sunucu kapalıyken süreler işlemez

Not: seviye yapılarının çizimleri kullanıcıya gösterildi ama açık bir “onaylıyorum” gelmeden oyuna alındı;
kullanıcı beğenmezse geri alınabilir.

**Denetimden açık kalanlar:** `docs/KARSILASTIRMA.md` → “Mantık hataları” → “Güncel durum”.

Henüz yok / doğrulanmadı:
- Gerçek TikTok yayınına bağlantı 14.12.2026’da kuruldu (panel → Bağlan), yorumlar geldi; hediye, beğeni ve
  takibin oyuna doğru işlendiği ayrıca denetlenmedi (`docs/TIKTOK.md`)
- Canlı izleme internete açılmadı: tünel ya da barındırma (kullanıcı kararı; ücretliyse onay), HTTPS ve
  aydınlatma metni gerekiyor. TikTok yayınında site adresi, bağlantı ya da QR kod gösterilmemeli
- İkinci saray gerçek bir fetihten sonra ekranda görülmedi (çizimi deneme verisiyle doğrulandı)
- 10 devletle uzun süreli yük, OBS içinde deneme
- PostgreSQL + Prisma (kayıt şu an `data/state.json`)
- Panelde: hediye eşleştirme, model yönetimi, oyuncuya elle puan/rütbe verme
- LOD, doku atlası

GitHub: https://github.com/tekser46/empire-live (**herkese açık** depo; `.env` ve `data/` girmez).

## Ortam
| Araç | Durum |
|---|---|
| Node.js 22, pnpm 9, Git, Python 3.12, uv | Kurulu |
| Blender 5.3 (`C:\Program Files\Blender Foundation\Blender 5.3`, PATH'te değil) | Kurulu |
| Blender MCP | Bağlantı doğrulandı (test modeli + render). Telemetri kapalı, ücretli üreteçler kapalı |
| Docker Desktop | Kurulu, servis çalışmıyordu (yalnızca PostgreSQL aşamasında gerekli) |
| OBS Studio | Kurulu değil |
| TikTok LIVE Studio 1.41 | Kurulu, hesap açık, **yönetici** olarak çalışır. “Bağlantı” kaynağı bilgisayardaki oyunu kabul etmiyor (localhost, IP, `.localhost`, portlu `.com` denendi); oyun **Pencere yakalama** ile alınır: `yayin-penceresi.cmd` sunucuyu ve dikey oyun penceresini açar. 14.12.2026’da önizlemede görüldü; küçültülen pencereyi `yayin-bekci.ps1` geri getirir (küçükken yakalama duruyordu) |
| ffmpeg | Yok (şimdilik gerekmiyor) |

## Mimari kuralları
- Monorepo: pnpm workspaces. Paketler TS kaynağını doğrudan dışa aktarır; sunucu `tsx` ile çalışır.
- Oyun durumu yalnızca backend'de (`apps/server` + `packages/game-engine`). Frontend sadece görselleştirir.
- TikTok bağlantısı değiştirilebilir adaptör (`packages/tiktok-connector`). Resmi API değildir.
- Hediyeler altın ve puan verir, askeri hükümdar alır; seviye, kale ve sıralama puandan gelir (kullanıcı kararı).
- API anahtarları yalnızca `.env` veya Windows kullanıcı ortam değişkeninde; kaynak koda yazılmaz.
- Ücretli API/servis kullanmadan önce kullanıcı onayı alınır.
- Lisanssız veya ticari kullanıma uygun olmayan model kullanılmaz (tüm modeller `blender/scripts` ile üretildi).
- Gerçek halklara yönelik düşmanlık içeren içerik yok; devletler kurgusal evrene aittir.
- Gereksiz bağımlılık eklenmez; çalışan özellikler bozulmaz; her aşama sonunda test edilir.
- Oyunun kendi kapısı (`SERVER_PORT`) yalnız `127.0.0.1` dinler; `SERVER_HOST` değiştirilirse sunucu
  `ADMIN_PASSWORD` olmadan açılmaz. İnternete yalnız `PUBLIC_PORT` verilir.

## Komutlar
```
pnpm install
pnpm dev          # sunucu 3001, ekran 5173, panel 5174
pnpm test
pnpm typecheck
pnpm build        # sonra pnpm start → http://localhost:3001 ve /admin/
pnpm assets       # Blender ile GLB üretimi (kingdoms | props | terrain | <devlet>)
python blender/scripts/geography.py   # harita verisi (world.json); ardından terrain üretilir
pnpm build sonrası sunucu yeniden başlatılmalı: 3001 adresi derlenmiş dosyaları sunar.
```
`launcher\derle.cmd` → `EmpireLive.exe`: tek tıkla sunucu + yönetim paneli + yayın penceresi + sunucu penceresi (TikTok'a bağlanmaz;
exe git'e girmez, kaynağı `launcher/EmpireLive.cs`).
Claude tarayıcı önizlemesi için sunucu tanımları: `D:\Projeler\tiktok\.claude\launch.json`.

## Kod haritası
- Harita ölçüleri (başkent konumları, nehirler, yollar): `packages/shared/src/world.json` — Blender ve oyun aynı dosyayı okur.
- Devlet sırası önemli: `KINGDOM_IDS` (shared) ile `KINGDOM_ORDER` (terrain.py) aynı olmalı; kale adları
  `cities.py` → `world.json.castleNames`.
- Toprak sahipliği: `apps/game/src/scene/territory.ts`; kaleler: `Castles.tsx`; savaş motoru: `packages/game-engine/src/war.ts`.
- Denge sayıları: `packages/game-engine/src/rules.ts`.
- Blender: `common.py` (mesh + AO + export), `parts.py`, `kingdoms.py`, `citadels.py`, `realms.py` (altı Avrupa/Arap
  devleti), `cultures.py` (devletlerin saray/kale/asker modelleri; `citadels.py`/`realms.py` içindeki eski
  saraylar kullanılmıyor), `props.py`, `terrain.py`.
  Geometri oyun koordinatında yazılır (x doğu, y yukarı, z güney).
- Sahne: `apps/game/src/scene/`, arayüz katmanı: `apps/game/src/hud/`.
