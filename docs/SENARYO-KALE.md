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
- **Devlet bir kez seçilir**, sonradan değiştirilemez. Hediyeyle bir ülkeye yazılan ama hiç seçim yapmamış
  izleyici bir kez seçebilir.
- Ekranda açılışta ve her 30 saniyede bir, 12 saniyeliğine on devletin adı ve katılma adımları gösterilir.

## 2. Puan ve asker (hediye standardı)
Aşağıdaki tablo başlangıç değeridir; panelden her hediyenin gönderdiği birim ve sayı değiştirilebilir (bkz. 17).

Yaklaşık **1 jeton = 25 asker = 10 puan** (toplar hariç). Pahalı hediye her zaman daha güçlü ordu getirir.

| Destek | Asker |
|---|---|
| 3 beğeni | 1 asker (ve 1 puan) |
| Paylaşım (izleyici başına 10 dakikada bir) | 10 asker ve **1 top** |
| Rose (1) | 25 asker |
| Finger Heart (5) | 125 asker |
| Perfume (20) | 500 okçu |
| Doughnut (30) | 750 mızraklı |
| Hand Hearts (100) | 2.500 gürzlü |
| Corgi (299) | 7.500 süvari |
| Money Gun (500) | 12.500 tüfekli |
| Swan (699) | 17.500 savaş arabası |
| Galaxy (1.000) | 25.000 muhafız |
| Motorcycle (2.988) | **500 top** |
| Lion (29.999) | 750.000 ağır süvari |
| Universe (44.999) | 1.125.000 hassa askeri |

Listede olmayan hediye, fiyatının altındaki en yakın hediyeye oranla sayılır. Hiçbir hediye 500'den çok top
getirmez; fazlası muhafız olarak gelir. Puan yalnız izleyici desteğiyle kazanılır ve askerler ölse de eksilmez.

## 3. Seviye puanla, hemen atlanır
| Seviye | Puan | Unvan sırası | Açılan güç |
|---|---|---|---|
| 1 | 0 | Beylik | Büyür. Saldıramaz, saldırılamaz |
| 2 | 25.000 | Beylik | |
| 3 | 100.000 | **Devlet** | Savaş açar (`!savaş`) |
| 4 | 300.000 | Devlet | |
| 5 | 1.000.000 | **Sultanlık / krallık** | Toprak boyanır, müttefikle ortak sefer |
| 6 | 2.000.000 | **İmparatorluk** | **Fetih** (`!fetih`), ilk kale saraya döner |
| 7 | 3.000.000 | **Büyük Medeniyet** | |

Her devletin unvanları, hükümdar sanları ve yedi kademe adı kendine özgüdür (`packages/shared/src/index.ts`).
Bir Universe 449.990 puandır: en fazla 4. seviyeye taşır, imparatorluk için yaklaşık 5 tane gerekir.

## 4. Garnizon, kale, sınır
- Her **5.000 puan** bir garnizon. Aynı yerde **10 garnizon bir kale** olur (devlet başına en çok 30 yer).
- Garnizon önce en dolu yarım yere gider; hepsi kale olunca yeni bir yer açılır. Yarım yer haritada gözetleme
  kulesi ve çadırlarla görünür, adı "… Garnizonu (3/10)" olarak yazar.
- Kaleler tarihî şehir adlarıyla anılır (Ankara kalesi, Diyarbakır kalesi…). Bir kaleyi seçmek için adı yazılır.
- Bir izleyicinin her **500 jetonluk hediyesi** (biriktirerek de olur) **adını taşıyan bir garnizon** kurar. Kendi
  10 garnizonu tamamlanınca orası onun kalesi (beyliği) olur. Bu garnizonlar puanla kurulanlara ektir.
- Her kalenin yanında pazar yeri ve kervansaray vardır. Toprak kalelerin ve sarayın çevresidir.
- Puanla kurulan kale başka bir halkın ana yurduna (eski payitahtının çevresine) kurulmaz.
- 30 kale dolduktan sonra destek sürerse sınır genişlemeye devam eder.
- Mekke, Medine ve Kudüs çevresine kale dikilmez.

## 5. Payitaht
Sarayın çevresi işgal edilirse saray yerinde kalmaz:
- Devletin kalesi varsa en yakın güvenli kalesine taşınır.
- Kalesi yoksa en yakın boş sınır toprağında **beylik olarak yeniden kurulur**.
- Eski payitaht çevresi geri alınırsa saray yerine döner.

İşgal sayılması için eski payitaht çevresinde o devletin kalesi olmaması ve kendi yurdunun içinde en az 4 yabancı
kale bulunması gerekir (fetihle yıkılmış devlette çevredeki 1 yabancı kale yeter).

## 6. Savaş (`!savaş irak`, devlet)
1. Sarayın ve her kalenin askerinin **yarısı** yola çıkar, en yakın düşman kalesine yürür.
2. Kuşatma en az 60, en çok 180 saniye sürer; spiker durumu anlatır. Süre dolunca ayakta kalan kale kurtulur.
3. Kale düşerse **haraca bağlanır**: sahibinde kalır, devlete gelen her hediyenin bir kale payı kazanana gider
   (toplam en çok yarısı). Kalenin devleti 50.000 puan daha toplayınca ya da savaşı geri kazanınca kurtulur.
4. Yolun denize denk gelen kısmını ordu devlet renginde yelkenli kadırgalarla geçer; kıyıdaki kuşatmada
   gemiler surların açığında bekler. Büyük ordu (50.000 güç üstü ya da ordugâhlı sefer) iki koldan ilerler:
   biri suyu dolanıp karadan, biri kıyıdan gemiyle. İki kol aynı anda varır; bu yalnız görüntüdür.
5. Düşmanın hiç kalesi yoksa saraya yürünür; saray düşerse yenilen 10 dakika haraçgüzar olur ve her hediyenin
   **1/5'i** kazanana gider.

## 7. Fetih (`!fetih irak`, imparatorluk)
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
| Kim | Yorum | Ne yapar |
|---|---|---|
| Divan | `savunma` (ya da `!savun`, `!savun Ankara`) | Kuşatılan yere takviye yollar |
| Hükümdar, vezir | `saldır` | Sefer yoldayken kalan orduyu da yollar |
| **Yalnız hükümdar** | `geri çekil` (ya da `!geri`) | Orduyu geri çağırır |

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
- Kuşatılan devlet, sonuç ne olursa olsun **1 gün** yeniden saldırıya uğramaz.
- Sarayı düşen devlete saray yanarken (1 gün) saldırılamaz; yeni bey beyliği kurunca **3 gün** dokunulmazdır.
- **3 gün** boyunca hiç destek (beğeni, paylaşım, hediye) gelmeyen devlet bütün korumalarını kaybeder.

## 12. Diğer komutlar
| Kim | Yorum | Ne yapar |
|---|---|---|
| Halk | `Ankara` · `Ankara kalesi` · `!kale Ankara` | Askerin o kaleye gitsin |
| Hükümdar | `!destek` · `!ittifak irak` | Müttefikten yardım iste, ittifak kur |
| Müttefik hükümdar | `!katıl` | Sefere katıl |
| Herkes | `!yardım` · `!profil` · `!sıralamam` | Bilgi |

En çok destek veren **hükümdar**, sonraki ikisi **vezir** olur.

## 13. Teslim: orduyu kurtarmak
Kendinden **büyük** (puanı yüksek) bir devlet fetih harekâtı yaptığında **yalnız hükümdar** `teslim` yazabilir:
- Başka kalesi varsa garnizon hedef kaleden en yakın güvenli kaleye (ya da `teslim <şehir>` ile seçilene)
  yürür, asker ölmez; surlar saldıranın olur.
- Tek kalesi varsa onay için kale adı yazılır (`teslim Ankara`): kale sahibinde kalır ve **haraca bağlanır**.
- Kalesi hiç yoksa (hedef saray) devlet haraçgüzar olur, saray yıkılmaz.

## 14. Saray düşerse
- Kaleleri biten devletin sarayı fetihle düşerse sarayın yeri **1 gün yanar**; toprak henüz kimsenin olmaz.
- Bu sürede 500 jetonluk hediye veren yeni bey olur: saray aynı yerde yeniden kurulur.
- 1 gün içinde bey çıkmazsa toprak **kazanan devletin rengine** girer. Sonradan kurulan beylik sınırdaki boş
  bir yerde başlar.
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
- Alt satırlarda hangi hediyenin hangi askeri getirdiği sürekli yazar. Sırayla (30 saniyede bir, 12 saniye)
  ülke seçme, hediye rehberi ve komut listesi açılır; ordu toplanırken ve kuşatmanın ilk 30 saniyesinde açılmaz.
- Panelde **"Yapay zekâ sesini kapat"**: yayıncı kendi sesiyle girebilir. Haberler yalnız yazıyla çıkar, ses
  ve sohbet yorumu üretilmez (ücreti oluşmaz). Ayar sunucu yeniden başlasa da korunur (`data/settings.json`).

## 17. Panelden denge ayarı ve kurallar sitesi
- **Hediyeler:** her hediyenin gönderdiği birim türleri ve sayıları (bir hediye birden çok tür gönderebilir).
- **Asker güçleri:** her birimin saldırı ve savunması, "kim kime karşı kaç kat" tablosu.
- Kaydedildiği anda oyunda (süren kuşatmalar dahil), ekrandaki hediye rehberinde ve sitede geçerli olur;
  `data/settings.json` içinde saklanır. "Varsayılana dön" başlangıç tablosunu getirir. Güç (dayanıklılık) ve
  sur dövme sabittir.
- Devletler tablosunda her devletin asker, okçu, mızraklı, süvari, tüfekli ve top sayısı görünür.
- **Kurallar sitesi:** `http://localhost:3001/kurallar` (sunucu her istekte güncel tablodan üretir).
  `pnpm kurallar` paylaşmak için `docs/kurallar.html` kopyasını yazar; kopya sonradan güncellenmez.
