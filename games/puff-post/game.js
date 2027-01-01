"use strict";
(() => {
  var __defProp = Object.defineProperty;
  var __defNormalProp = (obj, key3, value) => key3 in obj ? __defProp(obj, key3, { enumerable: true, configurable: true, writable: true, value }) : obj[key3] = value;
  var __publicField = (obj, key3, value) => __defNormalProp(obj, typeof key3 !== "symbol" ? key3 + "" : key3, value);

  // src/lang.ts
  function choose(hints) {
    const { hash = "", saved, languages = [], zone = "" } = hints;
    for (const s of [hash.slice(1), saved]) if (s === "he" || s === "en") return s;
    if (languages.some((l) => /^(he|iw)\b/i.test(l))) return "he";
    return ["Asia/Jerusalem", "Asia/Tel_Aviv", "Israel"].includes(zone) ? "he" : "en";
  }
  var key = "ct-lang";
  function detect() {
    if (typeof document === "undefined") return "en";
    let saved = null;
    try {
      saved = localStorage.getItem(key);
    } catch {
    }
    return choose({
      hash: location.hash,
      saved,
      languages: navigator.languages ?? [navigator.language],
      zone: Intl.DateTimeFormat().resolvedOptions().timeZone
    });
  }
  var now = detect();
  var lang = () => now;
  function switchLang() {
    now = now === "he" ? "en" : "he";
    try {
      localStorage.setItem(key, now);
    } catch {
    }
  }
  function inEnglish(draw) {
    const before = now;
    now = "en";
    try {
      draw();
    } finally {
      now = before;
    }
  }
  function word(english, values = {}) {
    const entry = now === "he" ? HE[english] : void 0;
    const text = (typeof entry === "function" ? entry(values) : entry ?? english).replace(/\{(\w+)\}/g, (_, name) => String(values[name]));
    if (entry === void 0) return text;
    return (/^[א-ת]/.test(text) ? "" : "‏") + text + (/[א-ת]$/.test(text) ? "" : "‏");
  }
  var logos = { en: "logo", he: "logo-he" };
  function dress(art2) {
    const root = document.documentElement;
    root.lang = now;
    document.title = word("Puff Post");
    for (const el of document.querySelectorAll("[data-t],[data-tip],[data-label]")) {
      const { t, tip, label: label2 } = el.dataset;
      if (t) el.textContent = word(t);
      if (tip) el.title = word(tip);
      if (label2) el.setAttribute("aria-label", word(label2));
    }
    const logo = document.querySelector(".logo");
    const src = art2(logos[now]);
    if (logo.getAttribute("src") !== src) logo.src = src;
    logo.alt = word("Puff Post");
  }
  var stampCount = (n) => n === 1 ? "בול אחד" : n === 2 ? "שני בולים" : n + " בולים";
  var HE = {
    "Puff Post": "דואר פוף",
    // The board
    "Delivery {n}": "משלוח {n}",
    "Choose a delivery": "בחירת משלוח",
    "Game menu": "תפריט המשחק",
    "Delivery map": "מפת המשלוחים",
    "Delivery map (M)": "מפת המשלוחים (M)",
    "Sound": "צלילים",
    "Turn sound on": "להפעיל צלילים",
    "Mute sound": "להשתיק",
    "How to play": "איך משחקים?",
    "How to play (?)": "איך משחקים?",
    "Pip the post bunny": "פיפ, ארנב הדואר",
    "Flight path": "מסלול הטיסה",
    "Magic stamps": "בולי קסם",
    "Undo": "אחורה",
    "Undo (Backspace)": "אחורה (Backspace)",
    "Hint": "רמז",
    "Hint (H)": "רמז (H)",
    "Fly!": "טסים!",
    "Fly (Enter)": "טסים (Enter)",
    "Skip": "דילוג",
    "Skip flight": "לדלג על הטיסה",
    "{pal} is waiting for a gift": "{pal}. כאן מחכים למתנה",
    "Wish, {gift}. See orders.": "המשאלה: {gift}. לכל המשאלות.",
    "Pip has, {gift}. See orders.": "אצל פיפ: {gift}. לכל המשאלות.",
    "Previous wish": "המשאלה הקודמת",
    "Next wish": "המשאלה הבאה",
    "Wish {n} of {m}": "משאלה {n} מתוך {m}",
    "Cloud {n}.": "ענן {n}.",
    "Makes {gift}.": "יוצא: {gift}.",
    "Needs {need}.": "צריך {need}.",
    "Tap to remove.": "הקישו כדי להוריד.",
    "Empty. Tap to choose this cloud.": "ריק. הקישו כדי לבחור בענן הזה.",
    // Messages
    "Ready to deliver! Tap Fly!": "הכול מוכן! הקישו על ״טסים!״",
    "Pick a stamp for cloud {n}.": "בחרו בול לענן {n}.",
    "Too full! Pour into a smaller basket.": "הסל מלא מדי! נסו בול אחר.",
    "This basket is full! Try another stamp.": "הסל מלא מדי! נסו בול אחר.",
    "{stamp} needs {need}.": "״{stamp}״: צריך {need}.",
    "Try a new stamp.": "נסו בול אחר.",
    "This wish is ready! Check the others.": "המשאלה הזאת מוכנה! בדקו את האחרות.",
    "Try a new stamp. Tap one to take it back.": "נסו בול אחר. הקישו על בול כדי להוריד אותו.",
    "A sprout! Now grow a strawberry.": "נבט! עכשיו גדלו תות.",
    "Put {stamp} on cloud {n}.": "שימו את ״{stamp}״ על ענן {n}.",
    "Take the stamp off cloud {n}.": "הורידו את הבול מענן {n}.",
    "Cloud {n}, {stamp}.": "ענן {n}, {stamp}.",
    "Made {gift}.": "יצא: {gift}.",
    "Stamp removed.": "הבול ירד.",
    "Move undone.": "חזרנו אחורה.",
    "Wish {n}. Make {to} from {from}.": "משאלה {n}. יש {from}, צריך {to}.",
    "Tap a stamp to start!": "הקישו על בול כדי להתחיל!",
    "Flying wish {n}…": "טסים עם משאלה {n}…",
    "Off we go!": "יוצאים לדרך!",
    "Yum, {gift}!": "יאמי, {gift}!",
    "A {gift}!": "{gift}!",
    "{stamp}!": "{stamp}!",
    "Almost! Match the gift on the right.": "כמעט! צריך להגיע למתנה מימין.",
    "Try again.": "נסו שוב.",
    "Delivered!": "המתנה הגיעה!",
    "Delivered to {pal}!": "המתנה הגיעה אל {pal}!",
    "Pip has {gift}": "אצל פיפ: {gift}",
    "{pal} wants {gift}": "המשאלה של {pal}: {gift}",
    // Gifts
    "seed": "זרע",
    "sprout": "נבט",
    "flower": "פרח",
    "strawberry": "תות",
    "blueberry": "אוכמנית",
    "lemon": "לימון",
    "strawberry jam": "ריבת תות",
    "blueberry jam": "ריבת אוכמניות",
    "lemon jam": "ריבת לימון",
    "strawberry cake": "עוגת תות",
    "blueberry cake": "עוגת אוכמניות",
    "lemon cake": "עוגת לימון",
    "sun": "שמש",
    "moon": "ירח",
    "({a} and {b})": "({a} ו{b})",
    "{time} ribbon on {gift}": "{gift} עם סרט {time}",
    "basket of {gifts}": "סל עם {gifts}",
    "recipe for {day} by day and {night} at night": "ספר: ביום {day}, בלילה {night}",
    "sealed {gift}": "{gift} עם כוכב",
    // Friends and islands
    "Maple": "מייפל",
    "Honey": "דובשי",
    "Kip": "קיפ",
    "Plum": "שזיף",
    "Dot": "דוט",
    "Mochi": "מוצ׳י",
    "Sunny Meadow": "אחו השמש",
    "Picnic Peaks": "פסגות הפיקניק",
    "Ribbon Bay": "מפרץ הסרטים",
    "Mirror Lake": "אגם המראה",
    "Basket Falls": "מפל הסלים",
    "Mooncake Lane": "סמטת עוגות הירח",
    // Stamps: the name on the picture, what it does, what it needs
    "Grow": "נבט",
    "A seed grows into a sprout.": "מהזרע צומח נבט.",
    "a seed": "זרע",
    "Berry": "תות",
    "A sprout grows a strawberry.": "על הנבט גדל תות.",
    "a sprout": "נבט",
    "Bloom": "פרח",
    "A sprout grows a pink flower.": "על הנבט גדל פרח ורוד.",
    "Jam": "ריבה",
    "Turn each fruit into jam.": "כל פרי נהיה ריבה.",
    "fresh fruit": "פרי טרי",
    "Bake": "עוגה",
    "Bake each jar of jam into a cake.": "מכל צנצנת ריבה אופים עוגה.",
    "jam": "ריבה",
    "Harvest": "קטיף",
    "Grow a strawberry straight from a seed.": "מהזרע ישר לתות!",
    "Next": "סיבוב",
    "Strawberry, blueberry, lemon, and back!": "תות, אוכמנית, לימון, ושוב תות!",
    "fruit, jam or cake": "פרי, ריבה או עוגה",
    "Mirror": "מראה",
    "Trade red and blue. Lemon stays lemon.": "אדום וכחול מתחלפים. לימון נשאר לימון.",
    "Twin": "תאומים",
    "Make a pair of the same thing.": "עושים שניים אותו דבר.",
    "one loose gift": "מתנה אחת לבד",
    "Swap": "החלפה",
    "Trade the two sides of a pair.": "שני הצדדים מתחלפים.",
    "a pair": "זוג",
    "Left": "שמאל",
    "Keep only the gift on the left.": "רק המתנה משמאל נשארת.",
    "Right": "ימין",
    "Keep only the gift on the right.": "רק המתנה מימין נשארת.",
    "Right Next": "סיבוב מימין",
    "Change just the flavor on the right.": "רק הטעם מימין מתחלף.",
    "a pair with a treat on the right": "זוג עם משהו טעים מימין",
    "Right Bake": "עוגה מימין",
    "Bake just the jam on the right.": "רק הריבה מימין נהיית עוגה.",
    "jam on the right": "צנצנת ריבה מימין",
    "Right Jam": "ריבה מימין",
    "Make jam on the right side only.": "רק הפרי מימין נהיה ריבה.",
    "fruit on the right": "פרי מימין",
    "Day": "יום",
    "Tie a sun ribbon on one gift.": "קושרים סרט שמש על המתנה.",
    "Night": "לילה",
    "Tie a moon ribbon on one gift.": "קושרים סרט ירח על המתנה.",
    "Untie": "בלי סרט",
    "Remove the sun or moon ribbon.": "מורידים את הסרט, שמש או ירח.",
    "a gift with a ribbon": "מתנה עם סרט",
    "Switch": "סרט אחר",
    "Trade sun and moon ribbons.": "סרט שמש וסרט ירח מתחלפים.",
    "Moon Next": "סיבוב לילה",
    "Change flavor only under a moon ribbon.": "הטעם מתחלף רק מתחת לסרט ירח.",
    "a sun or moon gift": "מתנה עם סרט",
    "Moon Glass": "מראת לילה",
    "Mirror red and blue under a moon ribbon only.": "אדום וכחול מתחלפים רק מתחת לסרט ירח.",
    "Sunrise": "זריחה",
    "Untie both kinds. Move moon gifts one flavor on.": "כל סרט יורד. למתנות הירח מתחלף גם הטעם.",
    "Share": "סרט לשניים",
    "Share the left ribbon with the whole pair.": "הסרט משמאל עובר לכל הזוג.",
    "a ribbon on the left": "סרט משמאל",
    "Slide": "סרט לשמאל",
    "Slide a shared ribbon to the left gift.": "הסרט של הזוג עובר למתנה משמאל.",
    "a ribbon around a pair": "סרט סביב זוג",
    "Still": "בלי שינוי",
    "Add a star if Mirror keeps this treat the same.": "מקבלים כוכב, אם המראה לא משנה כלום.",
    "a treat that Mirror leaves alone": "משהו שהמראה לא משנה",
    "Match": "התאמה",
    "Give a star to a pair with matching flavors.": "זוג עם אותו טעם מקבל כוכב.",
    "two treats of the same flavor": "שניים עם אותו טעם",
    "Sort": "מיון",
    "Both berries get a moon. Lemons get a sun.": "תות ואוכמנית מקבלים ירח. לימון מקבל שמש.",
    "one fresh fruit": "פרי טרי אחד",
    "Flip": "היפוך",
    "Turn a sun into a moon or a moon into a sun.": "שמש נהיית ירח, וירח נהיה שמש.",
    "a sun or a moon": "שמש או ירח",
    "Pack": "אריזה",
    "Put the whole gift in one basket.": "כל המתנה נכנסת לסל אחד.",
    "a loose gift or a flat basket": "מתנה לבד, או סל בלי סלים בתוכו",
    "Pour": "לסל אחד",
    "Empty the little baskets into the big one.": "שופכים את הסלים הקטנים לסל הגדול.",
    "baskets inside a basket": "סלים בתוך סל",
    "Reverse": "סדר הפוך",
    "Reverse the order in the big basket.": "הופכים את הסדר בסל הגדול.",
    "a basket": "סל",
    "Scoop": "תוספת",
    "Pack a fruit with the next flavor.": "הפרי נכנס לסל יחד עם הטעם הבא.",
    "one fruit": "פרי אחד",
    "Scoop All": "תוספת לכולם",
    "Give each fruit its own two-fruit basket.": "כל פרי מקבל סל קטן, יחד עם הטעם הבא.",
    "a basket of fresh fruit": "סל עם פירות טריים",
    "Tumble": "גלגול",
    "Reverse each little basket separately.": "הופכים כל סל קטן לבד.",
    "Write": "כתיבה",
    "Make a book. Left is day, right is night.": "מכינים ספר. משמאל יום, מימין לילה.",
    "two loose gifts": "זוג של שתי מתנות",
    "Pages": "דפים",
    "Take both gifts out, day first.": "מוציאים את שתי המתנות, קודם של היום.",
    "a book": "ספר",
    "Turn": "דפדוף",
    "Swap the day and night pages.": "דף היום ודף הלילה מתחלפים.",
    "Day Call": "דף יום",
    "Ask for the day page.": "מבקשים את דף היום.",
    "Night Call": "דף לילה",
    "Ask for the night page.": "מבקשים את דף הלילה.",
    "Read": "קריאה",
    "Get the page the sun or moon asks for.": "מקבלים את הדף שהשמש או הירח ביקשו.",
    "a book on the left and sun or moon on the right": "ספר משמאל, ושמש או ירח מימין",
    "Turn Book": "דפדוף בספר",
    "Turn the pages, keeping the same request.": "מדפדפים בספר. הבקשה נשארת.",
    "a book on the left": "ספר משמאל",
    "New Call": "בקשה אחרת",
    "Keep the book and switch the request.": "הספר נשאר. הבקשה מתחלפת.",
    "a sun or moon on the right": "שמש או ירח מימין",
    // Deliveries: name, wish, clue
    "First flight": "טיסה ראשונה",
    "Bring Maple a strawberry!": "הביאו למייפל תות!",
    "Tap the stamps to fill the clouds.": "הקישו על הבולים כדי למלא את העננים.",
    "Flower power": "כוח הפרחים",
    "Grow a flower for Maple!": "גדלו פרח למייפל!",
    "An empty cloud keeps your gift the same.": "ענן ריק לא משנה את המתנה.",
    "Jam day": "יום הריבה",
    "Make strawberry jam!": "הכינו ריבת תות!",
    "Jam works on fruit. Start with a sprout.": "הבול ״ריבה״ צריך פרי. מתחילים מנבט.",
    "A little blue": "קצת כחול",
    "Pick a blueberry!": "קטפו אוכמנית!",
    "Next changes the flavor of a fruit.": "הבול ״סיבוב״ מחליף את הטעם של הפרי.",
    "Lemon twist": "טוויסט לימון",
    "Make lemon jam!": "הכינו ריבת לימון!",
    "Use a stamp as many times as you like.": "מותר להשתמש באותו בול כמה פעמים שרוצים.",
    "A quick picnic": "פיקניק זריז",
    "Bring blueberry jam!": "הביאו ריבת אוכמניות!",
    "Harvest does the job of two stamps.": "הבול ״קטיף״ עושה עבודה של שני בולים.",
    "Two for tea": "תה לשניים",
    "Give Honey two lemons!": "תנו לדובשי שני לימונים!",
    "Twin makes an exact copy.": "הבול ״תאומים״ עושה עוד אחד, בדיוק אותו דבר.",
    "Side by side": "זה ליד זה",
    "Make a mixed pair!": "הכינו זוג מעורב!",
    "Right Next changes only the right treat.": "הבול ״סיבוב מימין״ משנה רק את מה שמימין.",
    "Left turn": "פנייה שמאלה",
    "Change the left fruit!": "החליפו את הפרי משמאל!",
    "Swap trades the two sides.": "הבול ״החלפה״ מחליף בין שני הצדדים.",
    "Pick a jar": "בוחרים צנצנת",
    "Keep the right jam!": "השאירו את הריבה מימין!",
    "Left and Right keep just one gift.": "הבולים ״שמאל״ ו״ימין״ משאירים רק מתנה אחת.",
    "Three lunches": "שלוש ארוחות",
    "Pair each fruit with its jam!": "תנו לכל פרי את הריבה שלו!",
    "One route must work for all three fruits.": "אותו מסלול צריך להתאים לכל שלושת הפירות.",
    "Picnic parade": "מצעד הפיקניק",
    "Put a cake on the left!": "שימו עוגה משמאל!",
    "Right Bake turns just the right jar into cake.": "הבול ״עוגה מימין״ אופה רק את הצנצנת מימין.",
    "Tied with love": "קשור באהבה",
    "Tie a moon on the jam!": "קשרו סרט ירח לריבה!",
    "A ribbon stays on when you make jam.": "הסרט נשאר גם כשמכינים ריבה.",
    "Sun shower": "גשם ושמש",
    "Make both ribbons shine!": "החליפו גם סרט וגם טעם!",
    "Switch trades sun and moon ribbons.": "הבול ״סרט אחר״ מחליף בין שמש לירח.",
    "Open presents": "פותחים מתנות",
    "Unwrap the cakes!": "פתחו את המתנות וקבלו עוגות!",
    "Untie keeps the gift under either ribbon.": "הבול ״בלי סרט״ מוריד כל סרט ומשאיר את המתנה.",
    "Midnight snack": "נשנוש של חצות",
    "Only change moon gifts!": "החליפו טעם רק במתנות הירח!",
    "Moon Next leaves sun gifts alone.": "הבול ״סיבוב לילה״ לא נוגע במתנות השמש.",
    "One big bow": "סרט אחד גדול",
    "Share the left ribbon!": "קשרו את שתי המתנות בסרט אחד!",
    "Share puts one ribbon around both gifts.": "הבול ״סרט לשניים״ קושר סרט אחד סביב שתי המתנות.",
    "Daybreak": "עלות השחר",
    "Open both picnic packs!": "פתחו את שתי חבילות הפיקניק!",
    "Sunrise unties both and changes moon flavors.": "הבול ״זריחה״ מוריד כל סרט, ומחליף טעם למתנות הירח.",
    "Looking glass": "מראה, מראה",
    "Trade red and blue!": "החליפו אדום בכחול!",
    "Mirror always leaves lemon alone.": "הבול ״מראה״ אף פעם לא משנה לימון.",
    "Stand still": "לא לזוז",
    "Earn the stillness star!": "השיגו כוכב!",
    "Still adds a star if Mirror changes nothing.": "הבול ״בלי שינוי״ נותן כוכב, אם המראה לא משנה כלום.",
    "Perfect match": "התאמה מושלמת",
    "Star the matching snacks!": "תנו כוכב לזוג מתאים!",
    "Match needs two treats of the same flavor.": "הבול ״התאמה״ צריך שניים עם אותו טעם.",
    "Little sorter": "ממיינים קטנים",
    "Sort the fruit into skies!": "מיינו את הפירות לשמש ולירח!",
    "Sort gives berries a moon and lemons a sun.": "הבול ״מיון״ נותן ירח לתות ולאוכמנית, ושמש ללימון.",
    "Lost and found": "אבדות ומציאות",
    "Give only blueberries a sun!": "תנו שמש רק לאוכמנית!",
    "All fruit looks alike after it gets the same sign.": "אחרי שפירות מקבלים אותו סימן, אי אפשר להבדיל ביניהם.",
    "Mirror picnic": "פיקניק מול המראה",
    "Star each matching pair!": "תנו כוכב לכל זוג מתאים!",
    "Make the left a jam and the right a fruit.": "משמאל ריבה, מימין פרי.",
    "Takeaway": "לקחת הביתה",
    "Pack a little lemon cake!": "ארזו עוגת לימון קטנה!",
    "Pack puts your whole gift in a basket.": "הבול ״אריזה״ שם את כל המתנה בסל.",
    "Backwards brunch": "ארוחה הפוכה",
    "Reverse the jam basket!": "הפכו את הסדר בסל הריבות!",
    "Jam works on every fruit in a basket.": "הבול ״ריבה״ עובד על כל הפירות בסל.",
    "One basket": "סל אחד",
    "Pour the small baskets together!": "שפכו את הסלים הקטנים ביחד!",
    "Reverse can move a whole little basket.": "הבול ״סדר הפוך״ יכול להזיז סל קטן שלם.",
    "Extra scoops": "עוד תוספת",
    "Make four little jams!": "הכינו ארבע ריבות קטנות!",
    "Scoop All gives each fruit a little basket.": "הבול ״תוספת לכולם״ נותן לכל פרי סל קטן.",
    "Upside down": "הפוך על הפוך",
    "Turn each little basket!": "הפכו כל סל קטן!",
    "Tumble flips the treats inside each small basket.": "הבול ״גלגול״ הופך את הסדר בתוך כל סל קטן.",
    "Waterfall feast": "סעודה במפל",
    "Bake four cakes from one fruit!": "אפו ארבע עוגות מפרי אחד!",
    "Scoop one fruit first. Then try Scoop All.": "קודם ״תוספת״ לפרי אחד. אחר כך ״תוספת לכולם״.",
    "Recipe book": "ספר מתכונים",
    "Write a day and night book!": "כתבו ספר של יום ולילה!",
    "Write puts the left gift on the sun page.": "הבול ״כתיבה״ שם את המתנה משמאל בדף השמש.",
    "Late supper": "ארוחת לילה",
    "Read the night cake!": "קראו את עוגת הלילה!",
    "Ask for a page. Then use Read.": "בקשו דף. אחר כך השתמשו בבול ״קריאה״.",
    "New menu": "תפריט חדש",
    "Write all three jam books!": "כתבו את שלושת ספרי הריבה!",
    "Day is the fruit. Night is the next flavor.": "ביום הטעם של הפרי. בלילה הטעם הבא.",
    "Page turner": "הופכים דף",
    "Read the other page!": "קראו את הדף השני!",
    "Try changing the call or turning the book.": "נסו את הבול ״בקשה אחרת״, או ״דפדוף בספר״.",
    "Midnight switch": "החלפה בחצות",
    "Change only the day page!": "שנו רק את דף היום!",
    "Pages takes the book apart, day first.": "הבול ״דפים״ מפרק את הספר, קודם היום.",
    "The last call": "הבקשה האחרונה",
    "Make the starry night cakes!": "הכינו עוגות לליל כוכבים!",
    "Give every fruit its own two-page cake book.": "תנו לכל פרי ספר עוגות משלו, עם שני דפים.",
    // Notes from the friends
    "“{reply}”": "״{reply}״",
    "A berry for our sky picnic!": "תות לפיקניק שלנו בשמיים!",
    "This will go behind my ear.": "אשים אותו מאחורי האוזן.",
    "I’ll save you a spoonful!": "אשמור לכם כפית!",
    "Look! It matches the sky!": "תראו! בדיוק בצבע של השמיים!",
    "Ooh, my nose just wrinkled!": "אוי, האף שלי התכווץ!",
    "I’ll bring the jam to Honey!": "אביא את הריבה לדובשי!",
    "One for me and one for you!": "אחד לי ואחד לכם!",
    "These two are best friends.": "השניים האלה חברים הכי טובים.",
    "My red one came back!": "האדום שלי חזר!",
    "Just the jar I was looking for!": "בדיוק הצנצנת שחיפשתי!",
    "Every fruit has a little buddy!": "לכל פרי יש חבר קטן!",
    "Cake in one paw, fruit in the other!": "עוגה בכף אחת, פרי בכף השנייה!",
    "Moon jam for a midnight snack!": "ריבת ירח לנשנוש של חצות!",
    "The ribbons traded places!": "הסרטים התחלפו!",
    "I’ll leave crumbs for the birds.": "אשאיר פירורים לציפורים.",
    "Even the moon gets a treat!": "גם הירח קיבל משהו טעים!",
    "Two gifts with one big bow!": "שתי מתנות בסרט אחד גדול!",
    "Let’s have breakfast in the clouds!": "בואו לאכול ארוחת בוקר בעננים!",
    "My reflection did it too!": "גם ההשתקפות שלי עשתה את זה!",
    "Even my mirror loves lemons.": "אפילו המראה שלי אוהבת לימונים.",
    "They match! Have a star!": "הם מתאימים! קבלו כוכב!",
    "Two suns! I’ll need a hat.": "שתי שמשות! אצטרך כובע.",
    "I found the sunny blueberry!": "מצאתי את האוכמנית של השמש!",
    "I’ll put these by the lake!": "אשים אותם ליד האגם!",
    "My very own tiny lunch!": "ארוחה קטנטנה רק בשבילי!",
    "Last jar gets the first spoon!": "הצנצנת האחרונה מקבלת את הכפית הראשונה!",
    "Just right for my picnic rug!": "בדיוק מתאים לשמיכת הפיקניק שלי!",
    "Four jars! I can share!": "ארבע צנצנות! יש לכולם!",
    "They did little somersaults!": "הם עשו גלגולים קטנים!",
    "I’ll bring the cakes!": "אביא את העוגות!",
    "A page for each half of the sky!": "דף לכל חצי של השמיים!",
    "A bedtime cake! How did you know?": "עוגה לפני השינה! איך ידעתם?",
    "I can make jam all night now!": "עכשיו אכין ריבה כל הלילה!",
    "Oops! I held the book upside down.": "אופס! החזקתי את הספר הפוך.",
    "My night page is still here!": "דף הלילה שלי עדיין כאן!",
    "Time for our sky picnic!": "הגיע הזמן לפיקניק שלנו בשמיים!",
    // Help, keys, guide and wishes
    "Back": "חזרה",
    "Close": "סגירה",
    "Help Pip fly from left to right. Make the gift in your friend’s bubble.": "עזרו לפיפ לטוס משמאל לימין. הכינו את המתנה שבבועה מימין.",
    "Tap or drag a stamp to a cloud. Hold it to see a picture tip. Tap a placed stamp to take it back.": "הקישו על בול, או גררו אותו לענן. לחיצה ארוכה מראה מה הוא עושה. הקישו על בול שעל ענן כדי להוריד אותו.",
    "Tap <b>Fly!</b> to try your path. Empty clouds are fine. Try as many times as you like.": "הקישו על <b>טסים!</b> כדי לנסות את המסלול. ענן ריק זה בסדר. נסו כמה פעמים שתרצו.",
    "Use the fewest stamps to earn a star. You can use a stamp more than once.": "הגיעו עם הכי מעט בולים וקבלו כוכב. מותר להשתמש באותו בול שוב ושוב.",
    "Stamp guide": "מדריך הבולים",
    "See wishes": "המשאלות",
    "Skip motion": "בלי תנועה",
    "Keys": "מקשים",
    "For grown-ups": "למבוגרים",
    "Keyboard": "מקלדת",
    "Place a stamp from the row": "לשים בול מהשורה",
    "Choose a cloud": "לבחור ענן",
    "Clear the chosen cloud": "לרוקן את הענן שנבחר",
    "Undo a move": "לחזור צעד אחורה",
    "Fly or skip the flight": "לטוס, או לדלג על הטיסה",
    "Show a hint": "לקבל רמז",
    "See each wish": "לעבור בין המשאלות",
    "Clear the route": "לרוקן את המסלול",
    "Open the map": "לפתוח את המפה",
    "Close a panel or cancel a choice": "לסגור חלון או לבטל בחירה",
    "Tab to any button. Space or Enter activates it.": "עוברים בין הכפתורים עם Tab, ולוחצים עם רווח או Enter.",
    "Stamps for this flight": "הבולים של הטיסה הזאת",
    "Got it!": "הבנתי!",
    "View wish {n}.": "לראות את משאלה {n}.",
    "Pip has {gift}.": "אצל פיפ: {gift}.",
    "You made {gift}.": "הכנתם: {gift}.",
    "Route blocked.": "המסלול חסום.",
    "Goal, {gift}": "המטרה: {gift}",
    ", matched": ", הצלחתם",
    "One route for all": "מסלול אחד לכולם",
    "This wish": "המשאלה הזאת",
    "Your stamps must work for every row. Tap a row to try it.": "אותם בולים צריכים להתאים לכל השורות. הקישו על שורה כדי לנסות אותה.",
    "Make the gift on the right.": "הכינו את המתנה מימין.",
    "Pip has": "אצל פיפ",
    "You made": "הכנתם",
    "Wish": "המשאלה",
    "Back to play": "חזרה למשחק",
    // Map, album and picnic
    "Delivery {n}, {title}": "משלוח {n}, {title}",
    ", star": ", כוכב",
    ", delivered": ", הגיע",
    "My album": "האלבום שלי",
    "Make a wish": "משאלה חדשה",
    "Twin Trails": "שבילים תאומים",
    "Express Mail": "דואר מהיר",
    "{n} of {m} solved": "נפתרו {n} מתוך {m}",
    "Finish an island to collect its special stamp.": "סיימו את כל המשלוחים של אי, וקבלו את הבול שלו.",
    "Collected!": "באלבום!",
    "Sky picnic": "פיקניק בשמיים",
    "Collect all six to see the sky picnic!": "אספו את כל השישה, ותראו את הפיקניק בשמיים!",
    "The sky picnic!": "הפיקניק בשמיים!",
    "Pip and all six friends sharing fruit, jam and cakes above the clouds.": "פיפ וכל ששת החברים אוכלים פירות, ריבות ועוגות מעל העננים.",
    "Everyone made it! We saved you a seat.": "כולם הגיעו! שמרנו לכם מקום.",
    "Save picture": "לשמור את התמונה",
    // Friend mail
    "Friend mail": "דואר חברים",
    "Match every wish!": "הגשימו את כל המשאלות!",
    "Make your friend’s gift!": "הכינו את המתנה של החברים!",
    "Find a path to your friend’s wish.": "מצאו דרך למשאלה של החברים.",
    "Start a new wish for {pal}": "משאלה חדשה בשביל {pal}",
    "Tap a bright stamp to start.": "הקישו על בול צבעוני כדי להתחיל.",
    "Add another stamp or seal your wish!": "הוסיפו עוד בול, או סגרו את המעטפה!",
    "You’re back at the start! Try a new stamp.": "חזרתם להתחלה! נסו בול אחר.",
    "Pick a friend and make a puzzle for someone to solve.": "בחרו חבר, והכינו חידה שמישהו אחר יפתור.",
    "Your wish is ready to seal!": "המשאלה מוכנה! אפשר לסגור את המעטפה.",
    "Try taking a stamp back.": "נסו להוריד בול.",
    "Seal it!": "סוגרים!",
    "Pass it on!": "העבירו הלאה!",
    "Give your friend a turn.": "עכשיו תורם של החברים.",
    "Can they make the same gift?": "יצליחו להכין את אותה מתנה?",
    "Let me try!": "תנו לי לנסות!",
    "Two paths!": "שתי דרכים!",
    "A perfect match!": "בדיוק אותו דבר!",
    "You found a different way to make the same wish!": "מצאתם דרך אחרת לאותה משאלה!",
    "You chose the same stamps as your friend!": "בחרתם בדיוק את אותם בולים!",
    "Your friend’s path": "הדרך של החברים",
    "Your path": "הדרך שלכם",
    "Map": "מפה",
    "My turn!": "תורי!",
    // Express Mail
    "Express {n}": "מהיר {n}",
    "Match all three wishes!": "הגשימו את שלוש המשאלות!",
    "Tap a gift to compare the three wishes.": "הקישו על מתנה כדי לראות את שלוש המשאלות.",
    "Five or six clouds. Three wishes at once. Ready?": "חמישה או שישה עננים. שלוש משאלות בבת אחת. מוכנים?",
    "Fly Express {n}": "למשלוח מהיר {n}",
    "{n} clouds": "{n} עננים",
    // After a flight
    "All delivered!": "הכול הגיע!",
    "New stamp!": "בול חדש!",
    "Next island": "לאי הבא",
    "Next flight": "לטיסה הבאה",
    "{pal} joined your album!": "הבול של {pal} באלבום!",
    "{pal} says thank you!": "תודה רבה! באהבה, {pal}",
    "Shortest route! {n} stamp": (v) => "הדרך הכי קצרה! " + stampCount(v.n),
    "Shortest route! {n} stamps": (v) => "הדרך הכי קצרה! " + stampCount(v.n),
    "Try {n} stamp for a star": (v) => "נסו עם " + stampCount(v.n) + ", ותקבלו כוכב",
    "Try {n} stamps for a star": (v) => "נסו עם " + stampCount(v.n) + ", ותקבלו כוכב",
    "Play again": "עוד פעם",
    // Twin Trails
    " then ": " ואז ",
    ", same": ", אותו דבר",
    ", different": ", שונה",
    "Same": "אותו דבר",
    "Different": "שונה",
    "One gift gives two different answers. Try a gift!": "יש מתנה שיוצאת אחרת בכל שביל. נסו מתנה!",
    "Those match! Try another gift or tap “All match!”": "יצא אותו דבר! נסו מתנה אחרת, או הקישו על ״תמיד אותו דבר!״",
    "Pick a gift that comes out different, or tap “All match!”": "בחרו מתנה שיוצאת אחרת בכל שביל, או הקישו על ״תמיד אותו דבר!״",
    "All match!": "תמיד אותו דבר!",
    "Back to map": "חזרה למפה",
    "Next trail": "לשביל הבא",
    "Previous trail": "לשביל הקודם",
    "All trails solved!": "כל השבילים נפתרו!",
    "Good eye!": "איזו עין חדה!",
    "Trail {n} of {m}": "שביל {n} מתוך {m}",
    "Stamps": "הבולים",
    "First try": "בניסיון ראשון",
    "Change the flavor first or last. You get the same jar!": "מחליפים טעם בהתחלה או בסוף, ויוצאת אותה צנצנת!",
    "Mirror and Next both send red to blue. What about the others?": "גם ״מראה״ וגם ״סיבוב״ הופכים אדום לכחול. ומה עם האחרים?",
    "Three little turns and two flips both bring you home!": "שלושה סיבובים או שתי מראות, וחוזרים להתחלה!",
    "The sides can be different!": "שני הצדדים יכולים להיות שונים!",
    "Twin makes two copies. Next changes both of them.": "״תאומים״ עושה שניים. ״סיבוב״ משנה את שניהם.",
    "Copying the left side forgets the right one.": "כשמעתיקים את צד שמאל, צד ימין נעלם.",
    "Sunrise changes moon gifts. Untie never does.": "״זריחה״ משנה את מתנות הירח. ״בלי סרט״ לא.",
    "The ribbon comes off either way.": "הסרט יורד בשני השבילים.",
    "Both berries get a moon, even if they trade colors.": "תות ואוכמנית מקבלים ירח, גם אם הם מתחלפים.",
    "Only the strawberry gets two different signs.": "רק התות מקבל שני סימנים שונים.",
    "Flipping before and after a turn makes it go backwards.": "מראה לפני הסיבוב וגם אחריו, והוא מסתובב אחורה.",
    "Try a berry. Mirror can change which fruit gets the sun.": "נסו תות. המראה יכולה לשנות מי מקבל שמש.",
    "Jam changes the fruit. Reverse only moves it.": "״ריבה״ משנה את הפרי. ״סדר הפוך״ רק מזיז אותו.",
    "Moving whole baskets leaves the fruit inside in place.": "כשמזיזים סל שלם, הפירות בתוכו נשארים במקום.",
    "Tumble flips the small baskets. Reverse flips everything.": "״גלגול״ הופך כל סל קטן. ״סדר הפוך״ הופך הכול.",
    "Turn the book or change the call. You get the same page.": "מדפדפים בספר או משנים את הבקשה, ויוצא אותו דף.",
    "A book with two different pages gives it away.": "ספר עם שני דפים שונים מגלה את ההבדל.",
    "The old day page is the new night page!": "דף היום הישן הוא דף הלילה החדש!"
  };

  // src/parcels.ts
  var fruits = ["berry", "blueberry", "lemon"];
  var jams = ["red-jam", "blue-jam", "lemon-jam"];
  var cakes = ["red-cake", "blue-cake", "lemon-cake"];
  var times = ["sun", "moon"];
  var pair = (left, right) => ({ kind: "pair", left, right });
  var ribbon = (time, gift) => ({ kind: "ribbon", time, gift });
  var basket = (...gifts) => ({ kind: "basket", gifts });
  var recipe = (sun2, moon2) => ({ kind: "recipe", sun: sun2, moon: moon2 });
  var seal = (gift) => ({ kind: "seal", gift });
  var isAtom = (p) => typeof p === "string";
  var isPair = (p) => !isAtom(p) && p.kind === "pair";
  var isRibbon = (p) => !isAtom(p) && p.kind === "ribbon";
  var isBasket = (p) => !isAtom(p) && p.kind === "basket";
  var isRecipe = (p) => !isAtom(p) && p.kind === "recipe";
  var isTime = (p) => p === "sun" || p === "moon";
  var names = {
    seed: "seed",
    sprout: "sprout",
    flower: "flower",
    berry: "strawberry",
    blueberry: "blueberry",
    lemon: "lemon",
    "red-jam": "strawberry jam",
    "blue-jam": "blueberry jam",
    "lemon-jam": "lemon jam",
    "red-cake": "strawberry cake",
    "blue-cake": "blueberry cake",
    "lemon-cake": "lemon cake",
    sun: "sun",
    moon: "moon"
  };
  function describe(p) {
    if (isAtom(p)) return word(names[p]);
    switch (p.kind) {
      case "pair":
        return word("({a} and {b})", { a: describe(p.left), b: describe(p.right) });
      case "ribbon":
        return word("{time} ribbon on {gift}", { time: word(p.time), gift: describe(p.gift) });
      case "basket":
        return word("basket of {gifts}", { gifts: p.gifts.map(describe).join(", ") });
      case "recipe":
        return word("recipe for {day} by day and {night} at night", { day: describe(p.sun), night: describe(p.moon) });
      case "seal":
        return word("sealed {gift}", { gift: describe(p.gift) });
    }
  }
  function same(a, b4) {
    if (isAtom(a) || isAtom(b4)) return a === b4;
    switch (a.kind) {
      case "pair":
        return b4.kind === a.kind && same(a.left, b4.left) && same(a.right, b4.right);
      case "ribbon":
        return b4.kind === a.kind && a.time === b4.time && same(a.gift, b4.gift);
      case "basket":
        return b4.kind === a.kind && a.gifts.length === b4.gifts.length && a.gifts.every((x, i) => same(x, b4.gifts[i]));
      case "recipe":
        return b4.kind === a.kind && same(a.sun, b4.sun) && same(a.moon, b4.moon);
      case "seal":
        return b4.kind === a.kind && same(a.gift, b4.gift);
    }
  }
  var identity = (p) => p;
  var then = (f, g) => (p) => {
    const x = f(p);
    return x === void 0 ? void 0 : g(x);
  };
  var both = (f, g) => (p) => {
    if (!isPair(p)) return;
    const left = f(p.left), right = g(p.right);
    if (left !== void 0 && right !== void 0) return pair(left, right);
  };
  var choose2 = (day3, night3) => (p) => isRibbon(p) ? (p.time === "sun" ? day3 : night3)(p.gift) : void 0;
  var mapList = (f) => (p) => {
    if (!isBasket(p)) return;
    const result = [];
    for (const x of p.gifts) {
      const y4 = f(x);
      if (y4 === void 0) return;
      result.push(y4);
    }
    return basket(...result);
  };
  var everywhere = (atom) => {
    const lift2 = (p) => {
      if (isAtom(p)) return atom(p);
      switch (p.kind) {
        case "pair":
          return both(lift2, lift2)(p);
        case "basket":
          return mapList(lift2)(p);
        case "ribbon": {
          const value = lift2(p.gift);
          if (value !== void 0) return ribbon(p.time, value);
          return;
        }
        case "recipe": {
          const day3 = lift2(p.sun), night3 = lift2(p.moon);
          if (day3 !== void 0 && night3 !== void 0) return recipe(day3, night3);
          return;
        }
      }
    };
    return lift2;
  };
  var families = [fruits, jams, cakes];
  var flavor = (x) => {
    if (!isAtom(x)) return -1;
    for (const row of families) {
      const i = row.indexOf(x);
      if (i >= 0) return i;
    }
    return -1;
  };
  var isFruit = (x) => isAtom(x) && fruits.includes(x);
  function permute(order2) {
    return everywhere((x) => {
      for (const family of families) {
        const i = family.indexOf(x);
        if (i >= 0) return family[order2[i]];
      }
    });
  }
  function cook(from, to) {
    return everywhere((x) => to[from.indexOf(x)]);
  }
  var grow = (p) => p === "seed" ? "sprout" : void 0;
  var ripen = (p) => p === "sprout" ? "berry" : void 0;
  var bloom = (p) => p === "sprout" ? "flower" : void 0;
  var jam = cook(fruits, jams);
  var bake = cook(jams, cakes);
  var next = permute([1, 2, 0]);
  var mirror = permute([1, 0, 2]);
  var swap = (p) => isPair(p) ? pair(p.right, p.left) : void 0;
  var first = (p) => isPair(p) ? p.left : void 0;
  var second = (p) => isPair(p) ? p.right : void 0;
  var twin = (p) => pair(p, p);
  var flip = (t) => t === "sun" ? "moon" : "sun";
  var bundle = (p) => isPair(p) && isRibbon(p.left) ? ribbon(p.left.time, pair(p.left.gift, p.right)) : void 0;
  var unbundle = (p) => isRibbon(p) && isPair(p.gift) ? pair(ribbon(p.time, p.gift.left), p.gift.right) : void 0;
  var pour = (p) => isBasket(p) && p.gifts.every(isBasket) ? basket(...p.gifts.flatMap((b4) => b4.gifts)) : void 0;
  var wrap = (p) => basket(p);
  var reverse = (p) => isBasket(p) ? basket(...p.gifts.slice().reverse()) : void 0;
  var scoop = (p) => isFruit(p) ? basket(p, fruits[(flavor(p) + 1) % 3]) : void 0;
  function equalizer(f, g) {
    return (p) => {
      const a = f(p), b4 = g(p);
      if (a !== void 0 && b4 !== void 0 && same(a, b4)) return seal(p);
    };
  }
  var flavorKey = (x) => fruits[flavor(x)];
  var match = equalizer(then(first, flavorKey), then(second, flavorKey));
  var still = equalizer(identity, mirror);
  var sort = (x) => isFruit(x) ? x === "lemon" ? "sun" : "moon" : void 0;
  function curry(f) {
    return (x) => {
      const day3 = f(pair(x, "sun")), night3 = f(pair(x, "moon"));
      if (day3 !== void 0 && night3 !== void 0) return recipe(day3, night3);
    };
  }
  var read = (p) => isPair(p) && isRecipe(p.left) && isTime(p.right) ? p.left[p.right] : void 0;
  var write = curry((p) => isPair(p) && isPair(p.left) && isTime(p.right) ? p.right === "sun" ? p.left.left : p.left.right : void 0);
  var pages = (p) => isRecipe(p) ? pair(p.sun, p.moon) : void 0;
  var turnPage = (p) => isRecipe(p) ? recipe(p.moon, p.sun) : void 0;

  // src/levels.ts
  var islands = [
    { name: "Sunny Meadow", pal: "Maple", sky: "meadow", souvenir: "berry" },
    { name: "Picnic Peaks", pal: "Honey", sky: "peaks", souvenir: "red-jam" },
    { name: "Ribbon Bay", pal: "Kip", sky: "bay", souvenir: "bow" },
    { name: "Mirror Lake", pal: "Plum", sky: "lake", souvenir: "mirror" },
    { name: "Basket Falls", pal: "Dot", sky: "falls", souvenir: "basket" },
    { name: "Mooncake Lane", pal: "Mochi", sky: "night", souvenir: "lemon-cake" }
  ];
  function delivery(title, mission, clue, slots, deck, orders, lesson, math) {
    return { title, mission, clue, slots, deck, orders, lesson, math };
  }
  var [red, blue, yellow] = fruits;
  var [rj, bj, yj] = jams;
  var [rc, bc, yc] = cakes;
  var day = (p) => ribbon("sun", p);
  var night = (p) => ribbon("moon", p);
  var everyFruit = (goals2) => fruits.map((x, i) => [x, goals2[i]]);
  var chapters = [
    [
      delivery(
        "First flight",
        "Bring Maple a strawberry!",
        "Tap the stamps to fill the clouds.",
        2,
        ["grow", "bloom", "berry"],
        [["seed", red]],
        "Typed composition",
        "Grow takes a seed to a sprout. Berry takes a sprout to a fruit. The matching middle object makes the trip possible. In mathematical order the trip is Berry ∘ Grow."
      ),
      delivery(
        "Flower power",
        "Grow a flower for Maple!",
        "An empty cloud keeps your gift the same.",
        3,
        ["berry", "bloom", "grow"],
        [["seed", "flower"]],
        "Identity",
        "An empty stop acts as id on the current object. Move the empty stop to the beginning, middle or end. Both identity laws are visible in the unchanged flower."
      ),
      delivery(
        "Jam day",
        "Make strawberry jam!",
        "Jam works on fruit. Start with a sprout.",
        2,
        ["jam", "berry", "bloom"],
        [["sprout", rj]],
        "Source and target",
        "Jar-making is a function Fruit → Jam. It makes no sense on a sprout. The last stamp constrains the output of the earlier one."
      ),
      delivery(
        "A little blue",
        "Pick a blueberry!",
        "Next changes the flavor of a fruit.",
        3,
        ["next", "berry", "grow", "bloom"],
        [["seed", blue]],
        "Associativity",
        "Grow, Berry and Next form a path of length three. Group the first two or the last two. Each grouping evaluates to the same function. Only the order matters."
      ),
      delivery(
        "Lemon twist",
        "Make lemon jam!",
        "Use a stamp as many times as you like.",
        3,
        ["jam", "next", "bake"],
        [[red, yj]],
        "Commuting square",
        "Next cycles strawberry, blueberry and lemon. The jam function preserves flavor, so Jam ∘ Next on fruit equals Next on jars ∘ Jam. Either order works for all three flavors."
      ),
      delivery(
        "A quick picnic",
        "Bring blueberry jam!",
        "Harvest does the job of two stamps.",
        4,
        ["grow", "jam", "berry", "harvest", "next"],
        [["seed", bj]],
        "A relation on paths",
        "Harvest is defined as Berry ∘ Grow. Any occurrence of this two-step path can be replaced inside a longer path. Composition respects equality, and the shortcut costs one less stamp."
      )
    ],
    [
      delivery(
        "Two for tea",
        "Give Honey two lemons!",
        "Twin makes an exact copy.",
        2,
        ["next", "twin", "jam"],
        [[blue, pair(yellow, yellow)]],
        "Diagonal and naturality",
        "Twin is the diagonal Δ sending x to (x,x). Copy then change both, or change then copy. For every function f, (f × f) ∘ Δ = Δ ∘ f."
      ),
      delivery(
        "Side by side",
        "Make a mixed pair!",
        "Right Next changes only the right treat.",
        2,
        ["side", "twin", "next"],
        [[red, pair(red, blue)]],
        "Pairing",
        "Right Next after Twin builds the unique map into Fruit × Fruit with first coordinate the identity and second coordinate Next. These two projections determine the whole answer."
      ),
      delivery(
        "Left turn",
        "Change the left fruit!",
        "Swap trades the two sides.",
        3,
        ["side", "swap", "next"],
        [[pair(yellow, blue), pair(red, blue)]],
        "Symmetry of a product",
        "Trading sides twice is the identity. Conjugating id × Next by the swap gives Next × id. This lets a right-handed tool work on the left."
      ),
      delivery(
        "Pick a jar",
        "Keep the right jam!",
        "Left and Right keep just one gift.",
        3,
        ["jam", "left", "right", "swap"],
        [
          [pair(red, blue), bj],
          [pair(blue, yellow), yj]
        ],
        "Product projections",
        "The second projection forgets the first entry. Processing both first and keeping the second is the same as keeping just the second and processing it. Test both parcels with one route."
      ),
      delivery(
        "Three lunches",
        "Pair each fruit with its jam!",
        "One route must work for all three fruits.",
        3,
        ["sideJam", "jam", "twin", "swap"],
        everyFruit([pair(red, rj), pair(blue, bj), pair(yellow, yj)]),
        "Product universal property",
        "All of Fruit is tested. The two legs of the cone are id and Jam. The resulting function ⟨id, Jam⟩ is the only one with those projections, even if more than one path represents it."
      ),
      delivery(
        "Picnic parade",
        "Put a cake on the left!",
        "Right Bake turns just the right jar into cake.",
        5,
        ["swap", "side", "sideJam", "sideBake", "mirror"],
        [
          [pair(red, blue), pair(bc, red)],
          [pair(blue, yellow), pair(yc, blue)]
        ],
        "Product functor",
        "Work on the second coordinate, then swap. The two operations that make a cake can be fused on that coordinate. The untouched fruit is carried by an identity."
      )
    ],
    [
      delivery(
        "Tied with love",
        "Tie a moon on the jam!",
        "A ribbon stays on when you make jam.",
        2,
        ["day", "jam", "night"],
        [[red, night(rj)]],
        "Coproduct injections",
        "A day gift and a night gift belong to separate copies of the same set. The ribbon is the tag in X + X. Night is the second injection, and the lifted jam map preserves tags."
      ),
      delivery(
        "Sun shower",
        "Make both ribbons shine!",
        "Switch trades sun and moon ribbons.",
        3,
        ["switch", "night", "next", "untie"],
        [
          [night(blue), day(yellow)],
          [day(red), night(blue)]
        ],
        "Symmetry of a sum",
        "Switch exchanges the two summands and is its own inverse. Relabeling the alternatives and mapping the same function over both commute."
      ),
      delivery(
        "Open presents",
        "Unwrap the cakes!",
        "Untie keeps the gift under either ribbon.",
        3,
        ["bake", "switch", "untie", "jam", "moonMirror"],
        [
          [day(blue), bc],
          [night(yellow), yc],
          [night(blue), bc]
        ],
        "Codiagonal",
        "Untie is [id,id] from X + X to X. It erases the distinction between the ribbons. Processing both alternatives before erasing gives the same result as erasing first."
      ),
      delivery(
        "Midnight snack",
        "Only change moon gifts!",
        "Moon Next leaves sun gifts alone.",
        3,
        ["next", "untie", "moonNext", "jam"],
        [
          [day(red), rj],
          [night(red), bj],
          [night(blue), yj]
        ],
        "Case analysis",
        "The sun case is Jam and the moon case is Jam ∘ Next. The coproduct universal property gives a unique function with these two restrictions. Erasing the tag too early loses information."
      ),
      delivery(
        "One big bow",
        "Share the left ribbon!",
        "Share puts one ribbon around both gifts.",
        3,
        ["bundle", "swap", "switch", "unbundle"],
        [
          [pair(blue, night(red)), day(pair(red, blue))],
          [pair(yellow, day(blue)), night(pair(blue, yellow))]
        ],
        "Distributivity",
        "After swapping, Share transports (A + B) × C to (A × C) + (B × C). Slide is its inverse. Neither the tag nor the extra parcel is lost."
      ),
      delivery(
        "Daybreak",
        "Open both picnic packs!",
        "Sunrise unties both and changes moon flavors.",
        4,
        ["dawn", "sideJam", "bundle", "switch", "swap"],
        [
          [pair(day(red), blue), pair(blue, yj)],
          [pair(night(red), blue), pair(red, bj)]
        ],
        "Distributivity and copairing",
        "Use the same ribbon to make one decision for both entries. The two branches of a copair can now each see the extra factor. Switching exchanges which branch runs."
      )
    ],
    [
      delivery(
        "Looking glass",
        "Trade red and blue!",
        "Mirror always leaves lemon alone.",
        2,
        ["next", "mirror", "jam"],
        everyFruit([blue, red, yellow]),
        "Isomorphism",
        "All three fruits are checked. Mirror is a bijection and is its own inverse. A route that merely changes red to blue is insufficient. It must also change blue to red and fix yellow."
      ),
      delivery(
        "Stand still",
        "Earn the stillness star!",
        "Still adds a star if Mirror changes nothing.",
        3,
        ["still", "mirror", "next"],
        [[red, seal(yellow)]],
        "Equalizer",
        "The equalizer of id and Mirror on Fruit is the inclusion of the one fixed fruit. Still is a partial check that returns a witness in that subset. The earlier route must land in it."
      ),
      delivery(
        "Perfect match",
        "Star the matching snacks!",
        "Match needs two treats of the same flavor.",
        4,
        ["match", "side", "sideJam", "swap"],
        [
          [pair(blue, red), seal(pair(blue, bj))],
          [pair(yellow, blue), seal(pair(yellow, yj))]
        ],
        "Pullback",
        "Fruit and Jam each map to Flavor. A sealed pair inhabits their fiber product precisely when those keys agree. The two projections remember the entire pair."
      ),
      delivery(
        "Little sorter",
        "Sort the fruit into skies!",
        "Sort gives berries a moon and lemons a sun.",
        3,
        ["sort", "next", "mirror", "flip"],
        everyFruit(["sun", "sun", "moon"]),
        "Coequalizer",
        "Sort identifies the two berries and keeps lemon apart. It coequalizes id and Mirror. The requested function is constant on these classes, so factors uniquely through Sort."
      ),
      delivery(
        "Lost and found",
        "Give only blueberries a sun!",
        "All fruit looks alike after it gets the same sign.",
        4,
        ["flip", "sort", "mirror", "next"],
        everyFruit(["moon", "sun", "moon"]),
        "Epimorphism and information",
        "Sort is surjective. Later steps cannot tell apart two inputs with the same sign. Separate the wanted fruit before the quotient. Surjectivity makes any postprocessing determined by its composite."
      ),
      delivery(
        "Mirror picnic",
        "Star each matching pair!",
        "Make the left a jam and the right a fruit.",
        5,
        ["match", "swap", "mirror", "sideJam", "side"],
        [
          [pair(red, blue), seal(pair(bj, blue))],
          [pair(blue, yellow), seal(pair(yj, yellow))],
          [pair(yellow, red), seal(pair(rj, red))]
        ],
        "A factorization through a limit",
        "Viewed as functions of the first fruit, the two outputs must agree after taking flavor. The pullback property makes the compatible pair factor uniquely. One route is tested on the full cycle."
      )
    ],
    [
      delivery(
        "Takeaway",
        "Pack a little lemon cake!",
        "Pack puts your whole gift in a basket.",
        3,
        ["wrap", "jam", "bake", "next"],
        [[yellow, basket(yc)]],
        "List unit",
        "Pack is the singleton map η from X to List X. Applying a function before packing or mapping it over the singleton gives the same basket."
      ),
      delivery(
        "Backwards brunch",
        "Reverse the jam basket!",
        "Jam works on every fruit in a basket.",
        3,
        ["jam", "reverse", "next", "wrap"],
        [[basket(red, yellow, blue), basket(bj, yj, rj)]],
        "Functor and natural transformation",
        "List maps functions element by element, preserving identities and composition. Reverse is natural from List to List. It commutes with renaming the contents, including making jam."
      ),
      delivery(
        "One basket",
        "Pour the small baskets together!",
        "Reverse can move a whole little basket.",
        3,
        ["pour", "reverse", "inner", "next"],
        [[basket(basket(red, blue), basket(yellow)), basket(yellow, red, blue)]],
        "List multiplication",
        "Pour is concatenation μ from List List X to List X. Reversing the outer basket before pouring only swaps blocks. Flattening first forgets where each block ended."
      ),
      delivery(
        "Extra scoops",
        "Make four little jams!",
        "Scoop All gives each fruit a little basket.",
        3,
        ["pour", "scoops", "jam", "reverse"],
        [[basket(red, blue), basket(rj, bj, bj, yj)]],
        "Kleisli extension",
        "Scoop sends one fruit to a list of two. Its extension to a basket is μ ∘ List(Scoop). The result concatenates the little lists in order before the final jam map."
      ),
      delivery(
        "Upside down",
        "Turn each little basket!",
        "Tumble flips the treats inside each small basket.",
        4,
        ["scoops", "inner", "pour", "next", "reverse"],
        [
          [basket(red, yellow), basket(yellow, blue, blue, red)],
          [basket(blue, red), basket(red, yellow, yellow, blue)]
        ],
        "Whiskering",
        "Tumble applies List to the components of Reverse. Reversing all blocks and reversing inside each one are distinct transformations of nested lists. Pour relates them to reversing a single list."
      ),
      delivery(
        "Waterfall feast",
        "Bake four cakes from one fruit!",
        "Scoop one fruit first. Then try Scoop All.",
        5,
        ["pour", "jam", "scoops", "bake", "scoop"],
        [
          [red, basket(rc, bc, bc, yc)],
          [blue, basket(bc, yc, yc, rc)]
        ],
        "Kleisli composition",
        "Two successive branching choices compose as μ ∘ List(Scoop) ∘ Scoop. The ordinary cooking function then maps over all results. Singletons are the identity for this style of composition."
      )
    ],
    [
      delivery(
        "Recipe book",
        "Write a day and night book!",
        "Write puts the left gift on the sun page.",
        2,
        ["swap", "write", "jam"],
        [[pair(red, blue), recipe(blue, red)]],
        "Exponential object",
        "A recipe really is a function from T = {sun, moon} to treats. The product of two copies of X is isomorphic to X raised to T. Write and Pages are the two directions."
      ),
      delivery(
        "Late supper",
        "Read the night cake!",
        "Ask for a page. Then use Read.",
        3,
        ["addDay", "read", "addNight", "bake"],
        [[recipe(rj, yj), yc]],
        "Evaluation",
        "Read is evaluation X^T × T → X. A call supplies the missing argument. Applying a function to the answer agrees with postcomposing both pages first."
      ),
      delivery(
        "New menu",
        "Write all three jam books!",
        "Day is the fruit. Night is the next flavor.",
        4,
        ["write", "side", "twin", "jam", "next"],
        everyFruit([recipe(rj, bj), recipe(bj, yj), recipe(yj, rj)]),
        "Currying",
        "The desired two-input function sends (fruit, time) to a jar. Its transpose sends a fruit to a whole recipe. All three inputs and both pages are checked, so the transposed map is uniquely specified."
      ),
      delivery(
        "Page turner",
        "Read the other page!",
        "Try changing the call or turning the book.",
        3,
        ["change", "read", "clock", "jam"],
        [
          [pair(recipe(red, blue), "sun"), bj],
          [pair(recipe(red, blue), "moon"), rj],
          [pair(recipe(yellow, red), "sun"), rj]
        ],
        "Contravariance",
        "Changing the argument by Flip has the same effect as precomposing the recipe with Flip. The law is eval(f ∘ h, t) = eval(f, h(t)). Turn Book and New Call implement its two sides."
      ),
      delivery(
        "Midnight switch",
        "Change only the day page!",
        "Pages takes the book apart, day first.",
        5,
        ["turn", "side", "pages", "write", "mirror"],
        [
          [recipe(red, blue), recipe(blue, blue)],
          [recipe(blue, yellow), recipe(yellow, yellow)],
          [recipe(yellow, yellow), recipe(red, yellow)]
        ],
        "Transport across an isomorphism",
        "Convert the recipe to its two evaluations, act on a coordinate and rebuild it. The inverse conversions ensure no other page changes. The targets test every starting day flavor."
      ),
      delivery(
        "The last call",
        "Make the starry night cakes!",
        "Give every fruit its own two-page cake book.",
        5,
        ["bake", "write", "twin", "side", "jam"],
        everyFruit([recipe(rc, bc), recipe(bc, yc), recipe(yc, rc)]),
        "Product–exponential adjunction",
        "The same six outcomes specify a map Fruit × Time → Cake or Fruit → Cake^Time. Writing and reading realize the hom-set bijection. Postcomposition by baking is natural in the answer object."
      )
    ]
  ];
  var levels = chapters.flat();
  var perChapter = chapters[0].length;
  var worldOf = (index2) => Math.floor(index2 / perChapter);

  // src/stamps.ts
  function stamp(name, art2, tint, rule, sample, tip, need) {
    return { name, art: art2, tint, rule, tip, need, sample };
  }
  var day2 = (x) => isAtom(x) ? ribbon("sun", x) : void 0;
  var night2 = (x) => isAtom(x) ? ribbon("moon", x) : void 0;
  var picnic = pair("berry", "blueberry");
  var late = ribbon("moon", "berry");
  var plan = { kind: "recipe", sun: "berry", moon: "lemon" };
  var timesTwo = (x) => isAtom(x) ? twin(x) : void 0;
  var basketize = (x) => isAtom(x) || isBasket(x) && x.gifts.every(isAtom) ? wrap(x) : void 0;
  var underMoon = (f) => (x) => isRibbon(x) ? x.time === "sun" ? x : then(f, night2)(x.gift) : void 0;
  var stamps = {
    grow: stamp(
      "Grow",
      "sprout",
      "green",
      grow,
      "seed",
      "A seed grows into a sprout.",
      "a seed"
    ),
    berry: stamp(
      "Berry",
      "berry",
      "red",
      ripen,
      "sprout",
      "A sprout grows a strawberry.",
      "a sprout"
    ),
    bloom: stamp(
      "Bloom",
      "flower",
      "pink",
      bloom,
      "sprout",
      "A sprout grows a pink flower.",
      "a sprout"
    ),
    jam: stamp(
      "Jam",
      "red-jam",
      "red",
      jam,
      "blueberry",
      "Turn each fruit into jam.",
      "fresh fruit"
    ),
    bake: stamp(
      "Bake",
      "red-cake",
      "pink",
      bake,
      "lemon-jam",
      "Bake each jar of jam into a cake.",
      "jam"
    ),
    harvest: stamp(
      "Harvest",
      "harvest",
      "gold",
      then(grow, ripen),
      "seed",
      "Grow a strawberry straight from a seed.",
      "a seed"
    ),
    next: stamp(
      "Next",
      "cycle",
      "blue",
      next,
      "berry",
      "Strawberry, blueberry, lemon, and back!",
      "fruit, jam or cake"
    ),
    mirror: stamp(
      "Mirror",
      "mirror",
      "violet",
      mirror,
      "berry",
      "Trade red and blue. Lemon stays lemon.",
      "fruit, jam or cake"
    ),
    twin: stamp(
      "Twin",
      "twin",
      "green",
      timesTwo,
      "berry",
      "Make a pair of the same thing.",
      "one loose gift"
    ),
    swap: stamp(
      "Swap",
      "swap",
      "blue",
      swap,
      picnic,
      "Trade the two sides of a pair.",
      "a pair"
    ),
    left: stamp(
      "Left",
      "left",
      "gold",
      first,
      picnic,
      "Keep only the gift on the left.",
      "a pair"
    ),
    right: stamp(
      "Right",
      "right",
      "aqua",
      second,
      picnic,
      "Keep only the gift on the right.",
      "a pair"
    ),
    side: stamp(
      "Right Next",
      "side",
      "blue",
      both(identity, next),
      pair("berry", "berry"),
      "Change just the flavor on the right.",
      "a pair with a treat on the right"
    ),
    sideBake: stamp(
      "Right Bake",
      "sideBake",
      "pink",
      both(identity, bake),
      pair("berry", "blue-jam"),
      "Bake just the jam on the right.",
      "jam on the right"
    ),
    sideJam: stamp(
      "Right Jam",
      "sideJam",
      "red",
      both(identity, jam),
      picnic,
      "Make jam on the right side only.",
      "fruit on the right"
    ),
    day: stamp(
      "Day",
      "sun",
      "gold",
      day2,
      "berry",
      "Tie a sun ribbon on one gift.",
      "one loose gift"
    ),
    night: stamp(
      "Night",
      "moon",
      "violet",
      night2,
      "lemon",
      "Tie a moon ribbon on one gift.",
      "one loose gift"
    ),
    untie: stamp(
      "Untie",
      "bow",
      "red",
      choose2(identity, identity),
      late,
      "Remove the sun or moon ribbon.",
      "a gift with a ribbon"
    ),
    switch: stamp(
      "Switch",
      "sunmoon",
      "blue",
      (x) => isRibbon(x) ? ribbon(flip(x.time), x.gift) : void 0,
      late,
      "Trade sun and moon ribbons.",
      "a gift with a ribbon"
    ),
    moonNext: stamp(
      "Moon Next",
      "moonNext",
      "violet",
      underMoon(next),
      late,
      "Change flavor only under a moon ribbon.",
      "a sun or moon gift"
    ),
    moonMirror: stamp(
      "Moon Glass",
      "moonMirror",
      "violet",
      underMoon(mirror),
      late,
      "Mirror red and blue under a moon ribbon only.",
      "a gift with a ribbon"
    ),
    dawn: stamp(
      "Sunrise",
      "dawn",
      "gold",
      choose2(identity, next),
      late,
      "Untie both kinds. Move moon gifts one flavor on.",
      "a gift with a ribbon"
    ),
    bundle: stamp(
      "Share",
      "bundle",
      "pink",
      bundle,
      pair(late, "lemon"),
      "Share the left ribbon with the whole pair.",
      "a ribbon on the left"
    ),
    unbundle: stamp(
      "Slide",
      "unbundle",
      "aqua",
      unbundle,
      ribbon("sun", picnic),
      "Slide a shared ribbon to the left gift.",
      "a ribbon around a pair"
    ),
    still: stamp(
      "Still",
      "still",
      "gold",
      (x) => isAtom(x) ? still(x) : void 0,
      "lemon",
      "Add a star if Mirror keeps this treat the same.",
      "a treat that Mirror leaves alone"
    ),
    match: stamp(
      "Match",
      "match",
      "green",
      match,
      pair("lemon", "lemon-jam"),
      "Give a star to a pair with matching flavors.",
      "two treats of the same flavor"
    ),
    sort: stamp(
      "Sort",
      "sort",
      "gold",
      sort,
      "berry",
      "Both berries get a moon. Lemons get a sun.",
      "one fresh fruit"
    ),
    flip: stamp(
      "Flip",
      "sunmoon",
      "violet",
      (x) => isTime(x) ? flip(x) : void 0,
      "sun",
      "Turn a sun into a moon or a moon into a sun.",
      "a sun or a moon"
    ),
    wrap: stamp(
      "Pack",
      "basket",
      "gold",
      basketize,
      "blueberry",
      "Put the whole gift in one basket.",
      "a loose gift or a flat basket"
    ),
    pour: stamp(
      "Pour",
      "pour",
      "pink",
      pour,
      wrap(wrap("berry")),
      "Empty the little baskets into the big one.",
      "baskets inside a basket"
    ),
    reverse: stamp(
      "Reverse",
      "reverse",
      "blue",
      reverse,
      scoop("berry"),
      "Reverse the order in the big basket.",
      "a basket"
    ),
    scoop: stamp(
      "Scoop",
      "scoop",
      "green",
      scoop,
      "lemon",
      "Pack a fruit with the next flavor.",
      "one fruit"
    ),
    scoops: stamp(
      "Scoop All",
      "scoops",
      "aqua",
      mapList(scoop),
      scoop("berry"),
      "Give each fruit its own two-fruit basket.",
      "a basket of fresh fruit"
    ),
    inner: stamp(
      "Tumble",
      "tumble",
      "violet",
      mapList(reverse),
      wrap(scoop("berry")),
      "Reverse each little basket separately.",
      "baskets inside a basket"
    ),
    write: stamp(
      "Write",
      "book",
      "red",
      (x) => isPair(x) && isAtom(x.left) && isAtom(x.right) ? write(x) : void 0,
      picnic,
      "Make a book. Left is day, right is night.",
      "two loose gifts"
    ),
    pages: stamp(
      "Pages",
      "pages",
      "aqua",
      pages,
      plan,
      "Take both gifts out, day first.",
      "a book"
    ),
    turn: stamp(
      "Turn",
      "turn",
      "blue",
      turnPage,
      plan,
      "Swap the day and night pages.",
      "a book"
    ),
    addDay: stamp(
      "Day Call",
      "sun",
      "gold",
      (x) => isRecipe(x) ? pair(x, "sun") : void 0,
      plan,
      "Ask for the day page.",
      "a book"
    ),
    addNight: stamp(
      "Night Call",
      "moon",
      "violet",
      (x) => isRecipe(x) ? pair(x, "moon") : void 0,
      plan,
      "Ask for the night page.",
      "a book"
    ),
    read: stamp(
      "Read",
      "read",
      "green",
      read,
      pair(plan, "moon"),
      "Get the page the sun or moon asks for.",
      "a book on the left and sun or moon on the right"
    ),
    change: stamp(
      "Turn Book",
      "turn",
      "blue",
      both(turnPage, identity),
      pair(plan, "sun"),
      "Turn the pages, keeping the same request.",
      "a book on the left"
    ),
    clock: stamp(
      "New Call",
      "sunmoon",
      "gold",
      both(identity, (x) => isTime(x) ? flip(x) : void 0),
      pair(plan, "sun"),
      "Keep the book and switch the request.",
      "a sun or moon on the right"
    )
  };
  function countTreats(p) {
    return isBasket(p) ? p.gifts.reduce((n, x) => n + countTreats(x), 0) : 1;
  }
  function fits(p) {
    if (isAtom(p)) return true;
    if (isBasket(p)) return p.gifts.length <= 4 && countTreats(p) <= 4 && p.gifts.every(fits);
    if (isPair(p)) return fits(p.left) && fits(p.right);
    if (isRecipe(p)) return fits(p.sun) && fits(p.moon);
    return fits(p.gift);
  }

  // src/draw.ts
  var art = (name) => typeof PUFF_ART === "undefined" ? "assets/art/" + name + ".webp" : PUFF_ART[name];
  var pic = (name, cls = "") => '<img draggable="false" src="' + art(name) + '" class="' + cls + '" alt="">';
  function escape(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;").replace(/>/g, "&gt;");
  }
  var at = (selector) => document.querySelector(selector);
  var all = (selector) => Array.from(document.querySelectorAll(selector));
  function aspect(p) {
    if (isAtom(p)) return 1;
    if (isPair(p)) return (aspect(p.left) + aspect(p.right)) * 0.93;
    if (isRibbon(p)) return aspect(p.gift) + 0.14;
    if (isBasket(p)) return Math.max(1.18, 0.34 + p.gifts.reduce((n, x) => n + aspect(x), 0) * 0.68);
    if (isRecipe(p)) return 1.69;
    return aspect(p.gift) + 0.12;
  }
  function contents(p) {
    if (isAtom(p)) return pic(p);
    if (isPair(p)) return '<span class="pair">' + item(p.left) + "<i></i>" + item(p.right) + "</span>";
    if (isRibbon(p)) return '<span class="tag ' + p.time + '">' + item(p.gift) + '<span class="seal">' + pic(p.time) + "</span></span>";
    if (isRecipe(p)) return '<span class="pages"><span>' + pic("sun") + item(p.sun) + "</span><span>" + pic("moon") + item(p.moon) + "</span></span>";
    if (isBasket(p)) return '<span class="basket">' + p.gifts.map(item).join("") + "</span>";
    return '<span class="marked">' + item(p.gift) + '<span class="seal">' + pic("star") + "</span></span>";
  }
  function item(p) {
    return '<span class="item" style="--ratio:' + aspect(p) + '">' + contents(p) + "</span>";
  }
  function present(p) {
    return '<span class="present" role="img" aria-label="' + escape(describe(p)) + '">' + item(p) + "</span>";
  }
  function paperPath() {
    let d = "M10 3";
    for (let i = 0; i < 8; i++) d += "H" + (15 + 12 * i) + "a3 3 0 0 0 6 0";
    d += "H110Q117 3 117 10";
    for (let i = 0; i < 10; i++) d += "V" + (15 + 12 * i) + "a3 3 0 0 0 0 6";
    d += "V134Q117 141 110 141";
    for (let i = 0; i < 8; i++) d += "H" + (105 - 12 * i) + "a3 3 0 0 0 -6 0";
    d += "H10Q3 141 3 134";
    for (let i = 0; i < 10; i++) d += "V" + (129 - 12 * i) + "a3 3 0 0 0 0 -6";
    return d + "V10Q3 3 10 3Z";
  }
  var paper = '<svg class="paper" viewBox="0 0 120 144" aria-hidden="true"><path fill="#fffcdf" stroke="#764d35" stroke-width="1.65" stroke-linejoin="round" d="' + paperPath() + '"/><rect x="10" y="10" width="100" height="124" rx="6.5" class="frame"/><rect x="13" y="13" width="94" height="118" rx="4.5" fill="none" stroke="#fff9de" stroke-width="1.25"/></svg>';
  var spark = '<svg viewBox="0 0 24 24" class="spark" aria-hidden="true"><path d="M12 0 C14 9 15 10 24 12 C15 14 14 15 12 24 C10 15 9 14 0 12 C9 10 10 9 12 0Z" fill="currentColor"/></svg>';
  var arrow = (shape) => {
    const lines = {
      right: "M6 24h34M26 10l14 14-14 14",
      left: "M42 24H8M22 10L8 24l14 14",
      swap: "M7 15h34L31 5M41 33H7l10 10",
      reverse: "M16 7C35 -2 52 26 33 40S-3 35 8 14M5 27l3-13 12 5",
      check: "M7 24l12 11L41 11",
      close: "M10 10l28 28M38 10L10 38",
      plus: "M24 6v36M6 24h36"
    };
    return '<svg aria-hidden="true" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="' + (shape === "plus" ? 9 : 6.5) + '" stroke-linejoin="round" stroke-linecap="round"><path d="' + lines[shape] + '"/></svg>';
  };
  function icon(name) {
    const duet = (a, b4, sign = "") => '<span class="duet">' + pic(a) + pic(b4) + sign + "</span>";
    const badged = (art2, badge) => '<span class="badged">' + pic(art2) + "<i>" + badge + "</i></span>";
    switch (name) {
      case "harvest":
        return badged("berry", pic("sprout"));
      case "cycle":
        return '<span class="cycle">' + arrow("reverse") + pic("berry") + pic("blueberry") + pic("lemon") + "</span>";
      case "twin":
        return duet("berry", "berry");
      case "swap":
        return duet("berry", "blueberry", arrow("swap"));
      case "left":
        return badged("berry", arrow("left"));
      case "right":
        return badged("blueberry", arrow("right"));
      case "side":
        return badged("blueberry", arrow("right"));
      case "sideJam":
        return badged("red-jam", arrow("right"));
      case "sideBake":
        return badged("red-cake", arrow("right"));
      case "sunmoon":
        return duet("sun", "moon", arrow("swap"));
      case "moonNext":
        return badged("moon", arrow("reverse"));
      case "moonMirror":
        return badged("mirror", pic("moon"));
      case "dawn":
        return badged("sun", pic("bow"));
      case "bundle":
        return badged("bow", pic("sun"));
      case "unbundle":
        return badged("bow", arrow("left"));
      case "still":
        return badged("mirror", pic("star"));
      case "match":
        return badged("star", pic("berry"));
      case "sort":
        return badged("moon", pic("lemon"));
      case "pour":
        return '<span class="pour">' + badged("basket", pic("blueberry")) + "</span>";
      case "scoop":
        return badged("basket", pic("lemon"));
      case "scoops":
        return duet("basket", "basket");
      case "reverse":
        return badged("basket", arrow("swap"));
      case "tumble":
        return duet("basket", "basket", arrow("swap"));
      case "turn":
        return badged("book", arrow("reverse"));
      case "read":
        return badged("book", pic("sun"));
      case "pages":
        return badged("book", arrow("right"));
      default:
        return pic(name);
    }
  }
  function tile(id) {
    const s = stamps[id], name = word(s.name);
    return '<span class="stamp ' + s.tint + '">' + paper + '<span class="scenelet">' + spark + spark + '<span class="motif">' + icon(s.art) + '</span></span><span class="stamp-name" style="--label:' + (name.length < 6 ? 18.7 : Math.min(17.5, (lang() === "he" ? 116 : 132) / name.length)) + 'cqw">' + name + "</span></span>";
  }

  // src/flight.ts
  var emptyRoute = (level2) => Array(level2.slots).fill(null);
  var cost = (route2) => route2.filter(Boolean).length;
  function step(before, cloud) {
    const result = cloud ? stamps[cloud].rule(before) : before;
    if (!result) return { before, reason: "shape" };
    if (!fits(result)) return { before, reason: "size" };
    return { before, after: result };
  }
  function evaluate(start2, route2) {
    const stops = [];
    let p = start2;
    for (const cloud of route2) {
      const stop = step(p, cloud);
      stops.push(stop);
      if (!stop.after) return { stops, result: void 0, blocked: stops.length - 1 };
      p = stop.after;
    }
    return { stops, result: p, blocked: -1 };
  }
  function travel(start2, goal, route2) {
    const run = evaluate(start2, route2);
    return { ...run, correct: run.result !== void 0 && same(run.result, goal) };
  }
  function trips(level2, route2) {
    return level2.orders.map(([start2, goal]) => travel(start2, goal, route2));
  }
  function solves(level2, route2) {
    return route2.length === level2.slots && route2.every((id) => !id || level2.deck.includes(id)) && trips(level2, route2).every((t) => t.correct);
  }
  function stateKey(parcels) {
    return JSON.stringify(parcels);
  }
  function transition(parcels, cloud) {
    if (!cloud) return parcels;
    const next2 = [];
    for (const p of parcels) {
      const result = step(p, cloud).after;
      if (!result) return;
      next2.push(result);
    }
    return next2;
  }
  function solve(level2, placed = emptyRoute(level2)) {
    const start2 = level2.orders.map(([x]) => x);
    const target = stateKey(level2.orders.map(([, goal]) => goal));
    let paths = /* @__PURE__ */ new Map();
    paths.set(stateKey(start2), { route: [], price: 0, values: start2 });
    const n = level2.slots, ink = n * n + 1, change = (n + 1) * ink;
    for (let i = 0; i < n; i++) {
      const candidates = /* @__PURE__ */ new Map();
      for (const { route: route2, values, price } of paths.values()) {
        for (const id of [...level2.deck, null]) {
          const next2 = transition(values, id);
          if (!next2) continue;
          const penalty = (placed[i] && placed[i] !== id ? change : 0) + (id ? ink + i : 0);
          const key3 = stateKey(next2);
          const old = candidates.get(key3);
          if (old && old.price <= price + penalty) continue;
          candidates.set(key3, { route: [...route2, id], values: next2, price: price + penalty });
        }
      }
      paths = candidates;
    }
    return paths.get(target)?.route;
  }
  var goals = /* @__PURE__ */ new WeakMap();
  function par(level2) {
    if (!goals.has(level2)) {
      const route2 = solve(level2);
      if (!route2) throw new Error("No route for " + level2.title);
      goals.set(level2, cost(route2));
    }
    return goals.get(level2);
  }
  function hint(level2, placed) {
    const plan2 = solve(level2, placed);
    if (!plan2) throw new Error("No route for " + level2.title);
    const index2 = plan2.findIndex((c, i) => placed[i] !== c);
    return index2 === -1 ? "ready" : { index: index2, stamp: plan2[index2] };
  }

  // src/scene.ts
  var layout = { scale: 1, w: 0, h: 0, phone: false, points: [] };
  var empty = '<span class="space"><svg class="seam" viewBox="0 0 120 144" aria-hidden="true"><rect x="7" y="7" width="106" height="130" rx="17"/></svg>' + arrow("plus") + "</span>";
  function scenery(world) {
    let scene = pic("cloud", "wisp wisp-a") + pic("cloud", "wisp wisp-b") + pic("cloud", "wisp wisp-c");
    if (world === 0 || world === 1) scene += pic("balloon", "balloon");
    if (world === 0 || world === 2) scene += pic("lighthouse", "distant");
    const stars2 = [
      [9, 19, 16],
      [19, 36, 20],
      [25, 51, 14],
      [33, 28, 25],
      [43, 22, 12],
      [52, 49, 16],
      [64, 30, 19],
      [79, 51, 12],
      [87, 19, 24],
      [69, 61, 20],
      [28, 65, 13],
      [61, 57, 9],
      [81, 33, 10]
    ];
    stars2.forEach(([x, y4, w], i) => {
      scene += spark.replace("<svg", '<svg style="left:' + x + "%;top:" + y4 + "%;width:" + w + "px;animation-delay:-" + (i * 2.37).toFixed(2) + 's"');
    });
    at("#scenery").innerHTML = scene;
  }
  function setScene(level2, index2, label2 = word("Delivery {n}", { n: index2 + 1 })) {
    const world = worldOf(index2), island = islands[world];
    at("#particles").replaceChildren();
    at("#game").dataset.world = String(world);
    at("#game").dataset.length = String(level2.slots);
    at("#sky").style.backgroundImage = "url(" + art(island.sky) + ")";
    at("#number").textContent = label2;
    at("#mission").textContent = word(level2.mission);
    at("#pal-image").src = art(island.pal.toLowerCase());
    at("#pal").setAttribute("aria-label", word("{pal} is waiting for a gift", { pal: word(island.pal) }));
    scenery(world);
    at("#clouds").innerHTML = Array.from({ length: level2.slots }, (_, i) => '<button class="stop" data-slot="' + i + '">' + pic("pad", "cloud-base") + '<span class="payload"></span></button>').join("");
    const n = level2.deck.length;
    at("#deck").innerHTML = level2.deck.map((id, i) => {
      const s = stamps[id];
      const angle = (i - (n - 1) / 2) * (n === 3 ? 4 : 2);
      return '<button class="card" data-stamp="' + id + '" style="--angle:' + angle + 'deg" aria-label="' + escape(word(s.name) + ". " + word(s.tip)) + '">' + tile(id) + "</button>";
    }).join("");
    resize();
  }
  function position(el, x, y4) {
    el.style.left = x + "px";
    el.style.top = y4 + "px";
  }
  function setBubble(el, size, phone, max) {
    const ratio = Number(el.dataset.ratio || "1");
    el.style.setProperty("--bw", Math.min(max, size * (1.16 + (ratio - 1) * 0.65)) + "px");
    el.style.setProperty("--bh", (ratio > 2 ? size * 0.91 : size) + "px");
    el.style.setProperty("--gap", (phone ? 16 : 31) + "px");
  }
  function resize() {
    const game2 = at("#game");
    const width = game2.clientWidth, height = game2.clientHeight;
    if (!width || !height) return;
    const phone = width / height < 1.12;
    const s = phone ? Math.min(width / 420, height / 918) : Math.min(width / 1370, height / 812);
    const w = width / s, h = height / s;
    const stage = at("#stage");
    game2.classList.toggle("portrait", phone);
    game2.classList.toggle("compact", s < 0.69);
    stage.style.setProperty("--scale", String(s));
    stage.style.width = w + "px";
    stage.style.height = h + "px";
    const cards = all(".card");
    const many = cards.length;
    for (const card of cards) {
      const size2 = phone ? Math.min(many === 3 ? 110 : 107, w * (0.96 / many - 0.018)) : Math.min(many === 3 ? 148 : many === 4 ? 138 : 127, (w - 640) / many);
      card.style.width = size2 + "px";
    }
    const n = all(".stop").length;
    const fieldW = Math.min(w, phone ? 710 : 1750);
    const multi = !at("#multi").hidden;
    const base = h - at("#bench").offsetHeight;
    const points = [];
    const floor = base - (phone ? multi ? 96 : 116 : 124);
    const inset = phone ? fieldW * 0.167 : (n < 4 ? 0.166 : 0.142) * fieldW;
    const x = (w - fieldW) / 2 + inset;
    const land = phone ? Math.min(335, fieldW * 0.55) : Math.min(fieldW * (n < 4 ? 0.269 : 0.228), 456);
    const buddy = phone ? Math.min(fieldW * 0.245, 113) : Math.min(n < 4 ? 193 : 167, land * 0.55);
    const gift = phone ? Math.min(fieldW * 0.156, 77) : n < 4 ? 114 : 104;
    const head = phone ? at("#mission").offsetHeight + (multi ? 175 : 134) : multi ? 211 : 153;
    const start2 = { x: x + buddy * 0.18, y: floor - buddy * 0.43 };
    for (let i = 0; i < 2; i++) {
      const end = at(i ? "#finish" : "#start");
      position(end, i ? w - x : x, floor - (i && !phone ? 16 : 0));
      end.style.setProperty("--land", land + "px");
      end.style.setProperty("--buddy", buddy * (i ? 0.91 : 1) + "px");
      const bubble = at(i ? "#to" : "#from");
      const roomy = Number(bubble.dataset.ratio ?? 1) > 2;
      const align = (i ? -0.09 : 0.13) * buddy;
      const offset = !phone && roomy ? (i ? 1 : -1) * (n >= 4 ? 23 : 12) : align;
      end.style.setProperty("--bx", offset + "px");
      setBubble(bubble, gift, phone, phone ? inset * 2 - 5 : 273);
    }
    points.push(start2);
    const span = phone ? n === 2 ? 0.355 : n === 3 ? 0.59 : n === 4 ? 0.72 : n === 5 ? 0.78 : 0.832 : n === 2 ? 0.244 : n === 3 ? 0.332 : n === 4 ? 0.416 : n === 5 ? 0.445 : 0.45;
    const dx = span * fieldW / (n - 1);
    const size = phone ? Math.min([0, 0, 83, 73, 66, 62, 54][n], dx * 0.75) : Math.min([0, 0, 127, 115, 105, 96, 88][n], dx * 0.69);
    const baseline = phone ? Math.max(head + size * 0.64 + 12, head + (floor - head - buddy - gift - 15) * 0.42) : head + (floor - head) * 0.51;
    const offsets = (phone ? [[], [], multi ? [3, -9] : [12, -12], multi ? [2, 32, 2] : [17, -23, 17], [13, -13, -13, 13], [18, -18, 18, -18, 18], [21, -19, 15, -19, 15, -19]] : [[], [], [23, -24], [29, -38, 20], [29, -33, -25, 30], [31, -26, 21, -30, 27], [29, -27, 26, -27, 26, -27]])[n];
    all(".stop").forEach((slot, i) => {
      const px = w / 2 + (i - (n - 1) / 2) * dx;
      const py = baseline + offsets[i];
      slot.style.setProperty("--size", size + "px");
      position(slot, px, py);
      points.push({ x: px, y: py });
    });
    points.push({ x: w - start2.x, y: start2.y - (phone ? 0 : 16) });
    Object.assign(layout, { scale: s, w, h, phone, points });
    stage.style.setProperty("--flyer", (phone ? 101 : 171) + "px");
    drawTrail();
  }
  function segment(i) {
    const { points, phone } = layout;
    const a = points[i], d = points[i + 1];
    const dx = d.x - a.x;
    const end = i === points.length - 2;
    const bend = i === 0 || end ? phone ? 0 : 15 : phone ? -7 : -30;
    const b4 = { x: a.x + dx * 0.45, y: a.y + bend };
    const c = { x: d.x - dx * 0.45, y: d.y + bend };
    if (phone && i === 0) {
      b4.x = layout.w * 0.47;
      b4.y -= 55;
      c.x = a.x + 62;
      c.y += 75;
    }
    if (phone && end) {
      c.x = layout.w * 0.53;
      c.y -= 55;
      b4.x = d.x - 62;
      b4.y += 75;
    }
    return [a, b4, c, d];
  }
  function along(i, t) {
    const pts = segment(i);
    const u = 1 - t;
    const blend = (axis) => u ** 3 * pts[0][axis] + 3 * u * u * t * pts[1][axis] + 3 * u * t * t * pts[2][axis] + t ** 3 * pts[3][axis];
    return { x: blend("x"), y: blend("y") };
  }
  function drawTrail() {
    const { w, h, points, phone } = layout;
    const svg = at("#trail");
    svg.setAttribute("viewBox", "0 0 " + w + " " + h);
    let path = "M" + points[0].x + " " + points[0].y;
    for (let i = 0; i + 1 < points.length; i++) {
      const [, b4, c, d] = segment(i);
      path += "C" + b4.x + " " + b4.y + " " + c.x + " " + c.y + " " + d.x + " " + d.y;
    }
    const tip = along(points.length - 2, phone ? 0.57 : 0.59);
    const tip2 = along(points.length - 2, phone ? 0.59 : 0.61);
    const a = Math.atan2(tip2.y - tip.y, tip2.x - tip.x) * 180 / Math.PI;
    svg.innerHTML = '<path d="' + path + '" class="path"/><path class="chevron" transform="translate(' + tip.x + " " + tip.y + ") rotate(" + a + ") scale(" + (phone ? 0.69 : 1) + ')" d="M-13 -13L1 0L-13 13"/>';
  }
  function drawRoute(level2, route2, selected2, order2, active = -1) {
    const flights = trips(level2, route2), result = flights[order2];
    const [from, to] = level2.orders[order2];
    for (const [i, p] of [from, to].entries()) {
      const el = at(i ? "#to" : "#from");
      el.dataset.ratio = String(aspect(p));
      el.innerHTML = present(p);
      el.setAttribute("aria-label", word(i ? "Wish, {gift}. See orders." : "Pip has, {gift}. See orders.", { gift: describe(p) }));
    }
    at("#multi").hidden = level2.orders.length <= 1;
    if (level2.orders.length > 1) {
      at("#multi").innerHTML = '<button data-do="prev" aria-label="' + word("Previous wish") + '">' + arrow("left") + '</button><button data-do="orders">' + word("Wish {n} of {m}", { n: order2 + 1, m: level2.orders.length }) + (result.correct ? '<span class="done">' + arrow("check") + "</span>" : "") + '</button><button data-do="next" aria-label="' + word("Next wish") + '">' + arrow("right") + "</button>";
    }
    all(".stop").forEach((el, i) => {
      const id = route2[i], stop = result.stops[i];
      el.classList.toggle("selected", i === selected2);
      el.classList.toggle("blocked", result.blocked === i);
      el.classList.toggle("beyond", !stop);
      el.classList.toggle("just-set", i === active);
      el.setAttribute("aria-pressed", String(i === selected2));
      let label2 = word("Cloud {n}.", { n: i + 1 }) + " ";
      let content = empty;
      if (id) {
        content = tile(id);
        label2 += word(stamps[id].name) + ". ";
        if (stop?.after) {
          const width = 49 + (aspect(stop.after) - 1) * 35;
          content += '<span class="outcome" style="--out:' + width + '%">' + present(stop.after) + "</span>";
          label2 += word("Makes {gift}.", { gift: describe(stop.after) }) + " ";
        } else if (stop) {
          content += '<span class="outcome bad" style="--out:45%">' + arrow("close") + "</span>";
          label2 += word("Needs {need}.", { need: word(stamps[id].need) }) + " ";
        }
        label2 += word("Tap to remove.");
      } else label2 += word("Empty. Tap to choose this cloud.");
      el.querySelector(".payload").innerHTML = content;
      el.setAttribute("aria-label", label2);
    });
    at("#fly").classList.toggle("ready", flights.every((t) => t.correct));
    resize();
  }
  function note(message, kind = "") {
    at("#note").textContent = message;
    at("#note").className = kind;
  }
  function announce(message) {
    at("#live").textContent = message;
  }

  // src/express.ts
  var [r, b, y] = fruits;
  var trio = [pair(r, b), pair(b, y), pair(y, r)];
  var tunes = [
    {
      start: trio,
      deck: ["swap", "mirror", "side", "next", "sideJam"],
      finish: isPair,
      lesson: "Simultaneous equations",
      math: "A single word in the generating maps must solve three equations at once. Products let you change one coordinate or both. Interchanging coordinates conjugates a right-side action into a left-side one."
    },
    {
      start: [ribbon("moon", pair(r, b)), ribbon("sun", pair(r, b)), ribbon("moon", pair(b, y))],
      deck: ["switch", "unbundle", "side", "dawn", "swap"],
      finish: isPair,
      lesson: "Distributive law",
      math: "A case distinction on the whole pair and one on only its first element can be related by distributivity. Timing matters. Test a route against both possible tags."
    },
    {
      start: [basket(r, b), basket(y, r), basket(b, y)],
      deck: ["next", "mirror", "scoops", "pour", "jam"],
      finish: (x) => isBasket(x) && x.gifts.length === 4 && x.gifts.every((x2) => !isBasket(x2)),
      lesson: "Words and lists",
      math: "A fruit-to-list rule extends to words by concatenation. A flavor permutation can act before branching or afterward. Only maps that respect the branching rule commute with it."
    },
    {
      start: [recipe(r, r), recipe(r, y), recipe(b, y)],
      deck: ["pages", "side", "turn", "write", "mirror"],
      finish: isRecipe,
      lesson: "Covariance and contravariance",
      math: "The recipe type is a hom-set. A change of time precomposes a recipe, while a change of flavor postcomposes it. The two actions commute. Updates to individual pages need more care."
    },
    {
      start: [...fruits],
      deck: ["twin", "sideJam", "swap", "side", "sideBake"],
      finish: isPair,
      lesson: "A universal pairing",
      math: "All possible starting fruits are tested. Matching each desired coordinate pins down the entire map by the universal property of the product."
    },
    {
      start: [pair(y, r), pair(b, b), pair(r, b)],
      deck: ["side", "mirror", "swap", "next", "write"],
      finish: isRecipe,
      lesson: "Finite exponentials",
      math: "The two pages give a complete table for a function out of the two times. This challenge constructs a map into a function space using its two evaluations."
    }
  ];
  function reachable(t) {
    const seen = /* @__PURE__ */ new Set([stateKey(t.start)]);
    let current = [t.start];
    const choices = [];
    for (let depth = 1; depth <= 6 && current.length; depth++) {
      const following = [];
      for (const row of current) for (const id of t.deck) {
        const values = transition(row, id);
        if (!values) continue;
        const key3 = stateKey(values);
        if (seen.has(key3)) continue;
        seen.add(key3);
        following.push(values);
        if (depth >= 5 && values.every(t.finish)) choices.push({ depth, values });
      }
      current = following;
    }
    return choices;
  }
  var catalog;
  function expressMail() {
    if (catalog) return catalog;
    const worlds = [1, 2, 4, 5, 1, 5];
    const mail = tunes.flatMap((t, i) => {
      const bank = reachable(t);
      return bank.map(({ depth, values }, j) => {
        const orders = t.start.map((x, k) => [x, values[k]]);
        const level2 = {
          title: "Express",
          mission: "Match all three wishes!",
          clue: "Tap a gift to compare the three wishes.",
          slots: depth,
          deck: t.deck,
          orders,
          lesson: t.lesson,
          math: t.math
        };
        return { position: j / bank.length, world: worlds[i], level: level2 };
      });
    });
    mail.sort((a, b4) => a.position - b4.position);
    mail.forEach(({ level: level2 }, i) => {
      level2.title = "Express " + (i + 1);
    });
    return catalog = mail;
  }

  // src/workshop.ts
  var stampLimit = 5;
  var [r2, b2, y2] = fruits;
  var kits = [
    { gifts: ["seed"], deck: ["grow", "bloom", "berry", "jam", "next"] },
    { gifts: [r2], deck: ["twin", "side", "sideJam", "swap", "next"] },
    { gifts: [ribbon("sun", r2), ribbon("moon", r2)], deck: ["switch", "moonNext", "untie", "jam", "bake"] },
    { gifts: [...fruits], deck: ["mirror", "next", "sort", "flip", "jam"] },
    { gifts: [basket(r2, b2)], deck: ["scoops", "inner", "pour", "jam", "reverse"] },
    { gifts: [recipe(r2, b2), recipe(y2, r2)], deck: ["turn", "addNight", "read", "jam", "bake"] }
  ];
  function draftGifts(world, path) {
    const kit2 = kits[world];
    if (!kit2 || path.length > stampLimit) return;
    let gifts = kit2.gifts;
    for (const id of path) {
      if (!kit2.deck.includes(id)) return;
      const next2 = transition(gifts, id);
      if (!next2) return;
      gifts = next2;
    }
    return gifts;
  }
  function makeLetter(world, path) {
    const wishes = draftGifts(world, path);
    if (!wishes) return;
    const { gifts, deck } = kits[world];
    if (wishes.every((p, i) => same(p, gifts[i]))) return;
    const orders = gifts.map((x, i) => [x, wishes[i]]);
    return {
      world,
      original: path.slice(),
      level: {
        title: "Friend mail",
        mission: wishes.length > 1 ? "Match every wish!" : "Make your friend’s gift!",
        clue: "Find a path to your friend’s wish.",
        slots: Math.max(2, path.length),
        deck,
        orders,
        lesson: "When do two routes agree?",
        math: "One player chose a composite. The other sees what it does to the starting gifts. Any path with the same outputs on those inputs wins. If the gifts cover the entire source set, this compares functions extensionally. A shorter path can denote the very same map."
      }
    };
  }

  // src/trails.ts
  var [r3, b3, y3] = fruits;
  var sun = (p) => ribbon("sun", p);
  var moon = (p) => ribbon("moon", p);
  var jars = ["lemon-jam", "red-jam", "blue-jam"];
  function challenge(gifts, top, bottom, reason, math) {
    return { gifts, paths: [top, bottom], reason, math };
  }
  var trails = [
    challenge(
      fruits,
      ["next", "jam"],
      ["jam", "next"],
      "Change the flavor first or last. You get the same jar!",
      "The three fruit points jointly detect equality. Jam intertwines the cyclic actions on fruits and jars."
    ),
    challenge(
      fruits,
      ["mirror", "jam"],
      ["next", "jam"],
      "Mirror and Next both send red to blue. What about the others?",
      "A single global element 1 → Fruit need not separate arrows. This pair agrees on exactly one element."
    ),
    challenge(
      jars,
      ["next", "next", "next"],
      ["mirror", "mirror"],
      "Three little turns and two flips both bring you home!",
      "A 3-cycle cubed and a transposition squared are the identity permutation."
    ),
    challenge(
      [pair(r3, r3), pair(y3, b3), pair(b3, b3)],
      ["left"],
      ["right"],
      "The sides can be different!",
      "The equalizer of the two projections is the diagonal. Every pair off the diagonal distinguishes them."
    ),
    challenge(
      fruits,
      ["next", "twin"],
      ["twin", "next"],
      "Twin makes two copies. Next changes both of them.",
      "Naturality of the diagonal gives (f × f) ∘ Δ = Δ ∘ f."
    ),
    challenge(
      [pair(r3, r3), pair(y3, y3), pair(b3, y3)],
      ["left", "twin"],
      ["swap", "swap"],
      "Copying the left side forgets the right one.",
      "The composite Δ ∘ π₁ is idempotent. Its image is the diagonal, on which it restricts to the identity."
    ),
    challenge(
      [moon(b3), sun(b3), sun(y3)],
      ["dawn"],
      ["untie"],
      "Sunrise changes moon gifts. Untie never does.",
      "The copairs [id, Next] and [id, id] agree on the first injection and differ on the second."
    ),
    challenge(
      [moon(b3), sun(r3), moon(y3)],
      ["switch", "jam", "untie"],
      ["untie", "jam"],
      "The ribbon comes off either way.",
      "The codiagonal is invariant under exchange of summands and natural in the payload."
    ),
    challenge(
      [moon(r3), sun(b3), moon(y3)],
      ["untie", "sort"],
      ["moonMirror", "untie", "sort"],
      "Both berries get a moon, even if they trade colors.",
      "The pushout of [id, id] and [id, Mirror] from Fruit + Fruit to two copies of Fruit is the two-sign quotient. Its two legs are both Sort. The shared sun injection forces the legs equal, and the moon injection forces them to coequalize Mirror."
    ),
    challenge(
      fruits,
      ["sort"],
      ["next", "sort", "flip"],
      "Only the strawberry gets two different signs.",
      "The characteristic functions agree on two points. Their equalizer is the inclusion of those two fruits."
    ),
    challenge(
      fruits,
      ["mirror", "next", "mirror"],
      ["next", "next"],
      "Flipping before and after a turn makes it go backwards.",
      "Conjugating the three-cycle by this reflection gives its inverse. The two generators act as the symmetric group on three letters."
    ),
    challenge(
      fruits,
      ["next", "sort"],
      ["mirror", "next", "sort"],
      "Try a berry. Mirror can change which fruit gets the sun.",
      "Next followed by Sort fails to factor through Sort. Its values on the two berries disagree."
    ),
    challenge(
      [basket(r3, y3), basket(y3, b3, r3), basket(b3)],
      ["jam", "reverse"],
      ["reverse", "jam"],
      "Jam changes the fruit. Reverse only moves it.",
      "Reversal is a natural automorphism of List. Each component commutes with the elementwise action of every map."
    ),
    challenge(
      [basket(basket(r3), basket(y3)), basket(basket(b3, y3), basket(r3)), basket(basket(y3, y3), basket(b3))],
      ["pour", "reverse"],
      ["reverse", "pour"],
      "Moving whole baskets leaves the fruit inside in place.",
      "At List List X, reversing the outer list generally differs from reversing the outer and each inner list before flattening."
    ),
    challenge(
      [basket(r3, b3), basket(y3, y3), basket(b3)],
      ["scoops", "inner", "pour"],
      ["scoops", "pour", "reverse"],
      "Tumble flips the small baskets. Reverse flips everything.",
      "Whiskering reversal inside differs from reversing the flattened result. Repeated equal blocks can conceal the difference."
    ),
    challenge(
      [pair(recipe(r3, b3), "sun"), pair(recipe(y3, b3), "moon"), pair(recipe(b3, r3), "moon")],
      ["change", "read"],
      ["clock", "read"],
      "Turn the book or change the call. You get the same page.",
      "Evaluation is dinatural in the argument. Precomposing a function by Flip agrees with evaluating at the flipped argument."
    ),
    challenge(
      [recipe(r3, r3), recipe(y3, y3), recipe(b3, r3)],
      ["turn", "addNight", "read"],
      ["addNight", "read"],
      "A book with two different pages gives it away.",
      "The two evaluation maps have the constant functions as their equalizer."
    ),
    challenge(
      [recipe("sun", "moon"), recipe(r3, b3), recipe("blue-jam", "lemon-jam")],
      ["turn", "addNight", "read"],
      ["addDay", "read"],
      "The old day page is the new night page!",
      "Both families are natural from Set(Time, –) to the identity. Apply them to the identity book on Time. Both pick sun. For any book f, naturality then forces both results to be f(sun). This is the covariant Yoneda lemma in action."
    )
  ];
  function compare(trail, index2) {
    const input = trail.gifts[index2];
    const outputs = trail.paths.map((path) => path.reduce((p, id) => {
      const result = step(p, id).after;
      if (!result) throw Error("Undefined trail step " + id);
      return result;
    }, input));
    return { outputs, equal: same(outputs[0], outputs[1]) };
  }
  function allMatch(t) {
    return t.gifts.every((_, i) => compare(t, i).equal);
  }
  function isAnswer(t, choice) {
    return choice === -1 ? allMatch(t) : !compare(t, choice).equal;
  }
  var Round = class {
    constructor(index2) {
      this.index = index2;
      __publicField(this, "trail");
      __publicField(this, "tested", /* @__PURE__ */ new Set());
      __publicField(this, "choice");
      __publicField(this, "score", 0);
      this.trail = trails[index2];
    }
    try(choice) {
      if (this.score && choice === -1) return;
      this.choice = choice;
      if (!this.score && isAnswer(this.trail, choice)) this.score = this.tested.size ? 1 : 2;
      this.tested.add(choice);
    }
  };

  // src/replies.ts
  var replies = [
    "A berry for our sky picnic!",
    "This will go behind my ear.",
    "I’ll save you a spoonful!",
    "Look! It matches the sky!",
    "Ooh, my nose just wrinkled!",
    "I’ll bring the jam to Honey!",
    "One for me and one for you!",
    "These two are best friends.",
    "My red one came back!",
    "Just the jar I was looking for!",
    "Every fruit has a little buddy!",
    "Cake in one paw, fruit in the other!",
    "Moon jam for a midnight snack!",
    "The ribbons traded places!",
    "I’ll leave crumbs for the birds.",
    "Even the moon gets a treat!",
    "Two gifts with one big bow!",
    "Let’s have breakfast in the clouds!",
    "My reflection did it too!",
    "Even my mirror loves lemons.",
    "They match! Have a star!",
    "Two suns! I’ll need a hat.",
    "I found the sunny blueberry!",
    "I’ll put these by the lake!",
    "My very own tiny lunch!",
    "Last jar gets the first spoon!",
    "Just right for my picnic rug!",
    "Four jars! I can share!",
    "They did little somersaults!",
    "I’ll bring the cakes!",
    "A page for each half of the sky!",
    "A bedtime cake! How did you know?",
    "I can make jam all night now!",
    "Oops! I held the book upside down.",
    "My night page is still here!",
    "Time for our sky picnic!"
  ];

  // src/semantics.ts
  var families2 = [fruits, jams, cakes];
  function variants(p) {
    if (isTime(p)) return [...times];
    if (isAtom(p)) return [...families2.find((xs) => xs.includes(p)) ?? [p]];
    if (isPair(p)) {
      const right = variants(p.right);
      return variants(p.left).flatMap((x) => right.map((y4) => pair(x, y4)));
    }
    if (isRecipe(p)) {
      const night3 = variants(p.moon);
      return variants(p.sun).flatMap((x) => night3.map((y4) => recipe(x, y4)));
    }
    if (isRibbon(p)) return times.flatMap((t) => variants(p.gift).map((x) => ribbon(t, x)));
    if (isBasket(p)) {
      let rows = [[]];
      for (const gift of p.gifts) {
        const choices = variants(gift);
        rows = rows.flatMap((row) => choices.map((x) => [...row, x]));
      }
      return rows.map((row) => basket(...row));
    }
    const check = isPair(p.gift) ? match : still;
    return variants(p.gift).flatMap((x) => check(x) ?? []);
  }
  function typeName(p) {
    if (isTime(p)) return "Time";
    if (isAtom(p)) {
      if (flavor(p) >= 0) return ["Fruit", "Jam", "Cake"][families2.findIndex((xs) => xs.includes(p))];
      return p[0].toUpperCase() + p.slice(1);
    }
    if (isPair(p)) return "(" + typeName(p.left) + " × " + typeName(p.right) + ")";
    if (isRecipe(p)) return "(" + typeName(p.sun) + " ^ Time)";
    if (isRibbon(p)) return "(" + typeName(p.gift) + " + " + typeName(p.gift) + ")";
    if (isBasket(p)) return "List(" + (p.gifts.length ? typeName(p.gifts[0]) : "X") + ")";
    if (isPair(p.gift)) return "Pullback(" + typeName(p.gift.left) + ", " + typeName(p.gift.right) + ")";
    return "Eq(id, Mirror)";
  }
  function lift(p, name) {
    if (isPair(p)) return "(" + lift(p.left, name) + " × " + lift(p.right, name) + ")";
    if (isRibbon(p)) return "(" + lift(p.gift, name) + " + " + lift(p.gift, name) + ")";
    if (isBasket(p)) return "List(" + (p.gifts.length ? lift(p.gifts[0], name) : name) + ")";
    if (isRecipe(p)) return "Set(Time, " + name + ")";
    return name;
  }
  var symbols = {
    grow: "seed ↦ sprout",
    berry: "sprout ↦ strawberry",
    bloom: "sprout ↦ flower",
    harvest: "Berry ∘ Grow",
    jam: "Jam",
    bake: "Bake",
    next: "Next",
    mirror: "Mirror",
    twin: "Δ",
    swap: "σ",
    left: "π₁",
    right: "π₂",
    side: "id × Next",
    sideJam: "id × Jam",
    sideBake: "id × Bake",
    day: "ι₁",
    night: "ι₂",
    untie: "[id, id]",
    switch: "[ι₂, ι₁]",
    moonNext: "id + Next",
    moonMirror: "id + Mirror",
    dawn: "[id, Next]",
    bundle: "Distribute",
    unbundle: "Distribute⁻¹",
    still: "Check fixed point",
    match: "Check equal flavors",
    sort: "Quotient by Mirror",
    flip: "sun ↔ moon",
    wrap: "η",
    pour: "μ",
    reverse: "ρ",
    scoop: "x ↦ [x, Next(x)]",
    scoops: "List(Scoop)",
    inner: "List(ρ)",
    write: "Pair to table",
    pages: "⟨eval at sun, eval at moon⟩",
    turn: "f ↦ f ∘ Flip",
    addDay: "⟨id, const sun⟩",
    addNight: "⟨id, const moon⟩",
    read: "eval",
    change: "(– ∘ Flip) × id",
    clock: "id × Flip"
  };
  function meaning(id, input) {
    if (!id) return "id";
    if (id === "jam" || id === "bake" || id === "next" || id === "mirror") return lift(input, stamps[id].name);
    if (id === "dawn" && isRibbon(input)) return "[id, " + lift(input.gift, "Next") + "]";
    return symbols[id];
  }
  function inspect(level2, route2) {
    const start2 = level2.orders[0][0];
    const domain = variants(start2);
    const example = solves(level2, route2) ? solve(level2) : void 0;
    const inputs = domain.map((input) => {
      const order2 = level2.orders.findIndex(([p]) => same(p, input));
      const run = evaluate(input, route2);
      const reference = example ? evaluate(input, example) : void 0;
      const other = reference?.result;
      const differs = !!reference && (run.result && other ? !same(run.result, other) : run.result !== other);
      return { input, order: order2, run, reference, differs };
    });
    return {
      inputs,
      example,
      list: isBasket(start2),
      defined: inputs.filter((i) => i.run.result).length,
      differences: inputs.filter((i) => i.differs).length
    };
  }

  // src/panels.ts
  var dialog = at("#dialog");
  function openPanel(id, heading, body, back) {
    const wasOpen = dialog.open;
    dialog.className = id;
    dialog.lang = lang();
    const backButton = back ? '<button class="corner back" data-do="' + back + '" aria-label="' + word("Back") + '">' + arrow("left") + "</button>" : "";
    dialog.innerHTML = '<div class="panel">' + backButton + '<button class="corner close" data-do="close" aria-label="' + word("Close") + '">' + arrow("close") + '</button><h2 id="dialog-title">' + escape(heading) + "</h2>" + body + "</div>";
    if (!wasOpen) dialog.showModal();
    dialog.scrollTop = 0;
    const focus = dialog.querySelector("[data-first]:enabled, .action:enabled") ?? at("#dialog .close");
    focus.focus({ preventScroll: true });
  }
  function helpPanel(state) {
    openPanel(
      "help",
      word("How to play"),
      '<div class="how"><div>' + pic("pip") + "<p>" + word("Help Pip fly from left to right. Make the gift in your friend’s bubble.") + "</p></div><div>" + tile("grow") + "<p>" + word("Tap or drag a stamp to a cloud. Hold it to see a picture tip. Tap a placed stamp to take it back.") + "</p></div><div>" + pic("mail") + "<p>" + word("Tap <b>Fly!</b> to try your path. Empty clouds are fine. Try as many times as you like.") + "</p></div><div>" + pic("star") + "<p>" + word("Use the fewest stamps to earn a star. You can use a stamp more than once.") + '</p></div></div><div class="panel-actions"><button class="action" data-do="book">' + pic("book") + word("Stamp guide") + '</button><button class="small" data-do="orders">' + word("See wishes") + '</button></div><div class="extras"><button data-do="motion" aria-pressed="' + state.quiet + '">' + pic("gear") + word("Skip motion") + " " + (state.quiet ? "✓" : "○") + '</button><button data-do="keys">' + word("Keys") + '</button><button data-do="grown">' + word("For grown-ups") + "</button></div>"
    );
  }
  function keysPanel() {
    openPanel(
      "keys",
      word("Keyboard"),
      '<dl class="keys-list">' + [
        ["1 – 5", "Place a stamp from the row"],
        ["←  →", "Choose a cloud"],
        ["Delete", "Clear the chosen cloud"],
        ["Backspace", "Undo a move"],
        ["Enter", "Fly or skip the flight"],
        ["H", "Show a hint"],
        ["[  ]", "See each wish"],
        ["R", "Clear the route"],
        ["M", "Open the map"],
        ["?", "How to play"],
        ["Esc", "Close a panel or cancel a choice"]
      ].map(([key3, action]) => "<dt>" + key3 + "</dt><dd>" + word(action) + "</dd>").join("") + '</dl><p class="caption">' + word("Tab to any button. Space or Enter activates it.") + "</p>",
      "help"
    );
  }
  function bookPanel(level2, back = "help") {
    openPanel(
      "book",
      word("Stamp guide"),
      '<p class="caption">' + word("Stamps for this flight") + '</p><div class="stamp-list">' + level2.deck.map((id) => {
        const s = stamps[id];
        return "<div>" + tile(id) + '<div class="rule"><div class="examples">' + present(s.sample) + arrow("right") + present(s.rule(s.sample)) + "</div><p>" + word(s.tip) + "</p></div></div>";
      }).join("") + '</div><button class="action" data-do="' + (back === "help" ? "close" : back) + '">' + word("Got it!") + "</button>",
      back
    );
  }
  function orderPanel(level2, route2, index2) {
    const flights = trips(level2, route2);
    const rows = level2.orders.map(([from, to], i) => {
      const { correct, result } = flights[i];
      return '<button class="wish-row' + (index2 === i ? " chosen" : "") + '" data-do="wish" data-value="' + i + '" aria-label="' + [
        word("View wish {n}.", { n: i + 1 }),
        word("Pip has {gift}.", { gift: describe(from) }),
        result ? word("You made {gift}.", { gift: describe(result) }) : word("Route blocked."),
        word("Goal, {gift}", { gift: describe(to) })
      ].join(" ") + (correct ? word(", matched") : "") + '">' + present(from) + (result ? present(result) : '<span class="miss">' + arrow("close") + "</span>") + present(to) + (correct ? "<i>" + arrow("check") + "</i>" : "") + "</button>";
    }).join("");
    openPanel(
      "wishes",
      word(level2.orders.length > 1 ? "One route for all" : "This wish"),
      '<p class="caption">' + word(level2.orders.length > 1 ? "Your stamps must work for every row. Tap a row to try it." : "Make the gift on the right.") + '</p><div class="wish-table"><div class="wish-head"><span>' + word("Pip has") + "</span><span>" + word("You made") + "</span><span>" + word("Wish") + "</span></div>" + rows + '</div><div class="panel-actions"><button class="action" data-do="close">' + word("Back to play") + '</button><button data-do="book" class="small">' + word("Stamp guide") + "</button></div>"
    );
  }
  var grownPanel = (level2, route2, index2, extra2) => inEnglish(() => drawGrownPanel(level2, route2, index2, extra2));
  function drawGrownPanel(level2, route2, index2, extra2) {
    const path = route2.map((c) => c ? stamps[c].name : "id").join(" · ");
    const count = trips(level2, route2).filter((t) => t.correct).length;
    const navigation = extra2 ? "" : '<div class="study-nav"><button data-do="lesson" data-value="' + (index2 - 1 + levels.length) % levels.length + '" aria-label="Previous example">' + arrow("left") + "</button><span>Delivery " + (index2 + 1) + " of " + levels.length + '</span><button data-do="lesson" data-value="' + (index2 + 1) % levels.length + '" aria-label="Next example">' + arrow("right") + "</button></div>";
    openPanel(
      "grown",
      "Behind the magic",
      '<div class="reading"><p>Puff Post plays with <b>category theory</b>. A kind of parcel is an object. A stamp acts like a map between kinds. The cloud trail composes maps from left to right.</p><p>Think of fruit as a set of three possibilities. Making jam sends each one to a jar. Empty clouds are identities. A stamp that needs a different kind stops the flight.</p>' + navigation + "<section><h3>" + level2.lesson + "</h3><p>" + level2.math + "</p>" + (route2.length ? '<p class="path-text">Your path &nbsp; ' + path + "</p><p>" + count + " of " + level2.orders.length + " wishes matched. A single picture tests one input. Testing a whole finite source checks equality of maps.</p>" : "") + "</section></div>" + (route2.length ? '<button class="small" data-do="inspect">Inspect my route</button>' : '<button class="small" data-do="level" data-value="' + index2 + '">Play this delivery</button>'),
      "help"
    );
  }
  var inspectPanel = (level2, route2, order2, selected2) => inEnglish(() => drawInspectPanel(level2, route2, order2, selected2));
  function drawInspectPanel(level2, route2, order2, selected2) {
    const { inputs, example, list, defined, differences } = inspect(level2, route2);
    const count = inputs.length;
    const index2 = Number.isInteger(selected2) ? selected2 : inputs.findIndex((row) => same(row.input, level2.orders[order2][0]));
    const { input, run, order: wish, reference, differs } = inputs[index2];
    const nav = (dir, value) => count === 1 ? "" : '<button data-do="inspect" data-value="' + value + '" aria-label="' + (dir === "left" ? "Previous" : "Next") + ' input">' + arrow(dir) + "</button>";
    const noResult = '<span class="no-result">Blocked</span>';
    const rows = run.stops.map(({ before, after, reason }, i) => {
      const id = route2[i];
      const arrow2 = id === "still" || id === "match" || !after ? " ⇀ " : " → ";
      const signature = typeName(before) + arrow2 + (after ? typeName(after) : reason === "size" ? "basket limit" : "undefined");
      return "<li><div><strong>" + (i + 1) + " · " + (id ? stamps[id].name : "Empty cloud") + "</strong><span>" + escape(meaning(id, before)) + "</span><span>" + escape(signature) + "</span></div>" + (after ? present(after) : noResult) + "</li>";
    }).join("");
    const diff = inputs.findIndex((p) => p.differs);
    const comparison = example && reference ? '<div class="comparison"><p><b>A shortest route</b> &nbsp; ' + example.map((id) => id ? stamps[id].name : "id").join(" · ") + "</p>" + (differences ? "<p>Both solve the delivery. They disagree on " + differences + " of " + count + " inputs here, counting blocked results.</p>" + (differs ? '<div class="other-result">That path gives ' + (reference.result ? present(reference.result) : noResult) + "</div>" : '<button class="small" data-do="inspect" data-value="' + diff + '">See a difference</button>') : "<p>Your route agrees with this one on every input considered here, including where both are blocked.</p>") + "</div>" : "";
    openPanel(
      "inspector",
      "Route inspector",
      '<p class="caption">Your route is defined on ' + defined + " of " + count + (count === 1 ? " possible input." : " possible inputs.") + (list ? " Basket lengths and nesting stay fixed in this test." : "") + '</p><div class="study-nav">' + nav("left", (index2 + count - 1) % count) + "<span>Input " + (index2 + 1) + " of " + count + " · " + (wish < 0 ? "Extra" : "Wish " + (wish + 1)) + "</span>" + nav("right", (index2 + 1) % count) + '</div><div class="probe-pair">' + present(input) + arrow("right") + (run.result ? present(run.result) : noResult) + '</div><ol class="type-trace">' + rows + "</ol>" + comparison + '<button class="action" data-do="close">Back to play</button>',
      "grown"
    );
    if (Number.isInteger(selected2)) dialog.querySelector(".study-nav button:last-child")?.focus({ preventScroll: true });
  }
  var stars = (s) => levels.filter((l, i) => s.best[i] && s.best[i] === par(l)).length;
  var totalDone = (s) => s.best.filter(Boolean).length;
  var earned = (s, w) => s.best.slice(w * perChapter, (w + 1) * perChapter).every(Boolean);
  function mapPanel(state, world, here) {
    const land = islands[world];
    const fromTab = document.activeElement?.matches(".map .pal-tab");
    const tabs = islands.map(({ pal, name }, w) => '<button class="pal-tab" data-do="world" data-value="' + w + '" aria-label="' + word(name) + '" title="' + word(name) + '" aria-pressed="' + (world === w) + '"' + (fromTab && world === w ? " data-first" : "") + ">" + pic(pal.toLowerCase()) + (earned(state, w) ? pic("star") : "") + "</button>").join("");
    const buttons = chapters[world].map((l, i) => {
      const index2 = world * perChapter + i;
      const best = state.best[index2];
      const star = best === par(l);
      return '<button class="trip-button' + (index2 === here ? " here" : "") + (best ? " delivered" : "") + '" data-do="level" data-value="' + index2 + '" ' + (index2 === here || worldOf(here) !== world && !i ? "data-first " : "") + 'aria-label="' + word("Delivery {n}, {title}", { n: index2 + 1, title: word(l.title) }) + (star ? word(", star") : best ? word(", delivered") : "") + '"><span class="pin">' + (index2 + 1) + (star ? pic("star") : best ? "<i>" + arrow("check") + "</i>" : "") + "</span><span>" + word(l.title) + "</span></button>";
    }).join("");
    const other = lang() === "he" ? "en" : "he";
    openPanel(
      "map",
      word("Delivery map"),
      '<button class="corner language" data-do="language" lang="' + other + '">' + (other === "he" ? "עברית" : "English") + '</button><div class="score-line">' + pic("mail") + totalDone(state) + " / " + levels.length + "<span></span>" + pic("star") + stars(state) + " / " + levels.length + '</div><div class="pal-tabs">' + tabs + '</div><div class="region" style="background-image:url(' + art(land.sky) + ')"><h3>' + word(land.name) + '</h3><svg viewBox="0 0 600 190" preserveAspectRatio="none" aria-hidden="true"><path fill="none" stroke="white" stroke-linecap="round" stroke-dasharray="8 14" stroke-width="6" d="M110 38 Q205 9 300 38T490 38 C560 20 580 130 490 135 Q395 110 300 135 T110 135"/></svg><div class="destinations">' + buttons + '</div></div><div class="panel-actions"><button class="small" data-do="album">' + pic("book") + word("My album") + '</button><button class="small" data-do="make">' + pic("pot") + word("Make a wish") + '</button><button class="small" data-do="trails" title="' + word("{n} of {m} solved", { n: state.trails.filter(Boolean).length, m: trails.length }) + '">' + pic("balloon") + word("Twin Trails") + '</button><button class="action" data-do="express">' + pic("mail") + word("Express Mail") + "</button></div>"
    );
  }
  function albumPanel(state) {
    openPanel(
      "album",
      word("My album"),
      '<p class="caption">' + word("Finish an island to collect its special stamp.") + '</p><div class="souvenirs">' + islands.map(({ pal, sky }, w) => {
        const count = state.best.slice(w * perChapter, (w + 1) * perChapter).filter(Boolean).length;
        const done = earned(state, w);
        return '<button data-do="world" data-value="' + w + '" class="' + (done ? "earned" : "") + '"><span class="souvenir" style="background-image:url(' + art(sky) + ')">' + pic(pal.toLowerCase()) + "<span>" + word(pal) + '</span></span><span class="meter">' + (done ? pic("star") + word("Collected!") : count + " / " + perChapter) + "</span></button>";
      }).join("") + "</div>" + (totalDone(state) === levels.length ? '<button class="action" data-do="picnic">' + word("Sky picnic") + " " + arrow("right") + "</button>" : '<p class="caption">' + word("Collect all six to see the sky picnic!") + "</p>"),
      "map"
    );
  }
  function picnicPanel() {
    openPanel(
      "picnic",
      word("The sky picnic!"),
      '<img class="postcard" src="' + art("picnic") + '" alt="' + word("Pip and all six friends sharing fruit, jam and cakes above the clouds.") + '"><p class="thanks">' + word("Everyone made it! We saved you a seat.") + '</p><div class="panel-actions"><a class="small" href="' + art("picnic") + '" download="Puff Post picnic.webp">' + word("Save picture") + '</a><button class="action" data-do="album">' + word("My album") + " " + arrow("right") + "</button></div>",
      "map"
    );
  }
  function miniRoute(path, slots = path.length) {
    return '<div class="mini-route">' + path.map(tile).join("") + '<span aria-hidden="true"></span>'.repeat(slots - path.length) + "</div>";
  }
  function workshopPanel(world, path, refocus) {
    const kit2 = kits[world];
    const gifts = draftGifts(world, path);
    const canSend = !!makeLetter(world, path);
    const tabs = islands.map(({ pal }, i) => '<button class="pal-tab" data-do="kit" data-value="' + i + '" aria-label="' + word("Start a new wish for {pal}", { pal: word(pal) }) + '" title="' + word(pal) + '" aria-pressed="' + (i === world) + '">' + pic(pal.toLowerCase()) + "</button>").join("");
    const examples = kit2.gifts.map((original, i) => "<div>" + present(original) + arrow("right") + present(gifts[i]) + "</div>").join("");
    const available = kit2.deck.map((id) => path.length < stampLimit && !!transition(gifts, id));
    const deck = kit2.deck.map((id, i) => {
      return '<button data-do="ink" data-value="' + i + '" title="' + word(stamps[id].tip) + '" aria-label="' + word(stamps[id].name) + ". " + word(stamps[id].tip) + '"' + (available[i] ? " data-first" : " disabled") + ">" + tile(id) + "</button>";
    }).join("");
    const position2 = dialog.scrollTop;
    const message = !path.length ? "Tap a bright stamp to start." : canSend ? "Add another stamp or seal your wish!" : "You’re back at the start! Try a new stamp.";
    openPanel(
      "workshop",
      word("Make a wish"),
      '<p class="caption">' + word("Pick a friend and make a puzzle for someone to solve.") + '</p><div class="pal-tabs">' + tabs + '</div><div class="proofs" aria-live="polite">' + examples + "</div>" + miniRoute(path, stampLimit) + '<p class="caption">' + word(available.some(Boolean) ? message : canSend ? "Your wish is ready to seal!" : "Try taking a stamp back.") + '</p><div class="inkpad">' + deck + '</div><div class="panel-actions"><button class="small" data-do="unink"' + (path.length ? "" : " disabled") + ">" + pic("undo") + word("Undo") + '</button><button class="action" data-do="seal"' + (canSend ? "" : " disabled") + ">" + pic("mail") + word("Seal it!") + "</button></div>",
      "map"
    );
    if (refocus) {
      dialog.scrollTop = position2;
      const next2 = dialog.querySelector(refocus + ":enabled") ?? dialog.querySelector('[data-first], .action:enabled, [data-do="unink"]:enabled');
      next2?.focus({ preventScroll: true });
    }
  }
  function handoffPanel() {
    openPanel(
      "handoff",
      word("Pass it on!"),
      pic("mail", "sealed-letter") + '<p class="thanks">' + word("Give your friend a turn.") + '</p><p class="caption">' + word("Can they make the same gift?") + '</p><div class="panel-actions"><button class="action" data-do="close">' + word("Let me try!") + " " + arrow("right") + "</button></div>"
    );
  }
  function friendWinPanel(letter2, route2) {
    const yours = route2.filter((id) => !!id);
    const different = letter2.original.length !== yours.length || yours.some((id, i) => id !== letter2.original[i]);
    openPanel(
      "friend-win",
      word(different ? "Two paths!" : "A perfect match!"),
      '<p class="caption">' + word(different ? "You found a different way to make the same wish!" : "You chose the same stamps as your friend!") + "</p><h3>" + word("Your friend’s path") + "</h3>" + miniRoute(letter2.original) + "<h3>" + word("Your path") + "</h3>" + miniRoute(yours) + '<div class="panel-actions"><button class="small" data-do="map">' + word("Map") + '</button><button class="action" data-do="make">' + word("My turn!") + " " + arrow("right") + "</button></div>"
    );
  }
  function expressPanel(state) {
    const extra2 = expressMail();
    const completed = extra2.filter((_, i) => state.extra[i]).length;
    const start2 = extra2.findIndex((_, i) => !state.extra[i]);
    openPanel(
      "express",
      word("Express Mail"),
      '<p class="caption">' + word("Five or six clouds. Three wishes at once. Ready?") + '</p><div class="score-line">' + pic("star") + completed + " / " + extra2.length + '</div><button class="action" data-do="challenge" data-value="' + Math.max(0, start2) + '">' + word("Fly Express {n}", { n: Math.max(0, start2) + 1 }) + " " + arrow("right") + '</button><div class="extra-list">' + extra2.map(
        (m, i) => '<button class="pin' + (state.extra[i] ? " delivered" : "") + '" title="' + word("{n} clouds", { n: m.level.slots }) + '" data-do="challenge" data-value="' + i + '" aria-label="' + word("Express {n}", { n: i + 1 }) + (state.extra[i] ? word(", delivered") : "") + '">' + (i + 1) + (state.extra[i] ? pic("star") : "") + "</button>"
      ).join("") + "</div>",
      "map"
    );
  }
  function winPanel(state, level2, route2, index2, order2, extra2, newStamp) {
    const world = worldOf(index2), land = islands[world];
    const used = cost(route2), min = par(level2);
    const finished = extra2 ? state.extra.filter(Boolean).length === expressMail().length : newStamp && totalDone(state) === levels.length;
    const end = extra2 ? state.express === expressMail().length - 1 : index2 === levels.length - 1;
    const title = finished ? "All delivered!" : newStamp ? "New stamp!" : "Delivered!";
    const next2 = finished && !extra2 ? "picnic" : end || finished ? extra2 ? "express" : "map" : "advance";
    const label2 = next2 === "picnic" ? "Sky picnic" : end || finished ? extra2 ? "Express Mail" : "Delivery map" : !extra2 && index2 % perChapter === perChapter - 1 ? "Next island" : "Next flight";
    const badge = newStamp ? '<span class="souvenir" style="background-image:url(' + art(land.sky) + ')">' + pic(land.pal.toLowerCase()) + "<span>" + word(land.pal) + "</span></span>" : pic(land.pal.toLowerCase(), "happy-friend") + '<span class="prize">' + present(level2.orders[order2][1]) + "</span>";
    openPanel("win", word(title), '<div class="prize-scene">' + badge + '</div><p class="thanks">' + (newStamp ? word("{pal} joined your album!", { pal: word(land.pal) }) : extra2 ? word("{pal} says thank you!", { pal: word(land.pal) }) : word("“{reply}”", { reply: word(replies[index2]) })) + '</p><div class="score-line">' + pic("star", used > min ? "unearned" : "") + (used === min ? word(used === 1 ? "Shortest route! {n} stamp" : "Shortest route! {n} stamps", { n: used }) : word(min === 1 ? "Try {n} stamp for a star" : "Try {n} stamps for a star", { n: min })) + '</div><button class="action" data-do="' + next2 + '">' + word(label2) + " " + arrow("right") + '</button><div class="extras"><button data-do="retry">' + word("Play again") + "</button>" + (newStamp ? '<button data-do="album">' + word("My album") + "</button>" : "") + '<button data-do="' + (extra2 ? "express" : "map") + '">' + word("Map") + "</button></div>");
  }

  // src/trail-panel.ts
  var track = (index2) => (index2 + trails.length) % trails.length;
  function trailPanel(round2, save2) {
    const { trail, index: index2, choice, score, tested } = round2;
    const friend = islands[Math.floor(index2 / 3)];
    const showing = choice === -1 && score ? 0 : choice;
    const sample = showing !== void 0 && showing >= 0 ? compare(trail, showing) : void 0;
    const lanes = trail.paths.map(
      (path, i) => '<div class="lane">' + pic(i ? friend.pal.toLowerCase() : "pip", "runner") + '<div class="route-cards" aria-label="' + path.map((s) => word(stamps[s].name)).join(word(" then ")) + '">' + path.map(tile).join(arrow("right")) + "</div>" + arrow("right") + '<span class="trail-out">' + (sample ? present(sample.outputs[i]) : "?") + "</span></div>"
    ).join("");
    const choices = trail.gifts.map((p, i) => {
      const tried = tested.has(i);
      const matched = tried && compare(trail, i).equal;
      return '<button data-do="probe" data-value="' + i + '" aria-pressed="' + (i === showing) + '" aria-label="' + describe(p) + (tried ? word(matched ? ", same" : ", different") : "") + '">' + present(p) + (tried ? '<span class="trail-mark">' + word(matched ? "Same" : "Different") + "</span>" : "") + "</button>";
    }).join("");
    const solved = trails.filter((_, n) => save2.trails[n]).length;
    const last = index2 === trails.length - 1;
    const style = score ? " won" : "";
    const message = word(score ? trail.reason : choice === -1 ? "One gift gives two different answers. Try a gift!" : sample ? "Those match! Try another gift or tap “All match!”" : "Pick a gift that comes out different, or tap “All match!”");
    const forward = last ? solved === trails.length ? "map" : "trails" : "trail";
    const nextText = forward === "map" ? "Back to map" : "Next trail";
    const action = !score ? '<button class="action" data-do="probe" data-value="-1">' + word("All match!") + "</button>" : '<button class="action" data-do="' + forward + '" data-value="' + track(index2 + 1) + '">' + word(nextText) + " " + arrow("right") + "</button>";
    const keepScroll = dialog.matches(".trails[open]") && choice !== void 0;
    const previous = dialog.scrollTop;
    openPanel(
      "trails" + style,
      word(score ? solved === trails.length ? "All trails solved!" : "Good eye!" : "Twin Trails"),
      '<div class="study-nav"><button data-do="trail" data-value="' + track(index2 - 1) + '" aria-label="' + word("Previous trail") + '">' + arrow("left") + "</button><span>" + word("Trail {n} of {m}", { n: index2 + 1, m: trails.length }) + "</span>" + (save2.trails[index2] === 2 ? pic("star", "trail-star") : save2.trails[index2] ? '<span class="trail-tick">' + arrow("check") + "</span>" : "") + '<button data-do="trail" data-value="' + track(index2 + 1) + '" aria-label="' + word("Next trail") + '">' + arrow("right") + '</button></div><div class="lanes" style="background-image:url(' + art(friend.sky) + ')">' + lanes + '</div><p class="trail-question caption" role="status">' + message + '</p><div class="parcel-options">' + choices + '</div><div class="panel-actions"><button class="small" data-do="trail-book">' + pic("book") + word("Stamps") + "</button>" + action + '</div><div class="extras"><span>' + word("{n} of {m} solved", { n: solved, m: trails.length }) + "</span>" + (score ? '<button data-do="trail-why">' + word("For grown-ups") + "</button>" : "<span>" + pic("star", "trail-star") + word("First try") + "</span>") + "</div>",
      "map"
    );
    if (keepScroll) {
      dialog.scrollTop = previous;
      dialog.querySelector('[data-do="probe"][data-value="' + choice + '"]')?.focus({ preventScroll: true });
    }
  }
  function trailBook(round2) {
    bookPanel({ deck: [...new Set(round2.trail.paths.flat())] }, "show-trail");
  }
  var trailWhy = (round2) => inEnglish(() => drawTrailWhy(round2));
  function drawTrailWhy(round2) {
    const { trail } = round2;
    const display = (p) => '<span class="proof-cell">' + present(p) + "</span>";
    const table = trail.gifts.map((gift, i) => {
      const { equal, outputs } = compare(trail, i);
      return '<div class="wish-row' + (equal ? "" : " chosen") + '">' + display(gift) + outputs.map(display).join("") + "</div>";
    }).join("");
    openPanel(
      "grown",
      "Trail " + (round2.index + 1),
      '<div class="reading"><p>' + trail.math + "</p><p>" + (allMatch(trail) ? "These paths agree on every gift offered." : "A single counterexample suffices. The blue rows distinguish the paths.") + '</p></div><div class="wish-table"><div class="wish-head"><span>Input</span><span>Top</span><span>Bottom</span></div>' + table + '</div><button class="action" data-do="show-trail">Back to trails</button>',
      "show-trail"
    );
  }

  // src/save.ts
  var key2 = "puff-post.v1";
  function loadProgress() {
    const fallback = {
      current: 0,
      route: [],
      best: levels.map(() => 0),
      muted: false,
      quiet: false,
      express: 0,
      extra: [],
      trails: []
    };
    try {
      const s = JSON.parse(localStorage.getItem(key2) || "null");
      if (!s) return fallback;
      const current = Number.isInteger(s.current) && levels[s.current] ? s.current : 0;
      const land = levels[current];
      const route2 = Array.isArray(s.route) && s.route.length === land.slots && s.route.every((x) => x === null || land.deck.includes(x)) ? s.route : [];
      return {
        current,
        route: route2,
        best: levels.map((l, i) => {
          const value = s.best?.[i];
          return Number.isInteger(value) && value > 0 && value <= l.slots ? value : 0;
        }),
        muted: s.muted === true,
        quiet: s.quiet === true,
        express: Number.isSafeInteger(s.express) && s.express > 0 ? s.express : 0,
        extra: Array.isArray(s.extra) ? s.extra.slice(0, 500).map(Boolean) : [],
        trails: Array.isArray(s.trails) ? s.trails.slice(0, 100).map((n) => n === 2 ? 2 : n === 1 ? 1 : 0) : []
      };
    } catch {
      return fallback;
    }
  }
  function saveProgress(s) {
    try {
      localStorage.setItem(key2, JSON.stringify(s));
    } catch {
    }
  }

  // src/sound.ts
  var context;
  var output;
  var hiss;
  var enabled = true;
  function setSound(on) {
    enabled = on;
    if (context) output.gain.setTargetAtTime(on ? 0.42 : 0, context.currentTime, 0.016);
  }
  function init() {
    if (!enabled || !window.AudioContext) return;
    if (!context) {
      context = new AudioContext();
      output = context.createGain();
      output.gain.value = 0.42;
      output.connect(context.destination);
      hiss = context.createBuffer(1, Math.floor(context.sampleRate * 0.8), context.sampleRate);
      const data = hiss.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (context.state === "suspended") void context.resume().catch(() => {
    });
    return context;
  }
  function sound(effect, amount = 1) {
    let a;
    try {
      a = init();
    } catch {
      return;
    }
    if (!a) return;
    const ac = a;
    const t = ac.currentTime;
    function envelope(start2, seconds, gain, attack) {
      const g = ac.createGain();
      g.gain.setValueAtTime(1e-4, start2);
      g.gain.linearRampToValueAtTime(gain * amount, start2 + attack);
      g.gain.exponentialRampToValueAtTime(1e-4, start2 + seconds);
      g.connect(output);
      return g;
    }
    function pop(from, to, duration, volume, delay = 0) {
      const o = ac.createOscillator();
      o.type = "sine";
      o.frequency.setValueAtTime(from, t + delay);
      o.frequency.exponentialRampToValueAtTime(to, t + delay + duration * 0.6);
      o.connect(envelope(t + delay, duration, volume, 6e-3));
      o.start(t + delay);
      o.stop(t + delay + duration);
    }
    function rustle(from, to, duration, volume, attack = 3e-3, delay = 0) {
      const src = ac.createBufferSource();
      const f = ac.createBiquadFilter();
      src.buffer = hiss;
      f.type = "bandpass";
      f.Q.value = 1.4;
      f.frequency.setValueAtTime(from, t + delay);
      f.frequency.exponentialRampToValueAtTime(to, t + delay + duration * 0.66);
      src.connect(f).connect(envelope(t + delay, duration, volume, attack));
      src.start(t + delay, Math.random() * 0.06);
      src.stop(t + delay + duration);
    }
    switch (effect) {
      case "tap":
        pop(740, 385, 0.085, 0.23);
        break;
      case "stamp":
        rustle(2900, 540, 0.115, 0.6);
        pop(310, 90, 0.155, 0.38);
        pop(660, 990, 0.09, 0.12, 0.045);
        break;
      case "undo":
        rustle(650, 3600, 0.2, 0.28, 0.032);
        pop(450, 190, 0.14, 0.21);
        break;
      case "hint":
        pop(690, 1450, 0.185, 0.2);
        pop(2350, 2520, 0.27, 0.055, 0.021);
        break;
      case "hop":
        pop(280, 730, 0.17, 0.27);
        break;
      case "lift":
        rustle(420, 2100, 0.69, 0.45, 0.14);
        rustle(1300, 460, 0.43, 0.29, 0.056, 0.17);
        break;
      case "bump":
        pop(230, 79, 0.3, 0.33);
        rustle(1450, 350, 0.17, 0.16);
        break;
      case "spark":
        pop(810, 1720, 0.145, 0.135);
        rustle(5e3, 1250, 0.16, 0.13);
        break;
      case "party":
        rustle(1400, 3300, 0.52, 0.38);
        for (let i = 0; i < 13; i++) {
          const hz = 560 + Math.random() * 820;
          pop(hz, hz * 1.54, 0.17, 0.115, Math.random() * 0.47);
        }
    }
  }

  // src/motion.ts
  var preference = window.matchMedia("(prefers-reduced-motion: reduce)");
  var reduced = () => preference.matches || document.body.classList.contains("quiet");
  function tween(el, frames, duration) {
    if (reduced()) return;
    return el.animate(frames, { duration, easing: "ease-out" });
  }
  function jump(el, high = false) {
    tween(el, [
      { translate: "0 0", rotate: "0deg" },
      { translate: high ? "0 -23%" : "0 -12%", rotate: high ? "6deg" : "-4deg", offset: 0.42 },
      { translate: "0 0", rotate: "0deg" }
    ], high ? 440 : 320);
  }
  function shake(el) {
    tween(el, [0, -7, 6, -5, 3, 0].map((x) => ({ translate: x + "% 0" })), 330);
  }
  function hideMove() {
    document.getElementById("hint-demo")?.remove();
  }
  function showMove(from, to) {
    if (reduced()) return;
    const a = from.getBoundingClientRect(), b4 = to.getBoundingClientRect();
    const demo = from.querySelector(".stamp").cloneNode(true);
    demo.id = "hint-demo";
    demo.setAttribute("aria-hidden", "true");
    demo.style.width = b4.width + "px";
    demo.style.left = b4.left + "px";
    demo.style.top = b4.top + "px";
    at("#game").append(demo);
    const dx = a.x + a.width / 2 - b4.x - b4.width / 2;
    const dy = a.y + a.height / 2 - b4.y - b4.height / 2;
    const pose = (t, scale, angle, opacity) => {
      const h = Math.sin(Math.PI * t) * Math.min(45, b4.width * 0.55);
      return {
        transform: "translate(" + dx * (1 - t) + "px," + (dy * (1 - t) - h) + "px) rotate(" + angle + "deg) scale(" + scale + ")",
        opacity
      };
    };
    const animation = demo.animate([
      pose(0, a.width / b4.width, 0, 0),
      { ...pose(0.04, 1.02, 4, 0.82), offset: 0.18 },
      { ...pose(0.5, 0.94, dx > 0 ? -10 : 10, 0.86), offset: 0.51 },
      { ...pose(1, 1, 0, 0.76), offset: 0.8 },
      pose(1, 0.86, 0, 0)
    ], { duration: 1200, easing: "ease-in-out" });
    animation.onfinish = () => demo.remove();
  }
  function burst(p, style = "stamp") {
    if (reduced()) return;
    const container = at("#particles");
    const colors = ["#ff6270", "#ffeb47", "#ffab46", "#fff", "#96fd67", "#7c9aff", "#fe6abb"];
    const count = style === "party" ? 55 : style === "dust" ? 1 : style === "heart" ? 5 : 10;
    while (container.childElementCount + count > 110) container.firstElementChild?.remove();
    const scale = layout.phone ? 0.68 : 1;
    for (let i = 0; i < count; i++) {
      const el = document.createElement("span");
      const angle = i / count * 2 * Math.PI + Math.random() * 0.24;
      const d = (77 + Math.random() * 68) * scale;
      const size = (13 + Math.random() * 16) * scale;
      const dx = Math.cos(angle) * d, dy = Math.sin(angle) * d;
      el.style.left = p.x - size / 2 + "px";
      el.style.top = p.y - size / 2 + "px";
      el.style.width = size + "px";
      el.style.color = Math.random() < 0.65 ? "#fff" : "#ffec5f";
      el.innerHTML = spark;
      let duration = 440 + Math.random() * 160;
      let frames = [
        { transform: "translate(" + dx * 0.3 + "px," + dy * 0.3 + "px) scale(.6)" },
        { transform: "translate(" + dx * 0.87 + "px," + dy * 0.87 + "px) scale(1.15)", offset: 0.5 },
        { transform: "translate(" + dx + "px," + dy + "px) scale(0)" }
      ];
      if (style === "party") {
        const x = dx * 3, y4 = -(Math.random() * 220 + 100) * scale;
        el.innerHTML = "";
        el.style.width = size * 0.45 + "px";
        el.style.height = size * 0.69 + "px";
        el.style.borderRadius = "24%";
        el.style.backgroundColor = colors[i % colors.length];
        duration = 770 + Math.random() * 580;
        frames = [
          { transform: "translate(0,0) rotate(0)" },
          { transform: "translate(" + x * 0.65 + "px," + y4 + "px) rotate(215deg)", offset: 0.45 },
          { transform: "translate(" + x + "px," + d * 1.6 + "px) rotate(628deg)", opacity: 0 }
        ];
      } else if (style === "dust") {
        duration = 350;
        frames = [{ transform: "scale(.85)" }, { transform: "translate(-20px,15px) scale(0)" }];
      } else if (style === "heart") {
        el.innerHTML = '<svg viewBox="0 0 30 27"><path fill="#ff6474" stroke="#aa323f" stroke-width="1.4" d="M15 25Q-4 11 3 4Q9 -2 15 6Q21 -2 27 4Q34 11 15 25Z"/></svg>';
        duration = 800;
        frames = [{ transform: "translate(0,0)" }, { transform: "translate(" + dx * 0.7 + "px," + -d + "px) scale(.7)", opacity: 0 }];
      }
      container.append(el);
      const animation = el.animate(frames, { duration, easing: "cubic-bezier(.16,.57,.44,.94)" });
      animation.onfinish = () => el.remove();
    }
  }
  function changeCargo(gift) {
    at("#cargo").style.width = Math.min(119, 50 + 34 * (aspect(gift) - 1)) + "%";
    at("#cargo").innerHTML = present(gift);
    tween(at("#cargo .present"), [
      { transform: "scale(.65)" },
      { transform: "scale(1.13)", offset: 0.55 },
      { transform: "none" }
    ], 240);
  }
  function animateTrip(trip, route2, onStop, done) {
    const flier = at("#flier"), start2 = at("#start");
    const clouds = all(".stop");
    const legs = trip.blocked < 0 ? route2.length + 1 : trip.blocked + 1;
    let animation = 0, leg = 0, since = performance.now(), settling = false;
    let lastDust = -1, finished = false;
    const duration = Math.max(330, 595 - 42 * route2.length);
    function place(t) {
      const point = along(leg, t);
      flier.style.left = point.x + "px";
      flier.style.top = point.y + "px";
      const ahead = along(leg, Math.min(1, t + 0.04));
      const tilt = Math.min(20, Math.max(-18, (ahead.y - point.y) * 1.7));
      at("#airborne").style.transform = "rotate(" + (tilt + 6) + "deg)";
      clouds[leg - 1]?.classList.toggle("visiting", t < 0.36);
      clouds[leg]?.classList.toggle("visiting", t > 0.64);
      return point;
    }
    function finish2() {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(animation);
      flier.hidden = true;
      for (const cloud of clouds) cloud.classList.remove("visiting");
      start2.classList.remove("gone");
      done();
    }
    function frame(now2) {
      if (finished) return;
      if (reduced()) return finish2();
      const elapsed = now2 - since;
      if (!settling) {
        const t = Math.min(1, Math.max(0, elapsed / duration));
        const point = place(t * t * (3 - 2 * t));
        if (now2 - lastDust > 52 && t < 0.97) {
          lastDust = now2;
          burst({ x: point.x - (layout.phone ? 42 : 74), y: point.y + 10 }, "dust");
        }
        if (t === 1) {
          settling = true;
          since = now2;
          if (leg < route2.length && route2[leg]) {
            const gift = trip.stops[leg].after;
            if (gift) {
              changeCargo(gift);
              jump(clouds[leg]);
              burst(point);
              sound("spark");
              onStop(leg);
            } else {
              shake(clouds[leg]);
              sound("bump");
            }
          }
        }
      } else {
        place(1);
        if (elapsed > (leg >= route2.length || !route2[leg] ? 40 : 265)) {
          if (++leg >= legs) return finish2();
          settling = false;
          since = now2;
        }
      }
      animation = requestAnimationFrame(frame);
    }
    if (!reduced()) {
      start2.classList.add("gone");
      changeCargo(trip.stops[0].before);
      flier.hidden = false;
      place(0);
      sound("lift");
    }
    animation = requestAnimationFrame(frame);
    return finish2;
  }

  // src/main.ts
  var save = loadProgress();
  var level;
  var index = 0;
  var order = 0;
  var selected = -1;
  var region = 0;
  var route;
  var extra = false;
  var letter;
  var kit = 0;
  var draft = [];
  var round;
  var history = [];
  var suggested = null;
  var finish = null;
  var preview = 0;
  var game = at("#game");
  var go = at("#fly");
  var undoButton = at("#undo");
  function saveRoute() {
    if (!extra && !letter) {
      save.current = index;
      save.route = route.slice();
    }
    saveProgress(save);
  }
  var label = () => letter ? word("Friend mail") : extra ? word("Express {n}", { n: save.express + 1 }) : word("Delivery {n}", { n: index + 1 });
  function start(n, challenge2 = false, resume = false, custom) {
    closePanel();
    finish = null;
    selected = -1;
    order = 0;
    history.length = 0;
    extra = challenge2;
    letter = custom;
    if (letter) {
      index = letter.world * perChapter;
      level = letter.level;
    } else if (extra) {
      const expr = expressMail()[n];
      save.express = n;
      index = expr.world * perChapter;
      level = expr.level;
    } else {
      index = n;
      level = levels[n];
    }
    region = worldOf(index);
    route = resume && save.route.length === level.slots ? save.route.slice() : emptyRoute(level);
    setScene(level, index, label());
    render();
    saveRoute();
    announce(label() + ". " + word(level.mission) + " " + word(level.clue));
  }
  var needs = (id) => word("{stamp} needs {need}.", { stamp: word(stamps[id].name), need: word(stamps[id].need) });
  function tipText() {
    const flights = trips(level, route), trip = flights[order];
    if (!cost(route)) return { text: word(level.clue) };
    if (flights.every((t) => t.correct)) return { text: word("Ready to deliver! Tap Fly!"), kind: "good" };
    if (selected >= 0 && selected !== trip.blocked) return { text: word("Pick a stamp for cloud {n}.", { n: selected + 1 }) };
    if (trip.blocked !== -1) {
      const id = route[trip.blocked];
      const full = trip.stops[trip.blocked].reason === "size";
      return {
        text: full ? word("Too full! Pour into a smaller basket.") : needs(id),
        kind: "oops",
        example: full ? void 0 : id
      };
    }
    if (trip.correct) {
      return { text: word("This wish is ready! Check the others."), kind: "tip" };
    }
    if (!route.includes(null)) return { text: word("Try a new stamp. Tap one to take it back.") };
    if (level === levels[0] && route[0] === "grow") return { text: word("A sprout! Now grow a strawberry.") };
    return { text: word(level.clue) };
  }
  function illustrate(id, useInput = true) {
    const s = stamps[id];
    const gift = useInput ? trips(level, route)[order].stops[nextSpot()]?.before : void 0;
    const input = gift && step(gift, id).after ? gift : s.sample;
    at("#note").insertAdjacentHTML(
      "afterbegin",
      '<span class="peek">' + present(input) + arrow("right") + present(s.rule(input)) + "</span>"
    );
  }
  function previewStamp(id) {
    note(word(stamps[id].tip));
    illustrate(id);
  }
  function showMessage() {
    clearTimeout(preview);
    if (finish) return;
    if (suggested && suggested !== "ready") {
      const { stamp: stamp2, index: i } = suggested;
      note(stamp2 ? word("Put {stamp} on cloud {n}.", { stamp: word(stamps[stamp2].name), n: i + 1 }) : word("Take the stamp off cloud {n}.", { n: i + 1 }), "tip");
    } else if (selected >= 0 && !route[selected] && !go.classList.contains("ready")) {
      note(word("Pick a stamp for cloud {n}.", { n: selected + 1 }));
    } else {
      const message = tipText();
      note(message.text, message.kind);
      if (message.example) illustrate(message.example, false);
    }
  }
  function render(active = -1) {
    hideMove();
    suggested = null;
    for (const el of all(".hinted")) el.classList.remove("hinted");
    drawRoute(level, route, selected, order, active);
    undoButton.disabled = !history.length;
    showMessage();
  }
  function edit(next2, active) {
    if (next2.every((id, i) => id === route[i])) return;
    history.push(route);
    if (history.length > 120) history.shift();
    route = next2;
    saveRoute();
    render(active);
    if (active >= 0 && next2[active]) {
      sound("stamp");
      burst(layout.points[active + 1]);
      const value = trips(level, route)[order].stops[active]?.after;
      announce(word("Cloud {n}, {stamp}.", { n: active + 1, stamp: word(stamps[next2[active]].name) }) + " " + (value ? word("Made {gift}.", { gift: describe(value) }) + " " : "") + at("#note").textContent);
    } else {
      sound("undo");
      announce(word("Stamp removed.") + " " + at("#note").textContent);
    }
  }
  function nextSpot() {
    if (selected >= 0) return selected;
    if (suggested && suggested !== "ready" && suggested.stamp) return suggested.index;
    const free = route.indexOf(null);
    const blocked = trips(level, route)[order].blocked;
    if (blocked >= 0 && (free < 0 || blocked < free)) return blocked;
    return free >= 0 ? free : level.slots - 1;
  }
  function placeStamp(id, spot = nextSpot(), origin = -1) {
    if (finish || !level.deck.includes(id) || spot < 0 || spot >= route.length) return;
    const next2 = route.slice();
    if (origin >= 0) next2[origin] = next2[spot];
    next2[spot] = id;
    selected = -1;
    if (route.every((c, i) => c === next2[i])) {
      render();
      jump(all(".stop")[spot]);
      return;
    }
    edit(next2, spot);
  }
  function tapCloud(i) {
    if (route[i]) {
      const next2 = route.slice();
      next2[i] = null;
      selected = trips(level, next2).every((t) => t.correct) ? -1 : i;
      edit(next2, -1);
    } else {
      selected = selected === i ? -1 : i;
      render();
      announce(at("#note").innerText);
      sound("tap");
    }
  }
  function undo() {
    const earlier = history.pop();
    if (!earlier) return;
    selected = -1;
    route = earlier;
    saveRoute();
    render();
    announce(word("Move undone.") + " " + at("#note").innerText);
    sound("undo");
  }
  function askHint() {
    selected = -1;
    render();
    suggested = hint(level, route);
    if (suggested !== "ready") {
      const { index: index2, stamp: stamp2 } = suggested;
      const cloud = all(".stop")[index2];
      const card = at('[data-stamp="' + (stamp2 ?? route[index2]) + '"]');
      cloud.classList.add("hinted");
      if (stamp2) {
        card.classList.add("hinted");
        showMove(card, cloud);
      } else {
        showMove(cloud, card);
      }
    } else jump(at("#fly img"));
    showMessage();
    sound("hint");
    announce(at("#note").innerText);
  }
  function setOrder(n) {
    const focus = document.activeElement?.closest("#multi button")?.dataset.do;
    const length = level.orders.length;
    order = (n + length) % length;
    selected = -1;
    render();
    if (focus) at("#multi [data-do=" + focus + "]").focus({ preventScroll: true });
    announce(word("Wish {n}. Make {to} from {from}.", {
      n: order + 1,
      to: describe(level.orders[order][1]),
      from: describe(level.orders[order][0])
    }));
  }
  function fly() {
    if (finish) {
      finish();
      return;
    }
    if (!cost(route)) {
      note(word("Tap a stamp to start!"), "tip");
      announce(word("Tap a stamp to start!"));
      all(".card").forEach((el) => jump(el));
      sound("tap");
      return;
    }
    const flights = trips(level, route);
    const wrong = flights.findIndex((t) => !t.correct);
    if (flights[order].correct && wrong >= 0) setOrder(wrong);
    const trip = flights[order];
    selected = -1;
    render();
    game.classList.add("flying");
    for (const button of game.querySelectorAll("button")) {
      if (button !== go && button.id !== "sound") button.disabled = true;
    }
    go.classList.remove("ready");
    go.innerHTML = word("Skip") + " " + arrow("right");
    go.title = word("Skip flight");
    note(level.orders.length > 1 ? word("Flying wish {n}…", { n: order + 1 }) : word("Off we go!"));
    announce(at("#note").innerText);
    finish = animateTrip(trip, route, (n) => {
      const gift = trip.stops[n].after;
      const name = describe(gift);
      if (isAtom(gift)) note(word(gift.endsWith("-jam") ? "Yum, {gift}!" : "A {gift}!", { gift: name }));
      else note(word("{stamp}!", { stamp: word(stamps[route[n]].name) }));
      announce(word("Cloud {n}.", { n: n + 1 }) + " " + name);
    }, () => {
      const post = layout.points[layout.points.length - 1];
      const restore = () => {
        finish = null;
        game.classList.remove("flying");
        for (const button of game.querySelectorAll("button")) button.disabled = false;
        undoButton.disabled = !history.length;
        go.title = word("Fly (Enter)");
        go.innerHTML = pic("mail") + '<span data-t="Fly!">' + word("Fly!") + "</span>";
        go.classList.toggle("ready", wrong < 0);
        showMessage();
      };
      if (wrong >= 0) {
        restore();
        if (trip.blocked >= 0) {
          selected = trip.blocked;
          drawRoute(level, route, selected, order);
          shake(all(".stop")[selected]);
          const bad = route[selected];
          const issue = trip.stops[selected].reason;
          note(issue === "size" ? word("This basket is full! Try another stamp.") : needs(bad) + " " + word("Try a new stamp."), "oops");
          if (issue !== "size") illustrate(bad, false);
        } else {
          shake(at("#to"));
          sound("bump");
          note(word("Almost! Match the gift on the right."), "oops");
        }
        announce(word("Try again.") + " " + at("#note").innerText);
        return;
      }
      const earnedBefore = save.best.slice(worldOf(index) * perChapter, (worldOf(index) + 1) * perChapter).every(Boolean);
      if (extra) save.extra[save.express] = true;
      else if (!letter) save.best[index] = Math.min(save.best[index] || Infinity, cost(route));
      const earnedNow = !letter && !extra && !earnedBefore && save.best.slice(worldOf(index) * perChapter, (worldOf(index) + 1) * perChapter).every(Boolean);
      saveRoute();
      sound("party");
      jump(at("#pal img"), true);
      burst(post, "party");
      note(word("Delivered!"), "good");
      announce(word("Delivered to {pal}!", { pal: word(islands[worldOf(index)].pal) }));
      const show = () => {
        clearTimeout(timer);
        restore();
        if (letter) friendWinPanel(letter, route);
        else winPanel(save, level, route, index, order, extra, earnedNow);
      };
      const timer = window.setTimeout(show, reduced() ? 0 : 710);
      finish = show;
    });
  }
  function syncPrefs() {
    document.body.classList.toggle("quiet", save.quiet);
    setSound(!save.muted);
    at("#sound").setAttribute("aria-pressed", String(!save.muted));
    at("#sound").title = word(save.muted ? "Turn sound on" : "Mute sound");
    saveProgress(save);
  }
  function closePanel() {
    if (dialog.open) dialog.close();
  }
  function command(action, n) {
    if (finish && action !== "fly" && action !== "sound") return;
    if (!["sound", "undo", "hint", "fly", "pip", "pal", "probe"].includes(action)) sound("tap");
    switch (action) {
      case "hint":
        askHint();
        break;
      case "undo":
        undo();
        break;
      case "fly":
        fly();
        break;
      case "sound":
        save.muted = !save.muted;
        syncPrefs();
        sound("tap");
        break;
      case "motion":
        save.quiet = !save.quiet;
        syncPrefs();
        helpPanel(save);
        at("[data-do=motion]").focus();
        break;
      case "map":
        region = worldOf(index);
        mapPanel(save, region, extra || letter ? -1 : index);
        break;
      case "world":
        region = n;
        mapPanel(save, region, extra || letter ? -1 : index);
        break;
      case "language":
        switchLang();
        dress(art);
        syncPrefs();
        setScene(level, index, label());
        render();
        mapPanel(save, region, extra || letter ? -1 : index);
        at(".language").focus({ preventScroll: true });
        break;
      case "album":
        albumPanel(save);
        break;
      case "picnic":
        if (save.best.every(Boolean)) picnicPanel();
        break;
      case "trails":
      case "trail":
        round = new Round(action === "trail" ? n : Math.max(0, trails.findIndex((_, i) => !save.trails[i])));
        trailPanel(round, save);
        break;
      case "probe": {
        const fresh = !round.score;
        round.try(n);
        if (fresh && round.score) {
          save.trails[round.index] = Math.max(save.trails[round.index] || 0, round.score);
          saveProgress(save);
          sound("party");
        } else sound("stamp");
        trailPanel(round, save);
        break;
      }
      case "show-trail":
        trailPanel(round, save);
        break;
      case "trail-book":
        trailBook(round);
        break;
      case "trail-why":
        trailWhy(round);
        break;
      case "make":
      case "kit":
        kit = action === "kit" ? n : region;
        draft = [];
        workshopPanel(kit, draft, action === "kit" ? '[data-do=kit][data-value="' + kit + '"]' : void 0);
        break;
      case "ink": {
        const next2 = [...draft, kits[kit].deck[n]];
        if (draftGifts(kit, next2)) draft = next2;
        workshopPanel(kit, draft, '[data-do=ink][data-value="' + n + '"]');
        break;
      }
      case "unink":
        draft.pop();
        workshopPanel(kit, draft, "[data-do=unink]");
        break;
      case "seal": {
        const sealed = makeLetter(kit, draft);
        if (sealed) {
          start(0, false, false, sealed);
          handoffPanel();
        }
        break;
      }
      case "level":
        start(n, false, (extra || !!letter) && n === save.current);
        break;
      case "express":
        expressPanel(save);
        break;
      case "challenge":
        start(n, true);
        break;
      case "advance":
        extra ? start(save.express + 1, true) : start(index + 1);
        break;
      case "retry":
        start(extra ? save.express : index, extra, false, letter);
        break;
      case "help":
        helpPanel(save);
        break;
      case "keys":
        keysPanel();
        break;
      case "grown":
        grownPanel(level, route, index, extra || !!letter);
        break;
      case "inspect":
        inspectPanel(level, route, order, n);
        break;
      case "lesson":
        grownPanel(levels[n], levels[n] === level ? route : [], n, false);
        break;
      case "book":
        bookPanel(level);
        break;
      case "orders":
        orderPanel(level, route, order);
        break;
      case "prev":
        setOrder(order - 1);
        break;
      case "next":
        setOrder(order + 1);
        break;
      case "wish":
        closePanel();
        setOrder(n);
        break;
      case "pip":
      case "pal": {
        const isPip = action === "pip";
        sound("hop");
        jump(at(isPip ? "#start .animal img" : "#pal img"), true);
        const point = layout.points[isPip ? 0 : layout.points.length - 1];
        burst({ x: point.x, y: point.y - (layout.phone ? 61 : 97) }, "heart");
        jump(at(isPip ? "#from" : "#to"));
        announce(isPip ? word("Pip has {gift}", { gift: describe(level.orders[order][0]) }) : word("{pal} wants {gift}", { pal: word(islands[worldOf(index)].pal), gift: describe(level.orders[order][1]) }));
        break;
      }
      case "close":
        closePanel();
    }
  }
  var drag = null;
  var ignoreClick = false;
  var tap = null;
  function cancelDrag() {
    if (!drag) return;
    clearTimeout(preview);
    drag.ghost?.remove();
    drag.source.classList.remove("drag-origin");
    for (const el of all(".target")) el.classList.remove("target");
    drag = null;
  }
  document.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    hideMove();
    ignoreClick = false;
    tap = null;
    if (dialog.open) return;
    const button = event.target.closest("button");
    if (event.pointerType === "touch" && button && !button.disabled) {
      tap = { button, pointer: event.pointerId, x: event.clientX, y: event.clientY };
    }
    if (finish) return;
    const source = event.target.closest("[data-stamp],[data-slot]");
    if (!source) return;
    const origin = Number(source.dataset.slot ?? -1);
    const stamp2 = source.dataset.stamp || route[origin];
    if (!stamp2) return;
    cancelDrag();
    drag = { source, stamp: stamp2, origin, pointer: event.pointerId, startX: event.clientX, startY: event.clientY, target: -1 };
    if (origin < 0 && event.pointerType !== "mouse") {
      clearTimeout(preview);
      preview = window.setTimeout(() => {
        if (!drag || drag.ghost) return;
        drag.peeking = true;
        previewStamp(stamp2);
        jump(source);
      }, 380);
    }
  });
  document.addEventListener("pointermove", (e) => {
    if (tap?.pointer === e.pointerId && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 12) tap = null;
    if (!drag || drag.pointer !== e.pointerId) return;
    const { source, origin, stamp: stamp2 } = drag;
    if (!drag.ghost) {
      if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < 8) return;
      clearTimeout(preview);
      if (source.hasPointerCapture(e.pointerId) === false && e.isTrusted) source.setPointerCapture(e.pointerId);
      const ghost = document.createElement("span");
      ghost.innerHTML = tile(stamp2);
      ghost.className = "drag-ghost";
      ghost.style.width = Math.min(145, all(".stop")[0].getBoundingClientRect().width * 1.1) + "px";
      ghost.setAttribute("aria-hidden", "true");
      document.body.appendChild(ghost);
      drag.ghost = ghost;
      if (origin >= 0) source.classList.add("drag-origin");
      note(word(stamps[stamp2].tip));
    }
    const dy = e.pointerType === "touch" ? 31 : 0;
    drag.ghost.style.left = e.clientX + "px";
    drag.ghost.style.top = e.clientY - dy + "px";
    let nearest = -1, dist = Infinity;
    const slots = all(".stop");
    slots.forEach((slot, i) => {
      const box = slot.getBoundingClientRect();
      const dx = (e.clientX - box.x - box.width / 2) / box.width;
      const y4 = (e.clientY - dy / 2 - box.y - box.height / 2) / box.height;
      const d = Math.hypot(dx, y4);
      if (d < 0.91 && d < dist) {
        nearest = i;
        dist = d;
      }
    });
    if (drag.target !== nearest) {
      drag.target = nearest;
      slots.forEach((el, i) => el.classList.toggle("target", i === nearest));
    }
  });
  document.addEventListener("pointerup", (e) => {
    const pressed = tap?.pointer === e.pointerId ? tap : null;
    if (pressed) tap = null;
    if (drag?.pointer === e.pointerId) {
      const { target, origin, stamp: stamp2, ghost, peeking } = drag;
      cancelDrag();
      if (ghost || peeking) {
        ignoreClick = true;
        if (!ghost) preview = window.setTimeout(showMessage, 1700);
        else if (target >= 0) placeStamp(stamp2, target, origin);
        else showMessage();
        return;
      }
    }
    if (pressed && !dialog.open && Math.hypot(e.clientX - pressed.x, e.clientY - pressed.y) <= 12 && pressed.button.contains(document.elementFromPoint(e.clientX, e.clientY))) {
      pressed.button.click();
      ignoreClick = true;
    }
  });
  document.addEventListener("pointercancel", () => {
    tap = null;
    cancelDrag();
    showMessage();
  });
  document.addEventListener("contextmenu", (e) => {
    if (drag && e.target.closest("[data-stamp],[data-slot]")) e.preventDefault();
  });
  window.addEventListener("blur", () => {
    tap = null;
    cancelDrag();
    showMessage();
  });
  document.addEventListener("click", (e) => {
    if (ignoreClick && e.detail) {
      ignoreClick = false;
      return;
    }
    clearTimeout(preview);
    if (e.target === dialog) {
      const rect = dialog.getBoundingClientRect();
      if (e.clientX < rect.x || e.clientY < rect.y || e.clientX > rect.right || e.clientY > rect.bottom) closePanel();
      return;
    }
    const button = e.target.closest("button");
    if (!button || button.disabled) return;
    if (button.dataset.do) command(button.dataset.do, Number(button.dataset.value));
    else if (button.dataset.stamp) placeStamp(button.dataset.stamp);
    else if (button.dataset.slot !== void 0) tapCloud(Number(button.dataset.slot));
  });
  for (const evt of ["pointerover", "focusin"]) at("#deck").addEventListener(evt, (event) => {
    if (finish || dialog.open || drag || suggested || "pointerType" in event && event.pointerType !== "mouse") return;
    const el = event.target.closest(".card");
    if (!el) return;
    clearTimeout(preview);
    preview = window.setTimeout(() => {
      previewStamp(el.dataset.stamp);
    }, 300);
  });
  at("#deck").addEventListener("pointerout", (e) => {
    if (!drag && e.pointerType === "mouse") showMessage();
  });
  at("#deck").addEventListener("focusout", showMessage);
  window.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (dialog.open) return;
    hideMove();
    if (e.key === "Escape") {
      tap = null;
      cancelDrag();
      selected = -1;
      if (!finish) render();
      return;
    }
    if (drag || e.repeat) return;
    if (e.key === "Enter" && e.target instanceof HTMLButtonElement && e.target.matches(":focus-visible")) return;
    if (e.key === "Enter") {
      e.preventDefault();
      fly();
      return;
    }
    if (finish) return;
    if (e.target instanceof HTMLButtonElement && /^(?:[1-5hr]|arrowleft|arrowright|delete|backspace)$/i.test(e.key)) e.target.blur();
    switch (e.key.toLowerCase()) {
      case "m":
        command("map", 0);
        break;
      case "?":
        command("help", 0);
        break;
      case "h":
        askHint();
        break;
      case "backspace":
        undo();
        break;
      case "delete":
        if (selected >= 0 && route[selected]) tapCloud(selected);
        break;
      case "r":
        selected = -1;
        edit(emptyRoute(level), -1);
        break;
      case "[":
        setOrder(order - 1);
        break;
      case "]":
        setOrder(order + 1);
        break;
      case "arrowleft":
      case "arrowright": {
        const d = e.key === "ArrowLeft" ? -1 : 1;
        selected = selected === -1 ? d === -1 ? route.length - 1 : 0 : (selected + d + route.length) % route.length;
        render();
        announce(all(".stop")[selected].getAttribute("aria-label"));
        break;
      }
      default:
        if (!/^[1-5]$/.test(e.key) || !level.deck[Number(e.key) - 1]) return;
        placeStamp(level.deck[Number(e.key) - 1]);
    }
    e.preventDefault();
  });
  window.addEventListener("resize", () => {
    hideMove();
    resize();
  });
  document.fonts?.ready.then(resize);
  dress(art);
  syncPrefs();
  start(save.current, false, true);
})();
