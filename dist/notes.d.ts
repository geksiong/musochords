export declare const NOTES: string[];
export declare const ROOT_OFFSETS: Record<string, number>;
/**
 * Pitch class (0-11) of a note name such as "F#", "Cb" or "e", or null if it is not one
 */
export declare function parsePitchClass(note: string): number | null;
/**
 * Returns MIDI note name like "C4" or "F#3", always with sharps. Chords and voicings
 * have their own note names, spelled to suit the chord.
 */
export declare function midiToNoteName(midi: number): string;
/**
 * Standardizes key name (e.g. Db -> C#, Cb -> B). Anything that is not a note is returned as it is.
 */
export declare function normalizeKey(key: string): string;
/**
 * Spells a note of a chord to suit its root and intervals, e.g. the 3rd of Eb minor is Gb and
 * not F#. Names that would need a double sharp or flat are simplified (Cdim7 has A, not Bbb).
 */
export declare function spellChordNote(root: string, intervals: number[], pitchClass: number): string;
/**
 * Adds the octave to a note name. Octaves go by the letter, so MIDI 60 is C4 but also B#3.
 */
export declare function withOctave(noteName: string, midi: number): string;
/**
 * A root as written, but with a capital letter and plain # and b
 */
export declare function tidyNoteName(note: string): string;
/**
 * Splits off the root of a chord name: "F#m7/E" gives ["F#", "m7/E"]. Null if there is none.
 */
export declare function splitRoot(chord: string): [string, string] | null;
/**
 * Splits off the bass note of a slash chord: "Am7/G" gives ["Am7", "G"]. What follows a slash
 * is not always a bass note, e.g. in "C6/9"; then the bass is null.
 */
export declare function splitBass(chord: string): [string, string | null];
/**
 * MIDI number of a note name with its octave: "C4" is 60. Null if it is not one.
 */
export declare function noteNameToMidi(name: string): number | null;
