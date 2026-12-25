// The job stage: pick what you want to be. All of them are open; one finished job is enough to move on in Real Life.
import { runStage } from '../school/game.js';
import { makePerson } from '../school/people.js';
import * as sound from '../sound.js';
import { JOBS } from '../life.js';
import { regularDad, singleMan } from './crossing.js';
import { nurse } from './nurse.js';
import { mechanic } from './mechanic.js';
import { writer } from './writer.js';
import { robot } from './robot.js';

const DAD = { shirt: '#3f7fd0', pants: '#4a4038', hair: '#3a2a1e' };
await runStage({
  name: 'job', key: 'Job', pick: true, rule: 'simLifeJobRule', title: 'Get a Job', easy: true, intro: 'What do you want to be?', icon: '&#10084;&#65039;', allDone: 'Pick another job', cars: true,
  rules: ['After an oof: back to the start', 'After an oof: back to the last heart'],
  makeKid: () => makePerson(DAD), sounds: () => sound.useRecordings('job'),
  music: () => ({ vol: 0.5 }), land: () => sound.step(), ring: () => sound.chime(),
  oof: (why) => {
    if (/flattened|SPLAT/.test(why)) { sound.splat(); sound.junior(2, 0.25); } else if (why.startsWith('HONK')) { sound.honk(300); sound.oof(); } else sound.oof();
    if (sound.clip('wah', { vol: 0.5, rate: 1.1, wait: /flattened/.test(why) ? 1.5 : 0.25, solo: true })) return;
  },
  fanfare: (n) => { if (!sound.clip('trumpet', { vol: 0.5 })) sound.fanfare(); sound.clip('cheer', { vol: 0.55, wait: 0.7 }); if (n === 4) sound.junior(5, 0.4); },
  tick: (L, mode) => { const on = mode === 'play' || mode === 'oof'; sound.loop('fire', on && L.burning?.() ? 0.35 : 0); sound.loop('engine', on && L.theme === 'road' ? 0.12 : 0, 0.8); },
  levels: [      // names are in life.js
    { scene: 'day', song: 'nurse', build: nurse, won: 'Everybody feels better!', makeKid: () => makePerson({ shirt: '#5fc4bb', pants: '#5fc4bb', hair: '#6b4226', long: true, nurse: true }) },
    { scene: 'day', button: 'Fix', song: 'mechanic', build: mechanic, won: 'Best mechanic in town!' },
    { scene: 'home', song: 'writer', build: writer, won: 'You wrote a book!', makeKid: () => makePerson({ shirt: '#7a5cc9', pants: '#3a3a44', hair: '#8a5a35', long: true, backpack: '#c79a62' }) },
    { scene: 'day', song: 'robot', build: robot, won: 'The robot is enabled!', makeKid: () => makePerson({ shirt: '#ffffff', pants: '#34507a', hair: '#2a1f1a', tie: '#e8574a' }) },
    { scene: 'town', song: 'dad', build: regularDad, won: 'Ice cream for everybody!', makeKid: () => makePerson(DAD) },
    { scene: 'town', song: 'single', build: singleMan, won: 'One last burrito!', makeKid: () => makePerson({ shirt: '#26313d', pants: '#5a6b8a', hair: '#8a5a35' }) },
  ].map((l, i) => ({ ...JOBS[i], ...l })),
});
