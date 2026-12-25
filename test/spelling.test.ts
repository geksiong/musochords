import { expect, it } from 'vitest';
import {
  computeFingersAndBarres, generateChordVoicings, getVoiceLedVoicing, parseChordDetails, parseChordInfo,
} from '../src/index.js';

it.each([
  ['Eb', 'm', 'Eb Gb Bb'], ['C', '7b9', 'C E G Bb Db'], ['C', '7#9', 'C E G Bb D#'], ['C#', 'major', 'C# E# G#'],
  ['Cb', 'major', 'Cb Eb Gb'], ['C', 'dim7', 'C Eb Gb A'], ['C#', 'dim7', 'C# E G Bb'], ['C', 'aug', 'C E G#'],
  ['Ab', 'm', 'Ab Cb Eb'], ['F', 'maj7#11', 'F A C E B'], ['C', 'maj7#11', 'C E G B F#'], ['C', '7b13', 'C E G Bb Ab'],
  ['bb', '7', 'Bb D F Ab'], ['D♭', 'maj7', 'Db F Ab C'], ['C', '7b5', 'C E Gb Bb'], ['H', 'major', 'C E G'],
])('spells %s %s as %s', (key, suffix, names) => {
  expect(parseChordInfo(key, suffix).noteNames.join(' ')).toBe(names);
});

it('gives octaves by letter', () => {
  const names = generateChordVoicings('guitar', 'Ab', 'm').flatMap(v => v.noteNames);
  expect(names).toContain('Cb4');  // B string, open
  expect(names).not.toContain('B3');
  expect(getVoiceLedVoicing('C#', null, null, 'root_position').noteNames).toEqual(['C#2', 'C#4', 'E#4', 'G#4']);
});

it('keeps the bass note as it was written', () => {
  expect(parseChordDetails('C/Bb')).toMatchObject({ bassRoot: 'Bb', bassPitchClass: 10 });
  expect(getVoiceLedVoicing('Ab/C').noteNames[0]).toMatch(/^C\d$/);
  expect(getVoiceLedVoicing('Eb/Bb').root).toBe('Eb');
  expect(getVoiceLedVoicing('Eb/Bb').noteNames[0]).toMatch(/^Bb/);
});

it('finds the bass by pitch, not by string', () => {
  const find = (name: 'ukulele' | 'banjo', key: string, frets: string) =>
    generateChordVoicings(name, key, 'major').find(v => v.frets.join(' ') === frets);
  expect(find('ukulele', 'C', '0 0 0 3')).toMatchObject({ inversionLabel: 'Root Position' });
  expect(find('ukulele', 'C', '0 0 0 3')?.tags).toContain('Root in Bass');
  expect(find('banjo', 'G', '0 0 0 0 0')?.inversionLabel).toBe('Inversion (Slash D)');
});

it.each([
  ['C9', [-1, 3, 2, 3, 3, 3], [0, 2, 1, 3, 3, 3]],
  ['C major barre', [-1, 3, 5, 5, 5, 3], [0, 1, 2, 3, 4, 1]],
  ['three strings under the middle finger', [1, 2, 2, 2, 3, 1], [1, 2, 2, 2, 3, 1]],
])('fingers %s', (_, frets, fingers) => {
  expect(computeFingersAndBarres(frets, 6)).toMatchObject({ fingers, isPractical: true });
});

it('rejects shapes that need five fingers', () => {
  expect(computeFingersAndBarres([1, 0, 1, 2, 3, 4], 6).isPractical).toBe(false);
});

it('offers the standard C9 on guitar', () => {
  expect(generateChordVoicings('guitar', 'C', '9').map(v => v.frets.join(' '))).toContain('-1 3 2 3 3 3');
});
