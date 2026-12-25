import { describe, expect, it } from 'vitest';
import {
  CHORD_FORMULAS, generateChordVoicings, generatePianoVoicingCandidates, getVoiceLedVoicing,
  normalizeKey, normalizeSuffix, parseChordDetails, parseChordInfo, solveProgressionVoicings,
  type PianoVoicingStyle,
} from '../src/index.js';

describe('normalizeSuffix', () => {
  it.each([
    ['', 'major'], ['M', 'major'], ['maj', 'major'], ['Major', 'major'],
    ['m', 'minor'], ['min', 'minor'], ['-', 'minor'],
    ['M7', 'maj7'], ['Maj7', 'maj7'], ['ma7', 'maj7'], ['Δ7', 'maj7'], ['Δ', 'maj7'], ['mΔ', 'mmaj7'], ['M9', 'maj9'],
    ['m7', 'm7'], ['min7', 'm7'], ['-7', 'm7'], ['min13', 'm13'],
    ['mM7', 'mmaj7'], ['m(maj7)', 'mmaj7'], ['minMaj9', 'mmaj9'],
    ['add9', 'add9'], ['madd9', 'madd9'], ['Madd9', 'add9'], ['M6', '6'], ['6/9', '69'],
    ['7♭9', '7b9'], ['7(b9)', '7b9'], ['maj7♯11', 'maj7#11'], ['M7#11', 'maj7#11'],
    ['ø', 'm7b5'], ['o7', 'dim7'], ['+', 'aug'], ['sus', 'sus4'],
  ])('reads %j as %s', (suffix, expected) => {
    expect(normalizeSuffix(suffix)).toBe(expected);
  });

  it('leaves unknown types alone', () => {
    expect(normalizeSuffix('Weird♯3')).toBe('Weird#3');
    expect(normalizeSuffix('constructor')).toBe('constructor');
  });
});

it('reads every note name', () => {
  expect(['Cb', 'Fb', 'E#', 'B#', 'Db', 'F##', 'Ebb', 'a', 'H'].map(normalizeKey))
    .toEqual(['B', 'E', 'F', 'C', 'C#', 'G', 'D', 'A', 'H']);
  expect(parseChordDetails('am')).toMatchObject({ root: 'A', rootPitchClass: 9, quality: 'minor' });
  expect(parseChordInfo('Cb', 'major').noteNames).toEqual(['Cb', 'Eb', 'Gb']);
  expect(parseChordDetails('Ab/Cb')).toMatchObject({ rootPitchClass: 8, bassPitchClass: 11 });
});

it('does not take 6/9 for a slash chord', () => {
  expect(parseChordDetails('C6/9')).toMatchObject({ isSlash: false, intervals: [0, 4, 7, 9, 14] });
  expect(parseChordDetails('C6/9/E')).toMatchObject({ isSlash: true, bassRoot: 'E', recognized: true });
});

it('says when a chord type is not recognized', () => {
  expect(parseChordDetails('C7sus4')?.recognized).toBe(true);
  expect(parseChordDetails('Cweird')).toMatchObject({ recognized: false, quality: 'unknown', intervals: [0, 4, 7] });
  expect(parseChordInfo('C', 'weird').recognized).toBe(false);
  expect(parseChordInfo('H', 'major').recognized).toBe(false);
});

const STYLES: PianoVoicingStyle[] =
  ['smooth_voice_leading', 'lush_jazz_drop2', 'pop_open_spread', 'close_inversions', 'root_position'];
const ROOTS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

describe('keyboard voicings of extended chords', () => {
  it.each(Object.keys(CHORD_FORMULAS).filter(t => CHORD_FORMULAS[t].intervals.at(-1)! > 11))(
    '%s always has the note that names it, in every key and style', type => {
      const { intervals } = CHORD_FORMULAS[type];
      const altered = intervals.includes(13) || intervals.includes(15);
      for (const root of ROOTS) {
        const { rootPitchClass } = parseChordDetails(root)!;
        const candidates = generatePianoVoicingCandidates(root + type);
        for (const v of candidates) {
          const heard = v.allNotes.map(n => (n - rootPitchClass) % 12);
          expect(heard, v.label).toContain(intervals.at(-1)! % 12);
          if (altered) expect(heard, v.label).not.toContain(2);
        }
        for (const style of STYLES) expect(candidates.some(v => v.style === style), style).toBe(true);
      }
    });

  it('voices C7b9 with a Db', () => {
    expect(getVoiceLedVoicing('C7b9').noteNames.some(n => n.startsWith('Db'))).toBe(true);
    const [, g] = solveProgressionVoicings(['Dm7b5', 'G7b9', 'Cm7']);
    expect(g.allNotes.map(n => n % 12)).toContain(8);
  });
});

it('voices 7sus4 on guitar without a 3rd', () => {
  const voicings = generateChordVoicings('guitar', 'A', '7sus4');
  expect(voicings.map(v => v.frets.join(' '))).toContain('0 0 2 0 3 0');
  for (const v of voicings) expect(v.pitchClasses).not.toContain(1);
});
