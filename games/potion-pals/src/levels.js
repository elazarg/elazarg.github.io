(() => {
  'use strict';
  const game = globalThis.PotionPals;
  const { cast, capacity, key, universe, guide } = game;

  const woods = [
    { name: 'Sunny Glade', art: 'glade' },
    { name: 'Blossom Brook', art: 'blossom' },
    { name: 'Honey Hollow', art: 'honey' },
    { name: 'Twilight Grove', art: 'twilight' },
    { name: 'Starfall Wood', art: 'starfall' },
  ];

  // The two letters of each pal are colour (blue/pink/gold), then
  // animal (cat/rabbit/bear). Specify wishes, never their solutions.
  const levels = [
    // Start with familiar colours and learn to change just one feature.
    ['bc', 'pc', 'blue pink gold'],
    ['gb', 'bb', 'blue pink gold'],
    ['pr', 'pc', 'pink cat gold'],
    ['gc', 'br', 'blue pink bunny'],
    ['br', 'pb', 'pink bear gold cat'],
    ['pb', 'pb pb', 'blue twin pink turn'],
    ['br br', 'pr br', 'blue pink gold'],
    ['gb', 'pb gb', 'pink twin gold turn'],

    // The order of a pair matters. Coats and animals can travel separately.
    ['bc pr', 'pr bc', 'pink turn blue'],
    ['pb bc', 'gc pb', 'blue gold turn pink'],
    ['bc pr', 'pc br', 'turn trade'],
    ['pr bb', 'bc pr', 'bunny cat turn'],
    ['gc', 'br gr', 'blue bunny twin gold turn'],
    ['gb pr', 'gr', 'gold fuse pink'],
    ['bc pb', 'pc', 'turn fuse pink cat'],
    ['br pb', 'pc pc', 'turn fuse cat twin pink'],

    // Build a procession, or let an extra pal go.
    ['gc br pb', 'br pb gc', 'trade turn'],
    ['bb gr pc', 'gr pc', 'turn bye gold'],
    ['pc gb', 'gb gb pc', 'turn twin blue'],
    ['gr bc pr', 'pr gr', 'turn bye bunny'],
    ['gc br pb', 'pr gb bc', 'trade turn gold'],
    ['bc gr pb', 'bb pc', 'trade turn fuse'],
    ['gc br pb', 'gr gr bc', 'twin turn trade bye'],
    ['pr', 'pc br pr', 'blue cat twin turn gold'],

    // A single recipe has to work on the entire palette. These lineups
    // display the outputs on blue, pink and gold in that order.
    ['bc pr gb', 'pc gr bb', 'wheel flip sun'],
    ['bb pc gr', 'pb bc gr', 'wheel flip'],
    ['br pb gc', 'br gb pc', 'flip wheel'],
    ['bc pr gb', 'bc gr gb', 'wheel flip sun'],
    ['br pb gc', 'gr gb pc', 'wheel flip sun'],
    ['bb pr gc', 'bb br pc', 'flip sun wheel'],
    ['bc pr gb', 'pc br pb', 'sun wheel flip'],
    ['br pc gb', 'pr pc pb', 'wheel flip sun'],

    // Combine transformations of the whole group with structural changes.
    ['bc pr gb', 'br pb gc', 'wheel morph flip'],
    ['br pb gc', 'gr pb bc', 'morph trade turn'],
    ['gc br pb', 'bc gr gb', 'trade gold morph turn'],
    ['pb', 'pb bb pr', 'blue bunny twin trade turn'],
    ['bc pr gb', 'bb pc pr', 'turn trade wheel sun'],
    ['pc br gb', 'pc br br', 'turn bye twin morph wheel'],
    ['gc pr bb', 'bb bc bc', 'flip turn fuse twin wheel'],
    ['br pc gb', 'pc pr bc', 'twin turn trade fuse morph'],
  ].map(([start, goal, shelf], index) => ({
    start: start.split(' '), goal: goal.split(' '), shelf: shelf.split(' '),
    index, wood: Math.floor(index / 8),
  }));

  const bonusDepths = [[1,2], [2,3], [3,4,5], [2,3,4], [5,6,7,8]];

  // Three wishes share one continuous lineup. The display order carries
  // no rule about the order in which they should be visited.
  const trails = [
    ['bc',       ['pc','gr','pr'],              'pink gold bunny cat'],
    ['bc pr',    ['bc br','pc br','pr gc'],     'turn trade gold blue pink'],
    ['gc br',    ['gb br gb','bb gr','br br gc'],'turn twin bye trade morph'],
    ['bc pr gb', ['gc br pb','pc pr pb','bc gr pb'],'wheel flip sun'],
    ['br pc gb', ['bc pb pb','pr bb','pr pc'],  'turn trade fuse twin morph'],
  ].map(([start,rows,shelf],wood) => {
    const trail=rows.map(row=>row.split(' '));
    return { start:start.split(' '), goal:trail[0], shelf:shelf.split(' '), trail, wood, index:-2 };
  });

  // Sample a fresh state in a chosen layer of the forward orbit. If a
  // shelf runs out of possibilities, try a different shelf at the same
  // difficulty. A deep walk with loops would give a misleading rating.
  function remix(wood, random = Math.random, previous = '') {
    const pick = items => items[Math.floor(random() * items.length)];
    const forest = levels.slice(8*wood, 8*wood+8);
    const depth = pick(bonusDepths[wood]);
    for (let attempt = 0; attempt < 18; attempt++) {
      const sample = pick(forest);
      const slots = capacity(sample);
      const { shelf } = sample;
      let start = pick(universe.filter(row => row.length === sample.start.length));
      if (wood === 3) start = ['b', 'p', 'g'].map(c => c + pick(['c', 'r', 'b']));
      const seen = new Set([key(start)]);
      let layer = [start];
      for (let d = 0; d < depth && layer.length; d++) {
        const next = [];
        for (const row of layer) {
          for (const id of shelf) {
            const after = cast(row, id, slots);
            if (seen.has(key(after))) continue;
            seen.add(key(after));
            next.push(after);
          }
        }
        layer = next;
      }
      const goals = layer.filter(row =>
        key(row) !== key(start) && key(row) !== previous && Math.max(start.length, row.length) === slots);
      if (goals.length) return { start, goal: pick(goals), shelf, wood, index: -1 };
    }
    // A bounded fallback keeps the generator total even for a constant RNG.
    const alternative = forest.find(l => key(l.goal) !== previous && bonusDepths[wood].includes(guide(l).par));
    return { ...alternative, index: -1 };
  }
  Object.assign(game, { levels, woods, trails, remix, bonusDepths });
})();
