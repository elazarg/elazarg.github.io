// Small rounded lettering for the wooden signs. Paths keep the lettering
// and spacing identical on a tablet, offline, and in exported SVG frames.
(() => {
  'use strict';
  const game = globalThis.PotionPals;
  const glyphs = {
    A: [54, 'M0 68L26 2Q27 -1 28 2L54 68M9 47H45'],
    B: [48, 'M1 68V1H23Q44 0 44 17Q44 33 24 33H2M22 33Q48 32 48 51Q48 69 24 68H1'],
    C: [49, 'M48 7C25 -11 0 6 0 34S24 79 49 61'],
    D: [50, 'M1 68V1H16C61 0 61 69 16 68Z'],
    E: [42, 'M42 1H1V68H42M2 33H34'],
    F: [42, 'M42 1H1V68M2 34H34'],
    G: [51, 'M49 8C25 -12 0 6 0 34S24 78 50 62V38H33'],
    H: [48, 'M1 1V68M47 1V68M2 34H46'],
    I: [10, 'M5 1V68'],
    J: [39, 'M38 1V47Q37 77 1 65'],
    K: [47, 'M1 1V68M45 1L2 41M21 25L47 68'],
    L: [40, 'M1 1V68H40'],
    M: [62, 'M0 68L3 1L31 49L59 1L62 68'],
    N: [51, 'M1 68V1L50 68V1'],
    O: [54, 'M27 0C-9 0 -9 69 27 69S63 0 27 0Z'],
    P: [47, 'M1 68V1H22C55 -1 55 44 22 42H2'],
    Q: [56, 'M27 0C-9 0 -9 69 27 69S63 0 27 0ZM36 52L55 74'],
    R: [48, 'M1 68V1H24C54 0 54 38 24 38H1M23 38L47 68'],
    S: [46, 'M43 6C27 -4 2 -2 2 16C2 37 45 30 45 51C45 71 18 74 1 62'],
    T: [46, 'M0 1H46M23 2V68'],
    U: [51, 'M1 1V43C1 78 50 78 50 43V1'],
    V: [51, 'M0 1L25 68L51 1'],
    W: [76, 'M0 1L15 68L38 13L61 68L76 1'],
    X: [48, 'M1 1L47 68M47 1L1 68'],
    Y: [49, 'M0 1L24 37L49 1M24 37V68'],
    Z: [46, 'M1 1H45L1 68H45'],
    a: [42, 'M41 23V68M40 34C28 11 0 19 0 46C0 71 26 78 40 57'],
    b: [43, 'M1 -2V68M2 33C14 12 42 18 42 45S15 77 2 57'],
    c: [36, 'M36 24C15 13 0 27 0 45S16 76 36 65'],
    d: [43, 'M42 -2V68M41 34C29 12 1 18 1 45S28 77 41 57'],
    e: [41, 'M2 44H40C41 13 1 12 1 45Q1 78 36 65'],
    f: [28, 'M29 0Q8 -6 8 18V68M-2 24H24'],
    g: [43, 'M42 22V65Q41 96 6 84M41 33C29 13 1 18 1 44S28 75 41 55'],
    h: [40, 'M1 -2V68M2 36Q10 19 25 21Q40 22 40 42V68'],
    i: [4, 'M2 23V68M2 0V.6'],
    j: [8, 'M5 23V67Q6 87 -6 87M5 0V.6'],
    k: [39, 'M1 -2V68M38 22L2 50M18 40L39 68'],
    l: [5, 'M2 -2V68'],
    m: [64, 'M1 22V68M2 34C13 12 32 19 32 40V68M33 34C45 12 63 19 63 40V68'],
    n: [41, 'M1 22V68M2 36Q11 19 25 21Q40 22 40 42V68'],
    o: [43, 'M22 21C-7 21 -7 69 22 69C50 69 50 21 22 21Z'],
    p: [43, 'M1 22V87M2 33C14 12 42 18 42 45S15 77 2 57'],
    q: [43, 'M42 22V87M41 34C29 12 1 18 1 45S28 77 41 57'],
    r: [27, 'M1 22V68M2 42Q9 21 27 21'],
    s: [34, 'M32 24C21 18 2 19 2 32C2 46 34 41 34 56C34 71 13 72 1 65'],
    t: [27, 'M10 6V53Q10 72 27 67M0 23H26'],
    u: [41, 'M40 22V68M39 54Q30 71 16 69Q1 68 1 49V22'],
    v: [41, 'M0 22L20 68L41 22'],
    w: [60, 'M0 22L13 68L30 31L47 68L60 22'],
    x: [37, 'M1 22L36 68M36 22L1 68'],
    y: [42, 'M0 22L20 65M42 22L19 73Q14 86 3 87'],
    z: [35, 'M1 22H34L1 68H34'],
    0: [46, 'M23 1C-8 1 -8 68 23 68S54 1 23 1Z'],
    1: [26, 'M0 16L22 1V68'],
    2: [44, 'M1 10Q9 0 23 1C44 1 49 19 37 33L1 68H44'],
    3: [43, 'M1 6C46 -13 53 30 20 32C55 31 50 83 1 63'],
    4: [47, 'M36 68V1H30L0 46H47'],
    5: [43, 'M41 1H6L3 30C51 10 59 85 1 64'],
    6: [44, 'M39 4C18 -6 0 10 0 43Q1 69 23 69C55 69 49 17 16 30Q9 32 1 39'],
    7: [44, 'M0 1H44L14 68'],
    8: [44, 'M22 33C50 35 50 69 22 69S-6 35 22 33C-4 30 -3 0 22 0S48 30 22 33Z'],
    9: [45, 'M4 65C25 75 44 59 44 26Q43 0 21 0C-11 0 -5 52 28 39Q35 37 43 30'],
    '!': [4, 'M2 1L2 41M2 67V68'],
    '?': [40, 'M1 8C20 -11 51 4 36 26Q19 36 19 43M19 67V68'],
    '/': [32, 'M0 76L32 -4'],
    '.': [4, 'M2 67V68'],
    '+': [46, 'M1 39H45M23 17V61'],
    ' ': [13, ''],
    // Hebrew, drawn with the same round brush. It has one case, so it is a little shorter than the capitals.
    א: [42, 'M2 9L41 68M39 9Q40 30 25 41M3 68Q0 45 15 31'],
    ב: [46, 'M3 9H20Q36 9 36 26V68M0 68H46'],
    ג: [28, 'M5 9H10Q20 9 20 23V46L27 68M20 48Q7 49 2 68'],
    ד: [43, 'M0 9H43M34 9V68'],
    ה: [41, 'M1 9H23Q40 9 40 28V68M5 37V68'],
    ו: [11, 'M0 9Q10 9 10 22V68'],
    ז: [24, 'M0 10L24 8M13 10Q17 38 11 68'],
    ח: [41, 'M4 68V9H23Q40 9 40 28V68'],
    ט: [45, 'M3 9V42Q3 68 24 68Q45 68 45 38Q45 9 30 9Q21 10 20 23'],
    י: [11, 'M0 9Q10 9 10 21V35'],
    כ: [36, 'M1 9H13Q35 9 35 38.500Q35 68 13 68H1'],
    ך: [34, 'M0 9H16Q33 9 33 28V86'],
    ל: [36, 'M4 -12V9H21Q35 9 35 24Q35 42 15 68'],
    מ: [47, 'M2 9L11 27M3 68L11 27Q16 9 29 9Q46 9 46 30V68H27'],
    ם: [43, 'M2 9H25Q42 9 42 26V68H4V9'],
    נ: [25, 'M6 9H9Q23 9 23 25V68H1'],
    ן: [11, 'M0 9Q10 9 10 22V86'],
    ס: [47, 'M0 9H24Q46 9 46 36Q46 68 25 68Q4 68 4 36V9'],
    ע: [44, 'M3 9L19 61M42 9V31Q42 60 1 73'],
    פ: [41, 'M19 37H5V22Q5 9 19 9Q40 9 40 38Q40 68 18 68H1'],
    ף: [39, 'M19 37H5V22Q5 9 19 9Q38 9 38 31V86'],
    צ: [42, 'M2 9L39 56V68H1M40 9Q41 29 24 37'],
    ץ: [39, 'M1 9L18 38V86M38 9Q38 33 18 42'],
    ק: [41, 'M0 9H22Q40 9 40 26Q40 41 25 60M5 35V86'],
    ר: [37, 'M0 9H17Q36 9 36 29V68'],
    ש: [58, 'M2 9V40Q2 68 29 68Q56 68 56 38V9M29 9V24Q29 41 4 47'],
    ת: [47, 'M5 9H27Q46 9 46 28V68M13 10V54Q13 68 0 68'],
    '־': [20, 'M0 12H20'],
    ',': [6, 'M4 67Q5 74 0 80'],
  };

  // Glyphs are laid out from the left, so a Hebrew line is turned round and its numbers turned back.
  const inOrder = text => /[א-ת]/.test(text) ? text.match(/\d+(?: \/ \d+)*|[^]/g).reverse().join('') : text;

  // All measures refer to the centre and total cap height, including ink.
  function letters(value, x, y, height, options = {}) {
    const { fill = '#fff8d7', edge = '#572511', weight = 18,
      border = 6, depth = 5, maxWidth = Infinity, spacing = weight + 8 } = options;
    let width = -spacing;
    let glyphsInLine = '';
    for (const ch of inOrder(game.word ? game.word(String(value)) : String(value))) {
      const [advance, path] = glyphs[ch] || glyphs[' '];
      width += spacing;
      if (path) glyphsInLine += '<path transform="translate(' + width + ')" d="' + path + '"/>';
      width += advance;
    }
    const scale = Math.min(height / (68 + weight), maxWidth / (width + weight + border * 2));
    const ink = (colour, size, dy) => '<g stroke="' + colour + '" stroke-width="' + size +
      '" transform="translate(0 ' + dy + ')">' + glyphsInLine + '</g>';
    return '<g fill="none" stroke-linecap="round" stroke-linejoin="round" transform="translate(' +
      x + ' ' + y + ') scale(' + scale + ') translate(' + (-width / 2) + ' -34)">' +
      (edge && depth ? ink(edge, weight + border * 2, depth) : '') +
      (edge && border ? ink(edge, weight + border * 2, 0) : '') +
      ink(fill, weight, 0) + '</g>';
  }
  letters.can = text => [...text].every(ch => glyphs[ch]);
  game.letters = letters;
})();
