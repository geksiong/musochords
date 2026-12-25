import { describe, expect, it } from 'vitest';
import {
  INSTRUMENT_CONFIGS, generateChordVoicings, noteNameToMidi, parseChordInfo,
} from '../src/index.js';

const shapes = (...args: Parameters<typeof generateChordVoicings>) =>
  generateChordVoicings(...args).map(v => v.frets.join(' '));

describe('slash chords', () => {
  it('reads the bass note', () => {
    expect(parseChordInfo('C', '/E')).toMatchObject({ suffix: 'major', bassRoot: 'E', bassPitchClass: 4, isSlash: true });
    expect(parseChordInfo('A', 'm7/G')).toMatchObject({ suffix: 'm7', bassRoot: 'G', recognized: true });
    expect(parseChordInfo('C', '6/9')).toMatchObject({ suffix: '69', bassRoot: 'C', isSlash: false });
    expect(parseChordInfo('C', '')).toMatchObject({ bassRoot: 'C', bassPitchClass: 0, isSlash: false });
    expect(parseChordInfo('D', '/C').bassPitchClass).toBe(0);
  });

  it.each([
    ['C', '/E', '0 3 2 0 1 0'], ['D', '/F#', '2 0 0 2 3 2'], ['G', '/B', '-1 2 0 0 0 3'],
    ['C', '/G', '3 3 2 0 1 0'], ['A', 'm/G', '3 0 2 2 1 0'], ['D', '/C', '-1 3 0 2 3 2'],
  ])('includes the standard guitar shape for %s%s', (key, suffix, shape) => {
    expect(shapes('guitar', key, suffix)).toContain(shape);
  });

  it('puts the bass note lowest, and nowhere else if it is not in the chord', () => {
    for (const [key, suffix, bass, inChord] of [['C', '/E', 4, true], ['C', '/Bb', 10, false], ['F', '/G', 7, false]] as const) {
      const voicings = generateChordVoicings('guitar', key, suffix);
      expect(voicings.length).toBeGreaterThan(0);
      for (const v of voicings) {
        const midi = v.frets.flatMap((f, s) => (f < 0 ? [] : [INSTRUMENT_CONFIGS.guitar.tunings.standard.midi[s] + f]));
        expect(Math.min(...midi) % 12).toBe(bass);
        if (!inChord) expect(midi.filter(m => m % 12 === bass)).toHaveLength(1);
      }
    }
  });

  it('names the bass as written', () => {
    const [v] = generateChordVoicings('guitar', 'C', '/Bb');
    expect(v.inversionLabel).toBe('Slash Bb');
    expect(v.tags).toContain('Slash Bass');
    expect(v.noteNames.find(n => n !== 'X')).toMatch(/^Bb\d/);
    expect(generateChordVoicings('guitar', 'C', '/E')[0].inversionLabel).toBe('Inversion (Slash E)');
  });
});

describe('custom tunings', () => {
  const standard = INSTRUMENT_CONFIGS.guitar.tunings.standard.midi;

  it('gives the same as the named tuning', () => {
    expect(generateChordVoicings('guitar', 'G', '7', standard)).toEqual(generateChordVoicings('guitar', 'G', '7'));
  });

  it('allows for a capo', () => {
    // With a capo at the 2nd fret, a C shape sounds as D
    expect(shapes('guitar', 'D', 'major', standard.map(m => m + 2))).toContain('-1 3 2 0 1 0');
  });

  it('takes a different number of strings', () => {
    const sevenString = ['B1', 'E2', 'A2', 'D3', 'G3', 'B3', 'E4'].map(n => noteNameToMidi(n)!);
    const voicings = generateChordVoicings('guitar', 'E', 'm', sevenString);
    expect(voicings.every(v => v.frets.length === 7)).toBe(true);
    expect(voicings.map(v => v.frets.join(' '))).toContain('0 0 2 2 0 0 0');
  });

  it('rejects tunings that are not MIDI notes', () => {
    expect(() => generateChordVoicings('guitar', 'C', '', [])).toThrow(RangeError);
    expect(() => generateChordVoicings('guitar', 'C', '', [40, NaN])).toThrow(RangeError);
    expect(() => generateChordVoicings('guitar', 'C', '', new Array(12).fill(40))).toThrow(RangeError);
  });
});

it('reads note names', () => {
  expect(['C4', 'F#3', 'Cb4', 'B#3', 'C-1', 'bb2'].map(noteNameToMidi)).toEqual([60, 54, 59, 60, 0, 46]);
  expect(['H4', 'C', '4'].map(noteNameToMidi)).toEqual([null, null, null]);
});
