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
 * Returns MIDI note name like "C4" or "F#3"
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
