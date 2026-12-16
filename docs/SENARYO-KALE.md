# EMPIRE LIVE — Kurallar (koddaki güncel hali)

## 1. On devlet
| Yorum | Devlet | Payitaht | İzleyici beyliğinin adı |
|---|---|---|---|
| `türk` | Türk | İstanbul | Beyliği |
| `kürdistan` | Kürdistan | Erbil | Mîrliği |
| `ırak` | Irak | Bağdat | Emirliği |
| `iran` | İran | İsfahan | Hanlığı |
| `rus` | Rus | Moskova | Knezliği |
| `lehistan` (`polonya`) | Lehistan | Krakov | Dükalığı |
| `alman` | Alman | Berlin | Kontluğu |
| `fransa` | Fransız | Paris | Senyörlüğü |
| `ingiliz` | İngiliz | Londra | Lordluğu |
| `arap` (`emevi`) | Emevî | Şam | Şeyhliği |

- Harita sahipsiz başlar; her devlet yalnız payitahtıdır.
- **Her izleyici sıfırlanana kadar tek devlet seçer** (ay sonu ya da “Oyunu sıfırla”); sıfırlanınca yeniden
  seçer. Ülke yazmadan hediye gönderen en küçük devlete yerleşir ama seçim hakkı durur: ilk yazdığı ülke
  seçimidir, hediyeyle kazandığı taht ve kale adı eski devlette kalır.
- Ekranda açılışta ve her 30 saniyede bir, 12 saniyeliğine on devletin adı ve katılma adımları gösterilir.

## 2. Puan, altın ve asker
**1 jeton = 1 altın (devletin hazinesine) ve 10 puan.** Hediye doğrudan asker getirmez; askeri hazineden
**yalnız hükümdar** komutla alır. Fiyatlar başlangıç değeridir, panelden değiştirilebilir (bkz. 17).

| Komut | Alınan | Başlangıç fiyatı |
|---|---|---|
| `!asker 100` | asker | 10 tanesi 1 altın |
| `!okçu 100` | okçu | 10 tanesi 1 altın |
| `!mızraklı 100` | mızraklı | 10 tanesi 2 altın |
| `!süvari 100` | süvari | 10 tanesi 3 altın |
| `!tüfekli 100` | tüfekli | 10 tanesi 5 altın |
| `!topçu 1` | top | 1 tanesi 10 altın |

`!süvari hepsi` hazinenin yettiği kadar alır. Alınan asker önce kuşatılan yere, sonra seferdeki kendi ordusuna,
yoksa garnizonlara gider; müttefike yardıma giden orduya katılmaz.

Hükümdar dışındaki askerler: **3 beğeni** 1 asker (ve 10 puan), **paylaşım** 10 asker, 1 top ve 500 puan (10 dakikada bir),
halk 5.000'i geçince her 3 yeni kişiden 1 asker. Puan yalnız izleyici desteğiyle kazanılır ve askerler ölse de
eksilmez.

## 3. Seviye puanla, hemen atlanır
| Seviye | Puan | Unvan sırası | Açılan güç | Haritadaki yapı |
|---|---|---|---|---|
| 1 | 0 | Beylik | Yalnız beyliklerle çadır savaşı | çadır obası |
| 2 | 25.000 | Beylik | | devlete özgü yapı |
| 3 | 100.000 | **Devlet** | Savaş açar (`!savaş`) | devlete özgü yapı |
| 4 | 300.000 | Devlet | **Fetih** (`!fetih`) | devlete özgü yapı |
| 5 | 1.000.000 | **Sultanlık / krallık** | Toprak boyanır, müttefikle ortak sefer | devlete özgü yapı |
| 6 | 4.400.000 ya da fetihle 5 yer | **İmparatorluk** | | **saray** |
| 7 | 8.800.000 | **Büyük Medeniyet** | | saray |

Her devletin unvanları, hükümdar sanları ve yedi kademe adı kendine özgüdür (`packages/shared/src/index.ts`).
Bir Universe 449.990 puandır: imparatorluk için yaklaşık 10, son seviye için 10 tane daha gerekir.
Savaşta alınmış **5 kale ya da ordugâhı** elinde tutan devlet puanına bakılmadan imparatorluk olur; unvan,
yerleri sonradan yitirse de kalır (saray düşüp devlet fethedilirse gider).

## 4. Garnizon, kale, saray, sınır
- **Beğeniyle garnizon** (15.12.2026, kullanıcı kararı): bir devletin halkından gelen her **5.000 beğeni** bir garnizon kurar ve
  5.000 asker getirir (`rules.ts` `LIKES_PER_GARRISON`, `LIKE_GARRISON_SOLDIERS`); **50.000 beğeni bir kale** eder ve her 10
  beğeni garnizonunda **10 top, 1.000 süvari, 1.000 tüfekli** hediye gelir (`CASTLE_GIFT`). Sayaç devletindir
  (`Kingdom.likes`, `likeMarks`) ve ay sonunda devletle sıfırlanır. Beğeniden gelen puan (3 beğeni = 10 puan) seviyeyi yükseltir
  ama garnizon saymaz (`Kingdom.likePoints`, `war.ts` `build`): yoksa kale 50 bin değil yaklaşık 11 bin beğenide gelirdi.
  3 beğeni = 1 asker aynen sürer. Puanla (gelen hediyeyle) kurulan kalelere bu hediye verilmez.
- **Asker sayısıyla garnizon** (kullanıcı kararı, 15.12.2026; beğeniyle gelen garnizona ek olarak, ikisi birlikte çalışır): devletin askeri
  (ekrandaki ⚔ sayısı: saray, kamplar ve yoldakiler, her tür birim bir sayılır) her **5.000**'e ilk ulaştığında bir garnizon kurulur
  (`rules.ts` `SOLDIERS_PER_GARRISON`, `engine.ts` `soldierGarrisons`, `war.ts` `soldiers`). Garnizon asker ölünce geri alınmaz; bir
  sonrakisi askerin sonraki 5.000'e ulaşmasını bekler (`Kingdom.soldierMarks`). 10 garnizon kale olur, kale toprağı büyütür. Dikkat:
  altınla alınan asker de sayıldığı için kale çok ucuzlar (1 altın = 100 asker iken 500 altın bir kale) ve Universe gibi büyük
  alımlar yerin elverdiği kadar kale kurdurur; kale hediyesi (10 top…) yalnız beğeni garnizonlarına verilir.
- Her **5.000 puan** bir garnizon. Aynı yerde **10 garnizon bir kale** olur. **Kale sayısının sınırı yoktur**;
  boş toprak oldukça yeni kale kurulur (haritada 222 yer).
- Garnizon önce en dolu yarım yere gider; hepsi kale olunca yeni bir yer açılır.
- Kaleler tarihî şehir adlarıyla anılır. Üstünde **en çok garnizonu veren izleyicinin adı** yazar
  ("Ayşe Kalesi"). Bir kaleyi seçmek için şehir adı yazılır.
- Bir izleyicinin her **500 jetonluk hediyesi** (biriktirerek de olur) adına bir garnizon kurar.
- Fetihle yıkılan devletin sarayına, yanma günü bitince kazanan **ikinci sarayını** yükseltir.
- Her kalenin yanında pazar yeri ve kervansaray vardır. Toprak kalelerin ve sarayın çevresidir.
- Puanla kurulan kale başka bir halkın ana yurduna kurulmaz; Mekke, Medine ve Kudüs çevresine kale dikilmez.

## 5. Payitaht
Sarayın çevresi işgal edilirse saray yerinde kalmaz:
- Devletin kalesi varsa en yakın güvenli kalesine taşınır.
- Kalesi yoksa en yakın boş sınır toprağında **beylik olarak yeniden kurulur**.
- Eski payitaht çevresi geri alınırsa saray yerine döner.

İşgal sayılması için eski payitaht çevresinde o devletin kalesi olmaması ve kendi yurdunun içinde en az 4 yabancı
kale bulunması gerekir (fetihle yıkılmış devlette çevredeki 1 yabancı kale yeter).

## 6. Savaş (`!savaş irak`, devlet)
**Çadır savaşı:** 3. seviyenin altındaki beylikler de birbirine `!savaş` açar (çadırlar arasında); devletler
beyliklere, beylikler devletlere dokunamaz. Yenilen 10 dakika korunur.

1. Sarayın ve her kalenin askerinin **yarısı** yola çıkar, en yakın düşman kalesine yürür.
2. Kuşatma en az 60, en çok 180 saniye sürer; spiker durumu anlatır. Süre dolunca ayakta kalan kale kurtulur.
3. Kale düşerse **haraca bağlanır**: sahibinde kalır, devlete gelen her hediyenin bir kale payı kazanana gider
   (toplam en çok yarısı). Kalenin devleti 50.000 puan daha toplayınca ya da savaşı geri kazanınca kurtulur.
   Haraç sürdükçe burçlarında iki bayrak dalgalanır: kendi devletininki ve haraç verdiği devletinki.
   **Asker vergisi** (kullanıcı kararı, 15.12.2026): haraca bağlı her devlet (başka devletin altında, ya da kaleleri haraçta olan),
   haraç aldığı devlete **her 5 saniyede 5 asker** verir (`rules.ts` `TRIBUTE_SOLDIERS`, `TRIBUTE_SOLDIER_MS`; `war.ts`
   `collectSoldiers`). Askerler önce sarayın yedeğinden, sonra kuşatılmayan kamplardan alınır; ne varsa o kadar. Hem devlet hem
   kale aynı devlete bağlıysa tek ödeme sayılır; iki ayrı devlete bağlıysa ikisine de ödenir.
4. Yolun denize denk gelen kısmını ordu devlet renginde yelkenli kadırgalarla geçer; kıyıdaki kuşatmada
   gemiler surların açığında bekler. Büyük ordu (50.000 güç üstü ya da ordugâhlı sefer) iki koldan ilerler:
   biri suyu dolanıp karadan, biri kıyıdan gemiyle. İki kol aynı anda varır; bu yalnız görüntüdür.
5. Düşmanın hiç kalesi yoksa saraya yürünür; saray düşerse yenilen 10 dakika haraçgüzar olur ve her hediyenin
   **1/5'i** kazanana gider.
6. Ortak seferde de bir savaşta **tek ödül** vardır: biri kazanınca öteki ordular evine döner.
7. **Saldırı ödülü** (kullanıcı kararı, 15.12.2026): kazanılan her saldırı, seferi yöneten devletin **hazinesine 10 altın** yazar
   (`rules.ts` `ATTACK_GOLD`, `war.ts` `finish`). Haraç, fetih, ordugâh ve çadır savaşı sayılır; ortak seferde tek ödül
   seferi yönetene gider; müttefike yardım yürüyüşü saldırı sayılmaz; yenilen saldırı ya da savunmada ödül yok.

## 7. Fetih (`!fetih irak`, 4. seviye)
1. **Bütün askerler** yola çıkar.
2. Bir seferde **tek kale** alınır ve toprağıyla birlikte saldıranın olur.
3. Düşmanın hiç kalesi yoksa saraya yürünür. Saray düşerse devlet yıkılır: puanı sıfırlanır, saraydaki askerin
   yarısı kazanana geçer, devlet küçük bir beylik olarak başlar ve her hediyenin **1/5'ini** kazanana verir
   (50.000 puanda bağımsızlık).

## 8. Büyük taarruz: ordugâh (`!ordugah irak`, hükümdar)
1. Hedef kalenin yakınında, bizim taraftaki açık araziye ordugâh kurulur. Savaşta sarayın ve her
   garnizonun **%80'i** (fetih hedefi seçiliyse tamamı) oraya yürür; evde kalanlar nöbet tutar.
2. Ordu toplanınca hükümdar `saldır` yazar (ya da `!savaş irak`; `!fetih irak` seferi fethe çevirip kalan
   askeri de çağırır). **60 saniye** içinde emir gelmezse hücum kendiliğinden başlar. Universe hemen hücum eder.
3. Ordugâhtan surlara yürüyüş 12 saniyedir.
4. `geri çekil` ordugâhı dağıtır; herkes evine döner.
5. Müttefik `!katıl` derse aynı ordugâhta toplanır ve liderle birlikte hücum eder.

## 9. Savunma: kale yalnız kalmaz
Bir sefer açıldığı anda (savaş, fetih ya da ordugâh) hedef kaleye saraydan ve öteki garnizonlardan takviye
**yürüyerek** yola çıkar: savaşta ve ordugâhta %25'i, fetihte %50'si. Divan `savunma` yazarak daha
fazlasını yollar. Takviye yoldayken sayılmaz; kaleye varınca sayılır. Kale dayanırsa askerler garnizonlarına
dengeli olarak geri dağılır.

## 10. Kuşatmada komutlar
Komutlar "!" ile de "!" olmadan da anlaşılır; cümle içindeki söz komut sayılmaz.

| Kim | Yorum | Ne yapar |
|---|---|---|
| Divan | `savunma` · `takviye` · `savun Ankara` | Kuşatılan yere takviye yollar; hiçbir zaman saldırı başlatmaz |
| Hükümdar, vezir | `saldır` | Sefer yoldayken kalan orduyu da yollar |
| **Yalnız hükümdar** | `geri çekil` (ya da `!geri`) | Orduyu ve müttefikteki nöbetçileri geri çağırır |

Hiçbir emir kuşatma altındaki surlardan asker çekmez.

## Savaş hesabı
**Kural:** sur ayaktayken savunan her asker **iki kat** sayılır; sur yıkılınca çarpışma bire birdir. Gücü
tükenen taraf kaybeder; süre dolduğunda ayakta kalan kale kurtulur.

| Birim | Güç | Saldırı | Savunma | Sur dövme |
|---|---|---|---|---|
| Asker | 1 | 1 | 1 | 1 |
| Okçu | 1,5 | 1,2 | 2,4 | 0,5 |
| Mızraklı | 1,5 | 1,5 | 1,5 | 0,8 |
| Gürzlü | 2 | 2 | 1,5 | 1,5 |
| Süvari | 2 | 2 | 2 | 0,3 |
| Tüfekli | 3 | 3 | 3 | 0,6 |
| Muhafız | 4 | 4 | 4 | 1 |
| Savaş arabası | 3,5 | 3,5 | 3,5 | 0,3 |
| Ağır süvari | 5 | 5 | 5 | 0,3 |
| Top | 300 | 300 | 200 | gedik açar |
| Hassa askeri | 6 | 6 | 6 | 1 |

**Kim kime karşı güçlü** (vuruş çarpanı; `STANDARD_COUNTERS`):

| Birim | Güçlü olduğu |
|---|---|
| Asker | mızraklı ×1,5 |
| Okçu | mızraklı ×1,5 · gürzlü ×1,5 |
| Mızraklı | süvari, savaş arabası, ağır süvari ×2,67 |
| Gürzlü | muhafız, ağır süvari, hassa askeri ×1,5 |
| Süvari | okçu ×2 · top ×2 |
| Tüfekli | süvari, savaş arabası, ağır süvari ×2 |
| Muhafız | mızraklı ×1,5 · tüfekli ×1,5 |
| Savaş arabası | asker ×1,5 · okçu ×2 · top ×1,5 |
| Ağır süvari | asker, okçu, süvari, top ×1,5 |
| Top | mızraklı ×1,5 · tüfekli ×1,5 |
| Hassa askeri | muhafız ×1,25 |

Çarpan yalnız karşıdaki ordunun o türden olan kısmına (güçle ölçülür) işler. Süvari askerin 2 katı, mızraklı
süvarinin 2 katı, tüfekli asker ve süvarinin 3 katıdır. Saldırı gücü = her birim için sayı × saldırı ×
çarpan; savunma gücü = sayı × savunma × çarpan × sur.

**Toplar ve gedik:** ayakta kalan her **10 top, 5 saniyelik atışta 1 gedik** açar; **100 gedikte sur yıkılır**.
Örnek: 100 top suru yaklaşık 50 saniyede, 500 top (bir Motorcycle) 10 saniyede yıkar. Askerler de suru döver
ama en hızlı 60 saniyede yıkabilir. Savaş satırında "gedik X/100" yazar.

- Surlar ayaktayken çarpışma en az 60, yıkıldıktan sonra en az 20 saniye sürer; en çok 180 saniye.
- Ordu surlara vardığında ilk **6 saniye** kimse vurmaz: gemiler yanaşır, askerler sırayla iner ve kaleyi
  kuşatır. Sonra önce toplar ateşler; sur yıkılınca askerler içeri girer.
- Ekranda savaş satırında ⚔ saldırı gücü ve 🛡 surlar hesaba katılmış savunma gücü yazar.

## 11. Koruma
- Bir devlet **günde 3 kez** kuşatılabilir (sonuç ne olursa olsun sayılır). İki kuşatma arasında **3 dakika**
  korunur; üçüncüden sonra **gece yarısına kadar** kimse saldıramaz. Aynı anda üstüne çöken ordular tek savaş
  sayılır. Beylikler arasında koruma 10 dakikadır ve sayaç işlemez.
  Savunanın onda birinden küçük bir ordu püskürtülürse koruma 3 dakikadır ve savaş sayılmaz.
- **Geri çekilme savaş sayılmaz** (kullanıcı kararı, 16.12.2026): hükümdar kuşatmayı `geri çekil` ile keserse kuşatılan devlete
  koruma yazılmaz, günlük 3 kuşatmadan düşmez; ordu hemen eve döner ve aynı devlete yeniden saldırılabilir.
- **Saldırmazlık:** yenilen devlet yeniden sefere çıkarsa koruması kalkar. Kendisini yenene karşı ayaklanırsa
  o da karşı savaş açabilir (haraç sürerken bile).
- Sarayı düşen devlete saray yanarken (1 gün) saldırılamaz; yeni bey beyliği kurunca **3 gün** dokunulmazdır.
- **3 gün** boyunca hiç destek (beğeni, paylaşım, hediye) gelmeyen devlet bütün korumalarını kaybeder.
- Sunucu kapalıyken süreler işlemez: açılışta bütün sayaçlar kapalı kalınan süre kadar ötelenir.

## 12. Diğer komutlar
| Kim | Yorum | Ne yapar |
|---|---|---|
| Halk | `Ankara` · `Ankara kalesi` · `!kale Ankara` | Askerin o kaleye gitsin |
| Hükümdar | `!destek` · `!ittifak irak` | Müttefikten yardım iste, ittifak kur |
| Müttefik hükümdar | `!katıl` | Sefere ya da savunmaya katıl; yardıma giden ordu tehlike geçince **evine döner** |
| Herkes | `!yardım` · `!profil` · `!sıralamam` | Bilgi |

Divana **nüfuz** sırasıyla girilir; hediye göndermeden de girilir (kullanıcı kararı, 15.12.2026):
1 jeton 100 · 1 beğeni 1 · yorum 10 (30 saniyede bir sayılır) · paylaşım 300 nüfuz. En nüfuzlu **hükümdar**, sonraki
ikisi **vezir** olur. Divana girmek için en az 50, tahtı almak için hükümdarı 100 nüfuz geçmek gerekir. Nüfuz devlete
bağlıdır: ay sonunda sıfırlanır.

## 13. Teslim: orduyu kurtarmak
Kendinden **büyük** (puanı yüksek) bir devlet fetih harekâtı yaptığında **yalnız hükümdar** `teslim` yazabilir:
- Başka kalesi varsa garnizon hedef kaleden en yakın güvenli kaleye (ya da `teslim <şehir>` ile seçilene)
  yürür, asker ölmez; surlar saldıranın olur.
- Tek kalesi varsa onay için kale adı yazılır (`teslim Ankara`): kale sahibinde kalır ve **haraca bağlanır**.
- Kalesi hiç yoksa (hedef saray) devlet haraçgüzar olur, saray yıkılmaz.

## 14. Saray düşerse
- Kaleleri biten devletin sarayı fetihle düşerse sarayın yeri **1 gün yanar**; toprak henüz kimsenin olmaz.
- Bu sürede 500 jetonluk hediye veren yeni bey olur: saray aynı yerde yeniden kurulur.
- 1 gün içinde bey çıkmazsa toprak **kazanan devletin rengine** girer ve kazanan o şehirde ikinci sarayını
  yükseltir. Sonradan kurulan beylik sınırdaki boş bir yerde başlar.
- Yıkılan devlet, küçük hediyelerle yeterli puan toplayınca da yeniden kurulur.
- İki durumda da yeni beylik **3 gün dokunulmazdır**.

## 15. Halk
- Her devletin halkı vardır (ekranda 👥): yeni devlet 200 ile başlar; beğeni +1, katılma +20, paylaşım +20,
  hediye +10.
- Halk kendiliğinden azalmaz ve halk yüzünden devlet dağılmaz. Devletin halkı 50'nin altına inmez.
- **Savaşta yenilen (haraca bağlanan) kalede 100 kişi kalır**; her 5 dakikada 5 kişi gider (kuşatma sırasında
  durur). Devlete gelen beğeni ve destek önce bu kaleleri doldurur (en çok 100). 25'e inince uyarı verilir.
- Kalenin halkı **0 olursa kale saldıran devlete geçer**; saldıran hükümdarın kalesi yoksa beyi o olur.
- Halk **5.000'i geçince her 3 yeni kişiden 1 asker** yetişir.

## 16. Ekran ve yayıncı
- Alt satırlarda altın kuralı ve asker fiyatları sürekli yazar. Sırayla (30 saniyede bir, 12 saniye) ülke
  seçme, hediye rehberi ve komut listesi açılır; ordu toplanırken ve kuşatmanın ilk 30 saniyesinde açılmaz.
- **Dikey görünüm** (TikTok, 1080×1920) pencere boyu enine eşit ya da uzunsa; **yatay (masaüstü) görünüm**
  pencere enine genişse açılır: bilgiler sağ sütuna geçer. Tam ekran için F11.
- Panelde **"Yapay zekâ sesini kapat"**: haberler yalnız yazıyla çıkar, ses ve sohbet yorumu üretilmez (ücreti
  oluşmaz). Ayar `data/settings.json` içinde saklanır.

## 17. Panelden denge ayarı ve siteler
- **Asker fiyatları:** her birimin kaç tanesinin kaç altın olduğu.
- **Asker güçleri:** her birimin saldırı ve savunması, "kim kime karşı kaç kat" tablosu.
- Kaydedildiği anda oyunda (süren kuşatmalar dahil), ekrandaki rehberde ve sitede geçerli olur;
  `data/settings.json` içinde saklanır.
- **Kurallar:** `http://localhost:3001/kurallar` (her istekte güncel tablodan üretilir).
  `pnpm kurallar` paylaşmak için `docs/kurallar.html` kopyasını yazar.
- **Şampiyonlar:** `http://localhost:3001/sampiyonlar`.

## 18. Ay sonu
- Her **takvim ayı bir sezondur** (bilgisayarın saatiyle). Ekranda "ARALIK AYI · Gün 14/31" yazar.
- Ay bitince devletler, kaleler, savaşlar, ittifaklar, tahtlar, hazineler, katkılar ve ülke seçimleri sıfırlanır.
  Oyuncuların seviyesi (XP) ve başarıları kalır.
- **Şampiyon** ay sonunda puanı en yüksek devlet, **ayın imparatoru** o devletin hükümdarıdır.
- Her ayın kaydı (devletlerin hükümdarı, vezirleri, toprak yüzdesi, kale, saray, puan) Şampiyonlar sayfasında
  kalır; panelden oyun sıfırlansa da silinmez.
- Biten ayın tam oyun kaydı bir sonraki ay sonuna kadar `data/gecen-ay.json` dosyasında durur.
- Sunucu ay değişirken kapalıysa, açıldığında biten ay kayda geçer ve sıfırlanır.

## 19. Kod yazana engel
Adında ya da yorumunda kod yazan (sayfa etiketi, betik, şablon ya da veritabanı sorgusu) izleyici oyundan
kendiliğinden engellenir: beğenisi, yorumu ve hediyesi sayılmaz, divan sırası ve kalelerdeki adı başkasına
geçer. Yayında adı ve yazdığı gösterilmeden tek satırlık duyuru çıkar. Panelde “Engellenenler” listesinden
engel kaldırılır. TikTok yayınından çıkarmak yayıncının TikTok’taki engelleme düğmesiyle olur.

## 20. Beğeni hedefi, takip ve yayın hızı
- **Ortak beğeni hedefi:** ülke yazsın yazmasın herkesin beğenisi tek çubuğu doldurur (izleyici başına dakikada
  en çok 120). Dolunca asker **yalnız beğeniyi veren devlete** gelir (kullanıcı kararı, 15.12.2026; eskiden oyundaki her devlete
  100 asker gelirdi): beğeni veren her devlet için 100 asker havuza girer, havuz devletlerin beğeni payına bölünür; ülkesi olmayanın
  beğenisi çubuğu doldurur ama kimseye asker yazmaz. Havai fişek atılır. İlk hedef 500;
  sonraki, yaklaşık 3 dakikada dolacak biçimde büyür (en çok 3 kat). 10 dakika dolmazsa hedef yaklaştırılır.
- **Takip:** ekranda “Takip et” satırı; takip edenlere adlarıyla toplu teşekkür (ekran ve spiker). Oyun avantajı
  verilmez.
- **Puan çarpanı:** panelden ×1, ×2, ×5 ya da ×10. İzleyiciden gelen bütün puanlar çarpılır; altın değişmez.

## 21. Kara ve deniz
Gemiler dışında hiçbir birlik suyun üstünde yürümez: yol kıyıdan dolanır. Başka yol yoksa (ada gibi) ya da
geçit çok darsa sudan geçilir; açık denizde askerler güvertededir, yalnız gemiler görünür.

## 22. Yayın akışı
- **Savaş saati** (panelden: kapalı, 15, 30 ya da 60 dakikada bir; istenirse hemen): 5 dakika sürer. Beğeni ve
  paylaşım 3 kat asker getirir, altınla alınan asker aynı fiyata 2 kat gelir. Bir dakika önceden haber verilir.
- **Bu yayının kahramanları:** ekranda, o yayında en çok jeton gönderen ve en çok beğenen üçer kişi sırayla yazar.
- **Yayın sayaçları** (yalnız panelde): süre, en çok izleyen (TikTok bildirirse), katılan, beğeni, takip,
  paylaşım, yorum, hediye, jeton. Yayına başlarken **Yeni yayın**: sayaçlar sıfırlanır, biten yayın tabloda kalır.
- **Yayın sonu ekranı** (panelden “Yayını bitir”): bu gecenin kahramanları, en güçlü devlet ve yazdığınız sonraki
  yayın saati; spiker açıksa veda eder. “Yeni yayın” ile kapanır.
- **TikTok yerleşimi** (açık gelir): telefonda TikTok’un örttüğü üst bölüm, sohbet ve yan kenarlar boş bırakılır;
  başlık, bildirimler ve sıralama arada kalan bandda durur (ilk üç devlet büyük, diğerleri dörtlü sırada). Rehber
  açılınca sıralamanın yerine geçer. **Kamera alanı** solda ya da sağda boş bir çerçevedir.
- Sıralama ve komutlar 5 saniye görünür, 5 saniye gizlenir (panelden sürekli de yapılabilir).
- **Sesler ve müzik:** savaş davulu, boru, zafer, hediye, kılıç ve top sesleri ile fon müziği oyunun içinde
  üretilir (kayıt ya da hazır parça yok, telif yok). Müzik en güçlü devletin makamıyla çalar, spiker konuşurken
  kısılır. Ses düzeyleri panelden; izleme sitesi ve panel önizlemesi sessizdir.

