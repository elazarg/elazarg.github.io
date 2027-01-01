// A pal is an ordered pair, encoded as two letters. A group is an ordered
// product of 1–3 pals. All changes below are pure, including the size changes.
globalThis.PotionPals = (() => {
  'use strict';

  const colours = { b: 'blue', p: 'pink', g: 'gold' };
  const animals = { c: 'cat', r: 'bunny', b: 'bear' };
  const key = row => row.join('');
  const same = (a, b) => key(a) === key(b);
  const describe = row => row.map(p => colours[p[0]] + ' ' + animals[p[1]]).join(', ');
  const pair = (colour, animal) => p => colour(p) + animal(p);
  const colour = p => p[0];
  const animal = p => p[1];
  const dye = c => pair(() => c, animal);
  const form = a => pair(colour, () => a);
  const first = f => ([head, ...tail]) => [f(head), ...tail];
  const every = f => row => row.map(f);
  const relabel = table => every(pair(p => table[colour(p)], animal));

  // The type of a trick depends only on the number of pals. Reach is shared
  // by the stage, the preview and the animation so they all point at the
  // same participants. Potions act locally and wands act on the entire row.
  const spells = {};
  function define(id, asset, name, tip, apply, { min = 1, max = 3, change = 0, reach = 1 } = {}) {
    const family = asset.startsWith('flask-') ? 'potion' : reach===3 ? 'wand' : 'prop';
    spells[id] = { id, asset, family, name, tip, apply, min, max, change, reach };
  }

  for (const [c, name] of Object.entries(colours)) {
    define(name, 'flask-'+name, name[0].toUpperCase() + name.slice(1),
      'Paint the first pal ' + name, first(dye(c)));
  }
  for (const [a, name] of Object.entries(animals)) {
    define(name, 'flask-green', name[0].toUpperCase() + name.slice(1),
      'Turn the first pal into a ' + name, first(form(a)));
  }
  define('twin', 'tool-mirror', 'Twins', 'The mirror makes a twin of the first pal',
    ([x, ...rest]) => [x, x, ...rest], { max: 2, change: 1 });
  define('turn', 'tool-spring', 'Turn', 'Bounce the first pal to the end of the line',
    ([x, ...rest]) => [...rest, x], { min: 2 });
  define('bye', 'tool-balloon', 'Fly away', 'The first pal rides the balloon home',
    ([, ...rest]) => rest, { min: 2, change: -1 });
  define('fuse', 'tool-brush', 'Paint and fly', 'The first pal paints the second with its colour, then flies home',
    ([x, y, ...rest]) => [colour(x) + animal(y), ...rest], { min: 2, change: -1, reach: 2 });
  define('trade', 'tool-trade', 'Trade', 'Swap the colours of the first two pals. Both stay',
    ([x, y, ...rest]) => [colour(y) + animal(x), colour(x) + animal(y), ...rest], { min: 2, reach: 2 });
  define('wheel', 'tool-wheel', 'Rainbow', 'All pals change colour. Blue to pink, pink to gold, gold to blue',
    relabel({ b: 'p', p: 'g', g: 'b' }), { reach: 3 });
  define('flip', 'tool-flip', 'Berry', 'All blue pals turn pink and all pink pals turn blue',
    relabel({ b: 'p', p: 'b', g: 'g' }), { reach: 3 });
  define('sun', 'tool-sun', 'Sunset', 'Turn every pink pal gold',
    relabel({ b: 'b', p: 'g', g: 'g' }), { reach: 3 });
  define('morph', 'tool-morph', 'Forest', 'All cats become bunnies, bunnies become bears, bears become cats',
    every(pair(colour, p => ({ c: 'r', r: 'b', b: 'c' })[animal(p)])), { reach: 3 });

  const capacity = level => Math.max(level.start.length, ...goals(level).map(row=>row.length));
  const goals = level => level.trail || [level.goal];
  const fits = (id, n, slots = 3) =>
    n >= spells[id].min && n <= spells[id].max && n + spells[id].change <= slots;
  function cast(row, id, slots) {
    return fits(id, row.length, slots) ? spells[id].apply(row) : row;
  }
  const brew = (row, ids, slots) => ids.reduce((r, id) => cast(r, id, slots), row);

  // Enumerating the small finite products makes hints exact. The search
  // proceeds backwards from the wish so it also detects a lost ingredient.
  const pals = Object.keys(colours).flatMap(c => Object.keys(animals).map(a => c + a));
  const groups = [[]];
  for (let n = 1; n <= 3; n++) {
    groups[n] = (n === 1 ? [[]] : groups[n - 1]).flatMap(g => pals.map(p => [...g, p]));
  }
  const universe = groups.flat();

  function incomingSteps(shelf, slots) {
    const incoming = new Map();
    for (const row of universe) {
      if (row.length > slots) continue;
      const from = key(row);
      for (const id of shelf) {
        const to = key(cast(row, id, slots));
        if (from === to) continue;
        if (!incoming.has(to)) incoming.set(to, []);
        incoming.get(to).push(from);
      }
    }
    return incoming;
  }

  function distances(goal, incoming) {
    const queue = [key(goal)];
    const steps = new Map([[queue[0], 0]]);
    for (let i = 0; i < queue.length; i++) {
      const to = queue[i];
      for (const from of incoming.get(to) || []) {
        if (steps.has(from)) continue;
        steps.set(from, steps.get(to) + 1);
        queue.push(from);
      }
    }
    return steps;
  }

  function guide(level) {
    const slots = capacity(level);
    const wishes = goals(level);
    const incoming = incomingSteps(level.shelf,slots);
    const steps = wishes.map(goal=>distances(goal,incoming));
    const light = new Map(wishes.map((goal,i)=>[key(goal),1<<i]));
    const full = (1<<wishes.length)-1;
    const collect = (row,mask=0) => mask | (light.get(key(row)) || 0);

    // Try each remaining wish as the next stop. If a shortest path passes
    // through another unlit wish earlier, that order is also considered.
    // There are just eight subsets even on the longest trail.
    const tails = steps.map(()=>[]);
    function route(row,mask=0) {
      const k=key(row);
      mask |= light.get(k) || 0;
      if (mask===full) return { cost:0, target:-1 };
      let cost=Infinity, target=-1;
      for (let i=0;i<wishes.length;i++) {
        if (mask & (1<<i)) continue;
        const first=steps[i].get(k);
        if (first===undefined) continue;
        const rest=tails[i][mask] ??= route(wishes[i],mask | (1<<i)).cost;
        if (first+rest<cost) {
          cost=first+rest;
          target=i;
        }
      }
      return {cost,target};
    }
    const left = (row,mask) => route(row,mask).cost;
    const par = left(level.start);
    if (!Number.isFinite(par) || par < 1) throw Error('Invalid wish ' + key(level.goal));

    function suggest(row, history = [], mask=0) {
      mask=collect(row,mask);
      const here = left(row,mask);
      if (here === 0) return null;
      // A short rewind can beat a long detour. Once a rewind is recommended,
      // repeated hints always terminate, even if a spell erased information.
      for (let i = 1; i <= history.length && i < here; i++) {
        const past=history[history.length-i];
        if (left(past.row,past.mask) + i < here) return 'undo';
      }
      if (here === Infinity) return null;
      return level.shelf.find(id => left(cast(row, id, slots),mask) === here - 1);
    }
    return { left, suggest, par, collect, full, next:(row,mask)=>route(row,mask).target };
  }

  function stars(moves, par) {
    return Math.max(1, Math.min(3, 3 + par - moves));
  }

  return { colours, animals, key, same, describe, spells, capacity, fits, cast, brew, universe, guide, stars };
})();
