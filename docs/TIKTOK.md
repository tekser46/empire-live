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
