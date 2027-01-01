# elazarg.github.io: notes for agents

GitHub Pages builds this site from the root of `master`. A push is live within a minute or two, so
push only when the user asks, and check the live page afterwards.

## The games

`games/index.html` is the portal. Each `games/<name>/` is a published copy of a game whose source
is another project; change the source and copy it here again. The source's `AGENTS.md` has the
command. Snake, Reversi and 11 are the exceptions: `snake.html`, `reversi.html` and `11.html`
here are the originals. Alex has its own repository, `alex-palm-island`.
Sundrift Garden is made in ChatGPT and comes from https://sundrift-garden.eloquentfolio8.chatgpt.site.
To copy a new version, download its files from there, remove the Cloudflare script at the end of the page,
save `dusk.png` as `dusk.webp` and use that name in `garden.css`, and keep `fonts/LICENSE.txt`.

| For each game | Used for |
| --- | --- |
| `games/covers/<name>.webp`, 960 x 600 | its card, and the title screen before the clip starts |
| `games/clips/<name>.mp4`, 30 silent seconds, 800 x 500 | its card under the mouse, and the title screen on phones |
| `games/stage/<name>.mp4`, the same at 1280 x 800 | the title screen; only for the games in its menu |
| `games/share/<name>.jpg`, 1200 x 630, under 600 kB | the picture WhatsApp shows with a link |

After copying a game or changing a title, run `python3 games/share.py`. It writes the tags for
link previews into every game from one table. WhatsApp keeps old previews for a while, so a new
picture may not appear at once in a chat that has already seen the link.

To add a game: copy it in, make the four files, add it to the table in `games/share.py` and give
it a card in `games/index.html`.

## The visitor

Most people get here from a link in a chat, on a phone, with little patience and the sound off.
The portal has one job: make them want to play something, and get them into it in one tap.

- Show games being played. Words come second.
- Nothing heavy loads before it is wanted. Cards download their clip only under the mouse.
- It has to work with a finger, a mouse and a keyboard, at 320 pixels and at 1920, and hold still
  for people who ask for reduced motion.
- All the games share one browser storage. Never clear it, and never reuse another game's keys.
