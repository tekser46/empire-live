# Benzer savaş oyunları ve EMPIRE LIVE karşılaştırması

Tarih: 14.12.2026. Kaynaklar sayfalarından ya da arama özetlerinden okundu; oyunlar oynanarak denenmedi.

## Kısa sonuç

- **Savaş hesabımız türün klasiklerine yakın.** Toplam saldırıya karşı toplam savunma, savunanı güçlendiren sur
  ve suru yıkan ayrı bir silah Travian ve Tribal Wars'ta da var. Ayakta surdaki 2 kat, Tribal Wars 2'nin en yüksek
  sur seviyesiyle aynı.
- **İki fark öne çıkıyor:** bizde güçlü taraf onlara göre daha çok asker kaybediyor ve küçük devleti büyük
  saldırgana karşı koruyan bir güç dengesi yok.
- **Asıl risk savaş mantığında değil, TikTok'un gelir kurallarında.** Kendi kendine yürüyen, yapay zekâ sesli,
  sunucusu görünmeyen ve karşıt taraflardan hediye isteyen yayın, gelir (hediye) dışı bırakılabilir.

## Mantık hataları (kod denetimi, 14.12.2026)

1–13. maddeler ve küçükler, oyun motorunda deneme betikleriyle üretildi ve ikinci kez çalıştırılarak doğrulandı.
Gerçek kayda ve çalışan sunucuya dokunulmadı. Aşağıdaki tablolar denetim anındaki durumu anlatır.

**Güncel durum (aynı gün, sonraki tur):**
- 1–13 düzeltildi. 1, 3, 4, 8, 10 ve 12'nin kendi testi var (`test/orders.test.ts`); 2, 5, 6, 7, 9, 11 ve 13
  yalnız kod okunarak doğrulandı.
- Küçüklerden düzelenler: `!ordugah` fethi savaşa çevirmiyor, seferdeyken gelen asker kuşatmaya gidiyor,
  komutanın boş `savunma`sı asker toplamıyor, yıkılan lider adına kale alınmıyor, yıkılan devlet küçük
  hediyelerle kuruluyor, savaşan devletler ittifak kuramıyor.
- **Açık kalan:** saray için haraç ödeyen devlette kale haracı ayrıca ödenmiyor; tahtlar artık ay sonunda
  boşalıyor ama ay içinde yayında olmayan en büyük destekçi tahtı yine tutuyor.

### Hediyeyi ya da oyunun adaletini doğrudan bozanlar

| # | Hata | Denemede görülen | Önerilen çözüm |
|---|---|---|---|
| 1 | Müttefike yardıma giden ordu geri dönmüyor; o sırada gelen her hediye de bu orduya katılıp müttefikte kalıyor | İran'a gelen Universe sonrası İran'da 0, Irak'ta 6.835.000 asker | Sağ kalanlar eve dönsün; hediye yardım ordusuna katılmasın |
| 2 | Bir devlette 31. kişi 500 jeton verse de garnizon alamıyor | Kartta “0 jetonluk hediye daha” yazıyor | Yer dolunca bir kaleye bağlayıp açıkça söylemek |
| 3 | `takviye` yazmak savunma yerine saldırı başlatıyor; kurallar sitesi savunma diye öğretiyor | Kuşatılan kale 4.800 → 2.400 asker | `takviye` savunmaya gitsin |
| 4 | `savunma`, `saldır`, `!savaş` ve Universe, kuşatma altındaki kaleden asker çekiyor | 7.850 → 3.925 asker | Kuşatılan kaleden asker çıkmasın |
| 5 | Sur ayaktayken kuleler tek başına küçük orduyu bitiriyor | 3.000 asker, boş kaleyi alamadı; 1.000 savunana da yenildi | Kuleler saldıranın tamamını yok edemesin |

### Kurallarla çelişenler

| # | Kural | Gerçekte olan |
|---|---|---|
| 6 | Fetihte tek kale alınır | Ortak seferde iki ordu iki kale (ya da kale ve saray) alıyor |
| 7 | Orduyu yalnız hükümdar geri çağırır | Vezir ya da komutan `savunma` yazınca ordu dönüyor; hedefe koruma da verilmiyor |
| 8 | Kuşatılan devlet 1 gün saldırıya uğramaz | Yoldaki ordular yine vuruyor. 25 askerlik sahte saldırıyla da 24 saat dokunulmazlık alınıyor |
| 9 | Saray düşerse devlet yıkılır | Saray kuşatmasında yeni garnizon çıkınca saldırı ona kayıyor: ilhak yok, savunana 24 saat koruma |

### Yayın işletimi

| # | Hata | Denemede görülen |
|---|---|---|
| 10 | Sunucu kapalıyken süreler işliyor | 10 dakikalık yeniden başlatma, kazanılmak üzere olan kuşatmayı kaybettirdi; 4 gün kapalılıkta 10 devlet korumasız kaldı ve Rus ilhak edildi |
| 11 | Turnuva sıfırlanınca fethedilen ana yurtlar geri gelmiyor | 2. sezonda eski toprak kaydı duruyor |
| 12 | Haraçtaki kale saldırana geçince içindeki asker siliniyor | Devletin askeri 50.000 → 27.276 |
| 13 | Bir haraç eşiği dolunca aynı devlete ödeyen bütün kaleler serbest kalıyor | 199 binde bitecek haraç 150 binde bitti |

### Küçükler

- `!ordugah`, seçili fethi savaşa çeviriyor (%80 gidiyor).
- Saray için haraç ödeyen devlette kale haracı ödenmiyor.
- Ortada saldırı yokken komutanın `savunma`sı askeri kendi kalesine topluyor.
- Sefer yoldayken gelen hediye, kendi kalesi kuşatılsa bile sefere gidiyor (bilinçli olabilir).
- Ortak fethin lideri yıkılırsa müttefik onun adına kale alabiliyor; o kaleye saldırılamıyor.
- Yıkılan devlet yalnız küçük hediyelerle yeniden kurulamıyor (499.000 puanda hâlâ topraksız).

### Koddan okunan, denenmeyen şüpheler

- Taht, toplam jetona göre veriliyor ve sezonlarda da kalıyor: yayında olmayan en büyük destekçi savaşı, geri
  çekilmeyi ve `teslim`i kilitliyor.
- Savaşta olan iki devlet ittifak kurabiliyor.

## Eksik görünenler

- **Tempo:** savaş 100.000 puanda açılıyor (yaklaşık 10.000 jeton ya da 300.000 beğeni), fetih 2 milyonda
  (yaklaşık 200.000 jeton). Küçük bir yayında savaş hiç görülmeyebilir.
- **Yaralılar:** Travian'da hastane varsa savaş kaybının %40'ı yaralı olarak döner ve iyileştirilebilir. Bizde ölen
  asker geri gelmiyor; küçük bir geri dönüş payı, yenilen tarafı oyunda tutar.
- Hediye vermeyene kuşatmada iş ve küçük devlete güç dengesi (aşağıdaki 3. ve 4. öneri) hâlâ yok.

## 1. TikTok LIVE'daki benzer oyunlar

| Oyun | Katılım | Beğeni / yorum / hediye | Kazanma |
|---|---|---|---|
| Territory War (papouth, 10 €) | Sohbete takım adı | 50 beğeni = 1 top; 1 jeton = 1 top | Yayıncının seçtiği süre sonunda harita boyanır; yayıncı da oynar |
| Territory War (smoo-games) | İzleyici takım seçer | Sayfada yazmıyor | Süre sonunda en çok toprak |
| Çanakkale Geçilmez (haber, Kasım 2026) | Hediye değerine göre rol | Yorum yazan topçu olur, beğenen cephane taşır, hediye topçu atışı olur | Haberde yazmıyor |
| **EMPIRE LIVE** | Ülke adını yaz (bir kez) | 3 beğeni = 1 asker; 1 jeton ≈ 25 asker; 500 jeton = adınla garnizon | Kuşatmalar, kısa turnuvalar, günlük ve 7 günlük şampiyon |

**Bizim artımız:** kalıcı dünya, kaleler, taht ve rütbeler, ittifak, 3D harita. Okuduğum oyun sayfalarında bunlar
anlatılmıyor.

**Bizim eksiğimiz:** kuşatma sırasında hediye vermeyen izleyicinin yapacağı pek bir şey yok (yalnız askerini bir
kaleye yollayabiliyor). Çanakkale oyunu yorum ve beğeniye de doğrudan bir savaş işi veriyor.

## 2. Savaş mantığı: klasik strateji oyunları

| | EMPIRE LIVE | Travian | Tribal Wars | Rise of Kingdoms |
|---|---|---|---|---|
| Kazanan | Saldırı > sur × savunma | Toplam saldırıya karşı savunma; savunma saldıranın piyade/süvari oranına göre | Değiştiricili hesap (moral, şans, inanç, sur, gece; TW2) | Sıra tabanlı, her sıra 1 sn |
| Sur | 2 kat; yıkılınca 1 | Seviye başına %1,5–3, birikimli (Roma suru 10. seviye ≈ %34) | TW2: 20. seviyede +%100 (2 kat) | Okuyamadım |
| Suru yıkan | Top: her 10 top bir gedik açar, 100 gedikte sur yıkılır | Yalnız koçbaşı | TW2: koçbaşı savaştan önce ve sonra vurur | Okuyamadım |
| Savunansız yer | Sur yıkılana kadar kuleler vurur | Boş köyün de temel savunması var | Küçük saldırı savunansız köyde de ölür | Okuyamadım |
| Birim üstünlüğü | Var: süvari askerin 2 katı, mızraklı süvariye karşı 2 kat, tüfekli 3 kat | Piyadeye ve süvariye ayrı savunma | Klasik TW: piyade, süvari, okçuya ayrı savunma | Üçgen: piyade > süvari > okçu > piyade |
| Güç dengesi | Seviye şartı, 1 ve 3 günlük koruma | Kingdoms: küçüğe saldıranın gücü düşer | TW2: moral cezası (örnekte %45), gece savunma 2 kat | Okuyamadım |
| Şans | Yok | Sayfalarda yazmıyor | TW2: −%15 ile +%15 | Okuyamadım |

### Kayıp farkı

Kazananın kaybettiği asker oranı (tek tür asker, top ve takviye yok):

| Güç üstünlüğü (sur dahil) | EMPIRE LIVE | Travian formülü |
|---|---|---|
| 1,25 kat | %80 | %72 |
| 2 kat | %50 | %35 |
| 4 kat | %25 | %13 |

Bizde kayıp doğrusal (zayıf güç / güçlü güç). Travian'da aynı oranın 1,5. kuvveti alınıyor; bu formülü resmi
sayfadan değil, bir oyuncu belgesinden okudum.

## 3. TikTok kuralları (yayın öncesi en önemli bölüm)

TikTok'un resmi "LIVE Monetization Guidelines" sayfasına göre şunlar **gelir dışı bırakılabilir** (kendi özetim):

| Kural | EMPIRE LIVE'da karşılığı |
|---|---|
| Ağırlıkla yapay zekâ ya da üçüncü taraf araçla yürüyen, yayıncının anlamlı biçimde bulunup etkileşmediği yayın | Oyun kendi kendine yürüyor, spiker yapay zekâ, ekranda insan yok. **Doğrudan ilgili** |
| Pasif, tekrar eden, başında kimse olmayan içerik | Yayın gözetimsiz bırakılırsa ilgili |
| Yalnız iki ya da daha fazla karşıt taraf sunup hediye, yorum, beğeni istemek; izleyiciden mekanik ve sürekli istemek | "Ülkeni seç" paneli 30 saniyede bir; spiker "beğenin, gül gönderin" (`host.ts`) ve "destek gönderin" (`announcer.ts`) diyor. **Doğrudan ilgili** |
| Tartışmalı konuları kutuplaştırıcı biçimde kullanmak; gerçek dünya çatışmalarını göstermek | Devletler kurgusal ama adlar gerçek halk ve ülkeler (Türk, Kürdistan, Irak, İran…). **Risk; kararı TikTok verir** |

Yaptırım: uyarı, geçici ya da tekrarında kalıcı olarak hediye alma özelliğinin kapatılması. Yayıncı, kullandığı
araçların yaptığından da sorumlu. Haberlerde geçen "yapay zekâ sesi yasak" kuralı alışveriş (TikTok Shop)
yayınlarıyla ilgili anlatılıyor; resmi metnini görmedim. Kurallar bölgeye göre biraz değişebilir; İngilizce
sayfayı okudum.

## 4. Öneriler (öncelik sırasıyla)

1. **Yayında canlı bir insan olsun.** Siz ya da bir sunucu konuşsun, spiker yardımcı kalsın.
2. **Hediye isteyen cümleleri kaldırın ya da azaltın.** Komut ve durum anlatımı kalsın. Küçük bir değişiklik.
3. **Hediye vermeyene kuşatmada iş verin:** beğeniyle sur onarma, yorumla ok atma gibi.
4. **Güç dengesi ekleyin:** çok daha büyük devlet saldırınca küçük savunana artı savunma. Küçük ülkelerin
   izleyicisi oyunda kalır.
5. **Devlet adlarını yeniden düşünün:** tarihî hanedan adları (Selçuklu, Eyyubi gibi) riski azaltabilir. Sizin
   istediğiniz bir seçimi değiştirir; karar sizin.
6. **İsteğe bağlı:** kayıp formülünü 1,5. kuvvete çevirmek. Büyük hediye daha "ezici" görünür ama büyük destekçi
   daha da baskın olur.

Not: rapordan sonra isteğinizle birim üstünlüğü ve gedik kuralı kuruldu. Dikkat edilecek nokta: asker türünü
hediyenin fiyatı belirlediği için pahalı bir hediyenin süvarisi, daha ucuz bir hediyenin mızraklısına yenilebilir.

## Okunamayanlar

- Travian formüllerinin asıl blog yazısı (sertifikası geçmiş), Tribal Wars wiki sur sayfası, Rise of Kingdoms
  garnizon ve toplu saldırı kuralları, bir TikTok "ülke savaşı" oyun sayfası (silinmiş).
- Okuduğum klasik Tribal Wars sayfalarında savaş formülü yok; tablodaki sur, moral ve şans sayıları Tribal Wars
  2'nin.

## Kaynaklar

- [Travian hastanesi](https://support.travian.com/en/articles/77-hospital-and-asclepeion)
- [TikTok LIVE Monetization Guidelines](https://www.tiktok.com/live/creators/en-US/rules_and_guidance/live_monetization_guidelines)
- [TikTok Community Guidelines: Accounts and Features](https://www.tiktok.com/community-guidelines/en/accounts-features)
- [Alışveriş yayınlarında AI ses haberi](https://eastleighvoice.co.ke/technology/368688/tiktok-bans-ai-voices-and-pre-recorded-audio-in-livestreams-what-it-means-for-creators-sellers)
- [Çanakkale oyunu haberi](https://www.turkiyetoday.com/lifestyle/tiktok-users-reshape-battle-of-gallipoli-through-paid-gifts-in-livestream-game-3233036)
- [Territory War (papouth)](https://papouth.itch.io/territorywar) · [Territory War (smoo-games)](https://smoo-games.itch.io/tiktok-live-game-territory-war)
- [Travian savaş mekaniği](https://support.travian.com/en/articles/63-battle-mechanics) · [sur ve koçbaşı](https://support.travian.com/en/articles/64-walls-and-rams) · [Travian Kingdoms savaş](https://support.kingdoms.com/en/articles/194-combat-basics)
- [Travian formülü (oyuncu belgesi)](https://docs.google.com/document/d/1NF2cKTYivHPTDj4cri1JaZ1vFXBojbsu_xaZSO9kjZM/export?format=pdf)
- [Tribal Wars 2 savaşlar](https://support.innogames.com/kb/TribalWars2/en_DK/1539) · [klasik Tribal Wars birimleri](https://support.innogames.com/kb/TribalWars/en_DK/1185)
- [Rise of Kingdoms birim üçgeni](https://www.allclash.com/troop-guide-for-rise-of-kingdoms/) · [savaş rehberi](https://www.bluestacks.com/blog/game-guides/rise-of-kingdoms/rok-combat-guide-en.html)
