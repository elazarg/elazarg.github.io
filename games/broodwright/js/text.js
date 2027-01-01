/* Broodwright words: names, places, letters, events and endings. All original to this game. */
(function (root) {
'use strict';
const BW = root.BW = root.BW || {};

BW.PETS = ['Tansy', 'Old Reproach', 'Candle', 'Dowager', 'Second Helping', 'Gentle Persuasion', 'Thimble', 'Mister Ives', 'Parson', 'Bad Weather', 'Quince', 'Lullaby', 'Understudy', 'Brisket', 'Widow Pell', 'Sorrel', 'Magistrate', 'No Relation', 'Pudding', 'Alder', 'The Auditor', 'Nettle', 'Small Claims', 'Hob', 'Ferrous', 'Last Word', 'Bramble', 'Cousin', 'Merit', 'Hard Cheese', 'Oriel', 'Tuppence', 'Sexton', 'Good Advice', 'Marl', 'Plum', 'Interest', 'Juniper', 'Sir Not Yet', 'Kettle', 'Borrowed Time', 'Wren', 'Objection', 'Gristle', 'Fennel', 'Doorstop', 'Hesper', 'Ballast', 'Clemency', 'Rook', 'Trouble', 'Mild Surprise', 'Saffron', 'Anvil', 'Regret', 'Posy', 'Undertow', 'Inkwell', 'Gooseberry', 'Verdict', 'Tallow', 'Hearsay', 'Cob', 'Moth', 'Penance', 'Larder', 'Umber', 'Loose Change', 'Patience', 'Ditto', 'Cinder', 'Heirloom', 'Bellows', 'Teasel', 'Slow Reader', 'Vesper', 'Due Course', 'Marrow', 'Spindle', 'Encore'];

/* breed names, from arms and hide */
const ARMS = { 'horn/horn': 'Gorer', 'scythe/scythe': 'Reaver', 'maul/maul': 'Hammertail', 'fang/fang': 'Latchjaw', 'horn/scythe': 'Hookhead', 'horn/maul': 'Bellwether', 'horn/fang': 'Tusker', 'scythe/maul': 'Thresher', 'scythe/fang': 'Flenser', 'maul/fang': 'Knacker' };
const HIDE = { 'plate/plate': 'Iron', 'quill/quill': 'Briar', 'dapple/dapple': 'Dun', 'plate/quill': 'Thistle', 'plate/dapple': 'Slate', 'quill/dapple': 'Bracken' };
BW.breed = g => (g.frame[0] === g.frame[1] ? (g.frame[0] === 'stout' ? 'Great ' : 'Lesser ') : '') + HIDE[g.hide.join('/')] + ' ' + ARMS[g.arms.join('/')];

BW.SITES = {
  tarn:      { n: 'Tarn Cleft', x: -7.6, z: 3.4, income: 8, style: 'hold', hold: 'you', to: ['saltern', 'fernfold', 'springs'], d: 'Your hold: nine hundred people, one deep tarn, and the pits your grandmother dug.' },
  greywater: { n: 'Greywater', x: 2.2, z: -5.6, income: 6, style: 'terraces', hold: 'oud', to: ['bonestair', 'fen'], d: 'The seat of House Oud. The gates are never open and never quite shut.' },
  kessel:    { n: 'High Kessel', x: 8.4, z: 2.6, income: 6, style: 'ridge', hold: 'vey', to: ['hatchery', 'glasswreck'], d: 'The seat of House Vey, cut into a cliff so that visitors arrive out of breath.' },
  saltern:   { n: 'The Saltern', x: -5.6, z: -1.6, income: 3, style: 'pillars', to: ['tarn', 'bonestair', 'fen'], d: 'White pans and hoodoos. Salt buys fodder anywhere on the Sill.' },
  fernfold:  { n: 'Fernfold', x: -2.6, z: 4.9, income: 3, style: 'terraces', to: ['tarn', 'hatchery', 'orrery'], d: 'The one rift where anything grows without being argued with.' },
  springs:   { n: 'Warm Springs', x: -3.7, z: 1.6, income: 2, style: 'bowl', to: ['tarn', 'orrery'], perk: 'Your hurt beasts mend at once after every battle.', d: 'Steam, moss and a smell of eggs. Hurt beasts walk here by themselves.' },
  fen:       { n: 'The Smoking Fen', x: -2.3, z: -5.2, income: 2, style: 'ford', to: ['saltern', 'greywater'], d: 'Peat has burned under this water for three centuries. The wild beasts breathe what they live in.' },
  bonestair: { n: 'The Bone Stair', x: -.5, z: -2.2, income: 1, style: 'ridge', to: ['saltern', 'greywater', 'glasswreck'], perk: 'Every beast you hatch here on has 1 more health.', d: 'Ninety steps of old ribs. Whoever fought here last time lost slowly.' },
  orrery:    { n: 'The Orrery', x: .9, z: 1.4, income: 1, style: 'bowl', to: ['fernfold', 'springs', 'glasswreck'], perk: 'The Reckoners strike one name from the Tally every season.', d: 'Brass rings in a dry cistern, tended by the Reckoners, who will work for anyone who holds the door.' },
  hatchery:  { n: 'The Old Hatchery', x: 3.6, z: 5.2, income: 1, style: 'chasm', to: ['fernfold', 'kessel'], perk: 'Your clutches hold two more eggs.', d: 'Warm sand and rows of empty nests, every one too large.' },
  glasswreck:{ n: 'The Glass Wreck', x: 4.3, z: -1.3, income: 1, style: 'pillars', to: ['bonestair', 'orrery', 'kessel'], perk: 'Your beasts deal 1 more damage to Tallymen and hollow beasts.', d: 'Something of theirs fell here last time. It is still warm on cold nights.' },
};

BW.HOUSES = {
  oud: { n: 'House Oud', head: 'Marrec Oud', seat: 'greywater', colour: '#6f8fb8', covets: ['hide', 'plate'], covetText: 'true plate', d: 'Marrec Oud keeps a ledger of favours and another of slights, in different inks. Oud burns its dead.',
    hello: 'Marrec Oud sends a polite note and a smaller, less polite beast.', oath: '"I have checked the sum twice. Alone I am an entry in their book. My two best are yours when the Lantern comes."' },
  vey: { n: 'House Vey', head: 'Isaude Vey', seat: 'kessel', colour: '#d9a441', covets: ['arms', 'scythe'], covetText: 'true scythes', d: 'Isaude Vey has won eleven battles and remembers forty. Vey leaves its dead where they lie.',
    hello: 'Isaude Vey sends a note reading, in full, "Soon."', oath: '"My grandmother ran from the Lantern. I have been angry about it all my life. You will have my two best, and you will put them in front."' },
};

BW.PROLOGUE = [
  ['The Sill is too windy to live on, so people live in it.', 'For three hundred years the houses of the rifts have bred war-beasts and used them on each other. You have just inherited Tarn Cleft, five beasts, and a ledger with the last page torn out.'],
  ['The Reckoners have found the page.', 'In ten seasons the Lantern returns: a small cold star with passengers. Your ancestors called them the Gleaners. They fight with copies, pale and hollow, of whatever they have found dead on our fields.'],
  ['So mind what you leave lying about.', 'Every beast left unburned after a battle goes into the Gleaners\' Tally, and you will meet it again. Breed well, bury nothing, and find out who your friends are. You have ten seasons.'],
];

/* ---- events: each choice has an effect the campaign engine understands ---- */
BW.EVENTS = [
  { id: 'pedlar', t: 'The egg pedlar', p: 'A woman with a padded cart offers you one egg, unlabelled. "I don\'t know what it is," she says, "but it has been kicking since Tuesday."',
    c: [{ t: 'Buy the egg', cost: 4, e: { egg: 1 }, r: 'It hatches on the way indoors and bites the steward, who is obscurely flattered.' }, { t: 'Decline', e: {}, r: 'She shrugs and moves on. The cart is still kicking.' }] },
  { id: 'deserter', t: 'A handler from High Kessel', p: 'A Vey handler has walked three nights to your gate with a lame ankle and a good deal of professional knowledge. Isaude Vey will want them back.',
    c: [{ t: 'Take them in', e: { disp: { vey: -1 }, freePair: 1 }, r: 'They rearrange your pits before breakfast. Your next pairing costs nothing.' }, { t: 'Send them home with an escort', e: { disp: { vey: 1 } }, r: 'Isaude Vey writes: "Noted." From her this is warm.' }] },
  { id: 'audit', t: 'Marrec Oud proposes an audit', p: 'House Oud suggests that each of you count the other\'s dead pits, "in the interest of arithmetic". He has enclosed a pencil.',
    c: [{ t: 'Open the gates to the auditors', e: { disp: { oud: 1 } }, r: 'They count for two days, compliment the drainage, and leave the pencil.' }, { t: 'Keep the pencil, refuse the audit', e: { disp: { oud: -1 }, fodder: 2 }, r: 'It is a very good pencil. You sell it.' }] },
  { id: 'blight', t: 'Fodder blight', p: 'Grey fur on the lower stacks. The steward can burn the spoiled half now, or spend a week picking through it by hand.',
    c: [{ t: 'Burn it', e: { fodder: -4 }, r: 'The smoke can be smelled in three rifts. Nobody else gets the blight.' }, { t: 'Feed it to them and hope', e: { woundRandom: 2 }, r: 'Two beasts go down with the gripes and take it personally.' }] },
  { id: 'reckoner', t: 'A Reckoner at supper', p: 'An old Reckoner asks for a bed and pays with a small service. "I can lose a name from a list," they say. "Or I can teach your steward to multiply."',
    c: [{ t: 'Lose two names from the Tally', e: { strike: 2 }, r: 'They mutter over a brass ring until midnight. Somewhere, a pale thing is not built.' }, { t: 'Teach the steward', e: { fodder: 6 }, r: 'It turns out you have been selling salt at a loss for a generation.' }] },
  { id: 'wedding', t: 'A wedding at Greywater', p: 'Marrec Oud\'s niece is marrying a cousin of Isaude Vey, and both houses have invited you, seated as far from each other as the hall allows.',
    c: [{ t: 'Bring a handsome gift', cost: 6, e: { disp: { oud: 1, vey: 1 } }, r: 'You dance with everybody once. It is the most strenuous campaign of the year.' }, { t: 'Send regrets', e: {}, r: 'Your regrets are read aloud, in two different tones of voice.' }] },
  { id: 'runt', t: 'The runt', p: 'A child has been hiding a cull in the apple loft since spring and feeding it from her own plate. It is small, loyal and not remotely sound.',
    c: [{ t: 'Let it into the pits', e: { runt: 1 }, r: 'It goes straight to the largest beast in the yard and sits on its foot.' }, { t: 'Let her keep it', e: { fodder: 1 }, r: 'The apple loft has no more rats. Small mercies, entered in the ledger.' }] },
  { id: 'scavengers', t: 'Carrion carts', p: 'Carters offer to clear the old battlefields along the rim, including some you would rather not discuss. They charge by the cart.',
    c: [{ t: 'Pay them to clear the lot', cost: 5, e: { strike: 3 }, r: 'They are thorough and whistle while they work.' }, { t: 'Leave the past alone', e: {}, r: 'The past, as usual, does not return the favour.' }] },
  { id: 'duel', t: 'A question of precedence', p: 'At the salt market, Vey\'s factor and Oud\'s factor reach the weighbridge together. Both turn to you, as the nearest person with a title.',
    c: [{ t: 'Oud was first', e: { disp: { oud: 1, vey: -1 } }, r: 'The Vey factor smiles in a way that will need writing down.' }, { t: 'Vey was first', e: { disp: { vey: 1, oud: -1 } }, r: 'The Oud factor makes a note. You hear the nib.' }, { t: 'Weigh your own cart first', e: { fodder: 3 }, r: 'They are briefly united.' }] },
  { id: 'hothouse', t: 'The brooding lamp', p: 'Your pit-master wants to hatch the next clutch hot. "Stranger eggs," they say. "Better or worse, I couldn\'t promise. Stranger."',
    c: [{ t: 'Light the lamp', e: { mutate: 1 }, r: 'The next clutch is likely to carry a gene neither parent has.' }, { t: 'Leave well alone', e: {}, r: 'The pit-master sulks and polishes the lamp.' }] },
];
BW.FORERUNNER = 'A light comes down at {site} in the small hours. By morning something tall is walking there on too many joints, with pale beasts at its heel, and it is taking notes. While it stands, it copies your best beast into the Tally each season.';
BW.FORERUNNER_DEAD = 'It comes apart like a clock dropped downstairs. Your handlers know now where the joints are: Tallymen in the last battle will have 4 less health.';

BW.TIPS = {
  map1: 'Each season you can send out one march. Pick a marked place to see who holds it. Pair beasts in the Brood hall first: a beast in the pit stays home.',
  battle1: 'The sides take turns, one beast at a time. Choose a beast, then a hex to move to, then an enemy to strike. Nothing is random: what the preview says is what happens.',
  after1: 'Whoever holds the field decides about the dead. Burn them, or the Gleaners will copy them.',
};

BW.ending = function (s) {
  const p = []; if (s.end === 'won') {
    p.push(s.oaths === 2 ? 'The last Tallyman folds at the knee on your own threshold, and beasts of three houses stand round it, unsure whether they are allowed to eat it.' : s.oaths === 1 ? 'The last Tallyman folds at the knee on your own threshold. Beside your beasts stand two that wear another house\'s colours, and nobody asks them to leave.' : 'The last Tallyman folds at the knee on your own threshold. Nobody came to help, and nobody will be allowed to forget it.');
    p.push(s.tally <= 4 ? 'The pale ranks were thin. They had found very little on your fields, and they had come a long way.' : s.tally <= 12 ? 'You knew some of the hollow ones by their walk. Your handlers burned those first.' : 'There were so many of the hollow ones. Every season of the last ten had sent some. The pyres take a week.');
    p.push(s.conquered.length === 2 ? 'The Sill has one house now. It is quieter, and you have begun to sleep badly.' : s.lost > 12 ? 'The ledger lists every beast that died in your service. You read it aloud once, all of it, and then order more paper.' : 'Overhead the Lantern dwindles to an ordinary star. In the pits an egg begins to rock.');
  } else if (s.end === 'taken') { p.push('The gate of Tarn Cleft goes at dusk. The victors are correct about it; they let you keep the ledger.'); p.push('In the years left to it the Sill will breed, feud, and leave its dead lying. Something far off, and getting nearer, is counting.'); }
  else { p.push('They are not cruel. They walk the length of Tarn Cleft in the white light, sorting, and they handle the beasts with real respect.'); p.push('Before they go they build one more hollow thing, upright, on two legs, and try out its hands. It looks a good deal like you. It seems you had been kept, all along, in a reasonable sort of pen.'); }
  return p;
};
if (typeof module !== 'undefined') module.exports = BW;
})(typeof globalThis !== 'undefined' ? globalThis : this);
