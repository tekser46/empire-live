/** Narrator lines. Turkish and English ship now; ku, ar, fa and de fall back to Turkish. */
import { dative, fortName, genitive, type TournamentType } from '@empire/shared';

export type Language = 'tr' | 'en' | 'ku' | 'ar' | 'fa' | 'de';

type Lines = {
  built: (k: string, what: string) => string;
  levelUp: (k: string, level: string) => string;
  tournamentStart: (title: string) => string;
  tournamentWin: (k: string, title: string) => string;
  daily: (k: string) => string;
  season: (k: string) => string;
  banned: () => string;
  /** the goal is full: the soldiers went to the states whose viewers gave the likes */
  likeGoal: (likes: number, given: { k: string; soldiers: number }[]) => string;
  /** a won attack paid its state's treasury */
  attackPrize: (k: string, gold: number) => string;
  /** a state's army grew to another multiple of 5,000 and raised garrisons */
  soldierGarrison: (k: string, garrisons: number, soldiers: number) => string;
  /** a state's likes raised garrisons and brought soldiers */
  likeGarrison: (k: string, garrisons: number, soldiers: number) => string;
  /** ten garrisons from likes (a castle's worth) bring guns and men */
  castleGift: (k: string, cannons: number, cavalry: number, riflemen: number) => string;
  warHourSoon: () => string;
  warHourStart: (minutes: number, recruits: number, bought: number) => string;
  warHourEnd: () => string;
  alliance: (a: string, b: string) => string;
  quest: (k: string) => string;
  questDone: (k: string) => string;
  leader: (k: string) => string;
  joined: (name: string, k: string) => string;
  opening: () => string;
  howTo: () => string;
  vacant: (k: string) => string;
  rising: (k: string) => string;
  sheltered: () => string;
  war: (a: string, b: string) => string;
  /** a war between principalities */
  tentWar: (a: string, b: string) => string;
  /** an army that finds the walls already stormed goes home */
  turnedBack: (a: string, b: string) => string;
  secondPalace: (k: string, city: string) => string;
  bought: (rank: string, name: string, count: number, unit: string, gold: number) => string;
  charge: (a: string, b: string) => string;
  battle: (a: string, b: string) => string;
  conquest: (a: string, b: string) => string;
  camp: (a: string, b: string) => string;
  odds: (attack: number, defence: number) => string;
  breached: (a: string) => string;
  assembled: (a: string) => string;
  assault: (a: string, goal: string) => string;
  marshal: (k: string, goal: string) => string;
  campBroken: (a: string) => string;
  tribute: (a: string, b: string) => string;
  annexed: (a: string, b: string) => string;
  seatMoved: (a: string) => string;
  reborn: (a: string) => string;
  seatReturned: (a: string) => string;
  fallen: (city: string) => string;
  burning: (k: string, winner: string) => string;
  landsLost: (k: string, winner: string) => string;
  restored: (k: string) => string;
  refounded: (k: string) => string;
  emptying: (k: string, code: string, garrisons: number) => string;
  emptied: (a: string, b: string, code: string, garrisons: number) => string;
  conscripted: (k: string) => string;
  tributeEnds: (k: string, overlord: string) => string;
  forsaken: (k: string) => string;
  following: (k: string, count: number) => string;
  arrivedAtWalls: (k: string, defending: boolean) => string;
  /** how a siege is going, in turns */
  crumbling: ((k: string, place: string) => string)[];
  faltering: ((k: string, place: string) => string)[];
  din: ((place: string) => string)[];
  beylik: (name: string, k: string) => string;
  garrison: (name: string, k: string) => string;
  beylikLost: (beylik: string, winner: string) => string;
  independence: (k: string) => string;
  help: (k: string, ally: string) => string;
  joinedWar: (ally: string, k: string, relief: boolean) => string;
  relieved: (ally: string, k: string, count: number) => string;
  captured: (a: string, b: string, code: string, garrisons: number) => string;
  held: (defender: string, attacker: string) => string;
  castle: (k: string, n: number) => string;
  castles: (k: string, count: number, total: number) => string;
  giftTribute: (name: string, k: string, overlord: string, percent: number) => string;
  levied: (a: string, b: string, code: string, garrisons: number) => string;
  levyEnds: (k: string, collector: string) => string;
  retreated: (k: string, name: string) => string;
  /** a garrison given up without a fight, and the last castle saved by paying for it */
  withdrew: (b: string, a: string, code: string, refuge: string, garrisons: number) => string;
  yielded: (b: string, a: string, code: string, garrisons: number) => string;
  king: (name: string, k: string, title: string) => string;
  rank: (before: string, after: string) => string;
  coup: (name: string, k: string, title: string, old: string) => string;
  arrived: (rank: string, name: string, k: string) => string;
  reinforced: (rank: string, name: string, code: string, count: number, garrisons: number) => string;
  rallied: (rank: string, name: string, recalled: boolean) => string;
  worldConqueror: (k: string) => string;
};

/** A figure the way it is said aloud: "650 bin", "1,2 milyon". */
const about = (n: number, locale: string, thousand: string, million: string) =>
  n >= 1_000_000
    ? `${(n / 1_000_000).toLocaleString(locale, { maximumFractionDigits: 1 })} ${million}`
    : n >= 10_000
      ? `${Math.round(n / 1000)} ${thousand}`
      : n.toLocaleString(locale);

const tr: Lines = {
  built: (k, what) => `${k} yeni bir ${what} kurdu!`,
  levelUp: (k, level) => `${k} yükseliyor: artık ${level} seviyesinde!`,
  tournamentStart: (title) => `Yeni turnuva başladı: ${title}!`,
  tournamentWin: (k, title) => `${k} ${title} yarışını kazandı!`,
  daily: (k) => `${k} günün şampiyonu oldu!`,
  season: (k) => `${k} ayın büyük şampiyonu! Yeni ay başladı: ülkeni yeniden seç.`,
  banned: () => '⛔ Yayında kod yazan bir izleyici oyundan engellendi.',
  likeGoal: (likes, given) =>
    `❤️ Beğeni hedefi tuttu: ${likes.toLocaleString('tr-TR')} beğeni! ${
      given.length === 1
        ? `${given[0]!.k} ${given[0]!.soldiers.toLocaleString('tr-TR')} asker aldı.`
        : given.length
          ? `Beğeniyi verenlere payına göre asker: ${given.map((g) => `${g.k} ${g.soldiers.toLocaleString('tr-TR')}`).join(' · ')}.`
          : 'Sıradaki hedefe!'
    }`,
  attackPrize: (k, gold) => `🪙 ${genitive(k)} hazinesine saldırı ödülü: ${gold} altın.`,
  soldierGarrison: (k, garrisons, soldiers) =>
    `⛺ ${genitive(k)} ordusu ${soldiers.toLocaleString('tr-TR')} askere ulaştı: ${garrisons > 1 ? `${garrisons} yeni garnizon` : 'yeni garnizon'} kuruldu.`,
  likeGarrison: (k, garrisons, soldiers) =>
    `❤️ ${genitive(k)} halkının beğenisi ${garrisons > 1 ? `${garrisons} garnizon` : 'bir garnizon'} kurdu: ${soldiers.toLocaleString('tr-TR')} asker geldi!`,
  castleGift: (k, cannons, cavalry, riflemen) =>
    `🏰 ${k} kale hediyesi: ${cannons} top, ${cavalry.toLocaleString('tr-TR')} süvari, ${riflemen.toLocaleString('tr-TR')} tüfekli!`,
  alliance: (a, b) => `${a} ile ${b} ittifak kurdu!`,
  quest: (k) => `${k} için toparlanma görevi açıldı!`,
  questDone: (k) => `${k} görevi tamamladı, üretim hızlandı!`,
  leader: (k) => `${k} güç sıralamasında zirveye yükseldi!`,
  joined: (name, k) => `${name}, ${k} saflarına katıldı!`,
  opening: () => 'On küçük beylik var. Birini seç, büyüt, imparatorluk yap!',
  howTo: () => 'Ülkeni yaz, beğen ve halk ol, gül at ve asker ol. Beş yüz jetonluk hediye adına bir garnizon kurar, on garnizon bir kale olur!',
  vacant: (k) => `${k} tahtı boş! İlk destek veren hükümdar olur.`,
  rising: (k) => `${k} yükselmeye çok yakın! Beğen ve paylaş.`,
  sheltered: () => 'Beylikler devletlerden korunur, kendi aralarında savaşabilir!',
  war: (a, b) => `SAVAŞ! ${a}, ${dative(b)} savaş başlattı!`,
  tentWar: (a, b) => `ÇADIR SAVAŞI! ${a}, ${genitive(b)} üzerine yürüyor!`,
  turnedBack: (a, b) => `${genitive(a)} ordusu geri döndü: ${b} koruma altında.`,
  secondPalace: (k, city) => `${k}, ${city} şehrinde ikinci sarayını yükseltti!`,
  warHourSoon: () => '⏳ Savaş saatine bir dakika! Ordunuzu hazırlayın.',
  warHourStart: (minutes, recruits, bought) => `⚔ SAVAŞ SAATİ! ${minutes} dakika boyunca beğeni ve paylaşım ${recruits} kat, alınan asker ${bought} kat.`,
  warHourEnd: () => 'Savaş saati bitti. Meydanda kalanlara selam olsun!',
  bought: (rank, name, count, unit, gold) => `${rank} ${name} ${gold.toLocaleString('tr-TR')} altınla ${count.toLocaleString('tr-TR')} ${unit} topladı!`,
  charge: (a, b) => `${a} son hücuma kalktı: hedef ${b}!`,
  battle: (a, b) => `${a} ile ${b} surların önünde çarpışıyor!`,
  conquest: (a, b) => `FETİH HAREKÂTI! ${a}, ${genitive(b)} bir kalesini topraklarına katmak için yürüyor!`,
  camp: (a, b) => `${a}, ${b} sınırında ordugâh kuruyor: büyük taarruz hazırlığı!`,
  breached: (a) => `Surlar yıkıldı! ${genitive(a)} askerleri içeri giriyor: artık bire bir çarpışma!`,
  odds: (attack, defence) => `Saldırı gücü ${about(attack, 'tr-TR', 'bin', 'milyon')}, surlarla savunma ${about(defence, 'tr-TR', 'bin', 'milyon')}.`,
  assembled: (a) => `${genitive(a)} ordusu ordugâhta toplandı! Hükümdar “saldır” yazsın, yoksa birazdan hücum başlayacak.`,
  assault: (a, goal) => `BÜYÜK TAARRUZ! ${a} ordugâhtan çıktı, hedef ${goal}!`,
  marshal: (k, goal) => `${k} boş durmuyor: ${goal} askerler yola çıktı!`,
  campBroken: (a) => `${genitive(a)} ordugâhı dağıldı, ordu evine dönüyor.`,
  tribute: (a, b) => `${b} yenildi: artık ${a} devletine haraç veriyor!`,
  annexed: (a, b) => `${a}, ${b} ülkesini fethedip topraklarına kattı!`,
  seatMoved: (a) => `${a} eski payitahtını kaybetti, sarayını kendi sınırına taşıdı!`,
  reborn: (a) => `${a} sınırda bir beylik olarak yeniden kuruluyor!`,
  seatReturned: (a) => `${a} eski payitahtına geri döndü!`,
  fallen: (city) => `Payitaht ${city} düştü!`,
  burning: (k, winner) => `${genitive(k)} sarayı yanıyor! Bir gün içinde yeni bir bey çıkmazsa toprak tamamen ${genitive(winner)} olacak.`,
  landsLost: (k, winner) => `${k} içinden bey çıkmadı: toprağı artık tamamen ${genitive(winner)}.`,
  restored: (k) => `Yeni bey çıktı! ${k} yanan sarayını yeniden kuruyor ve üç gün dokunulmaz.`,
  refounded: (k) => `${k} sınır boyunda beyliğini yeniden kurdu ve üç gün dokunulmaz.`,
  emptying: (k, code, g) => `${genitive(k)} ${fortName(code, g)} boşalıyor! Halkı tükenirse elden gidecek.`,
  emptied: (a, b, code, g) => `${genitive(b)} ${fortName(code, g)} halksız kaldı ve düştü: artık ${genitive(a)}!`,
  conscripted: (k) => `${genitive(k)} halkı beş bini aştı: artık her üç yeni kişiden biri asker!`,
  tributeEnds: (k, overlord) => `${k}, ${overlord} devletine haraç borcunu bitirdi!`,
  forsaken: (k) => `${k} üç gündür destek görmüyor: koruması kalktı, fethedilebilir!`,
  following: (k, count) => `${k} takviye yolladı: ${count} asker daha yolda!`,
  arrivedAtWalls: (k, defending) => (defending ? `${genitive(k)} takviyesi surlara yetişti, savunma güçlendi!` : `${genitive(k)} yeni kolları cepheye ulaştı, saldırı şiddetleniyor!`),
  crumbling: [
    (k, place) => `${k} çok ağır kayıp verdi, sanırım ${place} düşecek! Hükümdar ya da vezir savunma yazsın!`,
    (k, place) => `${genitive(k)} safları dağılıyor, ${place} elden gidiyor! Savunma yazın, destek gönderin!`,
    (k, place) => `Surlar sarsılıyor! ${k} dayanamıyor, ${place} düşmek üzere!`,
  ],
  faltering: [
    (k, place) => `${k} surların önünde çok asker kaybetti, ${place} dayanacak gibi! Saldıranlar takviye istiyor!`,
    (k, place) => `${genitive(k)} saldırısı kırılıyor! Destek yetişmezse ${place} kurtulacak!`,
    (k, place) => `${k} geri püskürtülüyor, ${place} direniyor! Saldır yazın, yedekleri yollayın!`,
  ],
  din: [
    (place) => `Topçular vuruyor, gülleler ${place} surlarında patlıyor!`,
    (place) => `Kılıç sesleri savaş alanını inletiyor, ${place} önünde kıyasıya boğuşma var!`,
    (place) => `Okçular göğü oklarla kararttı, iki taraf da geri adım atmıyor!`,
    (place) => `Süvariler kanatlardan yükleniyor, ${place} önünde toz bulutu yükseliyor!`,
    (place) => `Davullar çalıyor, mızraklar çarpışıyor: ${place} için ölüm kalım savaşı!`,
    (place) => `Merdivenler surlara dayandı, ${place} burçlarında göğüs göğüse çarpışma!`,
  ],
  beylik: (name, k) => `${name} adına ${k} topraklarında bir kale yükseldi: beylik kuruldu!`,
  garrison: (name, k) => `${name}, ${k} topraklarında kendi adına bir garnizon kurdu!`,
  beylikLost: (beylik, winner) => `${beylik} düştü: toprağı artık ${genitive(winner)}!`,
  independence: (k) => `${k} bağımsızlığını ilan etti!`,
  help: (k, ally) => `${k}, müttefiki ${ally} devletinden yardım istiyor!`,
  joinedWar: (ally, k, relief) => `${ally}, ${k} devletinin ${relief ? 'imdadına koşuyor' : 'seferine katılıyor'}!`,
  relieved: (ally, k, count) => `${ally} yetişti: ${k} surlarında ${count} asker daha!`,
  captured: (a, b, code, g) => `${a}, ${b} devletinin ${fortName(code, g, 'acc')} topraklarına kattı!`,
  held: (defender, attacker) => `${defender}, ${attacker} saldırısını püskürttü!`,
  castle: (k, n) => `${genitive(k)} ${n}. kalesi yükseliyor!`,
  castles: (k, count, total) => `${genitive(k)} ${count} yeni kalesi yükseliyor, toplam ${total} kale!`,
  giftTribute: (name, k, overlord, percent) => `${name} hediyesinin yüzde ${percent} kadarı haraç olarak ${overlord} devletine gitti (${k}).`,
  levied: (a, b, code, g) => `${a}, ${genitive(b)} ${fortName(code, g, 'acc')} haraca bağladı: artık hediyelerden vergi alacak!`,
  levyEnds: (k, collector) => `${k}, ${dative(collector)} haraç vermeyi kesti!`,
  retreated: (k, name) => `Geri çekilme emri! ${name}, ${genitive(k)} ordusunu geri çağırdı.`,
  withdrew: (b, a, code, refuge, g) => `Teslim! ${genitive(b)} askerleri ${refuge} yönüne çekildi: ${fortName(code, g)} artık ${genitive(a)}.`,
  yielded: (b, a, code, g) => `Teslim! ${b}, ${fortName(code, g, 'acc')} kurtarmak için ${a} devletine haraç vermeyi kabul etti.`,
  king: (name, k, title) => `${genitive(k)} yeni hükümdarı: ${title} ${name}!`,
  rank: (before, after) => `${before} yükseldi: artık ${after}!`,
  coup: (name, k, title, old) => `TAHT DEVRİLDİ! ${genitive(k)} yeni hükümdarı: ${title} ${name}. ${old} artık vezir.`,
  arrived: (rank, name, k) => `${rank} ${name}, ${k} divanına geldi!`,
  reinforced: (rank, name, code, count, g) => `${rank} ${name}, ${fortName(code, g, 'dat')} ${count} asker takviye yolladı!`,
  rallied: (rank, name, recalled) => `${rank} ${name} savunmayı topladı: surlar onarıldı${recalled ? ', ordu geri çağrıldı' : ''}!`,
  worldConqueror: (k) => `${k} tüm diyarı fethetti!`,
};

const en: Lines = {
  built: (k, what) => `${k} raised a new ${what}!`,
  levelUp: (k, level) => `${k} has advanced to ${level}!`,
  tournamentStart: (title) => `A new tournament begins: ${title}!`,
  tournamentWin: (k, title) => `${k} won the ${title} race!`,
  daily: (k) => `${k} is champion of the day!`,
  season: (k) => `${k} is champion of the month! A new month begins: choose your country again.`,
  banned: () => '⛔ A viewer who typed code has been banned from the game.',
  likeGoal: (likes, given) =>
    `❤️ Like goal reached: ${likes.toLocaleString('en-US')} likes! ${
      given.length === 1
        ? `${given[0]!.k} receives ${given[0]!.soldiers.toLocaleString('en-US')} soldiers.`
        : given.length
          ? `Soldiers to the states that gave the likes, by share: ${given.map((g) => `${g.k} ${g.soldiers.toLocaleString('en-US')}`).join(' · ')}.`
          : 'On to the next one!'
    }`,
  attackPrize: (k, gold) => `🪙 Attack prize for the treasury of ${k}: ${gold} gold.`,
  soldierGarrison: (k, garrisons, soldiers) =>
    `⛺ The army of ${k} reached ${soldiers.toLocaleString('en-US')} soldiers: ${garrisons > 1 ? `${garrisons} new garrisons` : 'a new garrison'} stand.`,
  likeGarrison: (k, garrisons, soldiers) =>
    `❤️ The likes of ${k} raised ${garrisons > 1 ? `${garrisons} garrisons` : 'a garrison'}: ${soldiers.toLocaleString('en-US')} soldiers arrive!`,
  castleGift: (k, cannons, cavalry, riflemen) =>
    `🏰 Castle gift for ${k}: ${cannons} cannons, ${cavalry.toLocaleString('en-US')} cavalry, ${riflemen.toLocaleString('en-US')} riflemen!`,
  alliance: (a, b) => `${a} and ${b} formed an alliance!`,
  quest: (k) => `A recovery quest opened for ${k}!`,
  questDone: (k) => `${k} completed the quest, production is up!`,
  leader: (k) => `${k} takes the lead!`,
  joined: (name, k) => `${name} joined ${k}!`,
  opening: () => 'Ten small principalities. Pick one, grow it, make it an empire!',
  howTo: () => 'Name your state, tap like to join it, send a rose to enlist. The most generous one rules!',
  vacant: (k) => `The throne of ${k} is empty! The first supporter takes it.`,
  rising: (k) => `${k} is about to rise! Like and share.`,
  sheltered: () => 'Principalities are safe from states, but may fight each other!',
  war: (a, b) => `WAR! ${a} marches on ${b}!`,
  tentWar: (a, b) => `TENT WAR! ${a} marches on ${b}!`,
  turnedBack: (a, b) => `The army of ${a} turns back: ${b} is under protection.`,
  secondPalace: (k, city) => `${k} has raised a second palace at ${city}!`,
  warHourSoon: () => '⏳ One minute to the war hour!',
  warHourStart: (minutes, recruits, bought) => `⚔ WAR HOUR! For ${minutes} minutes likes and shares bring ${recruits} times the soldiers, bought ones ${bought} times.`,
  warHourEnd: () => 'The war hour is over.',
  bought: (rank, name, count, unit, gold) => `${rank} ${name} raised ${count} ${unit} for ${gold} gold!`,
  charge: (a, b) => `${a} launches an all-out charge at ${b}!`,
  battle: (a, b) => `${a} and ${b} clash at the walls!`,
  conquest: (a, b) => `CONQUEST! ${a} marches to annex ${b}!`,
  camp: (a, b) => `${a} raises a war camp on the border of ${b}!`,
  breached: (a) => `The walls are down! ${a} pours in: now it is man for man!`,
  odds: (attack, defence) => `Attack ${about(attack, 'en-US', 'thousand', 'million')}, defence behind the walls ${about(defence, 'en-US', 'thousand', 'million')}.`,
  assembled: (a) => `The army of ${a} is assembled at its camp!`,
  assault: (a, goal) => `${a} storms out of its camp towards ${goal}!`,
  marshal: (k, goal) => `${k} sends troops to ${goal}!`,
  campBroken: (a) => `The camp of ${a} breaks up.`,
  tribute: (a, b) => `${b} is beaten and now pays tribute to ${a}!`,
  annexed: (a, b) => `${a} has conquered and annexed ${b}!`,
  seatMoved: (a) => `${a} has lost its old capital and moved its palace to its own border!`,
  reborn: (a) => `${a} rises again as a small principality on the border!`,
  seatReturned: (a) => `${a} is back in its old capital!`,
  fallen: (city) => `The capital ${city} has fallen!`,
  burning: (k, winner) => `The palace of ${k} is burning! Without a new bey within a day, the land is ${winner}'s.`,
  landsLost: (k, winner) => `No bey came forward for ${k}: the land is ${winner}'s now.`,
  restored: (k) => `A new bey! ${k} rebuilds its burning palace and is untouchable for three days.`,
  refounded: (k) => `${k} has founded its beylik again on the frontier, untouchable for three days.`,
  emptying: (k, code) => `Castle ${code} of ${k} is emptying! Without likes it will be lost.`,
  emptied: (a, b, code) => `Castle ${code} of ${b} has no people left: it now belongs to ${a}!`,
  conscripted: (k) => `${k} has more than five thousand people: every third newcomer now takes up arms!`,
  tributeEnds: (k, overlord) => `${k} has paid off its tribute to ${overlord}!`,
  forsaken: (k) => `${k} has had no support for three days: it has lost its protection!`,
  following: (k, count) => `${k} sends ${count} more soldiers to the front!`,
  arrivedAtWalls: (k, defending) => (defending ? `${k}'s reinforcements have reached the walls!` : `${k}'s fresh columns have joined the assault!`),
  crumbling: [(k, place) => `${k} is taking terrible losses: ${place} looks about to fall!`],
  faltering: [(k, place) => `${k}'s assault is breaking: ${place} may well hold!`],
  din: [(place) => `Cannons roar and swords clash before ${place}!`],
  beylik: (name, k) => `${name} has founded a principality in ${k}!`,
  garrison: (name, k) => `${name} has raised a garrison in ${k}!`,
  beylikLost: (beylik, winner) => `${beylik} has fallen to ${winner}!`,
  independence: (k) => `${k} has declared its independence!`,
  help: (k, ally) => `${k} calls its ally ${ally} to arms!`,
  joinedWar: (ally, k, relief) => `${ally} ${relief ? 'rushes to the rescue of' : 'joins the campaign of'} ${k}!`,
  relieved: (ally, k, count) => `${ally} arrived: ${count} more soldiers on the walls of ${k}!`,
  captured: (a, b, code) => `${a} took castle ${code} of ${b}!`,
  held: (defender, attacker) => `${defender} repelled ${attacker}!`,
  castle: (k, n) => `Castle ${n} of ${k} is rising!`,
  castles: (k, count, total) => `${count} new castles rise for ${k}, ${total} in all!`,
  giftTribute: (name, k, overlord, percent) => `${percent}% of ${name}'s gift went to ${overlord} as tribute (${k}).`,
  levied: (a, b, code) => `${a} has put castle ${code} of ${b} under tribute!`,
  levyEnds: (k, collector) => `${k} has stopped paying tribute to ${collector}!`,
  retreated: (k, name) => `${name} has ordered the army of ${k} to retreat!`,
  withdrew: (b, a, code, refuge) => `${b} gave up ${code}: the garrison fell back to ${refuge} and the walls are ${a}'s.`,
  yielded: (b, a, code) => `${b} has agreed to pay ${a} tribute to keep ${code}.`,
  king: (name, k, title) => `${k}: ${name} is the new ${title}!`,
  rank: (before, after) => `${before} is now ${after}!`,
  coup: (name, k, title, old) => `COUP! ${name} seized the throne of ${k} as the new ${title}. ${old} is now vizier.`,
  arrived: (rank, name, k) => `${rank} ${name} has arrived at the court of ${k}!`,
  reinforced: (rank, name, code, count) => `${rank} ${name} sent ${count} soldiers to ${code}!`,
  rallied: (rank, name, recalled) => `${rank} ${name} rallied the defence: walls repaired${recalled ? ', army recalled' : ''}!`,
  worldConqueror: (k) => `${k} has conquered the whole realm!`,
};

const LINES: Record<Language, Lines> = { tr, en, ku: tr, ar: tr, fa: tr, de: tr };

export const TOURNAMENT_TITLES: Record<TournamentType, string> = {
  trade: 'Ticaret Yarışı',
  construction: 'İnşaat Yarışı',
  gathering: 'Kaynak Toplama',
  technology: 'Teknoloji Yarışı',
};

export const lines = (lang: Language = 'tr'): Lines => LINES[lang];
