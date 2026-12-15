/**
 * The AI host of the broadcast. It reads the game's big news aloud, welcomes new viewers, explains the
 * game when someone asks and, when things are quiet, comments on the standings with a language model
 * (ChatGPT, or Ollama on this computer). It only talks: the rules stay in the engine, and no
 * viewer-written text is ever given to the model.
 */
import { KINGDOMS, kingdomTitle, stageName, type Calls, type Fx, type Snapshot } from '@empire/shared';
import { speakable } from './speech';
import type { Voice } from './voice';

export interface HostOptions {
  snapshot(): Snapshot;
  publish(text: string, audio: string | undefined, comment: boolean): void;
  voice: Voice;
  /** the owner speaks for themself: news is only written on screen and no model is asked */
  muted?(): boolean;
  log(level: 'info' | 'warn', message: string): void;
  /** none: the host only reads the news */
  writer?: Writer;
  /** is anyone watching? nothing is spoken, or paid for, to an empty room */
  audience(): boolean;
  /** how often the model may be told to ask for likes, follows and gifts */
  calls?(): Calls;
}

/** when the panel says rarely, this long passes between two remarks that ask viewers for something */
export const CALL_GAP_MS = 10 * 60_000;

export interface Writer {
  name: string;
  write(system: string, prompt: string): Promise<string>;
}

/** A model running on this computer, free of charge. */
export function ollamaWriter(url: string, model: string): Writer {
  return {
    name: `${model} (bu bilgisayarda, ücretsiz)`,
    async write(system, prompt) {
      const response = await fetch(`${url}/api/generate`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ model, system, prompt, stream: false, keep_alive: '10m', options: { temperature: 0.9, num_predict: 90 } }),
        signal: AbortSignal.timeout(60_000),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return String(((await response.json()) as { response?: string }).response ?? '');
    },
  };
}

interface Line {
  text: string;
  priority: number;
  at: number;
  comment: boolean;
  /** how long it is still worth saying */
  ttl: number;
}

const QUIET_MS = 45_000;
const STALE_MS = 40_000;
/** the same sentence is not said again within this time; war news may return sooner */
const REPEAT_MS = 15 * 60_000;
const REPEAT_NEWS_MS = 3 * 60_000;
const REMEMBERED = 8;

const SYSTEM = `Sen "Empire Live" strateji oyununu TikTok'ta canlı yayınlayan, izleyicisiyle sohbet eden bir Türk yayıncısısın. Yazdığın söz hemen sesli söylenecek.
Kurallar:
- TikTok yayıncısı gibi konuş: samimi, hızlı, günlük konuşma dili ("arkadaşlar", "hadi bakalım", "vay vay", "kim alacak bunu" gibi). Haber spikeri ya da resmî dil yok; argo ve küfür yok.
- En fazla iki kısa cümle, toplam 25 kelimeyi geçme. Yalnız Türkçe yaz; Türkçe karakterleri doğru kullan.
- Yalnız sana verilen oyun durumunu anlat; sayı, isim, olay uydurma.
- Daha önce söylediklerini tekrar etme: her seferinde başka kelimelerle ve başka bir cümle kalıbıyla başla.
- Bu kurgusal bir oyundur: gerçek dünya, siyaset, halklar hakkında yorum yapma; hakaret etme.
- Yalnız söyleyeceğin cümleyi yaz.`;

/** what is added to the rules above, by what the panel allows */
const ASKING = `
- Sık sık izleyiciye soru sor ki yorum yazsın.
- Yorum yazmaya, beğeniye, takibe ve paylaşıma içten bir dille davet edebilirsin. Baskı yapma, yalvarma, karşılığında söz verme, hediye isteme.`;
const NOT_ASKING = `
- İzleyiciden hiçbir şey isteme: yorum, beğeni, takip, paylaşım ya da hediye deme; soru sorup cevap bekleme. Yalnız olan biteni anlat.`;
/** remarks that are a question to the viewer: left out when nothing may be asked */
const QUESTIONS = /sor|yorum/;

/** what the host talks about of its own accord: the game itself */
const TOPICS = [
  'Sıralamayı bir maç spikeri gibi özetle.',
  'Liderle ikinci arasındaki yarışı heyecanlandır.',
  'Hükümdarı olan bir devletin halkını savaşa hazırlık için yüreklendir.',
  'İzleyiciye hangi tarafı tuttuğunu sor.',
  'Kalenin sur arkasında iki kat savunduğunu, her on topun bir gedik açtığını, yüz gedikte surların yıkıldığını anlat.',
  'Kendinden büyük bir devlet fethe gelirse hükümdarın "teslim" yazarak ordusunu kurtarabileceğini anlat.',
  'Sarayı düşen devletin bir gün içinde yeni bey çıkarmazsa toprağını yitireceğini anlat.',
  'Süvarinin askeri, mızraklının süvariyi, tüfeklinin ikisini birden ezdiğini eğlenceli biçimde anlat.',
  'Öndeki devletin bir sonraki unvanını merakla anlat.',
  'Hükümdarın hazinedeki altınla komut yazarak asker aldığını hatırlat: örneğin “süvari yüz”.',
  'Tarih anlatır gibi, destansı tek bir cümleyle meydanı tasvir et.',
  'İzleyiciye merak uyandıran bir soru sor: sence bu ayı hangi devlet kazanır, yorumlara yazsın.',
];

/** remarks that ask viewers for something; TikTok penalises a stream that keeps on asking */
const CALLING = [
  'En gerideki devletin halkını yardıma çağır.',
  'Boş bir tahtı haber ver; ilk destek veren oturacak.',
  'Beğeninin asker, her hediyenin hazineye altın demek olduğunu eğlenceli bir benzetmeyle söyle.',
  'Beğeninin halkı büyüttüğünü, savaşta yenilen kalenin halkı biterse elden gittiğini, paylaşımın orduya bir top kattığını anlat.',
  'Beş yüz jetonluk hediyenin izleyici adına bir garnizon kurduğunu, on garnizonun bir kale olduğunu anlat.',
  'Yayını yeni izleyenleri, savaşları kaçırmamak için takibe samimi bir dille davet et.',
  'Beğenenlere teşekkür et ve her beğeninin halkı büyüttüğünü neşeyle söyle.',
  'Arkadaşını da çağırmak isteyene yayını paylaşmayı hatırlat: paylaşım orduya bir top katar.',
];

const GREETINGS = [
  (who: string) => `Vay, hoş geldiniz ${who}! Hadi bakalım, hangi ülkedensiniz? Yorumlara yazın, safınızı belli edin!`,
  (who: string) => `${who}, hoş geldiniz! Türk, Kürdistan, Irak, İran, Rus, Lehistan, Alman, Fransız, İngiliz, Arap... Hangisi sizin?`,
  (who: string) => `Kimler gelmiş kimler: ${who}! Ülkenizi yorumlara yazın, meydan sizi bekliyor!`,
  (who: string) => `Selam ${who}! Sizce taht kimin olacak? Yorumlara yazın bakalım!`,
];

const THANKS = [
  (who: string) => `Takip için teşekkürler ${who}! Aramıza hoş geldiniz.`,
  (who: string) => `${who}, takip geldi, sağ olun! Savaşları artık kaçırmazsınız.`,
  (who: string) => `Eyvallah ${who}, takibiniz için çok teşekkürler!`,
];

const QUIET_GREETING = (who: string) => `Hoş geldiniz ${who}! Meydana buyurun.`;
const QUIET_GOODBYE = (who: string) => `Bu gecelik bu kadar! Bu yayının kahramanları: ${who}. Hepinize teşekkürler, iyi geceler!`;
const QUIET_EXPLANATION = (who: string) =>
  `${who}, kısaca: ülkeni seç, devletinin halkı ol. Hükümdar hazineden asker alır, savaş açar. Kale düşüren toprak kazanır, beş toprak imparatorluk eder.`;

const GOODBYES = [
  (who: string) => `Bu gecelik bu kadar! Bu yayının kahramanları: ${who}. Hepinize teşekkürler, takip edin, bir sonraki savaşta görüşelim!`,
  (who: string) => `Meydan sizindi! Özellikle ${who}, sağ olun var olun. Takipte kalın, yine bekleriz!`,
];

const EXPLANATIONS = [
  (who: string) =>
    `${who}, hemen anlatıyorum, çok kolay! Ülkeni yorumlara yaz. Beğen, halk ol. Gönderdiğin hediye devletinin hazinesine altın olur. Beş yüz jetonluk hediye adına bir garnizon kurar, on garnizon bir kale eder. Beğeni, yorum, paylaşım ve hediye nüfuz kazandırır; en nüfuzlu olan hükümdar olur, askeri de o alır.`,
  (who: string) =>
    `${who}, bak şimdi: on ülkeden birini yazıyorsun. Üç beğeni bir asker, her hediye de hazineye altın. En cömert destekçi tahta oturuyor ve o altınla ordu kuruyor. Bu kadar!`,
  (who: string) =>
    `${who}, önce ülkeni seç. Sonra beğen. Hükümdar hazineden asker alır: ünlem, asker türü ve sayı yazar. Savaş için savaş yazıp hedef ülkenin adını söyler. Büyük taarruz mu? Önce ordugâh, ordu toplanınca saldır!`,
];

/** Letters of the game's languages and everyday punctuation: anything else is a model gone astray. */
const SPEAKABLE = /^[A-Za-zÇĞİÖŞÜçğıöşüÂâÎîÛûÊê\s.,;:!?’'"()…\-]+$/;

const words = (text: string) => new Set(text.toLocaleLowerCase('tr-TR').match(/\p{L}{3,}/gu) ?? []);

/** Do two remarks say mostly the same thing? */
export function alike(a: string, b: string): boolean {
  const x = words(a);
  const y = words(b);
  const shared = [...x].filter((w) => y.has(w)).length;
  return shared / Math.max(1, x.size + y.size - shared) > 0.45;
}

export function startHost(options: HostOptions) {
  const queue: Line[] = [];
  const said = new Map<string, number>();
  const remarks: string[] = [];
  let busyUntil = 0;
  let speaking = false;
  let lastSpoke = Date.now();
  let thinking = false;
  let topic = Math.floor(Math.random() * TOPICS.length);
  let call = Math.floor(Math.random() * CALLING.length);
  let remarked = 0;
  let calledAt = Date.now();
  let greeted = 0;
  let explained = 0;
  let thanked = 0;
  let modelDown = false;

  const add = (text: string, priority: number, comment: boolean, repeat = priority >= 3 ? REPEAT_NEWS_MS : REPEAT_MS, ttl = STALE_MS) => {
    const clean = text.replace(/[^\p{L}\p{N}\p{P}\s]/gu, '').trim();
    const key = clean.toLocaleLowerCase('tr-TR').replace(/[\d.]+/g, '#');
    const now = Date.now();
    if (now - (said.get(key) ?? -REPEAT_MS) < repeat) return;
    said.set(key, now);
    if (said.size > 200) said.delete(said.keys().next().value!);
    queue.push({ text: clean, priority, at: now, comment, ttl });
    queue.sort((a, b) => b.priority - a.priority || a.at - b.at);
    queue.length = Math.min(queue.length, 6);
  };

  async function speak(): Promise<void> {
    const now = Date.now();
    // old small talk is dropped; big news waits its turn
    for (let i = queue.length - 1; i >= 0; i--) if (queue[i].priority < 3 && now - queue[i].at > queue[i].ttl) queue.splice(i, 1);
    if (speaking || now < busyUntil || !queue.length) return;
    speaking = true;
    const line = queue.shift()!;
    try {
      const spoken = options.muted?.() ? undefined : await options.voice.render(speakable(line.text));
      options.publish(line.text, spoken?.url, line.comment);
      // wait until it has been said before the next line
      busyUntil = Date.now() + 1200 + (spoken?.seconds ? spoken.seconds * 1000 : line.text.length * 75);
      lastSpoke = busyUntil;
    } finally {
      speaking = false;
    }
  }

  function situation(): string {
    const s = options.snapshot();
    const ranked = [...s.kingdoms].sort((a, b) => b.power - a.power);
    const states = ranked.map((k, i) => {
      const notes = [stageName(k.id, k.level), k.king ? 'hükümdarı var' : 'tahtı boş'];
      if (k.overlord) notes.push(`${KINGDOMS[k.overlord].short} devletine bağlı`);
      return `${i + 1}. sırada ${kingdomTitle(k.id, k.level)} (${notes.join(', ')})`;
    });
    const wars = s.wars.map((w) => {
      const name = (id: typeof w.attacker) => kingdomTitle(id, s.kingdoms.find((k) => k.id === id)!.level);
      const doing = w.phase === 'muster' ? 'ordugâhta toplanıyor' : w.phase === 'march' ? 'yürüyor' : 'kuşatmada';
      return w.attacker === w.target ? `${name(w.attacker)} ordusu yardımdan evine dönüyor` : `${name(w.attacker)} ordusu ${doing}; hedef ${name(w.target)}`;
    });
    return [...states, ...(wars.length ? wars : ['Şu an savaş yok'])].join('\n');
  }

  /** What to talk about next, and whether it asks viewers for something. */
  function nextTopic(): { task: string; asks: boolean } {
    const mode = options.calls?.() ?? 'normal';
    remarked++;
    const due = mode === 'normal' ? remarked % 3 === 0 : mode === 'rare' && Date.now() - calledAt >= CALL_GAP_MS;
    const topics = mode === 'off' ? TOPICS.filter((t) => !QUESTIONS.test(t)) : TOPICS;
    if (!due) return { task: topics[topic++ % topics.length]!, asks: false };
    calledAt = Date.now();
    return { task: CALLING[call++ % CALLING.length]!, asks: true };
  }

  async function improvise(writer: Writer): Promise<void> {
    thinking = true;
    try {
      const before = remarks.length ? `\n\nDaha önce söylediklerin (bunları ve kalıplarını tekrarlama):\n- ${remarks.join('\n- ')}` : '';
      const { task, asks } = nextTopic();
      const quietly = asks ? '' : ' Bu sözde beğeni, takip, paylaşım ya da hediye isteme.';
      const rules = SYSTEM + (options.calls?.() === 'off' ? NOT_ASKING : ASKING);
      const answer = await writer.write(rules, `Oyun durumu:\n${situation()}${before}\n\nGörev: ${task}${quietly}`);
      const text = answer.replace(/^["“\s]+|["”\s]+$/g, '').replace(/\s+/g, ' ');
      modelDown = false;
      if (text.length > 12 && text.length < 240 && SPEAKABLE.test(text) && !remarks.some((r) => alike(r, text))) {
        remarks.push(text);
        if (remarks.length > REMEMBERED) remarks.shift();
        add(text, 0, true);
      }
    } catch (error) {
      if (!modelDown) options.log('warn', `Yapay zekâ modeli yanıt vermiyor (${(error as Error).message}); sunucu yalnız haberleri okuyor.`);
      modelDown = true;
    } finally {
      thinking = false;
      lastSpoke = Math.max(lastSpoke, Date.now());
    }
  }

  setInterval(() => {
    if (!options.audience()) {
      queue.length = 0;
      return;
    }
    void speak().catch((error) => options.log('warn', (error as Error).message));
    const quiet = Date.now() - lastSpoke > (modelDown ? QUIET_MS * 4 : QUIET_MS);
    if (options.writer && !options.muted?.() && !thinking && !queue.length && quiet) void improvise(options.writer);
  }, 1000);

  if (options.writer) options.log('info', `Yapay zekâ sunucu: ${options.writer.name}`);

  return {
    /** Somebody else has the microphone for this long. */
    hold(ms: number): void {
      busyUntil = Math.max(busyUntil, Date.now() + ms);
      lastSpoke = Math.max(lastSpoke, busyUntil);
    },
    /** Feed it every effect the game emits. */
    hear(fx: Fx): void {
      // what is happening at the walls is worth saying only while it is happening
      if (fx.kind === 'announce' && fx.live) add(fx.text, 2, false, 60_000, 12_000);
      else if (fx.kind === 'announce' && !fx.minor) add(fx.text, /SAVAŞ|FETİH|TAHT|fethe|haraç|yıkt/i.test(fx.text) ? 3 : 1, false);
      if (fx.kind === 'greet') {
        const others = fx.count - fx.names.length;
        const who = others > 0 ? `${fx.names.join(', ')} ve ${others} kişi` : fx.names.join(' ve ');
        add((options.calls?.() === 'off' ? QUIET_GREETING : GREETINGS[greeted++ % GREETINGS.length]!)(who || 'yeni izleyiciler'), 2, true);
      }
      if (fx.kind === 'thanks') {
        const others = fx.count - fx.names.length;
        const who = others > 0 ? `${fx.names.join(', ')} ve ${others} kişi` : fx.names.join(' ve ');
        add(THANKS[thanked++ % THANKS.length](who || 'yeni takipçiler'), 2, true);
      }
      if (fx.kind === 'finale') add((options.calls?.() === 'off' ? QUIET_GOODBYE : GOODBYES[fx.ts % GOODBYES.length]!)(fx.names.join(', ') || 'bu akşam burada olan herkes'), 4, true);
      if (fx.kind === 'help') add((options.calls?.() === 'off' ? QUIET_EXPLANATION : EXPLANATIONS[explained++ % EXPLANATIONS.length]!)(fx.user.nickname), 4, true);
    },
  };
}
