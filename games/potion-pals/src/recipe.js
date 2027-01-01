// The win screen opens a little toy for replaying the actual sequence of moves
// with new pals. Its controls and results are separate from the scored wish.
(() => {
  'use strict';
  const game = globalThis.PotionPals;
  const { spells, letters, describe, word: say } = game;
  const { at, button, glint, shadow, panel, pal, item, pill } = game.draw;
  const cocoa = { fill:'#783415', edge:null, weight:15 };

  function recipeView(g, session, action) {
    const { w,h } = g;
    const recipe = session.recipe;
    const { word, step, start, output, playing, changed } = recipe;
    const bw = Math.min(w*.912,h*1.325);
    const bh = Math.min(h*.898,bw*1.25);
    const x = w/2, y = h/2, top = y-bh/2;
    const tile = Math.min(bw*.188,bh*.207);
    const d = Math.max(42,Math.min(bw*.133,bh*.118));
    const gap = tile*1.12;

    let out = '<g opacity=".48">'+panel(x,y,w,h,0,'#12233b')+'</g>';
    out += shadow(x,y+bh*.479,bw*.589,bh*.112,.7) +
      panel(x,y,bw,bh,d*.547,'#bb6434','#602911',bh*.019) +
      panel(x,y-bh*.006,bw-bh*.028,bh*.956,d*.429,'url(#parchment)','#fffaac',bh*.009);
    out += letters('Your recipe',x,top+bh*.09,bh*.074,{ fill:'#ffda4b', maxWidth:bw*.635 }) +
      letters('Tap a pal to change the start!',x,top+bh*.169,Math.min(bh*.039,bw*.044),cocoa);

    const ty = top+bh*.311;
    start.forEach((code,i) => {
      const cx = x + (i-(start.length-1)/2)*gap;
      const bunny = code[1] === 'r';
      let art = panel(cx,ty+tile*.039,tile,tile,tile*.248,'#cc8641') +
        panel(cx,ty,tile,tile,tile*.237,'#e8fff2','#69ac6c',tile*.028) +
        pal(code,cx,ty+tile*(bunny ? .409 : .382),tile*(bunny ? .735 : .86));
      art += button('jade','turn',cx+tile*.36,ty+tile*.344,tile*.325);
      out += action('swap-'+i,say('Change starting pal {n}, {pal}',{n:i+1,pal:describe([code])}),cx,ty,tile*1.068,tile*1.072,art);
    });
    if (changed) {
      const cx = x+bw*.394;
      out += action('original','Restore the starting pals',cx,ty,d,d,button('oak','undo',cx,ty,d));
    }

    // A sliding window keeps the tools tappable even for very long recipes.
    const stripY = top+bh*.522;
    const count = Math.min(word.length, Math.max(1,Math.floor(bw*.819/44)));
    const startIndex = Math.max(0, Math.min(word.length-count, step-1-Math.floor(count/2)));
    const pitch = Math.min(bw*.819/count, Math.max(44,bh*.126));
    const size = Math.min(pitch*.874,bh*.127);
    const length = pitch*count + size*.437;
    out += panel(x,stripY,length,bh*.161,bh*.066,'#b95b24','#782f17',bh*.009) +
      panel(x,stripY-bh*.005,length-bh*.013,bh*.141,bh*.054,'url(#coaster)','#ffba64',bh*.004);
    if (startIndex>0) out += letters('...',x-length/2-bw*.039,stripY,bw*.035,cocoa);
    if (startIndex+count<word.length) out += letters('...',x+length/2+bw*.039,stripY,bw*.035,cocoa);
    for (let i=0;i<count;i++) {
      const k = startIndex+i;
      const id = word[k];
      const cx = x+(i-(count-1)/2)*pitch;
      const selected = step === k+1;
      let art = selected ? panel(cx,stripY,pitch*.983,bh*.146,size*.324,'#fff9c4','#ffde52',size*.056) : '';
      art += item(id,cx,stripY-size*.013,size*(selected ? 1.144 : .943),recipe.rows[k]);
      if (selected) art += glint(cx+size*.396,stripY-size*.31,size*.277);
      out += action('step-'+(k+1),say('Step {n}. {name}',{n:k+1,name:say(spells[id].name)}),cx,stripY,pitch*.975,bh*.146,art);
    }

    const ry = top+bh*.716;
    g.output = { x, y:ry };
    const resultSize = Math.min(bh*.193,bw*.2) * (output.some(p => p[1]==='r') ? .872 : 1);
    const feet = resultSize*(output.some(p => p[1]==='r') ? .555 : .451);
    let result = '';
    output.forEach((p,i) => {
      const dx = (i-(output.length-1)/2)*resultSize;
      result += shadow(dx,feet,resultSize*.52,resultSize*.099,.58) +
        pal(p,dx,feet,resultSize);
    });
    out += at(x,ry,'<g id="result">'+result+'</g>');
    const cx = x+bw*.377;
    out += panel(cx,ry,bw*.155,bh*.058,bh*.029,'url(#cocoa)') +
      letters(step+' / '+word.length,cx,ry,bh*.033,{edge:null,maxWidth:bw*.127,weight:15});
    if (recipe.end) {
      const dx = resultSize*(output.length*.5+.172);
      out += glint(x-dx,ry+resultSize*.12,resultSize*.337,'#fff43d') +
        glint(x-dx+resultSize*.21,ry-resultSize*.216,resultSize*.159,'#ffae20',1);
    }

    const bottom = top+bh*.893;
    const pw = d*2.646;
    const offset = pw/2 + d*.848;
    for (const [id,sign,enabled,name,mark] of [
      ['earlier',-1,step>0,'Previous step','back'],
      ['later',1,!recipe.end,'Next step','forward'],
    ]) {
      const tx = x+sign*offset;
      const art = button('oak',mark,tx,bottom,d);
      out += action(id,name,tx,bottom,d,d,enabled ? art : '<g opacity=".55">'+art+'</g>',!enabled);
    }
    const toggle = pill(x,bottom,pw,d,playing?'Pause':'Play',playing?'pause':'play',!playing);
    out += action('watch',playing?'Pause the recipe':'Play the recipe',x,bottom,pw,d,toggle);
    const closeX = Math.min(w-d*.54,x+bw/2-d*.324);
    const closeY = Math.max(d*.54,top+d*.341);
    return out + action('close','Back to your stars',closeX,closeY,d,d,button('oak','close',closeX,closeY,d));
  }
  game.recipeView = recipeView;
})();
