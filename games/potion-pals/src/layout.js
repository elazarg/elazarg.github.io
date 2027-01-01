(() => {
  'use strict';
  const { rowHeight, palHeight } = globalThis.PotionPals.draw;
  const { spells, fits, capacity } = globalThis.PotionPals;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  // Work in CSS pixels. A tall phone stacks the wish above the stump, with
  // the utility buttons below the tools. No play action requires scrolling.
  function layout(session, w, h) {
    const { level, row } = session;
    const n = row.length, m = level.goal.length, k = level.shelf.length;
    const tall = w / h < .97;
    const u = Math.min(h, w * 1.75);
    const top = tall ? Math.min(h * .06, w * .106) : Math.max(h * .071, Math.min(28, h*.088));
    const d = tall ? Math.max(42, Math.min(w*.104, h*.074)) : clamp(Math.min(h*.079, w*.069), 43, 100);
    const header = {
      y: top, d, right: w - (tall ? .022 : .025) * w - d/2,
      logo: tall ? Math.min(w*.27, h*.164) : Math.min(.248*h, w*.204),
      sign: tall ? w*.337 : Math.min(.343*h, w*.273),
    };

    let actor, wish, stump;
    const leading = n>1 && level.shelf.some(id =>
      spells[id].reach<3 && fits(id,n,capacity(level)));
    const lift = leading ? .181 : 0;
    const height = Math.max(rowHeight(row),palHeight(row[0])+lift);
    const goalHeight = rowHeight(level.goal);

    if (!tall) {
      const area = Math.min(w*.862, h*1.55);
      const unit = Math.min([0, Math.min(.426,.414/height), .327, .261][n]*h,
        area * (n > 1 ? .515 : .446) / n);
      const span = unit * n;
      const cloudWidth = n => Math.min([0, .44, .59, .689][n]*h, area*(n > 1 ? .428 : .405));
      const cw = cloudWidth(m);
      // Browsing wishes is free. Reserve room for the widest one so that
      // changing the goal alone never moves the stump out from under a pal.
      const reserved=level.trail ? Math.max(...level.trail.map(row=>cloudWidth(row.length))) : cw;
      const ch = Math.min(cw * (m === 1 ? .85 : .59), (m === 3 ? .31 : .37)*h);
      const gap = Math.min(h*.118, area*.08);
      const gapMid = w/2 + (span - cw) / 2;
      actor = { x: (w-reserved-gap)/2, y: h*.608, size: unit };
      wish = { x: gapMid + (cw + gap)/2, y: h*.362, w: cw, h: ch };
      stump = { w: Math.max(.602*h, span*1.33) + (n === 1 ? .05*h : 0), h: h*.206 };
    } else {
      const size = Math.min(w * [0, .633, .427, .297][n], h*(leading ? .249 : .238)/height, h*.266);
      actor = { x: w / 2, y: h*.608, size };
      const cw = Math.min(w*[0,.546,.764,.864][m], h*[0,.264,.425,.52][m]);
      const heads = actor.y - height*size;
      const ceiling = Math.max(top + .259 * header.sign, top + .63 * d);
      const ch = Math.min(cw*(m===1 ? .83 : m===2 ? .54 : .48), .209*h, heads-ceiling-h*.044);
      wish = { x: w/2, y: (ceiling + heads)*.5 - h*.009, w: cw, h: ch };
      stump = { w: Math.min(w*1.18, Math.max(size*n*1.32, w*.99)), h: Math.min(h*.194,w*.381) };
    }
    stump.x = actor.x;
    stump.h = Math.min(stump.h,stump.w/3);
    stump.y = actor.y + stump.h*.255;
    wish.size = Math.min(wish.w * (m === 1 ? .63 : .766) / m, wish.h*.659/goalHeight);
    wish.feet = wish.y + wish.size*goalHeight*.486;
    const pals = row.map((code, i) => ({
      code, x: actor.x + (i - (n-1)/2)*actor.size*.972,
      y: actor.y - (i === 0 ? lift * actor.size : 0), size: actor.size,
    }));
    const shelf = [];
    let utility;
    if (tall) {
      const split = k === 5 && w / h < .6;
      const step = Math.min(w*.936/(split ? 3 : k), u*.201);
      const size = Math.min(step*.927, h*(split ? .121 : h<480 ? .135 : .154));
      for (let i = 0; i < k; i++) {
        const second = split && i >= 3;
        const dx = split ? second ? i - 3.5 : i - 1 : i - (k - 1)/2;
        shelf.push({ x: w*.5 + dx*step, y: h*(second ? .918 : split ? .772 : .792), size });
      }
      utility = { x: w*(split ? .112 : .146), y: h*(split ? .909 : h<480 ? .93 : .924),
        size: clamp(Math.min(w*.14,h*.078), 43, 105), split };
    } else {
      const shelfWidth = (k === 5 ? .743 : .696) - (w<360 ? .022 : 0);
      const step = Math.min(h*.289, w*shelfWidth/k);
      const size = Math.min(h*.222, step*.894);
      for (let i = 0; i < k; i++) {
        shelf.push({ x: w*.5 + (i - (k-1)/2)*step, y: h*.822, size });
      }
      utility = { x: Math.max(w*(k === 5 ? .074 : .097), w/2-h*(k === 5 ? .86 : .686)),
        y: h*.807, size: clamp(Math.min(h*.11, w*.104), 39, 155) };
    }
    const forestW = Math.max(w,h*1672/941);
    const forestH = forestW*941/1672;
    const forest = {w:forestW,h:forestH,x:w/2,y:h*.7155 - forestH*.2155};
    return { w, h, u, tall, header, actor, wish, stump, pals, shelf, utility, leading, forest, trail:!!level.trail };
  }
  globalThis.PotionPals.layout = layout;
})();
