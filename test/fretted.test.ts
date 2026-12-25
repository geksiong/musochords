import { describe, expect, it } from 'vitest';
import {
  CHORD_FORMULAS, INSTRUMENT_CONFIGS, computeFingersAndBarres, generateChordVoicings, parseChordInfo,
  type InstrumentName,
} from '../src/index.js';

const shapes = (...args: Parameters<typeof generateChordVoicings>) =>
  generateChordVoicings(...args).map(v => v.frets.join(' '));

describe('generateChordVoicings', () => {
  it('finds the familiar open guitar shapes', () => {
    expect(shapes('guitar', 'C', 'major')).toContain('-1 3 2 0 1 0');
    expect(shapes('guitar', 'G', 'major')).toContain('3 2 0 0 0 3');
    expect(shapes('guitar', 'A', 'm')).toContain('-1 0 2 2 1 0');
  });

  it.each([
    ['C', '7', '-1 3 2 3 1 0'], ['A', '7sus4', '-1 0 2 0 3 0'], ['D', 'sus4', '-1 -1 0 2 3 3'],
    ['F', 'maj7', '-1 -1 3 2 1 0'], ['B', 'm7', '-1 2 4 2 3 2'], ['F', 'major', '1 3 3 2 1 1'],
  ])('includes the standard guitar shape for %s %s', (key, suffix, shape) => {
    expect(shapes('guitar', key, suffix)).toContain(shape);
  });

  it('does not favour shapes that mix open strings with high frets', () => {
    for (const suffix of ['major', 'm', '7']) {
      for (const v of generateChordVoicings('guitar', 'C', suffix)) {
        if (v.frets.includes(0)) expect(Math.max(...v.frets), v.frets.join(' ')).toBeLessThan(7);
      }
    }
  });

  it('finds the open C on ukulele', () => {
    expect(shapes('ukulele', 'C', 'major')).toContain('0 0 0 3');
  });

  it('plays only chord notes, including the root, on every instrument and tuning', () => {
    for (const name of Object.keys(INSTRUMENT_CONFIGS) as InstrumentName[]) {
      for (const tuning of Object.keys(INSTRUMENT_CONFIGS[name].tunings)) {
        for (const suffix of ['major', 'm7', '9']) {
          const chord = parseChordInfo('Eb', suffix);
          const voicings = generateChordVoicings(name, 'Eb', suffix, tuning, 8);
          expect(voicings.length, `${name} ${tuning} ${suffix}`).toBeGreaterThan(0);
          for (const v of voicings) {
            const sounding = v.pitchClasses.filter(pc => pc >= 0);
            // Only a ukulele may leave out the root, of a chord with more notes than it has strings
            if (name !== 'ukulele' || chord.targetPitchClasses.length <= 4) {
              expect(sounding).toContain(chord.rootPitchClass);
            }
            expect(sounding.every(pc => chord.targetPitchClasses.includes(pc))).toBe(true);
          }
        }
      }
    }
  });

  it('has every defining note of the chord on guitar', () => {
    const keys = ['C', 'F#', 'A'];
    Object.keys(CHORD_FORMULAS).forEach((suffix, i) => {
      const key = keys[i % keys.length];
      const { essentialPitchClasses } = parseChordInfo(key, suffix);
      const voicings = generateChordVoicings('guitar', key, suffix);
      expect(voicings.length, key + suffix).toBeGreaterThan(0);
      for (const v of voicings) expect(v.pitchClasses, key + suffix).toEqual(expect.arrayContaining(essentialPitchClasses));
    });
    expect(shapes('guitar', 'E', '7')).toContain('0 2 0 1 0 0');
    expect(shapes('guitar', 'C', '7')).not.toContain('-1 3 2 0 1 0');
  });

  it("uses the instrument's own default tuning when none is given", () => {
    expect(generateChordVoicings('banjo', 'G')).toEqual(generateChordVoicings('banjo', 'G', 'major', 'openG'));
    expect(generateChordVoicings('bouzouki', 'G')).toEqual(generateChordVoicings('bouzouki', 'G', 'major', 'gdad'));
  });

  it('is not affected by callers changing earlier results', () => {
    const first = generateChordVoicings('guitar', 'D', 'm');
    const original = structuredClone(first);
    first[0].frets[0] = 99;
    const second = generateChordVoicings('guitar', 'D', 'm');
    expect(second).toEqual(original);
    second[0].frets[0] = 99;
    expect(generateChordVoicings('guitar', 'D', 'm')).toEqual(original);
  });
});

it('fingers an F barre chord', () => {
  const { fingers, barres, isPractical } = computeFingersAndBarres([1, 3, 3, 2, 1, 1], 6);
  expect(fingers).toEqual([1, 3, 4, 2, 1, 1]);
  expect(barres).toEqual([1]);
  expect(isPractical).toBe(true);
});

it('has essential notes that exist in each formula', () => {
  for (const { intervals, essentialIndices } of Object.values(CHORD_FORMULAS)) {
    expect(essentialIndices.every(i => i < intervals.length)).toBe(true);
  }
});

describe('ukulele', () => {
  const best = (key: string, suffix: string) =>
    generateChordVoicings('ukulele', key, suffix).reduce((a, b) => (b.score > a.score ? b : a));

  it('prefers the usual shapes', () => {
    const shapes = [['C', ''], ['G', ''], ['F', ''], ['A', 'm'], ['A', 'm7'], ['G', '7'], ['Bb', '']]
      .map(([key, suffix]) => best(key, suffix).frets.join(''));
    expect(shapes).toEqual(['0003', '0232', '2010', '2000', '0000', '0212', '3211']);
  });

  it('may leave out the root of a chord with more notes than strings', () => {
    expect(best('C', '9')).toMatchObject({ frets: [0, 2, 0, 1], tags: expect.arrayContaining(['No Root']) });
  });
});

it('prefers the usual guitar shapes, with the lowest strings left out where needed', () => {
  const best = (key: string, suffix: string) => generateChordVoicings('guitar', key, suffix)
    .reduce((a, b) => (b.score > a.score ? b : a)).frets.map(f => (f < 0 ? 'x' : f)).join('');
  expect([['C', ''], ['D', ''], ['G', ''], ['F', ''], ['B', ''], ['Bb', ''], ['Eb', ''], ['D', 'm7'], ['A', 'm7']]
    .map(([key, suffix]) => best(key, suffix)))
    .toEqual(['x32010', 'xx0232', '320003', '133211', 'x24442', 'x13331', 'x68886', 'xx0211', 'x02010']);
});
