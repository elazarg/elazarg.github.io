// The language of everything a child sees: English or Hebrew. The notebook stays in English.
// The English lives where it is used, as word('Toy Box'); this file holds the Hebrew for it.
(function (root) {
  'use strict';
  // First match wins: a link ending in #he or #en, the button's last setting, Hebrew anywhere among
  // the browser's languages, a clock set to Israel (many browsers there speak only English), English.
  function choose({ hash = '', saved = '', languages = [], zone = '' } = {}) {
    const ours = l => l === 'he' || l === 'en';
    if (ours(hash.slice(1))) return hash.slice(1);
    if (ours(saved)) return saved;
    if (languages.some(l => /^(he|iw)\b/i.test(l))) return 'he';
    return ['Asia/Jerusalem', 'Asia/Tel_Aviv', 'Israel'].includes(zone) ? 'he' : 'en';
  }

  const stars = n => (n === 1 ? 'כוכב אחד' : `${n} כוכבים`), hearts = n => (n === 0 ? 'לא נשארו לבבות' : n === 1 ? 'נשאר לב אחד' : `נשארו ${n} לבבות`);
  const HE = {
    'Tumblekins': 'גלגולונים',
    // the cupboard
    'Toy cupboard': 'ארון הצעצועים',
    'Slide Hill': 'גבעת המגלשות', 'Twisty Bridges': 'גשרים מתפתלים', 'Copy Mushrooms': 'פטריות התאומים', 'Best Friends': 'חברים טובים',
    'Magic Hoops': 'חישוקי קסם', 'Tinkle Tunes': 'מנגינות פעמונים', 'Topsy-Turvy': 'הפוך על הפוך', 'Hat Shop': 'חנות הכובעים',
    'Bubble Garden': 'גן הבועות', 'Round and Round': 'סביב סביב', 'Seesaw Square': 'כיכר הנדנדות', 'Up and Away': 'עפים למעלה',
    'Copycat Boxes': 'קופסאות חקייניות', 'Behind the Curtain': 'מאחורי הווילון',
    'Surprise!': 'הפתעה!', 'Starfall': 'גשם כוכבים', 'Toy Box': 'ארגז הצעצועים', 'Grown-ups: hold': 'למבוגרים: להחזיק',
    '{k} of {n} done': 'נפתרו {k} מתוך {n}',
    // the signs on the puzzles
    'Tap the bunny!': 'הקישו על הארנב!',
    'Drag the slide onto the board': 'גררו את המגלשה אל הלוח',
    'Tap a slide to turn it round': 'הקישו על מגלשה כדי להפוך אותה',
    'The mushroom makes a twin': 'הפטרייה עושה תאומים',
    'The pond is happy with anyone': 'בבריכה כולם מוזמנים',
    'Friends share a basket. Strangers don’t!': 'חברים יושבים באותו סל. זרים לא!',
    'Jump through the hoop!': 'קפצו דרך החישוק!',
    'The bunny gate lets bunnies go one way': 'שער הארנבים שולח את הארנבים לצד אחד',
    'Play the tune at the top': 'נגנו את המנגינה שלמעלה',
    'The seesaw tips every time': 'הנדנדה נוטה כל פעם לצד אחר',
    'Now the toy turns over. Everyone must get back!': 'עכשיו הצעצוע מתהפך. כולם צריכים לחזור!',
    'The wheel goes bunny, chick, koala, bunny': 'הגלגל מחליף: ארנב, אפרוח, קואלה, ארנב',
    'This gate looks only at hats': 'השער הזה מסתכל רק על כובעים',
    'Pop!': 'פוף!',
    'In at one swirl, out at the other': 'נכנסים במערבולת אחת, יוצאים מהשנייה',
    'Round and round until it’s a koala': 'סיבוב ועוד סיבוב, עד שיוצאת קואלה',
    'Balloons go up!': 'בלונים עפים למעלה!',
    'Put it in one box. Look at the other!': 'שימו בקופסה אחת. הסתכלו על השנייה!',
    'Press go and peek. Then build the same!': 'תנו להם ליפול והציצו. אחר כך בנו אותו דבר!',
    'Tap a flower to change who sits there': 'הקישו על פרח כדי להחליף את מי שיושב עליו',
    // playing
    'The board. Drag toys from the tray onto it.': 'הלוח. גררו אליו צעצועים מהמגש.',
    'Back to the cupboard': 'חזרה לארון', 'Puzzles on this shelf': 'החידות במדף הזה', 'Show me a hint': 'רמז', 'Sound on or off': 'קול: להפעיל או לכבות',
    'For grown-ups: hold for the notebook, in English': 'למבוגרים: לחיצה ארוכה פותחת את המחברת, באנגלית',
    'The tune to play': 'המנגינה שצריך לנגן', 'Take all my toys off': 'להוריד את כל הצעצועים שלי', 'Go!': 'קדימה!', 'Next puzzle': 'לחידה הבאה',
    'Puzzle {n}': 'חידה {n}', 'Puzzle {n}, done': 'חידה {n}, נפתרה', '{shelf}, puzzle {n}. {sign}': '{shelf}, חידה {n}. {sign}',
    'Surprises solved: {n}': 'הפתעות שנפתרו: {n}',
    'Not yet. Try again!': 'עוד לא. נסו שוב!', 'Hooray! Everybody is home.': 'הידד! כולם בבית.',
    'This game draws in 3D, and this browser has that switched off. Please try another browser.': 'המשחק מצויר בתלת־ממד, ובדפדפן הזה האפשרות כבויה. נסו דפדפן אחר.',
    // Starfall
    'Start in another zone': 'להתחיל מאזור אחר', 'Start in zone {n}': 'להתחיל מאזור {n}', 'Zone {n}.': 'אזור {n}.',
    'Swipe under the animal to lay a slide.': 'החליקו מתחת לחיה כדי להניח מגלשה.', 'Tap a slide to turn it round.': 'הקישו על מגלשה כדי להפוך אותה.',
    'A bridge! Two friends trade places.': 'גשר! שני חברים מחליפים מקומות.', 'A hoop! Jump through it and change.': 'חישוק! קופצים דרכו ומשתנים.',
    'A mushroom! One goes in, two come out.': 'פטרייה! אחד נכנס, שניים יוצאים.', 'A wheel! Bunny, chick, koala, and round again.': 'גלגל! ארנב, אפרוח, קואלה, ושוב מהתחלה.',
    'A gate! It sends one animal its own way.': 'שער! הוא שולח חיה אחת לדרך משלה.', 'Hats! Look at the pictures closely.': 'כובעים! הסתכלו טוב על התמונות.',
    'Cactus pops bubbles. The star blows them.': 'הקקטוס מפוצץ בועות. הכוכב מנפח אותן.', 'Swirls! In at one, out at the other.': 'מערבולות! נכנסים באחת, יוצאים מהשנייה.',
    'Mixed toys! Faster and faster.': 'צעצועים מעורבבים! מהר, ועוד יותר מהר.', 'Missed one.': 'פספסנו אחד.',
    '{n} stars, {h} hearts left': v => `${stars(v.n)}, ${hearts(v.h)}`,
    '{n} stars!': v => `${stars(v.n)}!`, '{n} stars. Your best yet!': v => `${stars(v.n)}. שיא חדש!`, '{n} stars. Your best is {best}.': v => `${stars(v.n)}. השיא שלכם: ${v.best}.`,
  };

  const LANG = {
    now: 'en', choose, HE,
    word(en, v = {}) { const q = LANG.now === 'he' && HE[en]; return typeof q === 'function' ? q(v) : (q || en).replace(/\{(\w+)\}/g, (_, k) => v[k]); },
  };
  if (typeof module !== 'undefined') { module.exports = LANG; return; }
  root.LANG = LANG;

  const KEY = 'ct-lang';
  let saved = ''; try { saved = localStorage.getItem(KEY) || ''; } catch (e) { /* the hints will do */ }
  LANG.now = choose({ hash: location.hash, saved, languages: navigator.languages || [navigator.language || ''], zone: Intl.DateTimeFormat().resolvedOptions().timeZone });

  // The fixed words of the page: data-t is the English for an element's text, data-label for its spoken name.
  LANG.page = () => {
    document.documentElement.lang = LANG.now; document.title = LANG.word('Tumblekins');
    for (const e of document.querySelectorAll('[data-t]')) e.textContent = LANG.word(e.dataset.t);
    for (const e of document.querySelectorAll('[data-label]')) e.setAttribute('aria-label', LANG.word(e.dataset.label));
    const b = document.getElementById('lang'), other = LANG.now === 'he' ? 'en' : 'he';
    b.lang = other; b.textContent = { he: 'עברית', en: 'English' }[other];
  };
  LANG.flip = () => { LANG.now = LANG.now === 'he' ? 'en' : 'he'; try { localStorage.setItem(KEY, LANG.now); } catch (e) { /* fine */ } LANG.page(); };
  LANG.page();
})(this);
