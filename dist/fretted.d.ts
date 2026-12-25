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
    /** false if the key or suffix was not understood; C and major are used in their place */
    recognized: boolean;
}
export declare function parseChordInfo(key: string, suffix: string): ParsedChord;
/**
 * Main Algorithmic Chord Generator Engine
 * Fast sliding-window combinatorial generator with playability heuristics
 */
export declare function generateChordVoicings(instrumentName?: InstrumentName, key?: string, suffix?: string, tuningKey?: string, maxVoicings?: number): GeneratedPosition[];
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
