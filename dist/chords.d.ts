export declare const CHORD_FORMULAS: Record<string, {
    label: string;
    intervals: number[];
    essentialIndices: number[];
}>;
/**
 * Standardizes a chord suffix to a key of CHORD_FORMULAS (e.g. "M7" -> "maj7", "-7" -> "m7").
 * One that is not recognized only has its ♯ and ♭ replaced.
 */
export declare function normalizeSuffix(suffix: string): string;
