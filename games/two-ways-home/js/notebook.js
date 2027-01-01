// The owl's notebook. The diagram, the equations and the counts are computed from the puzzle itself.
(function (root) {
  root.CREDITS = ['Carefree', 'Monkeys Spinning Monkeys', 'Merry Go', 'Sneaky Snitch', 'Thatched Villagers', 'Island Meet and Greet', 'Blue Ska', 'Fluffing a Duck', 'Dance of the Sugar Plum Fairy'];
  const { build, solve, gateOf, describe, G } = root.CT;
  const LET = 'fghklmnpqrs', OBJ = 'ABCDEFGH';
  const sub = n => '₀₁₂₃₄₅₆₇₈₉'[n];

  // Give every node and edge a name; a gate that appears twice keeps its letter.
  function names(L) {
    const B = build(L), by = new Map(), legend = [];
    let gaps = 0, inc = 0;
    const many = B.slots.length > 1;
    const eName = B.edges.map(e => {
      if (e.slot !== null) return 'x' + (many ? sub(++gaps) : '');
      if (!e.g) { const n = 'i' + sub(++inc); legend.push([n, 'the inclusion, which changes nobody']); return n; }
      if (!by.has(e.g.id)) {
        const n = e.g.m || LET[[...by.values()].filter(v => LET.includes(v)).length];
        by.set(e.g.id, n); legend.push([n, e.g.hidden ? e.g.say + ' (behind the curtain)' : e.g.say]);
      }
      return L.lay === 'ladder' && !e.g.F ? `L(${by.get(e.g.id)})` : by.get(e.g.id);
    });
    let nName = B.nodes.map((_, i) => OBJ[i]);
    if (L.lay === 'into') nName = ['W', 'A × B', 'A', 'B'];
    if (L.lay === 'outof') nName = ['A', 'B', 'A + B', 'C', 'D'].slice(0, B.nodes.length);
    if (L.lay === 'outof' && B.nodes.length === 5) nName[4] = 'D';
    if (L.B && !L.B.length) { nName[1] = '∅'; nName[2] = 'A + ∅'; }
    if (L.lay === 'guess') nName = ['P', ...L.see.map((_, i) => 'A' + sub(i + 1))];
    if (L.lay === 'couples') { nName = ['A', 'B', 'C', 'D', 'E'].slice(0, B.nodes.length); }
    if (L.lay === 'ladder') { nName = ['L(A)', 'L(B)', 'L(C)', 'L(A)', 'L(B)', 'L(C)']; }
    return { B, eName, nName, legend };
  }

  function diagram(L) {
    const { B, eName, nName } = names(L);
    let nodes = B.nodes.map((n, i) => ({ u: n.u, v: n.v, name: nName[i] }));
    let edges = B.edges.map((e, i) => ({ a: e.a, b: e.b, via: e.via, name: eName[i], dash: e.slot !== null }));
    const shift = (k, d) => { nodes = nodes.map(n => ({ ...n, u: d + n.u * k })); edges = edges.map(e => ({ ...e, via: [d + e.via[0] * k, e.via[1]] })); };
    if (L.lay === 'guess') { // the critter itself is an arrow 1 -> P
      shift(0.66, 0.34);
      edges.forEach(e => { e.side = nodes[e.b].v < 0.4 ? -1 : 1; });
      const one = nodes.push({ u: 0, v: 0.5, name: '1' }) - 1;
      edges.push({ a: one, b: 0, via: [0.2, 0.5], name: 'x', dash: true });
      L.see.forEach((_, i) => { const z = nodes[i + 1]; edges.push({ a: one, b: i + 1, via: [0.35, z.v < 0.4 ? -0.15 : z.v > 0.6 ? 1.15 : 0.86], name: 'a' + sub(i + 1), side: z.v < 0.4 ? 1 : -1 }); });
    }
    if (L.pick) {
      shift(0.74, 0.26);
      const e = nodes.push({ u: 0, v: 0.5, name: 'E' }) - 1, d = B.pick.type === 'two';
      if (d) { nodes[e].name = 'P'; edges.push({ a: e, b: 0, via: [0.12, 0.2], name: 'p', dash: true }, { a: e, b: 1, via: [0.12, 0.8], name: 'q', dash: true }); }
      else edges.push({ a: e, b: 0, via: [0.13, 0.5], name: 'e', dash: true });
    }
    const X = u => 70 + u * 560, Y = v => 50 + v * 190;
    let s = '';
    for (const e of edges) {
      const P = nodes[e.a], Q = nodes[e.b], p = [X(P.u), Y(P.v)], q = [X(Q.u), Y(Q.v)], c = [X(e.via[0]), Y(e.via[1])];
      const cut = (o, w, name) => { const d = Math.hypot(w[0] - o[0], w[1] - o[1]) || 1, r = 20 + Math.max(0, name.length - 1) * 5 * Math.abs(w[0] - o[0]) / d; return [o[0] + (w[0] - o[0]) * r / d, o[1] + (w[1] - o[1]) * r / d]; };
      const a = cut(p, c, P.name), b = cut(q, c, Q.name), t = Math.atan2(b[1] - c[1], b[0] - c[0]), col = e.dash ? '#d63c5e' : '#1c2550';
      const h = d => `${b[0] - 11 * Math.cos(t + d)},${b[1] - 11 * Math.sin(t + d)}`;
      s += `<path d="M${a} Q${c} ${b}" fill="none" stroke="${col}" stroke-width="2.200" ${e.dash ? 'stroke-dasharray="7 6"' : ''}/><path d="M${h(0.45)} L${b} L${h(-0.45)}" fill="none" stroke="${col}" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/>`;
      const m = [0, 1].map(i => (a[i] + 2 * c[i] + b[i]) / 4), dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1, up = e.side || ((P.v + Q.v) / 2 > 0.55 ? -1 : 1), far = 17 + 5 * (e.name.length - 1) * Math.abs(dy) / n;
      e.at = [m[0] + far * up * dy / n, m[1] - far * up * dx / n];
    }
    s += edges.map(e => `<text x="${e.at[0]}" y="${e.at[1]}" ${e.dash ? 'class="q"' : ''}>${e.name}</text>`).join('') + nodes.map(n => `<text x="${X(n.u)}" y="${Y(n.v)}" style="font-style:normal">${n.name}</text>`).join('');
    return `<div class="paper"><svg viewBox="0 0 700 290" role="img" aria-label="The puzzle drawn as a diagram of arrows">${s}</svg></div>`;
  }

  function equations(L) {
    const { B, eName } = names(L), say = (p, tail) => [...p].reverse().map(e => (B.edges[e].slot !== null ? `<b>${eName[e]}</b>` : eName[e])).concat(tail ? [tail] : []).join(' ∘ ');
    return B.tests.map((t, i) => {
      if (t.want) return `<p class="eq">${say(t.p, '<b>x</b>')} = a${sub(i + 1)}</p>`;
      if (B.pick) return B.pick.type === 'two' ? `<p class="eq">${say(t.p, '<b>p</b>')} = ${say(t.q, '<b>q</b>')}</p>` : `<p class="eq">${say(t.p, '<b>e</b>')} = ${say(t.q, '<b>e</b>')}</p>`;
      return `<p class="eq">${say(t.p)} = ${say(t.q)}</p>`;
    }).join('');
  }

  function counted(L) {
    const s = solve(L), n = (k, w) => `${k} ${w}${k === 1 ? '' : 's'}`;
    if (s.good) {
      const two = !!(L.lay === 'couples'), k = s.good.filter(Boolean).length;
      const who = L.pick.filter((_, i) => s.good[i]).map(x => (two ? x.map(describe).join(' with ') : describe(x)));
      return [`Of the ${n(L.pick.length, two ? 'couple' : 'critter')} on offer, ${k} match. Any selection of those ${k} would pass the test, so there are ${2 ** k} selections that commute. Only the full one is universal.`, who.join('; ')];
    }
    const say = g => (typeof g === 'string' ? describe(g) : g.say);
    return [`There ${s.ways === 1 ? 'is' : 'are'} ${n(s.ways, 'way')} to fill the ${B1(L) > 1 ? 'gaps' : 'gap'} from the tray, and ${s.wins.length} of them make${s.wins.length === 1 ? 's' : ''} the diagram commute.`,
      s.wins.map(w => w.map(i => say(L.tray[i])).join(' | then | ').replaceAll(' | then | ', L.lay === 'guess' ? '' : '; next: ')).join('<br>or: ')];
  }
  const B1 = L => build(L).slots.length;

  function puzzle(w, l) {
    const W = root.WORLDS[w], L = W.levels[l], [count, answer] = counted(L), { legend } = names(L);
    return `<p class="where">${W.name}, puzzle ${l + 1} of ${W.levels.length}</p><h3>${L.title}</h3>${diagram(L)}${equations(L)}<p>${L.text}</p>
      <ul>${legend.map(([a, b]) => `<li><i>${a}</i>${b}</li>`).join('')}</ul><p>${count}</p>
      <details><summary>Show the answer</summary><p>${answer}</p></details><h4>${W.math}</h4><p>${W.about}</p>`;
  }
  const all = () => `<p>Eight islands, one idea each. A child can play them in any order.</p>` + root.WORLDS.map((W, w) => `<h4>${W.name}: ${W.math}</h4><p>${W.about}</p>${W.levels.map((L, l) => `<button class="open" data-w="${w}" data-l="${l}">${l + 1}. ${L.title}</button>`).join('<br>')}`).join('');

  const WORDS = [
    ['An island', 'An object: the set of critters that can stand there.'],
    ['A gate', 'An arrow: a function from one island’s critters to the next one’s. The pad on the bridge is where it happens, and the sign beside it says what the function does.'],
    ['A critter', 'An element, which is the same as an arrow from the one-point set, 1 → A. Placing a critter tile in a gap is placing such an arrow.'],
    ['A road', 'A composite of arrows. A bridge without a gate is an identity or an inclusion.'],
    ['The twins', 'One element followed along two parallel roads.'],
    ['The hug', 'Equality. The twins become one critter because they are the same element. When everyone hugs, the diagram commutes.'],
    ['Why everyone must walk', 'Two functions are equal when they agree at every element. In categorical words, 1 is a separator in the category of sets.'],
    ['A gap', 'A missing arrow, drawn dashed in these diagrams. The puzzle is its existence, and usually its uniqueness.'],
    ['The tray', 'A few arrows picked from a Hom-set. Tiles are drawn by what they do, since that is all an arrow in Set is.'],
    ['A gate with several boards', 'Each board is a rule for one kind of visitor. An arrow out of a coproduct is the same as a family of arrows, one for each part, so the boards really are independent and nothing is lost by splitting them. On the shadow windows the boards are only examples of one rule.'],
    ['Boards joined by a red arrow', 'A composite: first one, then the other.'],
    ['Animal, colour, hat', 'The three projections of a look. Every critter is a point of the product Animal × Colour × Hat.'],
    ['Tummy signs', 'Each colour has its own sign, one to one. That is an isomorphism between Colour and Sign, so a colour-blind player loses no information.'],
    ['The pops', 'A critter’s pop is higher or lower by colour, and says nothing about its animal or its hat. That is the colour projection again, this time for the ears.'],
    ['The noises of the gates', 'Splat, boing, toot: each kind of gate has its own noise, a label on the arrow. A gate behind a curtain keeps its noise secret, so you still have to learn it from what it does.'],
    ['A train', 'A list of critters, a value of the functor List. A lone critter is a train of one, through the unit of the list monad.'],
    ['The map', 'A partially ordered set, which is a category with at most one arrow between any two objects. An arrow goes from each puzzle to the later ones on its island. The eight islands are not related, so the map is a coproduct of eight chains.'],
    ['What is unlocked', 'A down-closed set in that order: if a puzzle is open, so are all those before it.'],
    ['The sky', 'It moves from morning to night along the islands. Listed in order, islands to hours is an order-preserving map, which is a functor between two ordered sets.'],
    ['An empty basket', 'The empty set. No critter starts there, so its road can never cause a mismatch.'],
    ['Taking a tile back', 'The gap is filled by at most one tile, a function into Tiles + 1. The extra point is “empty”.'],
    ['Pressing the button twice', 'It only hurries the walk. The time taken is not part of the arrow, and the result is the same.'],
    ['Clouds, hills, music and confetti', 'These are just for joy. No theorem is claimed.'],
  ];
  const words = () => `<h3>What everything is</h3><p>The game takes place in the category of finite sets and functions.</p><dl>${WORDS.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl><h4>Rules for reading the diagrams</h4><p>Red dashed arrows are the ones the player supplies. Composition reads from right to left, so g ∘ f means first f, then g. An equation holds on the island where the critters start.</p><h4>Music</h4><p>${root.CREDITS.map(t => `“${t}”`).join(', ')}: by Kevin MacLeod (<a href="https://incompetech.com">incompetech.com</a>), licensed under <a href="https://creativecommons.org/licenses/by/4.0/">Creative Commons: By Attribution 4.0</a>. The pieces were shortened and made quieter for this game.</p>`;

  const $ = id => document.getElementById(id);
  let here = [0, 0], tab = 0;
  const TABS = ['This puzzle', 'All islands', 'What everything is'];
  function show(t) {
    tab = t;
    $('tabs').innerHTML = TABS.map((n, i) => `<button role="tab" id="tab${i}" aria-selected="${i === t}">${n}</button>`).join('');
    $('page').innerHTML = [() => puzzle(...here), all, words][t]();
    $('page').scrollTop = 0;
  }
  $('tabs').addEventListener('click', e => { const i = [...$('tabs').children].indexOf(e.target.closest('button')); if (i >= 0) { show(i); $('tab' + i).focus(); } });
  $('page').addEventListener('click', e => { const b = e.target.closest('.open'); if (b) { here = [+b.dataset.w, +b.dataset.l]; show(0); } });
  $('shut').addEventListener('click', () => $('book').close());
  $('book').addEventListener('click', e => { if (e.target === $('book')) $('book').close(); });

  $('book').addEventListener('close', () => root.SOUND.hush(false));

  root.BOOK = { open(at) { if (at) here = at; show(at ? 0 : 1); root.SOUND.hush(true); $('book').showModal(); $('page').focus(); }, puzzle };
})(this);
