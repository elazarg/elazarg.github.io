// The language of everything a child sees: English or Hebrew. The owl's notebook stays in English.
// The English lives where it is used, as t('Close'); this file holds the Hebrew for it.
(function (root) {
  // First match wins: a link ending in #he or #en, the button's last setting, Hebrew anywhere among
  // the browser's languages, a clock set to Israel (many browsers there speak only English), English.
  function choose({ hash = '', saved = '', languages = [], zone = '' } = {}) {
    const ours = l => l === 'he' || l === 'en';
    if (ours(hash.slice(1))) return hash.slice(1);
    if (ours(saved)) return saved;
    if (languages.some(l => /^(he|iw)\b/i.test(l))) return 'he';
    return ['Asia/Jerusalem', 'Asia/Tel_Aviv', 'Israel'].includes(zone) ? 'he' : 'en';
  }

  const HE = {
    'Two ways home': 'שתי דרכים הביתה',
    'Meadow': 'האחו', 'Carousel': 'הקרוסלה', 'Shadow windows': 'חלונות הצללים', 'Two docks': 'שני רציפים',
    'The ferry': 'המעבורת', 'Dance night': 'ליל ריקודים', 'Little trains': 'רכבות קטנות', 'Mystery gates': 'שערי המסתורין',
    'Grown-ups: hold the owl': 'למבוגרים: לחיצה ארוכה על הינשוף',
    'For grown-ups: the owl’s notebook, in English': 'למבוגרים: המחברת של הינשוף, באנגלית',
    'Game': 'משחק', 'Back to the map': 'חזרה למפה', 'Puzzles on this island': 'החידות באי הזה', 'Next puzzle': 'לחידה הבאה',
    'Puzzle {n}': 'חידה {n}', '{island}, puzzle {n}': '{island}, חידה {n}', '{island}, {k} of {n} done': '{island}, נפתרו {k} מתוך {n}',
    'Close': 'סגירה', 'Look closer: {it}': 'מבט מקרוב: {it}', 'a mystery': 'תעלומה', 'They match!': 'הם אותו דבר!', 'Take back: {it}': 'להחזיר: {it}', '{a} and {b}': '{a} וגם {b}',
    'Go': 'יוצאים לדרך', 'Faster': 'מהר יותר',
    'Sound: off': 'קול: כבוי', 'Sound: critters only': 'קול: רק החיות', 'Sound: critters and music': 'קול: החיות ומוזיקה',
  };

  // What a tile shows, in Hebrew, for screen readers. Adjectives agree with the noun: only the egg is feminine.
  const KIND = { c: 'חתול', b: 'ארנב', o: 'דוב', e: 'ביצה' }, HAT = { k: 'כתר', f: 'פרח', p: 'כובע מסיבה', '-': 'בלי כובע' };
  const COLOUR = { r: ['אדום', 'אדומה'], y: ['צהוב', 'צהובה'], b: ['כחול', 'כחולה'], g: ['ירוק', 'ירוקה'], w: ['אפור', 'אפורה'] };
  const col = c => COLOUR[c][0];
  const look = x => `${KIND[x[0]]} ${COLOUR[x[1]][x[0] === 'e' ? 1 : 0]}` + (x[2] === '-' ? '' : ` עם ${HAT[x[2]]}`);
  const GATE = {
    id: () => 'עוברים בלי להשתנות',
    paint: g => `צובעים ב${col(g.c)}`,
    swap: g => `מחליפים בין ${col(g.a)} ל${col(g.b)}`,
    cyc: g => [...g.ring].map((c, i) => `${col(c)} ל${col(g.ring[(i + 1) % 3])}`).join(', '),
    hat: g => `שמים ${HAT[g.h]}`,
    be: g => `הופכים ל${KIND[g.k]}`,
    to: g => `הופכים ל${look(g.x)}`,
    by: g => Object.entries(g.map).map(([k, q]) => `${[KIND[k], COLOUR[k] && col(k), HAT[k]][g.attr]}: ${gate(q)}`).join('; '),
    seeColour: () => 'נשאר רק הצבע', seeKind: () => 'נשארת רק החיה', seeHat: () => 'נשאר רק הכובע',
    sleep: () => 'כולם הופכים לאותה ביצה ישנונית',
    then: g => g.gs.map(gate).join(', ואז '),
    turn: () => 'הופכים את הרכבת', dropLast: () => 'מנתקים את הקרון האחרון', dropFirst: () => 'מנתקים את הקרון הראשון',
    first: g => `רק הקרון הראשון: ${gate(g.g)}`, last: g => `רק הקרון האחרון: ${gate(g.g)}`,
  };
  const gate = g => GATE[g.t](g);

  const LANG = {
    now: 'en', choose, HE,
    t(en, v = {}) { return ((LANG.now === 'he' && HE[en]) || en).replace(/\{(\w+)\}/g, (_, k) => v[k]); },
    look: x => (LANG.now === 'he' ? look(x) : root.CT.describe(x)),
    gate: g => (LANG.now === 'he' ? gate(g) : g.say),
  };
  if (typeof module !== 'undefined') { module.exports = LANG; return; }
  root.LANG = LANG;

  const KEY = 'ct-lang';
  let saved = ''; try { saved = localStorage.getItem(KEY) || ''; } catch { /* the hints will do */ }
  LANG.now = choose({ hash: location.hash, saved, languages: navigator.languages || [navigator.language || ''], zone: Intl.DateTimeFormat().resolvedOptions().timeZone });

  // The fixed words of the page: data-t is the English for an element's text, data-label for its spoken name.
  LANG.page = () => {
    document.documentElement.lang = LANG.now; document.title = LANG.t('Two ways home');
    for (const e of document.querySelectorAll('[data-t]')) { e.textContent = LANG.t(e.dataset.t); e.dir = 'auto'; }
    for (const e of document.querySelectorAll('[data-label]')) e.setAttribute('aria-label', LANG.t(e.dataset.label));
    const b = document.getElementById('lang'), other = LANG.now === 'he' ? 'en' : 'he';
    b.lang = other; b.textContent = { he: 'עברית', en: 'English' }[other];
  };
  LANG.flip = () => { LANG.now = LANG.now === 'he' ? 'en' : 'he'; try { localStorage.setItem(KEY, LANG.now); } catch { /* fine */ } LANG.page(); };
})(this);
