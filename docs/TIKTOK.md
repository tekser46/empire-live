# TikTok LIVE bağlantısı

## Bilmeniz gereken riskler (yayına çıkmadan önce okuyun)

- **Resmi bir TikTok LIVE etkinlik API'si kullanılmıyor.** Bağlantı, tersine mühendislikle yazılmış
  `tiktok-live-connector` kütüphanesiyle yapılır.
- **Kullanım şartları:** TikTok Hizmet Şartları (güncelleme: 1 Aralık 2025, 5. bölüm) otomatik betiklerle
  veri toplamayı/etkileşimi ve tersine mühendisliği yasaklar. Hesabınız kısıtlanabilir veya kapatılabilir.
  Karar sizindir; risk almak istemiyorsanız simülatörle kalın veya TikTok'un onayladığı bir çözüm arayın.
- **Lisans:** `tiktok-live-connector` 2.6.0 **AGPL-3.0-only** lisanslıdır. Bu yazılımı başkalarına dağıtır
  veya ağ üzerinden hizmet olarak sunarsanız kaynak kodunu paylaşma yükümlülüğü doğar. Kendi bilgisayarınızda
  kendi yayınınız için kullanmak bundan farklıdır; ticari dağıtım planlıyorsanız hukuki görüş alın.
- **Üçüncü taraf imza sunucusu:** Kütüphane bağlantı için Euler Stream'in imza sunucusuna bağlıdır.
  Ücretsiz katman (Aralık 2026 itibarıyla kontrol edilen değerler): günde 1.500 istek, 100 oda, 25 websocket.
  Ücretli planlar aylık 50 $'dan başlar. **Onayınız olmadan ücretli plan kullanılmaz.** Sunucu kapanırsa
  veya kurallarını değiştirirse bağlantı çalışmaz.

## Gerçek bağlantı testi

Hesap **o anda canlı yayında** olmalıdır:

```powershell
pnpm tiktok:test kullanici_adi 60
```

60 saniye boyunca gelen yorum, beğeni, hediye, takip, paylaşım ve katılım olayları ekrana yazılır.

Yapılan doğrulama (2026-12-14): var olmayan bir kullanıcı adıyla TikTok sunucularına ulaşıldı,
`user_not_found` alındı, yeniden deneme ve temiz kapatma çalıştı. **Gerçek bir yayından olay akışı henüz
doğrulanmadı.**

## Oyuna bağlama

Yönetim panelinde kullanıcı adını yazıp **Bağlan** deyin. Ya da `.env`:

```
TIKTOK_MODE=live
TIKTOK_USERNAME=kullanici_adi
# isteğe bağlı, Euler Stream anahtarı
EULER_API_KEY=
```

## Adaptörü değiştirmek

`packages/tiktok-connector/src/adapter.ts` içindeki `LiveAdapter` arayüzünü uygulayan başka bir sınıf yazıp
`apps/server/src/index.ts` içinde kullanmanız yeterli. Oyun motoru yalnızca `LiveEvent` tipini bilir.

## Yayın kuralları (14 Aralık 2026’da bakıldı)

Kaynaklar: [LIVE para kazanma kuralları](https://www.tiktok.com/live/creators/en-US/rules_and_guidance/live_monetization_guidelines),
[LIVE yayıncı kuralları](https://www.tiktok.com/live/studio/help/article/Before-you-go-LIVE/Community-Guidelines),
[hesap ve yaş sınırları](https://www.tiktok.com/community-guidelines/en/accounts-features),
[dürüstlük](https://www.tiktok.com/community-guidelines/en/integrity-authenticity).

| Kural | Bu oyunda durum |
|---|---|
| Yayın yapmak ve hediye göndermek 18+ | `/kurallar` sayfasında yazıyor; denetimi TikTok yapar |
| Yayıncının olmadığı, ağırlıkla otomatik yürüyen yayın para kazanamaz | **Sizin işiniz:** kamera açık, yorumlara yanıt. Panelde canlı akış ve kontrol listesi |
| Kayıttan ya da döngüye alınmış görüntü olmaz | Oyun gerçek zamanlı |
| Mekanik, tekrar tekrar hediye/etkileşim istemek “hediye yemi” | Spiker en çok 10 dakikada bir ister (panelden “hiç” yapılabilir); karşılamalardaki baskılı sözler kaldırıldı |
| Hediye, takip karşılığı söz vermek olmaz | Spikere yasak; siz de vermeyin |
| Hediyeyi kutlamak, ekranda gösteriyle öne çıkarmak “hediye yemi” sayılabilir | Hediye efektleri kaldırıldı (15.12.2026, kullanıcı kararı): yalnız ekranda yazı satırı çıkar; ses, gösteri ve bağırış yok |
| Yalnız karşıt taraflar gösterip hediye/yorum istemek; tartışmalı konuyu kışkırtmak; gerçek çatışma | **Açık risk:** devletler gerçek halk adları taşıyor; kullanıcı adların kalmasına karar verdi (14.12.2026). Yayında siyaset konuşmayın |
| Nefret söylemi | Küfür ve nefret sözcüklü adlar gizlenir; panelden ek sözcük ve elle engelleme |
| Yapay zekâ içeriği belli edilmeli (kural gerçekçi görüntüler için yazılmış, ses açıkça geçmiyor) | Yapay ses açıkken ekranda “Yapay zekâ sesi” yazar (14.12.2026’da kaldırılmıştı, 15.12.2026’da kullanıcı geri istedi) |
| Kamera yerine yapay zekâ sunucu (3B karakter) | Panelden açılır; karakterin altında “Yapay zekâ sunucu” yazısı sabit durur; gerçek bir kişinin görüntüsü ya da sesi gibi sunulmaz (15.12.2026) |
| QR kod, bağlantı, başka platform gösterilmez | Duyuru ve kapanış yazısında reddedilir |
| Kumar tanıtımı olmaz | Şans ya da ödül yok; `/kurallar` bunu yazar |
| Üçüncü taraf araçlardan yayıncı sorumlu | Panel ve engelleme ile izleyin |

Bu tablo bir hukuk görüşü değildir ve TikTok kuralları sık değişir; yayından önce kaynaklara yeniden bakın.
