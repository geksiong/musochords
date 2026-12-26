import { describe, expect, it } from 'vitest';
import {
  CHORD_FORMULAS, generateChordVoicings, INSTRUMENT_CONFIGS, solveFrettedProgression,
  type GeneratedPosition, type InstrumentName,
} from '../src/index.js';

const noBarres = { noBarres: true };
const hasWideBarre = ({ fingers }: GeneratedPosition) =>
  [1, 2, 3, 4].some(finger => fingers.lastIndexOf(finger) - fingers.indexOf(finger) >= 2);
const showFrets = (v: GeneratedPosition) => v.frets.map(f => (f < 0 ? 'x' : f)).join('');
const listShapes = (key: string, suffix: string, options = {}) =>
  generateChordVoicings('guitar', key, suffix, undefined, 32, options)
    .sort((a, b) => b.score - a.score)
    .map(showFrets);

describe('noBarres', () => {
  it.each(Object.keys(INSTRUMENT_CONFIGS) as InstrumentName[])('finds shapes without barres on %s', instrument => {
    for (const suffix of Object.keys(CHORD_FORMULAS)) {
      for (const key of ['C', 'F#', 'Bb']) {
        const voicings = generateChordVoicings(instrument, key, suffix, undefined, 32, noBarres);
        expect(voicings.length).toBeGreaterThan(0);
        expect(voicings.filter(hasWideBarre)).toEqual([]);
      }
    }
  });

  it.each([
    ['C', '', 'x32010'], ['D', '', 'xx0232'], ['G', '', '320003'], ['A', '', 'x02220'],
    ['F', '', 'xx3211'], // half barres are fine
    ['B', '', 'x2444x'], ['Bb', '', 'x1333x'], ['Bb', 'm', 'x1332x'],
    ['B', 'm', 'x2443x'], ['C', 'm', 'x3554x'], ['G', 'm', 'xx0333'], ['F', 'm', 'xx3564'], ['F#', 'm', 'xx4675'],
  ])('opens %s%s on %s', (key, suffix, shape) => {
    expect(listShapes(key, suffix, noBarres)[0]).toBe(shape);
  });

  it.each([
    ['C', 'x35043'], ['C', 'x31013'], ['G', '310033'], ['B', 'x20402'],
  ])('does not open %sm on %s, an awkward stretch', (key, shape) => {
    expect(listShapes(key, 'm', noBarres)[0]).not.toBe(shape);
  });

  it('offers easy shapes with the 5th in the bass', () => {
    expect(listShapes('B', '', noBarres)).toContain('xx4442');
    expect(listShapes('B', 'm', noBarres)).toContain('xx4432');
  });

  it('is off by default, and does not mix the two in the cache', () => {
    listShapes('F', 'm', noBarres);
    expect(listShapes('F', 'm')[0]).toBe('133111');
    expect(listShapes('F', 'm', noBarres)).not.toContain('133111');
  });

  it('applies to progressions', () => {
    const solved = solveFrettedProgression('guitar', ['Bm', 'G', 'D', 'A', 'F#m', 'Bb'], undefined, noBarres);
    expect(solved.every(v => v !== null && !hasWideBarre(v))).toBe(true);
    const slash = solveFrettedProgression('guitar', ['C', 'G/B', 'Am'], undefined, noBarres);
    expect(slash[1]!.noteNames.find(name => name !== 'X')).toBe('B2');
  });
});
