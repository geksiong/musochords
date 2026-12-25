export const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export const ROOT_OFFSETS: Record<string, number> = {
  'C': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3, 'E': 4,
  'F': 5, 'F#': 6, 'Gb': 6, 'G': 7, 'G#': 8, 'Ab': 8, 'A': 9, 'A#': 10, 'Bb': 10, 'B': 11
};

const ACCIDENTALS: Record<string, number> = {
  '#': 1, '♯': 1, '##': 2, 'x': 2, '𝄪': 2, 'b': -1, '♭': -1, 'bb': -2, '𝄫': -2
};

/**
 * Pitch class (0-11) of a note name such as "F#", "Cb" or "e", or null if it is not one
 */
export function parsePitchClass(note: string): number | null {
  const match = note.match(/^([A-Ga-g])(##|x|𝄪|bb|𝄫|#|♯|b|♭)?$/);
  if (!match) return null;
  const accidental = match[2] ? ACCIDENTALS[match[2]] : 0;
  return (ROOT_OFFSETS[match[1].toUpperCase()] + accidental + 12) % 12;
}

/**
 * Returns MIDI note name like "C4" or "F#3", always with sharps. Chords and voicings
 * have their own note names, spelled to suit the chord.
 */
export function midiToNoteName(midi: number): string {
  const noteName = NOTES[((midi % 12) + 12) % 12];
  const octave = Math.floor(midi / 12) - 1;
  return `${noteName}${octave}`;
}

/**
 * Standardizes key name (e.g. Db -> C#, Cb -> B). Anything that is not a note is returned as it is.
 */
export function normalizeKey(key: string): string {
  const pitchClass = parsePitchClass(key);
  return pitchClass === null ? key : NOTES[pitchClass];
}

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

// Steps of the scale above the root, for each number of semitones above it
const STEPS = [0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 6, 6];

/**
 * Spells a note of a chord to suit its root and intervals, e.g. the 3rd of Eb minor is Gb and
 * not F#. Names that would need a double sharp or flat are simplified (Cdim7 has A, not Bbb).
 */
export function spellChordNote(root: string, intervals: number[], pitchClass: number): string {
  const rootPitchClass = parsePitchClass(root);
  if (rootPitchClass === null) return NOTES[pitchClass];
  const semitones = (pitchClass - rootPitchClass + 12) % 12;
  if (semitones === 0) return root;

  const has = (interval: number) => intervals.includes(interval);
  let step = STEPS[semitones];
  if (semitones === 3 && has(15)) step = 1;                          // #9
  else if (semitones === 6 && has(18)) step = 3;                     // #11
  else if (semitones === 8 && has(8)) step = 4;                      // #5
  else if (semitones === 9 && has(3) && has(6) && has(9)) step = 6;  // diminished 7th

  const letter = LETTERS[(LETTERS.indexOf(root[0]) + step) % 7];
  const accidental = (pitchClass - ROOT_OFFSETS[letter] + 18) % 12 - 6;
  if (accidental === 0) return letter;
  if (accidental === 1) return letter + '#';
  if (accidental === -1) return letter + 'b';
  return NOTES[pitchClass];
}

/**
 * Adds the octave to a note name. Octaves go by the letter, so MIDI 60 is C4 but also B#3.
 */
export function withOctave(noteName: string, midi: number): string {
  const accidental = [...noteName.slice(1)].reduce((sum, a) => sum + ACCIDENTALS[a], 0);
  return `${noteName}${Math.floor((midi - accidental) / 12) - 1}`;
}

/**
 * A root as written, but with a capital letter and plain # and b
 */
export function tidyNoteName(note: string): string {
  return note[0].toUpperCase() + note.slice(1)
    .replace(/♯/g, '#').replace(/♭/g, 'b').replace(/x|𝄪/g, '##').replace(/𝄫/g, 'bb');
}

/**
 * Splits off the root of a chord name: "F#m7/E" gives ["F#", "m7/E"]. Null if there is none.
 */
export function splitRoot(chord: string): [string, string] | null {
  const match = chord.match(/^([A-Ga-g](?:##|𝄪|x|bb|𝄫|#|♯|b|♭)?)(.*)$/);
  return match && [match[1], match[2]];
}

/**
 * Splits off the bass note of a slash chord: "Am7/G" gives ["Am7", "G"]. What follows a slash
 * is not always a bass note, e.g. in "C6/9"; then the bass is null.
 */
export function splitBass(chord: string): [string, string | null] {
  const slash = chord.lastIndexOf('/');
  const accidental = '(?:##|x|𝄪|bb|𝄫|#|♯|b|♭)?';
  const bass = slash === -1 ? null
    : chord.slice(slash + 1).match(new RegExp(`^(?:[A-G]${accidental}|[a-g]${accidental}$)`));
  return bass ? [chord.slice(0, slash), tidyNoteName(bass[0])] : [chord, null];
}

/**
 * MIDI number of a note name with its octave: "C4" is 60. Null if it is not one.
 */
export function noteNameToMidi(name: string): number | null {
  const match = name.match(/^(.+?)(-?\d+)$/);
  if (!match || parsePitchClass(match[1]) === null) return null;
  const note = tidyNoteName(match[1]);
  const accidental = [...note.slice(1)].reduce((sum, a) => sum + ACCIDENTALS[a], 0);
  return (Number(match[2]) + 1) * 12 + ROOT_OFFSETS[note[0]] + accidental;
}
