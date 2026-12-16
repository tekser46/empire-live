/**
 * The players' rules site, served at /kurallar. Every number is read from the game's own code and from
 * the tables now in force, so the page cannot fall behind what the panel was told.
 */
import { BEYLIK_COINS, CANNONS_PER_BREACH, CASTLE_GARRISONS, GARRISON_POINTS, GOLD_PER_COIN, KINGDOM_IDS, KINGDOMS, LEVEL_POINTS, MOUNTED, SIEGE_DEPLOY_SECONDS, UNIT_KINDS, UNITS, WALL_BREACHES, countFor, goldFor, rankOf, type PriceRow, type UnitKind, type UnitStats, WAR_HOUR_MINUTES, WAR_HOUR_PURCHASE, WAR_HOUR_RECRUITS } from '@empire/shared';
import { rules as R } from '@empire/game-engine';

export function rulesPage(priceRows: PriceRow[], stats: UnitStats, pace = 1): string {
const n = (value: number) => value.toLocaleString('tr-TR', { maximumFractionDigits: 1 });
const minutes = (ms: number) => Math.round(ms / 60_000);
const days = (ms: number) => Math.round(ms / R.DAY_MS);
const percent = (share: number) => `%${Math.round(share * 100)}`;

/** a command a viewer can copy into the chat, and what it does */
const command = (text: string, what: string, also = '') =>
  `<li><button type="button" class="cmd" data-copy="${text}">${text}</button><span>${what}${also ? ` <small>${also}</small>` : ''}</span></li>`;

const table = (head: string[], rows: (string | number)[][], numeric: number[] = []) => `
<div class="scroll"><table>
<thead><tr>${head.map((h, i) => `<th${numeric.includes(i) ? ' class="num"' : ''}>${h}</th>`).join('')}</tr></thead>
<tbody>${rows.map((r) => `<tr>${r.map((c, i) => `<td${numeric.includes(i) ? ' class="num"' : ''}>${c}</td>`).join('')}</tr>`).join('')}</tbody>
</table></div>`;

const name = (kind: UnitKind) => UNITS[kind].name.toLocaleLowerCase('tr-TR');

const units = table(
  ['Birim', 'Güç', 'Saldırı', 'Savunma', 'Sur dövme'],
  UNIT_KINDS.map((kind) => [
    `${UNITS[kind].name}${MOUNTED.includes(kind) ? ' <em>atlı</em>' : ''}`,
    n(UNITS[kind].strength),
    n(stats[kind].attack),
    n(stats[kind].defence),
    kind === 'cannon' ? 'gedik açar' : n(UNITS[kind].siege),
  ]),
  [1, 2, 3, 4],
);

const times = (list: [UnitKind, number][]) => list.map(([kind, value]) => `${name(kind)} <b>×${n(value)}</b>`).join(', ');
const counters = table(
  ['Birim', 'Güçlü olduğu', 'Onu yenen'],
  UNIT_KINDS.map((kind) => {
    const own = Object.entries(stats[kind].versus) as [UnitKind, number][];
    const strong = times(own.filter(([, value]) => value > 1));
    const poor = times(own.filter(([, value]) => value < 1));
    const beaten = times(UNIT_KINDS.flatMap((other) => ((stats[other].versus[kind] ?? 1) > 1 ? [[other, stats[other].versus[kind]!] as [UnitKind, number]] : [])));
    return [UNITS[kind].name, `${strong || '<small>yok</small>'}${poor ? `<br><small>zayıf vurduğu: ${poor}</small>` : ''}`, beaten || '<small>yok</small>'];
  }),
);

const prices = table(
  ['Asker', 'Fiyat', 'Örnek komut', '100 altınla'],
  priceRows.map((row) => [
    UNITS[row.kind].name,
    `${n(row.per)} ${name(row.kind)} = ${n(row.gold)} altın`,
    `<button type="button" class="cmd" data-copy="!${row.command} ${row.per}">!${row.command} ${row.per}</button>`,
    n(countFor(100, row)),
  ]),
  [3],
);
const cavalry = priceRows.find((row) => row.kind === 'cavalry')!;

const states = table(
  ['Devlet', 'Yorum olarak yaz', 'Payitaht', 'Senin beyliğin'],
  KINGDOM_IDS.map((id) => {
    const k = KINGDOMS[id];
    return [`<i class="dot" style="background:${k.color}"></i>${k.short}`, `<button type="button" class="cmd" data-copy="${k.word}">${k.word}</button>`, k.capital, `<em>adın</em> ${k.beylik}`];
  }),
);

const unlocks: Record<number, string> = {
  1: 'Büyür; yalnız beyliklerle çadır savaşı yapar',
  3: 'Savaş açar (!savaş)',
  4: 'Fetih (!fetih)',
  5: 'Toprağı haritada boyanır; müttefik seferine katılınır',
  6: `Payitahtta saray; ${R.EMPIRE_CASTLES} kale fetheden buraya puansız çıkar`,
};

const data = {
  units: Object.fromEntries(UNIT_KINDS.map((k) => [k, { name: UNITS[k].name, ...stats[k] }])),
  wall: R.WALL_DEFENCE_BONUS,
  perBreach: CANNONS_PER_BREACH,
  breaches: WALL_BREACHES,
  volley: R.VOLLEY_SECONDS,
  levels: LEVEL_POINTS.map((points, i) => ({ level: i + 1, points, rank: rankOf(i + 1), unlock: unlocks[i + 1] ?? '' })),
  kingdoms: Object.fromEntries(KINGDOM_IDS.map((id) => [id, { short: KINGDOMS[id].short, titles: KINGDOMS[id].titles, rulers: KINGDOMS[id].rulers, stages: KINGDOMS[id].stages }])),
};

const unitOptions = (chosen: string) => UNIT_KINDS.map((k) => `<option value="${k}"${k === chosen ? ' selected' : ''}>${UNITS[k].name}</option>`).join('');

return `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Empire Live oyun kuralları</title>
<meta name="claude:search" content="Empire Live adlı canlı yayın strateji oyununun Türkçe kural kitabı. İzleyiciler için sohbet komutları, asker güçleri, asker fiyatları, savaş, kale, halk ve teslim kuralları ile gedik ve güç hesaplayıcıları içerir.">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;800&family=Source+Sans+3:ital,wght@0,400;0,600;0,700;1,400&display=swap">
<style>
/* one column of rule chapters under a sticky chapter bar; the game's own night blue and gold */
:root {
  --night: #0b1022; --panel: #141c36; --line: #2b355c; --gold: #e8bd5e; --text: #eee7d4; --muted: #a2abc8; --war: #e0675c;
  --display: 'Cinzel', 'Palatino Linotype', Georgia, serif;
  --body: 'Source Sans 3', 'Segoe UI', system-ui, sans-serif;
  color-scheme: dark;
}
* { box-sizing: border-box; }
html { scroll-behavior: smooth; scroll-padding-top: 64px; }
body { margin: 0; background: var(--night); color: var(--text); font: 17px/1.55 var(--body); }
main, header, nav ul { width: min(880px, 100%); margin: 0 auto; padding-inline: 18px; }
header { padding-block: 40px 22px; }
h1 { font: 800 clamp(30px, 8vw, 52px)/1.05 var(--display); color: var(--gold); margin: 0 0 10px; text-wrap: balance; }
h2 { font: 800 clamp(22px, 5vw, 30px)/1.2 var(--display); color: var(--gold); margin: 0 0 14px; text-wrap: balance; }
h3 { font: 600 19px/1.3 var(--display); margin: 26px 0 8px; }
p { margin: 0 0 12px; max-width: 66ch; }
nav { position: sticky; top: 0; z-index: 2; background: var(--night); border-block: 1px solid var(--line); }
nav ul { list-style: none; display: flex; gap: 6px; overflow-x: auto; padding-block: 10px; scrollbar-width: thin; scrollbar-color: var(--line) transparent; }
nav a { display: block; white-space: nowrap; color: var(--text); text-decoration: none; padding: 5px 12px; border: 1px solid var(--line); border-radius: 4px; }
nav a:hover, nav a:focus-visible { border-color: var(--gold); color: var(--gold); }
section { padding-block: 34px; border-bottom: 1px solid var(--line); }
ol.steps { padding-left: 22px; margin: 0; }
ol.steps li { margin-bottom: 8px; }
ul.plain { padding-left: 20px; margin: 0 0 12px; }
ul.plain li { margin-bottom: 6px; max-width: 66ch; }
ul.commands { list-style: none; padding: 0; margin: 0; display: grid; gap: 8px; }
ul.commands li { display: grid; grid-template-columns: minmax(150px, 210px) 1fr; gap: 12px; align-items: baseline; }
small, em { color: var(--muted); }
.cmd { font: 700 15px/1 var(--body); color: var(--night); background: var(--gold); border: 0; border-radius: 4px; padding: 8px 10px; cursor: pointer; text-align: left; justify-self: start; }
.cmd:hover { filter: brightness(1.1); }
.cmd:focus-visible, select:focus-visible, input:focus-visible { outline: 2px solid var(--text); outline-offset: 2px; }
.cmd.done { background: var(--text); }
.scroll { overflow-x: auto; margin-bottom: 14px; }
table { border-collapse: collapse; width: 100%; font-variant-numeric: tabular-nums; }
th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--line); vertical-align: top; }
th { color: var(--muted); font-weight: 600; white-space: nowrap; }
.num { text-align: right; white-space: nowrap; }
td em { font-style: normal; font-size: 14px; }
.dot { display: inline-block; width: 11px; height: 11px; border-radius: 2px; margin-right: 8px; }
.tool { background: var(--panel); border: 1px solid var(--line); border-radius: 6px; padding: 16px; margin: 14px 0; }
.row { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; margin-bottom: 10px; }
.row label { min-width: 90px; color: var(--muted); }
select, input[type=number] { font: 16px var(--body); color: var(--text); background: var(--night); border: 1px solid var(--line); border-radius: 4px; padding: 7px 9px; }
input[type=number] { width: 130px; }
input[type=range] { flex: 1; min-width: 180px; accent-color: var(--gold); }
output { display: block; font-weight: 600; }
output.win { color: var(--gold); }
output.lose { color: var(--war); }
.wall { display: grid; grid-template-columns: repeat(20, 1fr); gap: 2px; margin: 12px 0; }
.wall i { aspect-ratio: 1.4; background: #8d8676; border-radius: 1px; }
.wall i.hole { background: var(--war); opacity: .85; }
footer { width: min(880px, 100%); margin: 0 auto; padding: 24px 18px 48px; color: var(--muted); }
@media (max-width: 520px) { th, td { padding: 7px 5px; font-size: 15px; } th { white-space: normal; } ul.commands li { grid-template-columns: 1fr; gap: 3px; } .wall { grid-template-columns: repeat(10, 1fr); } }
@media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } }
</style>
</head>
<body>
<header>
  <h1 lang="en"><img src="/brand/logo.webp" alt="Empire Live" style="width:min(420px,90%);height:auto"></h1>
  <p>Canlı yayında oynanan krallık kurma oyunu. Yorum yazarak devletini seçersin, beğeniyle halkını büyütürsün, hediyeyle devletin hazinesini doldurursun; orduyu hükümdar kurar. Komutu kopyalamak için üstüne dokun.</p>
</header>
<nav aria-label="Bölümler"><ul>
  <li><a href="#katil">Katıl</a></li><li><a href="#komutlar">Komutlar</a></li><li><a href="#askerler">Askerler</a></li><li><a href="#hazine">Hazine</a></li>
  <li><a href="/sampiyonlar">Şampiyonlar</a></li><li><a href="#savas">Savaş</a></li><li><a href="#kale">Kale ve saray</a></li><li><a href="#halk">Halk</a></li><li><a href="#seviyeler">Seviyeler</a></li><li><a href="#diger">İttifak ve yarışlar</a></li>
</ul></nav>
<main>

<section id="katil">
  <h2>Oyuna katılmak</h2>
  <ol class="steps">
    <li><b>Ülkenin adını yorum yaz.</b> Devlet ayda bir kez seçilir; ay sonuna kadar değiştirilemez. Ülke yazmadan hediye gönderen en küçük devlete katılır; sonra ilk yazdığı ülke onun seçimi olur.</li>
    <li><b>Kod yazmak yasak.</b> Adında ya da yorumunda kod (betik, etiket, sorgu) yazan izleyici oyundan engellenir; beğenisi ve hediyesi sayılmaz.</li>
    <li><b>Beğen.</b> Halk olursun. ${R.LIKES_PER_SOLDIER} beğeni 1 asker ve ${R.POINTS.perLikes * pace} puan (izleyici başına dakikada en çok ${R.LIKES_PER_MINUTE_CAP} beğeni sayılır). Devletinin halkından gelen her <b>${n(R.LIKES_PER_GARRISON)} beğeni</b> ayrıca bir garnizon kurar ve ${n(R.LIKE_GARRISON_SOLDIERS)} asker getirir; ${n(R.LIKES_PER_GARRISON * CASTLE_GARRISONS)} beğeni bir kale eder ve ${R.CASTLE_GIFT.cannon} top, ${n(R.CASTLE_GIFT.cavalry)} süvari, ${n(R.CASTLE_GIFT.musketeer)} tüfekli hediye getirir.</li>
    <li><b>Yorum yaz.</b> ${R.STANDING_COMMENT_MS / 1000} saniyede bir yorumun sana ${R.STANDING.comment} nüfuz getirir.</li>
    <li><b>Beğeni hedefi.</b> Yayındaki herkesin beğenisi tek çubuğu doldurur. Dolunca asker, beğeniyi veren devlete gelir (her devlet için ${R.LIKE_GOAL_SOLDIERS} asker, beğenisinin payına göre bölünür); beğenmeyen devlete bir şey düşmez. Yeni hedef başlar.</li>
    <li><b>Hediye gönder.</b> Her jeton devletinin hazinesine ${GOLD_PER_COIN} altın ve ${R.POINTS.perCoin * pace} puan yazar. Askeri hazineden <b>hükümdar</b> alır.</li>
    <li><b>Yayını paylaş.</b> ${R.SHARE_SOLDIERS} asker ve ${R.SHARE_CANNONS} top (10 dakikada bir). Ardından ${minutes(R.SHARE_BOOST_MS)} dakika beğenilerin ${R.SHARE_BOOST} kat asker getirir. Paylaşım ayrıca ${n(R.POINTS.share * pace)} puan ve ${n(R.STANDING.share)} nüfuz yazar.</li>
    <li><b>Savaş saati.</b> Ekranda ilan edilince ${WAR_HOUR_MINUTES} dakika boyunca beğeni ve paylaşım ${WAR_HOUR_RECRUITS} kat asker getirir, altınla alınan asker ${WAR_HOUR_PURCHASE} kat gelir.</li>
    <li><b>${n(BEYLIK_COINS)} jetonluk hediye</b> (biriktirerek de olur) adına bir garnizon kurar. ${CASTLE_GARRISONS} garnizon bir kale eder; bir kaleye en çok garnizonu veren kimse kale onun adını taşır.</li>
  </ol>
  <h3>Bilmeniz gerekenler</h3>
  <ul class="plain">
    <li><b>Yaş:</b> TikTok’ta canlı yayında hediye göndermek için 18 yaşından büyük olmak gerekir.</li>
    <li><b>Para ve ödül yok:</b> oyunda para, ödül ya da çekiliş kazanılmaz; şans oyunu değildir. Hediyeler yalnız oyunun içinde etki eder.</li>
    <li><b>Kurgu:</b> devletler hayal ürünüdür; gerçek halklar ve siyasetle ilgisi yoktur. Hakaret ve nefret sözü yazanlar oyundan çıkarılabilir.</li>
    <li><b>Ekranda görünenler:</b> TikTok adınız, profil resminiz ve oyundaki katkınız yayında gösterilir.</li>
  </ul>
  <h3>Rütbeler</h3>
  <p>Divana <b>nüfuz</b> sırasıyla girilir; hediye göndermeden de girilir. 1 jeton ${R.STANDING.coin} nüfuz, 1 beğeni ${R.STANDING.like}, yorum ${R.STANDING.comment}, paylaşım ${n(R.STANDING.share)} nüfuz getirir. En nüfuzlu olan <b>hükümdar</b>, sonraki ikisi <b>vezir</b>, dördüncü <b>serasker</b>, sonraki beşi <b>komutan</b> olur. Divana girmek için en az ${R.STANDING_SEAT} nüfuz, tahtı almak için hükümdarı ${R.STANDING_MARGIN} nüfuz geçmek gerekir.</p>
  ${states}
</section>

<section id="komutlar">
  <h2>Komutlar</h2>
  <h3>Herkes</h3>
  <ul class="commands">
    ${command('türk', 'Devletini seç (her devletin kendi adı yukarıdaki tabloda)', 'ör. kürdistan, iran, ırak')}
    ${command('Ankara', 'Askerin o kaleye gitsin', 'kendi devletinin kale adı; “!kale Ankara” da olur')}
    ${command('!beylik', 'Beyliğinin durumu, kaç jeton kaldığı')}
    ${command('!fiyat', 'Hazinedeki altın ve asker fiyatları')}
    ${command('!profil', 'Rütben, seviyen, katkıların')}
    ${command('!sıralamam', 'Oyuncular arasındaki sıran')}
    ${command('!yardım', 'Kısa anlatım', '“nasıl oynanır?” yazarsan spiker anlatır')}
    ${command('!inşaat', 'Devletine bina yaptır', `${R.COMMAND_COOLDOWN_MS / 1000} saniyede bir`)}
    ${command('!ticaret', 'Kervan yola çıkar: 20 yiyecek karşılığı 40 altın')}
    ${command('!savunma', 'Surları güçlendir: 30 taş, 10 demir', 'kuşatmada divan yazarsa takviye yollar')}
    ${command('!ittifak irak', `İttifak oyu ver. İki devletten ${R.ALLIANCE_VOTES}’şer oy gelirse ${minutes(R.ALLIANCE_MS)} dakikalık ittifak kurulur`, `oylar ${minutes(R.ALLIANCE_VOTE_MS)} dakika geçerli; hükümdarın oyu 2 sayılır`)}
  </ul>
  <h3>Divan (hükümdar, vezir, serasker, komutan)</h3>
  <ul class="commands">
    ${command('savunma', 'Kuşatılan yere takviye yolla', '“savun”, “takviye” ya da “savunma Ankara” da olur; saldırı altındaki kaleden kimse çekilmez')}
    ${command('saldır', 'Sefer yoldayken kalan orduyu da yollar', 'hükümdar ve vezirler')}
  </ul>
  <h3>Hazine (yalnız hükümdar)</h3>
  <ul class="commands">
    ${command(`!${cavalry.command} 100`, `100 ${name(cavalry.kind)} al`, `${n(goldFor(100, cavalry))} altın; sayıyı sen yazarsın`)}
    ${command('!asker hepsi', 'Hazinenin yettiği kadar asker al', 'her birim için olur: !süvari hepsi')}
    ${command('!topçu 10', '10 top al')}
  </ul>
  <h3>Yalnız hükümdar</h3>
  <ul class="commands">
    ${command('!savaş irak', 'Savaş aç: en yakın düşman kalesi haraca bağlanır', '“savaş irak”, “saldır irak” da olur')}
    ${command('!fetih irak', 'Fetih harekâtı: kale topraklarına katılır', `${R.CONQUEST_LEVEL}. seviye gerekir`)}
    ${command('!ordugah irak', 'Büyük taarruz: ordu hedefin yakınında toplanır')}
    ${command('saldır', 'Ordugâhtaki orduyu surlara yürüt', `${R.CAMP_SECONDS} saniye içinde yazılmazsa kendiliğinden yürür`)}
    ${command('geri çekil', 'Orduyu eve çağır', '“!geri” de olur; müttefikte nöbet tutanlar da döner')}
    ${command('teslim', 'Senden büyük devletin fethinde orduyu kurtar', 'tek kalen kaldıysa “teslim Ankara”')}
    ${command('!destek', 'Müttefikinden yardım iste')}
    ${command('!katıl', 'Müttefikinin seferine ya da savunmasına katıl')}
  </ul>
</section>

<section id="askerler">
  <h2>Asker güçleri</h2>
  <p><b>Güç</b> askeri yok etmenin ne kadar zor olduğunu, <b>saldırı</b> kale basarken, <b>savunma</b> kale tutarken verdiği vuruşu gösterir.</p>
  ${units}
  <h3>Kim kime karşı güçlü</h3>
  <p>Çarpan, o birimin vuruşunu kat kat artırır. Yalnız karşıdaki ordunun o türden olan kısmına işler: karşınızda yarı yarıya süvari ve asker varsa, süvariye karşı ×3 vuran biriminiz ortalama ×2 vurur.</p>
  ${counters}
  <h3>Savaş nasıl hesaplanır</h3>
  <ol class="steps">
    <li><b>Saldırı gücü:</b> her birim için sayı × saldırı × üstünlük çarpanı, hepsi toplanır.</li>
    <li><b>Savunma gücü:</b> sayı × savunma × üstünlük çarpanı; sur ayaktayken toplam ${R.WALL_DEFENCE_BONUS} ile çarpılır.</li>
    <li>Gücü büyük olan taraf kazanır. İki taraf da aynı anda kayıp verir; zayıf taraf ne kadar ezikse güçlü taraf o kadar az asker yitirir.</li>
    <li>Takviye, toplar ve surun yıkılması savaş sürerken hesabı yeniden değiştirir.</li>
  </ol>
  <h3>Kim kazanır?</h3>
  <div class="tool">
    <div class="row"><label for="atk">Saldıran</label><input type="number" id="atk-n" value="2000" min="0" step="100" aria-label="Saldıran sayısı"><select id="atk">${unitOptions('soldier')}</select></div>
    <div class="row"><label for="def">Savunan</label><input type="number" id="def-n" value="1000" min="0" step="100" aria-label="Savunan sayısı"><select id="def">${unitOptions('soldier')}</select></div>
    <div class="row"><label for="walls">Surlar</label><select id="walls"><option value="up">Ayakta (savunan ${R.WALL_DEFENCE_BONUS} kat)</option><option value="down">Yıkılmış (bire bir)</option></select></div>
    <output id="verdict">Saldırı gücü, sur hesaba katılmış savunma gücünü geçerse kale düşer.</output>
    <small>Yaklaşık hesaptır: gelen takviye ve savaş sırasında surun yıkılması sonucu değiştirebilir.</small>
  </div>
</section>

<section id="hazine">
  <h2>Hazine ve asker fiyatları</h2>
  <p>Gelen hediyeler devletin hazinesine altın olarak girer. Askeri yalnız hükümdar, sohbete komut yazarak alır. Alınan asker önce kuşatılan yere, sonra seferdeki kendi ordusuna, yoksa garnizonlara gider; <b>müttefike yardıma giden orduya katılmaz</b>. <b>Universe</b> gelince evdeki ordu kendi seferindeki hücuma katılır.</p>
  ${prices}
</section>

<section id="savas">
  <h2>Savaş ve kuşatma</h2>
  <p>Devletler (${R.WAR_LEVEL}. seviye ve üstü) birbirine savaş açar. <b>Beylikler devletlerden korunur, kendi aralarında savaşır</b> (çadır savaşı): kaybeden ${minutes(R.TENT_SHIELD_MS)} dakika korunur. Sefere çıkan devlet kendi korumasını kaybeder.</p>
  ${table(
    ['Sefer', 'Yola çıkan', 'Kale düşerse'],
    [
      ['<b>Savaş</b> (!savaş)', `her garnizonun ${percent(R.RAID_SHARE)} kadarı`, 'sahibinde kalır, haraca bağlanır'],
      ['<b>Büyük taarruz</b> (!ordugah)', `${percent(R.MUSTER_SHARE)} kadarı ordugâhta toplanır`, 'savaş ya da fetih, emre göre'],
      ['<b>Fetih</b> (!fetih)', 'bütün ordu', 'saldıranın olur (bir seferde tek kale)'],
    ],
  )}
  <h3>Kuşatma nasıl işler</h3>
  <ol class="steps">
    <li>Ordu yürür; denizi kadırgayla geçer.</li>
    <li>Surlara varınca ${SIEGE_DEPLOY_SECONDS} saniye kimse vurmaz: askerler iner ve kaleyi kuşatır.</li>
    <li>Toplar ateş açar. Sur ayaktayken savunan her asker ${R.WALL_DEFENCE_BONUS} kat sayılır.</li>
    <li>Sur yıkılınca çarpışma bire bire döner.</li>
    <li>Saldıran tükenirse ya da ${R.BATTLE_MAX_SECONDS} saniyede kale düşmezse savunan kazanır.</li>
  </ol>
  <p>Sefer açılır açılmaz öteki garnizonların ${percent(R.DEFENCE_SHARE)} kadarı (fetihte ${percent(R.DEFENCE_SHARE_BIG)}) kaleye yardıma yürür.</p>
  <h3>Toplar ve gedik</h3>
  <p>Her <b>${CANNONS_PER_BREACH} top</b>, ${R.VOLLEY_SECONDS} saniyelik atışta <b>1 gedik</b> açar. <b>${WALL_BREACHES} gedikte</b> sur yıkılır. Askerler de suru döver ama tek başlarına en hızlı ${R.SIEGE_MIN_SECONDS} saniyede yıkar.</p>
  <div class="tool">
    <div class="row"><label for="guns">Top sayısı</label><input type="range" id="guns" min="0" max="2000" step="10" value="200"><b id="guns-n">200</b></div>
    <div class="wall" id="wall" aria-hidden="true">${'<i></i>'.repeat(WALL_BREACHES)}</div>
    <output id="breach">Her atışta 20 gedik: sur yaklaşık 25 saniyede yıkılır.</output>
  </div>
  <h3>Teslim</h3>
  <p>Senden <b>büyük</b> (puanı yüksek) bir devlet fetih harekâtı yaparsa hükümdar <b>teslim</b> yazabilir.</p>
  <ul class="plain">
    <li>Başka kalen varsa askerler oraya çekilir, kimse ölmez; boşalan kale saldıranın olur.</li>
    <li>Tek kalense adını yazarak onaylarsın (teslim Ankara): kale sende kalır, haraca bağlanır.</li>
    <li>Hiç kalen yoksa devlet haraçgüzar olur, saray yıkılmaz.</li>
  </ul>
</section>

<section id="kale">
  <h2>Garnizon, kale ve saray</h2>
  <ul class="plain">
    <li>Her <b>${n(GARRISON_POINTS)} puan</b> bir garnizon. ${CASTLE_GARRISONS} garnizon bir kale. <b>Kale sayısının sınırı yok:</b> boş toprak oldukça yeni kale kurulur. Beğenilerden gelen puan seviyeyi yükseltir ama garnizon saymaz: beğeniler kendi garnizonunu kurar (yukarıda).</li>
    <li><b>Ordu büyüdükçe de garnizon kurulur:</b> devletin askeri (ekrandaki ⚔ sayısı) her ${n(R.SOLDIERS_PER_GARRISON)}'e ulaştığında bir garnizon daha kurulur. Garnizon, asker ölse de geri alınmaz; bir sonrakisi için asker sayısının sonraki ${n(R.SOLDIERS_PER_GARRISON)}'e ulaşması gerekir. Garnizonlar kale, kaleler toprağı büyütür.</li>
    <li>Kale, kurulduğu tarihî şehrin adıyla anılır ve üstünde en çok garnizon veren izleyicinin adı yazar.</li>
    <li>Kazanılan her saldırı, seferi yöneten devletin hazinesine <b>${R.ATTACK_GOLD} altın</b> yazar (bir seferde bir kez; müttefike yardım yürüyüşü saldırı sayılmaz).</li>
    <li>Bir devlet <b>günde ${R.SIEGES_PER_DAY} kez</b> kuşatılabilir. İki kuşatma arasında ${minutes(R.SHIELD_MS)} dakika korunur; ${R.SIEGES_PER_DAY}. kuşatmadan sonra gece yarısına kadar kimse saldıramaz. Savunanın onda birinden küçük bir ordunun saldırısı sayılmaz. Hükümdar kuşatmayı “geri çekil” ile keserse savaş sayılmaz: kuşatılan devlet korumaya girmez, ordu eve döner ve yeniden saldırılabilir.</li>
    <li>Savaşta alınan <b>${R.EMPIRE_CASTLES} kale ya da ordugâh</b> elinde olan devlet, puanı ne olursa olsun <b>imparatorluk</b> olur (${R.CONQUEST_LEVEL}. seviyeden itibaren fetih açılır).</li>
    <li>Yenilen devlet <b>yeniden sefere çıkarsa</b> saldırmazlık biter: koruması kalkar, onu yenen de ona savaş açabilir.</li>
    <li>${days(R.ABANDON_MS)} gün hiç destek gelmeyen devlet bütün korumalarını kaybeder.</li>
  </ul>
  <h3>Haraca bağlanan kale</h3>
  <ul class="plain">
    <li>O devlete gelen her hediyenin altını ve puanından bir kale payı kazanana gider (toplamda en çok ${percent(R.TRIBUTE_CAP)}).</li>
    <li>Kalede <b>${R.CASTLE_FOLK} kişi</b> kalır; her <b>${minutes(R.CASTLE_FOLK_LOSS_MS)} dakikada ${R.CASTLE_FOLK_LOSS} kişi</b> gider. O devlete gelen beğeni ve destek kaleyi yeniden doldurur.</li>
    <li>Halk <b>sıfır olursa kale düşer</b> ve saldıran devlete geçer.</li>
    <li>Haraca bağlı her devlet (başka devletin altındaki ya da haraçtaki kalesi olan), haraç aldığı devlete <b>her ${R.TRIBUTE_SOLDIER_MS / 1000} saniyede ${R.TRIBUTE_SOLDIERS} asker</b> verir. Askerler sarayın yedeğinden, sonra kuşatılmayan kamplardan alınır; ne varsa o kadar.</li>
    <li>Devlet ${n(R.INDEPENDENCE_POINTS)} puan daha toplarsa ya da savaşı geri kazanırsa kale haraçtan kurtulur; her kalenin eşiği ayrıdır.</li>
  </ul>
  <h3>Saray düşerse</h3>
  <ul class="plain">
    <li>Kaleleri biten devletin sarayı fetihle düşerse sarayın yeri ${days(R.RUIN_MS)} gün yanar.</li>
    <li>Bu sürede ${n(BEYLIK_COINS)} jetonluk hediye veren yeni bey olur ve saray yerinde kurulur.</li>
    <li>Bey çıkmazsa toprak kazanan devletin rengine girer ve <b>kazanan o şehirde ikinci sarayını yükseltir</b>; yeni beylik sınırda boş bir yerde kurulur.</li>
    <li>Yıkılan devlet küçük hediyelerle ${n(R.REFOUND_POINTS)} puan toplayınca da yeniden kurulur.</li>
    <li>Yeni beylik ${days(R.REFOUND_SHIELD_MS)} gün dokunulmazdır.</li>
    <li>Savaşta (!savaş) kalesiz saray yenilirse devlet ${minutes(R.TRIBUTE_MS)} dakika boyunca her hediyenin ${percent(R.GIFT_TRIBUTE)} kadarını verir.</li>
  </ul>
</section>

<section id="halk">
  <h2>Halk</h2>
  <ul class="plain">
    <li>Devlet ${R.FOLK_START} kişiyle başlar. Beğeni +${R.FOLK_PER_LIKE}, katılma +${R.FOLK_JOIN}, paylaşım +${R.FOLK_SHARE}, hediye +${R.FOLK_GIFT}.</li>
    <li>Halk kendiliğinden azalmaz. Yalnız haraçtaki kalenin halkı erir; devlet ${R.FOLK_MIN} kişinin altına inmez.</li>
    <li>Halk <b>${n(R.FOLK_CIVILIANS)}</b> kişiyi geçince her yeni <b>${R.FOLK_PER_SOLDIER} kişiden 1 asker</b> yetişir.</li>
  </ul>
</section>

<section id="seviyeler">
  <h2>Puan ve seviyeler</h2>
  <p>Puanı yalnız izleyici desteği kazandırır; askerler ölse de eksilmez. Seviye puan geldiği anda atlanır.</p>
  <div class="row"><label for="kingdom">Devlet</label><select id="kingdom">${KINGDOM_IDS.map((id) => `<option value="${id}">${KINGDOMS[id].short}</option>`).join('')}</select></div>
  <div class="scroll"><table><thead><tr><th>Seviye ve puan</th><th>Unvan</th><th>Açılan güç</th></tr></thead><tbody id="levels">
  ${data.levels
    .map((l) => `<tr><td><b>${l.level}.</b> ${n(l.points)}</td><td><b data-title>${KINGDOMS.turk.titles[l.rank]}</b><br><small data-place>${KINGDOMS.turk.stages[l.level - 1]} · ${KINGDOMS.turk.rulers[l.rank]}</small></td><td>${l.unlock}</td></tr>`)
    .join('')}
  </tbody></table></div>
</section>

<section id="diger">
  <h2>İttifak ve yarışlar</h2>
  <ul class="plain">
    <li><b>Müttefik yardımı:</b> hükümdar <b>!destek</b> yazar, müttefikin hükümdarı <b>!katıl</b> ile gelir. Yardıma giden ordu tehlike geçince evine döner. Savunmaya her seviyede koşulur; saldırıya katılmak için seferi açan devletin en az sultanlık (${R.JOINT_CAMPAIGN_LEVEL}. seviye) olması gerekir.</li>
    <li><b>Toparlanma görevi:</b> geride kalan devlet için görev açılır; ${minutes(R.QUEST_MS)} dakikada ${R.QUEST_GOAL} izleyici !inşaat, !ticaret ya da !savunma yazarsa devlet ödül ve hız kazanır.</li>
    <li><b>Yarışlar:</b> her ${minutes(R.TOURNAMENT_MS)} dakikada ticaret, inşaat, kaynak ya da teknoloji yarışı. Birinci 3, ikinci 1 puan alır.</li>
    <li><b>Ay sonu:</b> her takvim ayı bir sezondur. Ay bitince devletler, kaleler, tahtlar, hazineler ve katkılar sıfırlanır; oyuncu seviyesi ve başarıları kalır. Ayın imparatoru, hükümdarları, vezirleri ve toprakları <a href="/sampiyonlar">Şampiyonlar</a> sayfasında kalır.</li>
  </ul>
</section>
</main>
<footer>Empire Live’daki devletler kurgusal bir oyun evrenine aittir. Kurallar oyunun güncel sürümünden üretilmiştir.<br>Müzik: “Old Road”, “Return of the Mummy”, “Mystery Bazaar”, “Ibn Al-Noor”, “Song of the Volga Boatmen”, “Angevin B”, “The Britons” – Kevin MacLeod (incompetech.com), <a href="https://creativecommons.org/licenses/by/4.0/" rel="noreferrer">CC BY 4.0</a>. J. S. Bach, Brandenburg Konçertosu 2 – Vince DiMartino ve Lexington Bach Choir Orchestra, <a href="https://creativecommons.org/licenses/by/3.0/" rel="noreferrer">CC BY 3.0</a>. Chopin, Askerî Polonez (Musopen, CC0) ve Sultan II. Abdülhamid marşı (eski plak, kamu malı): Wikimedia Commons.<br>Sesler: tezahürat Gregor Quendel (<a href="https://creativecommons.org/licenses/by/4.0/" rel="noreferrer">CC BY 4.0</a>); öteki müzik ve efektler RandomMind, Eldritch Grim, rubberduck, StarNinjas (CC0), OpenGameArt.org.</footer>
<script>
const DATA = ${JSON.stringify(data)};
const num = (v) => Math.round(v).toLocaleString('tr-TR');
const $ = (id) => document.getElementById(id);

document.addEventListener('click', (event) => {
  const button = event.target.closest('.cmd');
  if (!button) return;
  const select = () => getSelection().selectAllChildren(button);
  if (!navigator.clipboard) return select();
  navigator.clipboard.writeText(button.dataset.copy).then(() => {
    button.classList.add('done');
    button.textContent = 'Kopyalandı';
    setTimeout(() => { button.classList.remove('done'); button.textContent = button.dataset.copy; }, 1200);
  }, select);
});

// what one soldier of a kind deals against a single kind of enemy
const edge = (kind, foe) => DATA.units[kind].versus[foe] || 1;
const deals = (kind, stat, foe) => DATA.units[kind][stat] * edge(kind, foe);
function fight() {
  const a = $('atk').value, d = $('def').value;
  const an = Math.max(0, +$('atk-n').value || 0), dn = Math.max(0, +$('def-n').value || 0);
  const wall = $('walls').value === 'up' ? DATA.wall : 1;
  const attack = an * deals(a, 'attack', d);
  const defence = dn * deals(d, 'defence', a) * wall;
  const need = Math.floor(defence / deals(a, 'attack', d)) + 1;
  const out = $('verdict');
  const win = attack > defence;
  const note = [[a, d], [d, a]]
    .filter(([x, y]) => edge(x, y) !== 1)
    .map(([x, y]) => ' ' + DATA.units[x].name + ', ' + DATA.units[y].name.toLocaleLowerCase('tr-TR') + ' karşısında ×' + edge(x, y).toLocaleString('tr-TR', { maximumFractionDigits: 1 }) + ' vuruyor.')
    .join('');
  out.className = win ? 'win' : 'lose';
  out.textContent = (win ? 'Saldıran kazanır. ' : 'Savunan tutar. ') + 'Saldırı ' + num(attack) + ', savunma ' + num(defence) +
    '. Kırmak için en az ' + num(need) + ' ' + DATA.units[a].name.toLocaleLowerCase('tr-TR') + ' gerekir.' + note;
}
for (const id of ['atk', 'atk-n', 'def', 'def-n', 'walls']) $(id).addEventListener('input', fight);

function breach() {
  const guns = +$('guns').value;
  const gaps = Math.floor(guns / DATA.perBreach);
  $('guns-n').textContent = num(guns);
  [...$('wall').children].forEach((block, i) => block.classList.toggle('hole', i < gaps));
  $('breach').textContent = gaps
    ? 'Her atışta ' + num(gaps) + ' gedik: sur yaklaşık ' + num(Math.ceil((DATA.breaches * DATA.volley) / gaps)) + ' saniyede yıkılır.'
    : 'Gedik açmaya yetmez: en az ' + DATA.perBreach + ' top gerekir.';
}
$('guns').addEventListener('input', breach);

$('kingdom').addEventListener('change', () => {
  const k = DATA.kingdoms[$('kingdom').value];
  [...$('levels').rows].forEach((row, i) => {
    const rank = DATA.levels[i].rank;
    row.querySelector('[data-title]').textContent = k.titles[rank];
    row.querySelector('[data-place]').textContent = k.stages[i] + ' · ' + k.rulers[rank];
  });
});

fight();
breach();
</script>
</body>
</html>
`;
}
