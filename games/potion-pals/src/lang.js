// The language of everything a child sees: English or Hebrew. The field guide stays in English.
// The English lives where it is used, as word('Level {n}', { n }); this file holds the Hebrew for it.
// Signs and button names go through word() on their own, so a fixed phrase needs nothing more.
(() => {
  'use strict';
  const game = globalThis.PotionPals;

  // First match wins: a link ending in #he or #en, the button's last setting, Hebrew anywhere among
  // the browser's languages, a clock set to Israel (many browsers there speak only English), English.
  function choose({ hash = '', saved = '', languages = [], zone = '' } = {}) {
    const ours = l => l === 'he' || l === 'en';
    if (ours(hash.slice(1))) return hash.slice(1);
    if (ours(saved)) return saved;
    if (languages.some(l => /^(he|iw)\b/i.test(l))) return 'he';
    return ['Asia/Jerusalem', 'Asia/Tel_Aviv', 'Israel'].includes(zone) ? 'he' : 'en';
  }

  const count = (n, one, many) => n === 1 ? one : n + ' ' + many;
  const moves = n => count(n, 'מהלך אחד', 'מהלכים'), stars = n => count(n, 'כוכב אחד', 'כוכבים');
  const HE = {
    'Potion Pals': 'חברי השיקויים',
    'Match the pals on the stump to their wish. Order matters. Tap a tool or use the number keys. Hold a tool to preview its effect. H gives a hint, U undoes a move, L opens the level map, W opens the wishes on a Firefly Trail, and the question mark opens the picture guide.':
      'החברים שעל הגזע צריכים להיראות כמו במשאלה. גם הסדר חשוב. הקישו על כלי או השתמשו במקשי המספרים. החזיקו כלי כדי לראות מה הוא עושה. H נותן רמז, U חוזר אחורה, L פותח את מפת השלבים, W פותח את המשאלות בשביל הגחליליות, וסימן השאלה פותח את המדריך בתמונות.',

    // The board
    'Level {n}': 'שלב {n}', 'Bonus': 'בונוס', 'Trail': 'שביל', 'Undo': 'אחורה', 'Hint': 'רמז', 'Next': 'הבא', 'Map': 'מפה', 'Same': 'אותו דבר',
    'Tap a potion!': 'הקישו על שיקוי!', 'Paint the rider!': 'צבעו את הראשון!', 'Tap the mushroom!': 'הקישו על הפטרייה!', 'Swap coats!': 'החליפו צבעים!',
    'Paint and fly!': 'צובעים ועפים!', 'Light all three!': 'הדליקו את שלושתן!', 'Try undo': 'נסו אחורה',
    'Moves {n} / {par}': 'מהלכים {n} / {par}', '{n} move': v => moves(v.n), '{n} moves': v => moves(v.n),
    'Perfect!': 'מושלם!', 'Hooray!': 'הידד!',
    'Forest clear!': 'סיימתם את היער!', 'All 40 wishes!': 'כל 40 המשאלות!', '120 stars!': '120 כוכבים!', 'All 5 trails!': 'כל 5 השבילים!', 'Trail complete!': 'השביל מואר!',
    '{title}. Choose a level': '{title}. לבחור שלב', 'Choose a level': 'לבחור שלב', 'Mute sounds': 'להשתיק', 'Turn sounds on': 'להפעיל צלילים', 'How to play': 'איך משחקים',
    'Pet the {pal}': 'ללטף: {pal}', 'Pet the {pal} on the mushroom': 'ללטף: {pal}, על הפטרייה',
    'Wish for {pals}. Show a hint': 'המשאלה: {pals}. לקבל רמז', 'Wish for {pals}. See all three wishes': 'המשאלה: {pals}. לראות את שלוש המשאלות',
    'Play again': 'לשחק שוב', 'Play the Firefly Trail in {wood}': 'לצאת לשביל הגחליליות, {wood}', 'Level map': 'מפת השלבים', 'Next wish': 'למשאלה הבאה',
    'Watch your recipe and try it on other pals': 'לצפות במתכון שלכם ולנסות אותו על חברים אחרים',

    // The tools
    'Blue': 'כחול', 'Pink': 'ורוד', 'Gold': 'זהב', 'Cat': 'חתול', 'Bunny': 'ארנב', 'Bear': 'דוב',
    'Paint the first pal blue': 'צובעים את החבר הראשון בכחול', 'Paint the first pal pink': 'צובעים את החבר הראשון בוורוד', 'Paint the first pal gold': 'צובעים את החבר הראשון בזהב',
    'Turn the first pal into a cat': 'החבר הראשון נעשה חתול', 'Turn the first pal into a bunny': 'החבר הראשון נעשה ארנב', 'Turn the first pal into a bear': 'החבר הראשון נעשה דוב',
    'Twins': 'תאומים', 'The mirror makes a twin of the first pal': 'המראה עושה תאום לחבר הראשון',
    'Turn': 'לסוף', 'Bounce the first pal to the end of the line': 'החבר הראשון קופץ לסוף השורה',
    'Fly away': 'עף הביתה', 'The first pal rides the balloon home': 'החבר הראשון עף הביתה בבלון',
    'Paint and fly': 'צובע ועף', 'The first pal paints the second with its colour, then flies home': 'החבר הראשון צובע את השני בצבע שלו ועף הביתה',
    'Trade': 'החלפה', 'Swap the colours of the first two pals. Both stay': 'שני החברים הראשונים מחליפים צבעים. שניהם נשארים',
    'Rainbow': 'קשת', 'All pals change colour. Blue to pink, pink to gold, gold to blue': 'כולם מחליפים צבע. כחול לוורוד, ורוד לזהב, זהב לכחול',
    'Berry': 'פטל', 'All blue pals turn pink and all pink pals turn blue': 'הכחולים נעשים ורודים והוורודים נעשים כחולים',
    'Sunset': 'שקיעה', 'Turn every pink pal gold': 'כל הוורודים נעשים זהובים',
    'Forest': 'יער', 'All cats become bunnies, bunnies become bears, bears become cats': 'חתולים נעשים ארנבים, ארנבים נעשים דובים, דובים נעשים חתולים',
    '{tip}. Unavailable now': '{tip}. עכשיו אי אפשר', '{tip}. Find this tool': '{tip}. למצוא את הכלי',

    // The map, the sticker book and the trail
    'Sunny Glade': 'קרחת השמש', 'Blossom Brook': 'נחל הפריחה', 'Honey Hollow': 'עמק הדבש', 'Twilight Grove': 'חורשת הדמדומים', 'Starfall Wood': 'יער הכוכבים',
    'Level {n}, {s} stars': v => `שלב ${v.n}, ${stars(v.s)}`, 'Previous forest': 'ליער הקודם', 'Next forest': 'ליער הבא', 'Back to the game': 'חזרה למשחק',
    'Play a new bonus wish': 'לשחק משאלת בונוס חדשה', 'Firefly Trail. Light three wishes in any order. {s} stars': v => `שביל הגחליליות. מדליקים שלוש משאלות בכל סדר. ${stars(v.s)}`,
    'New stickers!': 'מדבקות חדשות!', 'Sticker book, {n} of 9 pals': 'אלבום מדבקות, {n} מתוך 9 חברים',
    'Sticker book': 'אלבום מדבקות', 'All 9 pals!': 'כל 9 החברים!', '{n} / 9 pals': '{n} / 9 חברים', 'Close the sticker book': 'לסגור את האלבום',
    'Pet your {pal}': 'ללטף: {pal}', 'Play level {n} to collect the {pal}': 'לשחק בשלב {n} ולקבל מדבקה: {pal}',
    'Firefly Trail': 'שביל הגחליליות', 'Light all three in any order': 'הדליקו את שלושתן, בכל סדר', 'Already lit. {pals}': 'כבר דולקת. {pals}', 'Choose {pals}': 'לבחור: {pals}', 'Back to the trail': 'חזרה לשביל',

    // The picture guide and the recipe
    'Match the wish!': 'הגשימו את המשאלה!', 'Tap the cloud to pick a wish': 'הקישו על הענן כדי לבחור משאלה', 'Start on the mushroom': 'מתחילים על הפטרייה', 'Hold a tool to see what it does': 'החזיקו כלי כדי לראות מה הוא עושה',
    '{n} move for': v => 'ב' + moves(v.n), '{n} moves for': 'ב־{n} מהלכים', 'Play': 'קדימה', 'Close the guide': 'לסגור את המדריך',
    'Your recipe': 'המתכון שלכם', 'Tap a pal to change the start!': 'הקישו על חבר כדי להחליף אותו!', 'Change starting pal {n}, {pal}': 'להחליף את חבר {n}, {pal}', 'Restore the starting pals': 'להחזיר את החברים מההתחלה',
    'Step {n}. {name}': 'צעד {n}. {name}', 'Previous step': 'לצעד הקודם', 'Next step': 'לצעד הבא', 'Pause': 'הפסקה', 'Pause the recipe': 'לעצור את המתכון', 'Play the recipe': 'להפעיל את המתכון', 'Back to your stars': 'חזרה לכוכבים',

    // Spoken only
    'Levels': 'שלבים', 'Picture guide': 'מדריך בתמונות', 'Firefly wishes': 'משאלות הגחליליות',
    'Firefly Trail in {wood}': 'שביל הגחליליות, {wood}', '{wood}. Choose a level.': '{wood}. בחרו שלב.', '{level}. Light all three in any order. Choose a wish.': '{level}. הדליקו את שלושתן בכל סדר. בחרו משאלה.',
    'Sticker book. {n} of 9 pals. Pick a missing pal to play for its sticker.': 'אלבום מדבקות. {n} מתוך 9 חברים. בחרו חבר חסר ושחקו כדי לקבל את המדבקה שלו.',
    'Match the wish. Choose a tool to find it on the counter.': 'הגשימו את המשאלה. בחרו כלי כדי למצוא אותו על הדלפק.', 'Start': 'התחלה',
    'Recipe with {start}. Step {n} of {all}. {name}. Now {output}. Tap a starting pal to change it.': 'מתכון עם {start}. צעד {n} מתוך {all}. {name}. עכשיו {output}. הקישו על חבר מההתחלה כדי להחליף אותו.',
    '{level} complete! You earned {s} star.': v => `${v.level}: הצלחתם! קיבלתם ${stars(v.s)}.`, '{level} complete! You earned {s} stars.': v => `${v.level}: הצלחתם! קיבלתם ${stars(v.s)}.`,
    'New stickers include {pals}.': 'מדבקות חדשות: {pals}.', '{n} of 3 lit. Tap the cloud to choose a wish.': '{n} מתוך 3 דולקות. הקישו על הענן כדי לבחור משאלה.',
    'Your pals are {row}. Wish for {goal}.': 'החברים שלכם: {row}. המשאלה: {goal}.', 'Aim for {par}.': 'נסו להצליח ב־{par}.', 'Aim for {par}. Use Undo to get a pal back.': 'נסו להצליח ב־{par}. לחצו אחורה כדי להחזיר חבר.',
    'Try {tool}.': 'נסו: {tool}.', 'Makes {row}.': 'יוצא: {row}.', 'Already like that. Try another tool.': 'זה כבר ככה. נסו כלי אחר.',
  };

  const word = (en, v = {}) => {
    const he = game.lang === 'he' && HE[en];
    return typeof he === 'function' ? he(v) : (he || en).replace(/\{(\w+)\}/g, (_, k) => v[k]);
  };
  const colours = { b: 'כחול', p: 'ורוד', g: 'זהוב' }, animals = { c: 'חתול', r: 'ארנב', b: 'דוב' }, english = game.describe;
  const describe = row => game.lang === 'he' ? row.map(p => animals[p[1]] + ' ' + colours[p[0]]).join(', ') : english(row);

  const KEY = 'ct-lang'; // shared with the other games at the same address
  let saved = '';
  try { saved = localStorage.getItem(KEY) || ''; } catch { /* The hints will do. */ }
  const { location, navigator } = globalThis;
  const hints = typeof document === 'undefined' ? {} : { hash: location?.hash, saved,
    languages: navigator?.languages, zone: Intl.DateTimeFormat().resolvedOptions().timeZone };
  Object.assign(game, { HE, choose, word, describe, lang: choose(hints), switchLanguage() {
    game.lang = game.lang === 'he' ? 'en' : 'he';
    try { localStorage.setItem(KEY, game.lang); } catch { /* Play on without it. */ }
  } });
})();
