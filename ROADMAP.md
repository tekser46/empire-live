# EMPIRE LIVE – Rise of Nations · Yol Haritası

TikTok LIVE ile çalışan, gerçek zamanlı, 3D, otomatik yönetilen krallık/medeniyet strateji oyunu.
Beş kurgusal devlet: Türk Devleti, Kürdistan Krallığı, Irak Krallığı, İran İmparatorluğu, Mısır Krallığı.

## Aşama 1 — Ortam ve mimari
- Geliştirme ortamı kontrolü (Blender 5.3, Blender MCP eklentisi, Node.js, pnpm, Git, Docker, WSL) ✅
- Monorepo iskeleti (pnpm workspaces)
- PostgreSQL (Docker Compose)
- TikTok bağlantısı için küçük teknik test (`tiktok-live-connector`, adaptör katmanı)

## Aşama 2 — Blender ile 3D dünya
- Orta Doğu coğrafyasından esinlenen prosedürel arazi (dağlar, çöller, nehirler, deniz)
- Beş başlangıç kalesi, her devletin kendi mimari dili
- GLB dışa aktarımı + `.blend` kaynakları `blender/models` içinde

## Aşama 3 — Three.js sahnesi
- React Three Fiber + Drei ile harita
- İzometrik kamera, sinematik geçişler, gölgeler, gece/gündüz, bulutlar, su animasyonu

## Aşama 4 — Oyun motoru
- Kaynaklar (altın, odun, taş, demir, gıda, nüfus, teknoloji, ticaret, savunma)
- Bina inşaatı (haritada fiziksel), 7 medeniyet seviyesi, güç puanı

## Aşama 5 — TikTok olayları
- Like / Gift / Comment / Follow / Share / Join → oyun motoru
- Komutlar (!turk, !kurdistan, !irak, !iran, !misir, !insaat, !ticaret, !savunma, !ittifak, !profil, !siralamam, !yardim)
- Yeniden bağlanma, tekrar eden olay filtresi, hata kayıtları

## Aşama 6 — Rekabet
- 15 dk turnuva, 24 saat şampiyonluk, 7 gün sezon finali
- Oyuncu profilleri, liderlik tabloları, ittifaklar, dengeleme görevleri
- Hediyeler doğrudan zafer sağlamaz

## Aşama 7 — Yayın ve yönetim
- 1080x1920 OBS yayın ekranı
- Yönetim paneli, hediye → animasyon eşleştirme, animasyon kuyruğu
- Yapay zekâ anlatıcısı (çok dilli altyapı, yerel/ücretsiz TTS)
- Moderasyon filtresi

## Aşama 8 — Testler
- Performans (InstancedMesh, LOD, culling), bağlantı, veritabanı, uzun süreli çalışma testleri

## İlk prototip hedefi ✅ (2026-12-14)
Beş devlet, beş 3D kale, 3D harita, hareketli kamera, canlı güç sıralaması, TikTok olay simülatörü.

Aşama 1–6'nın temel parçaları bu prototipte çalışıyor; kalan işler `TASKS.md` içinde.
PostgreSQL bilinçli olarak sonraya bırakıldı (kayıt şu an JSON dosyasında).
