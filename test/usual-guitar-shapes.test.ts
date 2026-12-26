import { expect, it } from 'vitest';
import { generateChordVoicings } from '../src/index.js';
import { splitRoot } from '../src/notes.js';

// The shape a guitarist expects to see first for each chord, with others that are just as usual
const USUAL_SHAPES: [chord: string, ...shapes: string[]][] = [
  ['C', 'x32010'],
  ['D', 'xx0232'],
  ['E', '022100'],
  ['F', 'xx3211'],
  ['G', '320003', '320033'],
  ['A', 'x02220'],
  ['B', 'x24442'],
  ['Bb', 'x13331'],
  ['Eb', 'x68886'],
  ['Ab', '466544'],
  ['Db', 'x46664'],
  ['F#', '244322'],
  ['Cm', 'x35543'],
  ['Dm', 'xx0231'],
  ['Em', '022000'],
  ['Fm', '133111'],
  ['Gm', '355333'],
  ['Am', 'x02210'],
  ['Bm', 'x24432'],
  ['Bbm', 'x13321'],
  ['C#m', 'x46654'],
  ['F#m', '244222'],
  ['G#m', '466444'],
  ['Ebm', 'x68876'],
  ['C7', 'x32310'],
  ['D7', 'xx0212'],
  ['E7', '020100', '022130'],
  ['F7', '131211'],
  ['G7', '320001'],
  ['A7', 'x02020'],
  ['B7', 'x21202'],
  ['Bb7', 'x13131'],
  ['F#7', '242322'],
  ['Cm7', 'x35343'],
  ['Dm7', 'xx0211'],
  ['Em7', '022030', '020000'],
  ['Fm7', '131111'],
  ['Gm7', '353333'],
  ['Am7', 'x02010'],
  ['Bm7', 'x24232', 'x20202'],
  ['F#m7', '242222'],
  ['C#m7', 'x46454'],
  ['Cmaj7', 'x32000'],
  ['Dmaj7', 'xx0222'],
  ['Emaj7', '021100'],
  ['Fmaj7', 'xx3210'],
  ['Gmaj7', '320002'],
  ['Amaj7', 'x02120'],
  ['Dsus4', 'xx0233'],
  ['Dsus2', 'xx0230'],
  ['Asus4', 'x02230'],
  ['Asus2', 'x02200'],
  ['Esus4', '022200'],
  ['Cadd9', 'x32030', 'x32033'],
  ['Bm7b5', 'x2323x'],
  ['G/B', 'x20003', 'x20033'],
  ['D/F#', '200232', '2x0232'],
  ['C/G', '332010'],
  ['C/E', '032010'],
  ['Am/G', '302210'],
  ['G/D', 'xx0003'],
  ['D/A', 'x00232'],
  ['D/C', 'x30232'],
  ['F/C', 'x33211'],
  ['F/A', 'x03211'],
  ['Am/F#', '202210'],
  ['Am7/G', '302010'],
  ['Em/D', 'xx0000'],
  ['A7/Eb', 'xx1223'],
  ['A/C#', 'x4222x', 'x42225'],
  ['B/D#', 'x6444x', 'x64447'],
  ['Ab/C', 'x3111x', 'x31114'],
  ['Bb/D', 'xx0331'],
  ['Dm/C', 'x30231'],
];

// Still open on another shape. Take a chord off this list once it opens on a usual one.
const KNOWN_EXCEPTIONS = ['F#m7', 'Fmaj7'];

const listShapes = (chord: string) => {
  const [key, suffix] = splitRoot(chord)!;
  return generateChordVoicings('guitar', key, suffix)
    .sort((a, b) => b.score - a.score)
    .map(v => v.frets.map(f => (f < 0 ? 'x' : f)).join(''));
};

it.each(USUAL_SHAPES)('opens %s on a usual guitar shape', (chord, ...usual) => {
  const shapes = listShapes(chord);
  if (KNOWN_EXCEPTIONS.includes(chord)) {
    expect(usual).not.toContain(shapes[0]);
    expect(shapes.slice(0, 5).some(shape => usual.includes(shape))).toBe(true);
  } else {
    expect(usual).toContain(shapes[0]);
  }
});
