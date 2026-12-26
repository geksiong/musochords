import { describe, expect, it } from 'vitest';
import { computeFingersAndBarres, generateChordVoicings, solveFrettedProgression } from '../src/index.js';

// Common progressions with the shapes a guitarist would use, "/" between equally usual ones.
const USUAL_CHANGES: [chords: string, shapes: string][] = [
  ['G C D', '320003/320033 x32010 xx0232'],
  ['G D Em C', '320003/320033 xx0232 022000 x32010'],
  ['C Am F G', 'x32010 x02210 xx3211 320003/320033'],
  ['C G Am F', 'x32010 320003/320033 x02210 xx3211'],
  ['Am F C G', 'x02210 xx3211 x32010 320003/320033'],
  ['Am G F E', 'x02210 320003/320033 xx3211 022100'],
  ['Am Dm E', 'x02210 xx0231 022100'],
  ['Am E', 'x02210 022100'],
  ['A D E', 'x02220 xx0232 022100'],
  ['D A Bm G', 'xx0232 x02220 x24432 320003/320033'],
  ['D G A', 'xx0232 320003/320033 x02220'],
  ['E A B7', '022100 x02220 x21202'],
  ['E B C#m A', '022100 x24442 x46654 x02220'],
  ['A E F#m D', 'x02220 022100 244222 xx0232'],
  ['Em C G D', '022000 x32010 320003/320033 xx0232'],
  ['Em Am B7', '022000 x02210 x21202'],
  ['G Cadd9 D', '320003/320033 x32033/x32030 xx0232'],
  ['G Em7 Cadd9 Dsus4', '320033/320003 022033/022030/020000 x32033/x32030 xx0233'],
  ['Bm G D A', 'x24432 320003/320033 xx0232 x02220'],
  ['Bm F#m', 'x24432 244222'],
  ['F Bb C', 'xx3211/133211 x13331 x32010/x35553'],
  ['F Dm Bb C', 'xx3211/133211 xx0231 x13331 x32010/x35553'],
  ['Cm Fm G7', 'x35543 133111 320001/353433'],
  ['Bb Eb F', 'x13331 x68886/x65343/xx1343 133211/xx3211'],
  ['Cm Ab Eb Bb', 'x35543 466544/xx6544 x68886/x65343 x13331/688766'],
  ['Bb Gm Eb F', 'x13331 355333 x68886/x65343 133211/xx3211'],
  ['F#m Bm C#m', '244222 x24432 x46654'],
  ['C C7 F Fm', 'x32010 x32310 xx3211/133211 133111/xx3111'],
  ['A7 D7 E7', 'x02020 xx0212 020100/022130'],
  ['C Em F G', 'x32010 022000 xx3211 320003/320033'],
  ['Dm G7 C', 'xx0231 320001 x32010'],
  ['Dm7 G7 Cmaj7', 'xx0211/x57565 320001/353433 x32000/x35453'],
  ['Am7 D7 Gmaj7', 'x02010/575555 xx0212/x57575 320002/354433'],
  ['Gm7 C7 F', '353333 x35353/x32310 133211/xx3211'],
  ['Cm7 F7 Bbmaj7', 'x35343 131211 x13231'],
  ['Bm7b5 E7 Am', 'x2323x/x20201 020100/022130 x02210'],
  ['C G/B Am G', 'x32010 x20003/x20033 x02210 320003/320033'],
  ['C G/B Am Am/G F', 'x32010 x20003/x20033/x2000x x02210 302210/3x2210 xx3211'],
  ['D D/F# G', 'xx0232 200232/2x0232 320003/320033'],
  ['D Dsus4 D Dsus2', 'xx0232 xx0233 xx0232 xx0230'],
];

const showFrets = (frets: number[]) => frets.map(f => (f < 0 ? 'x' : f)).join('');

it.each(USUAL_CHANGES)('plays %s with the usual shapes', (chords, shapes) => {
  const solved = solveFrettedProgression('guitar', chords.split(' '));
  shapes.split(' ').forEach((usual, i) => {
    expect(usual.split('/')).toContain(showFrets(solved[i]!.frets));
  });
});

describe('fingerings', () => {
  const fingersOf = (key: string, suffix: string, shape: string) =>
    generateChordVoicings('guitar', key, suffix).find(v => showFrets(v.frets) === shape)!.fingers.join('');

  it.each([
    ['F', '', '133211', '134211'],
    ['F', 'm', '133111', '134111'], // the ring finger reaches two frets up, not the middle one
    ['F', '7', '131211', '131211'],
    ['B', 'm', 'x24432', '013421'],
    ['D', '', 'xx0232', '000132'],
    ['D', 'm7', 'xx0211', '000211'], // a small barre above an open string
    ['C', '', 'x32010', '032010'],
  ])('fingers %s%s %s as %s', (key, suffix, shape, fingers) => {
    expect(fingersOf(key, suffix, shape)).toBe(fingers);
  });

  const solveFingers = (chords: string[]) =>
    solveFrettedProgression('guitar', chords).map(v => v!.fingers.join(''));

  it('keeps the usual fingers in a progression', () => {
    expect(solveFingers(['Em', 'C', 'G', 'D']).filter((_, i) => i !== 0 && i !== 2)).toEqual(['032010', '000132']);
    expect(solveFingers(['D', 'A', 'Bm', 'G'])).toEqual(['000132', '001230', '013421', '210003']);
  });

  it('avoids wide stretches between the middle, ring and little finger, as in Cm x31013', () => {
    const { fingers, penalty } = computeFingersAndBarres([-1, 3, 1, 0, 1, 3], 6);
    expect(fingers).toEqual([0, 3, 1, 0, 2, 4]);
    expect(penalty).toBeGreaterThan(0);
    expect(computeFingersAndBarres([3, 2, 0, 0, 0, 3], 6).penalty).toBe(0);
    const shapes = generateChordVoicings('guitar', 'C', 'm').sort((a, b) => b.score - a.score);
    expect(shapes.slice(0, 10).map(v => showFrets(v.frets))).not.toContain('x31013');
  });

  it('does not flatten a finger across strings that others have to reach past, as in Am/G 332210', () => {
    expect(computeFingersAndBarres([3, 3, 2, 2, 1, 0], 6).penalty).toBeGreaterThanOrEqual(150);
    expect(computeFingersAndBarres([-1, 3, 2, 3, 3, 3], 6).penalty).toBeLessThan(50); // C9
    expect(generateChordVoicings('guitar', 'A', 'm/G').map(v => showFrets(v.frets))).not.toContain('332210');
  });

  it('uses another usual fingering where it helps, as for G before C', () => {
    expect(solveFingers(['C', 'G', 'Am', 'F'])[1]).toBe('320004');
  });
});
