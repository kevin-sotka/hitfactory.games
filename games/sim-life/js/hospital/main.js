// The hospital stage: getting born, and everything that goes wrong right after.
import { runStage } from '../school/game.js';
import { makeBaby } from '../school/people.js';
import * as sound from '../sound.js';
import { birth } from './birth.js';
import { heist } from './heist.js';
import { bottle, buckle, solids } from './scenes.js';

await runStage({
  name: 'hospital', key: 'Hospital', rule: 'simLifeHospitalRule', title: 'Being Born', intro: 'The first big test. Are you ready?', icon: '&#10084;&#65039;', allDone: 'All done!',
  rules: ['After an oof: back to the start of the chapter', 'After an oof: back to the last heart'],
  makeKid: () => makeBaby(), ring: (b) => { sound.heart(); sound.chime(); if (b.name === 'PUSH!') sound.cry(); },
  levels: [
    { name: 'Get born', about: 'Escape! Follow the light', scene: 'womb', bells: 5, build: birth, won: "It's a baby!", next: 'Wake up... hungry' },
    { name: 'The milk heist', about: 'Sneak to the cafeteria and back', scene: 'ward', bells: 2, build: heist, won: 'Nobody noticed!', next: 'Drink the milk' },
    { name: 'Bottle and burp', about: 'Drink up. Burp BIG', scene: 'home', button: 'Drink', build: bottle, won: 'BUUUURP!', next: 'Time to go home' },
    { name: 'Buckle up', about: 'Your very first car seat', scene: 'day', button: 'Click', build: buckle, won: "You're in the driver's seat?!", next: 'I guess I drive!' },
    { name: 'Drive home', about: 'Get Mom and Dad home safely', href: 'driving.html?home' },
    { name: 'Solid foods', about: 'Open wide!', scene: 'home', button: 'SPIT!', build: solids, won: "You're a big kid now!" },
  ],
});
