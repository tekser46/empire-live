# Siteden canlı izleme

Durum: **hazırlık yapıldı, internete açılmadı.** Oyun yalnız bu bilgisayardan görülür.

## Nasıl çalışır
Sunucunun iki ayrı kapısı vardır:

| Kapı | Ne var | İnternete |
|---|---|---|
| `SERVER_PORT` (3001) | oyun ekranı, yönetim paneli, yapay zekâ sesi | **açılmaz** |
| `PUBLIC_PORT` (boş = kapalı) | oyun ekranı (yalnız izlenir), `/kurallar`, `/sampiyonlar` | yalnız bu açılır |

İzleme kapısında:
- panel ve `/admin` yoktur; izleyiciden hiçbir komut okunmaz, mesaj gönderen bağlantı kesilir;
- ses dosyası gönderilmez ve izleyici “ekran” sayılmaz: **ücretli spiker yalnız izleyici var diye çalışmaz**;
- izleyicilerin adı ve resmi görünür, TikTok kimliği ve hesap adı gönderilmez;
- aynı anda en çok `PUBLIC_MAX_VIEWERS` (200) kişi izler;
- ekranda “Canlı izliyorsunuz” şeridi ile Şampiyonlar ve Kurallar bağlantıları çıkar. Yayın ekranında çıkmaz.

## Bu bilgisayarda denemek
`.env` dosyasına yazıp sunucuyu yeniden başlatın:

```
PUBLIC_PORT=3002
ADMIN_PASSWORD=kendi-parolanız
```

Sonra `http://localhost:3002`. Panel `http://localhost:3001/admin/` adresinde artık parola sorar; 5 yanlış
denemeden sonra 1 dakika kilitlenir.

## İnternete açmadan önce (her biri sizin kararınız)
1. **Yol seçimi.** Bu bilgisayardan bir tünel ile (ücretsiz seçenekler var, hesap açmak gerekir; bilgisayar açık
   kaldığı sürece çalışır) ya da kiralık sunucu ve alan adı ile (ücretli).
2. Yalnız `PUBLIC_PORT` yönlendirilir; 3001 hiçbir zaman dışarı açılmaz. Başında HTTPS olmalı.
3. **Veri kullanımı.** İlk açılışta yaklaşık 16 MB iner; sonrasında izleyici başına saniyede yaklaşık 7 KB
   (100 izleyicide saatte yaklaşık 2,5 GB). Bu bilgisayardan açılırsa yayınla aynı internet hattını paylaşır.
4. İzleyicilerin adları herkese açık bir sitede görünür; sitede bunu belirten kısa bir aydınlatma metni gerekir
   (KVKK).
5. TikTok yayınında site adresi, bağlantı ya da QR kod gösterilmez (TikTok LIVE kuralları).
