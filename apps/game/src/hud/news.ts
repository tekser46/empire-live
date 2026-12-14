/**
 * The announcements that tell of soldiers arriving (bought, sent to a wall, the like goal): the screen
 * shows these big. Recognised by their wording (announcer.ts) so the running server need not change;
 * `test/news.test.ts` fails if the wording drifts.
 */
const TROOP_NEWS =
  /asker takviye yolladı|altınla .+ topladı!|Beğeni hedefi tuttu|sent [\d,.]+ soldiers to|raised [\d,.]+ .+ gold!|Like goal reached/;

export const isTroopNews = (text: string): boolean => TROOP_NEWS.test(text);
