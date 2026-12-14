# EMPIRE LIVE – Rise of Nations

TikTok LIVE izleyicilerinin yorum, beğeni, takip ve hediyeleriyle yönettiği 3D medeniyet strateji oyunu.
Oyundaki on devlet tarihten esinlenen kurgusal bir evrene aittir.

## Başlangıç

Gerekenler: Node.js 22+, pnpm 9+. Modeller depoda hazır olduğu için Blender yalnızca yeniden üretmek için gerekir.

```powershell
pnpm install
```

```powershell
pnpm dev
```

| Adres | Ne |
|---|---|
| http://localhost:5173 | Yayın ekranı (1080×1920) |
| http://localhost:5174 | Yönetim paneli ve test simülatörü |
| http://localhost:3001 | Oyun sunucusu (yalnızca bu bilgisayardan erişilir) |

Panelde **Otomatik izleyici başlat** deyin veya tek tek olay gönderin. Kaleleri hemen büyütmek için
devlet tablosundaki **⬆ Seviye** düğmesini kullanın.
Kurallar (puan, seviye, kale, savaş, komutlar): [docs/SENARYO-KALE.md](docs/SENARYO-KALE.md).

## Yayın (OBS)

```powershell
pnpm build
```

```powershell
pnpm start
```

OBS → Kaynaklar → Tarayıcı: URL `http://localhost:3001`, genişlik 1080, yükseklik 1920.
Panel: `http://localhost:3001/admin/`.

- Sesin yayına gitmesi için tarayıcı kaynağında **“Sesi OBS ile kontrol et”** seçeneğini işaretleyin.
- Yayına başlarken panelde **Yeni yayın**, bitirirken **Yayını bitir**.
- Kameranız için panelden **Kamera alanı**nı açıp kamera kaynağını boş çerçevenin üstüne koyun.

## Diğer komutlar

| Komut | İş |
|---|---|
| `pnpm test` | Oyun motoru ve adaptör testleri |
| `pnpm typecheck` | Tip kontrolü |
| `pnpm assets` | 3D modelleri Blender ile yeniden üretir (`kingdoms`, `props`, `terrain` seçilebilir) |
| `pnpm tiktok:test <kullanıcı> [sn]` | Gerçek TikTok LIVE bağlantı testi |

TikTok'a bağlanmadan önce **[docs/TIKTOK.md](docs/TIKTOK.md)** dosyasını okuyun (hesap riski ve lisans).

## Yapı

```
apps/game                 3D yayın ekranı (React, Vite, Three.js, R3F)
apps/admin                Yönetim paneli
apps/server               Node.js + Socket.io oyun sunucusu
packages/game-engine      Oyun kuralları ve durum
packages/tiktok-connector TikTok adaptörü + olay simülatörü
packages/database         Kayıt (şimdilik JSON dosyası; PostgreSQL ileride)
packages/shared           Ortak tipler ve harita ölçüleri
assets/                   GLB modeller ve arazi verisi
blender/                  Üretim scriptleri (scripts) ve .blend kaynakları (models)
docs/                     Belgeler
```

Oyun kaydı `data/state.json`, günlükler `logs/server.log` dosyasındadır.
