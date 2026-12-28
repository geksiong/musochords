import { type InstrumentName } from './instruments.js';
export interface GeneratedPosition {
    frets: number[];
    fingers: number[];
    baseFret: number;
    barres: number[];
    capo?: boolean;
    score: number;
    noteNames: string[];
    pitchClasses: number[];
    tags: string[];
    inversionLabel: string;
    fretSpan: number;
}
export interface ParsedChord {
    root: string;
    normalizedRoot: string;
    rootPitchClass: number;
    suffix: string;
    formula: {
        label: string;
        intervals: number[];
        essentialIndices: number[];
    };
    targetPitchClasses: number[];
    essentialPitchClasses: number[];
    noteNames: string[];
    /** The bass note, which in a slash chord such as C/Bb may not be one of the chord's */
    bassRoot: string;
    bassPitchClass: number;
    isSlash: boolean;
    /** false if the key or suffix was not understood; C and major are used in their place */
    recognized: boolean;
}
/**
 * Looks up a chord. The suffix may end in a bass note: "m7/G", or "/E" for a major chord.
 */
export declare function parseChordInfo(key: string, suffix: string): ParsedChord;
/**
 * How far the hand has to open, in frets. The hand slants, so a higher finger reaches further on a thinner
 * string than its neighbours are on: A/C# (x42225) is 2, though it covers 3. Reaching back to a thicker
 * string has no such help, as in E/G# (4x2100), which is 3, and between some fingers it is a fret harder,
 * as in Gm (310033), also 3.
 */
export declare function measureStretch(frets: number[], fingers: number[]): number;
export interface VoicingOptions {
    /** Leave out voicings where a finger lies across three or more strings */
    noBarres?: boolean;
    /** How far the hand may open, in frets: 2 for open C (x32010) and A/C# (x42225), 3 for E/G# (4x2100) */
    maxStretch?: number;
    /** Lowest fret to press. Open strings are always allowed. */
    minFret?: number;
    /** Highest fret to press */
    maxFret?: number;
}
/**
 * Generates voicings of a chord for a fretted instrument: the best-scoring ones, listed from the
 * lowest position on the neck to the highest.
 *
 * The suffix may end in a bass note, e.g. "m7/G". The tuning is the name of one of the instrument's
 * tunings, or the MIDI note of each open string, for up to 9 strings.
 */
export declare function generateChordVoicings(instrumentName?: InstrumentName, key?: string, suffix?: string, tuning?: string | number[], maxVoicings?: number, { noBarres, maxStretch, minFret, maxFret }?: VoicingOptions): GeneratedPosition[];
export interface FingeringResult {
    fingers: number[];
    barres: number[];
    isPractical: boolean;
    penalty: number;
}
/**
 * Assign ergonomic fingerings (1=index, 2=middle, 3=ring, 4=pinky) and detect valid barres.
 */
export declare function computeFingersAndBarres(frets: number[], numStrings: number): FingeringResult;
