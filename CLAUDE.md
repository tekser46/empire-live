# CLAUDE.md — Proje durumu

## Proje
EMPIRE LIVE – Rise of Nations. TikTok LIVE ile entegre, gerçek zamanlı 3D medeniyet strateji oyunu.
Konum: `D:\Projeler\tiktok\empire-live` (Windows). Kullanıcıyla dil: Türkçe.

## Mevcut durum (2026-12-14)
Çalışan prototip: **10 devlet** (Türk, Kürdistan, Irak, İran, Rus, Lehistan, Alman, Fransız, İngiliz, Emevî),
Avrupa'dan İran'a uzanan 3D harita, canlı güç sıralaması, TikTok olay simülatörü, panelin ilk sürümü.
Güncel oyun kuralları: `docs/SENARYO-KALE.md`. Kurulu olanlar:
- Devlet bir kez seçilir; hediye standardı (yaklaşık 1 jeton = 25 asker = 10 puan; 3 beğeni = 1 asker)
- Rütbeler (hükümdar, 2 vezir, serasker, 5 komutan), taht devirme
- 5.000 puanda 1 garnizon, 10 garnizon 1 kale (en çok 30); her 500 jetonluk hediye izleyicinin adına garnizon
- Seviye eşikleri: 25 bin, 100 bin (savaş), 300 bin, 1 milyon, 2 milyon (fetih), 3 milyon
- Şehir adlı kaleler (225 yer, en çok 30/devlet); puanla kale başka halkın ana yurduna kurulmaz
- Savaş: kale haraca bağlanır. Fetih: bir seferde tek kale. Kuşatmada savunma, saldırı, geri çekilme (yalnız hükümdar)
- Kuşatma sonrası 1 gün koruma; yeniden kurulan beyliğe 3 gün; 3 gün desteksiz kalanın koruması kalkar
- Saray düşerse 1 gün yanar, bey çıkmazsa toprak kazananın
- Halk kendiliğinden azalmaz; yalnız haraçtaki kalenin 100 kişisi erir (5 dakikada 5), bitince kale saldırana geçer
- `teslim`: büyük devletin fethine karşı hükümdar orduyu kurtarır ya da haraca bağlanır
- Panelde yapay zekâ sesi aç/kapa, hediye tablosu, saldırı/savunma ve üstünlük tablosu (`data/settings.json`);
  devletlerin asker dökümü (`apps/admin/src/balance.tsx`)
- Kurallar sitesi `/kurallar` (`apps/server/src/rules-page.ts`): her istekte güncel tablolardan üretilir
- İşgal edilen payitaht sınıra taşınır ya da beylik olarak yeniden kurulur
- Ekran: açılışta ve her 30 saniyede "ülkeni seç" paneli, ilk üç devlet ayrıntılı sıralama
- Denizde ordular devlet renginde yelkenli kadırgalara biner (`War.tsx`; yalnız görsel, süre ve kurallar aynı)
- Savaş hesabı: birim başına saldırı/savunma (`UNITS`); sur ayaktayken savunan 2 kat, yıkılınca bire bir; 10 top = 1 gedik (5 sn), 100 gedikte sur yıkılır; ilk 6 sn iniş ve kuşatma
- Büyük taarruz: `!ordugah` ile hedefin yakınında toplanma, `saldır` ya da 60 sn sonra hücum
- Hedef kaleye öteki garnizonlardan yürüyerek takviye (savaş/ordugâhta %25, fetihte %50)
- Büyük ordu iki koldan yürür: karadan (suyu dolanarak) ve denizden (`scene/routes.ts`; yalnız görsel)
- OpenAI ile Türkçe spiker (`gpt-live-1.1`, ücretli, kullanıcı onayladı), izleyici karşılama, savaş anlatımı
- Eski kayıtlar açılışta yeni devletleri kazanır (`GameEngine.migrate`)

Her devletin kendi sarayı, sınır kalesi, piyadesi, okçusu ve süvarisi var (kullanıcı `docs/tasarim/`
çizimlerini onayladı; `blender/scripts/cultures.py`). Mızraklı, gürzlü, tüfekli, muhafız, ağır süvari, araba,
top ve ordugâh ortaktır. Saray yalnız 6. seviyeden (imparatorluk) itibaren görünür.

**Onay bekliyor (oyuna eklenmedi):** 1–5. seviye yapıları (1. seviye çadır, her seviye ayrı tasarım; kullanıcı
isteği: saray yalnız 6. seviyede). Modeller `blender/scripts/levels_east.py` / `levels_west.py`, çizimler
`docs/tasarim/6_seviyeler_dogu.png`, `7_seviyeler_bati_kuzey.png` (`python blender/scripts/levels_render.py`).

**Bilinen mantık hataları (düzeltilmedi):** `docs/KARSILASTIRMA.md` → “Mantık hataları”. En ağırı: müttefike
yardıma giden ordu dönmüyor ve o sırada gelen hediyeler de onunla müttefikte kalıyor.

Sırada: cami, kilise, savaş gemisi ve tekneler, lider devletin telifsiz müziği.

Henüz yok / doğrulanmadı:
- Gerçek bir TikTok yayınından olay akışı (kullanıcının canlı yayını gerekli, bkz. `docs/TIKTOK.md`)
- Küçük ordular düz gider (denize denk gelen kısmı kadırgayla geçer); karayı dolanan yolu yalnız büyük ordu
  arar. Sefer süresi her iki durumda düz mesafeden hesaplanır
- Yeni haritada uzak sefer, kuşatma yakın planı ve 10 devletle uzun süreli yük ekranda denenmedi
- PostgreSQL + Prisma (kayıt şu an `data/state.json`)
- Panelde: oyuncu yönetimi, moderasyon, hediye eşleştirme, model yönetimi, ekonomi ayarı, yedekten dönme
- LOD, doku atlası; uzun süreli çalışma testi; OBS içinde deneme

## Ortam
| Araç | Durum |
|---|---|
| Node.js 22, pnpm 9, Git, Python 3.12, uv | Kurulu |
| Blender 5.3 (`C:\Program Files\Blender Foundation\Blender 5.3`, PATH'te değil) | Kurulu |
| Blender MCP | Bağlantı doğrulandı (test modeli + render). Telemetri kapalı, ücretli üreteçler kapalı |
| Docker Desktop | Kurulu, servis çalışmıyordu (yalnızca PostgreSQL aşamasında gerekli) |
| OBS Studio | Kurulu değil |
| ffmpeg | Yok (şimdilik gerekmiyor) |

## Mimari kuralları
- Monorepo: pnpm workspaces. Paketler TS kaynağını doğrudan dışa aktarır; sunucu `tsx` ile çalışır.
- Oyun durumu yalnızca backend'de (`apps/server` + `packages/game-engine`). Frontend sadece görselleştirir.
- TikTok bağlantısı değiştirilebilir adaptör (`packages/tiktok-connector`). Resmi API değildir.
- Hediyeler asker ve puan verir; seviye, kale ve sıralama puandan gelir (kullanıcı kararı).
- API anahtarları yalnızca `.env` veya Windows kullanıcı ortam değişkeninde; kaynak koda yazılmaz.
- Ücretli API/servis kullanmadan önce kullanıcı onayı alınır.
- Lisanssız veya ticari kullanıma uygun olmayan model kullanılmaz (tüm modeller `blender/scripts` ile üretildi).
- Gerçek halklara yönelik düşmanlık içeren içerik yok; devletler kurgusal evrene aittir.
- Gereksiz bağımlılık eklenmez; çalışan özellikler bozulmaz; her aşama sonunda test edilir.
- Yönetim panelinin parolası yok: sunucu yalnızca `127.0.0.1` dinler. `SERVER_HOST` değiştirilirse önce
  kimlik doğrulama eklenmeli.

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
