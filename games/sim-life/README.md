# Sim Life

A game about living a whole life, one stage at a time.

**Status:** draft. Not linked from the site yet.

- **Being Born:** escape, sneak to the cafeteria for milk, drink and burp, buckle up, drive Mom and
  Dad home, and try solid foods.
- **School:** an obstacle course for every grade, preschool to 5th. Ring every bell to finish. An
  oof sends you back to the last bell.
- **Learning to drive:** three laps round a circular track marked with orange cones.
- **Driving:** pick a truck, van or car, explore the town, race on the highway, crash into traffic,
  and find all ten stars to earn a driver's license.
- **Job:** be a nurse, a mechanic, a writer, an AI enablement specialist, just a regular dad or a
  single man.

## Two ways to play

The game asks how old you are every time you open it. Your age stays in that browser tab and isn't sent anywhere.

- **Free Play:** any age can play any level.
- **Real Life:** look back at your life so far. Every level up to your own age is open. Older ones are
  locked, because you can't look into the future. The game starts in this mode. "Start a new life" goes back to the beginning.

Each mode keeps its own progress. Switch between them on the home page.

## How to play

| | Keyboard | Touch |
| --- | --- | --- |
| **Being Born and School:** run | Arrow keys or WASD | Joystick |
| **Being Born and School:** jump | Space | Jump |
| **Being Born:** drink (hold), pat, click, spit | Space | The big button |
| **Job:** run, jump, choose, fix | Arrow keys and Space | Joystick and the big button |
| **Driving:** drive | Up arrow or W | Go |
| **Driving:** brake, then reverse | Down arrow or S | Back |
| **Driving:** steer | Left and right arrows, or A and D | Left, Right |
| **Driving:** honk | Space | Honk |
| Look around | Drag with the mouse | Drag the screen |

The view swings back behind you when you move. In Being Born and School, scroll to zoom.

Being Born and School: the button under the levels switches
where an oof sends you: the start of the level, or the last checkpoint. They all start on the last
checkpoint. For the hardest challenge, switch School to the start of the grade.

Learning to drive: go round three times, staying between the cones. The yellow arrow shows the way, and
cutting across the middle doesn't count.

Get your license: follow any main road out of town, under the green sign, to reach the highway. Hit
something fast enough and you flip. Crashes leave dents. A huge crash, or lots of smaller ones, can
set your car on fire or snap its drive shaft. Press Garage to fix it. The yellow arrow points to
the nearest star. Honk near the cat in the park.

## Run it

From this folder, then open http://localhost:8000

```
python3 tools/serve.py
```

It loads three.js from jsDelivr, so it needs an internet connection.

## Music

Every level has its own song by The Deluxxe. The files are in `assets/music/`, named after the level.

| Level | Song |
| --- | --- |
| Get born | it's that time again |
| The milk heist | thing i heard (with an elevator mix for the cafeteria) |
| Bottle and burp | oops i spilled the chocolate |
| Buckle up | plucky |
| Drive home | drive to hood |
| Solid foods | strummy yummy |
| Preschool | stickle bear |
| Kindergarten | friendo |
| 1st grade | first grade |
| 2nd grade | derpeggio |
| 3rd grade | temple of the frog |
| 4th grade | bass is the place |
| 5th grade | time moves quickly |
| Learning to drive | sloooow down |
| Get your license | buggy bumperz |
| Nurse | ouch my neck |
| Mechanic | Mick the Plumber |
| Writer | thought monsters |
| AI enablement specialist | hi def |
| Just a regular dad | toddler parents |
| Single man | one last burrito |

At school, lunch plays that grade's song through a tinny ceiling speaker.
