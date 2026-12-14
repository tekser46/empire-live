# Takipçi ve beğeni: analiz ve simülasyon (14.12.2026)

## Bugün oyun ne yapıyor
| İzleyici | Oyunda karşılığı | Ekranda gördüğü |
|---|---|---|
| Beğeni (ülke yazmış) | 3 beğeni = 1 asker ve 1 puan (dakikada en çok 120) | adı görünmez |
| Beğeni (ülke yazmamış) | **hiçbir şey** | arada bir “ülkeni yaz” kartı |
| Takip | 25 XP, “Destekçi” başarısı | yalnız “Son olaylar”da bir satır |
| Paylaşım | 10 asker, 1 top, 10 puan (10 dakikada bir) | adı görünmez |

Oyun ekranında **takip çağrısı, toplam beğeni, beğeni hedefi ve en çok beğenenler yok.**

## Simülasyon
Oyunun kendi motorunda bir saatlik yayın oynatıldı (iki ayrı rastgele tekrarın ortalaması).

**İzleyici davranışı varsayımdır, ölçüm değil:** ortalama 4 dakika kalır; %35'i ülke yazar, %40'ı beğenir
(10 saniyede 15 dokunuş), %4'ü takip eder, %2'si paylaşır, %3'ü hediye gönderir. Oyunun bu davranışa verdiği
karşılık ise gerçek kurallardır.

| Anlık izleyici | Senaryo | Boşa giden beğeni | Lider devletin puanı | İlk garnizon | 2. seviye |
|---|---|---|---|---|---|
| 20 | şimdiki | %69 | 1.690 | 1 saatte yok | yok |
| 20 | her beğeni sayılır | %0 | 2.025 | yok | yok |
| 20 | + puan 10 kat | %0 | 20.250 | 18. dakika | yok |
| 100 | şimdiki | %64 | 9.393 | 34. dakika | yok |
| 100 | her beğeni sayılır | %0 | 9.848 | 31. dakika | yok |
| 100 | + puan 10 kat | %0 | 98.475 | 4. dakika | 15. dakika |
| 400 | şimdiki | %65 | 37.048 | 11. dakika | 43. dakika |
| 400 | her beğeni sayılır | %0 | 38.643 | 10. dakika | 38. dakika |
| 400 | + puan 10 kat | %0 | 386.425 | 2. dakika | 5. dakika |

- “Her beğeni sayılır”: ülke yazmayan beğenen en küçük devlete alınır; kazanç lidere değil küçüklere gider.
- “Puan 10 kat”: beğeni, paylaşım ve hediye puanlarının hepsi on katıdır.
- Takip teşekkürü ekranda ortanca **13 saniye** (20 izleyici), **8 saniye** (100), **4 saniye** (400) kalıyor.
- Takipçi sayısı kabaca “gelen kişi × takip oranı”dır. 100 anlık izleyicili bir saatte yaklaşık 1.550 kişi gelip
  geçer: takip oranındaki her 1 puanlık artış saatte yaklaşık 10–15 takipçi demektir.

**Simülasyonun göstermediği:** bir değişikliğin insanları ne kadar daha çok beğendireceği ya da takip ettireceği.
Bu ancak gerçek yayında ölçülür.

## Öneriler (önem sırasıyla)
**Durum (aynı gün):** 2, 3 ve 4 oyuna eklendi (puan çarpanı panelde, varsayılan ×1). Yukarıdaki “bugün” tablosu
ve simülasyon, eklemelerden önceki oyunu anlatır. 1, 5, 6 ve 7 yapılmadı.
1. **Kameraya çıkın.** TikTok, yayıncının ekranda görünmesini öneriyor; yüzsüz yayının düşük etkileşimli ya da
   kayıt sayılabileceğini yazıyor. OBS'te küçük bir kamera penceresi; oyun ekranında ona yer açılabilir.
2. **Küçük yayın hızı.** Panelden puan çarpanı. Az izleyicili yayında harita bir saat boyunca hiç değişmiyor;
   izleyicinin kalması için ilk kale dakikalar içinde yükselmeli.
3. **Boşa beğeni kalmasın + ortak beğeni hedefi.** Ekranda dolan bir çubuk; dolunca herkese kutlama. Hedef,
   yayındaki beğeni hızına göre kendiliğinden büyür (yaklaşık 3 dakikada bir dolacak şekilde).
4. **Takip edene görünür teşekkür** (ad, kart, spikerin selamı) ve ekrana bir “takip et” satırı.
5. **En çok beğenen üç kişi** listesi.
6. **Yayın düzeni:** sabit gün ve saat, LIVE Event duyurusu, açık bir başlık, kısa tanıtım videosu (TikTok'un
   kendi önerileri).
7. **Ölçüm:** panele yayın başına beğeni, takip, paylaşım ve en yüksek izleyici sayacı; neyin işe yaradığı
   ancak böyle görülür.

## TikTok sınırı
TikTok; hediye, beğeni ya da takip artırmak için izleyiciyi yönlendirip baskı altına alan içeriği “Sizin İçin”
akışına almıyor. “Takip et, asker kazan” gibi karşılıklı vaatlerin bu sayılıp sayılmayacağını resmî sayfalarda
net bulamadım; bu yüzden takibe oyun avantajı değil **teşekkür** vermek daha güvenli. Otomatik beğeni ya da
takip araçları kesin yasak.

Kaynaklar:
[Dürüstlük ve özgünlük kuralları](https://www.tiktok.com/community-guidelines/en/integrity-authenticity) ·
[LIVE kuralları](https://www.tiktok.com/live/studio/help/article/Before-you-go-LIVE/Community-Guidelines?lang=en) ·
[Yayın takvimi](https://www.tiktok.com/live/studio/help/article/Before-you-go-LIVE/Learn-to-reach-more-viewers-with-a-schedule) ·
[İlk izlenim](https://www.tiktok.com/live/studio/help/article/Before-you-go-LIVE/Learn-to-make-a-strong-first-impression)
