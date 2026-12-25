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
}
export declare const INSTRUMENT_CONFIGS: Record<InstrumentName, InstrumentConfig>;
