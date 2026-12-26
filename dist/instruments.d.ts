export type InstrumentName = 'guitar' | 'bass' | 'bass5' | 'ukulele' | 'mandolin' | 'banjo' | 'bouzouki' | 'cavaquinho' | 'charango';
export interface TuningInfo {
    name: string;
    midi: number[];
    notes: string[];
}
export interface InstrumentConfig {
    name: InstrumentName;
    displayName: string;
    strings: number;
    fretsOnChord: number;
    maxFrets: number;
    maxSpan: number;
    defaultTuning: string;
    tunings: Record<string, TuningInfo>;
    /**
     * For a ukulele: no string is a real bass, so the bass note of a slash chord can be anywhere. All strings
     * are strummed, low positions are preferred, and a chord with more notes than there are strings may leave
     * out its root
     */
    lightStrumming?: boolean;
}
export declare const INSTRUMENT_CONFIGS: Record<InstrumentName, InstrumentConfig>;
