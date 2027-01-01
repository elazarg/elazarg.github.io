#!/usr/bin/env python3
"""Put the link-preview tags (WhatsApp, Signal, Slack...) into every published game.

Run it after copying a new build of a game into games/<name>/. It is safe to run again.
Pictures are games/share/<name>.jpg, 1200 x 630. WhatsApp ignores pictures over 600 kB
and tags that come after the first 300 kB of the page, so the tags go at the very top.
"""
import html, pathlib, re, sys

SITE = 'https://elazarg.github.io'
ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGES = {  # picture: (file, address, title, one line of at most 80 characters)
    'games': ('games/index.html', '/games/', 'Games', 'Puzzles, battles and adventures to play in your browser.'),
    'vera-bella': ('games/vera-bella/index.html', '/games/vera-bella/', 'Vera Bella', 'Battles simulated soldier by soldier. Follow one man and see what he believes.'),
    'puff-post': ('games/puff-post/index.html', '/games/puff-post/', 'Puff Post', 'Stamp the clouds so the seed you send arrives as a strawberry.'),
    'potion-pals': ('games/potion-pals/index.html', '/games/potion-pals/', 'Potion Pals', 'Choose potions that turn each pal into the one it wishes to be.'),
    'tumblekins': ('games/tumblekins/index.html', '/games/tumblekins/', 'Tumblekins', 'Bolt slides and mushrooms to the board so every animal lands in its pot.'),
    'two-ways-home': ('games/two-ways-home/index.html', '/games/two-ways-home/', 'Two ways home', 'Twins take different roads. Place the gates so they match when they meet.'),
    'minute-thief': ('games/minute-thief/index.html', '/games/minute-thief/', 'The Minute Thief', 'Your sister calls from a train stuck at 11:59. Trade places with your shadow.'),
    'broodwright': ('games/broodwright/index.html', '/games/broodwright/', 'Broodwright', 'Breed war-beasts and lead them through nine fights. Nothing is random.'),
    'war-of-aerlith': ('games/war-of-aerlith/index.html', '/games/war-of-aerlith/', 'The War of Aerlith', 'Command four dragons as a feud between two valleys turns into an invasion.'),
    'west-gate': ('games/west-gate/index.html', '/games/west-gate/', 'The West Gate', 'Hold a mountain pass with six companies while families run for shelter.'),
    'day-office': ('games/day-office/index.html', '/games/day-office/', 'The Day Office', 'Two couriers, three destinations, eight hours. Get every bag signed for.'),
    'sundrift-garden': ('games/sundrift-garden/index.html', '/games/sundrift-garden/', 'Sundrift Garden', 'Sweep sand to make flowers bloom, uncover jewelled wings and fuse light.'),
    'snake': ('snake.html', '/snake', 'Snake', 'The classic one. Arrow keys.'),
    'reversi': ('reversi.html', '/reversi', 'Reversi', 'Outflank the computer and turn its discs over.'),
    '11': ('11.html', '/11', '11', '2048 in logarithms. Join the numbers and reach 11.'),
}
OLD = re.compile(rb'<!-- share -->.*?<!-- /share -->\n?|[ \t]*<meta (?:property|name)="(?:og|twitter):[^>]*>\n?', re.S)

for name, (file, address, title, line) in PAGES.items():
    picture, page = ROOT / 'games/share' / f'{name}.jpg', ROOT / file
    if picture.stat().st_size > 600_000 or len(line) > 80:
        sys.exit(f'{name}: the picture is over 600 kB or the line is over 80 characters')
    e = html.escape
    tags = [('og:type', 'website'), ('og:title', title), ('og:description', line), ('og:url', SITE + address),
            ('og:image', f'{SITE}/games/share/{name}.jpg'), ('og:image:type', 'image/jpeg'), ('og:image:width', '1200'),
            ('og:image:height', '630'), ('og:image:alt', title)]
    block = '<!-- share -->\n' + ''.join(f'<meta property="{k}" content="{e(v)}">\n' for k, v in tags) + '<meta name="twitter:card" content="summary_large_image">\n<!-- /share -->\n'
    old = page.read_bytes()
    top, rest = OLD.sub(b'', old[:40_000]), old[40_000:]
    spot = re.search(rb'<meta charset=[^>]*>\n?', top[:2000], re.I) or re.search(rb'<head[^>]*>\n?', top[:2000], re.I)
    if not spot:
        sys.exit(f'{file}: no <head>')
    new = top[:spot.end()] + block.encode() + top[spot.end():] + rest
    page.write_bytes(new)
    print(f'{file}: {"unchanged" if new == old else "tagged"}')
