import { describe, expect, it } from 'vitest';
import {
  generateChordVoicings, solveFrettedProgression, type GeneratedPosition, type InstrumentName, type VoicingOptions,
} from '../src/index.js';
import { computeFingersAndBarres, measureStretch } from '../src/fretted.js';

const list = (instrument: InstrumentName, key: string, suffix: string, options?: VoicingOptions, most = 32) =>
  generateChordVoicings(instrument, key, suffix, undefined, most, options);
const best = (voicings: GeneratedPosition[]) => voicings.reduce((a, b) => (b.score > a.score ? b : a));
const showFrets = (v: GeneratedPosition) => v.frets.map(f => (f < 0 ? 'x' : f)).join('');

const fits = ({ frets, fingers }: GeneratedPosition, { maxStretch = 99, minFret = 1, maxFret = 99 }: VoicingOptions) =>
  measureStretch(frets, fingers) <= maxStretch && frets.every(f => f <= 0 || (f >= minFret && f <= maxFret));

const ALL = 100_000;

const parse = (shape: string) => [...shape].map(c => (c === 'x' ? -1 : Number(c)));

describe('measureStretch', () => {
  it.each([
    // The hand slants towards the thinner strings
    ['x42225', 2], ['x64447', 2], ['xx3564', 2], ['xx4675', 2], ['131241', 2],
    ['x32010', 2], ['320003', 1], ['320001', 2], ['133211', 2], ['x13331', 2], ['xx0232', 1], ['022000', 0],
    ['xx0331', 2], // the ring and little finger can do this
    // and has to twist to reach back
    ['4x2100', 3], ['310033', 3], ['x31013', 3], ['x35043', 3], ['x20402', 3],
  ])('of %s is %i', (shape, stretch) => {
    const frets = parse(shape);
    expect(measureStretch(frets, computeFingersAndBarres(frets, 6).fingers)).toBe(stretch);
  });
});

describe('limits on the hand', () => {
  const limits: VoicingOptions[] = [
    { maxStretch: 2 }, { maxStretch: 3 }, { maxFret: 4 }, { minFret: 5 }, { minFret: 5, maxFret: 9 }, { minFret: 13 },
    { maxStretch: 2, minFret: 7, maxFret: 10 }, { noBarres: true, maxStretch: 3, maxFret: 5 },
  ];

  it.each(['guitar', 'ukulele', 'mandolin', 'banjo'] as const)('keep exactly the shapes that fit on %s', instrument => {
    for (const [key, suffix] of [['C', 'major'], ['F#', 'm7'], ['Bb', '7'], ['A', 'm/G']]) {
      for (const options of limits) {
        const expected = list(instrument, key, suffix, { noBarres: options.noBarres }, ALL).filter(v => fits(v, options));
        // Otherwise shapes lacking a note are used
        if (expected.length > 0) expect(list(instrument, key, suffix, options, ALL)).toEqual(expected);
        else expect(list(instrument, key, suffix, options).every(v => fits(v, options))).toBe(true);
      }
    }
  });

  it.each([
    ['C', '', { maxStretch: 2 }, 'x32010'], ['F', '', { maxStretch: 2 }, 'xx3211'],
    ['C', '', { minFret: 3 }, 'x35553'], ['C', '', { minFret: 7 }, '8(10)(10)988'],
    ['A', 'm', { minFret: 5, maxFret: 9 }, '577555'], ['A', '/C#', { maxStretch: 2 }, 'x42225'],
  ])('open %s%s with %o on %s', (key, suffix, options, shape) => {
    const frets = best(list('guitar', key, suffix, options)).frets;
    expect(frets.map(f => (f < 0 ? 'x' : f > 9 ? `(${f})` : f)).join('')).toBe(shape);
  });

  it('give an empty list if nothing fits', () => {
    expect(list('guitar', 'F', '', { minFret: 9, maxFret: 5 })).toEqual([]);
    expect(solveFrettedProgression('guitar', ['F'], undefined, { minFret: 9, maxFret: 5 })).toEqual([null]);
  });

  it('are not mixed up in the cache', () => {
    list('guitar', 'G', '', { minFret: 3 });
    expect(showFrets(best(list('guitar', 'G', '')))).toBe('320003');
    expect(list('guitar', 'G', '', { maxFret: 3 }).every(v => fits(v, { maxFret: 3 }))).toBe(true);
  });

  it('do not lead to thin shapes where there are fuller ones', () => {
    const options = { maxStretch: 2, minFret: 5, maxFret: 9 };
    expect(showFrets(best(list('guitar', 'C', '', options)))).toBe('xx5558');
    const solved = solveFrettedProgression('guitar', ['Am', 'Dm', 'E7', 'F', 'G', 'C'], undefined, options);
    expect(solved.map(v => v!.frets.filter(f => f >= 0).length).filter(count => count < 4)).toEqual([]);
  });

  it('apply to progressions', () => {
    const options = { maxStretch: 2, minFret: 5, maxFret: 9 };
    const solved = solveFrettedProgression('guitar', ['Am', 'Dm', 'E7', 'F', 'G'], undefined, options);
    expect(solved.every(v => v !== null && fits(v, options))).toBe(true);
  });
});
