export type PianoVoicingStyle = 'smooth_voice_leading' | 'lush_jazz_drop2' | 'pop_open_spread' | 'close_inversions' | 'root_position';
export interface PianoVoicing {
    chordName: string;
    root: string;
    suffix: string;
    bassNote: number;
    upperNotes: number[];
    allNotes: number[];
    noteNames: string[];
    label: string;
    inversionName?: string;
    description?: string;
    style: PianoVoicingStyle;
    centerOfGravity: number;
    inversion?: 'root' | '1st' | '2nd' | '3rd' | 'open' | 'rootless';
    voiceLeadingDistance?: number;
}
export declare function calculateVoiceLeadingDistance(v1: PianoVoicing, v2: PianoVoicing): number;
export interface ParsedChordDetails {
    raw: string;
    root: string;
    normalizedRoot: string;
    rootPitchClass: number;
    suffix: string;
    bassRoot: string;
    bassPitchClass: number;
    isSlash: boolean;
    quality: 'major' | 'minor' | 'dominant7' | 'major7' | 'minor7' | 'diminished' | 'diminished7' | 'halfDiminished' | 'augmented' | 'sus2' | 'sus4' | 'power' | 'extended' | 'unknown';
    intervals: number[];
    colorTones: number[];
    recognized: boolean;
}
export declare function parseChordDetails(chordName: string): ParsedChordDetails | null;
/**
 * Generates an extensive collection of piano candidate voicings for a given chord
 */
export declare function generatePianoVoicingCandidates(chordName: string, preferredStyle?: PianoVoicingStyle): PianoVoicing[];
/**
 * Calculates transition cost between two candidate voicings
 * Lower cost = smoother, more harmonious voice leading
 */
export declare function calculateVoiceLeadingCost(vPrev: PianoVoicing, vCurr: PianoVoicing, style?: PianoVoicingStyle): number;
/**
 * Optimizes an entire chord progression using Dynamic Programming (Viterbi Search)
 * Takes into account both forward and cyclic (wrap-around) transitions for seamless accompaniment loops.
 */
export declare function solveProgressionVoicings(chordSequence: (string | null | undefined)[], style?: PianoVoicingStyle): PianoVoicing[];
/**
 * Selects the most balanced standalone voicing when no progression context exists
 */
export declare function selectBestIsolatedVoicing(candidates: PianoVoicing[], style?: PianoVoicingStyle): PianoVoicing;
/**
 * Context-aware voice leading resolver for real-time chord playback
 */
export declare function getVoiceLedVoicing(chordName: string, prevVoicing?: PianoVoicing | null, nextChordName?: string | null, style?: PianoVoicingStyle): PianoVoicing;
/**
 * Returns clean voiced MIDI note numbers for a chord with optional voice leading context
 */
export declare function getVoicedMidiNotes(chordName: string, options?: {
    prevChord?: string | null;
    nextChord?: string | null;
    prevVoicing?: PianoVoicing | null;
    style?: PianoVoicingStyle;
}): number[];
