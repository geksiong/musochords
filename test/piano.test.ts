import { describe, expect, it } from 'vitest';
import {
  calculateVoiceLeadingCost, calculateVoiceLeadingDistance, generatePianoVoicingCandidates, getVoicedMidiNotes, midiToNoteName,
  parseChordDetails, solveProgressionVoicings, type PianoVoicing,
} from '../src/index.js';

describe('parseChordDetails', () => {
  it('reads root, quality and slash bass', () => {
    expect(parseChordDetails('Bbm7')).toMatchObject({ rootPitchClass: 10, quality: 'minor7', isSlash: false });
    expect(parseChordDetails('C/E')).toMatchObject({ rootPitchClass: 0, bassPitchClass: 4, isSlash: true });
    expect(parseChordDetails('F♯m')).toMatchObject({ rootPitchClass: 6, quality: 'minor' });
  });

  it('returns null for text that is not a chord', () => {
    expect(parseChordDetails('')).toBeNull();
    expect(parseChordDetails('-')).toBeNull();
  });
});

it('puts the slash note in the bass', () => {
  for (const v of generatePianoVoicingCandidates('C/E')) expect(v.bassNote % 12).toBe(4);
});

it('keeps voicings sorted and inside the playable range', () => {
  for (const chord of ['C', 'F#m', 'Bb7', 'Ebmaj7', 'Bdim7']) {
    for (const v of generatePianoVoicingCandidates(chord)) {
      expect(v.allNotes).toEqual([...v.allNotes].sort((a, b) => a - b));
      expect(v.upperNotes.every(n => n >= 45 && n <= 88)).toBe(true);
    }
  }
});

describe('solveProgressionVoicings', () => {
  it('voices each chord, skipping blanks', () => {
    const voicings = solveProgressionVoicings(['Dm7', null, 'G7', '', 'Cmaj7']);
    expect(voicings.map(v => v.chordName)).toEqual(['Dm7', 'G7', 'Cmaj7']);
  });

  it('moves less than root position does', () => {
    const chords = ['C', 'Am', 'F', 'G'];
    const travel = (style: 'smooth_voice_leading' | 'root_position') => {
      const v = solveProgressionVoicings(chords, style);
      return v.slice(1).reduce((sum, x, i) => sum + calculateVoiceLeadingDistance(v[i], x), 0);
    };
    expect(travel('smooth_voice_leading')).toBeLessThan(travel('root_position'));
  });

  it.each(['smooth_voice_leading', 'lush_jazz_drop2', 'pop_open_spread'] as const)('finds the cheapest loop: %s', style => {
    const chords = ['Dm7', 'G7', 'C'];
    const loopCost = ([a, b, c]: PianoVoicing[]) => Math.abs(a.centerOfGravity - 63) * 0.8
      + calculateVoiceLeadingCost(a, b, style) + calculateVoiceLeadingCost(b, c, style)
      + calculateVoiceLeadingCost(c, a, style);

    // Every loop there is
    const [first, second, third] = chords.map(chord => generatePianoVoicingCandidates(chord));
    const table = (from: PianoVoicing[], to: PianoVoicing[]) =>
      from.map(x => to.map(y => calculateVoiceLeadingCost(x, y, style)));
    const ab = table(first, second), bc = table(second, third), ca = table(third, first);
    let cheapest = Infinity;
    first.forEach((v, a) => second.forEach((_, b) => third.forEach((_, c) => {
      cheapest = Math.min(cheapest, Math.abs(v.centerOfGravity - 63) * 0.8 + ab[a][b] + bc[b][c] + ca[c][a]);
    })));

    expect(loopCost(solveProgressionVoicings(chords, style))).toBeCloseTo(cheapest);
  });

  it('keeps to root position when asked', () => {
    expect(solveProgressionVoicings(['C', 'F'], 'root_position').every(v => v.style === 'root_position')).toBe(true);
  });
});

it('returns MIDI notes for a chord', () => {
  expect(new Set(getVoicedMidiNotes('Am', { style: 'root_position' }).map(n => n % 12))).toEqual(new Set([9, 0, 4]));
});

it('names MIDI notes', () => {
  expect([60, 54, 0].map(midiToNoteName)).toEqual(['C4', 'F#3', 'C-1']);
});
