import { describe, expect, it } from 'vitest';
import { calculateChordChangeCost, generateChordVoicings, solveFrettedProgression } from '../src/index.js';
import { findCheapestPath } from '../src/path.js';

const shapes = (chords: string[]) =>
  solveFrettedProgression('guitar', chords).map(v => v!.frets.map(f => (f < 0 ? 'x' : f)).join(''));

describe('findCheapestPath', () => {
  const stages = [[3, 9, 1], [7, 2], [5, 8, 0], [4, 6]];
  const own = (n: number, stage: number) => (n * (stage + 3)) % 5;
  const change = (a: number, b: number) => Math.abs(a - b) + (a > b ? 0.5 : 0);

  it.each([true, false])('matches trying every path (loop: %s)', loop => {
    const cost = (path: number[]) => path.reduce((sum, n, i) => sum + own(n, i)
      + (i > 0 ? change(path[i - 1], n) : loop ? change(path[path.length - 1], n) : 0), 0);
    const all = stages.reduce<number[][]>((paths, stage) => paths.flatMap(p => stage.map(n => [...p, n])), [[]]);
    expect(cost(findCheapestPath(stages, own, change, loop))).toBeCloseTo(Math.min(...all.map(cost)));
  });

  it('handles none and one', () => {
    expect(findCheapestPath([], own, change, true)).toEqual([]);
    expect(findCheapestPath([[4, 5]], own, change, true)).toEqual([5]);
  });
});

describe('calculateChordChangeCost', () => {
  const find = (key: string, suffix: string, frets: number[]) =>
    generateChordVoicings('guitar', key, suffix, undefined, 200).find(v => v.frets.join() === frets.join())!;

  it('is nothing for the same voicing, and little for a finger that moves alone', () => {
    const e = find('E', 'major', [0, 2, 2, 1, 0, 0]);
    const am = find('A', 'm', [-1, 0, 2, 2, 1, 0]);
    const c = find('C', 'major', [-1, 3, 2, 0, 1, 0]);
    const barre = find('F', 'major', [1, 3, 3, 2, 1, 1]);
    expect(calculateChordChangeCost(e, e)).toBe(0);
    expect(calculateChordChangeCost(am, c)).toBeLessThan(calculateChordChangeCost(am, barre));
  });

  it('is less for sliding a shape than for a new one', () => {
    const f = find('F', 'major', [1, 3, 3, 2, 1, 1]);
    const g = find('G', 'major', [3, 5, 5, 4, 3, 3]);
    const gOpen = find('G', 'major', [3, 2, 0, 0, 0, 3]);
    expect(calculateChordChangeCost(f, g)).toBeLessThan(calculateChordChangeCost(f, gOpen));
  });
});

describe('solveFrettedProgression', () => {
  it('uses the usual open chords', () => {
    expect(shapes(['G', 'C', 'D'])).toEqual(['320003', 'x32010', 'xx0232']);
    expect(shapes(['Am', 'F', 'C', 'G'])).toEqual(['x02210', 'xx3211', 'x32010', '320003']);
  });

  it('stays near the nut on ukulele, on all strings', () => {
    const frets = solveFrettedProgression('ukulele', ['C', 'Am', 'F', 'G']).map(v => v!.frets.join(''));
    expect(frets).toEqual(['0003', '2000', '2010', '0232']);
  });

  it('fingers a chord to suit its neighbours', () => {
    // G with fingers 2-3-4 leaves the hand where C needs it
    const [, g] = solveFrettedProgression('guitar', ['C', 'G']);
    expect(g!.fingers).toEqual([3, 2, 0, 0, 0, 4]);
  });

  it('has the right bass note', () => {
    const voicings = solveFrettedProgression('guitar', ['C', 'G/B', 'Am', 'Am/G', 'F', 'C/E', 'Dm', 'G']);
    expect(voicings.map(v => v!.pitchClasses.find(pc => pc >= 0))).toEqual([0, 11, 9, 7, 5, 4, 2, 7]);
  });

  it('keeps one entry per chord, null for what is not one', () => {
    const voicings = solveFrettedProgression('ukulele', ['C', '', 'N.C.', null, 'F']);
    expect(voicings.map(v => v !== null)).toEqual([true, false, false, false, true]);
    expect(solveFrettedProgression('guitar', [])).toEqual([]);
  });
});
