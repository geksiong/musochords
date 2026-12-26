import { expect, it } from 'vitest';
import { generateChordVoicings, solveFrettedProgression } from '../src/index.js';
import { splitRoot } from '../src/notes.js';

// The shape a ukulele player expects to see first for each chord, with others that are just as usual
const USUAL_SHAPES: [chord: string, ...shapes: string[]][] = [
  ['C', '0003'],
  ['Db', '1114'],
  ['D', '2220'],
  ['Eb', '0331'],
  ['E', '4442', '1402'],
  ['F', '2010'],
  ['F#', '3121'],
  ['G', '0232'],
  ['Ab', '5343'],
  ['A', '2100'],
  ['Bb', '3211'],
  ['B', '4322'],
  ['Cm', '0333'],
  ['C#m', '1104', '6444'],
  ['Dm', '2210'],
  ['Ebm', '3321'],
  ['Em', '0432'],
  ['Fm', '1013'],
  ['F#m', '2120'],
  ['Gm', '0231'],
  ['Abm', '4342', '1342'],
  ['Am', '2000'],
  ['Bbm', '3111'],
  ['Bm', '4222'],
  ['C7', '0001'],
  ['Db7', '1112'],
  ['D7', '2223', '2020'],
  ['Eb7', '3334'],
  ['E7', '1202'],
  ['F7', '2313'],
  ['F#7', '3424'],
  ['G7', '0212'],
  ['Ab7', '1323'],
  ['A7', '0100'],
  ['Bb7', '1211'],
  ['B7', '2322'],
  ['Cm7', '3333'],
  ['C#m7', '1102', '4444'],
  ['Dm7', '2213'],
  ['Ebm7', '3324'],
  ['Em7', '0202'],
  ['Fm7', '1313'],
  ['F#m7', '2424'],
  ['Gm7', '0211'],
  ['Abm7', '1322'],
  ['Am7', '0000', '0433', '2030'],
  ['Bbm7', '1111'],
  ['Bm7', '2222'],
  ['Cmaj7', '0002'],
  ['Dbmaj7', '1113'],
  ['Dmaj7', '2224'],
  ['Ebmaj7', '3335'],
  ['Emaj7', '1302'],
  ['Fmaj7', '2413'],
  ['F#maj7', '3524'],
  ['Gmaj7', '0222'],
  ['Abmaj7', '1333', '0343'],
  ['Amaj7', '1100'],
  ['Bbmaj7', '3210'],
  ['Bmaj7', '4321', '3322'],
  ['Csus4', '0013'],
  ['Dsus4', '0230'],
  ['Fsus4', '3011'],
  ['Gsus4', '0233'],
  ['Asus4', '2200'],
  ['Csus2', '0233'],
  ['Dsus2', '2200'],
  ['Gsus2', '0230'],
  ['Asus2', '2452'],
  ['Cdim7', '2323'],
  ['C6', '0000'],
  ['G6', '0202'],
  ['Am6', '2423'],
  ['Caug', '1003'],
  ['Cadd9', '0203'],
  ['G/B', '0232'],
  ['C/E', '0003'],
  ['C/G', '0003'],
  ['Bb/F', '3211'],
  ['Am/G', '0000'],
  ['G/F', '0212'],
  ['C/Bb', '0001'],
];

// These open on another easy shape. Only Am6 (2020) lacks a note, the 5th
const KNOWN_EXCEPTIONS = ['Em', 'Bbmaj7', 'Asus2', 'Am6'];

const listShapes = (chord: string) => {
  const [key, suffix] = splitRoot(chord)!;
  return generateChordVoicings('ukulele', key, suffix || 'major')
    .sort((a, b) => b.score - a.score)
    .map(v => v.frets.map(f => (f < 0 ? 'x' : f)).join(''));
};

it.each(USUAL_SHAPES.filter(([chord]) => !KNOWN_EXCEPTIONS.includes(chord)))('opens %s on %s', (chord, ...usual) => {
  expect(usual).toContain(listShapes(chord)[0]);
});

it.each(KNOWN_EXCEPTIONS)('has the usual %s among the first four', chord => {
  const [, ...usual] = USUAL_SHAPES.find(([name]) => name === chord)!;
  expect(listShapes(chord).slice(0, 4).some(shape => usual.includes(shape))).toBe(true);
});

it.each([
  ['C Am F G7', '0003 2000 2010 0212'],
  ['C G Am F', '0003 0232 2000 2010'],
  ['G Em C D', '0232 0402 0003 2220'],
  ['Dm7 G7 Cmaj7', '2213 0212 0002'],
  ['F Bb C7', '2010 3211 0001'],
  ['C G/B Am C/G F', '0003 0232 2000 0003 2010'],
  ['Cm Ab Eb Bb', '0333 1343 0331 3211'],
])('plays %s as %s', (chords, shapes) => {
  const voicings = solveFrettedProgression('ukulele', chords.split(' '));
  expect(voicings.map(v => v!.frets.join('')).join(' ')).toBe(shapes);
});
