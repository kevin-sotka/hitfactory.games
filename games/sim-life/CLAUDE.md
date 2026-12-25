# Sim Life

A game about living a whole life: being born, growing up, going to school, getting a job,
driving, and whatever else the designer dreams up.

**Status:** draft. Being Born, School, Driving and Job are playable. Sports and Travel are next. The other life stages are still ideas.

## Who is in charge

The lead designer is Kevin's son, a kid. He dictates the direction; Kevin relays or types.

- His ideas win. Build what he describes, including the silly parts. Don't swap in a more
  sensible version or quietly drop something.
- When an idea is unclear, ask one short, concrete question with two or three fun choices,
  in words a kid can read. Don't hand him a design document.
- When something is too big, don't say no. Build the smallest playable piece of it now and
  put the rest in "Ideas so far".
- Separate his ideas from yours. Suggestions are welcome, but label them as suggestions.
- Get something new on screen every session, and finish by telling them what to try.
- Keep it kid-friendly: failing is funny and quick to recover from.

## Scope

The full idea is huge, so build one life stage at a time. Each stage should be small, fun
by itself, and playable before the next one starts. Let him pick which comes first.

## Ideas so far

His list, in the order of a life. Add new ideas here as he says them, in his own words.

- Being born (built)
  - "being born is the first ultimate test. some sort of escape from the womb (not too graphic),
    and then waking up in the nursery, hungry. got to make it to the cafeteria and then back to
    the nursery before visitation hours and before anyone notices."
  - "also have to drink from a bottle and burp."
  - "getting strapped into your first car seat but what? you're in the drivers seat?? gotta drive
    mom and dad home i guess."
  - "next comes solid foods. right after driving."
- Growing up
- Going to school (built)
  - "starts with pre school, then kindergarten, etc. each level is a 5 min challenge (obby) with
    many checkpoints and if you fall off or oof or fail you go back to the beginning of that
    grade."
  - "normal school stuff like spelling bee, math, lunch food fight, getting in trouble with
    teacher or principal, recess, catching the bus to and from home, having mom and dad pick up
    from pre school, PE, music, library, art, finding your classroom in a two story school.
    school bells mark the checkpoints."
  - An oof now goes back to the last bell, because Kevin said the bells weren't saving. The rule above is
    still there as a button under the grades.
- Getting a job (built)
  - "you can be a nurse, mechanic, writer, ai enablement specialist, or "just a regular dad or single man""
  - "one idea was crossy road where kids follow their adult and if you don't cross fast enough a trailing
    crawling baby gets flattened by a car. dad waving after he crosses "cmon junior!!" "AWWW No!""
- Sports (not built yet)
  - "You can play soccer or basketball or baseball."
- Travel (not built yet)
  - "you can go on a plane or a train. this is just fun and there are sights to see. 7 wonders. major US
    cities."
- "play any chapter, any time. maybe that's free mode and then there's "real life" mode." (built)
- "this can be a looking back in time game. everytime you play you start with a screen asking how old you
  are in real life. older levels are locked because "you can't look into the future." at least that's how
  it works in real life mode. free mode allows any age to play any level." (built. This replaced the old
  no-skipping rule. The age is kept in the tab only: never store it longer or send it anywhere.)
- For every stage: "a little more textured, a little more gorgeous" (built, keep it up)
- Driving (his pick for the first stage)
  - "others cars, traffic, and a highway where the vehicles are moving faster, and crash physics" (built)
  - "Dent the cars" (built)
  - "if you crash really hard or a bunch of times your car can catch fire or just break its drive
    shaft" (built)
  - "learning to drive, you have to go around a circular track 3 times, marked by orange cones" (built)

## Tech

- three.js 0.170.0 from the jsDelivr CDN, through the import map in `index.html`.
- `index.html` is the menu. `hospital.html`, `school.html`, `driving.html` and `job.html` are the
  stages. `style.css` is shared by all, `stage.css` by all but driving.
- **The look is in `js/look.js`:** textures made in code, light, sky and shadows, for every stage.
  Name a surface with its color, like `'#c96b4f|brick'`. The kinds are listed in that file. New
  things should use it, not a bare three.js material. No image files and no credits needed.
- **The menus are stone** (Kevin's call: "rock-like, sharp, like life itself. blocky letters. cracks and
  imperfections. scary skies with some promise for sun"). No round corners or bubbly shapes. `js/stone.js`
  makes the rock, cracks, broken edges and stormy sky in code, and turns every button on a page into a
  slab by itself. The colors are `--stone` (face) and `--side` (edge) in `style.css`: gold is the next thing
  to do, mossy green is finished, dark is locked. The letters are our own font, `assets/fonts/bedrock.woff2`,
  drawn in `tools/font.py`. Keep small text and questions in the plain font so a kid can read them.
- **`js/life.js` is the list of every level**, plus Free Play and Real Life: what's open, what's finished
  and what comes next. A new stage or level goes in `STAGES` there, or the home page won't show it.
- `js/school/seethrough.js` turns anything that blocks the view of the player to glass. If a sign is
  painted on something, `attach` it so they fade together.
- `js/school/game.js` runs any stage made of levels (`runStage`). School, hospital and job all use it, so
  a change there needs all three tested.
- Hospital is in `js/hospital/`: `birth.js` (the escape), `heist.js` (the milk), `scenes.js` (bottle and
  burp, buckle up, solid foods), `main.js` (the list of chapters). The drive home is
  `driving.html?home`, in `js/main.js`.
- School is in `js/school/`: `grades.js` (school name, what each grade has), `sections.js` (every
  activity), `level.js` (running, jumping, hazards, bells), `people.js` (people and the baby), `main.js`.
- **Test school and hospital with the robot.** Any change to an activity or to jumping can make a
  level impossible. In the console on `school.html`:
  `(await import('./js/school/bot.js')).play(simLife.school, 0)` for grades 0 to 6; `done` must be
  true. It knows the answers, so also look at the screen to check that questions show.
- For the hospital use `simLife.hospital` with 0, 1, 2, 3 and 5. Chapter 4 is the drive home, which the
  robot can't play.
- Job is in `js/jobs/`: `crossing.js` (regular dad and single man), `nurse.js`, `mechanic.js`, `writer.js`,
  `robot.js` (the AI job), `main.js` (songs and clothes). The robot plays all six: `simLife.job`, 0 to 5.
  `pick: true` on a stage opens every level at once, and one finished level is enough in Real Life.
- `school.html?all`, `hospital.html?all` and `job.html?all` open every level for testing.
- Driving: `js/world.js` is the town and highway, `js/track.js` the lanes, `js/traffic.js` the other cars,
  `js/physics.js` crashes, `js/dents.js` dents, `js/bits.js` smoke and flying pieces, `js/main.js` the player and
  menus, `js/sound.js` live-made sound plus the recordings in `assets/sounds/` (ElevenLabs effects and
  voices, cut from takes in the ElevenLabs flow "Sim Life sounds") and the songs in `assets/music/`
  (see README; `music()` plays them, and every new level needs its own song). Every recording needs a live-made stand-in. `PACKS` in
  `js/sound.js` says which recordings each stage loads.
  Only use The Deluxxe's originals, never the covers: this repo is public.
- `driving.html?learn` is Learning to drive: `buildPractice` in `js/world.js` is the track, and the "learning to
  drive" part of `js/main.js` counts laps with eight invisible gates.
- Traffic lanes never cross each other on purpose. If you add one that does, cars need a way
  to take turns.
- In the browser console, `simLife.update(1/60)` steps the game by hand for testing.
- Follow the other games in this repo: static files, no build step, `index.html` in this
  folder, relative paths.
- Serve over HTTP, not `file://`. From this folder: `python3 tools/serve.py`. Plain
  `python3 -m http.server` drops requests when many files load at once.
- `HUGE` and `WORN_OUT` in `js/main.js` set how easily the car breaks down.

## Art

**His designs come first.** He designed the early assets, and they were turned into 3D models
with Meshy. They set the look; new art should match them.

- **In the game now:** `pickup-truck`, `delivery-van`, `red-sedan` and `mr-whiskers`, in
  `assets/models/`. The rest is shapes with textures made in code until he designs pieces for it.
- **The property diorama stays out of this repo.** It shows a real home, and the Mr. Whiskers
  project keeps that property's map out of git for the same reason. Ask Kevin first.
- Traffic uses lighter copies in `assets/models/traffic/` (about 3,500 triangles, 512 px), made
  with `tools/slim.mjs` and repainted in code. A new vehicle needs both versions.
- Export from Meshy as GLB. Raw exports are huge (57 to 192 MB, over a million triangles).
  Never commit one. `tools/slim.mjs` brings a vehicle to about 20,000 triangles and 0.6 MB.
- Meshy vehicles are one solid piece, so the wheels can't turn on their own.
- **Images** can be generated through the fal.ai account using ChatGPT image models. Look up
  the current model name and price on fal before writing a call.
- **Meshy and fal both cost real money.** Say what you plan to make and the rough cost, and
  get Kevin's OK before spending credits.

## This repo is public

Everything committed here, including this file, can be read by anyone, and `main` is the
live hitfactory.games site.

- Never commit the designer's name, age, photo, voice, school or other personal details
  unless Kevin explicitly says to. Check photos of drawings for names.
- **The school's name is made up on purpose** (Kevin's decision). Never put a real school's name in
  the game, the docs or a commit message. The name is one line in `js/school/grades.js`.
- Never use the reference photos of the school or of children in the game or the repo.
- API keys go in `.env`, which is git-ignored (`.env.local` is not). Never put a key in
  browser code.

## House rules

- No em dashes in docs or game copy.
- Once there is something to play, add a `README.md` (how to run and play it) and a `gdd.md`
  (what it is meant to be), like the other Hit Factory games.
- Keep this file current: when a decision is made, write it here and update the status.
