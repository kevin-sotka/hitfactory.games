# hitfactory.games

The front door to Hit Factory Games. One 1970s living room, one CRT, one dial.
Turn the dial to change channel; each channel is a game. Scroll for the full listings.

## What this is

A single static page. Three.js from a CDN, no build step, no dependencies to install.
The room, the set, the wall clock and the gel light boxes are all modelled and drawn in
code; there are no 3D assets.

- `index.html` - the whole site
- The props: every object in the room belongs to a game, and clicking it tunes the set to that
  channel. A new channel needs a `prop(slug, ...)` in the scene and a line under "In the room".
- `assets/thumbs/*.jpg` - one still per game, used as the promo plate and video poster
- `assets/loops/*.mp4` - four second gameplay loops, 512x384, lazy loaded one at a time
- `games.json` - the studio catalogue this page renders from
- `games/` - games that live in this repo rather than their own (each folder has its own README)

## Cost

The page is about 120 KB, or roughly 36 KB gzipped. Thumbnails are roughly 210 KB total and loops about 380 KB, but
only the channel you are watching is ever fetched, so a first visit pulls one loop.

## Running it

Any static server. It must be served over HTTP rather than opened as a file, because
WebGL will not accept textures from a `file://` canvas.

```
python3 -m http.server 8000
```

## Credits

Hit Factory Games, a Meatbag Labs joint effort. Made in Vancouver, WA, by Kevin & Odawni.
Original music by [The Deluxxe](https://meatbagmade.com/the-deluxxe/).
